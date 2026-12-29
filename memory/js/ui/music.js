// 4단계 음악·시간 (PRD 4.4, 7.5). 음악 파일을 읽고 박자를 찾는 setMusic 은 시안 reference/prototype.html 의 것을 옮겼다.
// 음악은 브라우저 안에서만 읽고 저장하지 않는다.
// 패널: 넣은 음악(이름, 길이, BPM, 10초 미리 듣기, 빼기, 파형과 박자 점), 기본 음악 25곡(분위기별, 곡마다 미리 듣기),
// 맞추기 스위치 3개, 사진 시간·클립 길이 슬라이더, 전체 영상 길이(8분을 넘으면 줄이는 방법 안내), 저작권 안내 한 줄.
import { $, toast, fmt, clamp } from '../util.js';
import { S, emit, on, usable, CSEC_MAX, CSEC_ALL, csecText } from '../state.js';
import { detectBeat } from '../engine/audio.js';
import { changed, setPlaying } from './stage.js';
import { icon } from './icons.js';
import { TRACKS, TEMPOS, trackUrl, trackCredit } from './tracks.js';

// 여러 곡 잇기와 시작 위치 (PRD F4-10, 12-11 사용자 요청)
// - parts: 지금 넣은 곡들 [{ name, lib, file }](lib: 기본 음악의 id, 내 음악 파일이면 null). 4곡까지.
// - 두 곡 이상이면 디코드한 소리를 1.5초씩 겹쳐 한 줄로 잇고(joinBuffers), 미리보기용으로 WAV 를 만들어 Audio 에 물린다.
//   한 곡이면 예전과 같이 파일을 그대로 쓴다. 박자는 첫 곡에서 찾는다.
// - S.music.start: 영상에서 음악을 틀기 시작할 곡 위치(초). plan.js(musicOffset)·audio.js·stage.js 가 읽는다.
// - 시작 위치와 곡이 바뀌는 때는 영상 아래 음악 줄(ui/musicline.js)에서 끌어서 정한다. 여기서는 값을 바꾸는 setStart·setCut 만 내준다.
// - 곡이 바뀌는 때(12-11 사용자 요청): parts[k].cut 은 k번째 곡을 몇 초까지만 쓰고 다음 곡으로 넘길지다(없으면 끝까지).
//   S.music.marks[k] 는 이은 음악에서 k번째 곡이 나오기 시작하는 위치(초), S.music.lens[k] 는 그 곡의 원래 길이(초)다.
// - 내 음악 파일도 여러 개 넣는다(12-28 사용자 요청, PRD F4-12): 고르거나 놓은 차례대로 넣어 둔 곡 뒤에 잇고(addMusic),
//   두 곡 이상이면 음악 칸의 넣은 곡 목록에서 차례를 바꾸거나(movePart) 한 곡씩 뺀다(dropPart). 기본 음악과 섞어도 된다.
// - pending: 읽는 중인 곡들. 읽기가 끝나기 전에 또 넣거나 차례를 바꾸면 이것을 바탕으로 삼는다(base).
const MAX_PARTS = 4, XFADE = 1.5;
export const CUT_MIN = 10;
let parts = [], job = 0, pending = null;
const base = () => pending || parts;
// 곡마다 쓸 길이(표본 수)와 겹칠 길이, 곡이 나오기 시작하는 위치를 정한다. 마지막 곡은 늘 끝까지 쓴다.
function layout(bufs, cuts = []) {
  const sr = bufs[0].sampleRate, lens = bufs.map((b, k) => (k < bufs.length - 1 && cuts[k] > 0 ? Math.min(b.length, Math.round(cuts[k] * sr)) : b.length));
  const X = bufs.length > 1 ? Math.round(Math.min(XFADE, ...lens.map((n) => n / sr / 4)) * sr) : 0, marks = [];
  let at = 0;
  for (const n of lens) { marks.push(at / sr); at += n - X; }
  return { sr, lens, X, marks, total: at + X };
}
const decode = async (f) => new OfflineAudioContext(2, 48000, 48000).decodeAudioData(await f.arrayBuffer());
export function joinBuffers(bufs, cuts = []) {
  if (bufs.length === 1) return bufs[0];
  const { sr, lens, X, total } = layout(bufs, cuts);
  const out = new AudioBuffer({ length: total, numberOfChannels: 2, sampleRate: sr });
  let at = 0;
  bufs.forEach((b, k) => {
    const n = lens[k];
    for (let c = 0; c < 2; c++) {
      const src = b.getChannelData(Math.min(c, b.numberOfChannels - 1)), dst = out.getChannelData(c);
      for (let i = 0; i < n; i++) { let g = 1; if (k > 0 && i < X) g = i / X; if (k < bufs.length - 1 && i >= n - X) g *= (n - i) / X; dst[at + i] += src[i] * g; }
    }
    at += n - X;
  });
  return out;
}
function wavBlob(buf) {
  const n = buf.length, ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab), L = buf.getChannelData(0), R = buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0);
  const w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
  const pcm = new Int16Array(ab, 44);
  for (let i = 0; i < n; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
  return new Blob([ab], { type: 'audio/wav' });
}
// next 의 곡들로 배경음악을 새로 만든다. 읽는 동안 다른 곡을 누르면 앞의 것은 버린다.
// done: 다 넣고 알릴 글. 함수면 넣은 곡들을 받아 글을 만든다.
// 읽지 못한 파일은 빼고 나머지만 잇는다. 그래서 달라지는 것이 없으면 넣어 둔 음악을 그대로 둔다.
async function build(next, done, start = 0) {
  const mine = ++job;
  pending = next;
  try {
    toast('음악을 읽는 중이에요…');
    const bufs = [], ok = [], bad = [];
    for (const p of next) {
      try { bufs.push(await decode(p.file)); ok.push(p); } catch (e) { console.warn(e); bad.push(p.name); }
      if (mine !== job) return false;
    }
    if (bad.length) {
      const why = next.length === 1 ? '이 음악 파일은 읽을 수 없어요. MP3나 M4A로 바꿔 주세요.' : `「${bad.join('」, 「')}」은(는) 읽을 수 없어 넣지 못했어요. MP3나 M4A로 바꿔 주세요.`;
      if (!ok.length || (ok.length === parts.length && ok.every((p, k) => p === parts[k]))) { pending = null; toast(why, 5000); return false; }
      const say = done;
      done = (list) => `${typeof say === 'function' ? say(list) : say || '음악을 넣었어요'} ${why}`;
      next = ok;
    }
    // 마지막 곡은 끝까지 쓰고, 너무 짧게 자른 값은 CUT_MIN 초로 올린다.
    next = next.map((p, k) => ({ ...p, cut: k < next.length - 1 && p.cut > 0 && p.cut < bufs[k].duration - 0.5 ? Math.max(CUT_MIN, p.cut) : undefined }));
    const cuts = next.map((p) => p.cut || 0), lay = layout(bufs, cuts), first = lay.lens[0] / lay.sr;
    const buf = joinBuffers(bufs, cuts), bt = detectBeat(bufs[0]);
    if (S.music) { S.music.el.pause(); URL.revokeObjectURL(S.music.url); }
    const url = URL.createObjectURL(next.length > 1 ? wavBlob(buf) : next[0].file), el = new Audio(url); el.preload = 'auto'; el.loop = true;
    parts = next;
    pending = null;
    S.music = { name: next.map((p) => p.name).join(' + '), lib: next.length === 1 ? next[0].lib : null, parts: next, buf, dur: buf.duration, bpm: bt.bpm, phase: bt.phase, url, el,
      marks: lay.marks, lens: bufs.map((b) => b.duration), xf: lay.X / lay.sr, start: 0 };
    S.music.start = clamp(Math.round(start) || 0, 0, startMax());
    emit('music'); changed(); toast((typeof done === 'function' ? done(next) : done) || '음악을 넣었어요', bad.length ? 6000 : undefined);
    return true;
  } catch (e) { console.warn(e); if (mine === job) { pending = null; toast('이 음악 파일은 읽을 수 없어요. MP3나 M4A로 바꿔 주세요.'); } return false; }
}
// t: 기본 음악에서 고른 곡(tracks.js). 내 음악 파일이면 없다. 넣어 둔 곡은 모두 이 한 곡으로 바뀐다(화면에서는 쓰지 않고 시험에서 쓴다. 화면은 addMusic).
export const setMusic = (f, t = null) => build([{ name: t ? t.name : f.name, lib: t ? t.id : null, file: f }]);

