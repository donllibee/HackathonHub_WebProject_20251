import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
export default function ProfileLink({ member, appearance }) {
  const { user } = useAuth();
  if (!member?._id) return <span>Không còn thông tin thành viên</span>;
  const card = appearance === 'member';
  return <Link
    to={member._id === user?._id ? '/profile' : `/users/${member._id}`}
    onClick={event => event.stopPropagation()}
    className={card
      ? 'flex min-w-0 items-center gap-3 rounded-lg text-slate-900 no-underline hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700'
      : appearance === 'assignee'
        ? 'inline-flex min-w-0 max-w-full items-center gap-2 rounded text-slate-700 no-underline hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700'
        : 'inline-flex min-w-0 items-center gap-2 text-indigo-800 underline'}
  >
    <Avatar name={member.name} color={member.avatarColor} size={card ? 'member' : 'sm'} />
    <span
      className={card ? 'min-w-0 line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-semibold' : appearance === 'assignee' ? 'min-w-0 break-words [overflow-wrap:anywhere]' : 'break-words'}
      title={card ? member.name : undefined}
    >{member.name}</span>
  </Link>;
}
