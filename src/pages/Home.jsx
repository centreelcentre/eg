import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Logo, Btn } from '../ui';

const initials = (n = '') => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');

// لكل مادة رمز ولون يميزها (يتحدد من اسم المادة المكتوب في لوحة الإدارة)
const STYLES = [
  { re: /math|رياض/i, sym: '∑', tile: 'bg-blue-50 text-blue-800', fill: 'bg-blue-600' },
  { re: /ict|computer|حاسب|كمبيوتر|تكنولوجيا/i, sym: '</>', tile: 'bg-violet-50 text-violet-800', fill: 'bg-violet-600' },
  { re: /french|français|فرنس/i, sym: 'Fr', tile: 'bg-rose-50 text-rose-800', fill: 'bg-rose-600' },
  { re: /english|انجليز|إنجليز/i, sym: 'En', tile: 'bg-emerald-50 text-emerald-800', fill: 'bg-emerald-600' },
  { re: /arab|عرب/i, sym: 'ع', tile: 'bg-amber-50 text-amber-800', fill: 'bg-amber-500' },
  { re: /chem|كيمي/i, sym: 'H2O', tile: 'bg-teal-50 text-teal-800', fill: 'bg-teal-600' },
  { re: /bio|أحياء|احياء/i, sym: 'DNA', tile: 'bg-lime-50 text-lime-800', fill: 'bg-lime-600' },
  { re: /physic|فيزي/i, sym: 'Φ', tile: 'bg-sky-50 text-sky-800', fill: 'bg-sky-600' },
  { re: /scien|علوم/i, sym: 'Sc', tile: 'bg-cyan-50 text-cyan-800', fill: 'bg-cyan-600' },
  { re: /social|دراسات|history|تاريخ|geo|جغراف/i, sym: 'DS', tile: 'bg-orange-50 text-orange-800', fill: 'bg-orange-600' },
];
const styleOf = (name = '') => STYLES.find((s) => s.re.test(name)) || { sym: name.trim()[0] || '؟', tile: 'bg-slate-100 text-slate-700', fill: 'bg-slate-500' };

// تظهر فقط لو لم تُضف مواد من الإدارة بعد
const SHOWCASE = ['Maths', 'ICT', 'French', 'English', 'العربية', 'Science'].map((name) => ({ id: name, name, demo: true }));

const go = (id) => {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
};

