export const success = (res, data = null, message = 'Başarılı', statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

export const error = (res, message = 'Hata', statusCode = 500, errors = []) =>
  res.status(statusCode).json({ success: false, message, errors });

