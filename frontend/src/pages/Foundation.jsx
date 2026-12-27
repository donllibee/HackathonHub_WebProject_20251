import { useState } from 'react';
import client from '../api/client.js';

export default function Foundation() {
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('Chưa kiểm tra kết nối.');

  async function checkConnection() {
    setStatus('loading');
    setMessage('Đang kiểm tra kết nối…');
    try {
      const response = await client.get('/health');
      if (response.status !== 200 || response.data?.status !== 'ok') {
        throw new Error('Unexpected health response');
      }
      setStatus('success');
      setMessage('Backend phản hồi thành công và kết nối Database đang sẵn sàng.');
    } catch {
      setStatus('error');
      setMessage('Chưa xác nhận được kết nối. Hãy kiểm tra backend, cấu hình MongoDB Atlas và thử lại.');
    }
  }

  return (
    <section aria-labelledby="foundation-title">
      <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-indigo-600">Phase 1 · Project Foundation</p>
      <h1 id="foundation-title" className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">Nền tảng cho hành trình Hackathon.</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">Khám phá cuộc thi, phối hợp đội thi và theo dõi công việc. Các chức năng sẽ được triển khai ở những Phase tiếp theo.</p>

      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold">Kiểm tra kết nối hệ thống</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Dùng nút bên dưới để kiểm tra kết nối Frontend → Backend → Database.</p>
        <div role="status" aria-live="polite" className={`mt-5 rounded-lg p-4 text-sm leading-6 ${status === 'success' ? 'bg-emerald-50 text-emerald-800' : status === 'error' ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>
          {message}
        </div>
        <button type="button" onClick={checkConnection} disabled={status === 'loading'} className="mt-5 rounded-lg bg-[var(--bgColor-accent-emphasis)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--bgColor-accent-emphasis-hover)] disabled:cursor-wait disabled:opacity-60">
          {status === 'loading' ? 'Đang kiểm tra…' : 'Kiểm tra kết nối'}
        </button>
      </div>
    </section>
  );
}
