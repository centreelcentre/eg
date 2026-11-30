import { Link } from 'react-router-dom';

export const Logo = ({ size = 'md', light = false }) => (
  <Link to="/" className="flex items-center gap-3">
    <span className={`grid place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark font-extrabold text-white shadow ${light ? 'ring-2 ring-gold' : ''} ${size === 'lg' ? 'size-16 text-3xl' : 'size-10 text-xl'}`}>س</span>
    <span className="leading-tight">
      <span className={`block font-extrabold ${light ? 'text-white' : 'text-brand-dark'} ${size === 'lg' ? 'text-3xl' : 'text-lg'}`}>سنتر السنتر</span>
      <span className={`block text-xs ${light ? 'text-white/70' : 'text-slate-500'}`}>Center El Center</span>
    </span>
  </Link>
);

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
