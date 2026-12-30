// 미리보기 타일 (PRD 5장): 테마 카드와 옵션 타일의 정지 화면을 영상 렌더러로 그린다.
// - 공용 미니 렌더러 하나(320×180)를 돌려 쓴다. 가까이 갔을 때 움직이는 미리보기(preview.js)도 이 렌더러로 그린다.
// - 정지 화면은 화면에 들어올 때(IntersectionObserver) 한 번만 그리고 캐시한다. 캐시 키는 '옵션 id + 테마 + 대표 사진 id'다.
// - 그리는 일은 requestIdleCallback 으로 쉬는 틈에 하고, 한 번에 4개 이하만 그린다.
// - 대표 사진: 영상에 들어가는 사진 중 가로 사진 2장, 모자라면 아무 사진, 그래도 모자라면 예시 사진. 사진이 바뀌면 캐시를 비운다.
// - 타일 계획: 무대와 같은 buildPlan 에 대표 사진 2장만 넣어 만든다(PRD 5장 장면 묶음과 같은 방식).
//   음악과 이름은 빼고, 타일이 보여 주는 옵션 말고는 아래 BASE 값으로 둔다. 그래야 캐시 키에 없는 값이 그림을 바꾸지 않는다.
import { mk, clamp, SOFT } from '../util.js';
import { S, usable, byOrder, syOf, gkeyOf, lookOf, on, emit } from '../state.js';
import { Renderer } from '../engine/renderer.js';
import { buildPlan } from '../engine/plan.js';
import { fx } from '../engine/particles.js';
import { fontsReady, loadFont, fontIdOf } from '../engine/themes.js';
import { paintSample, asBitmap } from '../media/samples.js';

export const MW = 320, MH = 180;
let MINI = null;
export const mini = () => MINI || (MINI = new Renderer(MW, MH, 'mini'));
// 작은 타일에서 잘 안 보이는 것(특수효과 입자, 날짜 도장)은 두 배 크기로 그려 spec.crop 부분만 잘라 보여 준다.
let ZOOM = null;
const zoomR = () => ZOOM || (ZOOM = new Renderer(MW * 2, MH * 2, 'mini'));
// 잘라 쓰는 타일(crop)과 큰 타일(big: 테마 카드. 휴대폰에서는 화면 너비만큼 크게 보인다)은 두 배 크기 렌더러로 그린다.
const rendererOf = (spec) => (spec.crop || spec.big ? zoomR() : mini());

// byMonth·byYear: 타일은 늘 한 해의 달 챕터로 그린다(연도별·월별 정리와 상관없이 같은 그림).
const BASE = { trans: [], speed: 'mid', frame: 'theme', fx: 'none', look: 'theme', stamp: false, dates: true, byMonth: true, byYear: false, startM: 3, psec: 3, fit: false, beat: false };

/* ---------- 대표 사진 ---------- */
let fallback = null, repList = null, repSeen = '';
// 사용자 사진이 모자랄 때 쓰는 예시 사진 2장(작게 그린다)
function sampleReps() {
  return fallback || (fallback = [[3, 3, 'spring'], [4, 17, 'picnic']].map(([m, d, kind]) => {
    const c = mk(960, 720), date = new Date(2026, m - 1, d, 11);
    paintSample(c.getContext('2d'), 960, 720, kind);
    return asBitmap({ id: 'tile-' + kind, type: 'photo', sample: true, src: c, thumb: c, name: '예시', date, guessed: false, gkey: gkeyOf(date), sk: date.getTime(), aspect: 4 / 3 });
  }));
}
// 두 장은 같은 달로 묶은 복사본이다. 계획에서 바로 이웃하고, buildPlan 이 원래 사진의 값을 바꾸지 않는다.
export function reps() {
  if (repList) return repList;
  const ps = S.items.filter((i) => usable(i) && i.type === 'photo').sort(byOrder), pick = ps.filter((i) => i.aspect > 1.1).slice(0, 2);
  for (const i of ps) if (pick.length < 2 && !pick.includes(i)) pick.push(i);
  for (const i of sampleReps()) if (pick.length < 2) pick.push(i);
  const key = pick[0].gkey;
  // 복사본은 원래 사진을 이어받는다(Object.create). 예시 사진의 src 가 나중에 비트맵으로 바뀌어도(samples.js asBitmap) 따라간다.
  // scene·sec: 그 사진만 따로 정한 모습과 시간(F1-23)은 타일에 쓰지 않는다. 타일은 전체 설정을 보여 준다.
  // rep: 달을 옮긴 사진이 아니라는 표시(engine/draw.js 의 shotOf). 없으면 둘째 사진의 날짜 글이 빠진다.
  repList = pick.map((it, k) => Object.assign(Object.create(it), { gkey: key, sk: k, rep: true, scene: undefined, sec: undefined }));
  // 대표 사진이 바뀌면 캐시를 비운다(PRD 5장)
  const rk = repKey();
  if (rk !== repSeen) { repSeen = rk; cache.clear(); }
  return repList;
}
// 대표 사진이 같아도 달을 옮기면 '계절 따라' 효과가 바뀌므로 달도 키에 넣는다.
function repKey() { const r = reps(); return r.map((i) => i.id).join(',') + '@' + r[0].gkey; }

