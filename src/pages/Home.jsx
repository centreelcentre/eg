import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Logo, Btn } from '../ui';
import { waLink } from '../lib/phone';

const sel = 'h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand';
const initials = (n = '') => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');

const Art = () => (
  <svg viewBox="0 0 320 260" className="w-full max-w-sm" aria-hidden="true">
    <circle cx="160" cy="130" r="118" fill="#d6e4f7" />
    <rect x="82" y="176" width="156" height="22" rx="4" fill="#2c4fb3" />
    <rect x="94" y="154" width="140" height="22" rx="4" fill="#1fa971" />
    <rect x="106" y="132" width="124" height="22" rx="4" fill="#ffd43b" />
    <path d="M160 36 L252 76 L160 116 L68 76 Z" fill="#1b2a4e" />
    <path d="M112 98 v26 c0 12 96 12 96 0 v-26 l-48 22z" fill="#2c4fb3" />
    <path d="M244 82 v44" stroke="#ffd43b" strokeWidth="5" /><circle cx="244" cy="132" r="7" fill="#ffd43b" />
  </svg>
);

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
  const wa = waLink('مرحبًا، أريد الاستفسار عن منصة سنتر السنتر');
  const nav = [['#top', 'الرئيسية'], ['#teachers', 'المدرسون'], ['#features', 'المميزات'], ['#contact', 'تواصل معنا']];

  return (
    <div id="top" className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="hidden gap-8 text-sm font-semibold md:flex">{nav.map(([h, t]) => <a key={h} href={h} className="hover:text-brand">{t}</a>)}</nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="hidden sm:block"><Btn variant="outline" className="!py-2 text-sm">تسجيل الدخول</Btn></Link>
            <Link to="/register"><Btn className="!py-2 text-sm">حساب جديد</Btn></Link>
            <button className="grid size-10 place-items-center rounded-lg border border-slate-200 md:hidden" aria-label="القائمة" onClick={() => setMenu(!menu)}>☰</button>
          </div>
        </div>
        {menu && <nav className="flex flex-col gap-1 border-t border-slate-100 px-4 py-2 md:hidden">{[...nav, ['#/login', 'تسجيل الدخول'], ['#/teacher-login', 'دخول المعلمين']].map(([h, t]) => <a key={h} href={h} onClick={() => setMenu(false)} className="rounded-lg px-2 py-2 font-medium hover:bg-brand-light">{t}</a>)}</nav>}
      </header>

      <section className="bg-gradient-to-b from-[#e8f1fc] to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-10 md:grid-cols-2 md:pt-14">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.45] sm:text-4xl lg:text-5xl">منصتك التعليمية<br />لكل المراحل الدراسية</h1>
            <p className="mt-4 max-w-md text-lg leading-8 text-slate-600">اختر مرحلتك وصفك ومادتك، واشترك مع المدرس المناسب لك.</p>
          </div>
          <div className="hidden justify-center md:flex"><Art /></div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-6">
          <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 shadow-md ring-1 ring-slate-100">
            <select className={sel} value={f.stageId} onChange={(e) => setF({ stageId: e.target.value, gradeId: '', subjectId: '' })}><option value="">اختر المرحلة</option>{d.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <select className={sel} value={f.gradeId} onChange={(e) => setF({ ...f, gradeId: e.target.value, subjectId: '' })}><option value="">اختر الصف</option>{gradesOpt.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
            <select className={sel} value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })}><option value="">اختر المادة</option>{subjectsOpt.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <a href="#teachers"><Btn className="h-11 !bg-accent !py-0 hover:!brightness-95">ابحث</Btn></a>
          </div>
        </div>
      </section>

      <section id="teachers" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">نخبة من أفضل المدرسين</h2>
          {teachers.length > 8 && <button onClick={() => setShowAll(!showAll)} className="text-sm font-semibold text-brand">{showAll ? 'عرض أقل' : 'عرض الكل'}</button>}
        </div>
        {!loaded ? <p className="text-slate-500">جاري التحميل…</p>
          : shown.length === 0 ? <p className="rounded-xl bg-brand-light p-6 text-slate-600">{d.teachers.length ? 'لا يوجد مدرسون مطابقون لاختيارك.' : 'سيظهر المدرسون هنا فور إضافتهم من الإدارة.'}</p>
          : <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{shown.map((t) => (
              <div key={t.id} className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                {t.photoUrl ? <img src={t.photoUrl} alt="" className="size-20 rounded-full object-cover" />
                  : <span className="grid size-20 place-items-center rounded-full bg-brand-light text-2xl font-bold text-brand">{initials(t.fullName)}</span>}
                <h3 className="mt-3 font-bold">أ. {t.fullName}</h3>
                <div className="mt-2 flex flex-wrap justify-center gap-1">{(t.subjectIds || []).map(subjName).filter(Boolean).slice(0, 2).map((n) => <span key={n} className="rounded-md bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">{n}</span>)}</div>
                <Link to="/register" className="mt-4 w-full"><Btn className="w-full !py-2 text-sm">اشترك الآن</Btn></Link>
              </div>))}</div>}
      </section>

      <section id="features" className="bg-slate-50 py-12">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['محاضرات مرتبة', 'فيديوهات كل مادة مقسمة إلى وحدات ودروس.'], ['اختبارات وواجبات', 'حل الاختبارات وتسليم الواجبات ومتابعة الدرجات.'], ['مذكرات وملفات', 'ملخصات وملفات مراجعة ونماذج امتحانات.'], ['شهادات باسمك', 'شهادة برقم مميز عند إتمام الكورس.']].map(([t, x]) => (
            <div key={t} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200"><h3 className="font-bold text-brand">{t}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{x}</p></div>))}
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-brand-dark p-8 text-white">
          <div><h2 className="font-display text-2xl font-bold">محتاج مساعدة؟</h2><p className="mt-1 text-white/75">تواصل مع إدارة المنصة للاشتراك أو لاستعادة كلمة المرور.</p></div>
          {wa ? <a href={wa} target="_blank" rel="noreferrer"><Btn className="!bg-accent px-7">راسلنا على واتساب</Btn></a> : <span className="text-sm text-white/60">سيظهر زر واتساب بعد ضبط رقم الإدارة.</span>}
        </div>
      </section>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">© سنتر السنتر – Center El Center</footer>
    </div>
  );
}
