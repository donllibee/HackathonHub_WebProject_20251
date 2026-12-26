export function cacheSavedAtText(value) {
  const time = Number(value);
  if (!Number.isFinite(time) || time <= 0) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(time));
}

export default function OfflineCacheNotice({ savedAt, onRetry }) {
  const savedText = cacheSavedAtText(savedAt);
  return <div role="status" className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
    <p>
      Máy chủ tạm thời không phản hồi. Đang hiển thị dữ liệu Hackathon đã lưu trên trình duyệt
      {savedText ? ` (lần lưu gần nhất: ${savedText})` : ''}.
    </p>
    {onRetry && <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={onRetry}>Thử kết nối lại</button>}
  </div>;
}
