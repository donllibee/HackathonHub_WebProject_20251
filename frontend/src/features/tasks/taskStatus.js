export const taskStatuses = { todo: 'Cần làm', in_progress: 'Đang thực hiện', in_review: 'Chờ duyệt', done: 'Hoàn thành' };
export const taskStatusMeta = {
  todo: {
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    active: 'border-slate-400 bg-slate-200/80 text-slate-900 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900',
  },
  in_progress: {
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    active: 'border-indigo-300 bg-indigo-100 text-indigo-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700',
  },
  in_review: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    active: 'border-amber-300 bg-amber-100 text-amber-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50/70 hover:text-amber-800',
  },
  done: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    active: 'border-emerald-300 bg-emerald-100 text-emerald-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/70 hover:text-emerald-700',
  },
};

export function formatTaskDeadline(date) {
  return `${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
}
