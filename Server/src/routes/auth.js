import express from "express";
import { body } from "express-validator";
import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/auth.js";
import { 
  register,
  login,
  refreshToken,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  changePassword,
  getProfile,
  updateProfile,
  updateAvatar } from "../controllers/authController.js";
import { uploadAvatar } from "../middleware/upload.js";


const router = express.Router();

router.post("/register", [
  body("username").notEmpty().withMessage("Kullanıcı adı zorunlu")
                  .isLength({ min: 3, max: 50 }).withMessage("3-50 karakter arası olmalı"),
  body("email").isEmail().withMessage("Geçerli email girin"),
  body("password").isLength({ min: 8 }).withMessage("Şifre min 8 karakter"),
  body("full_name").notEmpty().withMessage("Ad soyad zorunlu"),
  body("phone").optional().isMobilePhone("any").withMessage("Geçerli telefon numarası girin"),
  body("date_of_birth").optional().isDate().withMessage("Geçerli doğum tarihi girin"),
  body("gender").optional().isIn(["Erkek", "Kadın"]).withMessage("Geçerli cinsiyet seçin"),
], validate, register);

router.post("/login", [
  body("email").isEmail().withMessage("Geçerli email girin"),
  body("password").notEmpty().withMessage("Şifre boş olamaz"),
], validate, login);

router.post("/refresh-token", [
  body("refreshToken").notEmpty().withMessage("Refresh token zorunlu"),
], validate, refreshToken);

router.post("/logout", authenticate, logout); 

router.post("change-password", authenticate, [
  body("currentPassword").notEmpty().withMessage("Mevcut şifre zorunlu"),
  body("newPassword").isLength({ min: 8 }).withMessage("Yeni şifre min 8 karakter olmalı"),
], validate, changePassword);

// Email doğrulama endpoint'i frontend'den gelen tokeni alır ve doğrular
// ${process.env.CLIENT_URL}/verify-email?token=${token}` şeklinde bir linkten tokeni alır frontend buraya istek atacak.
// Ama mail ${process.env.CLIENT_URL}/verify-email?token=${token} şekilde gönderiliyor yani frontend'de /verify-email route'u oluşturulmalı 
// ve bu route backend'e tokeni göndererek doğrulama yapmalı.
router.get("/verify-email", verifyEmail); 

router.post("/forgot-password", [
  body("email").isEmail().withMessage("Geçerli email girin"),
], validate, forgotPassword);

router.post("/reset-password", authenticate, [
  body("token").notEmpty().withMessage("Token zorunlu"),
  body("newPassword").isLength({ min: 8 }).withMessage("Yeni şifre min 8 karakter olmalı"),
], validate, resetPassword);

router.get("/profile", authenticate, getProfile);
router.put("/profile", authenticate, updateProfile);
router.post("/avatar", authenticate, uploadAvatar, updateAvatar);


export default router;