// 첫 곡이 그대로면 시작 위치를 지키고, 첫 곡이 바뀌면 처음부터 튼다(시작 위치는 첫 곡 안의 자리다).
const startFor = (next) => (S.music && next[0] === parts[0] ? S.music.start : 0);
const sameFile = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
const full = () => { if (base().length < MAX_PARTS) return false; toast(`음악은 ${MAX_PARTS}곡까지 이을 수 있어요. 넣어 둔 곡을 하나 빼고 넣어 주세요.`); return true; };
// 내 음악 파일을 고르는 창을 연다. 이미 MAX_PARTS 곡이면 열지 않고 알린다.
const pickOwn = () => { if (!full()) $('#musicInput').click(); };
// 내 음악 파일을 넣어 둔 곡 뒤에 차례대로 잇는다(F4-12). 이미 넣은 파일은 다시 넣지 않고, 모두 MAX_PARTS 곡까지다.
export function addMusic(files) {
  const have = base(), fresh = [];
  files = [...files];
  for (const f of files) if (!have.some((p) => !p.lib && sameFile(p.file, f)) && !fresh.some((g) => sameFile(g, f))) fresh.push(f);
  if (!files.length) return false;
  if (!fresh.length) { toast('이미 넣은 곡이에요.'); return false; }
  const room = MAX_PARTS - have.length, over = fresh.length - room;
  if (full()) return false;
  const next = [...have, ...fresh.slice(0, room).map((f) => ({ name: f.name, lib: null, file: f }))], was = have.length;
  return build(next, (list) => {
    const n = list.length - was, cap = over > 0 ? ` ${MAX_PARTS}곡까지 이을 수 있어 ${over}곡은 넣지 않았어요.` : '';
    if (list.length === 1) return '음악을 넣었어요' + (cap && '.' + cap);
    return (n > 1 ? `${n}곡을 넣었어요. 모두 ${list.length}곡이 차례대로 이어져요.` : `${list.length}번째 곡으로 이었어요. 모두 ${list.length}곡이에요.`) + cap;
  }, startFor(next));
}
// 넣은 곡 목록(음악 칸)에서 k번째 곡을 뺀다. 마지막 한 곡이면 음악을 모두 뺀다.
function dropPart(k) {
  const have = base(), p = have[k];
  if (!p) return;
  const next = have.filter((_, i) => i !== k);
  stopPreview();
  if (!next.length) { removeMusic(); toast('음악을 뺐어요'); return; }
  build(next, `「${p.name}」을(를) 뺐어요`, startFor(next));
}
// k번째 곡을 한 칸 앞(d = -1)이나 뒤(d = 1)로 옮긴다. 곡마다 정해 둔 '바뀌는 때'는 곡을 따라간다(맨 뒤로 간 곡은 끝까지 쓴다).
function movePart(k, d) {
  const have = base(), to = k + d;
  if (!have[k] || !have[to]) return;
  const next = have.slice();
  [next[k], next[to]] = [next[to], next[k]];
  stopPreview();
  build(next, `「${have[k].name}」을(를) ${to + 1}번째로 옮겼어요`, startFor(next));
}

