import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const cfg = {
  apiKey: import.meta.env.VITE_FB_API_KEY || 'AIzaSyDjv2jx-x5UMh13NJHTo6Hz50Wp_NvBSp4',
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN || 'centreelcentre.firebaseapp.com',
  projectId: import.meta.env.VITE_FB_PROJECT_ID || 'centreelcentre',
  appId: import.meta.env.VITE_FB_APP_ID || '1:335821328135:web:042e0c15b31d481180bfa2',
};
const app = initializeApp(cfg);
export const auth = getAuth(app);
export const db = getFirestore(app);

// تطبيق ثانوي لإنشاء حساب مدرس دون تسجيل خروج الأدمن
export const secondaryAuth = () => getAuth(getApps().find((a) => a.name === 'secondary') || initializeApp(cfg, 'secondary'));
