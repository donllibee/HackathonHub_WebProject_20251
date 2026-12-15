import { Link } from 'react-router-dom';
import SaveButton from '../registrations/SaveButton.jsx';
export default function HackathonCard({ item }) {
  return <article className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5">
    <p className="text-sm text-indigo-700">{item.topic} · {item.format}</p>
    <h2 className="break-words text-xl font-bold"><Link className="hover:underline" to={`/hackathons/${item._id}`}>{item.title}</Link></h2>
    <p className="break-words">{item.organizer} · {item.location}</p>
    <p className="text-sm">Hạn đăng ký: {new Date(item.registrationDeadline).toLocaleString('vi-VN')}</p>
    <p className="text-sm">Bắt đầu: {new Date(item.startDate).toLocaleString('vi-VN')}</p>
    <p className="text-sm font-medium">{new Date(item.registrationDeadline) >= new Date() ? 'Đang mở đăng ký' : 'Đã hết hạn đăng ký'}</p>
    <Link className="mt-auto text-indigo-700 underline" to={`/hackathons/${item._id}`}>Xem chi tiết</Link>
    <SaveButton hackathonId={item._id} />
  </article>;
}
