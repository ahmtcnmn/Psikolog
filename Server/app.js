import "dotenv/config";

import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

import errorHandler from "./src/middleware/errorHandler.js";
import logger from "./src/utils/logger.js";
import authRouter from "./src/routes/authRoutes.js";
import psychologistRouter from "./src/routes/psychologistRoutes.js";
import appintmentRouter from "./src/routes/appointmentRoutes.js";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 3001;

// Güvenlik
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
}));

// Rate limiting
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
app.use("/api/", apiLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(compression());

// Logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("combined", {
    stream: { write: (msg) => logger.info(msg.trim()) }
  }));
}

// Static dosyalar
app.use("/uploads", express.static(path.join(__dirname, "./uploads")));

// ── Route'lar ──────────────────────────────
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
);
app.use("/api/auth", authRouter);
app.use("/api/psychologists",psychologistRouter); 
app.use("/api/appointments",appintmentRouter);

// ── 404 — tüm route'lardan sonra ──────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Endpoint bulunamadı" });
});

// ── Error handler — en son ────────────────
app.use(errorHandler);


server.listen(port, () => {
  logger.info(`Sunucu başlatıldı: http://localhost:${port}`);
});

export default app;