import PageHeader from '../components/PageHeader.jsx';
import { Link } from 'react-router-dom';

export default function Placeholder({ title, notFound = false }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8">
      <PageHeader title={title} description={notFound ? 'Đường dẫn này không tồn tại.' : 'Đây là trang khung. Chức năng nghiệp vụ chưa được triển khai.'} />
      <Link to="/" className="mt-6 inline-block font-medium text-indigo-700 underline">Về danh sách Hackathon</Link>
    </section>
  );
}
