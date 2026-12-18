async function sendEmail(config, { to, subject, html, text }, fetcher = fetch) {
  const response = await fetcher('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', signal: AbortSignal.timeout(config.timeout),
    headers: { 'api-key': config.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender: config.from, to: [{ email: to }], subject, htmlContent: html, textContent: text }),
  });
  if (!response.ok) throw new Error('Email delivery unavailable');
  const result = await response.json();
  if (typeof result.messageId !== 'string' || !result.messageId) throw new Error('Email delivery unavailable');
}
function resetEmail(config, email, token) {
  const url = `${config.origin}/reset-password#token=${token}`;
  const escaped = url.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  return { to: email, subject: 'HackathonHub — Đặt lại mật khẩu',
    text: `HackathonHub\nĐặt lại mật khẩu: ${url}\nLiên kết có hiệu lực ${config.ttl} phút và chỉ dùng một lần. Bỏ qua email nếu bạn không yêu cầu. Không chia sẻ liên kết này.`,
    html: `<div style="font-family:Arial,sans-serif;color:#1e293b;max-width:560px;padding:32px"><h2 style="color:#4338ca">HackathonHub</h2><h1>Đặt lại mật khẩu</h1><p>Tiếp tục hành trình cùng đội thi của bạn.</p><p><a style="background:#4338ca;color:white;padding:14px 20px;display:inline-block;border-radius:8px" href="${escaped}">Đặt lại mật khẩu</a></p><p>Liên kết có hiệu lực ${config.ttl} phút và chỉ dùng một lần.</p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này. Không chia sẻ liên kết với người khác.</p></div>` };
}
function emailChangeVerification(config, email, token) {
  const url = `${config.origin}/verify-email-change#token=${token}`;
  const escaped = url.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  return { to: email, subject: 'HackathonHub — Xác minh thay đổi email',
    text: `Xác minh thay đổi email đăng nhập HackathonHub: ${url}\nLiên kết có hiệu lực ${config.ttl} phút và chỉ dùng một lần. Hãy bỏ qua nếu bạn không yêu cầu. Không chia sẻ liên kết này.`,
    html: `<div style="font-family:Arial,sans-serif;color:#1e293b;padding:24px"><h1>Xác minh thay đổi email</h1><p><a href="${escaped}">Xác nhận thay đổi email</a></p><p>Liên kết có hiệu lực ${config.ttl} phút và chỉ dùng một lần. Nếu không yêu cầu, hãy bỏ qua email này. Không chia sẻ liên kết.</p></div>` };
}
function emailChangedNotification(email) {
  return { to: email, subject: 'HackathonHub — Địa chỉ email đăng nhập đã thay đổi',
    text: 'Địa chỉ email đăng nhập tài khoản HackathonHub của bạn đã được thay đổi. Nếu bạn không thực hiện thao tác này, vui lòng liên hệ nhóm quản trị HackathonHub qua kênh hỗ trợ hiện có của bạn.',
    html: '<p>Địa chỉ email đăng nhập tài khoản HackathonHub của bạn đã được thay đổi.</p><p>Nếu bạn không thực hiện thao tác này, vui lòng liên hệ nhóm quản trị HackathonHub qua kênh hỗ trợ hiện có của bạn.</p>' };
}
module.exports = { sendEmail, resetEmail, emailChangeVerification, emailChangedNotification };