export function removeMusic() {
  stopPreview();
  job++;
  pending = null;
  if (S.music) { S.music.el.pause(); URL.revokeObjectURL(S.music.url); }
  S.music = null;
  parts = [];
  emit('music'); changed();
}
// 불러온 작업의 기본 음악을 되살린다(ui/project.js).
export async function restoreMusic(ids, start = 0, cuts = []) {
  try {
    const next = [];
    for (const id of ids.slice(0, MAX_PARTS)) { const t = TRACKS.find((x) => x.id === id); if (!t) continue; const r = await fetch(trackUrl(t)); if (!r.ok) throw new Error('HTTP ' + r.status); next.push({ name: t.name, lib: t.id, cut: +cuts[ids.indexOf(id)] || 0, file: new File([await r.blob()], t.id + '.mp3', { type: 'audio/mpeg' }) }); }
    if (next.length) await build(next, '작업에 있던 음악을 넣었어요', start);
  } catch (e) { console.warn(e); toast('작업에 있던 기본 음악을 불러오지 못했어요. 4단계에서 다시 골라 주세요.'); }
}
export const isAudio = (f) => /^audio\//.test(f.type) || /\.(mp3|m4a|wav|aac)$/i.test(f.name);

/* ---------- 10초 미리 듣기 (F4-1) ---------- */
let preT = 0, preRaf = 0;
function startPreview() {
  const m = S.music;
  if (!m) return;
  setPlaying(false);
  libStop();
  // 무대 재생은 곡의 크기·반복을 영상에 맞춰 바꿔 두므로(stage.js musicAt) 미리 듣기는 처음 값으로 되돌린다.
  m.el.loop = true;
  m.el.volume = 1;
  m.el.currentTime = m.start || 0;
  m.el.play().catch(() => toast('브라우저가 소리를 막았어요. 화면을 한 번 누른 뒤 다시 눌러 주세요.'));
  clearTimeout(preT);
  preT = setTimeout(stopPreview, 10000);
  setPreviewUI(true);
  const tick = () => { drawWave(); if (preT) preRaf = requestAnimationFrame(tick); };
  preRaf = requestAnimationFrame(tick);
}
// 무대 재생이 음악을 쓰기 시작하면(pause = false) 음악은 그대로 두고 미리 듣기만 끝낸다.
function stopPreview(pause = true) {
  if (!preT) return;
  clearTimeout(preT); preT = 0; cancelAnimationFrame(preRaf);
  if (pause && S.music) S.music.el.pause();
  setPreviewUI(false);
  drawWave();
}
function setPreviewUI(on) {
  const b = $('#mPreview');
  if (!b) return;
  b.innerHTML = `${icon(on ? 'pause' : 'play', { size: 20 })}${on ? '멈추기' : '10초 미리 듣기'}`;
  b.setAttribute('aria-pressed', String(on));
}

