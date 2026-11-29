import { Link } from 'react-router-dom';

export const Logo = ({ size = 'md' }) => (
  <Link to="/" className="flex items-center gap-3">
    <span className={`grid place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white font-extrabold shadow ${size === 'lg' ? 'size-16 text-3xl' : 'size-10 text-xl'}`}>س</span>
    <span className="leading-tight">
      <span className={`block font-extrabold text-brand-dark ${size === 'lg' ? 'text-3xl' : 'text-lg'}`}>سنتر السنتر</span>
      <span className="block text-xs text-slate-500">Center El Center</span>
    </span>
  </Link>
);

export const Spinner = () => <div className="min-h-[40vh] grid place-items-center text-slate-500">جاري التحميل…</div>;

export const Card = ({ className = '', children }) => (
  <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
);

export const Btn = ({ variant = 'primary', className = '', ...p }) => (
  <button
    {...p}
    className={`rounded-xl px-5 py-2.5 font-semibold transition disabled:opacity-50 ${
      variant === 'primary' ? 'bg-brand text-white hover:bg-brand-dark'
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

export const ErrorBox = ({ msg }) => msg ? <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{msg}</div> : null;
