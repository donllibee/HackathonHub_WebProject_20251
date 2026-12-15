function readConfig(env = process.env) {
  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT phải là số nguyên từ 1 đến 65535.');
  }

  const mongodbUri = env.MONGODB_URI?.trim();
  if (!mongodbUri) throw new Error('Thiếu MONGODB_URI trong backend/.env.');
  if (!/^mongodb(\+srv)?:\/\//.test(mongodbUri)) {
    throw new Error('MONGODB_URI phải dùng mongodb:// hoặc mongodb+srv://.');
  }

  const clientOrigin = env.CLIENT_ORIGIN || 'http://localhost:5173';
  let parsed;
  try { parsed = new URL(clientOrigin); } catch {
    throw new Error('CLIENT_ORIGIN phải là HTTP/HTTPS origin hợp lệ.');
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== clientOrigin) {
    throw new Error('CLIENT_ORIGIN chỉ chứa origin, không path hoặc dấu / cuối.');
  }
  if (env.NODE_ENV === 'production' && (!env.CLIENT_ORIGIN || parsed.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname))) {
    throw new Error('Production CLIENT_ORIGIN phải là HTTPS origin công khai được cấu hình rõ ràng.');
  }

  return { port, mongodbUri, clientOrigin };
}

module.exports = readConfig;
