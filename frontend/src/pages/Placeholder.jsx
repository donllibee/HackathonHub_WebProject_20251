import { Link } from 'react-router-dom';

export default function Placeholder({ title, notFound = false }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-slate-600">{notFound ? 'Đường dẫn này không tồn tại.' : 'Đây là trang khung. Chức năng chưa được triển khai trong Phase 1.'}</p>
      <Link to="/" className="mt-6 inline-block font-medium text-indigo-700 underline">Về trang Foundation</Link>
    </section>
  );
}