/* ---------- 파형과 박자 점 (F4-2) ---------- */
const PEAKS = 160;
function peaksOf(m) {
  if (m._peaks) return m._peaks;
  const d0 = m.buf.getChannelData(0), d1 = m.buf.numberOfChannels > 1 ? m.buf.getChannelData(1) : d0, step = Math.max(1, Math.floor(d0.length / PEAKS)), out = new Float32Array(PEAKS);
  let max = 0;
  for (let i = 0; i < PEAKS; i++) {
    let p = 0;
    for (let j = i * step, e = Math.min(d0.length, j + step); j < e; j += 8) { const v = Math.max(Math.abs(d0[j]), Math.abs(d1[j])); if (v > p) p = v; }
    out[i] = p;
    if (p > max) max = p;
  }
  for (let i = 0; i < PEAKS; i++) out[i] = max ? out[i] / max : 0;
  return (m._peaks = out);
}
function drawWave() {
  const cv = $('#mWave'), m = S.music;
  if (!cv || !m || !cv.clientWidth) return;
  const dpr = devicePixelRatio >= 1.5 ? 2 : 1, w = cv.clientWidth, h = 48;
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const x = cv.getContext('2d'), pk = peaksOf(m), bw = w / PEAKS, mid = h / 2 - 4, played = preT ? m.el.currentTime / m.dur : 0;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < PEAKS; i++) {
    const a = Math.max(1.5, pk[i] * (mid - 2));
    x.fillStyle = (i + 0.5) / PEAKS < played ? '#141414' : 'rgba(94,102,114,.42)';
    x.fillRect(i * bw + bw * 0.18, mid - a, Math.max(1, bw * 0.64), a * 2);
  }
  // 시작 위치 앞(영상에 쓰지 않는 부분)은 흐리게 덮고 초록 세로선을 긋는다.
  if (m.start) { const sx = (m.start / m.dur) * w; x.fillStyle = 'rgba(255,253,248,.74)'; x.fillRect(0, 0, sx, h - 8); x.fillStyle = '#141414'; x.fillRect(Math.max(0, sx - 1), 0, 2, h - 8); }
  // 곡이 바뀌는 곳: 세로 점선과 곡 순서
  if (m.marks && m.marks.length > 1) {
    x.font = '700 11px Pretendard, sans-serif'; x.textBaseline = 'top';
    m.marks.forEach((t, k) => {
      const mx = (t / m.dur) * w;
      x.fillStyle = '#1F2933';
      if (k) for (let y = 0; y < h - 8; y += 5) x.fillRect(mx - 0.5, y, 1, 3);
      x.fillText(String(k + 1), mx + (k ? 4 : 2), 0);
    });
  }
  // 박자 점: 점 사이가 4px보다 좁으면 2, 4, 8박마다 하나씩
  if (m.bpm) {
    const beat = 60 / m.bpm, px = (beat / m.dur) * w;
    let every = 1;
    while (px * every < 4) every *= 2;
    x.fillStyle = '#FF4B2B';
    for (let k = 0, t = m.phase % beat; t < m.dur; k++, t += beat) {
      if (k % every) continue;
      x.beginPath(); x.arc((t / m.dur) * w, h - 3, every > 1 ? 1.6 : 1.3, 0, Math.PI * 2); x.fill();
    }
  }
}

/* ---------- 패널 ---------- */
const SWITCHES = [
  ['fit', '음악 길이에 맞추기', '사진 한 장 시간을 음악 길이에 맞춰 자동으로 정해요(1.6~8초).'],
  ['beat', '박자에 맞춰 넘기기', '장면이 바뀌는 순간을 음악 박자에 맞춰요.'],
  ['clipA', '영상 클립 소리 넣기', '영상이 나오는 동안 배경음악이 저절로 작아지고(22%) 영상 소리가 나와요.'],
];
function switchRow([k, label, desc]) {
  const row = document.createElement('div'), sw = document.createElement('button'), t = document.createElement('div'), b = document.createElement('b'), d = document.createElement('span');
  row.className = 'sw-row';
  sw.type = 'button';
  sw.className = 'switch';
  sw.id = 'sw-' + k;
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-labelledby', 'swl-' + k);
  sw.setAttribute('aria-describedby', 'swd-' + k);
  sw.innerHTML = '<i></i>';
  sw.addEventListener('click', () => { S.opt[k] = !S.opt[k]; syncMusic(); changed(); });
  t.className = 'sw-text';
  b.id = 'swl-' + k;
  b.textContent = label;
  d.id = 'swd-' + k;
  d.className = 'hint small';
  d.textContent = desc;
  t.append(b, d);
  row.append(sw, t);
  return row;
}
// 영상 클립 최대 길이: 2~60초 슬라이더와 「끝까지」(영상마다 전체). 12-29 사용자 요청으로 12초 제한을 풀었다(F4-6).
let lastCsec = 5; // 「끝까지」를 끌 때 돌아갈 길이
function clipSlider() {
  const f = slider('csec', '영상 클립 최대 길이', 2, CSEC_MAX, 1), b = document.createElement('button');
  b.type = 'button'; b.className = 'fchip'; b.id = 'csecAll'; b.textContent = '영상 끝까지';
  b.addEventListener('click', () => { const all = S.opt.csec >= CSEC_ALL; if (!all) lastCsec = S.opt.csec; S.opt.csec = all ? lastCsec : CSEC_ALL; syncMusic(); changed(); });
  f.append(b);
  return f;
}
function slider(k, label, min, max, step) {
  const f = document.createElement('div'), top = document.createElement('div'), l = document.createElement('label'), out = document.createElement('output'), r = document.createElement('input');
  f.className = 'field slider';
  top.className = 'slider-top';
  l.className = 'field-label';
  l.htmlFor = 'o-' + k;
  l.textContent = label;
  out.id = 'o-' + k + '-v';
  out.htmlFor = 'o-' + k;
  r.type = 'range';
  r.id = 'o-' + k;
  Object.assign(r, { min, max, step });
  r.addEventListener('input', () => { S.opt[k] = +r.value; syncMusic(); changed(); });
  top.append(l, out);
  f.append(top, r);
  return f;
}

