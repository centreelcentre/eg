import { useEffect, useRef, useState } from 'react';
import { collection, deleteField, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { useAuth } from '../auth';
import { Logo, Btn, Spinner } from '../ui';
import { Icon } from '../dropdown';
import { toAvatar } from '../lib/avatar';
import { I, ms, fmtDate, Chip, Empty, Videos, Exams, Files, Assignments, Contests, Certificates } from './studentSections';

const initials = (n = '') => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');
const Avatar = ({ url, name, className = 'size-10 text-sm' }) => url
  ? <img src={url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-dark font-bold text-white`}>{initials(name)}</span>;

const NAV = [
  ['home', 'الرئيسية', I.home, null, 'نظرة عامة على حسابك واشتراكاتك'],
  ['videos', 'الفيديوهات', I.play, 'videos', 'محاضرات مدرسيك مرتبة في مكان واحد'],
  ['exams', 'الاختبارات', I.quiz, 'exams', 'اختباراتك ونتائجك'],
  ['files', 'الملفات', I.file, 'files', 'مذكرات وملخصات ونماذج امتحانات'],
  ['assignments', 'الواجبات', I.pen, 'assignments', 'واجباتك ومواعيد التسليم'],
  ['contests', 'المسابقات', I.trophy, 'contests', 'شارك واربح جوائز المنصة'],
  ['certs', 'الشهادات', I.award, 'certs', 'شهاداتك المعتمدة'],
  ['profile', 'بياناتي', I.user, null, 'بياناتك الشخصية وصورتك'],
];
const SECTIONS = { videos: Videos, exams: Exams, files: Files, assignments: Assignments, contests: Contests, certs: Certificates };
const ENR = { active: ['نشط', 'green'], pending: ['قيد المراجعة', 'amber'], expired: ['منتهي', 'slate'] };

export default function StudentDashboard() {
  const { logout } = useAuth();
  const [st, setSt] = useState(null); const [data, setData] = useState(null); const [err, setErr] = useState('');
  const [cur, setCur] = useState('home'); const [subj, setSubj] = useState('');

  useEffect(() => {
    (async () => {
      const uid = auth.currentUser.uid;
      const s = (await getDoc(doc(db, 'students', uid))).data();
      const [g, stg] = await Promise.all([getDoc(doc(db, 'grades', s.gradeId)), getDoc(doc(db, 'stages', s.stageId))]);
      setSt({ ...s, gradeName: g.data()?.name, stageName: stg.data()?.name });

      const safe = async (q) => { try { return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() })); } catch { return []; } };
      const mine = (c) => safe(query(collection(db, c), where('studentId', '==', uid)));
      const [enr, teachers, subjects, attempts, subs, certs, contests] = await Promise.all([
        mine('enrollments'), safe(collection(db, 'teachers')), safe(collection(db, 'subjects')),
        mine('examAttempts'), mine('assignmentSubmissions'), mine('certificates'),
        safe(query(collection(db, 'contests'), where('published', '==', true))),
      ]);
      const isActive = (e) => e.status === 'active' && ms(e.endDate) > Date.now();
      const active = enr.filter(isActive);
      // قواعد الأمان تشترط تحديد المدرس والمادة والنشر في كل استعلام
      const byEnr = async (c) => (await Promise.all(active.map((e) => safe(query(collection(db, c), where('published', '==', true), where('teacherId', '==', e.teacherId), where('subjectId', '==', e.subjectId)))))).flat();
      const [videos, exams, files, assignments] = await Promise.all(['videos', 'exams', 'resources', 'assignments'].map(byEnr));
      setData({ enr, active, videos, exams, files, assignments, contests, certs, attempts, subs,
        tName: (id) => teachers.find((t) => t.id === id)?.fullName || '—', sName: (id) => subjects.find((x) => x.id === id)?.name || '—' });
    })().catch(() => setErr('تعذر تحميل بياناتك'));
  }, []);

  if (err) return <div className="grid min-h-screen place-items-center p-4"><p className="rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200">{err}</p></div>;
  if (!st || !data) return <Spinner />;

  const first = st.fullName.split(' ')[0];
  const ctx = { student: st, attempts: data.attempts, subs: data.subs, tName: data.tName, sName: data.sName };
  const subjectIds = [...new Set(data.active.map((e) => e.subjectId))];
  const pass = (x) => (!subj || !x.subjectId || x.subjectId === subj) && (!x.gradeId || x.gradeId === st.gradeId);
  const lists = { videos: data.videos, exams: data.exams, files: data.files, assignments: data.assignments, contests: data.contests, certs: data.certs };
  const count = (k) => (lists[k] || []).filter(pass).length;
  const nav = NAV.find((n) => n[0] === cur);
  const Section = SECTIONS[cur];

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCur('profile')} className="flex cursor-pointer items-center gap-2 rounded-full py-1 pe-3 ps-1 transition hover:bg-slate-100" aria-label="بياناتي">
              <Avatar url={st.photoUrl} name={st.fullName} /><span className="hidden text-sm font-semibold sm:block">{first}</span>
            </button>
            <Btn variant="ghost" className="!py-2 text-sm" onClick={logout}>تسجيل الخروج</Btn>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="أقسام لوحة الطالب" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:gap-1 lg:self-start lg:overflow-visible lg:rounded-2xl lg:bg-white lg:p-3 lg:shadow-sm lg:ring-1 lg:ring-slate-200">
          {NAV.map(([id, label, icon, key]) => {
            const on = id === cur; const n = key ? count(key) : 0;
            return (
              <button key={id} type="button" onClick={() => setCur(id)} aria-current={on ? 'page' : undefined}
                className={`group flex shrink-0 cursor-pointer items-center gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 ${on ? 'bg-gradient-to-br from-brand to-brand-dark text-white shadow-md shadow-brand/25' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-brand-light hover:text-brand lg:bg-transparent lg:ring-0'}`}>
                <Icon className="size-5 transition duration-200 group-hover:scale-110">{icon}</Icon>
                <span className="flex-1 text-start">{label}</span>
                {n > 0 && <span className={`rounded-full px-2 text-xs font-bold ${on ? 'bg-white/20' : 'bg-brand-light text-brand'}`}>{n}</span>}
              </button>);
          })}
        </nav>

        <main className="min-w-0 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold">{cur === 'home' ? `مرحبًا ${first}` : nav[1]}</h1>
            <p className="mt-1 text-sm text-slate-500">{nav[4]}</p>
          </div>

          {Section && subjectIds.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="تصفية حسب المادة">
              {[['', 'كل المواد'], ...subjectIds.map((id) => [id, data.sName(id)])].map(([id, name]) => (
                <button key={id || 'all'} type="button" onClick={() => setSubj(id)} aria-pressed={subj === id}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition ${subj === id ? 'bg-brand text-white shadow' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-brand-light hover:text-brand'}`}>{name}</button>))}
            </div>)}

          <div key={cur} className="fade-in">
            {Section && <Section items={(lists[cur] || []).filter(pass)} ctx={ctx} />}
            {cur === 'home' && <Home st={st} data={data} count={count} go={setCur} />}
            {cur === 'profile' && <Profile st={st} setSt={setSt} />}
          </div>
        </main>
      </div>
    </div>
  );
}

function Home({ st, data, count, go }) {
  const tiles = NAV.filter((n) => n[3]);
  return (
    <div className="space-y-6">
      <section className="grid-dark flex flex-wrap items-center gap-5 rounded-3xl p-6 text-white sm:p-8">
        <Avatar url={st.photoUrl} name={st.fullName} className="size-20 text-2xl ring-4 ring-white/20" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-bold">{st.fullName}</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/20">{st.stageName}</span>
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/20">{st.gradeName}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-white/10 px-5 py-3 text-center ring-1 ring-white/20"><div className="text-3xl font-bold">{data.active.length}</div><div className="text-xs text-white/70">اشتراك نشط</div></div>
      </section>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {tiles.map(([id, label, icon, key]) => (
          <button key={id} type="button" onClick={() => go(id)} className="group cursor-pointer rounded-2xl bg-white p-4 text-start shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-brand/30">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-brand group-hover:text-white"><Icon className="size-5">{icon}</Icon></span>
            <div className="mt-3 text-2xl font-bold">{count(key)}</div>
            <div className="text-sm text-slate-500">{label}</div>
          </button>))}
      </section>

      <section>
        <h2 className="mb-3 font-bold text-brand-dark">اشتراكاتي</h2>
        {data.enr.length === 0
          ? <Empty icon={I.book} title="لا توجد اشتراكات بعد" text="بعد تفعيل اشتراكك مع مدرس ستظهر هنا موادك ومحتواها." />
          : <ul className="grid gap-3 sm:grid-cols-2">{data.enr.map((e) => {
              const ended = e.status === 'active' && ms(e.endDate) <= Date.now();
              const s = ENR[ended ? 'expired' : e.status] || ['—', 'slate'];
              return (
                <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon className="size-5">{I.book}</Icon></span>
                  <div className="min-w-0 flex-1"><div className="font-bold">{data.sName(e.subjectId)}</div><div className="text-xs text-slate-500">أ. {data.tName(e.teacherId)}{e.endDate ? ` • حتى ${fmtDate(e.endDate)}` : ''}</div></div>
                  <Chip tone={s[1]}>{s[0]}</Chip>
                </li>);
            })}</ul>}
      </section>
    </div>
  );
}

function Profile({ st, setSt }) {
  const fileRef = useRef(null);
  const [draft, setDraft] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(null);
  const rows = [[I.user, 'الاسم', st.fullName], [I.phone, 'رقم الهاتف', st.phone, true], [I.phone, 'واتساب', st.whatsapp, true], [I.pin, 'المحافظة', st.governorate], [I.cap, 'المرحلة', st.stageName], [I.layers, 'الصف', st.gradeName]];
  const shown = draft || st.photoUrl;

  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return; setMsg(null);
    if (!file.type.startsWith('image/')) return setMsg(['err', 'اختر ملف صورة (JPG أو PNG)']);
    if (file.size > 8 * 1024 * 1024) return setMsg(['err', 'حجم الصورة كبير، اختر صورة أقل من 8 ميجا']);
    setBusy(true);
    try { setDraft(await toAvatar(file)); } catch { setMsg(['err', 'تعذر قراءة الصورة، جرّب صورة أخرى']); } finally { setBusy(false); }
  };
  const save = async (url) => {
    setBusy(true); setMsg(null);
    try {
      await updateDoc(doc(db, 'students', auth.currentUser.uid), { photoUrl: url || deleteField() });
      setSt((s) => { const n = { ...s }; if (url) n.photoUrl = url; else delete n.photoUrl; return n; });
      setDraft(''); setMsg(['ok', url ? 'تم حفظ صورتك الشخصية' : 'تم حذف الصورة']);
    } catch { setMsg(['err', 'تعذر حفظ الصورة، حاول مرة أخرى']); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <div className="group relative mx-auto size-36">
          <span className={`absolute -inset-2 rounded-full border-2 border-dashed border-brand/40 ${shown ? '' : 'avatar-ring'}`} aria-hidden="true" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="تغيير الصورة الشخصية" className="relative block size-36 cursor-pointer overflow-hidden rounded-full shadow-lg ring-4 ring-white">
            <Avatar url={shown} name={st.fullName} className="size-36 text-4xl" />
            <span className="absolute inset-0 grid place-items-center bg-brand-dark/60 text-white opacity-0 transition duration-300 group-hover:opacity-100"><Icon className="size-8">{I.camera}</Icon></span>
            {busy && <span className="absolute inset-0 grid place-items-center bg-white/80"><span className="size-7 animate-spin rounded-full border-2 border-brand-light border-t-brand" /></span>}
          </button>
          <span className="pointer-events-none absolute -bottom-1 end-1 grid size-10 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-white shadow-lg ring-4 ring-white transition duration-300 group-hover:-rotate-12 group-hover:scale-110"><Icon className="size-5">{I.camera}</Icon></span>
          <input ref={fileRef} type="file" accept="image/*" onChange={pick} className="hidden" />
        </div>
        <h2 className="mt-5 font-bold">{st.fullName}</h2>
        <p className="mt-1 text-xs text-slate-500">الصورة الشخصية هي الشيء الوحيد الذي يمكنك تعديله</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {draft ? <>
            <Btn disabled={busy} onClick={() => save(draft)} className="!py-2 text-sm">حفظ الصورة</Btn>
            <Btn variant="ghost" disabled={busy} onClick={() => { setDraft(''); setMsg(null); }} className="!py-2 text-sm">إلغاء</Btn>
          </> : <>
            <Btn variant="outline" disabled={busy} onClick={() => fileRef.current?.click()} className="!py-2 text-sm">{st.photoUrl ? 'تغيير الصورة' : 'رفع صورة'}</Btn>
            {st.photoUrl && <Btn variant="ghost" disabled={busy} onClick={() => save('')} className="!py-2 text-sm !text-red-600">حذف</Btn>}
          </>}
        </div>
        {msg && <p role="status" className={`mt-3 text-sm font-semibold ${msg[0] === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>{msg[1]}</p>}
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-4 font-bold text-brand-dark">بياناتي</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {rows.map(([icon, k, v, ltr]) => (
            <div key={k} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand shadow-sm"><Icon className="size-5">{icon}</Icon></span>
              <div className="min-w-0"><dt className="text-xs text-slate-500">{k}</dt><dd className="truncate font-semibold" dir={ltr ? 'ltr' : undefined}>{v}</dd></div>
            </div>))}
        </dl>
        <p className="mt-5 rounded-xl bg-brand-light p-3 text-sm leading-7 text-slate-600">لتعديل أي بيانات أخرى (الاسم أو الهاتف أو الصف) تواصل مع إدارة المنصة.</p>
      </section>
    </div>
  );
}