const Icon = ({ children, className = 'size-7' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{children}</svg>
);
const STEPS = [
  { t: 'أنشئ حسابك', x: 'سجّل بياناتك في دقيقة واحدة وادخل إلى لوحتك الشخصية.', icon: <><path d="M15 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M16 11h6" /></> },
  { t: 'اختر مدرسك', x: 'حدّد المرحلة والصف والمادة، ثم اشترك مع المدرس المناسب لك.', icon: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></> },
  { t: 'ابدأ المذاكرة', x: 'شاهد المحاضرات، وحل الاختبارات، وسلّم الواجبات من مكان واحد.', icon: <><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5 3.5-5 3.5z" /></> },
];

const SubjectBook = ({ s, active, onPick }) => {
  const st = styleOf(s.name);
  const cls = `flex items-center gap-3 rounded-xl bg-white p-3 text-start text-brand-dark shadow-sm transition ${active ? 'ring-2 ring-gold' : 'ring-1 ring-white/20'} ${s.demo ? '' : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md'}`;
  const inner = (
    <>
      <span className={`h-12 w-1.5 shrink-0 rounded-full ${st.fill}`} aria-hidden="true" />
      <span className={`grid size-12 shrink-0 place-items-center rounded-lg font-display text-lg font-bold ${st.tile}`} dir="ltr">{st.sym}</span>
      <span className="min-w-0 truncate font-bold">{s.name}</span>
    </>
  );
  return s.demo
    ? <div className={cls}>{inner}</div>
    : <button type="button" className={cls} aria-pressed={active} onClick={() => onPick(s.id)}>{inner}</button>;
};

const FACEBOOK = 'https://www.facebook.com/profile.php?id=61561671912514';
const WHATSAPP = ['01124150115', '01558186187'];
const waUrl = (n) => `https://wa.me/2${n}?text=${encodeURIComponent('مرحبًا، أريد الاستفسار عن منصة سنتر السنتر')}`;
const WaIcon = ({ className }) => <Icon className={className}><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5z" /><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.2-1.2-1.8-1-.8.7c-.8-.4-1.5-1.1-1.9-1.9l.7-.8-1-1.8z" /></Icon>;
const FbIcon = ({ className }) => <Icon className={className}><path fill="currentColor" stroke="none" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21z" /></Icon>;

const Dropdown = ({ icon, label, value, onChange, options, placeholder }) => {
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
      <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => (open ? setOpen(false) : openMenu())} onKeyDown={onKey}
        className={`block w-full cursor-pointer rounded-2xl px-4 pb-2 pt-2.5 text-start ring-1 transition duration-200 ${open ? 'bg-white shadow-md ring-2 ring-brand' : 'bg-slate-50 ring-slate-200 hover:bg-white hover:ring-slate-300'}`}>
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
                {on && <Icon className="size-4">{CHECK}</Icon>}
              </li>);
          })}
          {options.length === 0 && <li className="px-3 py-2 text-sm text-slate-400">لا توجد خيارات متاحة</li>}
        </ul>)}
    </div>
  );
};
const ContactCard = ({ href, label, sub, tone, pulse, children, className = '' }) => (
  <a href={href} target="_blank" rel="noreferrer" className={`shine group relative flex items-center gap-4 rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 transition duration-300 hover:-translate-y-1 hover:bg-white/15 hover:ring-white/30 ${className}`}>
    <span className={`relative grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition duration-300 group-hover:-rotate-6 group-hover:scale-110 ${tone}`}>
      {pulse && <span className="pulse-ring absolute inset-0 rounded-2xl text-[#25D366]" aria-hidden="true" />}
      {children}
    </span>
    <span className="min-w-0 flex-1"><span className="block text-lg font-bold">{label}</span><span className="block text-sm text-white/70">{sub}</span></span>
    <Icon className="size-5 translate-x-1 text-white/0 transition duration-300 group-hover:translate-x-0 group-hover:text-white"><path d="M15 6l-6 6 6 6" /></Icon>
  </a>
);

const FeatureHead = ({ icon, tone, t, x, dark }) => (
  <div>
    <span className={`grid size-12 place-items-center rounded-2xl ${tone}`}><Icon className="size-6">{icon}</Icon></span>
    <h3 className={`mt-4 text-xl font-bold ${dark ? 'text-white' : 'text-brand-dark'}`}>{t}</h3>
    <p className={`mt-2 text-sm leading-7 ${dark ? 'text-white/75' : 'text-slate-600'}`}>{x}</p>
  </div>
);
const cardCls = 'group relative overflow-hidden rounded-3xl p-6 shadow-sm ring-1 transition duration-300 hover:-translate-y-1 hover:shadow-xl';
const CHECK = <path d="m5 12 5 5 9-10" />;

