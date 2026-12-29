// 박자 찾기와 소리 섞기 (PRD 7.5, 7.6). 시안의 detectBeat, clipAudio, mixAudio 를 이름과 동작 그대로 옮겼다.
// 바꾼 곳: 음악을 줄일 구간 셈을 duckWins 로 빼냈다(셈은 같다). 소리를 나눠 섞는다(mixParts, 12-27. 섞인 소리는 같다). 배경음악을 언제 반복할지(시안은 영상이 음악의 1.25배를 넘을 때만)를 12-11 사용자 요청으로 musicSpan 으로 바꿨다.
import { mb } from '../util.js';
import { S } from '../state.js';

// 배경음악 반복과 크기 (PRD 7.6). 영상이 곡보다 LOOP_MIN 초 넘게 길면 곡을 처음부터 이어 틀어 영상 끝까지 음악이 나오게 한다.
// 그보다 덜 넘치면 반복하지 않고 곡 끝에서 마친다(남는 몇 초만 조용하다). 시안은 1.25배를 넘을 때만 반복해서, 곡이 2분이면
// 영상 2분 30초까지 끝부분이 조용했다. 미리보기(js/ui/stage.js)도 같은 규칙과 같은 크기 변화를 쓴다.
export const LOOP_MIN = 4;
export function musicSpan(T, M) { const loop = T - M > LOOP_MIN; return { loop, end: loop ? T : Math.min(T, M) }; }
// 시각 t 의 배경음악 크기: 처음 0.8초 동안 0.85까지 커지고, 끝(end) 3초 동안 0으로 줄어든다(mixAudio 의 fade 와 같다).
export function musicGain(t, end) {
  const a = Math.max(0.9, end - 3);
  if (t <= 0 || t >= end) return 0;
  if (t < 0.8) return (0.85 * t) / 0.8;
  return t <= a ? 0.85 : (0.85 * (end - t)) / (end - a);
}

// 영상 소리와 그동안 배경음악 줄이기 (PRD 7.6). mixAudio 가 정하는 구간·크기와 같은 값을 시각으로 물어볼 수 있게 한 것이고,
// 미리보기(js/ui/stage.js)가 쓴다(12-12 사용자 요청 "미리보기에서도 똑같이 나오게").
export const DUCK = 0.22;
// 음악을 줄일 구간: 클립마다 [시작+0.1, 끝-0.2], 0.5초 안으로 붙은 구간은 하나로 묶는다.
export function duckWins(clips) { const win = []; for (const s of clips) { const a = s.start + 0.1, b = s.start + s.dur - 0.2; if (win.length && a <= win[win.length - 1][1] + 0.5) win[win.length - 1][1] = b; else win.push([a, b]); } return win; }
// 시각 t 에 배경음악에 곱할 크기: 구간에 들어서면 0.4초에 걸쳐 0.22로 줄고, 끝나기 0.4초 전부터 되돌아온다.
export function duckGain(t, win) {
  for (const [a, b] of win) {
    if (t < a) break;
    const u0 = Math.max(a + 0.41, b - 0.4), u1 = Math.max(a + 0.42, b);
    if (t < a + 0.4) return 1 - ((1 - DUCK) * (t - a)) / 0.4;
    if (t < u0) return DUCK;
    if (t < u1) return DUCK + ((1 - DUCK) * (t - u0)) / (u1 - u0);
  }
  return 1;
}
// 클립이 시작한 지 lt 초일 때 영상 소리 크기: 0.25초 동안 커지고 끝 0.3초 동안 줄어든다.
export function clipGain(lt, dur) {
  if (lt <= 0 || lt >= dur) return 0;
  if (lt < 0.25) return lt / 0.25;
  const o = Math.max(0.26, dur - 0.3);
  return lt <= o ? 1 : (dur - lt) / (dur - o);
}