export function renderMusicPanel() {
  const host = $('#musicBox');
  host.innerHTML = `
    <div class="music-card" id="mCard"></div>
    <p class="hint small with-ico">${icon('info', { size: 16 })}<span>배경음악은 저작권 걱정 없는 곡을 쓰세요</span></p>
    <section class="lib" aria-labelledby="libH">
      <div class="lib-head"><h3 class="lib-title" id="libH">기본 음악</h3><span class="hint small">모두 저작권 걱정 없이 쓸 수 있어요</span></div>
      <p class="hint small">고른 순서대로 1, 2, 3… 번호가 붙고 그 순서로 이어서 나와요(4곡까지). 번호가 붙은 곡을 다시 누르면 빠져요.</p>
      <div id="mLib"></div>
    </section>
    <div class="sw-list" id="mSwitches"></div>
    <div class="sliders" id="mSliders"></div>
    <p class="hint small" id="mClipNote" hidden></p>
    <div class="own-note" data-own-note="sec" hidden></div>
    <div class="len-box" id="mLen" aria-live="polite"></div>`;
  $('#mSwitches').append(...SWITCHES.map(switchRow));
  $('#mSliders').append(slider('psec', '사진 한 장 시간', 1.5, 10, 0.5), clipSlider());
  renderCard();
  renderLib();
  syncMusic();
}

// 음악 칸: 없으면 넣기 안내, 있으면 이름·길이·BPM·파형·미리 듣기·빼기
function renderCard() {
  const card = $('#mCard'), m = S.music;
  card.classList.toggle('empty', !m);
  if (!m) {
    card.innerHTML = `<div class="mc-empty"><p class="mc-title">배경음악을 골라 주세요</p>
      <p class="hint small">아래 기본 음악을 누르거나 내 음악 파일(MP3·M4A·WAV)을 넣어요. 여러 곡을 넣으면 차례대로 이어져요. 이 칸에 끌어다 놓아도 돼요.</p></div>
      <button class="btn ghost" type="button" id="mPick">${icon('music', { size: 20 })}내 음악 파일</button>`;
    $('#mPick').addEventListener('click', pickOwn);
    return;
  }
  card.innerHTML = `<div class="mc-head"><span class="mc-ico">${icon('music', { size: 24 })}</span>
      <div class="mc-text"><b class="mc-name"></b><span class="mc-meta"></span><span class="mc-credit hint small" hidden></span></div></div>
    <canvas class="mc-wave" id="mWave" height="48" role="img" aria-label="음악 파형과 박자 위치"></canvas>
    <p class="hint small" id="mLineHint">영상 아래 음악 줄에서 음악을 좌우로 끌면 시작하는 곳이 바뀌어요.</p>
    <ol class="mc-parts" id="mParts" aria-label="넣은 곡" hidden></ol>
    <div class="row gap"><button class="btn ghost grow" type="button" id="mPreview" aria-pressed="false"></button>
      <button class="btn ghost" type="button" id="mDel">${icon('trash', { size: 20 })}${m.parts.length > 1 ? '모두 빼기' : '빼기'}</button></div>
    <button class="btn link" type="button" id="mSwap">내 음악 파일 더하기</button>`;
  card.querySelector('.mc-name').textContent = m.name;
  renderParts();
  const credits = m.parts.map((p) => p.lib && TRACKS.find((x) => x.id === p.lib)).filter(Boolean).map(trackCredit), cr = card.querySelector('.mc-credit');
  if (credits.length) { cr.hidden = false; cr.textContent = credits.join(' / '); }
  card.querySelector('.mc-meta').innerHTML = `${icon('clock', { size: 16 })}<span>${fmt(m.dur)}${m.parts.length > 1 ? ` · ${m.parts.length}곡 이음` : ''}</span>${icon('metronome', { size: 16 })}<span>${m.bpm ? m.bpm + ' BPM' + (m.parts.length > 1 ? '(첫 곡)' : '') : '박자를 찾지 못했어요'}</span>`;
  if (m.parts.length > 1) $('#mLineHint').textContent = '영상 아래 음악 줄에서 음악을 좌우로 끌면 시작하는 곳이, 숫자 손잡이를 끌면 곡이 바뀌는 때가 바뀌어요. 곡이 바뀔 때는 1.5초 동안 겹쳐서 넘어가요. 아래 목록에서 차례를 바꾸거나 한 곡씩 뺄 수 있어요.';
  setPreviewUI(false);
  $('#mPreview').addEventListener('click', () => (preT ? stopPreview() : startPreview()));
  $('#mDel').addEventListener('click', () => { removeMusic(); toast('음악을 뺐어요'); });
  $('#mSwap').addEventListener('click', pickOwn);
  requestAnimationFrame(drawWave);
}
// 넣은 곡 목록(F4-12): 두 곡 이상일 때만 보인다. 줄마다 순서 숫자, 이름(아래에 길이), [앞으로]·[뒤로]·[빼기].
// 휴대폰에서는 줄이 좁아 이름이 잘리므로 길이를 이름 아래에 두어 이름 자리를 넓힌다.
function renderParts() {
  const ol = $('#mParts'), m = S.music, n = m.parts.length;
  ol.hidden = n < 2;
  if (n < 2) return;
  m.parts.forEach((p, k) => {
    const li = document.createElement('li'), no = document.createElement('span'), text = document.createElement('div'), name = document.createElement('b'), len = document.createElement('span');
    li.className = 'mc-part';
    no.className = 'mc-no';
    no.textContent = String(k + 1);
    name.className = 'mc-pname';
    name.textContent = p.name;
    name.title = p.name;
    len.className = 'mc-plen';
    len.textContent = fmtLen(m.lens[k]);
    text.className = 'mc-ptext';
    text.append(name, len);
    const btn = (cls, ico, label, off, run) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mc-pbtn ' + cls;
      b.innerHTML = icon(ico, { size: 20 });
      b.setAttribute('aria-label', `${k + 1}번째 곡 ${p.name} ${label}`);
      b.title = label;
      b.disabled = off;
      b.addEventListener('click', run);
      return b;
    };
    li.append(no, text, btn('up', 'arrow-down', '앞으로', k === 0, () => movePart(k, -1)), btn('down', 'arrow-down', '뒤로', k === n - 1, () => movePart(k, 1)), btn('del', 'close', '빼기', false, () => dropPart(k)));
    ol.append(li);
  });
}
// 음악 시작 위치(초). 곡의 끝 10초 앞까지, 여러 곡이면 첫 곡이 끝나기 10초 앞까지다. 20초가 안 되는 곡은 늘 처음부터다.
export const startMax = () => { const m = S.music; if (!m) return 0; const mx = Math.floor((m.parts.length > 1 ? m.marks[1] + m.xf : m.dur) - 10); return mx < 10 ? 0 : mx; };
export function setStart(v) {
  const m = S.music;
  if (!m) return;
  v = clamp(Math.round(v), 0, startMax());
  if (v === (m.start || 0)) return;
  stopPreview();
  m.start = v;
  drawWave();
  changed();
}
// k번째 곡을 cut 초까지만 쓰고 다음 곡으로 넘긴다(0이면 끝까지). 손잡이를 놓고 0.35초 뒤에 음악을 다시 잇는다.
let cutT = 0;
export function setCut(k, cut) {
  clearTimeout(cutT);
  cutT = setTimeout(() => {
    if (!S.music || !parts[k] || (parts[k].cut || 0) === cut) return;
    stopPreview();
    const tgt = parts[k]; // 읽는 중인 곡들(pending)이 있으면 그 안에서 같은 곡을 찾아 바꾼다
    build(base().map((p) => (p === tgt ? { ...p, cut } : p)), cut ? `${k + 2}번째 곡이 나오는 때를 옮겼어요` : `${k + 1}번째 곡을 끝까지 듣고 넘어가요`, S.music.start);
  }, 350);
}

