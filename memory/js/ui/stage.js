// 무대 (PRD 2장, 5장, 8.5): 월 타임라인, 2~6단계 미리보기와 재생 막대.
// 미리보기는 시안 reference/prototype.html 의 '미리보기'(videoEl, syncVideo, requestRedraw, sceneText, render, loop,
// setPlaying, replanSoon, replan, changed)를 옮겼다. 그리는 것은 영상을 만드는 렌더러와 같다(PRD 5장).
// 시안과 다른 점:
// - 재생 단추는 라인 아이콘(play, pause)이고, 지금 나오는 챕터를 월 타임라인에 표시한다.
// - 무대가 안 보이거나(1단계, 화면 밖) 탭이 숨으면 멈춘다(PRD 8.5).
// - 영상 길이 글과 테마 카드 다시 그리기는 단계 패널이 'plan' 알림을 받아 한다(M4, M5).
// - 월 타임라인을 누르면 그 달 챕터로 간다(seekChapter, PRD 2장).
// - 단계 패널에서 옵션을 고르면 그 효과가 잘 보이는 곳으로 가서 잠깐 재생한다(showChange, PRD F2-4, F3-10).
// - 입력칸을 누르면 그 글이 나오는 장면으로 간다(seekScene, PRD F5-4).
// - 전환 셰이더를 미리 컴파일하고(PV.warm), 곧 나올 영상을 미리 열어 둔다(render). 12-11 사용자 요청(전환 속도).
// - 배경음악은 만든 영상과 같게 들려준다(musicAt, musicTick, 12-11 사용자 요청). 시안은 곡이 끝나면 늘 반복하고 크기를 바꾸지 않아,
//   만든 영상에서는 조용한 끝부분이 미리보기에서는 들렸다.
import { $, mk, clamp, fmt, SOFT, wipeIn } from '../util.js';
import { S, seasonOf, yearMonths, yearName, yearKeys, usable, byOrder, chapSub, lookOf, saveOpt, emit, on, syOf, shownYears, isYearKey } from '../state.js';
import { cover, asSrc } from '../engine/draw.js';
import { fontsReady } from '../engine/themes.js';
import { Renderer } from '../engine/renderer.js';
import { buildPlan } from '../engine/plan.js';
import { musicSpan, musicGain, duckWins, duckGain, clipGain } from '../engine/audio.js';
import { icon } from './icons.js';
import { makeSamples, freeSamples } from '../media/samples.js';
import { importing } from '../media/import.js';

/* ---------- 월 타임라인 ---------- */
// 칸은 학년도 12개월이고, 칸마다 대표 썸네일과 장수를 보여 준다.
// 사진 넣기(2단계)에서는 누르면 보드의 그 달로 가고, 보드의 사진을 끌어다 놓으면 그 달로 옮긴다(board.js).
// 나머지 단계에서는 누르면 미리보기가 그 달 챕터로 간다.
// 연도별 정리(F1-21)를 켜면 칸이 달 대신 해(학년도)이고, 연도별·월별 정리를 모두 끄면 나눌 것이 없어 타임라인을 감춘다.
export function renderTimeline(onPick) {
  const host = $('#timeline'), byY = !!S.opt.byYear && S.items.length > 0, byM = S.opt.byMonth !== false; // 사진이 없으면 해도 없으므로 열두 달을 보인다
  const keys = byY ? shownYears() : S.year != null ? yearKeys(S.year) : yearMonths();
  host.hidden = !byY && !byM;
  const groups = new Map(), tk = (it) => (byY ? syOf(it.gkey) : it.gkey);
  for (const it of S.items.filter(usable).sort(byOrder)) { if (!groups.has(tk(it))) groups.set(tk(it), []); groups.get(tk(it)).push(it); }
  wipeIn(host);
  host.textContent = '';
  host.classList.toggle('years', byY);
  host.style.setProperty('--tl-n', String(Math.max(1, keys.length)));
  host.setAttribute('aria-label', byY ? '해 타임라인' : '월 타임라인');
  for (const key of keys) {
    const m = key % 100 || key, list = groups.get(key) || [];
    const li = document.createElement('li'), b = document.createElement('button'), thumb = document.createElement('span'), lab = document.createElement('span');
    const name = document.createElement('b'), cnt = document.createElement('span');
    li.className = 'tl-cell' + (list.length ? '' : ' empty');
    li.dataset.key = String(key);
    li.dataset.month = String(m);
    if (!byY) li.dataset.season = seasonOf(m);
    b.type = 'button';
    b.className = 'tl-btn';
    thumb.className = 'tl-thumb';
    lab.className = 'tl-label';
    const label = byY ? String(key) : m + '월';
    name.textContent = label;
    cnt.textContent = list.length + '장';
    lab.append(name, cnt);
    b.setAttribute('aria-label', `${byY ? yearName(key) : label}, ${list.length}장`);
    const first = list[0], src = first && asSrc(first.sample ? first.src : first.thumb);
    if (src) { const c = mk(128, 96); cover(c.getContext('2d', SOFT), src, 0, 0, 128, 96); thumb.append(c); }
    b.append(thumb, lab);
    b.addEventListener('click', () => onPick && onPick(key));
    li.append(b);
    host.append(li);
  }
  marked = undefined;
}

