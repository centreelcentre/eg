// يستخرج معرّف فيديو يوتيوب (11 حرفًا) من أي صيغة رابط. لا نخزّن الرابط نفسه، المعرّف فقط.
export const ytId = (input = '') => {
  const s = String(input).trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  return s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)?.[1] || '';
};
