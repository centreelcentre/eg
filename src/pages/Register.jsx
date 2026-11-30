import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, doc, getDocs, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { useAuth } from '../auth';
import { Logo, ErrorBox } from '../ui';
import { Icon, Dropdown } from '../dropdown';
import { GOVERNORATES, normalizePhone, phoneToEmail } from '../lib/phone';

// ---------- أيقونات ----------
const I = {
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  wa: <><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5z" /><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.2-1.2-1.8-1-.8.7c-.8-.4-1.5-1.1-1.9-1.9l.7-.8-1-1.8z" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  lockOk: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3M9.5 16l2 2 3.5-3.5" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18" /><path d="M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.7A17 17 0 0 0 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12 5 5 9-10" />,
  pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  cap: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>,
  play: <><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5 3.5-5 3.5z" /></>,
  quiz: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 14l2 2 4-4" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></>,
};

// ---------- أدوات ----------
// تصغير الصورة وقصّها مربعة (320px) وضغطها لتُحفظ داخل Firestore بدون Storage
const toAvatar = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const S = 320, side = Math.min(img.width, img.height);
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
    URL.revokeObjectURL(url);
    let q = 0.85, out = c.toDataURL('image/jpeg', q);
    while (out.length > 140000 && q > 0.4) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
    resolve(out);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
  img.src = url;
});
const strength = (p) => {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return Math.max(1, s);
};
const SC_LABEL = ['', 'ضعيفة', 'مقبولة', 'جيدة', 'قوية'];
const SC_COLOR = ['', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'];
const fieldCls = (kind) => `w-full rounded-xl border border-slate-300 bg-white py-3 text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-brand focus:ring-4 focus:ring-brand/10 ${kind === 'ltr' ? 'ps-3 pe-11 text-left' : kind === 'pw' ? 'px-11 text-left' : 'ps-11 pe-3'}`;

const IconField = ({ label, icon, children, action }) => (
  <div className="group">
    <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
    <div className="relative">
      <Icon className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400 transition duration-200 group-focus-within:scale-110 group-focus-within:text-brand">{icon}</Icon>
      {children}
      {action}
    </div>
  </div>
);
const Section = ({ icon, title }) => (
  <div className="flex items-center gap-2.5 pt-1">
    <span className="grid size-8 place-items-center rounded-lg bg-brand-light text-brand"><Icon className="size-4">{icon}</Icon></span>
    <h2 className="text-sm font-bold text-brand-dark">{title}</h2>
    <span className="h-px flex-1 bg-slate-200" />
  </div>
);

export default function Register() {
  const { refresh } = useAuth();
  const nav = useNavigate();
  const fileRef = useRef(null);
  const [stages, setStages] = useState([]); const [grades, setGrades] = useState([]);
  const [f, setF] = useState({ fullName: '', phone: '', whatsapp: '', governorate: '', stageId: '', gradeId: '', password: '', password2: '' });
  const [photo, setPhoto] = useState(''); const [photoErr, setPhotoErr] = useState(''); const [photoBusy, setPhotoBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [loaded, setLoaded] = useState(false);
  const set = (k) => (e) => { const v = e.target.value; setF((p) => ({ ...p, [k]: v })); };
  const pick = (k) => (v) => setF((p) => ({ ...p, [k]: v, ...(k === 'stageId' ? { gradeId: '' } : {}) }));

  useEffect(() => {
    (async () => {
      const [s, g] = await Promise.all([getDocs(collection(db, 'stages')), getDocs(collection(db, 'grades'))]);
      const sort = (a, b) => (a.order ?? 0) - (b.order ?? 0);
      setStages(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sort));
      setGrades(g.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sort));
      setLoaded(true);
    })().catch(() => setLoaded(true));
  }, []);

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoErr('');
    if (!file.type.startsWith('image/')) return setPhotoErr('اختر ملف صورة (JPG أو PNG)');
    if (file.size > 8 * 1024 * 1024) return setPhotoErr('حجم الصورة كبير، اختر صورة أقل من 8 ميجا');
    setPhotoBusy(true);
    try { setPhoto(await toAvatar(file)); } catch { setPhotoErr('تعذر قراءة الصورة، جرّب صورة أخرى'); } finally { setPhotoBusy(false); }
  };

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (photoBusy) return;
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
      // الصورة اختيارية: تُحفظ بعد إنشاء الحساب، وفشلها لا يمنع التسجيل
      if (photo) { try { await updateDoc(doc(db, 'students', created.uid), { photoUrl: photo }); } catch { /* تُرفع لاحقًا من الملف الشخصي */ } }
      await refresh();
      nav('/student', { replace: true });
    } catch (x) {
      if (created) await created.delete().catch(() => {});   // لا نترك حسابًا بلا بيانات
      setErr(x?.code === 'auth/email-already-in-use' ? 'رقم الهاتف مسجل بالفعل، سجّل الدخول' : 'تعذر إنشاء الحساب، حاول مرة أخرى');
    } finally { setBusy(false); }
  };

  const stageGrades = grades.filter((g) => g.stageId === f.stageId);
  const sc = strength(f.password);
  const match = f.password2 && f.password === f.password2;
  const type = show ? 'text' : 'password';
  const toggle = (
    <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} className="absolute end-2 top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-brand">
      <Icon className="size-5">{show ? I.eyeOff : I.eye}</Icon>
    </button>
  );

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-light via-white to-white p-4 py-8">
      <div className="fade-in grid w-full max-w-5xl rounded-3xl bg-white shadow-2xl shadow-brand-dark/15 ring-1 ring-slate-200 md:grid-cols-[0.8fr_1.4fr]">
        <aside className="grid-dark hidden flex-col justify-between gap-10 p-10 text-white md:flex md:rounded-s-3xl">
          <Logo light />
          <div>
            <h2 className="font-display text-3xl font-bold leading-[1.6]">ابدأ رحلتك الدراسية مع أفضل المدرسين</h2>
            <ul className="mt-8 space-y-5">
              {[[I.play, 'محاضرات مرتبة', 'فيديوهات كل مادة مقسمة إلى وحدات ودروس.'], [I.quiz, 'اختبارات وواجبات', 'حل الاختبارات ومتابعة الدرجات.'], [I.award, 'شهادات باسمك', 'شهادة برقم مميز عند إتمام الكورس.']].map(([ic, t, x]) => (
                <li key={t} className="group flex items-start gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20 transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-gold group-hover:text-brand-dark"><Icon className="size-5">{ic}</Icon></span>
                  <span><span className="block font-bold">{t}</span><span className="mt-0.5 block text-sm leading-6 text-white/70">{x}</span></span>
                </li>))}
            </ul>
          </div>
          <p className="text-sm text-white/60">Maths · ICT · French · English وكل المواد الدراسية</p>
        </aside>

        <main className="p-6 sm:p-10">
          <div className="mb-6 md:hidden"><Logo /></div>
          <h1 className="font-display text-2xl font-bold">إنشاء حساب طالب جديد</h1>
          <p className="mt-1 text-sm text-slate-500">أكمل بياناتك وابدأ المذاكرة في دقيقة.</p>
          {loaded && stages.length === 0 && <div className="mt-4"><ErrorBox msg="لا توجد مراحل دراسية متاحة حاليًا. تواصل مع الإدارة." /></div>}

          <form onSubmit={submit} className="mt-6 space-y-5">
            <div className="flex flex-col items-center gap-2">
              <div className="group relative">
                <span className={`absolute -inset-2 rounded-full border-2 border-dashed border-brand/40 ${photo ? '' : 'avatar-ring'}`} aria-hidden="true" />
                <button type="button" onClick={() => fileRef.current?.click()} aria-label="رفع صورة شخصية" className="relative grid size-28 cursor-pointer place-items-center overflow-hidden rounded-full bg-brand-light text-brand/50 shadow-lg ring-4 ring-white transition duration-300 group-hover:shadow-xl">
                  {photo ? <img src={photo} alt="صورتك الشخصية" className="size-full object-cover" /> : <Icon className="size-14">{I.user}</Icon>}
                  <span className="absolute inset-0 grid place-items-center bg-brand-dark/60 text-white opacity-0 transition duration-300 group-hover:opacity-100"><Icon className="size-7">{I.camera}</Icon></span>
                  {photoBusy && <span className="absolute inset-0 grid place-items-center bg-white/80"><span className="size-6 animate-spin rounded-full border-2 border-brand-light border-t-brand" /></span>}
                </button>
                <span className="pointer-events-none absolute -bottom-1 end-0 grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-white shadow-lg ring-4 ring-white transition duration-300 group-hover:-rotate-12 group-hover:scale-110"><Icon className="size-4">{I.camera}</Icon></span>
                {photo && <button type="button" onClick={() => { setPhoto(''); setPhotoErr(''); }} aria-label="حذف الصورة" className="absolute -top-1 start-0 grid size-7 cursor-pointer place-items-center rounded-full bg-red-500 text-white shadow ring-2 ring-white transition hover:scale-110"><Icon className="size-3.5">{I.x}</Icon></button>}
                <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" />
              </div>
              <p className="mt-1 text-sm font-semibold">الصورة الشخصية <span className="font-normal text-slate-400">(اختياري)</span></p>
              <p className="text-xs text-slate-500">تُقصّ تلقائيًا بشكل مربع وتُصغَّر لتناسب المنصة</p>
              {photoErr && <p role="alert" className="text-xs font-semibold text-red-600">{photoErr}</p>}
            </div>

            <Section icon={I.user} title="البيانات الشخصية" />
            <IconField label="الاسم بالكامل" icon={I.user}><input aria-label="الاسم بالكامل" className={fieldCls('rtl')} value={f.fullName} onChange={set('fullName')} autoComplete="name" /></IconField>
            <div className="grid gap-4 sm:grid-cols-2">
              <IconField label="رقم الهاتف" icon={I.phone}><input aria-label="رقم الهاتف" inputMode="tel" dir="ltr" className={fieldCls('ltr')} value={f.phone} onChange={set('phone')} placeholder="01XXXXXXXXX" autoComplete="tel" /></IconField>
              <IconField label="رقم واتساب" icon={I.wa}><input aria-label="رقم واتساب" inputMode="tel" dir="ltr" className={fieldCls('ltr')} value={f.whatsapp} onChange={set('whatsapp')} placeholder="01XXXXXXXXX" /></IconField>
            </div>

            <Section icon={I.cap} title="البيانات الدراسية" />
            <Dropdown label="المحافظة" placeholder="اختر المحافظة" icon={I.pin} value={f.governorate} options={GOVERNORATES.map((g) => ({ id: g, name: g }))} onChange={pick('governorate')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Dropdown label="المرحلة الدراسية" placeholder="اختر المرحلة" icon={I.cap} value={f.stageId} options={stages} onChange={pick('stageId')} />
              <Dropdown label="الصف الدراسي" placeholder={f.stageId ? 'اختر الصف' : 'اختر المرحلة أولًا'} icon={I.layers} value={f.gradeId} options={stageGrades} onChange={pick('gradeId')} disabled={!f.stageId} />
            </div>

            <Section icon={I.lock} title="الأمان" />
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <div>
                <IconField label="كلمة المرور" icon={I.lock} action={toggle}><input aria-label="كلمة المرور" type={type} dir="ltr" className={fieldCls('pw')} value={f.password} onChange={set('password')} autoComplete="new-password" /></IconField>
                {f.password && (
                  <div className="mt-2 flex items-center gap-2" aria-live="polite">
                    <div className="flex flex-1 gap-1">{[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${n <= sc ? SC_COLOR[sc] : 'bg-slate-200'}`} />)}</div>
                    <span className="text-xs font-semibold text-slate-500">{SC_LABEL[sc]}</span>
                  </div>)}
              </div>
              <div>
                <IconField label="تأكيد كلمة المرور" icon={match ? I.lockOk : I.lock}><input aria-label="تأكيد كلمة المرور" type={type} dir="ltr" className={fieldCls('pw')} value={f.password2} onChange={set('password2')} autoComplete="new-password" /></IconField>
                {f.password2 && (
                  <p className={`mt-2 flex items-center gap-1 text-xs font-semibold ${match ? 'text-emerald-600' : 'text-red-600'}`} aria-live="polite">
                    <Icon className="size-3.5">{match ? I.check : I.x}</Icon>{match ? 'كلمتا المرور متطابقتان' : 'كلمتا المرور غير متطابقتين'}
                  </p>)}
              </div>
            </div>

            <ErrorBox msg={err} />
            <button disabled={busy || photoBusy} className="shine flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand to-brand-dark py-3.5 font-bold text-white shadow-lg shadow-brand/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0">
              {busy ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />جاري إنشاء الحساب…</> : <><Icon className="size-5">{I.check}</Icon>إنشاء الحساب</>}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-600">لديك حساب؟ <Link to="/login" className="font-semibold text-brand hover:underline">تسجيل الدخول</Link></p>
        </main>
      </div>
    </div>
  );
}
