import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, doc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { useAuth } from '../auth';
import { Logo, Card, Btn, Field, inputCls, ErrorBox } from '../ui';
import { GOVERNORATES, normalizePhone, phoneToEmail } from '../lib/phone';

export default function Register() {
  const { refresh } = useAuth();
  const nav = useNavigate();
  const [stages, setStages] = useState([]); const [grades, setGrades] = useState([]);
  const [f, setF] = useState({ fullName: '', phone: '', whatsapp: '', governorate: '', stageId: '', gradeId: '', password: '', password2: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [loaded, setLoaded] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'stageId' ? { gradeId: '' } : {}) });

  useEffect(() => {
    (async () => {
      const [s, g] = await Promise.all([getDocs(collection(db, 'stages')), getDocs(collection(db, 'grades'))]);
      const sort = (a, b) => (a.order ?? 0) - (b.order ?? 0);
      setStages(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sort));
      setGrades(g.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sort));
      setLoaded(true);
    })().catch(() => setLoaded(true));
  }, []);

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.fullName.trim().split(/\s+/).length < 2) return setErr('اكتب الاسم الكامل (اسمان على الأقل)');
    if (!normalizePhone(f.phone)) return setErr('رقم الهاتف غير صحيح');
    if (!normalizePhone(f.whatsapp)) return setErr('رقم الواتساب غير صحيح');
    if (!f.governorate || !f.gradeId) return setErr('اختر المحافظة والمرحلة والصف');
    if (f.password.length < 8) return setErr('كلمة المرور يجب ألا تقل عن 8 خانات');
    if (f.password !== f.password2) return setErr('كلمتا المرور غير متطابقتين');
    setBusy(true);
    const phone = normalizePhone(f.phone);
    const grade = grades.find((g) => g.id === f.gradeId);
    let created = null;
    try {
      created = (await createUserWithEmailAndPassword(auth, phoneToEmail(phone), f.password)).user;
      const now = serverTimestamp();
      const fullName = f.fullName.trim().replace(/\s+/g, ' ');
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', created.uid), { role: 'student', phone, fullName, active: true, mustChange: false, createdAt: now });
      batch.set(doc(db, 'students', created.uid), { fullName, phone, whatsapp: normalizePhone(f.whatsapp), governorate: f.governorate, gradeId: grade.id, stageId: grade.stageId, createdAt: now });
      await batch.commit();
      await refresh();
      nav('/student', { replace: true });
    } catch (x) {
      if (created) await created.delete().catch(() => {});   // لا نترك حسابًا بلا بيانات
      setErr(x?.code === 'auth/email-already-in-use' ? 'رقم الهاتف مسجل بالفعل، سجّل الدخول' : 'تعذر إنشاء الحساب، حاول مرة أخرى');
    } finally { setBusy(false); }
  };

  const stageGrades = grades.filter((g) => g.stageId === f.stageId);
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-light via-white to-white p-4">
      <Card className="w-full max-w-lg space-y-5 fade-in">
        <Logo />
        <h1 className="text-xl font-bold">إنشاء حساب طالب جديد</h1>
        {loaded && stages.length === 0 && <ErrorBox msg="لا توجد مراحل دراسية متاحة حاليًا. تواصل مع الإدارة." />}
        <form onSubmit={submit} className="space-y-4">
          <Field label="الاسم بالكامل"><input className={inputCls} value={f.fullName} onChange={set('fullName')} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="رقم الهاتف"><input inputMode="tel" dir="ltr" className={inputCls} value={f.phone} onChange={set('phone')} placeholder="01XXXXXXXXX" /></Field>
            <Field label="رقم واتساب"><input inputMode="tel" dir="ltr" className={inputCls} value={f.whatsapp} onChange={set('whatsapp')} placeholder="01XXXXXXXXX" /></Field>
          </div>
          <Field label="المحافظة">
            <select className={inputCls} value={f.governorate} onChange={set('governorate')}>
              <option value="">اختر…</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="المرحلة الدراسية">
              <select className={inputCls} value={f.stageId} onChange={set('stageId')}>
                <option value="">اختر…</option>{stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="الصف الدراسي">
              <select className={inputCls} value={f.gradeId} onChange={set('gradeId')} disabled={!f.stageId}>
                <option value="">اختر…</option>{stageGrades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="كلمة المرور"><input type="password" dir="ltr" className={inputCls} value={f.password} onChange={set('password')} /></Field>
            <Field label="تأكيد كلمة المرور"><input type="password" dir="ltr" className={inputCls} value={f.password2} onChange={set('password2')} /></Field>
          </div>
          <ErrorBox msg={err} />
          <Btn disabled={busy} className="w-full">{busy ? 'جاري إنشاء الحساب…' : 'إنشاء الحساب'}</Btn>
        </form>
        <p className="text-center text-sm text-slate-600">لديك حساب؟ <Link to="/login" className="font-semibold text-brand">تسجيل الدخول</Link></p>
      </Card>
    </div>
  );
}
