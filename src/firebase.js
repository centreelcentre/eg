import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const cfg = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
};
const app = initializeApp(cfg);
export const auth = getAuth(app);
export const db = getFirestore(app);

// تطبيق ثانوي لإنشاء حساب مدرس دون تسجيل خروج الأدمن
export const secondaryAuth = () => getAuth(getApps().find((a) => a.name === 'secondary') || initializeApp(cfg, 'secondary'));
