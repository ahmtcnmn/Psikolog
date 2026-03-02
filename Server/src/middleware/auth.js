import ApiError from "../utils/apiError.js";
import db from "../config/db.js";
import jwt from "jsonwebtoken";
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Token bulunamadı'); // ✅
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [rows] = await db.execute(
      `SELECT id, role, is_active FROM users WHERE id = ?`,
      [decoded.id]
    );

    if (!rows.length) throw ApiError.unauthorized(); // ✅
    if (!rows[0].is_active) throw ApiError.unauthorized("Hesabınız aktif değil"); // ✅

    req.user = rows[0];
    next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(ApiError.unauthorized("Token süresi dolmuş"));
    }
    if (error.name === "JsonWebTokenError") {
      return next(ApiError.unauthorized("Geçersiz token"));
    }
    next(error);
  }
};
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden("Bu işlem için yetkiniz yok"));
    }
    next();
  };
};