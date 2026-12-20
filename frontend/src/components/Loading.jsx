import BrandLogo from './BrandLogo.jsx';

export default function Loading({ children = 'Đang tải…', fullPage = false }) {
  if (!fullPage) return <p role="status" className="py-6 text-slate-600">{children}</p>;
  return <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-5 py-10 text-center text-slate-600">
    <BrandLogo variant="mark" decorative className="w-16" />
    <p>{children}</p>
  </div>;
}
