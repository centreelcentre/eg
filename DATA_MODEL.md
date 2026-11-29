# نموذج البيانات (Firestore) – نسخة Spark

الدور يُقرأ من `users/{uid}.role` (admin/teacher/student) والحقل `active` للتعطيل و`mustChange` لإجبار تغيير كلمة المرور.
لا توجد Functions: كل الكتابة من المتصفح، وتحميها القواعد. لا مجموعة admins ولا teacherSubjects (الصلاحيات في teachers.assignments).

الجداول المطلوبة تتحول إلى مجموعات. العلاقات بالمعرّفات (uid أو معرّف الوثيقة).

| المجموعة | أهم الحقول | ملاحظات |
|---|---|---|
| users/{uid} | role, phone, fullName, active | لا كتابة من العميل |
| students/{uid} | fullName, whatsapp, governorate, stageId, gradeId | |
| teachers/{uid} | fullName, bio, photoUrl, subjectIds[], assignments["subjectId_gradeId"] | الصلاحيات تُقرأ من assignments |
| admins/{uid} | | |
| stages/{id} | name, order | |
| grades/{id} | name, stageId, order | |
| subjects/{id} | name, gradeIds[] | |
| teacherSubjects/{id} | teacherId, subjectId, gradeId | |
| enrollments/{studentUid_teacherId_subjectId} | studentId, teacherId, subjectId, gradeId, status (pending/active/suspended), startDate, endDate | **مفتاح الوصول للمحتوى** |
| subscriptions/{id} | studentId, enrollmentId, startDate, endDate, status | سجل الفترات (جاهز للدفع لاحقًا) |
| courses, lessons, videos, assignments, resources, exams | teacherId, subjectId, gradeId, published, order | نفس الحقول الأربعة في كل محتوى |
| videos | + youtubeUrl, lessonId, unit, order | |
| questions/{id} | examId, teacherId, type, text, options, correct | **مخفية عن الطالب** |
| examAttempts/{id} | examId, studentId, teacherId, answers, autoScore, manualScores, totalScore | تُنشأ وتُصحَّح عبر Functions |
| assignmentSubmissions/{id} | assignmentId, studentId, teacherId, subjectId, filePath, status, score, feedback | |
| certificates/{id} | studentId, subjectId, teacherId, serial, issuedAt | PDF عبر Function |
| notifications/{id} | userId, type, title, body, read | |
| teacherStudents/{teacherId_studentId} | teacherId, studentId | يحدّثها النظام عند التفعيل |
| auditLogs/{id} | actorUid, action, target, at | للأدمن فقط |

## قواعد مهمة للاستعلامات
قواعد Firestore ترفض أي استعلام قد يعيد وثائق غير مسموحة. لذلك يجب أن يضيف الكود
`where('published','==',true)` و`where('teacherId','==',...)` أو `where('subjectId','==',...)` في استعلامات الطالب والمدرس.

## ما يتم عبر Cloud Functions (المرحلة التالية)
تسجيل الطالب، إنشاء المدرس، تفعيل الاشتراك، بدء الاختبار (يرسل الأسئلة بلا إجابات)، التصحيح التلقائي،
إصدار الشهادة PDF، روابط تحميل الملفات الموقّعة، الإشعارات، سجل العمليات.
