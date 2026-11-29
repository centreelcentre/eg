import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, homeFor, authError } from '../auth';
import { Logo, Card, Btn, Field, inputCls, ErrorBox } from '../ui';
import { waLink } from '../lib/phone';

export default function Login({ title }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const [phone, setPhone] = useState(''); const [pw, setPw] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const wa = waLink('مرحبًا، نسيت كلمة المرور الخاصة بحسابي في سنتر السنتر');

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { nav(homeFor(await login(phone, pw)), { replace: true }); }
    catch (x) { setErr(authError(x)); }
    finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-light via-white to-white p-4">
      <Card className="w-full max-w-md space-y-5 fade-in">
        <Logo />
        <h1 className="text-xl font-bold">{title}</h1>
        <form onSubmit={submit} className="space-y-4">
          <Field label="رقم الهاتف"><input inputMode="tel" dir="ltr" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" /></Field>
          <Field label="كلمة المرور"><input type="password" dir="ltr" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <ErrorBox msg={err} />
          <Btn disabled={busy} className="w-full">{busy ? 'جاري الدخول…' : 'تسجيل الدخول'}</Btn>
        </form>
        <div className="space-y-1 text-center text-sm text-slate-600">
          <p>ليس لديك حساب؟ <Link to="/register" className="font-semibold text-brand">إنشاء حساب طالب</Link></p>
          <p>نسيت كلمة المرور؟ {wa ? <a href={wa} target="_blank" rel="noreferrer" className="font-semibold text-brand">تواصل مع الإدارة</a> : 'تواصل مع الإدارة لإعادة تعيينها'}</p>
        </div>
      </Card>
    </div>
  );
}
