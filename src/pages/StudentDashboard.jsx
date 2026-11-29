import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Card, Spinner } from '../ui';
import Shell from './Shell';

export default function StudentDashboard() {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    (async () => {
      const s = (await getDoc(doc(db, 'students', auth.currentUser.uid))).data();
      const [g, st] = await Promise.all([getDoc(doc(db, 'grades', s.gradeId)), getDoc(doc(db, 'stages', s.stageId))]);
      setD({ ...s, gradeName: g.data()?.name, stageName: st.data()?.name });
    })().catch(() => setErr('تعذر تحميل بياناتك'));
  }, []);
  if (err) return <Shell title="لوحة الطالب"><Card>{err}</Card></Shell>;
  if (!d) return <Spinner />;
  const rows = [['الاسم', d.fullName], ['رقم الهاتف', d.phone], ['واتساب', d.whatsapp], ['المحافظة', d.governorate], ['المرحلة', d.stageName], ['الصف', d.gradeName]];
  return (
    <Shell title="لوحة الطالب">
      <h1 className="text-2xl font-bold">مرحبًا {d.fullName.split(' ')[0]} 👋</h1>
      <Card>
        <h2 className="mb-3 font-bold text-brand-dark">حسابي</h2>
        <dl className="grid gap-3 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-semibold" dir={k.includes('هاتف') || k === 'واتساب' ? 'ltr' : undefined}>{v}</dd></div>)}</dl>
      </Card>
      <Card className="text-slate-600">اختيار المواد والمدرسين والفيديوهات والاختبارات والواجبات ستتوفر في المراحل القادمة.</Card>
    </Shell>
  );
}
