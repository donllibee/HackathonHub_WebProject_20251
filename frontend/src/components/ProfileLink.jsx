import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
export default function ProfileLink({ member }) {
  const { user } = useAuth();
  if (!member?._id) return <span>Không còn thông tin thành viên</span>;
  return <Link to={member._id === user?._id ? '/profile' : `/users/${member._id}`} onClick={event => event.stopPropagation()} className="inline-flex min-w-0 items-center gap-2 text-indigo-800 underline"><Avatar name={member.name} color={member.avatarColor} size="sm" /><span className="break-words">{member.name}</span></Link>;
}
