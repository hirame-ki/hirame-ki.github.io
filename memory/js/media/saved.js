// 작업 이어하기의 바탕 (PRD FC-6, 12-11 사용자 요청). 화면은 ui/project.js 에 있다.
// - 작업 파일에는 사진 자체도, 파일 이름도 담지 않는다. 사진은 '이름의 해시 + 크기 + 고친 날짜'로만 알아본다(savedKey).
// - book: 작업 파일에서 읽은 사진별 배치(달, 순서, 쓸 부분, 문구, 중심, 따로 정한 시간과 모습). 사진을 불러올 때마다 applySaved 로 되살린다.
// - removed: 이번에 보드에서 뺀 사진과 작업 파일에 적혀 있던 뺀 사진. 작업을 불러온 뒤 같은 폴더를 다시 넣어도 다시 들어오지 않게 한다.
import { hash, clamp } from '../util.js';

export const savedKey = (f) => `${hash(f.name).toString(36)}.${f.size}.${f.lastModified}`;
export const removed = new Set();
let book = null;
export const setBook = (m) => { book = m; };
export const hasBook = () => !!book;
export const wasRemoved = (f) => !!book && removed.has(savedKey(f));

const num = (v) => typeof v === 'number' && Number.isFinite(v);
// 사진 하나를 작업 파일의 기록으로 되돌린다. 기록이 있으면 true.
export function applySaved(it) {
  if (!book || !it.file) return false;
  const r = book.get(savedKey(it.file));
  if (!r) return false;
  if (num(r.g)) it.gkey = r.g;
  if (num(r.s)) it.sk = r.s;
  if (r.p) it.placed = true;
  if (it.type === 'video' && Array.isArray(r.c) && num(r.c[0]) && num(r.c[1]) && r.c[1] > r.c[0]) it.clip = { start: r.c[0], end: r.c[1] };
  if (typeof r.h === 'string' && /^[a-z]{2,12}$/.test(r.h)) it.scene = r.h; // 모르는 이름이면 전체 설정을 따른다(state.js sceneOf)
  if (it.type === 'photo') {
    if (num(r.d) && r.d > 0) it.sec = r.d;
    if (typeof r.t === 'string') it.caption = r.t.slice(0, 24);
    if (Array.isArray(r.f) && num(r.f[0]) && num(r.f[1])) it.focus = { x: clamp(r.f[0], 0, 1), y: clamp(r.f[1], 0, 1) };
  }
  return true;
}
// 작업 파일에 적을 사진 기록
export function recordOf(it) {
  const r = { k: savedKey(it.file), g: it.gkey, s: it.sk };
  if (it.placed) r.p = 1;
  if (it.clip) r.c = [it.clip.start, it.clip.end];
  if (it.caption) r.t = it.caption;
  if (it.focus) r.f = [it.focus.x, it.focus.y];
  if (it.sec) r.d = it.sec;
  if (it.scene) r.h = it.scene;
  return r;
}