export function detectBeat(buf) {
  try {
    const sr = buf.sampleRate, hop = Math.round(sr / 100), a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a;
    const n = Math.floor(Math.min(buf.duration, 120) * 100) - 1; if (n < 600) return { bpm: 0, phase: 0 };
    const env = new Float32Array(n); let prev = 0, mean = 0;
    for (let f = 0; f < n; f++) { let e = 0; const o = f * hop; for (let k = 0; k < hop; k++) { const v = a[o + k] + b[o + k]; e += v * v; } e = Math.log1p((e * 50) / hop); env[f] = Math.max(0, e - prev); prev = e; mean += env[f]; }
    mean /= n; for (let f = 0; f < n; f++) env[f] = Math.max(0, env[f] - mean);
    let best = 0, bpm = 0;
    for (let x = 70; x <= 180; x += 0.5) {
      const lag = 6000 / x, L = Math.floor(lag), fr = lag - L, L2 = Math.floor(2 * lag), fr2 = 2 * lag - L2; let sum = 0;
      for (let f = 0; f + L2 + 1 < n; f++) sum += env[f] * (env[f + L] * (1 - fr) + env[f + L + 1] * fr + 0.5 * (env[f + L2] * (1 - fr2) + env[f + L2 + 1] * fr2));
      sum *= Math.exp(-2 * Math.log2(x / 118) ** 2); if (sum > best) { best = sum; bpm = x; }
    }
    if (!bpm) return { bpm: 0, phase: 0 };
    const lag = 6000 / bpm; let bp = -1, off = 0;
    for (let o = 0; o < lag; o += 1) { let s2 = 0; for (let x = o; x < n; x += lag) s2 += env[Math.round(x)] || 0; if (s2 > bp) { bp = s2; off = o; } }
    return { bpm, phase: off / 100 };
  } catch (e) { return { bpm: 0, phase: 0 }; }
}
export async function clipAudio(it, start, dur) {
  if (!it.at) return null; const MB = await mb(), sink = new MB.AudioBufferSink(it.at), parts = []; let sr = 0, ch = 1;
  for await (const w of sink.buffers(start, start + dur)) { parts.push(w); sr = w.buffer.sampleRate; ch = Math.max(ch, w.buffer.numberOfChannels); }
  if (!parts.length) return null; const len = Math.max(1, Math.ceil(dur * sr)), out = new AudioBuffer({ length: len, numberOfChannels: Math.min(2, ch), sampleRate: sr });
  for (const w of parts) { const off = Math.round((w.timestamp - start) * sr); for (let c = 0; c < out.numberOfChannels; c++) { const src = w.buffer.getChannelData(Math.min(c, w.buffer.numberOfChannels - 1)), dst = out.getChannelData(c); for (let i = 0; i < src.length; i++) { const j = off + i; if (j >= 0 && j < len) dst[j] = src[i]; } } }
  return out;
}
/* ---------- 소리 섞기 (PRD 7.6) ---------- */
// 만들 때는 소리를 MIX_SPAN 초씩 나눠 섞어 차례로 넘긴다(12-27 사용자 보고 "영상 만들기를 누르면 팅긴다"). 시안처럼 한 번에 섞으면
// 6분 영상의 소리 약 140MB 를 [영상 만들기]를 누르자마자 통째로 들고 있어야 한다. 섞는 셈은 시안의 mixAudio 와 같고, 조각을 이으면
// 한 번에 섞은 소리와 같다(시험 T48).
const SR = 48000;
export const MIX_SPAN = 30;
// 크기 변화를 꺾은선 pts([영상의 시각, 크기] 차례)로 건다. 섞는 조각은 영상의 t0 초에서 시작하므로 그만큼 당기고, 조각 처음과 끝의 크기는 꺾은선에서 읽는다.
function curve(param, pts, t0, t1) {
  const at = (t) => { let [x, v] = pts[0]; for (const [x2, v2] of pts) { if (t < x2) return x2 > x ? v + ((v2 - v) * (t - x)) / (x2 - x) : v; x = x2; v = v2; } return v; };
  param.setValueAtTime(at(t0), 0);
  for (const [t, v] of pts) if (t > t0 && t < t1) param.linearRampToValueAtTime(v, t - t0);
  param.linearRampToValueAtTime(at(t1), t1 - t0);
}
// 영상 하나의 소리(커지고 줄어드는 크기까지 넣은 48kHz). from: 이 소리가 시작하는 자리(영상 처음부터 센 샘플 수). 쓸 부분에 소리가 없으면 null.
// 12-29 에 영상 길이 제한(12초)을 없애서 몇 분짜리 영상도 들어온다. CLIP_SPAN 초가 넘는 영상은 그만큼씩 나눠 읽는다(k 번째 조각, PRD 8.5).
// 조각은 앞뒤로 1초씩 넉넉히 읽어 이은 자리의 샘플이 통째로 읽은 것과 같게 한다.
export const CLIP_SPAN = 30;
const partsOf = (s) => Math.max(1, Math.ceil(s.dur / CLIP_SPAN - 1e-6));
async function clipPart(s, k = 0) {
  const n = partsOf(s), a = k * CLIP_SPAN, b = k === n - 1 ? s.dur : a + CLIP_SPAN, pre = k ? 1 : 0, post = k === n - 1 ? 0 : 1;
  const ab = await clipAudio(s.item, s.clipStart + a - pre, b - a + pre + post);
  if (!ab) return null;
  const from = Math.floor(s.start * SR) + a * SR, t0 = from / SR, len = k === n - 1 ? Math.ceil((b - a) * SR) + 2 : CLIP_SPAN * SR, oc = new OfflineAudioContext(2, len, SR), src = oc.createBufferSource(), g = oc.createGain(), end = s.start + s.dur;
  src.buffer = ab; src.connect(g); g.connect(oc.destination);
  curve(g.gain, [[s.start, 0], [s.start + 0.25, 1], [Math.max(s.start + 0.26, end - 0.3), 1], [end, 0]], t0, t0 + len / SR);
  if (k) src.start(0, Math.max(0, pre - (s.start + a - t0))); else src.start(Math.max(0, s.start - t0)); // 소수 끝자리 때문에 0보다 아주 조금 작아질 수 있다(예: 15.799999999999999). 0보다 작으면 오류가 나서 소리가 통째로 빠진다
  return { from, buf: await oc.startRendering() };
}
// 영상 전체의 소리를 span 초씩 차례로 돌려준다. 넣을 소리가 하나도 없으면 아무것도 돌려주지 않는다.
export async function* mixParts(P, span = MIX_SPAN) {
  const T = P.total, N = Math.ceil(T * SR), step = Math.min(N, Math.ceil(span * SR)), m = S.music, off = P.musicOffset || 0;
  const { loop, end } = m ? musicSpan(T, m.dur - off) : {}, fade = [[0, 0], [0.8, 0.85], [Math.max(0.9, end - 3), 0.85], [end, 0]];
  // 영상 소리는 그 자리에 다다를 때 읽는다. 쓸 부분에 소리가 없거나 읽지 못한 영상 때문에 배경음악만 줄어들지 않게, 읽힌 것만 clips 에 남긴다(12-11 검토).
  const left = S.opt.clipA ? P.segs.filter((x) => x.kind === 'video' && x.item.at).flatMap((s) => Array.from({ length: partsOf(s) }, (_, k) => ({ s, k, start: s.start + k * CLIP_SPAN }))).sort((a, b) => a.start - b.start) : [], clips = [];
  let live = [];
  const read = async () => { const { s, k } = left.shift(); try { const c = await clipPart(s, k); if (c) { if (!clips.includes(s)) { clips.push(s); clips.sort((a, b) => a.start - b.start); } live.push(c); } } catch (e) { console.warn('영상 소리를 읽지 못했어요', e); } };
  if (!m) { while (left.length && !clips.length) await read(); if (!clips.length) return; }
  for (let n0 = 0; n0 < N; n0 += step) {
    const n1 = Math.min(N, n0 + step), t0 = n0 / SR, t1 = n1 / SR, oc = new OfflineAudioContext(2, n1 - n0, SR);
    // 1초 뒤에 시작하는 영상까지 읽는다. 0.5초 안으로 붙은 구간은 하나로 묶이므로(duckWins) 다음 영상이 앞 구간의 끝을 바꿀 수 있다.
    while (left.length && left[0].start < t1 + 1) await read();
    let p = m ? Math.round(off * SR) + n0 : 0; // 이 조각이 시작하는 곡의 자리(샘플). 반복하면 곡 처음으로 돌아간다
    if (loop) p %= m.buf.length;
    if (m && p < m.buf.length) {
      const src = oc.createBufferSource(), duck = oc.createGain(), vol = oc.createGain(); src.buffer = m.buf; src.loop = loop;
      src.connect(duck); duck.connect(vol); vol.connect(oc.destination);
      curve(vol.gain, fade, t0, t1);
      curve(duck.gain, [[0, 1], ...duckWins(clips).flatMap(([a, b]) => [[a, 1], [a + 0.4, DUCK], [Math.max(a + 0.41, b - 0.4), DUCK], [Math.max(a + 0.42, b), 1]])], t0, t1);
      src.start(0, p / SR);
    }
    for (const c of live) {
      if (c.from >= n1) continue;
      const src = oc.createBufferSource(); src.buffer = c.buf; src.connect(oc.destination); src.start(Math.max(0, c.from - n0) / SR, Math.max(0, n0 - c.from) / SR);
    }
    live = live.filter((c) => c.from + c.buf.length > n1);
    yield await oc.startRendering();
  }
}
// 전체를 한 번에 섞은 소리. 소리가 없으면 null. 시험에서 나눠 섞은 소리와 견줄 때 쓴다.
export async function mixAudio(P) { return (await mixParts(P, Infinity).next()).value || null; }
