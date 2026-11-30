// تصغير الصورة وقصّها مربعة (320px) وضغطها لتُحفظ داخل Firestore (بدون Storage)
export const toAvatar = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const S = 320, side = Math.min(img.width, img.height);
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
    URL.revokeObjectURL(url);
    let q = 0.85, out = c.toDataURL('image/jpeg', q);
    while (out.length > 140000 && q > 0.4) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
    resolve(out);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
  img.src = url;
});
