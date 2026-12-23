export function eventDate(value, exact = false) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Chưa cập nhật';
  return new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric', ...(exact ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(new Date(value));
}
export const eventFormat = value => ({ online: 'Trực tuyến', offline: 'Trực tiếp', hybrid: 'Kết hợp' })[value] || value;
export function eventStage(item) {
  const now = Date.now();
  return item.endDate && new Date(item.endDate).getTime() < now ? 'Đã kết thúc' : new Date(item.startDate).getTime() <= now ? 'Đang diễn ra' : 'Sắp diễn ra';
}
