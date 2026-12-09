/* 쉿! 친구들이 와요 — sfx.js
   효과음 (PRD 4-4 W7): 새 친구 '띵', 희귀 친구 '반짝', 타이머 끝 '딩동'.
   별도 음량, 기본은 작게. 시끄러울 때 울리는 경고음은 만들지 않는다 (11장). */
(function () {
  'use strict';

  const S = Shh.store;

  function note(ctx, out, t, f, dur, amp) {
    [[1, 1], [2.01, 0.28], [3.02, 0.08]].forEach((p) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f * p[0];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp * p[1], t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / p[0]);
      osc.connect(g); g.connect(out);
      osc.start(t); osc.stop(t + dur / p[0] + 0.05);
    });
  }

  const SOUNDS = {
    ding: (ctx, out, t) => note(ctx, out, t, 987.77, 0.7, 0.22),                                                    // 띵
    sparkle: (ctx, out, t) => [1568, 2093, 2637, 3136].forEach((f, i) => note(ctx, out, t + i * 0.085, f, 0.45, 0.13)),   // 반짝
    dingdong: (ctx, out, t) => { note(ctx, out, t, 659.25, 1.5, 0.24); note(ctx, out, t + 0.55, 523.25, 1.9, 0.24); },    // 딩동
    /* 오늘의 목표 달성(12-09): 도·미·솔 올라가서 화음으로 */
    fanfare: (ctx, out, t) => {
      [523.25, 659.25, 783.99].forEach((f, i) => note(ctx, out, t + i * 0.13, f, 0.5, 0.18));
      [1046.5, 783.99, 659.25].forEach((f) => note(ctx, out, t + 0.42, f, 1.9, 0.13));
    }
  };

  function play(name) {
    const a = Shh.ambient;
    if (!a || !a.unlocked || !S.get('sfx.on') || !SOUNDS[name]) return false;
    const ctx = a.context;
    if (!ctx || ctx.state !== 'running') return false;
    a.sfxOut.gain.value = a.vol(S.get('sfx.vol'));
    SOUNDS[name](ctx, a.sfxOut, ctx.currentTime + 0.02);
    return true;
  }

  Shh.on('arrive', (ev) => play(ev.rare ? 'sparkle' : 'ding'));
  Shh.on('timer-end', () => { if (S.get('timer.chime')) play('dingdong'); });
  Shh.on('goal', () => play('fanfare'));

  Shh.sfx = { play };
})();
