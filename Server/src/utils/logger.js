import winston from "winston";

const { combine, timestamp, printf, json, colorize } = winston.format;

// Console için okunabilir format
const consoleFormat = combine(
  colorize(),                                    // Renkli seviye
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  printf(({ timestamp, level, message }) =>
    `${timestamp} [${level}]: ${message}`
  )
);

// Dosya için JSON format (arama/filtreleme kolay olur)
const fileFormat = combine(
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  json()
);

const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "warn" : "debug",
  transports: [
    new winston.transports.Console({
      format: consoleFormat
    }),
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      format: fileFormat
    }),
    new winston.transports.File({           // ← Bunu da ekle
      filename: "logs/combined.log",        // Tüm loglar burada
      format: fileFormat
    }),
  ],
});

export default logger;