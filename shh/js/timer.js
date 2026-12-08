/* 쉿! 친구들이 와요 — timer.js
   타이머 (PRD 4-5): 분·초 + 빠른 버튼, 숫자·원형·모래시계, 시작·일시정지·재개·초기화, 끝 연출.
   - T6: 소음 판정과 따로 흐른다. 앱을 일시정지하면 함께 멈춘다.
   - 남은 시간은 실제 시계로 잰다 → 다른 탭을 보고 와도 어긋나지 않는다.
   - T5: 마지막 1분은 따뜻한 색 + 살짝 맥박. 경고음은 없다. */
(function () {
  'use strict';

  const S = Shh.store;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const QUICK = [5, 10, 15, 20, 40, 45, 50];   // T1: 초·중·고 수업 시간
  const fmt = (sec) => String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  const RING = 2 * Math.PI * 52;

  let status = 'idle';     // 'idle' | 'running' | 'paused' | 'done'
  let total = 0, left = 0, endAt = 0, heldByApp = false, lastShown = -1, viewKey = '';

  /* ───────── 그림 (T2) ───────── */
  const VIEW = {
    numbers: () => '<div class="t-digits" id="t-digits"></div>',
    circle: () => '<div class="t-ring"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#EFE7DA" stroke-width="12"/>' +
      '<circle id="t-arc" cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + RING.toFixed(2) + '" transform="rotate(-90 60 60)"/>' +
      '</svg><div class="t-digits small" id="t-digits"></div></div>',
    hourglass: () => '<div class="t-glass"><svg viewBox="0 0 120 150" aria-hidden="true">' +
      '<defs><clipPath id="t-top"><path d="M26 18 H94 Q96 52 64 72 H56 Q24 52 26 18Z"/></clipPath><clipPath id="t-bot"><path d="M56 78 H64 Q96 98 94 132 H26 Q24 98 56 78Z"/></clipPath></defs>' +
      '<path d="M26 18 H94 Q96 52 64 72 V78 Q96 98 94 132 H26 Q24 98 56 78 V72 Q24 52 26 18Z" fill="#F3ECE0"/>' +
      '<rect id="t-sand-top" x="20" y="18" width="80" height="54" fill="currentColor" clip-path="url(#t-top)"/>' +
      '<rect id="t-sand-bot" x="20" y="132" width="80" height="0" fill="currentColor" clip-path="url(#t-bot)"/>' +
      '<path id="t-fall" d="M60 72 V130" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 7"/>' +
      '<rect x="18" y="8" width="84" height="12" rx="6" fill="#B98A5A"/><rect x="18" y="130" width="84" height="12" rx="6" fill="#B98A5A"/>' +
      '</svg><div class="t-digits small" id="t-digits"></div></div>'
  };

  function remaining() {
    if (status === 'running') return Math.max(0, (endAt - performance.now()) / 1000);
    return left;
  }

  /* 0.1초마다 그리므로 바뀐 것만 쓴다. 같은 글자를 다시 써도 단추를 새로 배치하고 칠해서,
     화면 소리 막대와 함께 있을 때 4K에서 10fps 넘게 떨어졌다(12-08 실측) */
  const put = (el, prop, v) => { if (el[prop] !== v) el[prop] = v; };
  function draw(force) {
    const run = $('timer-run'), setup = $('timer-setup'), card = run.closest('[data-panel]');
    const t = S.get('timer');
    const active = status !== 'idle';
    put(run, 'hidden', !active);
    put(setup, 'hidden', active);
    if (card.dataset.state !== status) card.dataset.state = status;
    /* 흐르거나 멈춘 동안은 시간만 작게(12-08, app.css .is-compact). 끝나면 원래 카드로 */
    const compact = status === 'running' || status === 'paused';
    if (card.classList.contains('is-compact') !== compact) {
      card.classList.toggle('is-compact', compact);
      document.body.classList.toggle('timer-compact', compact);   // 오른쪽 위 창이 작은 타이머를 피해 옆으로 비키지 않게(app.css)
    }
    if (!active) return;
    const key = t.display;
    if (viewKey !== key || force) { viewKey = key; $('timer-view').innerHTML = (VIEW[key] || VIEW.numbers)(); lastShown = -1; }
    const rem = remaining(), sec = Math.ceil(rem - 0.02), ratio = total ? clamp(rem / total, 0, 1) : 0;
    $('timer-view').classList.toggle('is-last', status !== 'done' && rem <= 60);   // T5
    if (sec !== lastShown) {
      lastShown = sec;
      $('t-digits').textContent = status === 'done' ? '끝!' : fmt(Math.max(0, sec));
    }
    const arc = $('t-arc');
    if (arc) arc.setAttribute('stroke-dashoffset', (RING * (1 - ratio)).toFixed(2));
    const top = $('t-sand-top');
    if (top) {
      const h = 54 * ratio, b = 54 * (1 - ratio);
      top.setAttribute('y', (72 - h).toFixed(2)); top.setAttribute('height', h.toFixed(2));
      $('t-sand-bot').setAttribute('y', (132 - b).toFixed(2)); $('t-sand-bot').setAttribute('height', b.toFixed(2));
      put($('t-fall').style, 'display', status === 'running' ? '' : 'none');
    }
    put($('timer-toggle'), 'textContent', status === 'running' ? '일시정지' : (status === 'paused' ? '이어서' : '한 번 더'));
  }

  /* ───────── 조작 (T3) ───────── */
  function start() {
    total = Math.max(1, S.get('timer.lastSec'));
    left = total;
    status = 'running';
    heldByApp = false;
    endAt = performance.now() + left * 1000;
    if (S.get('timer.soundOn')) S.set('ambient.on', true);   // W5
    if (Shh.state.paused) hold(true);
    draw(true);
    Shh.emit('timer', { status });
  }
  function hold(byApp) {
    if (status !== 'running') return;
    left = remaining();
    status = 'paused';
    heldByApp = !!byApp;
    draw();
  }
  function resume() {
    if (status !== 'paused') return;
    if (Shh.state.paused) { heldByApp = true; return; }   // 앱이 쉬는 중이면 앱이 풀릴 때 함께 간다
    status = 'running';
    heldByApp = false;
    endAt = performance.now() + left * 1000;
    draw();
  }
  function reset() {
    status = 'idle';
    left = 0;
    draw();
    render();
    Shh.emit('timer', { status });
  }
  /* T4: 부드러운 종소리(선택) + 친구들 폴짝 축하 + 테마별 꽃가루 + 오늘의 친구 */
  function finish() {
    status = 'done';
    left = 0;
    draw();
    Shh.ui.open('timer');
    Shh.emit('timer-end');
    const theme = Shh.theme(S.get('themeId'));
    Shh.stage.actors.forEach((a, i) => Shh.motion.celebrate(a, i * 0.05));
    Shh.weather.confetti(theme.confetti);
    if (S.get('timer.soundOff')) Shh.ambient.fadeOut(8);   // W5
    setTimeout(() => { if (status === 'done') Shh.collection.showToday(); }, 2200);
  }

  setInterval(() => {
    if (status !== 'running') return;
    if (remaining() <= 0) finish(); else draw();
  }, 100);

  /* 작은 타이머에 손을 대면 단추가 나온다: 마우스는 올려 둔 동안(떠나고 1.2초 뒤 숨김), 손가락·펜은 누르고 5초 */
  const card = $('timer-run').closest('[data-panel]');
  let hotTimer = 0;
  function setHot(on, ms) {
    clearTimeout(hotTimer);
    card.classList.toggle('is-hot', on);
    if (on && ms) hotTimer = setTimeout(() => card.classList.remove('is-hot'), ms);
  }
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setHot(true); });
  card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setHot(true, 1200); });
  card.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') setHot(true, 5000); });

  $('timer-start').addEventListener('click', start);
  $('timer-toggle').addEventListener('click', () => {
    if (status === 'running') hold(false);
    else if (status === 'paused') resume();
    else if (status === 'done') start();
  });
  $('timer-reset').addEventListener('click', reset);
  Shh.on('pause', (paused) => {
    if (paused) hold(true);
    else if (status === 'paused' && heldByApp) { heldByApp = false; resume(); }
  });

  /* ───────── 설정 화면 (T1) ───────── */
  function build() {
    $('timer-quick').innerHTML = QUICK.map((m) => '<button type="button" class="chip" data-timer-min="' + m + '">' + m + '분</button>').join('');
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-timer-min]');
    if (el) S.set('timer.lastSec', Number(el.dataset.timerMin) * 60);
  });
  function readFields() {
    const m = clamp(Math.round(Number($('timer-min').value) || 0), 0, 180);
    const s = clamp(Math.round(Number($('timer-sec').value) || 0), 0, 59);
    S.set('timer.lastSec', Math.max(1, m * 60 + s));
  }
  $('timer-min').addEventListener('change', readFields);
  $('timer-sec').addEventListener('change', readFields);

  function render() {
    const t = S.get('timer'), card = $('timer-run').closest('[data-panel]');
    card.dataset.size = t.size;
    card.dataset.display = t.display;
    document.body.dataset.timerSize = t.size;
    if (document.activeElement !== $('timer-min')) $('timer-min').value = Math.floor(t.lastSec / 60);
    if (document.activeElement !== $('timer-sec')) $('timer-sec').value = t.lastSec % 60;
    document.querySelectorAll('[data-timer-min]').forEach((c) => c.setAttribute('aria-pressed', String(Number(c.dataset.timerMin) * 60 === t.lastSec)));
    $('timer-start').textContent = fmt(t.lastSec) + ' 시작';
    draw();
  }

  build();
  Shh.timer = {
    render, start, reset,
    pause: () => hold(false), resume,
    get status() { return status; },
    get left() { return remaining(); }
  };
})();
