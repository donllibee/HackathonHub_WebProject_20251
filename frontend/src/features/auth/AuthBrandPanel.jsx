import BrandLogo from '../../components/BrandLogo.jsx';

export default function AuthBrandPanel() {
  return <aside className="hh-auth-brand hidden min-w-0 flex-col justify-between gap-8 border-r border-slate-200 p-8 lg:flex">
    <div>
      <BrandLogo className="w-56 max-w-full" />
      <h2 className="mt-8 text-3xl font-bold leading-snug">Every hackathon,<br />on <span className="text-hh-brand">one line.</span></h2>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">Theo dõi hackathon từ nhiều nguồn, phát hiện trùng lịch và tìm đồng đội cho những cuộc thi bạn chọn.</p>
    </div>
  </aside>;
}
