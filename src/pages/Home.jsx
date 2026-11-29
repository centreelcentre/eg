import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Logo, Btn } from '../ui';
import { waLink } from '../lib/phone';

const FEATURES = [
  ['محاضرات مرتبة', 'فيديوهات كل مادة مقسمة إلى وحدات ودروس، تتابعها بالترتيب.'],
  ['اختبارات وواجبات', 'تحل الاختبارات وتسلّم الواجبات، وترى درجتك وملاحظات المدرس.'],
  ['مذكرات وملفات', 'ملخصات وملفات مراجعة ونماذج امتحانات لكل مادة.'],
  ['شهادات باسمك', 'عند إتمام الكورس تحصل على شهادة برقم مميز.'],
];

export default function Home() {
  const [stages, setStages] = useState([]); const [grades, setGrades] = useState([]); const [subjects, setSubjects] = useState([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const get = async (c) => (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    Promise.all([get('stages'), get('grades'), get('subjects')])
      .then(([s, g, sub]) => { setStages(s); setGrades(g); setSubjects(sub); })
      .catch(() => {}).finally(() => setLoaded(true));
  }, []);
  const wa = waLink('مرحبًا، أريد الاستفسار عن منصة سنتر السنتر');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-brand-dark/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Logo />
          <nav className="hidden gap-7 text-sm font-medium md:flex">
            <a href="#stages">المراحل</a><a href="#features">المميزات</a><a href="#contact">تواصل معنا</a>
          </nav>
          <Link to="/login"><Btn>دخول الطلاب</Btn></Link>
        </div>
      </header>

      <section className="grid-paper border-b border-brand-dark/10">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="font-display text-4xl font-bold leading-[1.35] sm:text-5xl lg:text-6xl">مدرسوك ومواد صفك،<br />في مكان واحد</h1>
            <p className="mt-5 max-w-md text-lg leading-8 text-brand-dark/75">سجّل بصفك الدراسي، واشترك مع مدرسك، وذاكر بالفيديو والاختبارات والواجبات من أي جهاز.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register"><Btn className="px-7 py-3 text-lg">إنشاء حساب طالب</Btn></Link>
              <Link to="/login"><Btn variant="outline" className="bg-white px-7 py-3 text-lg">تسجيل الدخول</Btn></Link>
            </div>
            <p className="mt-5 text-sm text-brand-dark/70">مدرس؟ <Link to="/teacher-login" className="font-semibold text-brand underline underline-offset-4">ادخل من هنا</Link></p>
          </div>

          <aside id="stages" className="rounded-2xl border-2 border-brand-dark bg-white shadow-[8px_8px_0_0_var(--color-brand-dark)]">
            <div className="rounded-t-[14px] bg-gold px-5 py-3 font-display text-xl font-bold">اختر مرحلتك الدراسية</div>
            {!loaded ? <p className="p-5 text-brand-dark/60">جاري التحميل…</p>
              : stages.length === 0 ? <p className="p-5 text-brand-dark/70">لم تُضف أي مرحلة بعد. ستظهر هنا فور إضافتها من الإدارة.</p>
              : <ul>{stages.map((s) => (
                  <li key={s.id} className="border-b border-dashed border-brand-dark/25 last:border-0">
                    <Link to="/register" className="block px-5 py-4 transition hover:bg-brand-light">
                      <span className="block text-lg font-bold">{s.name}</span>
                      <span className="mt-1 block text-sm leading-6 text-brand-dark/70">{grades.filter((g) => g.stageId === s.id).map((g) => g.name).join('، ') || 'لم تُضف صفوف بعد'}</span>
                    </Link>
                  </li>))}
                </ul>}
          </aside>
        </div>
      </section>

      {subjects.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-2xl font-bold">المواد المتاحة</h2>
          <div className="mt-4 flex flex-wrap gap-2">{subjects.map((s) => <span key={s.id} className="rounded-lg border border-brand-dark/20 bg-white px-4 py-2 font-medium">{s.name}</span>)}</div>
          <p className="mt-3 text-sm text-brand-dark/65">بعد تسجيل الدخول تظهر لك المواد والمدرسون المناسبون لصفك فقط.</p>
        </section>
      )}

      <section id="features" className="bg-brand-dark text-white">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="font-display text-2xl font-bold">ماذا تجد في المنصة؟</h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {FEATURES.map(([t, d]) => (
              <div key={t} className="lg:border-s lg:border-white/20 lg:px-6 lg:first:border-s-0 lg:first:ps-0">
                <h3 className="text-lg font-bold text-gold">{t}</h3>
                <p className="mt-2 leading-7 text-white/80">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border-2 border-brand-dark bg-white p-8">
          <div>
            <h2 className="font-display text-2xl font-bold">محتاج مساعدة؟</h2>
            <p className="mt-2 text-brand-dark/75">تواصل مع إدارة المنصة للاشتراك أو لاستعادة كلمة المرور.</p>
          </div>
          {wa ? <a href={wa} target="_blank" rel="noreferrer"><Btn className="!bg-green-700 px-7 py-3 text-lg hover:!bg-green-800">راسلنا على واتساب</Btn></a>
              : <span className="text-sm text-brand-dark/60">سيظهر زر واتساب بعد ضبط رقم الإدارة.</span>}
        </div>
      </section>
      <footer className="border-t border-brand-dark/10 py-6 text-center text-sm text-brand-dark/65">© سنتر السنتر – Center El Center</footer>
    </div>
  );
}
