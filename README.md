# سنتر السنتر – Center El Center (نسخة الخطة المجانية Spark)

React + Vite + Tailwind (RTL) على GitHub Pages، وFirebase Spark (Authentication + Firestore فقط).
لا Cloud Functions ولا Cloud Storage.

## الإعداد
1. أنشئ مشروع Firebase على خطة Spark. فعّل **Authentication > Sign-in method > Email/Password**.
2. أنشئ **Firestore Database** (Production mode)، ثم من تبويب Rules الصق محتوى `firestore.rules` واضغط Publish.
3. Authentication > Settings > Authorized domains: أضف `centreelcentre.github.io`.
4. Project settings > Your apps > أضف تطبيق Web، وانسخ القيم (apiKey وauthDomain وprojectId وappId).
5. **الأدمن الأول (يدويًا من الكونسول):**
   - Authentication > Users > Add user: البريد `01XXXXXXXXX@center-el-center.app` (رقم هاتفك) وكلمة مرور قوية.
   - انسخ الـ UID، ثم Firestore > Start collection `users` > Document ID = الـ UID، وأضف الحقول:
     `role` (string) = `admin` ، `phone` (string) = `01XXXXXXXXX` ، `fullName` (string) = مدير المنصة ،
     `active` (boolean) = true ، `mustChange` (boolean) = true
6. في GitHub: Settings > Pages > Source = GitHub Actions. وفي Settings > Secrets and variables > Actions > Variables أضف المتغيرات الموجودة في `.env.example`.
7. ادفع إلى `main` وسيُنشر الموقع على `https://centreelcentre.github.io/eg/`.

## حدود الخطة المجانية
- Firestore: 1 جيجابايت تخزين، 50 ألف قراءة و20 ألف كتابة يوميًا.
- لا رفع ملفات: الملفات تُضاف كروابط (غير محمية فعليًا).
- لا تصحيح فوري للاختبارات (الإجابات لا يمكن إخفاؤها دون خادم): التصحيح من لوحة المدرس.
- لا إعادة تعيين كلمة مرور من الأدمن.
