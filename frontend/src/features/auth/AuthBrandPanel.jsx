import BrandLogo from '../../components/BrandLogo.jsx';
import hero from '../../assets/brand/hero-dark.svg';

export default function AuthBrandPanel() {
  return <aside className="hh-auth-brand hidden min-w-0 flex-col justify-between gap-8 p-8 text-white lg:flex">
    <div>
      <BrandLogo variant="dark" className="w-56 max-w-full" />
      <h2 className="mt-8 text-3xl font-bold leading-snug">Every hackathon,<br />on <span className="text-[#6B7DFF]">one line.</span></h2>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">Theo dõi hackathon từ nhiều nguồn, phát hiện trùng lịch và tìm đồng đội cho những cuộc thi bạn chọn.</p>
    </div>
    <img src={hero} alt="" aria-hidden="true" width={1600} height={900} loading="lazy" className="h-auto w-full" />
  </aside>;
}
