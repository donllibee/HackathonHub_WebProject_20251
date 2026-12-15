export default function Loading({ children = 'Đang tải…' }) {
  return <p role="status" className="py-6 text-slate-600">{children}</p>;
}
