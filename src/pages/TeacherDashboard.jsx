import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Spinner } from '../ui';
import Shell from './Shell';
import { ContentHub } from './ContentManager';

export default function TeacherDashboard() {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    (async () => {
      const uid = auth.currentUser.uid;
      const all = async (c) => (await getDocs(collection(db, c))).docs.map((x) => ({ id: x.id, ...x.data() }));
      const [t, subjects, grades] = await Promise.all([getDoc(doc(db, 'teachers', uid)), all('subjects'), all('grades')]);
      if (!t.exists()) throw new Error('no teacher');
      setD({ uid, teacher: t.data(), subjects, grades });
    })().catch(() => setErr('تعذر تحميل بياناتك'));
  }, []);

  if (err) return <Shell title="لوحة المدرس"><p className="rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200">{err}</p></Shell>;
  if (!d) return <Spinner />;
  return (
    <Shell title="لوحة المدرس">
      <div>
        <h1 className="font-display text-2xl font-bold">مرحبًا أ. {d.teacher.fullName}</h1>
        <p className="mt-1 text-sm text-slate-500">تدير هنا الفيديوهات والاختبارات والمسابقات والملفات الخاصة بموادك فقط.</p>
      </div>
      <ContentHub teacherId={d.uid} teacher={d.teacher} subjects={d.subjects} grades={d.grades} />
    </Shell>
  );
}