/* ---------- 기본 음악 25곡 (tracks.js) ---------- */
// 곡마다 [미리 듣기](처음부터 30초, 다른 곡을 누르면 바뀐다)와 고르기(오른쪽 끝 체크박스). 고르면 파일을 받아 setMusic 으로 넣는다.
const LIB_SEC = 30;
const lp = { el: null, id: null, t: 0 };
let libBusy = null;
const fmtLen = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function renderLib() {
  const host = $('#mLib');
  host.textContent = '';
  for (const [k, label] of TEMPOS) {
    const h = document.createElement('p'), ul = document.createElement('ul');
    h.className = 'lgroup';
    h.id = 'lg-' + k;
    h.textContent = label;
    ul.className = 'lgrid';
    ul.setAttribute('aria-labelledby', h.id);
    for (const t of TRACKS.filter((x) => x.tempo === k)) {
      const li = document.createElement('li'), play = document.createElement('button'), pick = document.createElement('button'), b = document.createElement('b'), tag = document.createElement('span'), len = document.createElement('span'), bar = document.createElement('i');
      li.className = 'trk';
      li.dataset.id = t.id;
      play.type = 'button';
      play.className = 'trk-play';
      play.setAttribute('aria-label', `${t.name} 미리 듣기`);
      play.addEventListener('click', () => (lp.id === t.id ? libStop() : libPlay(t)));
      pick.type = 'button';
      pick.className = 'trk-pick';
      b.textContent = t.name;
      tag.className = 'trk-tag';
      len.className = 'trk-len';
      len.textContent = fmtLen(t.dur);
      pick.append(b, tag, len);
      pick.insertAdjacentHTML('beforeend', '<span class="trk-check"><span class="trk-no"></span></span>');
      pick.addEventListener('click', () => pickTrack(t));
      bar.className = 'trk-bar';
      bar.setAttribute('aria-hidden', 'true');
      li.append(play, pick, bar);
      ul.append(li);
    }
    host.append(h, ul);
  }
  syncLib();
}

function syncLib() {
  for (const li of document.querySelectorAll('#mLib .trk')) {
    const t = TRACKS.find((x) => x.id === li.dataset.id), at = parts.findIndex((p) => p.lib === t.id), on = at >= 0, playing = lp.id === t.id, busy = libBusy === t.id;
    li.classList.toggle('on', on);
    li.querySelector('.trk-no').textContent = on ? String(at + 1) : ''; // 고른 순서(1, 2, 3…). 한 곡만 골라도 1 이 보인다(12-11 사용자 요청)
    li.classList.toggle('playing', playing);
    li.classList.toggle('busy', busy);
    const play = li.querySelector('.trk-play'), pick = li.querySelector('.trk-pick');
    play.setAttribute('aria-pressed', String(playing));
    play.innerHTML = icon(playing ? 'pause' : 'play', { size: 20 });
    pick.setAttribute('aria-pressed', String(on));
    pick.setAttribute('aria-busy', String(busy));
    li.querySelector('.trk-tag').textContent = busy ? '불러오는 중…' : t.tag;
    if (!playing) li.querySelector('.trk-bar').style.transform = 'scaleX(0)';
  }
}