// 지금 보고 있는 달 표시 (1단계: 펼친 달, 2~6단계: 재생 중인 챕터)
let marked;
export function markTimeline(key) {
  if (S.opt.byYear && typeof key === 'number' && !isYearKey(key)) key = syOf(key); // 해 타임라인: 그 달이 든 해
  if (key === marked) return;
  marked = key;
  for (const li of document.querySelectorAll('#timeline .tl-cell')) {
    const now = +li.dataset.key === key;
    li.classList.toggle('now', now);
    if (now) li.firstElementChild.setAttribute('aria-current', 'true');
    else li.firstElementChild.removeAttribute('aria-current');
  }
}

/* ---------- 미리보기 (시안 '미리보기') ---------- */
const vidSet = new Set();
let plan = null, PV = null, playing = false, tCur = 2.4, tStart = 0, raf = 0, redrawQ = false, shown = false;
export function videoEl(it) { if (!it.vel) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(it.file); v.addEventListener('seeked', requestRedraw); v.addEventListener('loadeddata', requestRedraw); $('#vids').append(v); it.vel = v; vidSet.add(v); } return it.vel; }
// 숨은 video 요소를 치운다. 다시 쓸 때 videoEl 이 새로 만든다.
function dropVideo(it) { const v = it.vel; if (!v) return; const url = v.src; it.vel = null; vidSet.delete(v); v.removeAttribute('src'); v.load(); v.remove(); URL.revokeObjectURL(url); }
export function syncVideo(v, want) { v._used = performance.now(); if (playing) { if (v.paused) v.play().catch((e) => soundRefused(v, e)); if (Math.abs(v.currentTime - want) > 0.35) v.currentTime = want; } else { if (!v.paused) v.pause(); if (!v.seeking && Math.abs(v.currentTime - want) > 0.04) v.currentTime = want; } }
export function requestRedraw() { if (playing || redrawQ) return; redrawQ = true; requestAnimationFrame(() => { redrawQ = false; render(); }); }
function sceneText(s) {
  if (!s) return ''; if (s.kind === 'intro') return '오프닝'; if (s.kind === 'ending') return '엔딩'; if (s.kind === 'chapter') return `${s.year ? yearName(s.year) : s.month + '월'} 챕터 · ${chapSub(s.key)}`;
  // 칸(달, 월별 정리를 끄면 해) 안에서 몇 번째인지
  const g = plan.groups.find((x) => x.key === s.bin), i = g ? g.items.indexOf(s.item) + 1 : 0, where = isYearKey(s.bin) ? (S.opt.byYear ? yearName(s.bin) + ' · ' : '') : s.month + '월 · ';
  return `${where}${s.kind === 'video' ? '영상' : '사진'} ${i}/${g ? g.items.length : 0}${s.item.sample ? ' · 예시' : ''}`;
}
// 재생 막대의 「이 사진만 바꾸기」(PRD F1-23): 지금 나오는 것이 내가 넣은 사진이나 영상일 때만 누를 수 있다. 누르는 일은 main.js 가 받는다.
let editNow;
function editable(s) {
  const it = s && s.item && S.items.includes(s.item) ? s.item : null, key = it ? it.id : S.items.length ? 0 : -1;
  if (key === editNow) return;
  editNow = key;
  const b = $('#sceneEdit');
  b.hidden = key === -1; b.disabled = !it;
  if (it) { const t = it.type === 'video' ? '이 영상만 바꾸기' : '이 사진만 바꾸기'; b.querySelector('.se-text').textContent = t; b.setAttribute('aria-label', t); }
}
// 지금 나오는 사진이나 영상(전환 중이면 들어오는 쪽)
export function itemNow() { if (!plan) return null; let s = plan.segs[0]; for (const x of plan.segs) if (x.start <= tCur) s = x; return s.item && S.items.includes(s.item) ? s.item : null; }
// 그 사진이 또렷이 보이는 때로 간다
export function seekItem(it) { const s = plan && plan.segs.find((x) => x.item === it); if (s) seekTime(s.start + Math.min(s.dur * 0.6, plan.Tr + 0.5)); }
export function render() {
  if (!plan || !PV || !shown) return; PV.plan = plan; PV.lk = lookOf(); const r = PV.draw(tCur), cur = r.b || r.a;
  $('#scene').textContent = sceneText(cur);
  editable(cur);
  const seek = $('#seek');
  if (!seek.matches(':active')) seek.value = String(Math.round((tCur / Math.max(0.01, plan.total)) * 1000));
  $('#time').textContent = fmt(tCur) + ' / ' + fmt(plan.total);
  seek.setAttribute('aria-valuetext', `${fmt(tCur)} / ${fmt(plan.total)}`);
  markTimeline(!cur ? null : cur.kind === 'chapter' ? cur.key : cur.item ? cur.item.gkey : null);
  emit('time', tCur); // 영상 아래 음악 줄의 재생 위치 선(ui/musicline.js)
  for (let i = (r.a ? r.a.i : 0) + 1, n = 0; i < plan.segs.length && n < 3; i++) if (plan.segs[i].kind === 'photo') { PV.load(plan.segs[i].item); n++; }
  // 곧 나올 영상(두 장면 안)은 미리 열어 쓸 부분의 처음에 맞춰 둔다. 그러지 않으면 영상으로 넘어가는 전환이 멈춘 썸네일로 시작한다.
  for (let i = (r.b || r.a ? (r.b || r.a).i : 0) + 1, e = Math.min(plan.segs.length, i + 2); i < e; i++) { const s = plan.segs[i]; if (s.kind !== 'video') continue; const v = videoEl(s.item); if (v.paused && !v.seeking && Math.abs(v.currentTime - s.clipStart) > 0.04) v.currentTime = s.clipStart; }
  clipSound(r);
  const now = performance.now(); for (const v of vidSet) if (!v.paused && now - (v._used || 0) > 300) v.pause();
}
// 영상 소리(PRD F4-5, 7.6. 12-12 사용자 요청 "미리보기에서도 똑같이 나오게"): 재생 중에 지금 나오는 영상에 소리가 있으면 소리를 켜고,
// 만든 영상(audio.js mixAudio)과 같은 크기 변화(clipGain)로 들려준다. 그동안 배경음악은 musicVol 이 같은 구간·크기(duckWins·duckGain)로 줄인다.
// 브라우저가 소리 재생을 막으면(화면을 한 번도 누르지 않았거나, 소리 있는 영상을 스크립트로 틀지 못하게 하는 휴대폰 브라우저)
// 영상이 멈추므로, 그때는 소리 없이 틀고 음악도 줄이지 않는다(soundOff). 사용자가 재생을 누르면 다시 해 본다.
let soundOff = false, duckKey = null, duckWin = [];
const canSound = () => S.opt.clipA && !soundOff && (!navigator.userActivation || navigator.userActivation.hasBeenActive);
function soundRefused(v, e) { if (e && e.name === 'NotAllowedError' && !v.muted) { soundOff = true; v.muted = true; } }
function clipSound(r) {
  const on = new Map();
  if (playing && canSound()) for (const s of [r.a, r.b]) if (s && s.kind === 'video' && s.item.at && s.item.vel) on.set(s.item.vel, clamp(clipGain(tCur - s.start, s.dur), 0, 1));
  for (const v of vidSet) { const g = on.get(v); if (g == null) { if (!v.muted) v.muted = true; } else { v.volume = g; if (v.muted) v.muted = false; } }
}
function ducks() {
  if (!canSound()) return [];
  if (duckKey !== plan) { duckKey = plan; duckWin = duckWins(plan.segs.filter((s) => s.kind === 'video' && s.item.at)); }
  return duckWin;
}
const musicVol = (end) => musicGain(tCur, end) * duckGain(tCur, ducks());
// 시안과 같다. 다만 첫 화면의 시각(now)은 재생을 누른 때보다 조금 앞설 수 있어, 0초부터 재생하면 시각이 0보다 작아지고
// 필름·흑백 색감의 입자 그림(tiles[-1])이 없어 멈춘다. 그래서 0 아래로 내려가지 않게 한다.
// 테마를 골라 계속 재생하는 중(keep)에는 끝에서 멈추지 않고 처음으로 돌아간다.
function loop(now) { if (!playing) return; tCur = Math.max(0, (now - tStart) / 1000); if (tCur >= plan.total) { if (keep) seekTime(0); else { tCur = plan.total; render(); setPlaying(false); return; } } musicTick(); render(); raf = requestAnimationFrame(loop); }
// 배경음악 반복과 크기는 만든 영상(audio.js mixAudio)과 같은 musicSpan·musicGain 을 쓴다. 영상 소리가 나오는 동안에는 줄인다(musicVol).
// musicAt: 재생을 시작하거나 위치를 옮길 때 곡 위치를 맞춘다. 반복하지 않는 곡이 이미 끝난 시각이면 멈춰 두고 false.
function musicAt(m) {
  const off = plan.musicOffset || 0, sp = musicSpan(plan.total, S.music.dur - off); // off: 음악 시작 위치(plan.js)
  m.loop = sp.loop;
  m.volume = musicVol(sp.end);
  if (!sp.loop && tCur >= S.music.dur - off) { m.pause(); return false; }
  m.currentTime = sp.loop ? (off + tCur) % Math.max(1, S.music.dur) : off + tCur;
  return true;
}
function musicTick() {
  const m = S.music && S.music.el;
  if (!m) return;
  const sp = musicSpan(plan.total, S.music.dur - (plan.musicOffset || 0));
  if (m.loop !== sp.loop) m.loop = sp.loop;
  m.volume = musicVol(sp.end);
}
// auto: 옵션을 고를 때 잠깐 재생하는 것(playFor). 사용자가 직접 재생·멈춤을 누르면 자동 멈춤은 그만둔다.
// keep: 테마를 골라 처음부터 계속 재생하는 중(12-12 사용자 요청). 끝나면 처음으로 돌아간다. 사용자가 재생·멈춤을 누르거나 다른 옵션을 고르면 끝난다.
let autoT = 0, keep = false;
export function setPlaying(on, auto = false) {
  if (on && (!plan || !shown)) return;
  if (!auto) { clearTimeout(autoT); autoT = 0; keep = false; if (on) soundOff = false; }
  const was = playing;
  playing = on; const btn = $('#play'); btn.setAttribute('aria-label', on ? '일시정지' : '재생');
  btn.innerHTML = icon(on ? 'pause' : 'play', { size: 24 });
  const m = S.music && S.music.el;
  if (on) { if (tCur >= plan.total - 0.05) tCur = 0; tStart = performance.now() - tCur * 1000; if (m) { try { if (musicAt(m)) m.play().catch(() => {}); } catch (e) { /* 재생 불가 */ } } raf = requestAnimationFrame(loop); }
  else { cancelAnimationFrame(raf); for (const v of vidSet) v.pause(); if (m) m.pause(); requestRedraw(); }
  if (was !== on) emit('playing', on);
}
// 재생 위치 옮기기. 시안의 재생 막대 처리와 같다(재생 중이면 음악도 같은 곳으로).
function seekTime(t) {
  if (!plan) return;
  tCur = clamp(t, 0, plan.total);
  if (playing) { tStart = performance.now() - tCur * 1000; const m = S.music && S.music.el; if (m && musicAt(m) && m.paused) m.play().catch(() => {}); }
  else requestRedraw();
}
export const seekTo = (t) => seekTime(t); // 영상 아래 음악 줄을 눌렀을 때
// 그 달 챕터로 가기(월 타임라인). 시안 seekTo 와 같이 전환이 끝난 뒤로 간다. 그 달 챕터가 없으면 false.
export function seekChapter(key) {
  const s = plan && plan.segs.find((x) => x.kind === 'chapter' && x.key === key);
  if (!s) return false;
  seekTime(s.start + Math.min(plan.Tr + 0.15, s.dur / 2));
  return true;
}
// 정한 곳에서 sec 초 재생하고 멈춘다. sec 이 0 이면 멈추지 않고 계속 재생한다(끝나면 처음으로).
export function playFor(t, sec) {
  if (!plan || !shown) return;
  seekTime(t);
  if (!playing) setPlaying(true, true);
  clearTimeout(autoT);
  autoT = 0;
  keep = !sec;
  if (sec) autoT = setTimeout(() => { autoT = 0; if (playing) setPlaying(false, true); }, sec * 1000);
}
// 옵션을 바꾼 뒤 그 효과가 잘 보이는 곳으로 가서 재생한다 (PRD F2-4, F3-10).
// 'start' 처음부터 계속(테마), 'photo' 다음 사진(프레임, 색감, 날짜 도장), 'trans' 다음 전환 직전(name 이 있으면 그 전환), 'here' 지금 위치(특수효과).
export function showChange(where, name) {
  replan();
  if (!plan || !shown) return;
  const segs = plan.segs, Tr = plan.Tr, ahead = (s) => s.start > tCur + 0.05;
  let t = tCur, sec = 2;
  if (where === 'start') { t = 0; sec = 0; }
  else if (where === 'photo') { const ok = (s) => s.kind === 'photo', s = segs.find((x) => ok(x) && ahead(x)) || segs.find(ok); if (s) t = s.start + Tr + 0.1; }
  else if (where === 'trans') { const ok = (s) => s.i > 0 && (!name || s.tr === name), s = segs.find((x) => ok(x) && ahead(x)) || segs.find(ok) || segs.find((x) => x.i > 0 && ahead(x)); if (s) t = Math.max(0, s.start - 0.5); }
  playFor(t, sec);
}
// 입력칸이 보여 주는 장면으로 간다(재생하지 않음). 'intro' 제목·부제, 'names' 엔딩 크레딧, 'msg' 마무리 인사·보내는 사람.
export function seekScene(which) {
  if (!plan || !shown) return;
  if (playing) setPlaying(false);
  const end = plan.segs[plan.segs.length - 1], msgAt = plan.names.length ? end.dur - 3.6 : 0;
  seekTime(which === 'intro' ? 2.4 : which === 'names' && plan.names.length ? end.start + plan.Tr + 1.2 : end.start + Math.max(plan.Tr, msgAt) + 2);
}
let planT = 0;
export function replanSoon() { clearTimeout(planT); planT = setTimeout(replan, 120); }
// 사진을 아직 넣지 않았으면(테마를 먼저 고르는 1단계) 예시 사진 9장으로 계획을 짜 미리보기를 보여 준다.
// 사진 목록(S.items)과 학년도는 계획을 짜는 동안만 잠깐 바꿨다 되돌린다(tiles.js 의 withTilePlan 과 같은 방식).
let demo = null, gone = [];
// 새 계획에 예시 사진이 더는 없으면 비운다(12-30). 지금 계획이 쓰는 동안에는 지우지 않는다.
function dropDemo() { if (!S.items.length) return; if (demo) { freeSamples(demo); demo = null; } if (gone.length) { freeSamples(gone); gone = []; } }
function planNow() {
  if (S.items.length) return buildPlan();
  const keep = { items: S.items, year: S.year };
  if (!demo) { let k = 0; demo = makeSamples(() => 'demo' + ++k); }
  S.items = demo; S.year = syOf(demo[0].gkey);
  try { return buildPlan(); } finally { Object.assign(S, keep); }
}
// 이름을 아직 넣지 않았으면 영상에 이름 화면이 없다. 그래서 이름 칸(이름 위 제목, 함께한 사람들 이름)에 있는 동안에만
// 예시 이름을 넣은 이름 화면을 미리보기에 보여 준다(F5-4, 12-15 사용자 보고). 미리보기의 계획만 바꾸고, 만드는 영상(buildPlan)에는 들어가지 않는다.
const GUESTS = ['김하늘', '이도윤', '박서준', '최지우', '정민서', '강하린'];
let guests = false;
function withGuests(P) {
  const segs = [...P.segs], end = { ...segs.pop(), dur: 10.6 };
  return { ...P, segs: [...segs, end], total: end.start + end.dur, names: GUESTS, guests: true };
}
export function showGuests(on) {
  if (guests === on) return;
  guests = on;
  if (plan && (on ? !plan.names.length : plan.guests)) replan();
}
export function replan() {
  clearTimeout(planT);
  const real = planNow();
  plan = guests && !real.names.length ? withGuests(real) : real;
  dropDemo();
  $('#guestTag').hidden = !plan.guests; if (PV) { PV.hint = 0; PV.warm(plan); } tCur = clamp(tCur, 0, plan.total);
  emit('plan', real);
  render();
}
export function changed() { saveOpt(); replanSoon(); }

