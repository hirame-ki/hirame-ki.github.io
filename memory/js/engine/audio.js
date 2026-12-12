// 박자 찾기와 소리 섞기 (PRD 7.5, 7.6). 시안의 detectBeat, clipAudio, mixAudio 를 이름과 동작 그대로 옮겼다.
// 바꾼 곳: 음악을 줄일 구간 셈을 duckWins 로 빼냈다(셈은 같다). 배경음악을 언제 반복할지(시안은 영상이 음악의 1.25배를 넘을 때만)를 12-11 사용자 요청으로 musicSpan 으로 바꿨다.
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
export async function mixAudio(P) {
  const T = P.total, sr = 48000, oc = new OfflineAudioContext(2, Math.ceil(T * sr), sr); let any = false;
  // 영상 소리를 먼저 읽는다. 쓸 부분에 소리가 없거나 읽지 못한 영상 때문에 배경음악만 줄어들지 않게, 읽힌 것만 clips 에 남긴다(12-11 검토).
  const clips = [], abs = new Map();
  for (const s of S.opt.clipA ? P.segs.filter((x) => x.kind === 'video' && x.item.at) : []) {
    try { const ab = await clipAudio(s.item, s.clipStart, s.dur); if (ab) { clips.push(s); abs.set(s, ab); } } catch (e) { console.warn('영상 소리를 읽지 못했어요', e); }
  }
  if (S.music) {
    const src = oc.createBufferSource(), duck = oc.createGain(), fade = oc.createGain(), { loop, end } = musicSpan(T, S.music.dur - (P.musicOffset || 0)); src.buffer = S.music.buf; src.loop = loop;
    src.connect(duck); duck.connect(fade); fade.connect(oc.destination);
    fade.gain.setValueAtTime(0, 0); fade.gain.linearRampToValueAtTime(0.85, 0.8); fade.gain.setValueAtTime(0.85, Math.max(0.9, end - 3)); fade.gain.linearRampToValueAtTime(0, end);
    duck.gain.setValueAtTime(1, 0); const win = duckWins(clips);
    for (const [a, b] of win) { duck.gain.setValueAtTime(1, a); duck.gain.linearRampToValueAtTime(DUCK, a + 0.4); duck.gain.setValueAtTime(DUCK, Math.max(a + 0.41, b - 0.4)); duck.gain.linearRampToValueAtTime(1, Math.max(a + 0.42, b)); }
    src.start(0, P.musicOffset || 0); any = true;
  }
  for (const s of clips) {
    try { const ab = abs.get(s), src = oc.createBufferSource(), g = oc.createGain(); src.buffer = ab; src.connect(g); g.connect(oc.destination); g.gain.setValueAtTime(0, s.start); g.gain.linearRampToValueAtTime(1, s.start + 0.25); g.gain.setValueAtTime(1, Math.max(s.start + 0.26, s.start + s.dur - 0.3)); g.gain.linearRampToValueAtTime(0, s.start + s.dur); src.start(s.start); any = true; }
    catch (e) { console.warn('영상 소리를 읽지 못했어요', e); }
  }
  return any ? oc.startRendering() : null;
}
