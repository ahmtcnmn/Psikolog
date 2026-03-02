import logger from "../utils/logger.js";

const errorHandler = (err, req, res, next) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }

  logger.error("Beklenmeyen Hata:", {   // Dosyaya yazar, kaybolmaz
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  res.status(500).json({
    success: false,
    message: "Sunucu hatası. Lütfen daha sonra tekrar deneyiniz."
  });
};

export default errorHandler;