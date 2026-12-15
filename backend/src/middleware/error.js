function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON không hợp lệ.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request quá lớn.' });
  }
  if (error.status === 403) {
    return res.status(403).json({ message: 'Origin không được phép.' });
  }
  // Do not expose internal messages, request bodies or connection strings.
  return res.status(500).json({ message: 'Lỗi máy chủ.' });
}

module.exports = errorHandler;