/* ---------- 타일 계획으로 그리기 ---------- */
// 대표 사진, 음악 없음, 이름 없음, 타일 옵션으로 잠깐 바꿔 그린 뒤 되돌린다. 그리는 동안은 기다리는 일이 없어 다른 코드와 섞이지 않는다.
export function withTilePlan(opt, fn, R = mini()) {
  const keep = { items: S.items, music: S.music, names: S.names, year: S.year, opt: S.opt }, rp = reps();
  S.items = rp; S.music = null; S.names = ''; S.opt = { ...keep.opt, ...BASE, ...opt }; S.year = syOf(rp[0].gkey);
  try { const P = buildPlan(); R.plan = P; R.hint = 0; R.lk = lookOf(); return fn(R, P); }
  finally { Object.assign(S, keep); }
}
export const photoSegs = (P) => P.segs.filter((s) => s.kind === 'photo');
// 사진 한 장 정지 화면(그 장면 안의 시각 lt)
export const stillPhoto = (lt = 1.2, k = 0) => (R, P) => R.still(photoSegs(P)[k], lt);
// 특수효과 타일: 입자는 화면 크기에 비례해 작은 타일에서는 점으로만 보이므로, 입자만 k배 크기로 그린다.
// 렌더러의 still 과 같은 순서(장면 → 입자 → 색감)이고, 입자 함수에 크기 배율(s)만 키워 넘긴다. type 을 주면 그 입자로 그린다.
export const stillFx = (lt = 2.5, k = 3, type) => (R, P) => {
  const seg = photoSegs(P)[0], C = R.C.getContext('2d');
  R.seg(C, seg, lt); fx({ W: R.W, H: R.H, s: R.s * k }, C, type === undefined ? seg.fx : type, lt, 1); R.look(lt);
};
// 테마 카드 장면 묶음(PRD 5장, F2-2): 오프닝 0.8초, 사진 1 0.9초, 테마 추천 전환 0.6초, 사진 2 0.9초를 3.2초마다 되풀이한다.
// 오프닝은 정지 썸네일(3.4초)에서 끝나도록 2.6~3.4초를 쓰고, 전환 0.6초에는 그 계획의 전환 하나를 처음부터 끝까지 넣는다.
export const BUNDLE = 3.2;
export function bundleAt(R, P, u) {
  const [a, b] = photoSegs(P), Tr = P.Tr;
  R.draw(u < 0.8 ? 2.6 + u : u < 1.7 ? a.start + Tr + (u - 0.8) : u < 2.3 ? b.start + Tr * clamp((u - 1.7) / 0.6, 0, 1) : b.start + Tr + (u - 2.3));
}
// 사진 A → B 전환. 두 장면만 이은 작은 계획을 렌더러의 draw 로 그린다. at 은 전환 진행(0~1).
export const transAt = (name, at) => (R, P) => {
  const [a, b] = photoSegs(P), Tr = P.Tr, A = { ...a, i: 0, start: 0 }, B = { ...b, i: 1, start: a.dur - Tr, tr: name };
  R.plan = { ...P, segs: [A, B], total: A.dur + B.dur - Tr }; R.hint = 0;
  R.draw(B.start + Tr * (typeof at === 'function' ? at(Tr) : at));
};

