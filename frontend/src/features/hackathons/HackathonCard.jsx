import { Link, useLocation } from 'react-router-dom';
import SaveButton from '../registrations/SaveButton.jsx';

export default function HackathonCard({ item }) {
  const location = useLocation();
  const isOpen = new Date(item.registrationDeadline) >= new Date();
  const detailState = location.search ? { fromSearch: location.search } : undefined;

  return (
    <article className="hh-card flex min-w-0 flex-col gap-3 break-words rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 break-words text-sm font-medium text-hh-deep">{item.topic} · {item.format}</p>
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${isOpen ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
          {isOpen ? 'Đang mở đăng ký' : 'Đã hết hạn đăng ký'}
        </span>
      </div>
      <h2 className="break-words text-xl font-bold">
        <Link className="hover:underline" to={`/hackathons/${item._id}`} state={detailState}>{item.title}</Link>
      </h2>
      <p className="break-words text-sm text-slate-600">{item.organizer} · {item.location}</p>
      <div className="space-y-1 text-sm">
        <p className="font-medium text-slate-900">Hạn đăng ký: {new Date(item.registrationDeadline).toLocaleString('vi-VN')}</p>
        <p className="text-slate-600">Bắt đầu: {new Date(item.startDate).toLocaleString('vi-VN')}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <Link className="text-sm font-medium text-hh-deep underline underline-offset-4" to={`/hackathons/${item._id}`} state={detailState}>Xem chi tiết</Link>
        <SaveButton hackathonId={item._id} />
      </div>
    </article>
  );
}
