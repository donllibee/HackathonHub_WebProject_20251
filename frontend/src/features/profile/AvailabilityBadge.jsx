export const availabilityLabels = { '': 'Chưa xác định', looking_for_team: 'Đang tìm đội nhóm', available: 'Sẵn sàng cộng tác', has_team: 'Đã có đội nhóm', unavailable: 'Chưa sẵn sàng' };
export default function AvailabilityBadge({ value }) {
  return value && Object.hasOwn(availabilityLabels, value) ? <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-800">{availabilityLabels[value]}</span> : null;
}
