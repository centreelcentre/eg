import { useEffect, useRef, useState } from 'react';

export const Icon = ({ children, className = 'size-7' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{children}</svg>
);

// قائمة منسدلة مخصصة (بديل عن select الأصلي) – تدعم الكيبورد والإغلاق بالضغط خارجها
export const Dropdown = ({ icon, label, value, onChange, options, placeholder, disabled = false }) => {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const ref = useRef(null);
  const items = [{ id: '', name: placeholder }, ...options];
  const cur = options.find((o) => o.id === value);

  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  useEffect(() => { if (open) ref.current?.querySelector('[data-hi="true"]')?.scrollIntoView({ block: 'nearest' }); }, [hi, open]);

  const openMenu = () => { setHi(Math.max(0, items.findIndex((o) => o.id === value))); setOpen(true); };
  const choose = (o) => { onChange(o.id); setOpen(false); };
  const onKey = (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) openMenu(); else setHi((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
    } else if ((e.key === 'Enter' || e.key === ' ') && open) { e.preventDefault(); choose(items[hi] ?? items[0]); }
  };

  return (
    <div ref={ref} className="relative min-w-0 flex-1 basis-44">
      <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-label={label} disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())} onKeyDown={onKey}
        className={`block w-full rounded-2xl px-4 pb-2 pt-2.5 text-start ring-1 transition duration-200 ${disabled ? 'cursor-not-allowed bg-slate-100 opacity-60 ring-slate-200' : open ? 'cursor-pointer bg-white shadow-md ring-2 ring-brand' : 'cursor-pointer bg-slate-50 ring-slate-200 hover:bg-white hover:ring-slate-300'}`}>
        <span className={`flex items-center gap-1.5 text-[11px] font-bold transition ${open ? 'text-brand' : 'text-slate-500'}`}><Icon className="size-3.5">{icon}</Icon>{label}</span>
        <span className={`mt-1 block truncate pe-6 text-sm font-semibold ${cur ? 'text-brand-dark' : 'text-slate-400'}`}>{cur ? cur.name : placeholder}</span>
        <Icon className={`pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 transition duration-200 ${open ? 'rotate-180 text-brand' : 'text-slate-400'}`}><path d="m6 9 6 6 6-6" /></Icon>
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="fade-in absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-2xl shadow-brand-dark/20 ring-1 ring-slate-200">
          {items.map((o, i) => {
            const on = o.id === value;
            return (
              <li key={o.id || 'none'} role="option" aria-selected={on} data-hi={i === hi} onMouseEnter={() => setHi(i)} onClick={() => choose(o)}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${i === hi ? 'bg-brand-light' : ''} ${on ? 'text-brand' : o.id === '' ? 'text-slate-400' : 'text-brand-dark'}`}>
                <span className="flex-1 truncate">{o.name}</span>
                {on && <Icon className="size-4"><path d="m5 12 5 5 9-10" /></Icon>}
              </li>);
          })}
          {options.length === 0 && <li className="px-3 py-2 text-sm text-slate-400">لا توجد خيارات متاحة</li>}
        </ul>)}
    </div>
  );
};