export default function Home() {
  const [d, setD] = useState({ stages: [], grades: [], subjects: [], teachers: [] });
  const [loaded, setLoaded] = useState(false);
  const [f, setF] = useState({ stageId: '', gradeId: '', subjectId: '' });
  const [showAll, setShowAll] = useState(false); const [menu, setMenu] = useState(false);

  useEffect(() => {
    const get = async (c) => { try { return (await getDocs(collection(db, c))).docs.map((x) => ({ id: x.id, ...x.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); } catch { return []; } };
    Promise.all(['stages', 'grades', 'subjects', 'teachers'].map(get)).then(([stages, grades, subjects, teachers]) => { setD({ stages, grades, subjects, teachers }); setLoaded(true); });
  }, []);

  const gradesOpt = d.grades.filter((g) => !f.stageId || g.stageId === f.stageId);
  const subjectsOpt = d.subjects.filter((s) => !f.gradeId || (s.gradeIds || []).includes(f.gradeId));
  const stageGrades = new Set(d.grades.filter((g) => g.stageId === f.stageId).map((g) => g.id));
  const teachers = d.teachers.filter((t) => (t.assignments || []).map((a) => a.split('_')).some(([s, g]) =>
    (!f.subjectId || s === f.subjectId) && (f.gradeId ? g === f.gradeId : !f.stageId || stageGrades.has(g))));
  const shown = showAll ? teachers : teachers.slice(0, 8);
  const subjName = (id) => d.subjects.find((s) => s.id === id)?.name;
  const nav = [['top', 'الرئيسية'], ['teachers', 'المدرسون'], ['how', 'كيف تبدأ'], ['features', 'المميزات'], ['contact', 'تواصل معنا']];
  const hasFilter = f.stageId || f.gradeId || f.subjectId;
  const heroSubjects = (d.subjects.length ? d.subjects : SHOWCASE).slice(0, 6);
  const pick = (id) => { setF({ stageId: '', gradeId: '', subjectId: f.subjectId === id ? '' : id }); setShowAll(false); go('teachers'); };

  return (
    <div id="top" className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="hidden gap-7 text-sm font-semibold text-slate-700 md:flex">{nav.map(([id, t]) => <button key={id} type="button" onClick={() => go(id)} className="cursor-pointer transition hover:text-brand">{t}</button>)}</nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="hidden sm:block"><Btn variant="outline" className="!py-2 text-sm">تسجيل الدخول</Btn></Link>
            <Link to="/register"><Btn className="!py-2 text-sm">حساب جديد</Btn></Link>
            <button type="button" className="grid size-10 cursor-pointer place-items-center rounded-lg border border-slate-200 md:hidden" aria-label="القائمة" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? '✕' : '☰'}</button>
          </div>
        </div>
        {menu && (
          <nav className="flex flex-col gap-1 border-t border-slate-100 px-4 py-2 md:hidden">
            {nav.map(([id, t]) => <button key={id} type="button" onClick={() => { setMenu(false); go(id); }} className="rounded-lg px-2 py-2 text-start font-medium hover:bg-brand-light">{t}</button>)}
            <Link to="/login" onClick={() => setMenu(false)} className="rounded-lg px-2 py-2 font-medium hover:bg-brand-light">تسجيل الدخول</Link>
            <Link to="/teacher-login" onClick={() => setMenu(false)} className="rounded-lg px-2 py-2 font-medium hover:bg-brand-light">دخول المعلمين</Link>
          </nav>
        )}
      </header>

      <section className="grid-dark text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-24 pt-12 md:grid-cols-[1.1fr_1fr] md:pb-28 md:pt-16">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.5] sm:text-4xl lg:text-5xl">كل المواد الدراسية<br />مع أفضل المدرسين في مكان واحد</h1>
            <p className="mt-4 max-w-md text-lg leading-8 text-white/80">اختر مرحلتك وصفك ومادتك، واشترك مع المدرس المناسب لك.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/register"><Btn className="!bg-accent px-7 !shadow-none hover:!brightness-95">ابدأ الآن</Btn></Link>
              <Btn variant="outline" className="!border-white/40 !text-white hover:!bg-white/10" onClick={() => go('teachers')}>تصفح المدرسين</Btn>
            </div>
            {loaded && d.teachers.length > 0 && d.subjects.length > 0 && (
              <p className="mt-6 text-sm text-white/70">اختر من بين {d.teachers.length} مدرس في {d.subjects.length} مادة دراسية.</p>
            )}
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-white/80">اضغط على المادة لعرض مدرسيها</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {heroSubjects.map((s) => <SubjectBook key={s.id} s={s} active={f.subjectId === s.id} onPick={pick} />)}
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-14 max-w-6xl px-4">
        <div className="relative rounded-3xl bg-white p-3 shadow-2xl shadow-brand-dark/25 ring-1 ring-slate-200 transition duration-300 hover:shadow-brand-dark/35 md:p-4">
          <span className="pointer-events-none absolute inset-x-8 top-0 h-1 rounded-b-full bg-gradient-to-l from-gold via-accent to-brand" aria-hidden="true" />
          <div className="flex flex-wrap items-stretch gap-3">
            <Dropdown label="المرحلة" placeholder="اختر المرحلة" icon={<><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></>} value={f.stageId} options={d.stages} onChange={(v) => setF({ stageId: v, gradeId: '', subjectId: '' })} />
            <Dropdown label="الصف" placeholder="اختر الصف" icon={<><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>} value={f.gradeId} options={gradesOpt} onChange={(v) => setF({ ...f, gradeId: v, subjectId: '' })} />
            <Dropdown label="المادة" placeholder="اختر المادة" icon={<><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5" /></>} value={f.subjectId} options={subjectsOpt} onChange={(v) => setF({ ...f, subjectId: v })} />
            <button type="button" onClick={() => go('teachers')} className="shine group relative flex min-h-14 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-emerald-400 to-accent px-8 font-bold text-white shadow-lg shadow-accent/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0">
              <Icon className="size-5 transition duration-300 group-hover:scale-110"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon>ابحث
            </button>
          </div>
          {loaded && (
            <p className="mt-3 flex flex-wrap items-center gap-2 px-1 text-xs text-slate-500">
              <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
              {hasFilter ? `${teachers.length} مدرس يطابق اختيارك` : `${d.teachers.length} مدرس متاح على المنصة`}
            </p>)}
        </div>
      </div>

      <section id="teachers" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">نخبة من أفضل المدرسين</h2>
          <div className="flex items-center gap-4">
            {hasFilter && <button type="button" onClick={() => setF({ stageId: '', gradeId: '', subjectId: '' })} className="cursor-pointer rounded-full bg-brand-light px-3 py-1 text-sm font-semibold text-brand hover:bg-blue-100">مسح الاختيار ✕</button>}
            {teachers.length > 8 && <button type="button" onClick={() => setShowAll(!showAll)} className="cursor-pointer text-sm font-semibold text-brand">{showAll ? 'عرض أقل' : 'عرض الكل'}</button>}
          </div>
        </div>
        {!loaded ? <p className="text-slate-500">جاري التحميل…</p>
          : shown.length === 0 ? <p className="rounded-xl bg-brand-light p-6 text-slate-600">{d.teachers.length ? 'لا يوجد مدرسون مطابقون لاختيارك. جرّب مادة أو صفًا آخر.' : 'سيظهر المدرسون هنا فور إضافتهم من الإدارة.'}</p>
          : <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{shown.map((t) => {
              const names = (t.subjectIds || []).map(subjName).filter(Boolean);
              return (
                <div key={t.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-center shadow-sm">
                  <div className={`h-1.5 ${names.length ? styleOf(names[0]).fill : 'bg-brand'}`} aria-hidden="true" />
                  <div className="flex flex-1 flex-col items-center p-4">
                    {t.photoUrl ? <img src={t.photoUrl} alt="" className="size-20 rounded-full object-cover ring-4 ring-brand-light" />
                      : <span className="grid size-20 place-items-center rounded-full bg-brand-light text-2xl font-bold text-brand">{initials(t.fullName)}</span>}
                    <h3 className="mt-3 font-bold">أ. {t.fullName}</h3>
                    <div className="mt-2 flex flex-wrap justify-center gap-1.5">{names.slice(0, 3).map((n) => <span key={n} className={`rounded-md px-2 py-0.5 text-xs font-semibold ${styleOf(n).tile}`}>{n}</span>)}</div>
                    <Link to="/register" className="mt-auto w-full pt-4"><Btn className="w-full !py-2 text-sm">اشترك الآن</Btn></Link>
                  </div>
                </div>
              );
            })}</div>}
      </section>

      <section id="how" className="grid-paper scroll-mt-20 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold">كيف تبدأ؟</h2>
              <p className="mt-2 text-slate-600">ثلاث خطوات بسيطة وتبدأ رحلتك الدراسية.</p>
            </div>
            <Link to="/register"><Btn className="px-7">ابدأ الآن</Btn></Link>
          </div>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((st, i) => (
              <li key={st.t} className="group relative rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-brand/30">
                <span className="pointer-events-none absolute top-3 end-5 select-none font-display text-7xl font-bold text-slate-100 transition group-hover:text-brand-light" aria-hidden="true">0{i + 1}</span>
                <span className="relative grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-lg shadow-brand/30 transition group-hover:scale-105"><Icon>{st.icon}</Icon></span>
                <h3 className="relative mt-5 text-lg font-bold">{st.t}</h3>
                <p className="relative mt-2 text-sm leading-7 text-slate-600">{st.x}</p>
                <span className="absolute inset-x-0 bottom-0 h-1 origin-center rounded-b-2xl scale-x-0 bg-gold transition duration-300 group-hover:scale-x-100" aria-hidden="true" />
                {i < STEPS.length - 1 && <Icon className="absolute -end-7 top-12 hidden size-6 text-brand/40 md:block"><path d="M15 6l-6 6 6 6" /></Icon>}
              </li>))}
          </ol>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-bold">كل ما تحتاجه للمذاكرة</h2>
          <p className="mt-2 text-slate-600">منصة واحدة تجمع المحاضرات والاختبارات والمذكرات والشهادات.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-6">
          <article className={`${cardCls} bg-white ring-slate-200 md:col-span-4`}>
            <div className="grid items-center gap-6 sm:grid-cols-2">
              <FeatureHead icon={<><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5 3.5-5 3.5z" /></>} tone="bg-blue-50 text-blue-700" t="محاضرات مرتبة" x="فيديوهات كل مادة مقسمة إلى وحدات ودروس." />
              <div className="space-y-2.5 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                {[['الدرس الأول', 'done'], ['الدرس الثاني', 'play'], ['الدرس الثالث', 'idle']].map(([n, st]) => (
                  <div key={n} className={`flex items-center gap-3 rounded-xl p-2.5 ${st === 'play' ? 'bg-white shadow-sm ring-1 ring-brand/30' : ''}`}>
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${st === 'done' ? 'bg-emerald-100 text-emerald-700' : st === 'play' ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500'}`}>
                      <Icon className="size-4">{st === 'done' ? CHECK : <path d="m9 7 8 5-8 5z" />}</Icon>
                    </span>
                    <span className="flex-1"><span className="block text-sm font-semibold">{n}</span><span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-200"><span className={`block h-full rounded-full ${st === 'done' ? 'w-full bg-emerald-500' : st === 'play' ? 'w-1/2 bg-brand' : 'w-0'}`} /></span></span>
                  </div>))}
              </div>
            </div>
          </article>

          <article className={`${cardCls} bg-white ring-slate-200 md:col-span-2`}>
            <FeatureHead icon={<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 14l2 2 4-4" /></>} tone="bg-emerald-50 text-emerald-700" t="اختبارات وواجبات" x="حل الاختبارات وتسليم الواجبات ومتابعة الدرجات." />
            <div className="mt-5 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <span className="block h-2.5 w-3/4 rounded bg-slate-200" /><span className="mt-2 block h-2.5 w-1/2 rounded bg-slate-200" />
              <div className="mt-4 space-y-2">
                {['أ', 'ب', 'ج'].map((l, i) => (
                  <div key={l} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold ${i === 1 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>
                    <span>{l}</span><span className="h-2 flex-1 rounded bg-current opacity-20" />{i === 1 && <Icon className="size-4">{CHECK}</Icon>}
                  </div>))}
              </div>
            </div>
          </article>

          <article className={`${cardCls} bg-white ring-slate-200 md:col-span-2`}>
            <FeatureHead icon={<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>} tone="bg-amber-50 text-amber-700" t="مذكرات وملفات" x="ملخصات وملفات مراجعة ونماذج امتحانات." />
            <div className="mt-5 space-y-2">
              {['مذكرة المراجعة', 'نماذج امتحانات', 'ملخص الوحدة'].map((n) => (
                <div key={n} className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200 transition group-hover:bg-white">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-red-50 text-[10px] font-bold text-red-600" dir="ltr">PDF</span>
                  <span className="flex-1 truncate text-sm font-semibold">{n}</span>
                  <Icon className="size-4 text-slate-400"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" /></Icon>
                </div>))}
            </div>
          </article>

          <article className={`${cardCls} grid-dark text-white ring-white/10 md:col-span-4`}>
            <div className="grid items-center gap-8 sm:grid-cols-2">
              <FeatureHead dark icon={<><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></>} tone="bg-gold text-brand-dark" t="شهادات باسمك" x="شهادة برقم مميز عند إتمام الكورس." />
              <div className="-rotate-2 rounded-xl bg-white p-1 shadow-2xl transition duration-300 group-hover:rotate-0">
                <div className="rounded-lg border-2 border-gold/70 p-4 text-center text-brand-dark">
                  <p className="font-display text-lg font-bold">شهادة إتمام الكورس</p>
                  <p className="mt-1 text-xs text-slate-500">باسم الطالب</p>
                  <span className="mx-auto mt-3 block h-2.5 w-2/3 rounded bg-slate-200" />
                  <div className="mt-4 flex items-end justify-between">
                    <span className="text-[10px] font-semibold text-slate-400" dir="ltr">No. 000000</span>
                    <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-yellow-200 to-yellow-500 text-brand-dark shadow"><Icon className="size-5">{CHECK}</Icon></span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16">
        <div className="grid-dark grid items-center gap-8 rounded-3xl p-8 text-white md:grid-cols-[1fr_1.3fr] md:p-10">
          <div>
            <h2 className="font-display text-3xl font-bold">محتاج مساعدة؟</h2>
            <p className="mt-2 leading-8 text-white/75">تواصل مع إدارة المنصة للاشتراك أو لاستعادة كلمة المرور.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {WHATSAPP.map((n, i) => (
              <ContactCard key={n} href={waUrl(n)} label="واتساب" sub={i === 0 ? 'الخط الأول' : 'الخط الثاني'} tone="from-[#4ade80] to-[#16a34a] shadow-green-500/40" pulse><WaIcon className="size-7" /></ContactCard>))}
            <ContactCard href={FACEBOOK} label="فيسبوك" sub="تابعنا على فيسبوك" tone="from-[#4aa3ff] to-[#1257d6] shadow-blue-500/40" className="sm:col-span-2"><FbIcon className="size-7" /></ContactCard>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6">
          <Logo />
          <nav className="flex gap-5 text-sm font-semibold text-slate-600">
            <Link to="/login" className="hover:text-brand">تسجيل الدخول</Link>
            <Link to="/register" className="hover:text-brand">حساب جديد</Link>
            <Link to="/teacher-login" className="hover:text-brand">دخول المعلمين</Link>
          </nav>
          <div className="flex gap-2">
            {WHATSAPP.map((n, i) => <a key={n} href={waUrl(n)} target="_blank" rel="noreferrer" aria-label={i === 0 ? 'واتساب الخط الأول' : 'واتساب الخط الثاني'} className="grid size-10 place-items-center rounded-full bg-white text-[#25D366] ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:bg-[#25D366] hover:text-white hover:shadow-lg"><WaIcon className="size-5" /></a>)}
            <a href={FACEBOOK} target="_blank" rel="noreferrer" aria-label="فيسبوك" className="grid size-10 place-items-center rounded-full bg-white text-[#1877F2] ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:bg-[#1877F2] hover:text-white hover:shadow-lg"><FbIcon className="size-5" /></a>
          </div>
          <p className="w-full text-sm text-slate-500 sm:w-auto">© سنتر السنتر – Center El Center</p>
        </div>
      </footer>
    </div>
  );
}
