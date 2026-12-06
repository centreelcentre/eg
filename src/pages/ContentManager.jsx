import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { saveFile, deleteChunks, MAX_FILE_MB } from '../lib/fileStore';
import { Btn, Field, ErrorBox, inputCls } from '../ui';
import { Icon, Dropdown } from '../dropdown';
import { I, Chip, Empty, ms, fmtDate } from './studentSections';
import { ytId } from '../lib/yt';

const X = {
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  upload: <path d="M12 16V4m0 0-4 4m4-4 4 4M5 20h14" />,
  user: I.user,
};
export const KINDS = {
  videos: { coll: 'videos', label: 'الفيديوهات', one: 'فيديو', icon: I.play, tone: 'bg-blue-50 text-blue-700' },
  exams: { coll: 'exams', label: 'الاختبارات', one: 'اختبار', icon: I.quiz, tone: 'bg-emerald-50 text-emerald-700' },
  contests: { coll: 'contests', label: 'المسابقات', one: 'مسابقة', icon: I.trophy, tone: 'bg-amber-50 text-amber-700' },
  files: { coll: 'resources', label: 'الملفات', one: 'ملف', icon: I.file, tone: 'bg-violet-50 text-violet-700' },
};
const FILE_EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt', 'csv', 'zip', 'rar', 'jpg', 'jpeg', 'png', 'mp3', 'mp4'];
const MAX_MB = MAX_FILE_MB;
const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const byNew = (a, b) => ms(b.createdAt) - ms(a.createdAt);
const toInput = (t) => { const m = ms(t); return m ? new Date(m - new Date(m).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''; };

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-start overflow-y-auto bg-brand-dark/70 p-4" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fade-in mx-auto my-6 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-9 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Icon className="size-5">{I.x}</Icon></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const Switch = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onChange} className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${on ? 'bg-emerald-500' : 'bg-slate-300'}`}>
    <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? 'start-[1.375rem]' : 'start-0.5'}`} />
  </button>
);

// ---------------- نموذج الإضافة/التعديل ----------------
function Editor({ kind, teacherId, pairs, initial, onClose, onSaved }) {
  const K = KINDS[kind];
  const editing = Boolean(initial);
  const [f, setF] = useState(() => ({
    pair: initial ? `${initial.subjectId}_${initial.gradeId}` : '', title: initial?.title || '', published: initial?.published ?? true,
    description: initial?.description || '', link: initial?.kind === 'link' ? initial.url : '',
    durationMin: initial?.durationMin ?? 30,
    questions: (initial?.questions || []).map((q) => ({ ...q, options: [...(q.options || []), '', '', '', ''].slice(0, 4), correct: 0 })),
    prize: initial?.prize || '', startAt: toInput(initial?.startAt), endAt: toInput(initial?.endAt), url: initial?.url || '',
    mode: initial?.kind === 'link' ? 'link' : 'upload', file: null,
  }));
  const [loadingKey, setLoadingKey] = useState(kind === 'exams' && editing);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [progress, setProgress] = useState(0);
  const set = (k) => (e) => { const v = e.target.value; setF((p) => ({ ...p, [k]: v })); };
  const setQ = (i, patch) => setF((p) => ({ ...p, questions: p.questions.map((q, k) => (k === i ? { ...q, ...patch } : q)) }));

  useEffect(() => {
    if (!(kind === 'exams' && editing)) return;
    getDoc(doc(db, 'questions', initial.id)).then((s) => {
      const key = s.data()?.key || [];
      setF((p) => ({ ...p, questions: p.questions.map((q, i) => ({ ...q, correct: key[i] ?? 0 })) }));
    }).catch(() => setErr('تعذر تحميل مفتاح الإجابات، حدّد الإجابات الصحيحة من جديد')).finally(() => setLoadingKey(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    const p = pairs.find((x) => x.id === f.pair);
    if (!p) return setErr('اختر المادة والصف');
    if (!f.title.trim()) return setErr('اكتب العنوان');
    const base = { title: f.title.trim(), subjectId: p.subjectId, gradeId: p.gradeId, teacherId, published: f.published };
    let data = { ...base }; let exam = null;

    if (kind === 'videos') {
      let videoId = initial?.videoId || '';
      if (f.link.trim()) { videoId = ytId(f.link); if (!videoId) return setErr('رابط يوتيوب غير صحيح'); }
      if (!videoId) return setErr('الصق رابط فيديو يوتيوب');
      data = { ...base, videoId, description: f.description.trim() };
    }
    if (kind === 'exams') {
      if (!f.questions.length) return setErr('أضف سؤالًا واحدًا على الأقل');
      const qs = []; const key = [];
      for (const [i, q] of f.questions.entries()) {
        if (!q.text.trim()) return setErr(`اكتب نص السؤال ${i + 1}`);
        const marks = Number(q.marks) > 0 ? Number(q.marks) : 1;
        if (q.type === 'mcq') {
          const opts = q.options.map((o) => o.trim()); const keep = opts.map((o, k) => (o ? k : -1)).filter((k) => k >= 0);
          if (keep.length < 2) return setErr(`السؤال ${i + 1}: اكتب اختيارين على الأقل`);
          if (!opts[q.correct]) return setErr(`السؤال ${i + 1}: حدّد الإجابة الصحيحة`);
          qs.push({ text: q.text.trim(), type: 'mcq', options: keep.map((k) => opts[k]), marks }); key.push(keep.indexOf(q.correct));
        } else { qs.push({ text: q.text.trim(), type: 'essay', options: [], marks }); key.push(null); }
      }
      data = { ...base, durationMin: Number(f.durationMin) > 0 ? Number(f.durationMin) : 30, totalMarks: qs.reduce((s, q) => s + q.marks, 0), questions: qs };
      exam = { key };
    }
    if (kind === 'contests') {
      if (!f.startAt || !f.endAt) return setErr('حدّد تاريخ البداية والنهاية');
      if (new Date(f.endAt) <= new Date(f.startAt)) return setErr('تاريخ النهاية يجب أن يكون بعد البداية');
      data = { ...base, description: f.description.trim(), prize: f.prize.trim(), url: f.url.trim(), startAt: Timestamp.fromDate(new Date(f.startAt)), endAt: Timestamp.fromDate(new Date(f.endAt)) };
    }

    setBusy(true);
    try {
      if (kind === 'files') {
        if (f.mode === 'link') {
          if (!/^https?:\/\//i.test(f.link.trim())) { setBusy(false); return setErr('اكتب رابطًا صحيحًا يبدأ بـ https://'); }
          const link = { ...base, kind: 'link', url: f.link.trim(), fileName: '', size: 0, contentType: '', chunks: 0 };
          if (editing) { await updateDoc(doc(db, 'resources', initial.id), link); if (initial.kind === 'file') await deleteChunks(initial.id); }
          else await addDoc(collection(db, 'resources'), { ...link, createdAt: serverTimestamp() });
        } else if (f.file) {
          const ext = f.file.name.split('.').pop().toLowerCase();
          if (!FILE_EXT.includes(ext)) { setBusy(false); return setErr(`صيغة غير مدعومة. المسموح: ${FILE_EXT.join(', ')}`); }
          if (f.file.size > MAX_MB * 1048576) { setBusy(false); return setErr(`الحد الأقصى للملف ${MAX_MB} ميجا. للملفات الأكبر استخدم "رابط خارجي"`); }
          const rid = initial?.id || doc(collection(db, 'resources')).id;
          const rref = doc(db, 'resources', rid);
          const meta = { kind: 'file', url: '', fileName: f.file.name, size: f.file.size, contentType: f.file.type || '' };
          try {
            // يبقى الملف "مسودة" أثناء الرفع حتى لا يراه الطلاب ناقصًا
            if (editing) { await updateDoc(rref, { published: false }); await deleteChunks(rid); await updateDoc(rref, { ...base, ...meta, published: false, chunks: 0 }); }
            else await setDoc(rref, { ...base, ...meta, published: false, chunks: 0, createdAt: serverTimestamp() });
            const n = await saveFile(rid, f.file, setProgress);
            await updateDoc(rref, { published: f.published, chunks: n });
          } catch (x) { if (!editing) { await deleteChunks(rid).catch(() => {}); await deleteDoc(rref).catch(() => {}); } throw x; }
        } else if (editing && initial.kind === 'file') {
          await updateDoc(doc(db, 'resources', initial.id), base);
        } else { setBusy(false); return setErr('اختر ملفًا للرفع'); }
        onSaved(); return;
      }

      if (kind === 'exams') {
        const id = initial?.id || doc(collection(db, 'exams')).id;
        const b = writeBatch(db);
        if (editing) b.update(doc(db, 'exams', id), data); else b.set(doc(db, 'exams', id), { ...data, createdAt: serverTimestamp() });
        b.set(doc(db, 'questions', id), { examId: id, teacherId, subjectId: p.subjectId, gradeId: p.gradeId, key: exam.key, updatedAt: serverTimestamp() });
        await b.commit();
      } else if (editing) await updateDoc(doc(db, K.coll, initial.id), data);
      else await addDoc(collection(db, K.coll), { ...data, createdAt: serverTimestamp() });

      onSaved();
    } catch (x) {
      setErr(x?.code === 'resource-exhausted' ? 'تم تجاوز الحصة اليومية المجانية لـ Firestore، حاول غدًا أو استخدم رابطًا خارجيًا' : 'تعذر الحفظ، حاول مرة أخرى');
    } finally { setBusy(false); }
  };

  return (
    <Modal title={`${editing ? 'تعديل' : 'إضافة'} ${K.one}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Dropdown label="المادة والصف" placeholder="اختر المادة والصف" icon={I.book} value={f.pair} options={pairs} onChange={(v) => setF((p) => ({ ...p, pair: v }))} />
        <Field label="العنوان"><input className={inputCls} value={f.title} onChange={set('title')} /></Field>

        {kind === 'videos' && <>
          <Field label="رابط فيديو يوتيوب">
            <input dir="ltr" className={inputCls} value={f.link} onChange={set('link')} placeholder={editing ? 'اتركه فارغًا للإبقاء على الفيديو الحالي' : 'https://www.youtube.com/watch?v=...'} />
          </Field>
          <p className="-mt-2 text-xs leading-6 text-slate-500">{f.link ? (ytId(f.link) ? '✓ تم التعرف على الفيديو' : '✗ رابط غير صحيح') : 'يُحفظ معرّف الفيديو فقط ولا يظهر الرابط للطالب. يُفضَّل أن يكون الفيديو "غير مدرج" (Unlisted) على يوتيوب.'}</p>
          <Field label="وصف (اختياري)"><textarea rows={2} className={inputCls} value={f.description} onChange={set('description')} /></Field>
        </>}

        {kind === 'exams' && (loadingKey ? <p className="text-sm text-slate-500">جاري تحميل الأسئلة…</p> : <>
          <Field label="مدة الاختبار (بالدقائق)"><input type="number" min="1" className={`${inputCls} max-w-[10rem]`} value={f.durationMin} onChange={set('durationMin')} /></Field>
          <div className="space-y-3">
            {f.questions.map((q, i) => (
              <div key={i} className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold">سؤال {i + 1}<Chip tone={q.type === 'mcq' ? 'blue' : 'violet'}>{q.type === 'mcq' ? 'اختيار من متعدد' : 'مقالي'}</Chip></span>
                  <button type="button" onClick={() => setF((p) => ({ ...p, questions: p.questions.filter((_, k) => k !== i) }))} aria-label="حذف السؤال" className="grid size-8 cursor-pointer place-items-center rounded-lg text-red-500 hover:bg-red-50"><Icon className="size-4">{X.trash}</Icon></button>
                </div>
                <textarea rows={2} className={inputCls} value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} placeholder="نص السؤال" aria-label={`نص السؤال ${i + 1}`} />
                {q.type === 'mcq' && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-slate-500">اختر الدائرة بجانب الإجابة الصحيحة</p>
                    {q.options.map((o, j) => (
                      <div key={j} className="flex items-center gap-2">
                        <input type="radio" name={`correct-${i}`} checked={q.correct === j} onChange={() => setQ(i, { correct: j })} aria-label={`الإجابة الصحيحة ${j + 1}`} className="size-4 accent-emerald-600" />
                        <input className={inputCls} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === j ? e.target.value : x)) })} placeholder={`الاختيار ${j + 1}`} aria-label={`الاختيار ${j + 1} للسؤال ${i + 1}`} />
                      </div>))}
                  </div>)}
                <label className="mt-3 flex items-center gap-2 text-sm">الدرجة<input type="number" min="1" className={`${inputCls} !w-20`} value={q.marks} onChange={(e) => setQ(i, { marks: e.target.value })} /></label>
              </div>))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn type="button" variant="outline" className="!py-2 text-sm" onClick={() => setF((p) => ({ ...p, questions: [...p.questions, { type: 'mcq', text: '', options: ['', '', '', ''], correct: 0, marks: 1 }] }))}>+ سؤال اختيار من متعدد</Btn>
            <Btn type="button" variant="outline" className="!py-2 text-sm" onClick={() => setF((p) => ({ ...p, questions: [...p.questions, { type: 'essay', text: '', options: [], correct: 0, marks: 1 }] }))}>+ سؤال مقالي</Btn>
          </div>
        </>)}

        {kind === 'contests' && <>
          <Field label="وصف المسابقة"><textarea rows={3} className={inputCls} value={f.description} onChange={set('description')} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="تبدأ في"><input type="datetime-local" className={inputCls} value={f.startAt} onChange={set('startAt')} /></Field>
            <Field label="تنتهي في"><input type="datetime-local" className={inputCls} value={f.endAt} onChange={set('endAt')} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الجائزة (اختياري)"><input className={inputCls} value={f.prize} onChange={set('prize')} /></Field>
            <Field label="رابط المشاركة (اختياري)"><input dir="ltr" className={inputCls} value={f.url} onChange={set('url')} placeholder="https://" /></Field>
          </div>
        </>}

        {kind === 'files' && <>
          <div className="flex gap-2" role="group" aria-label="طريقة الإضافة">
            {[['upload', 'رفع ملف'], ['link', 'رابط خارجي']].map(([m, t]) => (
              <button key={m} type="button" onClick={() => setF((p) => ({ ...p, mode: m }))} aria-pressed={f.mode === m} className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition ${f.mode === m ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-light'}`}>{t}</button>))}
          </div>
          {f.mode === 'upload' ? (
            <label className="grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-brand hover:bg-brand-light">
              <Icon className="size-8 text-brand">{X.upload}</Icon>
              <span className="mt-2 font-semibold">{f.file ? f.file.name : editing && initial.kind === 'file' ? `الملف الحالي: ${initial.fileName} (اختر ملفًا لاستبداله)` : 'اضغط لاختيار ملف'}</span>
              <span className="mt-1 text-xs text-slate-500" dir="ltr">{FILE_EXT.join(' · ')} — max {MAX_MB}MB</span>
              <input type="file" className="hidden" accept={FILE_EXT.map((x) => `.${x}`).join(',')} onChange={(e) => setF((p) => ({ ...p, file: e.target.files?.[0] || null }))} />
            </label>
          ) : <Field label="الرابط"><input dir="ltr" className={inputCls} value={f.link} onChange={set('link')} placeholder="https://drive.google.com/..." /></Field>}
          {busy && f.mode === 'upload' && f.file && <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} /></div>}
        </>}

        <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <span><span className="block text-sm font-bold">نشر للطلاب</span><span className="text-xs text-slate-500">يظهر فقط للطلاب المشتركين في هذه المادة</span></span>
          <Switch on={f.published} onChange={() => setF((p) => ({ ...p, published: !p.published }))} label="نشر للطلاب" />
        </label>

        <ErrorBox msg={err} />
        <div className="flex gap-2">
          <Btn disabled={busy || loadingKey}>{busy ? 'جاري الحفظ…' : 'حفظ'}</Btn>
          <Btn type="button" variant="ghost" onClick={onClose}>إلغاء</Btn>
        </div>
      </form>
    </Modal>
  );
}

// ---------------- قائمة قسم واحد ----------------
function Panel({ kind, teacherId, pairs, subjectName, onData }) {
  const K = KINDS[kind];
  const [rows, setRows] = useState(null); const [editor, setEditor] = useState(null); const [err, setErr] = useState('');
  const load = async () => {
    try {
      const r = await getDocs(query(collection(db, K.coll), where('teacherId', '==', teacherId)));
      const list = r.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNew);
      setRows(list); setErr(''); onData?.(kind, list);
    } catch { setRows([]); setErr('تعذر تحميل البيانات'); }
  };
  useEffect(() => { setRows(null); load(); }, [teacherId, kind]);

  const toggle = async (x) => { try { await updateDoc(doc(db, K.coll, x.id), { published: !x.published }); await load(); } catch { setErr('تعذر تغيير حالة النشر'); } };
  const remove = async (x) => {
    if (!confirm(`حذف "${x.title}" نهائيًا؟`)) return;
    try {
      if (kind === 'files' && x.kind === 'file') await deleteChunks(x.id);
      await deleteDoc(doc(db, K.coll, x.id));
      if (kind === 'exams') await deleteDoc(doc(db, 'questions', x.id)).catch(() => {});
      await load();
    } catch { setErr('تعذر الحذف'); }
  };
  const meta = (x) => kind === 'exams' ? `${x.questions?.length || 0} سؤال • ${x.totalMarks || 0} درجة • ${x.durationMin || 0} دقيقة`
    : kind === 'contests' ? `${fmtDate(x.startAt)} ← ${fmtDate(x.endAt)}`
    : kind === 'files' ? (x.kind === 'link' ? 'رابط خارجي' : [x.fileName, x.size ? fmtSize(x.size) : ''].filter(Boolean).join(' • '))
    : x.description || '';
  const pairName = (x) => pairs.find((p) => p.id === `${x.subjectId}_${x.gradeId}`)?.name || subjectName(x.subjectId);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-brand-dark">{K.label} {rows ? `(${rows.length})` : ''}</h2>
        <Btn onClick={() => setEditor('new')} disabled={!pairs.length} className="flex items-center gap-2 !py-2 text-sm"><Icon className="size-4">{X.plus}</Icon>إضافة {K.one}</Btn>
      </div>
      <ErrorBox msg={err} />
      {rows === null ? <p className="text-slate-500">جاري التحميل…</p>
        : rows.length === 0 ? <Empty icon={K.icon} title={`لا توجد ${K.label} بعد`} text={`اضغط "إضافة ${K.one}" لنشر أول ${K.one} لطلابك.`} />
        : <ul className="space-y-3">{rows.map((x) => (
          <li key={x.id} className="group flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition duration-300 hover:shadow-lg hover:ring-brand/30">
            <span className={`grid size-12 shrink-0 place-items-center rounded-xl transition duration-300 group-hover:-rotate-6 group-hover:scale-110 ${K.tone}`}><Icon className="size-6">{K.icon}</Icon></span>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold leading-7">{x.title}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"><Chip tone="blue">{pairName(x)}</Chip><span className="truncate">{meta(x)}</span></div>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Switch on={x.published} onChange={() => toggle(x)} label={`نشر ${x.title}`} />{x.published ? 'منشور' : 'مسودة'}</span>
              <Btn variant="ghost" className="!px-3 !py-2 text-sm" onClick={() => setEditor(x)}>تعديل</Btn>
              <Btn variant="ghost" className="!px-3 !py-2 text-sm !text-red-600" onClick={() => remove(x)}>حذف</Btn>
            </div>
          </li>))}</ul>}
      {editor && <Editor kind={kind} teacherId={teacherId} pairs={pairs} initial={editor === 'new' ? null : editor} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); load(); }} />}
    </section>
  );
}

