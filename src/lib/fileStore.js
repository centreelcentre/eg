// تخزين الملفات داخل Firestore (مجاني، بدون Firebase Storage الذي يتطلب خطة Blaze).
// كل ملف يُقسَّم إلى أجزاء ~750KB تُحفظ في resources/{id}/chunks/{0000,0001,...} (حد المستند ~1MB).
import { Bytes, collection, doc, getDocs, orderBy, query, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';

export const CHUNK = 750000;
export const MAX_FILE_MB = 8;

export async function saveFile(id, file, onProgress = () => {}) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const n = Math.max(1, Math.ceil(buf.length / CHUNK));
  for (let i = 0; i < n; i++) {
    await setDoc(doc(db, 'resources', id, 'chunks', String(i).padStart(4, '0')), { i, data: Bytes.fromUint8Array(buf.slice(i * CHUNK, (i + 1) * CHUNK)) });
    onProgress(Math.round(((i + 1) / n) * 100));
  }
  return n;
}

export async function loadFile(id, meta = {}) {
  const snap = await getDocs(query(collection(db, 'resources', id, 'chunks'), orderBy('i')));
  return new Blob(snap.docs.map((d) => d.data().data.toUint8Array()), { type: meta.contentType || 'application/octet-stream' });
}

export async function deleteChunks(id) {
  const snap = await getDocs(collection(db, 'resources', id, 'chunks'));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const b = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
    await b.commit();
  }
}
