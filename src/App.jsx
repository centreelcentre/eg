import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { updatePassword } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { useAuth, homeFor } from './auth';
import { Spinner, Card, Btn, Field, inputCls, ErrorBox, Logo } from './ui';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';

// إجبار تغيير كلمة المرور الأولية (للأدمن والمدرسين الجدد)
function ForcePassword() {
  const { refresh, logout } = useAuth();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (pw.length < 8) return setErr('كلمة المرور يجب ألا تقل عن 8 خانات');
    if (pw !== pw2) return setErr('كلمتا المرور غير متطابقتين');
    setBusy(true);
    try {
      await updatePassword(auth.currentUser, pw);
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { mustChange: false });
      await refresh();
    } catch (x) {
      setErr(x?.code === 'auth/requires-recent-login' ? 'سجّل الدخول من جديد ثم أعد المحاولة' : 'تعذر تغيير كلمة المرور');
    } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <Card className="w-full max-w-md space-y-4 fade-in">
        <Logo />
        <h1 className="text-xl font-bold">يجب تغيير كلمة المرور الأولية</h1>
        <form onSubmit={submit} className="space-y-3">
          <Field label="كلمة المرور الجديدة"><input type="password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="تأكيد كلمة المرور"><input type="password" className={inputCls} value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          <ErrorBox msg={err} />
          <Btn disabled={busy} className="w-full">حفظ ومتابعة</Btn>
        </form>
        <Btn variant="ghost" onClick={logout} className="w-full">تسجيل الخروج</Btn>
      </Card>
    </div>
  );
}

function RequireRole({ role, children }) {
  const { user, role: r, loading, mustChange } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (r !== role) return <Navigate to={homeFor(r)} replace />;
  if (mustChange) return <ForcePassword />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login title="تسجيل دخول الطلاب" />} />
      <Route path="/teacher-login" element={<Login title="دخول المعلمين" />} />
      <Route path="/register" element={<Register />} />
      <Route path="/student" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
      <Route path="/teacher" element={<RequireRole role="teacher"><TeacherDashboard /></RequireRole>} />
      <Route path="/admin" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
