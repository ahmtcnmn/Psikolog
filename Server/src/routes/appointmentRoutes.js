import express from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import {cancelAppointment,
        confirmAppointment,
        createAppointment,
        getAppointment, 
        listAppointments } from "../controllers/appointmentController.js";


const router = express.Router();


// Herkes kendi randevularını görür
router.get("/", authenticate, listAppointments);
router.get("/:id", authenticate, getAppointment);

// Kullanıcı randevu oluşturur
router.post("/", authenticate, authorize("user"), createAppointment);

// Psikolog onaylar
router.put("/:id/confirm", authenticate, authorize("psychologist"), confirmAppointment);

// İkisi de iptal edebilir
router.put("/:id/cancel", authenticate, cancelAppointment);



export default router;