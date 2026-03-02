import ApiError from "../utils/apiError.js";
import { comparePassword, hashPassword } from "../utils/crypto.js";
import { success } from "../utils/response.js";
import db from "../config/db.js";
import crypto from "crypto";
import { generateTokens } from "../utils/token.js";
import jwt from "jsonwebtoken";
import { sendPasswordResetEmail, sendVerificationEmail } from "../services/emailService.js";
import fs from "fs";
import path from "path";


export const register = async (req, res, next) => {
    try {
        const { username,
            email,
            password,
            full_name,
            phone,
            date_of_birth,
            gender
        } = req.body;
        const [existing] = await db.execute(
            `SELECT id FROM users WHERE email = ? OR username = ?`,
            [email,username]
        );
        if (existing.length) {
        throw ApiError.conflict("Bu bilgilerle kayıt oluşturulamadı");
        }
        const hashedPassword = await hashPassword(password);
        
        // Email doğrulama tokeni
        const verifyToken = crypto.randomBytes(32).toString("hex");
        const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 saat geçerli
        
        try {
          await sendVerificationEmail(email, full_name, verifyToken);
        } catch (emailError) {
          console.error("Email gönderilemedi:", emailError.message);
          // Kullanıcıya hata dönme, kayıt başarılı
        }

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction(); // "Başlıyorum, kaydet ama henüz onaylama"

            const [result]=await conn.execute(`INSERT INTO users (username,email,password_hash,full_name,phone,date_of_birth,gender) VALUES (?,?,?,?,?,?,?)`,[
                username,
                email,
                hashedPassword,
                full_name,
                phone,
                date_of_birth,
                gender
            ]);        // Adım 1
            await conn.execute(`INSERT INTO verification_tokens (user_id,token,type,expires_at,used_at,created_at) VALUES (?,?,?,?,?,?)`,[
                result.insertId,
                verifyToken,
                "email_verify",
                tokenExpiry,
                null,
                new Date()
            ]); // Adım 2
            await conn.commit();   // ✅ Her şey tamam → kalıcı yap
            
        } catch (err) {
            await conn.rollback(); // ❌ Bir şey patladı → her şeyi geri al
            throw err;
        } finally {
            conn.release();        // ⚠️ Bağlantıyı MUTLAKA havuza geri ver
        }
        // 5. Email gönder (transaction dışında — başarısız olsa DB geri alınmaz)
        // await emailService.sendVerificationEmail(email, full_name, verifyToken);
        success(res, null, "Kayıt başarılı! Lütfen emailinizi doğrulayın.");
    } catch (error) {
        next(error);
    }
};
export const login = async (req, res,next) => {
    try {
        const { email, password } = req.body;
        const [users] = await db.execute(`
            SELECT 
            id, email, password_hash, role, full_name, 
            is_active, is_verified, last_login_at
            FROM users WHERE email = ?`, [email]);
        if (!users.length) {
            throw ApiError.unauthorized("Geçersiz email veya şifre");
        }
        const user = users[0];
        
        if(!user.is_verified) {
            throw ApiError.forbidden("Lütfen emailinizi doğrulayın");
        }
        if(user.is_active === 0) {
            throw ApiError.forbidden("Hesabınız aktif değil, lütfen destek ile iletişime geçin");
        }

        const passwordMatch = await comparePassword(password, user.password_hash);
        if (!passwordMatch) {
            throw ApiError.unauthorized("Geçersiz email veya şifre");
        }
        
        const { accessToken, newRefreshToken } = generateTokens(user.id, user.role);

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 gün

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            await conn.execute(
              `DELETE FROM user_sessions WHERE user_id = ?`,
              [user.id]
            );

            await conn.execute(
              `INSERT INTO user_sessions 
              (user_id, refresh_token, ip_address, user_agent, expires_at) 
              VALUES (?,?,?,?,?)`,
              [
                  user.id,
                  newRefreshToken,
                  req.ip,                        // Express otomatik doldurur
                  req.get("User-Agent"),         // Header'dan alır
                  expiresAt
              ]
              );
        await conn.execute(`UPDATE users SET last_login_at = ? WHERE id = ?`, [new Date(), user.id]);
        await conn.commit();
        } catch (err) {
            await conn.rollback(); 
            throw err;
        } finally {
            conn.release();        
        }
        success(res, { accessToken, newRefreshToken }, "Giriş başarılı");
    } catch (error) {
        next(error);
    }
};
export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw ApiError.unauthorized("Yenileme tokeni sağlanmadı");
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const [sessions] = await db.execute(
      `SELECT * FROM user_sessions WHERE refresh_token = ? AND expires_at > ?`,
      [refreshToken, new Date()]
    );
    if (!sessions.length) {
      throw ApiError.unauthorized("Geçersiz veya süresi geçmiş token");
    }

    const [users] = await db.execute(
      `SELECT id, role, is_active FROM users WHERE id = ?`,
      [decoded.id]
    );
    if (!users.length || users[0].is_active === 0) {
      throw ApiError.unauthorized("Kullanıcı bulunamadı veya hesabınız aktif değil");
    }

    const { accessToken, newRefreshToken } = generateTokens(decoded.id, users[0].role);

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(`DELETE FROM user_sessions WHERE refresh_token = ?`, [refreshToken]);
      await conn.execute(
        `INSERT INTO user_sessions (user_id, refresh_token, ip_address, user_agent, expires_at) VALUES (?,?,?,?,?)`,
        [
          decoded.id,
          newRefreshToken,
          req.ip,
          req.get("User-Agent"),
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        ]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    success(res, { accessToken, refreshToken: newRefreshToken }, "Token yenilendi");

  } catch (error) {
    // jwt hatalarını yakala!
    if (error.name === "TokenExpiredError") {
      return next(ApiError.unauthorized("Yenileme tokeni süresi dolmuş, lütfen tekrar giriş yapın"));
    }
    if (error.name === "JsonWebTokenError") {
      return next(ApiError.unauthorized("Geçersiz yenileme tokeni, lütfen tekrar giriş yapın"));
    }
    next(error);
  }
};
export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return success(res, null, "Çıkış başarılı");
    }

    await db.execute(
      `DELETE FROM user_sessions WHERE refresh_token = ?`,
      [refreshToken]
    );

    success(res, null, "Çıkış başarılı");
  } catch (error) {
    next(error);
  }
};
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query; 
    if (!token) {
      throw ApiError.badRequest("Doğrulama tokeni sağlanmadı");
    }

    const [tokens] = await db.execute(
      `SELECT * FROM verification_tokens 
       WHERE token = ? AND type = 'email_verify' 
       AND expires_at > ? AND used_at IS NULL`,
      [token, new Date()]
    );
    if (!tokens.length) {
      throw ApiError.badRequest("Geçersiz veya süresi geçmiş doğrulama tokeni");
    }

    const verifyToken = tokens[0];
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `UPDATE users SET is_verified = 1 WHERE id = ?`,
        [verifyToken.user_id]
      );
      await conn.execute(
        `UPDATE verification_tokens SET used_at = ? WHERE id = ?`,
        [new Date(), verifyToken.id]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    success(res, null, "Email doğrulandı! Artık giriş yapabilirsiniz.");
  } catch (error) {
    next(error);
  }
};
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const [users] = await db.execute(
      `SELECT id, full_name FROM users WHERE email = ?`,
      [email]
    );
    if (!users.length) {
      return success(res, null, "Şifre sıfırlama linki gönderildi.");
    }
    const user = users[0];

    const resetToken = crypto.randomBytes(32).toString("hex");
    const tokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 saat

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // Önce eski token'ı sil
      await conn.execute(
        `DELETE FROM verification_tokens 
         WHERE user_id = ? AND type = 'password_reset'`,
        [user.id]
      );

      // Yeni token ekle
      await conn.execute(
        `INSERT INTO verification_tokens 
         (user_id, token, type, expires_at) 
         VALUES (?,?,?,?)`,
        [user.id, resetToken, "password_reset", tokenExpiry]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    // Email gönder — hata olsa bile kullanıcıya başarılı dön
    try {
      await sendPasswordResetEmail(email, user.full_name, resetToken);
    } catch (emailError) {
      console.error("Email gönderilemedi:", emailError.message);
    }
    success(res, null, "Şifre sıfırlama linki gönderildi.");
  } catch (error) {
    next(error);
  }
};
export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      throw ApiError.badRequest("Token ve yeni şifre sağlanmalıdır");
    }

    const [tokens] = await db.execute(
      `SELECT * FROM verification_tokens 
       WHERE token = ? AND type = 'password_reset' 
       AND expires_at > ? AND used_at IS NULL`,
      [token, new Date()]
    );
    if (!tokens.length) {
      throw ApiError.badRequest("Geçersiz veya süresi geçmiş şifre sıfırlama tokeni");
    }

    const resetToken = tokens[0];
    const hashedPassword = await hashPassword(newPassword);

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `UPDATE users SET password_hash = ? WHERE id = ?`,
        [hashedPassword, resetToken.user_id]
      );

      await conn.execute(
        `UPDATE verification_tokens SET used_at = ? WHERE id = ?`,
        [new Date(), resetToken.id]
      );

      // ✅ Tüm session'ları sil
      await conn.execute(
        `DELETE FROM user_sessions WHERE user_id = ?`,
        [resetToken.user_id]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    success(res, null, "Şifre başarıyla sıfırlandı! Artık yeni şifrenizle giriş yapabilirsiniz.");
  } catch (error) {
    next(error);
  }
};
export const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw ApiError.badRequest("Mevcut ve yeni şifre sağlanmalıdır");
    }

    const [users] = await db.execute(
      `SELECT password_hash FROM users WHERE id = ?`,
      [userId]
    );
    if (!users.length) {
      throw ApiError.notFound("Kullanıcı bulunamadı");
    }
    const user = users[0];

    const passwordMatch = await comparePassword(currentPassword, user.password_hash);
    if (!passwordMatch) {
      throw ApiError.unauthorized("Mevcut şifre yanlış");
    }

    const hashedPassword = await hashPassword(newPassword);

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `UPDATE users SET password_hash = ? WHERE id = ?`,
        [hashedPassword, userId]
      );

      // ✅ Tüm session'ları sil
      await conn.execute(
        `DELETE FROM user_sessions WHERE user_id = ?`,
        [userId]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    success(res, null, "Şifre başarıyla değiştirildi! Lütfen tekrar giriş yapın.");
  } catch (error) {
    next(error);
  }
};
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [users] = await db.execute(
      `SELECT id, username, email, full_name, phone,avatar_url, date_of_birth, gender, bio, is_verified
       FROM users WHERE id = ?`,
      [userId]
    );
    if (!users.length) {
      throw ApiError.notFound("Kullanıcı bulunamadı");
    }
    const user = users[0];
    success(res, user);
  } catch (error) {
    next(error);
  }
};
export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { full_name, phone, date_of_birth, gender, bio } = req.body;

    await db.execute(
      `UPDATE users SET 
        full_name = COALESCE(?, full_name),
        phone = COALESCE(?, phone),
        date_of_birth = COALESCE(?, date_of_birth),
        gender = COALESCE(?, gender),
        bio = COALESCE(?, bio)
       WHERE id = ?`,
      [full_name||null, phone||null, date_of_birth||null, gender||null, bio||null, userId]
    );
    success(res, null, "Profil başarıyla güncellendi");
  } catch (error) {
    next(error);
  }
};
export const updateAvatar = async (req, res, next) => {
  try {
    // 1. Dosya geldi mi?
    if (!req.file) {
      throw ApiError.badRequest("Dosya yüklenmedi");
    }

    // 2. Eski avatarı DB'den al
    const [users] = await db.execute(
      `SELECT avatar_url FROM users WHERE id = ?`,
      [req.user.id]
    );
    const oldAvatar = users[0].avatar_url;

    // 3. Eski avatarı sil
    if (oldAvatar) {
      try {
        fs.unlinkSync(path.join(__dirname, "../../", oldAvatar));
      } catch (err) {
        console.error("Eski avatar silinemedi:", err.message);
        // Dosya zaten yoksa bile devam et
      }
    }

    // 4. Yeni avatar URL'ini kaydet
    const avatarUrl = req.file.path;
    await db.execute(
      `UPDATE users SET avatar_url = ? WHERE id = ?`,
      [avatarUrl, req.user.id]
    );

    success(res, { avatarUrl }, "Avatar başarıyla güncellendi");
  } catch (error) {
    next(error);
  }
};