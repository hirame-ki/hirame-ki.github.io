// 불러오기 (PRD F1-1~F1-3, F1-12~F1-14, 8.5)
// 시안 reference/prototype.html 의 '불러오기'를 옮겼다. bitmapOf, importPhoto, importVideo, filesFrom 은 그대로다.
// 바꾼 점: 지원 형식을 PRD F1-2 대로 좁히고 건너뛴 파일 수를 세며, 진행률을 'import' 알림으로 보낸다.
// shrink 의 JPEG 품질은 PRD 8.5 값(0.92)이다(시안 0.9).
import { mk, mb, yieldUI, clamp } from '../util.js';
import { S, gkeyOf, emit } from '../state.js';
import { lightBitmap } from './light.js';
import { okDate, exifDate } from './exif.js';
import { ensureHeic } from './heic.js';
import { applySaved, wasRemoved } from './saved.js';

let nextId = 1;
export const newId = () => nextId++;

// 지원 형식 (PRD F1-2): 사진 JPG·PNG·WEBP·HEIC·HEIF, 영상 MP4·MOV·M4V·WEBM
const PHOTO_EXT = /\.(jpe?g|png|webp|hei[cf])$/i, VIDEO_EXT = /\.(mp4|mov|m4v|webm)$/i;
const PHOTO_MIME = /^image\/(jpeg|pjpeg|png|webp|hei[cf](-sequence)?)$/i, VIDEO_MIME = /^video\/(mp4|quicktime|webm|x-m4v)$/i;
export const isVid = (f) => VIDEO_MIME.test(f.type) || VIDEO_EXT.test(f.name);
export const isImg = (f) => PHOTO_MIME.test(f.type) || PHOTO_EXT.test(f.name);
export const isHeicF = (f) => /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
// 폴더를 넣을 때 따라오는 시스템 파일은 건너뛴 수에 넣지 않는다.
const isJunk = (f) => /^\./.test(f.name) || /^(thumbs\.db|desktop\.ini)$/i.test(f.name);

export async function bitmapOf(blob, w) { try { return await lightBitmap(blob, w, 'medium'); } catch (e) { const b = await createImageBitmap(blob); const k = w / b.width, c = mk(w, Math.max(1, Math.round(b.height * k))); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close(); return c; } }
export async function shrink(blob, max) { const b = await createImageBitmap(blob), k = Math.min(1, max / Math.max(b.width, b.height)), c = mk(Math.round(b.width * k), Math.round(b.height * k)); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close(); return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); }
// 얼굴 찾기(12-11 사용자 요청): 브라우저에 FaceDetector 가 있을 때만 쓴다(없으면 사진 다듬기 창에서 손으로 정한다).
// 찾은 얼굴들을 감싸는 네모의 가운데를 사진의 중심으로 삼는다. 라이브러리를 더 받지 않는다.
let FD;
export async function faceFocus(img) {
  if (FD === undefined) { try { FD = 'FaceDetector' in window ? new window.FaceDetector({ fastMode: true, maxDetectedFaces: 12 }) : null; } catch (e) { FD = null; } }
  if (!FD) return null;
  try {
    const fs = await FD.detect(img); if (!fs.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const { boundingBox: b } of fs) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
    return { x: Math.round(clamp((x0 + x1) / 2 / img.width, 0, 1) * 1000) / 1000, y: Math.round(clamp((y0 + y1) / 2 / img.height, 0, 1) * 1000) / 1000, auto: true };
  } catch (e) { console.warn('얼굴 찾기를 쓸 수 없어요', e); FD = null; return null; }
}
export async function importPhoto(f) {
  let blob = f, thumb = null, date = await exifDate(f);
  try { thumb = await bitmapOf(f, 360); }
  catch (e) { if (!isHeicF(f)) throw e; const conv = await ensureHeic(); blob = await shrink(await conv({ blob: f, type: 'image/jpeg', quality: 0.92 }), 2560); thumb = await bitmapOf(blob, 360); }
  const guessed = !date; if (!date) date = new Date(f.lastModified || Date.now());
  const it = { id: newId(), type: 'photo', file: f, blob, name: f.name, date, guessed, gkey: gkeyOf(date), sk: date.getTime(), aspect: thumb.width / thumb.height, thumb };
  const focus = await faceFocus(thumb); if (focus) it.focus = focus;
  return it;
}
export async function importVideo(f) {
  const MB = await mb(), input = new MB.Input({ source: new MB.BlobSource(f), formats: MB.ALL_FORMATS }), vt = await input.getPrimaryVideoTrack();
  if (!vt) throw new Error('영상 트랙이 없어요');
  const [ok, dur, vw, vh] = await Promise.all([vt.canDecode().catch(() => false), input.computeDuration(), vt.getDisplayWidth(), vt.getDisplayHeight()]);
  let date = null, thumb = null, at = null;
  try { const tg = await input.getMetadataTags(); date = okDate(tg.creationTime) || okDate(tg.date); } catch (e) { /* 날짜 없음 */ }
  if (ok) { try { const w = await new MB.CanvasSink(vt, { width: 360 }).getCanvas(Math.min(0.6, dur * 0.3)); if (w) thumb = await createImageBitmap(w.canvas); } catch (e) { console.warn(e); } }
  try { at = await input.getPrimaryAudioTrack(); if (at && !(await at.canDecode())) at = null; } catch (e) { at = null; }
  const guessed = !date; if (!date) date = new Date(f.lastModified || Date.now());
  return { id: newId(), type: 'video', file: f, name: f.name, date, guessed, gkey: gkeyOf(date), sk: date.getTime(), aspect: vw / vh || 16 / 9, vw, vh, dur, thumb, bad: !ok || !thumb, vt, at, input };
}

