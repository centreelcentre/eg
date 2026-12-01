import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDocs, limit, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { deleteObject, ref } from 'firebase/storage';
import { db, secondaryAuth, storage } from '../firebase';
import { Card, Btn, Field, inputCls, ErrorBox } from '../ui';
import { normalizePhone, phoneToEmail } from '../lib/phone';

const all = async (q) => (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));

// ---------------- المدرسون ----------------
export function Teachers() {
  const empty = { fullName: '', phone: '', password: '', assignments: [] };
  const [teachers, setTeachers] = useState([]); const [users, setUsers] = useState({});
  const [subjects, setSubjects] = useState([]); const [grades, setGrades] = useState([]);
  const [form, setForm] = useState(empty); const [editId, setEditId] = useState(null);
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);

  const load = async () => {
    const [t, u, s, g] = await Promise.all([
      all(collection(db, 'teachers')), all(query(collection(db, 'users'), where('role', '==', 'teacher'))),
      all(collection(db, 'subjects')), all(collection(db, 'grades')),
    ]);
    setTeachers(t); setUsers(Object.fromEntries(u.map((x) => [x.id, x]))); setSubjects(s); setGrades(g);
  };
  useEffect(() => { load().catch(() => setErr('تعذر تحميل البيانات')); }, []);

  const gname = (id) => grades.find((g) => g.id === id)?.name || '—';
  const pairs = useMemo(() => subjects.flatMap((s) => (s.gradeIds || []).map((gid) => ({ key: `${s.id}_${gid}`, label: `${s.name} – ${gname(gid)}` }))), [subjects, grades]);
  const label = (k) => pairs.find((p) => p.key === k)?.label || k;
  const toggle = (k) => setForm({ ...form, assignments: form.assignments.includes(k) ? form.assignments.filter((x) => x !== k) : [...form.assignments, k] });
  const subjectIds = (a) => [...new Set(a.map((x) => x.split('_')[0]))];

  const save = async (e) => {
    e.preventDefault(); setErr(''); setOk('');
    const fullName = form.fullName.trim().replace(/\s+/g, ' ');
    if (fullName.length < 5) return setErr('اكتب اسم المدرس بالكامل');
    if (!form.assignments.length) return setErr('اختر مادة وصفًا واحدًا على الأقل');
    setBusy(true);
    try {
      if (editId) {
        const b = writeBatch(db);
        b.update(doc(db, 'teachers', editId), { fullName, assignments: form.assignments, subjectIds: subjectIds(form.assignments) });
        b.update(doc(db, 'users', editId), { fullName });
        await b.commit();
      } else {
        const phone = normalizePhone(form.phone);
        if (!phone) { setBusy(false); return setErr('رقم الهاتف غير صحيح'); }
        if (form.password.length < 8) { setBusy(false); return setErr('كلمة المرور الأولية 8 خانات على الأقل'); }
        const sa = secondaryAuth();
        const cred = await createUserWithEmailAndPassword(sa, phoneToEmail(phone), form.password);
        try {
          const now = serverTimestamp(); const b = writeBatch(db);
          b.set(doc(db, 'users', cred.user.uid), { role: 'teacher', phone, fullName, active: true, mustChange: true, createdAt: now });
          b.set(doc(db, 'teachers', cred.user.uid), { fullName, bio: '', photoUrl: '', assignments: form.assignments, subjectIds: subjectIds(form.assignments), createdAt: now });
          await b.commit();
        } catch (x) { await cred.user.delete().catch(() => {}); throw x; }
        await signOut(sa);
        setOk('تم إنشاء حساب المدرس. سلّمه رقم الهاتف وكلمة المرور الأولية، وسيُطلب منه تغييرها عند أول دخول.');
      }
      setForm(empty); setEditId(null); await load();
    } catch (x) {
      setErr(x?.code === 'auth/email-already-in-use' ? 'رقم الهاتف مسجل بالفعل' : 'تعذر الحفظ');
    } finally { setBusy(false); }
  };
  const setActive = async (id, active) => { try { await updateDoc(doc(db, 'users', id), { active }); await load(); } catch { setErr('تعذر تغيير الحالة'); } };

  // حذف مدرس: يحذف ملفه ومحتواه كله (فيديوهات/اختبارات/مسابقات/ملفات) ويعطّل حسابه.
  // حساب الدخول نفسه (Authentication) لا يُحذف من المتصفح، فيبقى رقم هاتفه محجوزًا.
  const removeTeacher = async (t) => {
    if (!confirm(`حذف المدرس "${t.fullName}" وكل محتواه (فيديوهات، اختبارات، مسابقات، ملفات) نهائيًا؟\nلا يمكن التراجع عن ذلك.`)) return;
    setErr(''); setOk(''); setBusy(true);
    try {
      for (const c of ['videos', 'exams', 'contests', 'resources', 'questions']) {
        const docs = (await getDocs(query(collection(db, c), where('teacherId', '==', t.id)))).docs;
        if (c === 'resources') for (const d of docs) { if (d.data().storagePath) await deleteObject(ref(storage, d.data().storagePath)).catch(() => {}); }
        for (let i = 0; i < docs.length; i += 400) { const b = writeBatch(db); docs.slice(i, i + 400).forEach((d) => b.delete(d.ref)); await b.commit(); }
      }
      const b = writeBatch(db);
      b.delete(doc(db, 'teachers', t.id));
      b.update(doc(db, 'users', t.id), { active: false, deleted: true });
      await b.commit();
      if (editId === t.id) { setForm(empty); setEditId(null); }
      setOk(`تم حذف المدرس "${t.fullName}" ومحتواه.`); await load();
    } catch { setErr('تعذر حذف المدرس. حاول مرة أخرى.'); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="h-fit">
        <h3 className="mb-3 font-bold">{editId ? 'تعديل مدرس' : 'إضافة مدرس'}</h3>
        <form onSubmit={save} className="space-y-3">
          <Field label="اسم المدرس"><input className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
          {!editId && <>
            <Field label="رقم الهاتف (رقم الدخول)"><input dir="ltr" inputMode="tel" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="كلمة المرور الأولية"><input dir="ltr" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          </>}
          <Field label="المواد والصفوف المسموح له بها">
            <div className="max-h-52 space-y-1 overflow-auto rounded-xl border border-slate-300 p-2">
              {pairs.map((p) => <label key={p.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.assignments.includes(p.key)} onChange={() => toggle(p.key)} />{p.label}</label>)}
              {!pairs.length && <p className="text-xs text-slate-400">أضف المواد وربطها بالصفوف أولًا</p>}
            </div>
          </Field>
          <ErrorBox msg={err} />{ok && <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700 ring-1 ring-green-200">{ok}</div>}
          <div className="flex gap-2"><Btn disabled={busy}>{editId ? 'حفظ' : 'إنشاء الحساب'}</Btn>{editId && <Btn type="button" variant="ghost" onClick={() => { setForm(empty); setEditId(null); }}>إلغاء</Btn>}</div>
        </form>
      </Card>
      <Card className="lg:col-span-2">
        <h3 className="mb-3 font-bold">المدرسون ({teachers.length})</h3>
        {!teachers.length ? <p className="text-slate-500">لا يوجد مدرسون بعد.</p> : (
          <ul className="divide-y divide-slate-100">
            {teachers.map((t) => { const u = users[t.id]; return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-semibold">{t.fullName} {u?.active === false && <span className="text-xs text-red-600">(معطّل)</span>}</div>
                  <div className="text-xs text-slate-500" dir="ltr">{u?.phone}</div>
                  <div className="text-xs text-slate-500">{(t.assignments || []).map(label).join(' • ')}</div>
                </div>
                <div className="flex gap-2">
                  <Btn variant="ghost" onClick={() => { setEditId(t.id); setForm({ fullName: t.fullName, phone: '', password: '', assignments: t.assignments || [] }); }}>تعديل</Btn>
                  <Btn variant="ghost" onClick={() => setActive(t.id, u?.active === false)}>{u?.active === false ? 'تفعيل' : 'تعطيل'}</Btn>
                  <Btn variant="ghost" className="!text-red-600" disabled={busy} onClick={() => removeTeacher(t)}>حذف</Btn>
                </div>
              </li>); })}
          </ul>
        )}
        <p className="mt-4 text-xs text-slate-400">ملاحظة: على الخطة المجانية لا يمكن إعادة تعيين كلمة مرور مدرس من هنا. إن نسيها، عطّل حسابه وأنشئ حسابًا جديدًا. حذف المدرس يحذف ملفه ومحتواه، لكن رقم هاتفه يبقى محجوزًا لأن حساب الدخول لا يُحذف من المتصفح.</p>
      </Card>
    </div>
  );
}

