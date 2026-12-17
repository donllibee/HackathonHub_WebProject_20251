import { passwordStrength } from './authValidation.js';
export default function PasswordStrength({ password, name, email }) {
  const { level, label } = passwordStrength(password, name, email);
  const colors = ['bg-red-700', 'bg-amber-700', 'bg-indigo-700', 'bg-emerald-700'];
  return <div className="space-y-2 text-sm text-slate-600">
    <div className="flex gap-1" aria-hidden="true">{[0, 1, 2, 3].map(i => <span key={i} className={`h-1.5 flex-1 rounded-full ${password && i <= level ? colors[level] : 'bg-slate-200'}`} />)}</div>
    <p>Độ mạnh tham khảo: <strong className="text-slate-800">{password ? label : 'Chưa nhập'}</strong></p>

  </div>;
}