/* ---------- 캐시와 그리기 줄 ---------- */
// 보관본은 캔버스가 아니라 화소 데이터(ImageData)로 두고 CACHE_MAX 장까지만 둔다(12-13, PRD 8.5).
// - 캔버스로 두면 그래픽 메모리를 쓰고, 테마를 바꿀 때마다 쌓였다(사용자 보고 "화면이 하얗게 변하고 다시 켜진다"의 원인 후보).
// - 그래픽이 끊겼다 돌아오면 캔버스 보관본은 빈 그림이 된다. willReadFrequently 를 줘도, 렌더러 캔버스에서 옮겨 그린 것은 지워졌다(크롬에서 확인).
const cache = new Map(); // 캐시 키 → 320×180 ImageData(큰 타일은 640×360). 넣은 차례가 곧 쓴 차례다(쓰면 맨 뒤로 옮긴다)
const pads = {}; // 화소 데이터를 캔버스에 옮길 때 거치는 작은 캔버스(크기 배수마다 하나)
const pad = (k) => pads[k] || (pads[k] = mk(MW * k, MH * k));
export const CACHE_MAX = 160;
function keep(key, img) { cache.delete(key); cache.set(key, img); while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value); }
const watched = new Set(); // 맡은 타일 캔버스 모두(그래픽이 돌아오면 다시 그린다)
const vis = new Set(); // 화면에 보이는 타일 캔버스
const queue = [];
let busy = false;
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 30);
const io = new IntersectionObserver((es) => {
  for (const e of es) { if (e.isIntersecting) { vis.add(e.target); want(e.target); } else vis.delete(e.target); }
});
// spec = { id: '옵션 id', opt: {바꿀 옵션} 또는 () => {…}, draw(R, P), extra?: () => 키에 더할 값, crop?: [x, y, w, h](0~1, 두 배로 그린 장면에서 잘라 쓸 곳) }
const optOf = (spec) => (typeof spec.opt === 'function' ? spec.opt() : spec.opt) || {};
const keyOf = (spec) => `${spec.id}|${optOf(spec).theme || S.opt.theme}|${optOf(spec).font || S.opt.font}|${repKey()}${spec.extra ? '|' + spec.extra() : ''}`;