// ---------------- الطلاب ----------------
export function Students() {
  const [students, setStudents] = useState([]); const [users, setUsers] = useState({}); const [grades, setGrades] = useState([]);
  const [q, setQ] = useState(''); const [err, setErr] = useState('');
  const load = async () => {
    const [s, u, g] = await Promise.all([
      all(query(collection(db, 'students'), limit(300))),
      all(query(collection(db, 'users'), where('role', '==', 'student'), limit(300))),
      all(collection(db, 'grades')),
    ]);
    setStudents(s); setUsers(Object.fromEntries(u.map((x) => [x.id, x]))); setGrades(g);
  };
  useEffect(() => { load().catch(() => setErr('تعذر تحميل الطلاب')); }, []);
  const setActive = async (id, active) => { try { await updateDoc(doc(db, 'users', id), { active }); await load(); } catch { setErr('تعذر تغيير الحالة'); } };
  const shown = students.filter((s) => !q.trim() || s.fullName?.includes(q.trim()) || s.phone?.includes(q.trim()));
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-bold">الطلاب ({students.length})</h3>
        <input className={`${inputCls} max-w-xs`} placeholder="بحث بالاسم أو رقم الهاتف" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ErrorBox msg={err} />
      {!shown.length ? <p className="text-slate-500">لا يوجد طلاب.</p> : (
        <ul className="divide-y divide-slate-100">
          {shown.map((s) => { const u = users[s.id]; return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <div className="font-semibold">{s.fullName} {u?.active === false && <span className="text-xs text-red-600">(معطّل)</span>}</div>
                <div className="text-xs text-slate-500"><span dir="ltr">{s.phone}</span> • {s.governorate} • {grades.find((g) => g.id === s.gradeId)?.name || '—'}</div>
              </div>
              <Btn variant="ghost" onClick={() => setActive(s.id, u?.active === false)}>{u?.active === false ? 'تفعيل' : 'تعطيل'}</Btn>
            </li>); })}
        </ul>
      )}
    </Card>
  );
}
