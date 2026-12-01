import { useAuth } from '../auth';
import { Logo, Btn } from '../ui';

export default function Shell({ title, children }) {
  const { logout } = useAuth();
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-3">
          <Logo />
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-brand-light px-4 py-1.5 text-sm font-bold text-brand sm:block">{title}</span>
            <Btn variant="ghost" onClick={logout}>تسجيل الخروج</Btn>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 p-4 fade-in">{children}</main>
    </div>
  );
}