// 캔버스에 타일을 맡긴다. 화면에 보이면 그린다.
export function watchTile(cv, spec) {
  cv._tile = spec; cv._key = '';
  watched.add(cv);
  io.observe(cv);
  if (vis.has(cv)) want(cv);
}
export function unwatchTile(cv) { io.unobserve(cv); vis.delete(cv); watched.delete(cv); cv._tile = null; }
function blit(cv, img, key) {
  const x = cv.getContext('2d'), p = pad(img.width / MW);
  p.getContext('2d', SOFT).putImageData(img, 0, 0);
  x.clearRect(0, 0, cv.width, cv.height); x.drawImage(p, 0, 0, cv.width, cv.height);
  cv._key = key; cv.dataset.drawn = key;
}
function want(cv) {
  const spec = cv._tile;
  if (!spec || !cv.isConnected || cv._live) return;
  const key = keyOf(spec);
  if (cv._key === key) return;
  const hit = cache.get(key);
  if (hit) { keep(key, hit); blit(cv, hit, key); return; }
  if (!queue.includes(cv)) queue.push(cv);
  pump();
}
function pump() { if (busy || !queue.length) return; busy = true; idle(batch); }
async function batch() {
  try {
    await fontsReady;
    // 이번에 그릴 타일(4개까지)
    const todo = [], ok = (cv) => vis.has(cv) && cv._tile && cv.isConnected && cv._key !== keyOf(cv._tile);
    while (todo.length < 4 && queue.length) { const cv = queue.shift(); if (ok(cv)) todo.push(cv); }
    // 타일이 쓸 큰 글씨체를 먼저 받는다(받기 전에 그리면 다른 글꼴로 그려진다)
    await Promise.all(todo.map((cv) => { const o = optOf(cv._tile); return loadFont(fontIdOf(o.theme || S.opt.theme, o.font || S.opt.font), S.opt.title + S.opt.sub); }));
    // 대표 사진의 비트맵을 먼저 읽어 둔다. 읽는 동안 사진이 바뀌면 새 사진을 다시 읽는다.
    const rs = new Set(todo.map((cv) => rendererOf(cv._tile)));
    let k;
    do { k = repKey(); await Promise.all([...rs].flatMap((R) => reps().map((it) => R.load(it)))); } while (k !== repKey());
    for (const cv of todo) {
      if (!ok(cv)) continue;
      const spec = cv._tile, key = keyOf(spec);
      let img = cache.get(key);
      if (!img) {
        const R = rendererOf(spec), [x, y, w, h] = spec.crop || [0, 0, 1, 1];
        try { withTilePlan(optOf(spec), spec.draw, R); } catch (e) { console.warn('미리보기 타일을 그리지 못했어요', spec.id, e); continue; }
        const k = spec.big ? 2 : 1;
        const p = pad(k), px = p.getContext('2d', SOFT);
        px.clearRect(0, 0, p.width, p.height); px.drawImage(R.out, x * R.W, y * R.H, w * R.W, h * R.H, 0, 0, MW * k, MH * k);
        img = px.getImageData(0, 0, MW * k, MH * k);
        keep(key, img);
      }
      blit(cv, img, key);
    }
  } finally {
    busy = false;
    if (resting) restNow();
    if (queue.length) pump(); else emit('tiles-idle');
  }
}
/* ---------- 움직이는 미리보기 그리기 (preview.js 가 부른다) ---------- */
// 타일이 화면에 보이는가(옵션창이 닫혀 잘렸거나 단계가 숨으면 false)
export const tileShown = (cv) => vis.has(cv) && cv.isConnected;
// 그리기 전 준비: 글꼴과 대표 사진 비트맵
export async function liveReady() {
  await fontsReady;
  let k;
  do { k = repKey(); await Promise.all(reps().map((it) => mini().load(it))); } while (k !== repKey());
}
// 움직임의 u초 장면을 타일 캔버스에 그린다. spec.anim = { dur, loop?, at(R, P, u) }
export function drawLive(cv, spec, u) {
  const R = mini();
  cv._live = true;
  withTilePlan(optOf(spec), (R2, P) => spec.anim.at(R2, P, u), R);
  const x = cv.getContext('2d');
  x.clearRect(0, 0, cv.width, cv.height); x.drawImage(R.out, 0, 0, cv.width, cv.height);
}
// 움직임 줄이기: 움직임의 0%, 50%, 100% 장면 3장을 나란히 그린다(PRD 5장).
export function drawCuts(cv, spec) {
  const a = spec.anim, R = mini(), x = cv.getContext('2d'), W = cv.width, H = cv.height, g = Math.max(2, Math.round(W / 64)), cw = (W - g * 4) / 3, ch = (cw * 9) / 16, y = (H - ch) / 2;
  cv._live = true;
  x.fillStyle = '#ECE5D9'; x.fillRect(0, 0, W, H);
  [0, 0.5, 1].forEach((f, i) => {
    withTilePlan(optOf(spec), (R2, P) => a.at(R2, P, Math.min(a.dur * f, a.dur - 1e-3)), R);
    x.drawImage(R.out, g + i * (cw + g), y, cw, ch);
  });
}
// 미리보기를 멈추면 정지 화면으로 되돌린다.
export function endLive(cv) {
  cv._live = false; cv._key = '';
  want(cv);
}
// 보이는 타일을 지금 상태(테마, 사진, 옵션)에 맞게 다시 본다. 캐시에 있으면 바로, 없으면 줄에 넣는다.
export function refreshTiles() { for (const cv of vis) want(cv); }
// 타일을 모두 안 그린 것으로 치고, 보이는 것부터 다시 그린다.
function stale() { for (const cv of watched) { if (!cv.isConnected && !cv._tile) { watched.delete(cv); continue; } cv._key = ''; delete cv.dataset.drawn; } refreshTiles(); }
// 그래픽이 돌아왔다(ui/recover.js): 타일 캔버스는 지워졌지만 보관본(화소 데이터)은 남아 있다.
on('gfx', stale);
// 글꼴이 늦게 도착했다(main.js): 다른 글꼴로 그려 둔 보관본을 버리고 새로 그린다.
export function redrawTiles() { cache.clear(); stale(); }
// 사진을 넣는 동안(2단계)에는 타일을 그리지 않으므로, 타일 렌더러가 읽어 둔 사진을 비운다(12-30). 그리는 중이면 다 그린 뒤에 비운다.
let resting = false;
function restNow() { for (const R of [MINI, ZOOM]) if (R) R.rest(); }
export function tilesRest(on) { resting = on; if (on && !busy) restNow(); }
export const tileCacheSize = () => cache.size;
// 그리는 중이거나 기다리는 타일이 있는가(시험용)
export const tilesBusy = () => busy || queue.length > 0;

// 사진이 바뀌면 대표 사진을 다시 고른다. 학년도 같은 다른 알림 처리가 끝난 뒤에 고르도록 한 박자 늦춘다.
on('items', () => { repList = null; queueMicrotask(refreshTiles); });
