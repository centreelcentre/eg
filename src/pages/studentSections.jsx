import { useEffect, useState } from 'react';
import { Icon } from '../dropdown';
import { ytId } from '../lib/yt';
import { loadFile } from '../lib/fileStore';

// ---------- أدوات مشتركة ----------
export const I = {
  home: <><path d="M3 11 12 4l9 7" /><path d="M5 10v10h5v-6h4v6h5V10" /></>,
  play: <><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5 3.5-5 3.5z" /></>,
  quiz: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 14l2 2 4-4" /></>,
  file: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  pen: <><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  link: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  cap: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5" /></>,
};
export const ms = (t) => (t?.toMillis ? t.toMillis() : t ? new Date(t).getTime() : 0);
export const fmtDate = (t) => { const m = ms(t); return m ? new Date(m).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const TONES = { blue: 'bg-blue-50 text-blue-700', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700', violet: 'bg-violet-50 text-violet-700', slate: 'bg-slate-100 text-slate-600' };
export const Chip = ({ tone = 'slate', children }) => <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONES[tone]}`}>{children}</span>;

export const Empty = ({ icon, title, text }) => (
  <div className="grid place-items-center rounded-3xl border-2 border-dashed border-slate-200 bg-white px-6 py-16 text-center">
    <span className="grid size-16 place-items-center rounded-2xl bg-brand-light text-brand"><Icon className="size-8">{icon}</Icon></span>
    <h3 className="mt-4 text-lg font-bold">{title}</h3>
    <p className="mt-1 max-w-sm text-sm leading-7 text-slate-500">{text}</p>
  </div>
);
const Who = ({ x, ctx }) => (
  <>
    {x.subjectId && <Chip tone="blue">{ctx.sName(x.subjectId)}</Chip>}
    {x.teacherId && <span>أ. {ctx.tName(x.teacherId)}</span>}
  </>
);
const Row = ({ icon, tone = 'blue', title, sub, chips, end }) => (
  <li className="group flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:ring-brand/30">
    <span className={`grid size-12 shrink-0 place-items-center rounded-xl transition duration-300 group-hover:-rotate-6 group-hover:scale-110 ${TONES[tone]}`}><Icon className="size-6">{icon}</Icon></span>
    <div className="min-w-0 flex-1">
      <h3 className="font-bold leading-7">{title}</h3>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">{sub}</div>
    </div>
    <div className="flex flex-wrap items-center gap-2">{chips}{end}</div>
  </li>
);
const LinkBtn = ({ href, children }) => href ? (
  <a href={href} target="_blank" rel="noopener noreferrer" className="shine inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brand to-brand-dark px-4 py-2 text-sm font-bold text-white shadow-sm shadow-brand/25 transition hover:-translate-y-0.5 hover:shadow-md">
    {children}<Icon className="size-4">{I.link}</Icon>
  </a>) : null;

// ---------- الفيديوهات ----------
// الطالب لا يرى رابط الفيديو: نخزّن المعرّف فقط ونشغّل الفيديو داخل نافذة، مع علامة مائية باسم الطالب.
const embedSrc = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1`;
const vid = (v) => v.videoId || ytId(v.url);
const noMenu = (e) => e.preventDefault();

export function Videos({ items, ctx }) {
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const playable = items.filter(vid);
  if (!playable.length) return <Empty icon={I.play} title="لا توجد فيديوهات بعد" text="ستظهر هنا محاضرات مدرسيك بعد تفعيل اشتراكك ونشر المحتوى." />;
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {playable.map((v) => (
          <button key={v.id} type="button" onClick={() => setOpen(v)}
            className="group cursor-pointer overflow-hidden rounded-2xl bg-white text-start shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <div className="grid-dark relative grid aspect-video place-items-center">
              <span className="grid size-14 place-items-center rounded-full bg-white/95 text-brand shadow-lg transition duration-300 group-hover:scale-110"><Icon className="size-7"><path d="m9 7 8 5-8 5z" fill="currentColor" /></Icon></span>
            </div>
            <div className="p-4">
              <h3 className="font-bold leading-7">{v.title}</h3>
              {v.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{v.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><Who x={v} ctx={ctx} /></div>
            </div>
          </button>))}
      </div>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-brand-dark/80 p-4" role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)} onContextMenu={noMenu}>
          <div className="fade-in w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-video select-none bg-black" onContextMenu={noMenu}>
              <iframe className="size-full" src={embedSrc(vid(open))} title={open.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              {/* يغطي شريط العنوان وزر المشاركة/نسخ الرابط في أعلى المشغّل */}
              <div className="absolute inset-x-0 top-0 h-16" onContextMenu={noMenu} aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-16 start-4 text-xs font-bold text-white/40" aria-hidden="true">{ctx.student.fullName} • {ctx.student.phone}</span>
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <h3 className="font-bold">{open.title}</h3>
              <button type="button" onClick={() => setOpen(null)} className="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold hover:bg-slate-200">إغلاق</button>
            </div>
          </div>
        </div>)}
    </>
  );
}

// ---------- الاختبارات ----------
export function Exams({ items, ctx }) {
  if (!items.length) return <Empty icon={I.quiz} title="لا توجد اختبارات بعد" text="ستظهر هنا اختبارات مدرسيك ونتائجك بعد نشرها." />;
  return (
    <ul className="space-y-3">
      {items.map((x) => {
        const a = ctx.attempts.find((t) => t.examId === x.id);
        const st = !a ? ['لم تبدأ', 'slate'] : a.gradingStatus === 'graded' ? ['تم التصحيح', 'green'] : ['بانتظار التصحيح', 'amber'];
        const score = a?.gradingStatus === 'graded' && a.totalScore !== undefined ? `${a.totalScore}${x.totalMarks ? ` / ${x.totalMarks}` : ''}` : '';
        return (
          <Row key={x.id} icon={I.quiz} tone="green" title={x.title}
            sub={<><Who x={x} ctx={ctx} />{x.durationMin ? <span className="flex items-center gap-1"><Icon className="size-3.5">{I.clock}</Icon>{x.durationMin} دقيقة</span> : null}{x.questions?.length ? <span>{x.questions.length} سؤال</span> : null}</>}
            chips={<>{score && <span className="rounded-lg bg-emerald-600 px-3 py-1 text-sm font-bold text-white">{score}</span>}<Chip tone={st[1]}>{st[0]}</Chip></>}
            end={!a && <LinkBtn href={x.url}>فتح الاختبار</LinkBtn>} />);
      })}
    </ul>
  );
}

// ---------- الملفات ----------
// تحميل ملف مخزَّن داخل Firestore: نجمّع أجزاءه ثم نحفظه على جهاز الطالب
function Download({ x }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  const run = async () => {
    setBusy(true); setErr(false);
    try {
      const url = URL.createObjectURL(await loadFile(x.id, x));
      const a = document.createElement('a'); a.href = url; a.download = x.fileName || x.title;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch { setErr(true); } finally { setBusy(false); }
  };
  return (
    <>
      {err && <Chip tone="red">تعذر التحميل</Chip>}
      <button type="button" onClick={run} disabled={busy} className="shine inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-br from-brand to-brand-dark px-4 py-2 text-sm font-bold text-white shadow-sm shadow-brand/25 transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-wait disabled:opacity-70">
        {busy ? 'جاري التحميل…' : 'تحميل'}<Icon className="size-4"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" /></Icon>
      </button>
    </>
  );
}

const extOf = (u = '') => (u.split('?')[0].split('.').pop() || '').toLowerCase().slice(0, 4);
export function Files({ items, ctx }) {
  if (!items.length) return <Empty icon={I.file} title="لا توجد ملفات بعد" text="ستظهر هنا المذكرات والملخصات ونماذج الامتحانات التي ينشرها مدرسوك." />;
  return (
    <ul className="space-y-3">
      {items.map((x) => {
        const ext = extOf(x.fileName || x.url);
        return (
          <Row key={x.id} icon={I.file} tone={ext === 'pdf' ? 'red' : 'amber'} title={x.title}
            sub={<><Who x={x} ctx={ctx} />{ext && <span className="font-bold uppercase text-slate-400" dir="ltr">{ext}</span>}</>}
            end={x.kind === 'file' ? <Download x={x} /> : <LinkBtn href={x.url}>فتح الرابط</LinkBtn>} />);
      })}
    </ul>
  );
}

// ---------- الواجبات ----------
export function Assignments({ items, ctx }) {
  if (!items.length) return <Empty icon={I.pen} title="لا توجد واجبات بعد" text="ستظهر هنا واجباتك ومواعيد تسليمها ودرجاتك." />;
  return (
    <ul className="space-y-3">
      {items.map((x) => {
        const sub = ctx.subs.find((s) => s.assignmentId === x.id);
        const due = ms(x.dueAt);
        const days = due ? Math.ceil((due - Date.now()) / 86400000) : null;
        const st = sub ? (sub.status === 'graded' ? ['تم التصحيح', 'green'] : ['تم التسليم', 'blue'])
          : days !== null && days < 0 ? ['متأخر', 'red'] : days !== null ? [days === 0 ? 'يُسلَّم اليوم' : `متبقي ${days} يوم`, days <= 1 ? 'amber' : 'slate'] : ['مطلوب', 'slate'];
        return (
          <Row key={x.id} icon={I.pen} tone="violet" title={x.title}
            sub={<><Who x={x} ctx={ctx} />{due ? <span className="flex items-center gap-1"><Icon className="size-3.5">{I.clock}</Icon>التسليم: {fmtDate(x.dueAt)}</span> : null}</>}
            chips={<>{sub?.score !== undefined && <span className="rounded-lg bg-emerald-600 px-3 py-1 text-sm font-bold text-white">{sub.score}</span>}<Chip tone={st[1]}>{st[0]}</Chip></>}
            end={!sub && <LinkBtn href={x.url}>فتح الواجب</LinkBtn>} />);
      })}
    </ul>
  );
}

// ---------- المسابقات ----------
export function Contests({ items, ctx }) {
  if (!items.length) return <Empty icon={I.trophy} title="لا توجد مسابقات حاليًا" text="تابع هذا القسم، ستظهر هنا مسابقات المنصة وجوائزها فور الإعلان عنها." />;
  const now = Date.now();
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {items.map((x) => {
        const s = ms(x.startAt), e = ms(x.endAt);
        const st = s && now < s ? ['قريبًا', 'amber'] : e && now > e ? ['انتهت', 'slate'] : ['جارية الآن', 'green'];
        return (
          <article key={x.id} className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <span className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-gold via-amber-400 to-brand" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-12 place-items-center rounded-xl bg-amber-50 text-amber-600 transition duration-300 group-hover:-rotate-6 group-hover:scale-110"><Icon className="size-6">{I.trophy}</Icon></span>
              <Chip tone={st[1]}>{st[0]}</Chip>
            </div>
            <h3 className="mt-3 text-lg font-bold">{x.title}</h3>
            {x.description && <p className="mt-1 text-sm leading-7 text-slate-600">{x.description}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><Who x={x} ctx={ctx} /></div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {s ? <span>تبدأ: {fmtDate(x.startAt)}</span> : null}{e ? <span>تنتهي: {fmtDate(x.endAt)}</span> : null}
              {x.prize && <span className="font-bold text-amber-700">الجائزة: {x.prize}</span>}
            </div>
            {st[0] !== 'انتهت' && x.url && <div className="mt-4"><LinkBtn href={x.url}>شارك الآن</LinkBtn></div>}
          </article>);
      })}
    </div>
  );
}

// ---------- الشهادات ----------
export function Certificates({ items, ctx }) {
  if (!items.length) return <Empty icon={I.award} title="لا توجد شهادات بعد" text="ستظهر هنا شهاداتك فور إتمامك الكورسات واعتمادها من المدرس." />;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((c) => (
        <article key={c.id} className="group rounded-2xl bg-white p-1.5 shadow-lg ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-2xl">
          <div className="rounded-xl border-2 border-gold/70 p-5 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-gradient-to-br from-yellow-200 to-yellow-500 text-brand-dark shadow transition duration-300 group-hover:rotate-12 group-hover:scale-110"><Icon className="size-7">{I.award}</Icon></span>
            <p className="mt-3 font-display text-xl font-bold">شهادة إتمام الكورس</p>
            {c.title && <p className="mt-1 font-semibold text-brand">{c.title}</p>}
            <p className="mt-3 text-sm text-slate-500">باسم الطالب</p>
            <p className="font-bold">{ctx.student.fullName}</p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="font-semibold" dir="ltr">No. {c.number || c.id.slice(0, 8).toUpperCase()}</span>
              <span>{fmtDate(c.issuedAt || c.createdAt)}</span>
            </div>
            {c.teacherId && <p className="mt-2 text-xs text-slate-500">أ. {ctx.tName(c.teacherId)}</p>}
          </div>
        </article>))}
    </div>
  );
}
