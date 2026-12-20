export const registrationStatuses = { saved: 'Đã lưu', registered: 'Đã đăng ký' };
export const normalizeRegistrationStatus = status => status === 'preparing' ? 'saved' : status;
