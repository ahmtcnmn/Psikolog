import express from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { getAvailableSlots, getDashboard, getMyProfile, getPsychologist, listPsychologists, setAvailability, updateMyProfile } from "../controllers/psychologistController.js";
const router = express.Router();

// ── Psikolog kendi route'ları — ÖNCE! ──
router.get("/me/profile", authenticate, authorize("psychologist"), getMyProfile);
router.put("/me/profile", authenticate, authorize("psychologist"), updateMyProfile);
router.put("/me/availability", authenticate, authorize("psychologist"), setAvailability);
router.get("/me/dashboard", authenticate, authorize("psychologist"), getDashboard);

// ── Public route'lar — SONRA! ──
router.get("/", listPsychologists);
router.get("/:id", getPsychologist);
router.get("/:id/available-slots", getAvailableSlots);

export default router;