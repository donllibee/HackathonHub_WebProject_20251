import { passwordRequirements } from './authValidation.js';
export default function PasswordRequirements({ password, id }) {
  const started = password.length > 0;
  return <div id={id} className="text-xs leading-relaxed">
    <p className="mb-1 font-semibold text-slate-700">Yêu cầu mật khẩu</p>
    <ul className="grid gap-1">
      {passwordRequirements(password).map(rule => <li key={rule.label} className={`flex items-start gap-2 ${!started ? 'text-slate-500' : rule.met ? 'text-emerald-700' : 'text-red-700'}`}>
        <span aria-hidden="true" className="w-3 shrink-0 text-center font-bold">{!started ? '–' : rule.met ? '✓' : '✕'}</span>
        <span><span className="sr-only">{!started ? 'Chưa nhập: ' : rule.met ? 'Đã đáp ứng: ' : 'Chưa đáp ứng: '}</span>{rule.label}</span>
      </li>)}
    </ul>
  </div>;
}
