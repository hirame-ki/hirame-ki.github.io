/* 쉿! 친구들이 와요 — ambient.js
   백색소음 14종 합성 + 믹서 (PRD 4-4, 8-5 11종 + 새 테마 3종: 사바나 초원·썰매 방울·우주 울림). 음원 파일 없이 전부 코드로 만든다.
   - 구조: 소리별 Gain → 전체 Gain → 부드러운 DynamicsCompressor → 스피커. 효과음은 따로 Gain(sfx.js).
   - 이어지는 소리(베드)는 OfflineAudioContext로 24초를 미리 만들어 반복하고, 이음새는 50ms 크로스페이드.
   - 띄엄띄엄 나는 소리(새·풍경·빗방울·장작 튐·보글)는 실시간으로 무작위 예약해 반복이 티 나지 않게 한다.
   - 이 파일은 소리를 '내기만' 한다. 마이크 소리는 여기로 오지 않는다. */
(function () {
  'use strict';

  const S = Shh.store;
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const BED_SEC = 24, XFADE = 0.05;      // 8-5
  const FADE_ONOFF = 2, FADE_VOL = 0.2;  // W4, W2
  const TARGET_RMS = 0.16;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const vol = (v) => Math.pow(clamp(Number(v) || 0, 0, 100) / 100, 1.3);   // 슬라이더 → 귀에 고르게 들리는 크기

  let ctx = null, master = null, comp = null, sfxOut = null;
  let unlocked = false, wasOn = false, offTimer = 0, slowUntil = 0;
  const voices = {};   // 소리 id → { gain, src, next }
  const beds = {};     // 소리 id → Promise<AudioBuffer>
  let crackBuf = null;

  /* ───────── 잡음 만들기 ───────── */
  function white(n) { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return d; }
  /* 핑크: 화이트에 Paul Kellet 필터 (옥타브당 −3dB) */
  function pink(n) {
    const d = new Float32Array(n);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return d;
  }
  /* 브라운: 화이트를 누적(leaky integrator) */
  function brown(n) {
    const d = new Float32Array(n);
    let last = 0;
    for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    return d;
  }
  const mix = (a, b, ka, kb) => { const d = new Float32Array(a.length); for (let i = 0; i < d.length; i++) d[i] = a[i] * ka + b[i] * kb; return d; };

  /* 풀벌레: 약 4.5kHz 짧은 펄스 묶음을 세 마리가 엇갈려 운다 (베드 길이에 딱 맞는 주기) */
  function crickets(n, sr) {
    const d = new Float32Array(n);
    [{ f: 4350, chirps: 34, pulses: 4, amp: 0.30, off: 0.00 }, { f: 4620, chirps: 27, pulses: 3, amp: 0.22, off: 0.31 }, { f: 4880, chirps: 41, pulses: 3, amp: 0.16, off: 0.57 }].forEach((k) => {
      const period = BED_SEC / k.chirps, plen = 0.015, gap = 0.034;
      for (let i = 0; i < n; i++) {
        const t = ((i / sr + k.off) % BED_SEC) % period;
        const p = Math.floor(t / gap), u = t - p * gap;
        if (p < k.pulses && u < plen) d[i] += Math.sin(TAU * k.f * u) * Math.sin(Math.PI * u / plen) * k.amp;
      }
    });
    return d;
  }

  /* 베드 한 바퀴 동안 딱 k번 도는 사인 → 반복 이음새에서 출렁임이 이어진다 */
  const cyc = (t, k, ph) => Math.sin(TAU * (k * t / BED_SEC + (ph || 0)));
  function curve(param, fn, steps) {
    const n = steps || 480, T = BED_SEC + XFADE, c = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) c[i] = fn(i / n * T);
    param.setValueCurveAtTime(c, 0, T);
  }
  const filter = (off, type, freq, q) => { const f = off.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q !== undefined) f.Q.value = q; return f; };
  const chain = (src, nodes) => nodes.reduce((prev, node) => { prev.connect(node); return node; }, src);

  /* 8-5 표의 '만드는 법' */
  const BEDS = {
    white: { noise: white },
    pink: { noise: pink },
    brown: { noise: brown },
    /* 빗소리: 핑크 고역 통과 (+ 물방울은 실시간) */
    rain: {
      noise: pink,
      graph(off, src) {
        const g = off.createGain();
        curve(g.gain, (t) => 1 + 0.1 * cyc(t, 7, 0.2) + 0.07 * cyc(t, 17, 0.6));
        return chain(src, [filter(off, 'highpass', 900, 0.5), filter(off, 'lowpass', 8500, 0.5), g]);
      }
    },
    /* 파도: 브라운 저역 통과, 차단 주파수와 음량을 12초 주기로 천천히 출렁 */
    waves: {
      noise: (n) => mix(brown(n), pink(n), 1, 0.35),
      graph(off, src) {
        const swell = (t) => Math.pow(0.5 + 0.5 * cyc(t, 2, -0.25), 1.6) * (1 + 0.14 * cyc(t, 1, 0.1));
        const lp = filter(off, 'lowpass', 400, 0.6), g = off.createGain();
        curve(lp.frequency, (t) => 320 + 1500 * swell(t));
        curve(g.gain, (t) => 0.22 + 0.78 * swell(t));
        return chain(src, [lp, g]);
      }
    },
    /* 시냇물: 핑크 대역 통과를 빠르게 흔들기 (+ 보글 소리는 실시간) */
    stream: {
      noise: pink,
      graph(off, src) {
        const g = off.createGain();
        curve(g.gain, (t) => 0.72 + 0.18 * cyc(t, 151, 0.1) + 0.1 * cyc(t, 263, 0.4), 4800);
        return chain(src, [filter(off, 'highpass', 500, 0.5), filter(off, 'bandpass', 1700, 0.7), g]);
      }
    },
    /* 바람: 핑크·브라운 대역 통과, 중심 주파수를 천천히 이동 */
    wind: {
      noise: (n) => mix(pink(n), brown(n), 0.8, 0.6),
      graph(off, src) {
        const bp = filter(off, 'bandpass', 420, 0.9), g = off.createGain();
        curve(bp.frequency, (t) => 430 + 250 * cyc(t, 1, 0.1) + 130 * cyc(t, 3, 0.4) + 50 * cyc(t, 5, 0.7));
        curve(g.gain, (t) => 0.58 + 0.28 * cyc(t, 2, 0.3) + 0.14 * cyc(t, 5, 0.9));
        return chain(src, [bp, g]);
      }
    },
    /* 모닥불: 낮은 웅웅 소리 (+ 탁탁 소리는 실시간) */
    fire: {
      noise: brown,
      graph(off, src) {
        const g = off.createGain();
        curve(g.gain, (t) => 0.8 + 0.12 * cyc(t, 9, 0.2) + 0.08 * cyc(t, 23, 0.5));
        return chain(src, [filter(off, 'lowpass', 300, 0.7), g]);
      }
    },
    crickets: { noise: crickets, rms: 0.05 },
    /* 사바나 초원 (12-03): 마른 풀이 사각대는 소리 + 멀리서 부르르 우는 풀벌레. 바람은 따로 겹쳐 쓴다(테마 기본 조합) */
    savanna: {
      rms: 0.11,
      parts: [
        {
          noise: pink, level: 1,
          graph(off, src) {
            const g = off.createGain();
            curve(g.gain, (t) => 0.55 + 0.3 * cyc(t, 2, 0.1) + 0.15 * cyc(t, 5, 0.6));
            return chain(src, [filter(off, 'highpass', 1400, 0.5), filter(off, 'lowpass', 6500, 0.5), g]);
          }
        },
        /* 멀리서 부르르 우는 풀벌레 두 무리: 화이트 잡음을 1초에 46번·61번 떨게 하고(진동자로 진폭 변조), 커졌다 작아지는 주기를 엇갈린다.
           46·61은 24초에 딱 맞아떨어져 반복 이음새에서도 떨림이 이어진다 */
        {
          noise: white, level: 0.6,
          graph(off, src) {
            const out = off.createGain();
            [{ rate: 46, k: 3, ph: 0, amp: 1 }, { rate: 61, k: 4, ph: 0.45, amp: 0.7 }].forEach((b) => {
              const am = off.createGain(), lfo = off.createOscillator(), depth = off.createGain(), sw = off.createGain();
              am.gain.value = 0.5; depth.gain.value = 0.5; lfo.frequency.value = b.rate;
              lfo.connect(depth); depth.connect(am.gain); lfo.start();
              curve(sw.gain, (t) => b.amp * Math.pow(0.5 + 0.5 * cyc(t, b.k, b.ph), 1.5));
              src.connect(am); am.connect(sw); sw.connect(out);
            });
            return chain(out, [filter(off, 'bandpass', 3800, 3), filter(off, 'bandpass', 3800, 3)]);
          }
        }
      ]
    },
    /* 우주 울림 (12-03): 낮은 화음 울림 + 멀리서 부는 별바람(브라운·핑크 저역). 반짝 소리는 실시간 */
    hum: {
      rms: 0.12,
      parts: [
        /* 110Hz 바탕에 5도·옥타브를 얹은 낮은 화음. 가까운 두 음(110·110.5)이 2초마다 천천히 맥놀이하고, 배음마다 다른 빠르기로 숨 쉰다.
           주파수가 모두 1/24Hz의 배수라 24초 반복 이음새에서 위상이 이어진다 */
        {
          level: 1,
          graph(off) {
            const out = off.createGain(), g = off.createGain();
            [[110, 1, 1, 0], [110.5, 0.55, 2, 0.3], [165, 0.45, 3, 0.6], [220.25, 0.3, 2, 0.15], [330, 0.16, 5, 0.8], [440.5, 0.08, 3, 0.5]].forEach((p) => {
              const o = off.createOscillator(), pg = off.createGain();
              o.frequency.value = p[0];
              curve(pg.gain, (t) => p[1] * (0.7 + 0.3 * cyc(t, p[2], p[3])));
              o.connect(pg); pg.connect(out); o.start();
            });
            curve(g.gain, (t) => 0.85 + 0.15 * cyc(t, 1, 0.2));
            return chain(out, [filter(off, 'lowpass', 900, 0.5), g]);
          }
        },
        {
          noise: (n) => mix(brown(n), pink(n), 1, 0.5), level: 0.3,
          graph(off, src) {
            const g = off.createGain();
            curve(g.gain, (t) => 0.6 + 0.4 * cyc(t, 2, 0.7));
            return chain(src, [filter(off, 'lowpass', 700, 0.6), g]);
          }
        }
      ]
    }
  };

  /* 끝 50ms를 머리에 겹쳐 반복 이음새를 없애고, 크기를 맞춘다 */
  function seam(d, sr, target) {
    const L = Math.round(BED_SEC * sr), x = d.length - L;
    const out = ctx.createBuffer(1, L, sr), o = out.getChannelData(0);
    o.set(d.subarray(0, L));
    for (let i = 0; i < x; i++) { const t = i / x * Math.PI / 2; o[i] = d[i] * Math.sin(t) + d[L + i] * Math.cos(t); }
    let sum = 0, peak = 0;
    for (let i = 0; i < L; i++) { sum += o[i] * o[i]; const a = Math.abs(o[i]); if (a > peak) peak = a; }
    const rms = Math.sqrt(sum / L) || 1;
    const k = Math.min((target || TARGET_RMS) / rms, 0.95 / (peak || 1));
    for (let i = 0; i < L; i++) o[i] *= k;
    return out;
  }
  /* 겹 하나 만들기: 잡음 → (있으면) 필터 그래프를 미리 돌려 본 결과. 잡음이 없는 겹(진동자만)은 빈 소리에서 시작한다 */
  function render(part, n, sr) {
    const data = part.noise ? part.noise(n, sr) : new Float32Array(n);
    if (!part.graph || !OAC) return Promise.resolve(data);
    const off = new OAC(1, n, sr);
    const buf = off.createBuffer(1, n, sr);
    buf.getChannelData(0).set(data);
    const src = off.createBufferSource();
    src.buffer = buf;
    part.graph(off, src).connect(off.destination);
    src.start();
    return off.startRendering().then((res) => res.getChannelData(0));
  }
  const rmsOf = (d) => { let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i]; return Math.sqrt(sum / d.length) || 1; };
  function bed(id) {
    if (beds[id]) return beds[id];
    const r = BEDS[id];
    if (!r || !ctx) return Promise.resolve(null);
    const sr = ctx.sampleRate, n = Math.round((BED_SEC + XFADE) * sr);
    const parts = r.parts || [r];
    /* 여러 겹이면 겹마다 크기(level, rms 기준)를 맞춰 더한 뒤 전체 크기를 맞춘다 */
    beds[id] = Promise.all(parts.map((p) => render(p, n, sr))).then((list) => {
      if (list.length === 1) return seam(list[0], sr, r.rms);
      const sum = new Float32Array(n);
      list.forEach((d, j) => { const k = (parts[j].level || 1) / rmsOf(d); for (let i = 0; i < n; i++) sum[i] += d[i] * k; });
      return seam(sum, sr, r.rms);
    });
    return beds[id];
  }

  /* ───────── 띄엄띄엄 나는 소리 (실시간 예약) ───────── */
  function blip(t, out, o) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.sweep || o.dur));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.amp, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + o.dur + 0.05);
  }
  const noiseBuf = () => {
    if (!crackBuf) { crackBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.06), ctx.sampleRate); crackBuf.getChannelData(0).set(white(crackBuf.length)); }
    return crackBuf;
  };
  /* 방울끼리 부딪는 짧은 쇳소리 '착' */
  function rattle(t, out, amp) {
    const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain(), dur = rnd(0.03, 0.05);
    src.buffer = noiseBuf(); src.playbackRate.value = rnd(0.8, 1.2);
    hp.type = 'highpass'; hp.frequency.value = 6000;
    g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp); hp.connect(g); g.connect(out);
    src.start(t); src.stop(t + dur + 0.02);
  }
  const LIVE = {
    /* 굵은 빗방울 */
    rain: { every: [0.05, 0.24], make: (t, out) => { const f = rnd(1800, 4200); blip(t, out, { f0: f, f1: f * 0.75, dur: rnd(0.04, 0.07), amp: rnd(0.03, 0.09) }); } },
    /* 작은 보글 소리 */
    stream: { every: [0.12, 0.5], make: (t, out) => { const f = rnd(480, 900); blip(t, out, { f0: f, f1: f * rnd(1.4, 1.9), dur: rnd(0.07, 0.11), amp: rnd(0.04, 0.09), attack: 0.01 }); } },
    /* 장작이 탁탁 튀는 소리 */
    fire: {
      every: [0.08, 0.5],
      make(t, out) {
        const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain(), dur = rnd(0.012, 0.04);
        src.buffer = noiseBuf(); src.playbackRate.value = rnd(0.6, 1.4);
        hp.type = 'highpass'; hp.frequency.value = rnd(1400, 4000);
        g.gain.setValueAtTime(rnd(0.1, 0.4), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(hp); hp.connect(g); g.connect(out);
        src.start(t); src.stop(t + dur + 0.02);
      }
    },
    /* 새소리: 높은 음의 짧은 지저귐, 3~8초에 한 번, 아주 작게 */
    birds: {
      every: [3, 8], first: [0.6, 2.5],
      make(t, out) {
        const n = Math.round(rnd(2, 5)), base = rnd(2600, 4200), amp = rnd(0.04, 0.08);
        for (let i = 0; i < n; i++) { const f = base * rnd(0.9, 1.15); blip(t + i * rnd(0.09, 0.14), out, { f0: f, f1: f * pick([1.25, 0.8, 1.4]), dur: rnd(0.06, 0.1), amp, attack: 0.012 }); }
      }
    },
    /* 풍경 소리: 5음 음계의 맑은 종, 3~5초 여운, 4~12초에 한 번 */
    chime: {
      every: [4, 12], first: [0.4, 1.5],
      make(t, out) {
        const n = pick([1, 1, 2, 3]);
        for (let i = 0; i < n; i++) {
          const f = pick([523.25, 587.33, 659.25, 783.99, 880, 1046.5]), at = t + i * rnd(0.12, 0.5), dur = rnd(3, 5);
          blip(at, out, { f0: f, dur, amp: 0.1, attack: 0.006 });
          blip(at, out, { f0: f * 2.76, dur: dur * 0.5, amp: 0.035, attack: 0.004 });
          blip(at, out, { f0: f * 5.4, dur: dur * 0.2, amp: 0.012, attack: 0.003 });
        }
      }
    },
    /* 썰매 방울 (12-03): 말이 종종걸음으로 지나가듯 '찰랑' 묶음이 일정한 박자로 다가왔다 멀어진다. 9~18초에 한 번.
       방울 높이는 음계 없이 무작위라 가락(캐럴)이 생기지 않는다 */
    sleigh: {
      every: [9, 18], first: [1, 3],
      make(t, out) {
        const shakes = Math.round(rnd(6, 11)), beat = rnd(0.28, 0.36);
        for (let s = 0; s < shakes; s++) {
          const env = Math.sin(Math.PI * (s + 0.5) / shakes);       // 다가왔다 멀어짐
          const at = t + s * beat + (s % 2 ? beat * 0.08 : 0);        // 살짝 절뚝이는 걸음
          const hits = Math.round(rnd(4, 7));
          for (let h = 0; h < hits; h++) {
            const f = rnd(2300, 5200), a = 0.05 * env * rnd(0.6, 1), when = at + rnd(0, 0.05);
            blip(when, out, { f0: f, dur: rnd(0.12, 0.3), amp: a, attack: 0.002 });
            blip(when, out, { f0: f * 2.41, dur: rnd(0.06, 0.14), amp: a * 0.4, attack: 0.002 });
          }
          rattle(at, out, 0.08 * env);
        }
      }
    },
    /* 우주 울림의 별 반짝 (12-03): 바탕음(110Hz)의 높은 배음 하나가 '팅' 하고 길게 사라진다. 2.5~7초에 한 번, 가끔 둘 */
    hum: {
      every: [2.5, 7], first: [1, 3],
      make(t, out) {
        const n = pick([1, 1, 1, 2]);
        for (let i = 0; i < n; i++) {
          const f = 110 * pick([16, 18, 20, 24, 27, 30]), at = t + i * rnd(0.3, 0.8), dur = rnd(1.2, 2.4);
          blip(at, out, { f0: f, dur, amp: 0.03, attack: 0.02 });
          blip(at, out, { f0: f * 1.003, dur: dur * 0.8, amp: 0.015, attack: 0.03 });   // 살짝 어긋난 음이 반짝이듯 떤다
        }
      }
    }
  };
  /* 탭이 가려지면 타이머가 1초에 한 번만 돌므로 넉넉히 앞서 예약한다 */
  setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    Object.keys(voices).forEach((id) => {
      const v = voices[id], lv = LIVE[id];
      if (!lv || v.dying) return;
      let guard = 0;
      if (v.next < ctx.currentTime) v.next = ctx.currentTime + 0.05;
      while (v.next < ctx.currentTime + 1.6 && guard++ < 40) { lv.make(v.next, v.gain); v.next += rnd(lv.every[0], lv.every[1]); }
    });
  }, 300);

  /* ───────── 믹서 ───────── */
  function ensure() {
    if (ctx || !AC) return ctx;
    ctx = new AC({ latencyHint: 'playback' });
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(comp); comp.connect(ctx.destination);
    sfxOut = ctx.createGain();
    sfxOut.connect(ctx.destination);
    return ctx;
  }
  function ramp(param, to, sec) {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(to, t + sec);
  }
  function addVoice(layer) {
    const lv = LIVE[layer.id];
    const v = voices[layer.id] = { gain: ctx.createGain(), src: null, next: 0, dying: false };
    v.gain.gain.value = 0;
    v.gain.connect(master);
    v.next = ctx.currentTime + (lv && lv.first ? rnd(lv.first[0], lv.first[1]) : rnd(0.2, 0.8));
    ramp(v.gain.gain, vol(layer.vol), 1);
    if (!BEDS[layer.id]) return;
    bed(layer.id).then((buf) => {
      if (!buf || voices[layer.id] !== v || v.dying) return;
      v.src = ctx.createBufferSource();
      v.src.buffer = buf; v.src.loop = true;
      v.src.connect(v.gain);
      v.src.start(0, Math.random() * (BED_SEC - 1));   // 겹친 소리끼리 출렁임이 맞물리지 않게
    });
  }
  function dropVoice(id, sec) {
    const v = voices[id];
    if (!v) return;
    v.dying = true;
    delete voices[id];
    ramp(v.gain.gain, 0, sec);
    setTimeout(() => { try { if (v.src) v.src.stop(); } catch (e) { /* 이미 멈춤 */ } v.gain.disconnect(); }, sec * 1000 + 150);
  }

  /* 설정(ambient.on · master · layers)에 소리를 맞춘다 */
  function sync() {
    if (!ctx || !unlocked) return;
    const a = S.get('ambient');
    const on = !!a.on;
    clearTimeout(offTimer);
    if (ctx.currentTime >= slowUntil) ramp(master.gain, on ? vol(a.master) : 0, on !== wasOn ? FADE_ONOFF : FADE_VOL);
    wasOn = on;
    if (!on) {   // 다 줄어든 뒤 소리 만들기를 멈춘다
      offTimer = setTimeout(() => Object.keys(voices).forEach((id) => dropVoice(id, 0.05)), FADE_ONOFF * 1000 + 200);
      return;
    }
    const want = {};
    a.layers.slice(0, 3).forEach((l) => { want[l.id] = l; });   // W3: 최대 3개
    Object.keys(voices).forEach((id) => { if (!want[id]) dropVoice(id, 0.5); });
    Object.keys(want).forEach((id) => {
      if (voices[id]) ramp(voices[id].gain.gain, vol(want[id].vol), FADE_VOL);
      else addVoice(want[id]);
    });
  }

  /* 첫 재생은 교사의 클릭 뒤에 (W4, 자동재생 정책). 시작 버튼이 이 함수를 부른다 */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (unlocked) return;
    unlocked = true;
    wasOn = false;   // 처음 켤 때는 2초 페이드인 (11장)
    sync();
  }
  Shh.on('start', unlock);
  ['pointerdown', 'keydown'].forEach((name) => window.addEventListener(name, () => {
    if (ctx && unlocked && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }, { passive: true }));
  Shh.on('settings', (ev) => { if (!ev || ev.path === '*' || ev.path.indexOf('ambient') === 0) sync(); });

  /* 맵을 바꾸면 늘 그 맵 기본 소리로 (12-09 사용자 「맵을 바꿔도 처음 음악이 그대로」: 예전엔 소리를 따로 고른 적이 있으면 그대로 뒀다).
     같은 맵 안에서 고른 소리는 다시 열어도 그대로이고, 맵을 바꿀 때만 그 맵 기본으로 돌아간다 */
  let prevTheme = null;
  const sameMix = (a, b) => a.length === b.length && a.every((l, i) => l.id === b[i].id && l.vol === b[i].vol);
  const OLD_DEFAULT = [{ id: 'wind', vol: 60 }, { id: 'birds', vol: 25 }];   // 12-09 전 기본값(숲 소리) — 다른 맵에 남아 있으면 그 맵 소리로 바로잡는다
  const useThemeMix = (t) => S.set('ambient.layers', t.ambient.map((l) => ({ id: l.id, vol: l.vol })));
  Shh.on('theme', (t) => {
    if (t && t.ambient && t.ambient.length) {
      if (prevTheme ? prevTheme.id !== t.id : (t.id !== 'forest' && sameMix(S.get('ambient.layers'), OLD_DEFAULT))) {
        if (!sameMix(S.get('ambient.layers'), t.ambient)) useThemeMix(t);
      }
    }
    prevTheme = t;
  });

  Shh.ambient = {
    supported: !!AC,
    get context() { return ensure(); },
    get sfxOut() { ensure(); return sfxOut; },
    get unlocked() { return unlocked; },
    get playing() { return Object.keys(voices); },
    unlock, sync, vol,
    /* 타이머가 끝나면 서서히 끄기 (W5) */
    fadeOut(sec) {
      if (!ctx || !unlocked || !S.get('ambient.on')) return;
      slowUntil = ctx.currentTime + sec;
      ramp(master.gain, 0, sec);
      setTimeout(() => { slowUntil = 0; S.set('ambient.on', false); }, sec * 1000);
    },
    /* 개발·시험용: 베드 한 개를 만들어 돌려준다 */
    bed(id) { ensure(); return bed(id); },
    /* 개발·시험용: 소리 한 가지(베드 + 띄엄띄엄 나는 소리)를 sec초 미리 만들어 돌려준다. 귀로 듣기 전에 숫자로 살필 때 쓴다 */
    preview(id, sec) {
      if (!ensure() || !OAC) return Promise.resolve(null);
      const sr = ctx.sampleRate, off = new OAC(1, Math.round(sec * sr), sr), out = off.createGain();
      out.connect(off.destination);
      return bed(id).then((buf) => {
        if (buf) { const src = off.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(out); src.start(0); }
        const lv = LIVE[id];
        if (lv) {   // 예약 함수들이 쓰는 ctx를 잠깐 미리 만들기용으로 바꾼다(한 번에 끝나는 동기 코드라 실제 재생과 섞이지 않는다)
          const real = ctx;
          ctx = off;
          try { for (let t = lv.first ? rnd(lv.first[0], lv.first[1]) : 0.3; t < sec; t += rnd(lv.every[0], lv.every[1])) lv.make(t, out); } finally { ctx = real; }
        }
        return off.startRendering();
      });
    },
    BED_SEC
  };
})();
