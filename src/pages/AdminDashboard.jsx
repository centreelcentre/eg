import { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Card, Btn, Field, inputCls, ErrorBox } from '../ui';
import Shell from './Shell';
import { Teachers, Students } from './AdminPeople';
import { AdminContent } from './ContentManager';

const TABS = [
  { id: 'stages', label: 'المراحل', fields: [{ key: 'name', label: 'اسم المرحلة', type: 'text', required: true }, { key: 'order', label: 'الترتيب', type: 'number' }] },
  { id: 'grades', label: 'الصفوف', fields: [{ key: 'name', label: 'اسم الصف', type: 'text', required: true }, { key: 'stageId', label: 'المرحلة', type: 'select', from: 'stages', required: true }, { key: 'order', label: 'الترتيب', type: 'number' }] },
  { id: 'subjects', label: 'المواد', fields: [{ key: 'name', label: 'اسم المادة', type: 'text', required: true }, { key: 'gradeIds', label: 'الصفوف الخاصة بها', type: 'multi', from: 'grades', required: true }] },
];

const fetchAll = async (c) => (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

function Crud({ tab }) {
  const [rows, setRows] = useState([]); const [opts, setOpts] = useState({});
  const [form, setForm] = useState({}); const [editId, setEditId] = useState(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);

  const load = async () => {
    setRows(await fetchAll(tab.id));
    const o = {};
    for (const f of tab.fields) if (f.from) o[f.from] = await fetchAll(f.from);
    setOpts(o);
  };
  useEffect(() => { setForm({}); setEditId(null); setErr(''); load().catch(() => setErr('تعذر تحميل البيانات')); }, [tab.id]);

  const nameOf = (coll, id) => opts[coll]?.find((x) => x.id === id)?.name || '—';
  const show = (r, f) => f.type === 'select' ? nameOf(f.from, r[f.key]) : f.type === 'multi' ? (r[f.key] || []).map((i) => nameOf(f.from, i)).join('، ') : r[f.key];

  const save = async (e) => {
    e.preventDefault(); setErr('');
    const data = {};
    for (const f of tab.fields) {
      let v = form[f.key];
      if (f.type === 'number') v = Number(v || 0);
      if (f.type === 'multi') v = v || [];
      if (f.required && (v === undefined || v === '' || (Array.isArray(v) && !v.length))) return setErr(`الحقل مطلوب: ${f.label}`);
      data[f.key] = typeof v === 'string' ? v.trim() : v;
    }
    setBusy(true);
    try {
      if (editId) await updateDoc(doc(db, tab.id, editId), data);
      else await addDoc(collection(db, tab.id), { ...data, createdAt: serverTimestamp() });
      setForm({}); setEditId(null); await load();
    } catch { setErr('تعذر الحفظ'); } finally { setBusy(false); }
  };
  const remove = async (r) => {
    if (!confirm(`حذف "${r.name}"؟`)) return;
    try { await deleteDoc(doc(db, tab.id, r.id)); await load(); } catch { setErr('تعذر الحذف'); }
  };
  const toggle = (key, id) => { const cur = form[key] || []; setForm({ ...form, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] }); };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1 h-fit">
        <h3 className="mb-3 font-bold">{editId ? 'تعديل' : 'إضافة'} {tab.label}</h3>
        <form onSubmit={save} className="space-y-3">
          {tab.fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.type === 'select' ? (
                <select className={inputCls} value={form[f.key] || ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                  <option value="">اختر…</option>{(opts[f.from] || []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              ) : f.type === 'multi' ? (
                <div className="max-h-44 space-y-1 overflow-auto rounded-xl border border-slate-300 p-2">
                  {(opts[f.from] || []).map((o) => <label key={o.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={(form[f.key] || []).includes(o.id)} onChange={() => toggle(f.key, o.id)} />{o.name}</label>)}
                  {!(opts[f.from] || []).length && <p className="text-xs text-slate-400">أضف الصفوف أولًا</p>}
                </div>
              ) : <input type={f.type} className={inputCls} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />}
            </Field>
          ))}
          <ErrorBox msg={err} />
          <div className="flex gap-2"><Btn disabled={busy}>{editId ? 'حفظ التعديل' : 'إضافة'}</Btn>{editId && <Btn type="button" variant="ghost" onClick={() => { setForm({}); setEditId(null); }}>إلغاء</Btn>}</div>
        </form>
      </Card>
      <Card className="lg:col-span-2">
        <h3 className="mb-3 font-bold">{tab.label} ({rows.length})</h3>
        {rows.length === 0 ? <p className="text-slate-500">لا توجد بيانات بعد.</p> : (
          <ul className="divide-y divide-slate-100">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div><div className="font-semibold">{r.name}</div><div className="text-xs text-slate-500">{tab.fields.filter((f) => f.key !== 'name' && f.key !== 'order').map((f) => `${f.label}: ${show(r, f)}`).join(' • ')}</div></div>
                <div className="flex gap-2"><Btn variant="ghost" onClick={() => { setEditId(r.id); setForm(r); }}>تعديل</Btn><Btn variant="ghost" className="!text-red-600" onClick={() => remove(r)}>حذف</Btn></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function AdminDashboard() {
  const sections = [
    ...TABS.map((t) => ({ id: t.id, label: t.label, render: () => <Crud tab={t} /> })),
    { id: 'teachers', label: 'المدرسون', render: () => <Teachers /> },
    { id: 'content', label: 'محتوى المدرسين', render: () => <AdminContent /> },
    { id: 'students', label: 'الطلاب', render: () => <Students /> },
  ];
  const [cur, setCur] = useState(sections[0].id);
  const sec = sections.find((x) => x.id === cur);
  return (
    <Shell title="لوحة الإدارة">
      <h1 className="text-2xl font-bold">لوحة الإدارة</h1>
      <div className="flex flex-wrap gap-2">{sections.map((t) => <Btn key={t.id} variant={t.id === cur ? 'primary' : 'ghost'} onClick={() => setCur(t.id)}>{t.label}</Btn>)}</div>
      <div key={cur}>{sec.render()}</div>
    </Shell>
  );
}
