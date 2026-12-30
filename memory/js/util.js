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
// 다 쓴 캔버스 비우기. 크기를 0으로 하면 그 자리에서 메모리를 돌려준다. 그냥 버리면 브라우저가 치울 때까지 남아 있어서(1080p 한 장에 8MB,
// 영상 클립 하나에 세 장) 만들기를 이어서 다시 할 때 모자랄 수 있다(12-27, PRD 8.5).
export const wipe = (c) => { if (c) c.width = c.height = 0; };
export const wipeIn = (el) => { for (const c of el.querySelectorAll('canvas')) wipe(c); };
// 한 번 그려 두고 계속 보여 주는 작은 그림(썸네일, 타일 보관본)의 getContext 옵션. 그림을 그래픽 메모리가 아니라 일반 메모리에 둔다.
// 그래픽 프로세스가 죽었다 살아나도(화면이 하얗게 번쩍임) 지워지지 않고, 사진이 많아도 그래픽 메모리를 쓰지 않는다(ui/recover.js, PRD 8.5).
// 캔버스에서 getContext 를 처음 부를 때 넘겨야 듣는다.
export const SOFT = { willReadFrequently: true };
let toastT = 0;
export function toast(msg, ms = 3500) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 기기와 브라우저 (12-11 휴대폰 시험에서 더함)
// isPC: 저장 창이 바탕화면에서 열리는 PC 인지. 휴대폰 크롬의 '데스크톱 사이트'는 자기를 리눅스 PC 라고 하므로 터치 여부도 본다.
export function isPC() {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints || 0;
  if (/Android|iPhone|iPad|iPod/.test(ua)) return false;
  if (/Windows|CrOS/.test(ua)) return true;
  if (/Macintosh/.test(ua)) return touch < 2; // 아이패드는 자기를 맥이라고 한다
  return touch === 0;
}
// isIOS: 아이폰·아이패드. 공유 창에 '비디오 저장'이 있어 저장을 공유 창으로 한다.
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && (navigator.maxTouchPoints || 0) > 1);
// isWebKit: 사파리의 엔진을 쓰는 브라우저. 아이폰·아이패드는 크롬도 이 엔진이다. 사진을 읽는 길이 다르다(media/light.js).
export const isWebKit = () => isIOS() || (/Macintosh.*AppleWebKit.*Safari\//.test(navigator.userAgent) && !/Chrom|Edg|OPR/.test(navigator.userAgent));
// inApp: 네이버·카카오톡 같은 앱 안의 브라우저면 그 앱 이름, 아니면 ''. 이런 브라우저는 영상 만들기가 안 될 수 있다.
export function inApp() {
  const ua = navigator.userAgent;
  if (/NAVER\(inapp/i.test(ua)) return '네이버 앱';
  if (/KAKAOTALK/i.test(ua)) return '카카오톡';
  if (/Instagram/i.test(ua)) return '인스타그램';
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return '페이스북';
  if (/\bLine\//.test(ua)) return '라인';
  if (/BAND\/|DaumApps|; wv\)/.test(ua)) return '앱';
  return '';
}
// 앱 안의 브라우저에서 지금 주소를 바깥 브라우저로 여는 주소. 안드로이드는 크롬(intent), 아이폰 카카오톡은 기본 브라우저. 그 밖에는 ''.
export function chromeLink() {
  const ua = navigator.userAgent;
  if (!/^https?:$/.test(location.protocol)) return '';
  if (/Android/.test(ua)) return `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;end`;
  if (/KAKAOTALK/i.test(ua)) return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
  return '';
}
// 화면 읽기 프로그램에만 읽어 주는 알림(진행률 등, PRD 8.7). 같은 말을 다시 해도 읽히도록 비웠다가 넣는다.
export function say(text) { const el = $('#srLive'); if (!el) return; el.textContent = ''; requestAnimationFrame(() => { el.textContent = text; }); }
// 진행률이 몇 번째 4분의 1에 있는지(0~4). 25%를 넘을 때마다 한 번씩 읽어 주는 데 쓴다.
export const quarter = (done, total) => (total ? Math.floor((done / total) * 4) : 0);
// Mediabunny(영상 읽기·만들기)는 필요할 때만 불러온다 (PRD 8.2). 시안의 mb() 그대로, 실패하면 다음에 다시 시도한다.
let MBp = null;
export const mb = () => MBp || (MBp = import('mediabunny').catch((e) => { MBp = null; throw e; }));
