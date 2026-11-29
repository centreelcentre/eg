const AR = '٠١٢٣٤٥٦٧٨٩';
// يرجع رقمًا مصريًا بصيغة 01XXXXXXXXX أو null
export function normalizePhone(v) {
  let s = String(v || '').replace(/[٠-٩]/g, (d) => AR.indexOf(d)).replace(/\D/g, '');
  if (s.startsWith('0020')) s = '0' + s.slice(4);
  else if (s.startsWith('20') && s.length === 12) s = '0' + s.slice(2);
  return /^01[0125]\d{8}$/.test(s) ? s : null;
}
export const phoneToEmail = (p) => `${p}@center-el-center.app`;
export const WHATSAPP = import.meta.env.VITE_WHATSAPP || '';
export const waLink = (text = '') => (WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : '');
export const GOVERNORATES = ['القاهرة','الجيزة','الإسكندرية','الدقهلية','البحيرة','الفيوم','الغربية','الإسماعيلية','المنوفية','المنيا','القليوبية','الوادي الجديد','السويس','أسوان','أسيوط','بني سويف','بورسعيد','دمياط','الشرقية','جنوب سيناء','كفر الشيخ','مطروح','الأقصر','قنا','شمال سيناء','سوهاج','البحر الأحمر'];