function libPlay(t) {
  libStop();
  stopPreview();
  setPlaying(false);
  if (!lp.el) {
    lp.el = new Audio();
    lp.el.preload = 'none';
    lp.el.addEventListener('timeupdate', () => {
      const bar = lp.id && document.querySelector(`#mLib .trk[data-id="${lp.id}"] .trk-bar`);
      if (bar) bar.style.transform = `scaleX(${Math.min(1, lp.el.currentTime / LIB_SEC)})`;
    });
    lp.el.addEventListener('ended', () => libStop());
  }
  lp.id = t.id;
  lp.el.src = trackUrl(t);
  lp.el.play().catch((e) => {
    if (lp.id !== t.id) return;
    libStop();
    toast(e && e.name === 'NotAllowedError' ? '브라우저가 소리를 막았어요. 화면을 한 번 누른 뒤 다시 눌러 주세요.' : '음악을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
  });
  clearTimeout(lp.t);
  lp.t = setTimeout(libStop, LIB_SEC * 1000);
  syncLib();
}

function libStop() {
  if (!lp.id) return;
  clearTimeout(lp.t);
  lp.t = 0;
  lp.id = null;
  lp.el.pause();
  syncLib();
}

// 줄 오른쪽 네모 칸이 고른 곡과 순서를 알린다(처음 고른 곡 1, 그다음 2…). 고른 순서대로 이어지고(4곡까지), 다시 누르면 그 곡을 뺀다(12-11 사용자 요청).
// 두 번 누르기(더블클릭)로 넣자마자 빠지지 않게, 넣은 뒤 0.7초 동안은 풀지 않는다.
let pickedAt = 0;
async function pickTrack(t) {
  if (libBusy) return;
  const at = base().findIndex((p) => p.lib === t.id);
  if (at >= 0) {
    if (performance.now() - pickedAt < 700) return;
    const next = base().filter((_, k) => k !== at);
    if (!next.length) { removeMusic(); toast('음악을 뺐어요'); return; }
    libBusy = t.id;
    syncLib();
    try { await build(next, `「${t.name}」을(를) 뺐어요`, startFor(next)); } finally { libBusy = null; syncLib(); }
    return;
  }
  if (base().length >= MAX_PARTS) { toast(`음악은 ${MAX_PARTS}곡까지 이을 수 있어요. 넣어 둔 곡을 하나 빼고 골라 주세요.`); return; }
  libStop();
  libBusy = t.id;
  syncLib();
  try {
    const r = await fetch(trackUrl(t));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const next = [...base(), { name: t.name, lib: t.id, file: new File([await r.blob()], t.id + '.mp3', { type: 'audio/mpeg' }) }];
    await build(next, next.length > 1 ? `${next.length}번째 곡으로 이었어요. 모두 ${next.length}곡이에요.` : undefined, startFor(next));
  } catch (e) {
    console.warn(e);
    toast('기본 음악을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
  } finally {
    libBusy = null;
    pickedAt = performance.now();
    syncLib();
  }
}

let lastPlan = null;
export function syncMusic() {
  if (!$('#mSwitches')) return;
  for (const [k] of SWITCHES) $('#sw-' + k).setAttribute('aria-checked', String(!!S.opt[k]));
  // 음악 맞춤이 켜져 있으면 사진 시간 슬라이더를 잠그고 자동 값을 보여 준다(F4-6)
  // 박자에 맞추면 사진마다 한 박씩 다를 수 있어(plan.js fitBeats) 사진 한 장 시간은 평균으로 보여 준다.
  const auto = !!(S.music && S.opt.fit), ps = $('#o-psec'), cs = $('#o-csec'), phs = lastPlan ? lastPlan.segs.filter((s) => s.kind === 'photo' && !s.own) : [], // 따로 시간을 정한 사진(F1-23)은 빼고 센다
     pd = phs.length ? { dur: phs.reduce((a, s) => a + s.dur, 0) / phs.length } : null;
  ps.value = String(S.opt.psec);
  ps.disabled = auto;
  ps.closest('.slider').classList.toggle('locked', auto);
  $('#o-psec-v').textContent = auto ? `자동 ${pd ? pd.dur.toFixed(1) : '…'}초` : S.opt.psec + '초';
  ps.setAttribute('aria-valuetext', auto ? '음악 길이에 맞춰 자동' : S.opt.psec + '초');
  cs.value = String(S.opt.csec);
  $('#o-csec-v').textContent = csecText();
  cs.setAttribute('aria-valuetext', csecText());
  $('#csecAll').setAttribute('aria-pressed', String(S.opt.csec >= CSEC_ALL));
  // 쓸 부분을 고른 영상은 클립 최대 길이가 아니라 고른 길이를 따른다(F4-6)
  const vids = S.items.filter((i) => usable(i) && i.type === 'video'), chosen = vids.filter((i) => i.clip).length, note = $('#mClipNote');
  note.hidden = !vids.length;
  note.textContent = !vids.length ? ''
    : chosen ? `쓸 부분을 고른 영상 ${chosen}개는 고른 길이대로 나와요.${vids.length > chosen ? ` 나머지 ${vids.length - chosen}개는 ${S.opt.csec >= CSEC_ALL ? '처음부터 끝까지' : '처음부터 이 길이만큼'} 써요.` : ''}`
      : `영상 ${vids.length}개를 ${S.opt.csec >= CSEC_ALL ? '처음부터 끝까지' : '처음부터 이 길이만큼'} 써요. 2단계에서 영상을 두 번 누르면 쓸 부분을 고를 수 있어요.`;
  renderLen();
}

// 전체 영상 길이 (F4-7). 시안 replan 의 #len 글과 같은 내용이다.
function renderLen() {
  const box = $('#mLen'), P = lastPlan;
  if (!box || !P) return;
  const photos = P.segs.filter((s) => s.kind === 'photo').length, videos = P.segs.filter((s) => s.kind === 'video').length;
  const top = document.createElement('p'), b = document.createElement('b'), sub = document.createElement('p');
  top.className = 'len-main';
  b.textContent = fmt(P.total);
  top.append('영상 길이 ', b);
  sub.className = 'hint small';
  sub.textContent = [`사진 ${photos}장`, videos && `영상 ${videos}개`, S.music && `음악 ${fmt(S.music.dur)}`, S.music && P.beat && `${Math.round(60 / P.beat)} BPM에 맞춤`].filter(Boolean).join(' · ');
  box.textContent = '';
  box.append(top, sub);
  box.classList.toggle('long', P.total > 480);
  if (P.total > 480) {
    const w = document.createElement('p');
    w.className = 'notice';
    w.textContent = `영상이 8분을 넘어요(${fmt(P.total)}). 사진 한 장 시간을 줄이거나, 음악을 넣고 '음악 길이에 맞추기'를 켜 보세요.`;
    box.append(w);
  }
  const lg = longMusic(P);
  if (lg) {
    const w = document.createElement('p');
    w.className = 'notice info';
    w.id = 'mLong';
    w.textContent = lg;
    box.append(w);
  }
}
// 음악이 영상보다 길 때(12-11 사용자 요청): 영상이 끝나는 마지막 3초 동안 음악이 점점 작아지며 끝난다(audio.js musicGain)고 알린다.
// 길이 칸에 늘 적어 두고, 4단계에서 그렇게 된 순간 한 번 알림 창(toast)으로도 알린다. LONG_MIN 초 넘게 남을 때만이다.
const LONG_MIN = 3;
let longTold = false;
function longMusic(P) {
  const m = S.music;
  if (!m || !P) return '';
  const off = P.musicOffset || 0, left = m.dur - off;
  if (left - P.total <= LONG_MIN) return '';
  const lost = (m.marks || []).map((t, k) => (k && t - off >= P.total - 1 ? k + 1 : 0)).filter(Boolean);
  return `음악(${fmt(left)})이 영상(${fmt(P.total)})보다 길어요. 영상이 끝나는 마지막 3초 동안 음악이 점점 작아지면서 끝나요.`
    + (lost.length ? ` ${lost.join('·')}번째 곡은 영상이 끝난 뒤라 나오지 않아요. 영상 아래 음악 줄에서 숫자 손잡이를 왼쪽으로 끌어 보세요.` : '');
}
function tellLong() {
  const msg = longMusic(lastPlan);
  if (!msg) { longTold = false; return; }
  if (longTold || $('#app').dataset.step !== '4') return;
  longTold = true;
  toast(msg, 8000);
}

export function bindMusic() {
  renderMusicPanel();
  $('#musicInput').addEventListener('change', (e) => { const fs = [...e.target.files]; e.target.value = ''; addMusic(fs); });
  // 음악 칸에 파일을 끌어다 놓기. 창 전체 끌어 놓기(main.js)보다 먼저 받는다.
  const box = $('#musicBox'), hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  box.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; $('#mCard').classList.add('over'); });
  box.addEventListener('dragleave', (e) => { if (!box.contains(e.relatedTarget)) $('#mCard').classList.remove('over'); });
  box.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    $('#mCard').classList.remove('over');
    const fs = [...e.dataTransfer.files].filter(isAudio);
    if (fs.length) addMusic(fs); else toast('음악 파일이 아니에요. MP3·M4A·WAV 파일을 놓아 주세요.');
  });
  on('music', () => { stopPreview(); renderCard(); syncLib(); syncMusic(); });
  on('plan', (P) => { lastPlan = P; syncMusic(); tellLong(); });
  on('items', syncMusic);
  on('gfx', drawWave); // 그래픽이 돌아왔다(ui/recover.js)
  on('playing', (playing) => { if (playing) { stopPreview(false); libStop(); } });
  addEventListener('resize', () => requestAnimationFrame(drawWave));
}
// 4단계가 보이기 시작하면 파형 크기를 맞춘다(숨어 있을 때는 너비가 0이라 그리지 못한다).
// 다른 단계로 옮기면 미리 듣기를 멈춘다.
export function musicShown(on = true) {
  if (on) { requestAnimationFrame(drawWave); tellLong(); }
  else { stopPreview(); libStop(); }
}