// 무대가 보이기 시작하면(2~6단계) 렌더러를 만들고 다시 그리고, 숨으면 멈춘다.
export function stageShown(on) {
  shown = on;
  if (!on) { if (playing) setPlaying(false); return; }
  if (!PV) PV = new Renderer(960, 540, 'preview', $('#pv'));
  replan();
}
// 영상을 만드는 동안(12-27)과 사진을 넣는 동안(2단계, 12-30)에는 미리보기가 들고 있던 사진과 숨은 영상을 비운다(PRD 8.5). 다시 보이면(stageShown) 새로 읽는다.
export function stageRest() { if (PV) PV.rest(); for (const it of S.items) dropVideo(it); }

export function bindStage() {
  $('#play').addEventListener('click', () => setPlaying(!playing));
  $('#seek').addEventListener('input', (e) => seekTime(plan ? (+e.target.value / 1000) * plan.total : 0));
  document.addEventListener('togglePlay', () => setPlaying(!playing));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });
  new IntersectionObserver((es) => { for (const e of es) if (!e.isIntersecting && playing) setPlaying(false); }).observe($('#screen'));
  // 불러오는 동안에는 계획을 다시 짜지 않는다. 다 불러오면 마지막 'items' 가 온다.
  on('items', () => { if (!importing) replanSoon(); });
  on('samples-cleared', (l) => { gone.push(...(l || [])); });
  on('gfx', () => { if (PV && plan) { PV.hint = 0; render(); } }); // 그래픽이 돌아왔다(ui/recover.js): 미리보기를 다시 그린다
  on('chapters', replanSoon);
  // 보드에서 뺀 영상의 숨은 video 요소를 치운다(시안 removeItem). 되돌리면 다시 만든다.
  on('item-removed', dropVideo);
  fontsReady.then(() => render());
  replan();
}

// 시험용
export const stageState = () => ({ plan, tCur, playing, shown, auto: !!autoT || keep, keep });
