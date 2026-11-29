import { useAuth } from '../auth';
import { Logo, Btn } from '../ui';

export default function Shell({ title, children }) {
  const { logout } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-3">
          <Logo />
          <div className="flex items-center gap-3"><span className="hidden font-semibold text-slate-600 sm:block">{title}</span><Btn variant="ghost" onClick={logout}>تسجيل الخروج</Btn></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 p-4 fade-in">{children}</main>
    </div>
  );
}
