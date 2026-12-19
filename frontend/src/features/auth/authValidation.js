export function passwordRequirements(password) {
  return [
    { label: 'Có ít nhất 8 ký tự', met: Array.from(password).length >= 8 },
    { label: 'Không vượt quá 72 ký tự', met: new TextEncoder().encode(password).length <= 72 },
    { label: 'Có ít nhất một chữ cái (a–z hoặc A–Z)', met: /[a-z]/i.test(password) },
    { label: 'Có ít nhất một chữ số (0–9)', met: /[0-9]/.test(password) },
    { label: 'Có ít nhất một ký tự đặc biệt (ví dụ !, @, #)', met: /[!-/:-@[-`{-~]/.test(password) },
    { label: 'Chỉ dùng chữ không dấu, số và ký hiệu thông dụng; không có khoảng trắng', met: /^[!-~]+$/.test(password) },
  ];
}

export function validateAuth(input, register) {
  const errors = {};
  if (register && (!input.name.trim() || input.name.trim().length > 100)) errors.name = 'Nhập họ tên từ 1 đến 100 ký tự.';
  if (input.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = 'Nhập địa chỉ email hợp lệ, tối đa 254 ký tự.';
  if (register && !passwordRequirements(input.password).every(rule => rule.met)) errors.password = 'Vui lòng đáp ứng đầy đủ các yêu cầu mật khẩu.';
  if (!register) {
    if (!input.password) errors.password = 'Vui lòng nhập mật khẩu.';
    else if (Array.from(input.password).length < 8) errors.password = 'Mật khẩu cần ít nhất 8 ký tự.';
    else if (new TextEncoder().encode(input.password).length > 72) errors.password = 'Mật khẩu quá dài. Vui lòng kiểm tra lại.';
  }
  if (register && (!input.confirmPassword || input.confirmPassword !== input.password)) errors.confirmPassword = 'Mật khẩu xác nhận phải trùng khớp hoàn toàn.';
  return errors;
}

export function passwordStrength(password, name = '', email = '') {
  const value = password.toLowerCase();
  const length = Array.from(password).length;
  const personal = [...name.toLowerCase().split(/\s+/), email.toLowerCase().split('@')[0]].filter(part => part.length >= 3);
  const sequences = ['0123456789', '9876543210', 'abcdefghijklmnopqrstuvwxyz', 'zyxwvutsrqponmlkjihgfedcba', 'qwertyuiop'];
  const sequential = sequences.some(sequence => Array.from({ length: sequence.length - 3 }, (_, i) => sequence.slice(i, i + 4)).some(part => value.includes(part)));
  const predictable = sequential || /password|matkhau|qwerty|letmein|1234|abcd|admin|welcome/.test(value)
    || /(.{1,4})\1{2,}/u.test(value) || personal.some(part => value.includes(part));
  const level = !passwordRequirements(password).every(rule => rule.met) || predictable || length < 10 ? 0 : length < 14 ? 1 : length < 20 ? 2 : 3;
  return { level, label: ['Yếu', 'Trung bình', 'Mạnh', 'Rất mạnh'][level], hint: predictable ? 'Tránh mẫu phổ biến, chuỗi lặp và thông tin cá nhân.' : 'Ưu tiên cụm từ dài, khó đoán và riêng cho tài khoản này.' };
}

export function safeAuthTarget(target, fallback = '/profile') {
  if (typeof target !== 'string' || !target.startsWith('/') || /^\/[/\\]/.test(target) || /[\\\u0000-\u0020]/.test(target)) return fallback;
  return target;
}
