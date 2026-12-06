import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { useAuth } from '../auth';
import { Logo, Btn, Spinner } from '../ui';
import { Icon } from '../dropdown';
import { toAvatar } from '../lib/avatar';
import { I, Chip, Empty, ms, fmtDate } from './studentSections';
import { ContentHub, KINDS } from './ContentManager';

const initials = (n = '') => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');
const Avatar = ({ url, name, className = 'size-10 text-sm' }) => url
  ? <img src={url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-dark font-bold text-white`}>{initials(name)}</span>;

const NAV = [
  ['home', 'الرئيسية', I.home, 'نظرة عامة على نشاطك ومحتواك'],
  ['videos', 'الفيديوهات', KINDS.videos.icon, 'محاضراتك المنشورة على يوتيوب'],
  ['exams', 'الاختبارات', KINDS.exams.icon, 'اختباراتك وأسئلتها'],
  ['contests', 'المسابقات', KINDS.contests.icon, 'مسابقاتك وجوائزها'],
  ['files', 'الملفات', KINDS.files.icon, 'مذكرات وملخصات ونماذج امتحانات'],
  ['profile', 'ملفي الشخصي', I.user, 'صورتك ونبذتك التي تظهر للطلاب'],
];
const EMPTY = { videos: [], exams: [], contests: [], files: [] };

export default function TeacherDashboard() {
  const { logout } = useAuth();
  const [d, setD] = useState(null); const [stats, setStats] = useState(EMPTY); const [err, setErr] = useState(''); const [cur, setCur] = useState('home');
  const onData = useCallback((kind, rows) => setStats((s) => ({ ...s, [kind]: rows })), []);

  useEffect(() => {
    (async () => {
      const uid = auth.currentUser.uid;
      const all = async (c) => (await getDocs(collection(db, c))).docs.map((x) => ({ id: x.id, ...x.data() }));
      const mine = async (k) => { try { return (await getDocs(query(collection(db, KINDS[k].coll), where('teacherId', '==', uid)))).docs.map((x) => ({ id: x.id, ...x.data() })); } catch { return []; } };
      const [t, subjects, grades, videos, exams, contests, files] = await Promise.all([getDoc(doc(db, 'teachers', uid)), all('subjects'), all('grades'), mine('videos'), mine('exams'), mine('contests'), mine('files')]);
      if (!t.exists()) throw new Error('no teacher');
      setD({ uid, teacher: t.data(), subjects, grades }); setStats({ videos, exams, contests, files });
    })().catch(() => setErr('تعذر تحميل بياناتك'));
  }, []);

  if (err) return <div className="grid min-h-screen place-items-center p-4"><p className="rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200">{err}</p></div>;
  if (!d) return <Spinner />;

  const { uid, teacher, subjects, grades } = d;
  const first = teacher.fullName.split(' ')[0];
  const nav = NAV.find((n) => n[0] === cur);
  const sName = (id) => subjects.find((s) => s.id === id)?.name || '—';
  const gName = (id) => grades.find((g) => g.id === id)?.name || '—';
  const pairs = (teacher.assignments || []).map((k) => { const [s, g] = k.split('_'); return `${sName(s)} – ${gName(g)}`; });
  const subjectNames = [...new Set((teacher.assignments || []).map((k) => sName(k.split('_')[0])))];
  const total = Object.values(stats).reduce((n, r) => n + r.length, 0);

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCur('profile')} className="flex cursor-pointer items-center gap-2 rounded-full py-1 pe-3 ps-1 transition hover:bg-slate-100" aria-label="ملفي الشخصي">
              <Avatar url={teacher.photoUrl} name={teacher.fullName} /><span className="hidden text-sm font-semibold sm:block">أ. {first}</span>
            </button>
            <Btn variant="ghost" className="!py-2 text-sm" onClick={logout}>تسجيل الخروج</Btn>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="أقسام لوحة المدرس" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:gap-1 lg:self-start lg:overflow-visible lg:rounded-2xl lg:bg-white lg:p-3 lg:shadow-sm lg:ring-1 lg:ring-slate-200">
          {NAV.map(([id, label, icon]) => {
            const on = id === cur; const n = stats[id]?.length || 0;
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
            <h1 className="font-display text-2xl font-bold">{cur === 'home' ? `مرحبًا أ. ${first}` : nav[1]}</h1>
            <p className="mt-1 text-sm text-slate-500">{nav[3]}</p>
          </div>
          <div key={cur} className="fade-in">
            {cur === 'home' && <Overview teacher={teacher} stats={stats} total={total} subjectNames={subjectNames} pairs={pairs} go={setCur} sName={sName} />}
            {KINDS[cur] && <ContentHub teacherId={uid} teacher={teacher} subjects={subjects} grades={grades} tab={cur} hideTabs onData={onData} />}
            {cur === 'profile' && <MyProfile uid={uid} teacher={teacher} setTeacher={(fn) => setD((x) => ({ ...x, teacher: fn(x.teacher) }))} pairs={pairs} />}
          </div>
        </main>
      </div>
    </div>
  );
}

function Overview({ teacher, stats, total, subjectNames, pairs, go, sName }) {
  const recent = Object.entries(stats).flatMap(([k, rows]) => rows.map((x) => ({ ...x, _k: k }))).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).slice(0, 6);
  return (
    <div className="space-y-6">
      <section className="grid-dark flex flex-wrap items-center gap-5 rounded-3xl p-6 text-white sm:p-8">
        <Avatar url={teacher.photoUrl} name={teacher.fullName} className="size-20 text-2xl ring-4 ring-white/20" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-bold">أ. {teacher.fullName}</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
            {subjectNames.map((n) => <span key={n} className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/20">{n}</span>)}
          </div>
        </div>
        <div className="rounded-2xl bg-white/10 px-5 py-3 text-center ring-1 ring-white/20"><div className="text-3xl font-bold">{total}</div><div className="text-xs text-white/70">عنصر محتوى</div></div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Object.entries(KINDS).map(([k, K]) => {
          const rows = stats[k]; const pub = rows.filter((x) => x.published).length;
          return (
            <button key={k} type="button" onClick={() => go(k)} className="group cursor-pointer rounded-2xl bg-white p-4 text-start shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-brand/30">
              <span className={`grid size-11 place-items-center rounded-xl transition duration-300 group-hover:-rotate-6 group-hover:scale-110 ${K.tone}`}><Icon className="size-5">{K.icon}</Icon></span>
              <div className="mt-3 text-2xl font-bold">{rows.length}</div>
              <div className="text-sm font-semibold text-slate-600">{K.label}</div>
              <div className="mt-1 text-xs text-slate-500">{pub} منشور • {rows.length - pub} مسودة</div>
            </button>);
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-3 font-bold text-brand-dark">آخر ما أضفته</h2>
          {recent.length === 0
            ? <Empty icon={I.play} title="ابدأ بإضافة أول محتوى" text="أضف فيديو أو ملفًا أو اختبارًا ليظهر لطلابك المشتركين في موادك." />
            : <ul className="space-y-2">{recent.map((x) => { const K = KINDS[x._k]; return (
                <li key={`${x._k}${x.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${K.tone}`}><Icon className="size-5">{K.icon}</Icon></span>
                  <div className="min-w-0 flex-1"><div className="truncate font-bold">{x.title}</div><div className="text-xs text-slate-500">{K.one} • {sName(x.subjectId)}{x.createdAt ? ` • ${fmtDate(x.createdAt)}` : ''}</div></div>
                  <Chip tone={x.published ? 'green' : 'slate'}>{x.published ? 'منشور' : 'مسودة'}</Chip>
                </li>); })}</ul>}
        </section>
        <section>
          <h2 className="mb-3 font-bold text-brand-dark">موادي وصفوفي</h2>
          {pairs.length === 0
            ? <Empty icon={I.book} title="لا توجد مواد مسندة" text="تُسنَد لك المواد والصفوف من إدارة المنصة." />
            : <ul className="flex flex-wrap gap-2 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">{pairs.map((p) => <li key={p}><Chip tone="blue">{p}</Chip></li>)}</ul>}
        </section>
      </div>
    </div>
  );
}

function MyProfile({ uid, teacher, setTeacher, pairs }) {
  const fileRef = useRef(null);
  const [draft, setDraft] = useState(''); const [bio, setBio] = useState(teacher.bio || '');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(null);
  const shown = draft || teacher.photoUrl;
  const dirty = Boolean(draft) || bio.trim() !== (teacher.bio || '');

  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return; setMsg(null);
    if (!file.type.startsWith('image/')) return setMsg(['err', 'اختر ملف صورة (JPG أو PNG)']);
    if (file.size > 8 * 1024 * 1024) return setMsg(['err', 'حجم الصورة كبير، اختر صورة أقل من 8 ميجا']);
    setBusy(true);
    try { setDraft(await toAvatar(file)); } catch { setMsg(['err', 'تعذر قراءة الصورة، جرّب صورة أخرى']); } finally { setBusy(false); }
  };
  const save = async (patch, okMsg) => {
    setBusy(true); setMsg(null);
    try {
      await updateDoc(doc(db, 'teachers', uid), patch);
      setTeacher((t) => ({ ...t, ...patch })); setDraft(''); setMsg(['ok', okMsg]);
    } catch { setMsg(['err', 'تعذر الحفظ، حاول مرة أخرى']); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <div className="group relative mx-auto size-36">
          <span className={`absolute -inset-2 rounded-full border-2 border-dashed border-brand/40 ${shown ? '' : 'avatar-ring'}`} aria-hidden="true" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="تغيير الصورة الشخصية" className="relative block size-36 cursor-pointer overflow-hidden rounded-full shadow-lg ring-4 ring-white">
            <Avatar url={shown} name={teacher.fullName} className="size-36 text-4xl" />
            <span className="absolute inset-0 grid place-items-center bg-brand-dark/60 text-white opacity-0 transition duration-300 group-hover:opacity-100"><Icon className="size-8">{I.camera}</Icon></span>
            {busy && <span className="absolute inset-0 grid place-items-center bg-white/80"><span className="size-7 animate-spin rounded-full border-2 border-brand-light border-t-brand" /></span>}
          </button>
          <span className="pointer-events-none absolute -bottom-1 end-1 grid size-10 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-white shadow-lg ring-4 ring-white transition duration-300 group-hover:-rotate-12 group-hover:scale-110"><Icon className="size-5">{I.camera}</Icon></span>
          <input ref={fileRef} type="file" accept="image/*" onChange={pick} className="hidden" />
        </div>
        <h2 className="mt-5 font-bold">أ. {teacher.fullName}</h2>
        <p className="mt-1 text-xs text-slate-500">تظهر صورتك في كارت المدرسين بالصفحة الرئيسية</p>
        {teacher.photoUrl && !draft && <Btn variant="ghost" disabled={busy} onClick={() => save({ photoUrl: '' }, 'تم حذف الصورة')} className="mt-3 !py-2 text-sm !text-red-600">حذف الصورة</Btn>}
      </section>

      <section className="space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div>
          <label htmlFor="bio" className="mb-1.5 block text-sm font-bold text-brand-dark">نبذة عنك</label>
          <textarea id="bio" rows={5} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="اكتب نبذة قصيرة عن خبرتك وأسلوبك في الشرح…"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10" />
          <div className="mt-1 text-end text-xs text-slate-400">{bio.length} / 300</div>
        </div>
        <div>
          <div className="mb-2 text-sm font-bold text-brand-dark">موادي وصفوفي</div>
          <div className="flex flex-wrap gap-2">{pairs.length ? pairs.map((p) => <Chip key={p} tone="blue">{p}</Chip>) : <span className="text-sm text-slate-500">لا توجد مواد مسندة</span>}</div>
          <p className="mt-3 rounded-xl bg-brand-light p-3 text-sm leading-7 text-slate-600">الاسم والمواد والصفوف تُعدَّل من إدارة المنصة فقط.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Btn disabled={busy || !dirty} onClick={() => save({ bio: bio.trim(), ...(draft ? { photoUrl: draft } : {}) }, 'تم حفظ التغييرات')}>حفظ التغييرات</Btn>
          {dirty && <Btn variant="ghost" disabled={busy} onClick={() => { setDraft(''); setBio(teacher.bio || ''); setMsg(null); }}>تراجع</Btn>}
          {msg && <span role="status" className={`text-sm font-semibold ${msg[0] === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>{msg[1]}</span>}
        </div>
      </section>
    </div>
  );
}
