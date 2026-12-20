import { ManagementIcon, ManagementPagination } from '../components/AdminManagementUI.jsx';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getAdminUsers } from '../api/admin.js';
import Avatar from '../components/Avatar.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function AdminUsers() {
  const [query, setQuery] = useSearchParams();
  const { user, sessionId } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const key = `${sessionId.current}:${user._id}:${query.toString()}:${attempt}`;
  useEffect(() => {
    const controller = new AbortController();
    const token = sessionStorage.getItem('authToken');
    const generation = sessionId.current;
    const current = () => !controller.signal.aborted && generation === sessionId.current && token === sessionStorage.getItem('authToken');
    getAdminUsers(Object.fromEntries(query), controller.signal).then(data => {
      if (current()) setResult({ key, data });
    }).catch(error => {
      if (current()) setResult({ key, error: error.response?.data?.message || 'Không thể tải danh sách tài khoản.' });
    });
    return () => controller.abort();
  }, [key, query, sessionId]);
  const state = result?.key === key ? result : { loading: true };
  function search(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) if (String(value).trim()) params.set(name, String(value).trim());
    setQuery(params);
  }
  function changePage(page) {
    const params = new URLSearchParams(query);
    params.set('page', page);
    setQuery(params);
  }
  const data = state.data;
  return <section className="min-w-0 space-y-6">
    <header className="space-y-2"><p className="text-sm font-semibold text-indigo-700">Quản trị tài khoản</p><h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-slate-900">Quản lý người dùng</h1><p className="text-slate-600">Theo dõi các tài khoản trên HackathonHub.</p></header>
    <form key={query.toString()} onSubmit={search} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-sm font-medium">Tìm theo tên hoặc email<span className="relative block"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><ManagementIcon name="search" /></span><Input name="q" maxLength={100} defaultValue={query.get('q') || ''} placeholder="Tìm kiếm theo tên hoặc email..." className="pl-10" /></span></label>
      <label className="text-sm font-medium">Vai trò<Input as="select" name="role" defaultValue={query.get('role') || ''}><option value="">Tất cả vai trò</option><option value="admin">Quản trị viên</option><option value="user">Thành viên</option></Input></label>
      <div className="flex flex-wrap items-end gap-2"><Button type="submit">Tìm kiếm</Button><Button variant="secondary" onClick={() => setQuery({})}><ManagementIcon name="reset" />Đặt lại</Button></div>
    </form>
    {state.loading ? <Loading>Đang tải danh sách tài khoản…</Loading> : state.error ? <ErrorMessage message={state.error} onRetry={() => setAttempt(value => value + 1)} /> : <>
      <p role="status" className="text-sm text-slate-600">{data.total.toLocaleString('vi-VN')} tài khoản</p>
      {!data.items.length ? <EmptyState title={query.get('q') || query.get('role') ? 'Không có tài khoản phù hợp' : 'Chưa có tài khoản để hiển thị'} hint="Thử thay đổi hoặc đặt lại bộ lọc." /> : <div role="region" aria-label="Danh sách tài khoản, có thể cuộn ngang" tabIndex={0} className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"><table className="w-full text-left text-sm"><caption className="sr-only">Danh sách tài khoản trong hệ thống</caption><thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>{['Người dùng', 'Email', 'Vai trò', 'Ngày tạo tài khoản'].map(label => <th scope="col" key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{data.items.map(account => <tr key={account._id} className="hover:bg-slate-50/80">
        <td className="px-4 py-4"><div className="flex items-center gap-3"><Avatar name={account.name} size="sm" /><span className="min-w-32 max-w-xs break-words font-semibold text-slate-900">{account.name}</span></div></td>
        <td className="max-w-xs break-words px-4 py-4 text-slate-600">{account.email}</td>
        <td className="whitespace-nowrap px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${account.role === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>{account.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</span></td>
        <td className="whitespace-nowrap px-4 py-4 text-slate-600">{account.createdAt ? new Date(account.createdAt).toLocaleDateString('vi-VN') : '—'}</td>
      </tr>)}</tbody></table></div>}
      {data.total > 0 && <ManagementPagination page={data.page} totalPages={Math.max(1, Math.ceil(data.total / data.limit))} onPrevious={() => changePage(data.page > Math.max(1, Math.ceil(data.total / data.limit)) ? 1 : data.page - 1)} onNext={() => changePage(data.page + 1)} label="Phân trang tài khoản" />}
    </>}
  </section>;
}