// ---------------- مركز المحتوى (يستخدمه المدرس والأدمن) ----------------
export function ContentHub({ teacherId, teacher, subjects, grades, tab: tabProp, hideTabs = false, onData }) {
  const [tabState, setTab] = useState('videos');
  const tab = tabProp || tabState;
  const sName = (id) => subjects.find((s) => s.id === id)?.name || '—';
  const gName = (id) => grades.find((g) => g.id === id)?.name || '—';
  const pairs = useMemo(() => (teacher?.assignments || []).map((k) => { const [s, g] = k.split('_'); return { id: k, subjectId: s, gradeId: g, name: `${sName(s)} – ${gName(g)}` }; }), [teacher, subjects, grades]);
  if (!pairs.length) return <Empty icon={I.book} title="لا توجد مواد مسندة" text="لم تُسنَد مواد وصفوف لهذا المدرس بعد. تُسنَد من لوحة الإدارة ← المدرسون." />;
  return (
    <div className="space-y-6">
      {!hideTabs && <div className="flex flex-wrap gap-2" role="tablist" aria-label="أقسام المحتوى">
        {Object.entries(KINDS).map(([id, K]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`group flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition duration-200 ${tab === id ? 'bg-gradient-to-br from-brand to-brand-dark text-white shadow-md shadow-brand/25' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-brand-light hover:text-brand'}`}>
            <Icon className="size-5 transition group-hover:scale-110">{K.icon}</Icon>{K.label}
          </button>))}
      </div>}
      <Panel key={`${tab}-${teacherId}`} kind={tab} teacherId={teacherId} pairs={pairs} subjectName={sName} onData={onData} />
    </div>
  );
}