export const fileKey = (f) => `${f.name}|${f.size}|${f.lastModified}`;
export let importing = false;
// 불러오기. 결과는 { added, fails, skipped, bad } 이고, 진행 중에는 emit('import', { done, total }) 를 보낸다.
export async function addFiles(list) {
  const all = [...list].filter((f) => !isJunk(f)), okType = all.filter((f) => isVid(f) || isImg(f)), skipped = all.length - okType.length;
  if (importing) { if (okType.length) emit('import', { phase: 'busy' }); else emit('import', { phase: 'none', skipped }); return null; }
  // 같은 파일(이름·크기·고친 날짜가 같음)은 한 번만 넣는다.
  const have = new Set(S.items.filter((i) => i.file).map((i) => fileKey(i.file))), fresh = [];
  for (const f of okType) { const k = fileKey(f); if (!have.has(k)) { have.add(k); fresh.push(f); } }
  const dup = okType.length - fresh.length;
  // 작업을 불러왔으면(saved.js) 지난번에 뺀 사진은 다시 넣지 않는다.
  const files = fresh.filter((f) => !wasRemoved(f)), gone = fresh.length - files.length;
  if (!files.length) { emit('import', { phase: 'none', skipped, dup, gone }); return null; }
  importing = true;
  const demo = S.items.filter((i) => i.sample);
  if (demo.length) { S.items = S.items.filter((i) => !i.sample); S.yearPinned = false; emit('samples-cleared', demo); emit('items'); }
  const fails = [], before = new Set(S.items.map((i) => i.id));
  emit('import', { phase: 'start', done: 0, total: files.length });
  try {
    for (let i = 0; i < files.length; i++) {
      try { const it = isVid(files[i]) ? await importVideo(files[i]) : await importPhoto(files[i]); applySaved(it); S.items.push(it); } catch (e) { console.warn(files[i].name, e); fails.push(files[i].name); }
      emit('import', { phase: 'progress', done: i + 1, total: files.length });
      if ((i + 1) % 12 === 0) { emit('items'); await yieldUI(); }
    }
  } finally { importing = false; }
  const added = S.items.filter((i) => !before.has(i.id)), res = { added: added.length, fails: fails.length, skipped, dup, gone, bad: added.filter((i) => i.bad).length, total: files.length };
  emit('items');
  emit('import', { phase: 'end', ...res });
  return res;
}
export async function filesFrom(entries, plain) {
  if (!entries.length) return plain; const out = [];
  const walk = async (en) => { if (en.isFile) out.push(await new Promise((res, rej) => en.file(res, rej))); else if (en.isDirectory) { const rd = en.createReader(); let batch; do { batch = await new Promise((res, rej) => rd.readEntries(res, rej)); for (const e of batch) { try { await walk(e); } catch (er) { console.warn('읽지 못한 파일', e.name, er); } } } while (batch.length); } }; // 파일 하나를 못 읽어도 그 폴더의 나머지는 읽는다
  for (const e of entries) { try { await walk(e); } catch (er) { console.warn(er); } }
  return out;
}
