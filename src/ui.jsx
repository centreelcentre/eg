import { Link } from 'react-router-dom';

export const Logo = ({ size = 'md', light = false }) => {
  const lg = size === 'lg';
  return (
    <Link to="/" className="group flex items-center gap-3" aria-label="سنتر السنتر - الصفحة الرئيسية">
      <span className={`logo-mark grid shrink-0 place-items-center bg-gradient-to-br from-brand via-brand to-brand-dark ${light ? 'ring-2 ring-gold' : 'ring-1 ring-white/20'} ${lg ? 'size-16 rounded-[1.25rem]' : 'size-11 rounded-2xl'}`}>
        <svg viewBox="0 0 48 48" className="relative z-10 size-[78%]" aria-hidden="true">
          <defs>
            <linearGradient id="logo-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#f5b700" /></linearGradient>
          </defs>
          <path d="M24 20c-4-3-9-4-14-2v15c5-2 10-1 14 2z" fill="#fff" />
          <path d="M24 20c4-3 9-4 14-2v15c-5-2-10-1-14 2z" fill="#fff" fillOpacity=".82" />
          <path d="M24 20v15" stroke="#1b2a4e" strokeOpacity=".25" strokeWidth="1.2" />
          <path className="logo-spark" d="M24 5.5l1.7 4.3 4.3 1.7-4.3 1.7L24 17.5l-1.7-4.3L18 11.5l4.3-1.7z" fill="url(#logo-gold)" />
          <path d="M12 39h24" stroke="url(#logo-gold)" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
      <span className="leading-none">
        <span className={`block font-display font-bold tracking-tight ${light ? 'text-white' : 'text-brand-dark'} ${lg ? 'text-4xl' : 'text-[1.4rem]'}`}>
          سنتر <span className={`transition-colors ${light ? 'text-gold' : 'text-brand group-hover:text-brand-dark'}`}>السنتر</span>
        </span>
        <span className={`mt-1.5 block font-semibold uppercase tracking-[0.24em] ${light ? 'text-white/70' : 'text-slate-500'} ${lg ? 'text-xs' : 'text-[10px]'}`} dir="ltr">Center El Center</span>
      </span>
    </Link>
  );
};

export const Spinner = () => (
  <div className="grid min-h-[40vh] place-items-center text-slate-500">
    <span className="flex items-center gap-3">
      <span className="size-5 animate-spin rounded-full border-2 border-brand-light border-t-brand" aria-hidden="true" />
      جاري التحميل…
    </span>
  </div>
);

export const Card = ({ className = '', children }) => (
  <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
);

export const Btn = ({ variant = 'primary', className = '', ...p }) => (
  <button
    {...p}
    className={`cursor-pointer rounded-xl px-5 py-2.5 font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${
      variant === 'primary' ? 'bg-brand text-white shadow-sm shadow-brand/25 hover:bg-brand-dark'
      : variant === 'outline' ? 'border border-brand text-brand hover:bg-brand-light'
      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'} ${className}`}
  />
);

export const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-semibold text-slate-700">{label}</span>
    {children}
  </label>
);
export const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand-light';

export const ErrorBox = ({ msg }) => msg ? <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{msg}</div> : null;
