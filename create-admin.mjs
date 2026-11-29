// تشغيل مرة واحدة لإنشاء الأدمن الأول:
//   GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json \
//   ADMIN_PHONE=01012345678 ADMIN_PASSWORD='كلمة-قوية' node scripts/create-admin.mjs
// لا تضع serviceAccount.json في GitHub أبدًا.
import admin from 'firebase-admin';

const phone = (process.env.ADMIN_PHONE || '').replace(/\D/g, '');
const password = process.env.ADMIN_PASSWORD || '';
if (phone.length < 10) throw new Error('ADMIN_PHONE غير صالح');
if (password.length < 8) throw new Error('ADMIN_PASSWORD يجب ألا تقل عن 8 خانات');

admin.initializeApp();
const email = `${phone}@center-el-center.app`; // البريد الداخلي المشتق من الهاتف

let user;
try { user = await admin.auth().getUserByEmail(email); }
catch { user = await admin.auth().createUser({ email, password, displayName: 'مدير المنصة' }); }

await admin.auth().setCustomUserClaims(user.uid, { role: 'admin', mustChangePassword: true });
const now = admin.firestore.FieldValue.serverTimestamp();
await admin.firestore().doc(`users/${user.uid}`).set({ role: 'admin', phone, fullName: 'مدير المنصة', active: true, createdAt: now }, { merge: true });
await admin.firestore().doc(`admins/${user.uid}`).set({ createdAt: now }, { merge: true });
console.log('تم إنشاء الأدمن. uid =', user.uid, '— سيُطلب منه تغيير كلمة المرور عند أول دخول.');
