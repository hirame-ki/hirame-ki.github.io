// 공용 도구. 시안(reference/prototype.html)의 같은 이름 함수를 그대로 옮겼다.
// 알림 시간만 PRD 2장 값(3.5초)을 따른다. 시안은 3.6초였다.

export const $ = (s) => document.querySelector(s);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const easeOut = (x) => { x = clamp(x, 0, 1); return 1 - (1 - x) ** 3; };
export const TAU = Math.PI * 2;
export function rng(seed) { let s = (seed >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function hash(str) { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const yieldUI = () => new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
export const fmt = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
let toastT = 0;
export function toast(msg, ms = 3500) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 화면 읽기 프로그램에만 읽어 주는 알림(진행률 등, PRD 8.7). 같은 말을 다시 해도 읽히도록 비웠다가 넣는다.
export function say(text) { const el = $('#srLive'); if (!el) return; el.textContent = ''; requestAnimationFrame(() => { el.textContent = text; }); }
// 진행률이 몇 번째 4분의 1에 있는지(0~4). 25%를 넘을 때마다 한 번씩 읽어 주는 데 쓴다.
export const quarter = (done, total) => (total ? Math.floor((done / total) * 4) : 0);
// Mediabunny(영상 읽기·만들기)는 필요할 때만 불러온다 (PRD 8.2). 시안의 mb() 그대로, 실패하면 다음에 다시 시도한다.
let MBp = null;
export const mb = () => MBp || (MBp = import('mediabunny').catch((e) => { MBp = null; throw e; }));