// ---------------- تبويب المحتوى في لوحة الأدمن ----------------
export function AdminContent() {
  const [teachers, setTeachers] = useState([]); const [subjects, setSubjects] = useState([]); const [grades, setGrades] = useState([]);
  const [sel, setSel] = useState(''); const [err, setErr] = useState('');
  useEffect(() => {
    const all = async (c) => (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() }));
    Promise.all([all('teachers'), all('subjects'), all('grades')]).then(([t, s, g]) => { setTeachers(t); setSubjects(s); setGrades(g); }).catch(() => setErr('تعذر تحميل البيانات'));
  }, []);
  const teacher = teachers.find((t) => t.id === sel);
  return (
    <div className="space-y-6">
      <ErrorBox msg={err} />
      <div className="max-w-md"><Dropdown label="المدرس" placeholder="اختر المدرس لإدارة محتواه" icon={X.user} value={sel} options={teachers.map((t) => ({ id: t.id, name: t.fullName }))} onChange={setSel} /></div>
      {teacher ? <ContentHub teacherId={sel} teacher={teacher} subjects={subjects} grades={grades} />
        : <Empty icon={I.user} title="اختر مدرسًا" text="اختر مدرسًا من القائمة لعرض وإضافة وتعديل وحذف الفيديوهات والاختبارات والمسابقات والملفات الخاصة به." />}
    </div>
  );
}
