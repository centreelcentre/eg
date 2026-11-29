import { Card } from '../ui';
import Shell from './Shell';

export default function TeacherDashboard() {
  return (
    <Shell title="لوحة المدرس">
      <h1 className="text-2xl font-bold">مرحبًا بك في لوحة المدرس</h1>
      <Card className="text-slate-600">أدوات إدارة الفيديوهات والاختبارات والواجبات والملفات ستتوفر في المراحل القادمة.</Card>
    </Shell>
  );
}
