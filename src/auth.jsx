import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { normalizePhone, phoneToEmail } from './lib/phone';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export const homeFor = (role) => ({ admin: '/admin', teacher: '/teacher', student: '/student' }[role] || '/');

export function authError(e) {
  const c = e?.code || e?.message || '';
  if (c === 'INVALID_PHONE') return 'رقم الهاتف غير صحيح';
  if (c === 'DISABLED') return 'هذا الحساب معطّل، تواصل مع الإدارة';
  if (c === 'NO_PROFILE') return 'الحساب غير مكتمل، تواصل مع الإدارة';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'رقم الهاتف أو كلمة المرور غير صحيحة';
  if (c.includes('too-many-requests')) return 'محاولات كثيرة، حاول لاحقًا';
  if (c.includes('network')) return 'تعذر الاتصال بالإنترنت';
  return 'حدث خطأ غير متوقع';
}

const fetchProfile = async (uid) => {
  try { const s = await getDoc(doc(db, 'users', uid)); return s.exists() ? s.data() : null; } catch { return null; }
};

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, role: null, mustChange: false, loading: true });
  const seq = useRef(0);

  const load = async (u) => {
    const id = ++seq.current;
    if (!u) return setState({ user: null, role: null, mustChange: false, loading: false });
    const p = await fetchProfile(u.uid);
    if (id !== seq.current) return;
    if (p && p.active === false) { await signOut(auth); return; }
    setState({ user: u, role: p?.role || null, mustChange: !!p?.mustChange, loading: false });
  };
  useEffect(() => onAuthStateChanged(auth, load), []);

  const login = async (phone, password) => {
    const p = normalizePhone(phone);
    if (!p) throw new Error('INVALID_PHONE');
    const cred = await signInWithEmailAndPassword(auth, phoneToEmail(p), password);
    const prof = await fetchProfile(cred.user.uid);
    if (!prof) { await signOut(auth); throw new Error('NO_PROFILE'); }
    if (prof.active === false) { await signOut(auth); throw new Error('DISABLED'); }
    seq.current++;
    setState({ user: cred.user, role: prof.role, mustChange: !!prof.mustChange, loading: false });
    return prof.role;
  };
  const logout = () => signOut(auth);
  const refresh = () => load(auth.currentUser);
  return <Ctx.Provider value={{ ...state, login, logout, refresh }}>{children}</Ctx.Provider>;
}
