/* 쉿! 친구들이 와요 — mic.js
   마이크 → 음량(0~100%) (PRD 4-2 N1·N2·N6·N8·N10, 8-4)
   소리는 음량 숫자 하나로만 계산한다. 녹음·저장·전송하지 않고, 스피커로도 내보내지 않는다. */
(function () {
  'use strict';

  const S = Shh.store;
  const TICK_MS = 50;        // 8-4: 50ms마다
  const HIGH_PASS = 300;     // 말소리 대역만 (N2)
  const LOW_PASS = 3400;
  const FLAT_Q_DB = 20 * Math.log10(Math.SQRT1_2);   // −3.01dB
  const FFT_SIZE = 2048;
  const MIN_DB = -100;
  const CALIB_SEC = 5;       // N6: 5초 정적 + 5초 평소 말소리
  const MIN_SPAN_DB = 6;     // 조용할 때와 말할 때 차이가 이보다 작으면 보정 실패로 본다

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const md = navigator.mediaDevices;
  const supported = !!(md && md.getUserMedia && (window.AudioContext || window.webkitAudioContext));

  let ctx = null, stream = null, source = null, analyser = null, chain = [], buf = null;
  let timer = 0, lastTick = 0, active = false;
  let collector = null;      // 보정 중일 때 dB 표본을 모으는 곳

  const level = { db: MIN_DB, pct: 0, shown: 0 };
  const applied = { label: '', deviceId: '', echo: null, noise: null, gain: null };

  /* 8-4: 음량% = 10 + (dB − 바닥값) × 50 ÷ (말소리값 − 바닥값). 바닥값은 10%, 평소 말소리는 60%. */
  function toPct(db) {
    const c = S.get('meter.calib');
    const span = Math.max(1, c.talkDb - c.floorDb);
    const sens = (Number(S.get('meter.sens')) || 0) * 1.5;   // 소리 민감도(12-09): 한 칸에 1.5dB씩 더 크게·작게 본다
    return clamp(10 + (db + sens - c.floorDb) * 50 / span, 0, 100);
  }

  function readDb() {
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    return rms > 0 ? Math.max(MIN_DB, 20 * Math.log10(rms)) : MIN_DB;
  }

  function tick() {
    const now = performance.now();
    const dt = clamp((now - lastTick) / 1000, 0, 0.1);
    lastTick = now;
    if (document.hidden || !analyser) return;   // N10: 탭이 숨겨지면 측정을 멈춘다

    level.db = readDb();
    level.pct = toPct(level.db);
    /* 화면 표시용 값만 부드럽게: 올라갈 땐 빠르게, 내려갈 땐 천천히. 판정은 pct(부드럽게 하기 전)로 한다. */
    level.shown += (level.pct - level.shown) * (level.pct > level.shown ? 0.6 : 0.12);

    if (collector) collector(level.db);
    Shh.emit('level', { db: level.db, pct: level.pct, shown: level.shown, dt });
  }

  function ensureContext() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function detach() {
    clearInterval(timer);
    timer = 0;
    chain.forEach((node) => { try { node.disconnect(); } catch (e) { /* 무시 */ } });
    chain = [];
    if (stream) stream.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    stream = source = analyser = null;
    active = false;
    level.db = MIN_DB; level.pct = 0; level.shown = 0;
  }

  /* 마이크 → 고역 통과 300Hz → 저역 통과 3,400Hz → AnalyserNode. 스피커로는 연결하지 않는다. */
  async function attach(mediaStream) {
    detach();
    ensureContext();
    if (ctx.state === 'suspended') await ctx.resume();
    stream = mediaStream;
    source = ctx.createMediaStreamSource(stream);
    /* 고역·저역 통과 필터의 Q는 dB 단위다. −3.01dB라야 끝이 솟지 않는 평평한(버터워스) 모양이 된다. */
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = HIGH_PASS; hp.Q.value = FLAT_Q_DB;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = LOW_PASS; lp.Q.value = FLAT_Q_DB;
    analyser = ctx.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    source.connect(hp); hp.connect(lp); lp.connect(analyser);
    chain = [source, hp, lp, analyser];
    buf = new Float32Array(analyser.fftSize);

    const track = stream.getAudioTracks()[0];
    const st = track && track.getSettings ? track.getSettings() : {};
    applied.label = (track && track.label) || '';
    applied.deviceId = st.deviceId || '';
    applied.echo = 'echoCancellation' in st ? st.echoCancellation : null;      // N8: 실제 적용값
    applied.noise = 'noiseSuppression' in st ? st.noiseSuppression : null;
    applied.gain = 'autoGainControl' in st ? st.autoGainControl : null;
    if (track) track.onended = () => { stop(); Shh.emit('mic', { type: 'lost' }); };

    active = true;
    lastTick = performance.now();
    timer = setInterval(tick, TICK_MS);
    Shh.emit('mic', { type: 'start' });
  }

  function constraints(echo, deviceId) {
    const audio = { echoCancellation: echo, noiseSuppression: false, autoGainControl: false };
    if (deviceId && deviceId !== 'default') audio.deviceId = { exact: deviceId };
    return { audio };
  }

  /* 클릭 안에서 불러야 한다(브라우저 자동재생 정책). 실패하면 오류를 그대로 던진다. */
  async function start(opts) {
    if (!supported) { const err = new Error('unsupported'); err.name = 'NotSupportedError'; throw err; }
    ensureContext();
    let deviceId = (opts && opts.deviceId) || S.get('mic.deviceId');
    let mediaStream;
    try {
      /* N8: 에코 제거 "all"(Chrome 141+). 받지 않는 브라우저면 true로 다시 요청 */
      mediaStream = await md.getUserMedia(constraints(S.get('mic.echo') === 'all' ? 'all' : true, deviceId));
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'SecurityError') throw err;
      try {
        mediaStream = await md.getUserMedia(constraints(true, deviceId));
      } catch (err2) {
        if (deviceId === 'default' || (err2.name !== 'OverconstrainedError' && err2.name !== 'NotFoundError')) throw err2;
        deviceId = 'default';   // 저장해 둔 마이크가 없어졌으면 기본 마이크로
        mediaStream = await md.getUserMedia(constraints(true, deviceId));
      }
    }
    if (deviceId !== S.get('mic.deviceId')) S.set('mic.deviceId', deviceId);
    await attach(mediaStream);
  }

  function stop() {
    if (!active && !stream) return;
    cancelCalibration();
    detach();
    Shh.emit('mic', { type: 'stop' });
  }

  async function devices() {
    if (!supported || !md.enumerateDevices) return [];
    const list = await md.enumerateDevices();
    return list.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'communications')
      .map((d, i) => ({ id: d.deviceId, label: d.label || '마이크 ' + (i + 1) }));
  }
  if (supported && md.addEventListener) md.addEventListener('devicechange', () => Shh.emit('mic', { type: 'devices' }));

  /* ───────── 보정 (N6): 5초 정적 → 5초 평소 말소리 ───────── */
  let abortCollect = null;
  function collect(seconds, onLeft) {
    const need = Math.round(seconds * 1000 / TICK_MS);
    const samples = [];
    return new Promise((resolve, reject) => {
      abortCollect = () => { collector = null; abortCollect = null; reject(new Error('cancelled')); };
      collector = (db) => {
        samples.push(db);
        onLeft(Math.max(0, Math.ceil((need - samples.length) * TICK_MS / 1000)), samples.length / need);
        if (samples.length >= need) { collector = null; abortCollect = null; resolve(samples); }
      };
    });
  }
  function percentile(list, p) {
    const sorted = list.slice().sort((a, b) => a - b);
    return sorted[clamp(Math.round((sorted.length - 1) * p), 0, sorted.length - 1)];
  }
  function cancelCalibration() {
    if (abortCollect) abortCollect();
  }

  /* onStep({ step: 1|2, left: 남은 초, progress: 전체 진행 0~1 }). 결과 { ok, floorDb, talkDb } 또는 { ok:false, reason } */
  async function calibrate(onStep) {
    if (!active) return { ok: false, reason: 'nomic' };
    if (Shh.state.calibrating) return { ok: false, reason: 'busy' };
    Shh.state.calibrating = true;
    Shh.emit('calibrating', true);
    try {
      onStep({ step: 1, left: CALIB_SEC, progress: 0 });
      const quiet = await collect(CALIB_SEC, (left, frac) => onStep({ step: 1, left, progress: frac / 2 }));
      onStep({ step: 2, left: CALIB_SEC, progress: 0.5 });
      const talk = await collect(CALIB_SEC, (left, frac) => onStep({ step: 2, left, progress: 0.5 + frac / 2 }));
      const floorDb = Math.max(-95, percentile(quiet, 0.5));   // 가운데 값: '딱' 소리 한 번에 흔들리지 않게
      const talkDb = percentile(talk, 0.7);                    // 말 사이사이 쉬는 틈을 빼고 본다
      if (talkDb - floorDb < MIN_SPAN_DB) return { ok: false, reason: 'flat' };
      const round = (v) => Math.round(v * 10) / 10;
      /* 백색소음이 실제로 나기 전(5단계 ambient.js 전)에는 '꺼짐'으로 적어 둔다 */
      /* 교실에 새로 맞췄으니 손으로 옮긴 민감도는 가운데로 돌린다 */
      S.patch({ 'meter.calib': { floorDb: round(floorDb), talkDb: round(talkDb), soundKey: Shh.ambient ? S.ambientKey() : 'off' }, 'meter.sens': 0 });
      return { ok: true, floorDb: round(floorDb), talkDb: round(talkDb) };
    } catch (err) {
      return { ok: false, reason: 'cancelled' };
    } finally {
      collector = null;
      Shh.state.calibrating = false;
      Shh.emit('calibrating', false);
    }
  }

  Shh.mic = {
    supported,
    get active() { return active; },
    get context() { return ctx; },
    level, applied,
    start, stop, attach, devices, calibrate, cancelCalibration, toPct
  };
})();
