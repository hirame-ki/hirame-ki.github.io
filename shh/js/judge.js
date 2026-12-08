/* 쉿! 친구들이 와요 — judge.js
   판정 상태 기계: 조용함(quiet) · 조마조마(tense) · 시끄러움(loud) · 회복(recover)  (PRD 4-2 N4·N5, 8-4)
   판정이 장면의 유일한 입력이다. 마이크 음량('level')이나 마이크 없는 모드의 '쉿!'이 여기로 들어와
   Shh.state.judge 와 'judge' 이벤트로 나간다. */
(function () {
  'use strict';

  const S = Shh.store;

  /* 초기값 — 현장 테스트로 조정 (4장 머리말) */
  const FILL_SLOW_SEC = 6;     // 기준선을 조금 넘으면 약 6초
  const FILL_FAST_SEC = 1;     // 크게 넘으면 약 1초
  const OVER_SLOW = 5;         // 넘은 양 5%p 이하
  const OVER_FAST = 25;        // 넘은 양 25%p 이상
  const DRAIN_SEC = 2;         // 기준선 아래에선 2초에 걸쳐 빠짐
  const RECOVER_QUIET_SEC = 3; // 기준선 아래로 3초 이어지면 회복 (N5)
  const RECOVER_SHOW_SEC = 1.5;// 날씨가 걷히는 동안은 '회복' (4-3 L4)

  let state = 'quiet';
  let gauge = 0;          // 조마조마 게이지 0~1
  let quietFor = 0;       // '시끄러움'에서 기준선 아래로 이어진 시간
  let recoverLeft = 0;    // '회복' 표시가 남은 시간
  let manualTimer = 0;

  function set(next) {
    if (next === state) return;
    const prev = state;
    state = next;
    Shh.state.judge = next;
    Shh.emit('judge', { state: next, prev });
  }

  /* 넘은 양(%p)에 따라 게이지가 가득 차는 데 걸리는 시간을 6초 → 1초로 직선 보간 */
  function fillRate(over) {
    if (over <= OVER_SLOW) return 1 / FILL_SLOW_SEC;
    if (over >= OVER_FAST) return 1 / FILL_FAST_SEC;
    const sec = FILL_SLOW_SEC + (over - OVER_SLOW) * (FILL_FAST_SEC - FILL_SLOW_SEC) / (OVER_FAST - OVER_SLOW);
    return 1 / sec;
  }

  /* pct: 부드럽게 하기 전 음량(0~100), dt: 지난 시간(초) */
  function step(pct, dt) {
    if (Shh.state.paused || Shh.state.calibrating) return;   // 일시정지(U6)·보정 중에는 판정을 멈춘다
    const over = pct - S.get('meter.threshold');

    if (state === 'loud') {
      if (over > 0) { quietFor = 0; return; }
      quietFor += dt;
      if (quietFor >= RECOVER_QUIET_SEC) {
        gauge = 0; quietFor = 0; recoverLeft = RECOVER_SHOW_SEC;
        set('recover');
      }
      return;
    }

    gauge = over > 0 ? Math.min(1, gauge + fillRate(over) * dt) : Math.max(0, gauge - dt / DRAIN_SEC);
    if (recoverLeft > 0) recoverLeft = Math.max(0, recoverLeft - dt);

    if (gauge >= 1) { quietFor = 0; recoverLeft = 0; set('loud'); }
    else if (gauge > 0) set('tense');
    else set(recoverLeft > 0 ? 'recover' : 'quiet');
  }

  function reset() {
    clearTimeout(manualTimer);
    gauge = 0; quietFor = 0; recoverLeft = 0;
    set('quiet');
  }

  /* 마이크 없는 모드(4-10 M2): '쉿!'이 켜지면 바로 시끄러움, 꺼지면 회복을 거쳐 조용함 */
  function setManual(on) {
    clearTimeout(manualTimer);
    if (on) { gauge = 1; set('loud'); return; }
    gauge = 0; quietFor = 0; recoverLeft = 0;
    if (state !== 'loud') { set('quiet'); return; }
    set('recover');
    manualTimer = setTimeout(() => { if (state === 'recover') set('quiet'); }, RECOVER_SHOW_SEC * 1000);
  }

  Shh.on('level', (lv) => step(lv.pct, lv.dt));
  Shh.on('mic', (ev) => { if (ev.type === 'start' || ev.type === 'stop' || ev.type === 'lost') reset(); });
  Shh.on('restart', reset);

  Shh.judge = {
    get state() { return state; },
    get gauge() { return gauge; },
    step, reset, setManual, fillRate
  };
})();
