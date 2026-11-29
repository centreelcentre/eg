import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Logo, Card, Btn } from '../ui';
import { waLink } from '../lib/phone';

const FEATURES = [
  ['🎬', 'محاضرات فيديو منظمة', 'دروس مرتبة حسب الوحدات والدروس داخل مشغل مدمج.'],
  ['📝', 'اختبارات وواجبات إلكترونية', 'تصحيح تلقائي ومتابعة للنتائج والدرجات.'],
  ['📚', 'مذكرات وملفات', 'مكتبة ملفات لكل مادة متاحة للمشتركين فقط.'],
  ['🏅', 'شهادات معتمدة', 'شهادة بالاسم ورقم مميز عند إتمام الكورس.'],
];

export default function Home() {
  const [stages, setStages] = useState([]); const [grades, setGrades] = useState([]); const [subjects, setSubjects] = useState([]);
  useEffect(() => {
    const get = async (c) => (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    Promise.all([get('stages'), get('grades'), get('subjects')]).then(([s, g, sub]) => { setStages(s); setGrades(g); setSubjects(sub); }).catch(() => {});
  }, []);
  const wa = waLink('مرحبًا، أريد الاستفسار عن منصة سنتر السنتر');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-3">
          <Logo />
          <nav className="hidden gap-5 text-sm font-semibold text-slate-600 md:flex">
            <a href="#stages">المراحل</a><a href="#features">المميزات</a><a href="#contact">تواصل معنا</a>
          </nav>
          <Link to="/login"><Btn variant="outline">دخول الطلاب</Btn></Link>
        </div>
      </header>

      <section className="bg-gradient-to-br from-brand to-brand-dark text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center fade-in">
          <h1 className="text-4xl font-extrabold md:text-5xl">سنتر السنتر</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-brand-light">منصة تعليمية متكاملة تجمع أفضل المدرسين والمواد لكل المراحل الدراسية في مكان واحد، تتعلم فيه في أي وقت ومن أي جهاز.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register"><Btn className="!bg-gold hover:!bg-amber-600">إنشاء حساب طالب جديد</Btn></Link>
            <Link to="/login"><Btn variant="ghost">تسجيل دخول الطلاب</Btn></Link>
            <Link to="/teacher-login"><Btn variant="ghost">دخول المعلمين</Btn></Link>
          </div>
        </div>
      </section>

      <section id="stages" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold">المراحل الدراسية</h2>
        {stages.length === 0 ? <p className="text-slate-500">ستظهر المراحل الدراسية هنا فور إضافتها من الإدارة.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stages.map((s) => (
              <Card key={s.id}>
                <h3 className="font-bold text-brand-dark">{s.name}</h3>
                <p className="mt-2 text-sm text-slate-600">{grades.filter((g) => g.stageId === s.id).map((g) => g.name).join(' • ') || '—'}</p>
              </Card>
            ))}
          </div>
        )}
        {subjects.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-4 text-2xl font-bold">المواد الدراسية</h2>
            <div className="flex flex-wrap gap-2">{subjects.map((s) => <span key={s.id} className="rounded-full bg-brand-light px-4 py-1.5 text-sm font-semibold text-brand-dark">{s.name}</span>)}</div>
            <p className="mt-3 text-sm text-slate-500">تظهر صفحات المدرسين بعد تسجيل الدخول حسب مرحلتك.</p>
          </div>
        )}
      </section>

      <section id="features" className="bg-white py-12">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-6 text-2xl font-bold">مميزات المنصة</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(([i, t, d]) => <Card key={t} className="text-center"><div className="text-4xl">{i}</div><h3 className="mt-2 font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></Card>)}
          </div>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl px-4 py-12 text-center">
        <h2 className="text-2xl font-bold">تواصل معنا</h2>
        <p className="mt-2 text-slate-600">للاستفسار أو الدعم تواصل مع إدارة المنصة.</p>
        {wa ? <a href={wa} target="_blank" rel="noreferrer"><Btn className="mt-4 !bg-green-600 hover:!bg-green-700">💬 تواصل عبر واتساب</Btn></a> : <p className="mt-3 text-sm text-slate-400">سيظهر زر واتساب بعد ضبط رقم الإدارة.</p>}
      </section>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">© سنتر السنتر – Center El Center</footer>
    </div>
  );
}
