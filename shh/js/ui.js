/* 쉿! 친구들이 와요 — ui.js
   버튼·패널·단축키·버튼 자동 숨김 (PRD 4-8, 4-9, 7장).
   패널 열고 닫기, 설정 ↔ 화면 묶기, 마이크·소음계·보정 표시, 단축키, 첫 실행 안내.
   표지판은 sign.js, 타이머는 timer.js, 도감은 collection.js 가 맡는다. */
(function () {
  'use strict';

  const S = Shh.store;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const icon = (id) => '<svg class="ico" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const ARRIVAL_FIXED = [8, 5, 2];                    // 4-1 A2
  const IDLE_MS = 4000;   // 4-8 U3

  /* ───────── 알림 한 줄 ───────── */
  let toastTimer = 0;
  function toast(text, ms) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), ms || 1800);
  }

  /* ───────── 패널 열고 닫기 ───────── */
  const panels = {};
  $$('[data-panel]').forEach((el) => { panels[el.dataset.panel] = { el, kind: el.dataset.kind }; });
  const ORDER = ['confirm', 'modal', 'popover', 'drawer', 'card'];   // Esc가 닫는 순서

  const isOpen = (id) => panels[id].el.classList.contains('is-open');
  const openIds = () => Object.keys(panels).filter(isOpen);

  function syncPanels() {
    const open = openIds();
    $('#backdrop').hidden = !open.some((id) => panels[id].kind === 'modal' || panels[id].kind === 'confirm');
    $$('[data-open]').forEach((btn) => btn.setAttribute('aria-expanded', String(isOpen(btn.dataset.open))));
    document.body.classList.toggle('timer-open', isOpen('timer'));   // 다른 창이 타이머 옆에 나란히 뜨게
    armIdle();
  }

  function openPanel(id) {
    const p = panels[id];
    if (!p || isOpen(id)) return;
    /* 타이머 카드와 확인 창은 다른 패널과 함께 떠 있을 수 있다 */
    if (p.kind !== 'card' && p.kind !== 'confirm') {
      Object.keys(panels).forEach((k) => { if (k !== id && panels[k].kind !== 'card' && isOpen(k)) closePanel(k, true); });
    }
    p.el.inert = false;
    p.el.classList.add('is-open');
    if (p.el.hasAttribute('tabindex')) p.el.focus({ preventScroll: true });
    syncPanels();
    Shh.emit('panel', { id, open: true });
  }

  function closePanel(id, quiet) {
    const p = panels[id];
    if (!p || !isOpen(id)) return;
    if (p.el.dataset.locked === '1') return;   // 첫 실행 안내는 끝까지 가야 닫힌다
    if (p.el.contains(document.activeElement)) document.activeElement.blur();
    p.el.classList.remove('is-open');
    p.el.inert = true;
    if (id === 'confirm') settleConfirm(false);
    if (!quiet) syncPanels();
    Shh.emit('panel', { id, open: false });
  }

  const togglePanel = (id) => (isOpen(id) ? closePanel(id) : openPanel(id));

  function closeTop() {
    for (const kind of ORDER) {
      const id = openIds().find((k) => panels[k].kind === kind);
      if (id) { closePanel(id); return true; }
    }
    return false;
  }

  /* 확인 창 (처음부터, 모든 기록 지우기) */
  let confirmDone = null;
  function settleConfirm(answer) {
    const done = confirmDone;
    confirmDone = null;
    if (done) done(answer);
  }
  function confirmBox(opts) {
    $('#confirm-title').textContent = opts.title;
    $('#confirm-body').textContent = opts.body || '';
    $('#confirm-ok').textContent = opts.ok || '확인';
    return new Promise((resolve) => {
      settleConfirm(false);
      confirmDone = resolve;
      openPanel('confirm');
    });
  }
  $('#confirm-ok').addEventListener('click', () => { settleConfirm(true); closePanel('confirm'); });
  $('#confirm-cancel').addEventListener('click', () => closePanel('confirm'));

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (opener) { togglePanel(opener.dataset.open); return; }
    const closer = e.target.closest('[data-close]');
    if (closer) closePanel(closer.closest('[data-panel]').dataset.panel);
  });

  /* 바깥을 누르면 팝오버·서랍이 닫힌다 */
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-panel], [data-open], #sign')) return;
    if (e.target.id === 'backdrop') {
      const top = openIds().find((id) => panels[id].kind === 'confirm') || openIds().find((id) => panels[id].kind === 'modal');
      if (top) closePanel(top);
      return;
    }
    openIds().forEach((id) => { if (panels[id].kind === 'popover' || panels[id].kind === 'drawer') closePanel(id); });
  });

  /* 마우스로 누른 버튼에 초점이 남아 Space 단축키를 가로채지 않게 한다.
     작은 타이머(12-08)도: 초점이 남으면 일시정지·다시 단추가 계속 떠 있다 */
  document.addEventListener('click', (e) => {
    if (e.detail === 0) return;   // 키보드로 누른 경우는 그대로 둔다
    const btn = e.target.closest('.chrome button, .timer-card.is-compact button');
    if (btn) btn.blur();
  });

  /* 제작자 칩 (12-15 사용자 요청, 설정 서랍 「설정」 옆): 마우스는 가까이 오면 이미 펼쳐져 있으니 누르면 바로 새 창으로 연다.
     손가락(전자칠판·태블릿·휴대폰)은 한 번 누르면 펼쳐지고, 펼쳐진 칩을 다시 누르면 연다. 다른 곳을 누르거나 6초가 지나면 접힌다.
     누르기 전에는 그 사이트에 아무것도 보내지 않는다 */
  const whoChips = $$('.who');
  let whoTimer = 0;
  const closeWho = () => { clearTimeout(whoTimer); whoChips.forEach((a) => a.classList.remove('open')); };
  whoChips.forEach((a) => {
    a.addEventListener('pointerdown', (e) => { a._touch = e.pointerType !== 'mouse'; });
    a.addEventListener('click', (e) => {
      const touch = a._touch && e.detail !== 0;   // 키보드 Enter 는 바로 연다
      a._touch = false;
      if (e.detail !== 0) setTimeout(() => a.blur(), 0);   // 돌아왔을 때 초점이 남아 Space 단축키를 가로채지 않게
      if (!touch) return;
      if (a.classList.contains('open')) { closeWho(); return; }   // 펼쳐진 칩을 누르면 그대로 열린다
      e.preventDefault();
      closeWho();
      a.classList.add('open');
      whoTimer = setTimeout(closeWho, 6000);
    });
  });
  document.addEventListener('pointerdown', (e) => { if (!(e.target.closest && e.target.closest('.who'))) closeWho(); }, true);

  /* ───────── 설정 ↔ 화면 묶기 ───────── */
  function parseRaw(raw) {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return raw !== '' && !isNaN(raw) ? Number(raw) : raw;
  }

  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-bind]');
    if (!el) return;
    const path = el.dataset.bind;
    const value = el.type === 'checkbox' ? el.checked : (el.type === 'range' || el.type === 'number' ? Number(el.value) : el.value);
    if (path === 'meter.threshold') {
      /* 목소리 단계를 고른 채 기준선을 옮기면 그 단계의 기준선으로 기억한다 (12-09) */
      const id = S.get('meter.preset'), pairs = { 'meter.threshold': value };
      if (stepOf(id)) pairs['meter.stepAt.' + id] = value; else pairs['meter.preset'] = 'custom';
      S.patch(pairs);
    } else S.set(path, value);
  });

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-set]');
    if (!el) return;
    const i = el.dataset.set.indexOf(':');
    S.set(el.dataset.set.slice(0, i), parseRaw(el.dataset.set.slice(i + 1)));
  });

  function syncBindings() {
    $$('[data-bind]').forEach((el) => {
      const v = S.get(el.dataset.bind);
      if (el.type === 'checkbox') el.checked = !!v;
      else if (document.activeElement !== el) el.value = v;
    });
    $$('[data-set]').forEach((el) => {
      const i = el.dataset.set.indexOf(':');
      el.setAttribute('aria-pressed', String(String(S.get(el.dataset.set.slice(0, i))) === el.dataset.set.slice(i + 1)));
    });
    $$('[data-text]').forEach((el) => { el.textContent = S.get(el.dataset.text) + (el.dataset.suffix || ''); });
  }

  /* ───────── 테마 (7-1) ───────── */
  function buildThemes() {
    $('#theme-list').innerHTML = Shh.themeOrder.map((id) => {
      const t = Shh.themes[id];
      return '<button type="button" class="theme-item" data-theme-pick="' + id + '">' +
        '<span class="swatch">' + Shh.stage.swatch(id) + '</span>' +
        '<span><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span></span>' + icon('check') + '</button>';
    }).join('');
    $('#intro-themes').innerHTML = Shh.themeOrder.map((id) => {
      const t = Shh.themes[id];
      return '<button type="button" class="theme-card" data-theme-pick="' + id + '">' +
        '<div class="swatch">' + Shh.stage.swatch(id) + '</div><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span></button>';
    }).join('');
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-theme-pick]');
    if (!el) return;
    S.set('themeId', el.dataset.themePick);
    if (el.classList.contains('theme-item')) closePanel('theme');
  });
  function renderTheme() {
    const id = S.get('themeId');
    Shh.stage.apply(id);
    $$('[data-theme-pick]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.themePick === id)));
  }

  /* ───────── 목소리 크기 0~3단계와 기준선 (4-2 N3 → 12-09 사용자 요청) ─────────
     단계마다 기준선이 따로 있다(meter.stepAt). 왼쪽 위 알림판·숫자 키 0~3·설정에서 바꾸고,
     화면에서 바꾸면 학생들이 보도록 가운데에 크게 한 번 띄운다 */
  const stepOf = (id) => Shh.PRESETS.find((p) => p.id === id) || null;
  const stepItem = (p, cls) => '<button type="button" class="' + cls + '" data-preset="' + p.id + '" data-step="' + p.step + '">' +
    '<b class="voice-num">' + p.step + '</b><span><b>' + esc(p.name) + '</b><span>' + esc(p.desc) + '</span></span></button>';
  function buildPresets() {
    $('#preset-list').innerHTML = Shh.PRESETS.map((p) => stepItem(p, 'choice step')).join('');
    $('#voice-list').innerHTML = Shh.PRESETS.map((p) => stepItem(p, 'choice step wide')).join('');
  }
  let flashTimer = 0;
  function setStep(id, announce) {
    const p = stepOf(id);
    if (!p) return;
    S.patch({ 'meter.threshold': S.get('meter.stepAt.' + id), 'meter.preset': id });
    if (!announce) return;
    const el = $('#voice-flash');
    el.dataset.step = p.step;
    $('#voice-flash-num').textContent = p.step;
    $('#voice-flash-name').textContent = p.name;
    el.classList.toggle('is-on', false);
    void el.offsetWidth;   // 같은 단계를 다시 눌러도 처음부터 다시 뜨게
    el.classList.toggle('is-on', true);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => el.classList.toggle('is-on', false), 2200);
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-preset]');
    if (!el) return;
    const onStage = !!el.closest('[data-panel="voice"]');
    setStep(el.dataset.preset, onStage);
    if (onStage) closePanel('voice');
  });
  $('#btn-step-reset').addEventListener('click', () => {
    const d = S.defaults().meter.stepAt, pairs = {}, cur = stepOf(S.get('meter.preset'));
    Shh.PRESETS.forEach((p) => { pairs['meter.stepAt.' + p.id] = d[p.id]; });
    if (cur) pairs['meter.threshold'] = d[cur.id];
    S.patch(pairs);
    toast('단계별 기준선을 처음 값으로 되돌렸어요');
  });
  function renderMeter() {
    const preset = S.get('meter.preset'), step = stepOf(preset);
    $$('[data-preset]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.preset === preset)));
    /* 왼쪽 위 목소리 크기 알림판 */
    const vb = $('#voice-badge');
    vb.hidden = !S.get('meter.showStep');
    vb.dataset.step = step ? step.step : 'x';
    $('#voice-num').textContent = step ? step.step : '·';
    $('#voice-name').textContent = step ? step.name : '직접 정함';
    /* 설정 서랍: 민감도 글자 · 지금 단계 안내 · 단계별 기준선 되돌리기 */
    const sens = Number(S.get('meter.sens')) || 0;
    $('#sens-text').textContent = sens === 0 ? '보통' : (sens > 0 ? '민감하게 +' + sens : '둔하게 −' + (-sens));
    $('#step-note').textContent = step ? '옮긴 자리는 ' + step.step + '단계 「' + step.name + '」에 기억해요.' : '';
    const d0 = S.defaults().meter.stepAt, at = S.get('meter.stepAt');
    $('#btn-step-reset').hidden = Shh.PRESETS.every((p) => at[p.id] === d0[p.id]);
    /* 소리 막대 두 개(설정 서랍·화면)의 기준선과 색 구간 */
    const t = S.get('meter.threshold');
    document.body.style.setProperty('--lv-at', t + '%');
    document.body.style.setProperty('--lv-warn-at', warnFrom(t) + '%');
    $('#cloud').hidden = !S.get('meter.showOnScreen');
    renderLevel();
    renderCalib();
  }

  /* ───────── 소리 막대 색 구간 (12-08 사용자 요청) ─────────
     기준선 이상 빨강(loud) · 기준선 15 아래부터 주황(warn, 기준선이 낮으면 40% 아래부터) · 그 아래 초록(ok).
     경계에서 색이 깜빡이지 않게 내려갈 때는 2만큼 더 내려가야 바뀐다 */
  const warnFrom = (t) => Math.max(0, Math.round(t - Math.min(15, t * 0.4)));
  function zoneOf(v, cur) {
    const t = S.get('meter.threshold'), w = warnFrom(t), h = 2;
    if (v >= t || (cur === 'loud' && v >= t - h)) return 'loud';
    if (v >= w || ((cur === 'loud' || cur === 'warn') && v >= w - h)) return 'warn';
    return 'ok';
  }

  /* 화면 소리 막대: 마이크를 쓸 때만. 채움·꼭대기 표시는 transform으로만 옮긴다(장면을 다시 그리지 않게) */
  const lv = { v: -1, peak: 0, peakAt: 0, peakShown: -1, numAt: 0, num: -1, zone: '' };
  function renderLevel() {
    const el = $('#level');
    const show = !!S.get('meter.showBar') && Shh.mic.active;
    el.dataset.size = S.get('meter.barSize');
    if (el.hidden === !show) return;
    el.hidden = !show;
    lv.v = -1; lv.peak = 0; lv.peakShown = -1; lv.zone = ''; lv.numAt = 0; lv.num = -1;
    if (show) drawLevel(0);
  }
  function drawLevel(dt) {
    const el = $('#level');
    if (el.hidden) return;
    const v = Math.round(clamp(Shh.mic.level.shown, 0, 100));
    const now = performance.now();
    if (v >= lv.peak) { lv.peak = v; lv.peakAt = now; }
    else if (now - lv.peakAt > 1200) lv.peak = Math.max(v, lv.peak - 60 * dt);   // 1.2초 머문 뒤 1초에 60씩 내려온다
    if (v !== lv.v) { lv.v = v; $('#level-fill').style.transform = 'translateX(' + (v - 100) + '%)'; }
    const p = Math.round(lv.peak);
    if (p !== lv.peakShown) { lv.peakShown = p; $('#level-peak').style.transform = 'translateX(' + (p - 100) + '%)'; }
    const z = zoneOf(v, lv.zone);
    if (z !== lv.zone) { lv.zone = z; el.dataset.zone = z; }
    if (now - lv.numAt >= 200 && v !== lv.num) { lv.numAt = now; lv.num = v; $('#level-num').textContent = v; }   // 숫자는 바뀔 때만, 1초에 5번까지
  }

  /* ───────── 마이크 (4-2 N1·N8, 4-10 M1) ───────── */
  const MIC_ERR = {
    NotAllowedError: '마이크가 막혀 있어요.',
    SecurityError: '마이크가 막혀 있어요.',
    NotFoundError: '마이크를 찾지 못했어요.',
    OverconstrainedError: '마이크를 찾지 못했어요.',
    NotSupportedError: '이 브라우저에서는 마이크를 쓸 수 없어요.'
  };
  const micError = (err) => (MIC_ERR[err && err.name] || '마이크를 켜지 못했어요.') + ' 마이크 없이도 쓸 수 있어요.';
  let micBusy = false;

  /* 실제 적용값(getSettings)을 그대로 보여 준다 (N8) */
  function appliedText() {
    const a = Shh.mic.applied;
    const part = (name, v) => (v === null || v === undefined ? '' : ' · ' + name + ' ' + (v === false || v === 'none' ? '끔' : '켬'));
    return '듣는 중' + part('에코 제거', a.echo) + part('잡음 제거', a.noise) + part('자동 음량', a.gain);
  }
  function renderMic() {
    const on = Shh.mic.active;
    $('#btn-mic').textContent = on ? '마이크 끄기' : '마이크 켜기';
    $('#btn-mic').disabled = micBusy || !Shh.mic.supported;
    $('#mic-select').disabled = micBusy || !on;
    $('#mic-status').textContent = on
      ? appliedText()
      : (Shh.mic.supported ? '마이크 없이 쓰는 중이에요. H 키로 ‘쉿!’을 켜고 꺼요.' : '이 브라우저에서는 마이크를 쓸 수 없어요. H 키로 ‘쉿!’을 켜고 꺼요.');
    $('#meter-note').hidden = on;
    renderLevel();
    renderCalib();
  }

  async function fillMicList() {
    const sel = $('#mic-select');
    if (!Shh.mic.active) { sel.innerHTML = '<option>마이크가 꺼져 있어요</option>'; return; }
    let list = [];
    try { list = await Shh.mic.devices(); } catch (err) { /* 목록을 못 읽어도 기본 마이크로 계속 쓴다 */ }
    if (!list.some((d) => d.id === 'default')) list.unshift({ id: 'default', label: '기본 마이크' });
    const want = S.get('mic.deviceId');
    const cur = list.some((d) => d.id === want) ? want : 'default';
    sel.innerHTML = list.map((d) => '<option value="' + esc(d.id) + '">' + esc(d.label) + '</option>').join('');
    sel.value = cur;
  }

  async function turnMicOn() {
    if (micBusy) return false;
    micBusy = true; renderMic();
    try { await Shh.mic.start(); return true; }
    catch (err) { toast(micError(err), 3200); return false; }
    finally { micBusy = false; renderMic(); }
  }
  $('#btn-mic').addEventListener('click', async () => {
    if (Shh.mic.active) { Shh.mic.stop(); S.setMicPref('manual'); return; }
    if (await turnMicOn()) S.setMicPref('mic');
  });
  $('#mic-select').addEventListener('change', async (e) => {
    S.set('mic.deviceId', e.target.value);
    if (!(await turnMicOn())) Shh.mic.stop();
  });

  /* 설정 서랍의 소음 막대: 표시용으로 부드럽게 한 값을 그린다. 색은 화면 소리 막대와 같은 구간(12-08) */
  let meterZone = 'off';
  function drawMeter() {
    const on = Shh.mic.active;
    const v = on ? clamp(Shh.mic.level.shown, 0, 100) : 0;
    const z = on ? zoneOf(v, meterZone) : 'off';
    if (z !== meterZone) { meterZone = z; $('#meter').dataset.zone = z; }
    $('#meter-fill').style.transform = 'translateX(' + (v - 100).toFixed(1) + '%)';
  }
  Shh.on('level', (ev) => {
    drawLevel(ev.dt || 0.05);
    if (isOpen('settings')) drawMeter();
  });

  Shh.on('mic', (ev) => {
    if (ev.type === 'devices') { fillMicList(); return; }
    const st = Shh.state;
    st.shh = false;
    if (st.started) st.micMode = Shh.mic.active ? 'mic' : 'manual';
    if (ev.type === 'lost') {
      toast('마이크 연결이 끊겼어요. 마이크 없이 이어 가요.', 3200);
      if (!st.started) { introMic = 'manual'; renderIntro(); }
    }
    fillMicList();
    renderMic();
    renderState();
  });

  /* ───────── 우리 교실에 맞추기 (4-2 N6, 문구 7-3) ───────── */
  const CALIB_TEXT = { 1: '1단계: 5초 동안 조용히 해 주세요', 2: '2단계: 평소 목소리로 5초 동안 말해 주세요' };
  let calibNoteTimer = 0;
  function renderCalib() {
    const busy = Shh.state.calibrating;
    const done = S.get('meter.calib').soundKey !== null;
    $('#btn-calib').textContent = busy ? '그만두기' : (done ? '다시 맞추기' : '맞추기 시작');
    $('#btn-calib').disabled = !Shh.mic.active;
    $('#btn-calib-reset').hidden = busy || !done;
    /* N7: 보정한 뒤 백색소음 종류·음량이 바뀌면 다시 맞추기를 권한다 */
    const key = S.get('meter.calib').soundKey;
    $('#recal-note').hidden = busy || !Shh.mic.active || key === null || key === S.ambientKey();
    $('#calib-hint').textContent = Shh.mic.active ? '5초 조용히, 5초 평소 목소리로 교실 소리를 익혀요.' : '마이크를 켜면 교실 소리에 맞출 수 있어요.';
  }
  function calibNote(text, ms) {
    clearTimeout(calibNoteTimer);
    $('#calib-run').hidden = !text;
    $('#calib-msg').textContent = text || '';
    if (text && ms) calibNoteTimer = setTimeout(() => { $('#calib-run').hidden = true; }, ms);
  }
  $('#btn-calib').addEventListener('click', async () => {
    if (Shh.state.calibrating) { Shh.mic.cancelCalibration(); return; }
    const fill = $('#calib-fill');
    fill.style.width = '0%';
    const res = await Shh.mic.calibrate((s) => {
      calibNote(CALIB_TEXT[s.step] + (s.left ? ' (' + s.left + ')' : ''));
      fill.style.width = (s.progress * 100).toFixed(1) + '%';
    });
    if (res.ok) { fill.style.width = '100%'; calibNote('다 맞췄어요!', 2600); }
    else if (res.reason === 'flat') calibNote('조용할 때와 말할 때 소리가 비슷했어요. 다시 해 볼까요?', 4000);
    else calibNote('');
    renderCalib();
  });
  $('#btn-calib-reset').addEventListener('click', () => {
    S.patch({ 'meter.calib': S.defaults().meter.calib, 'meter.sens': 0 });
    calibNote('');
    toast('처음 값으로 되돌렸어요');
  });
  Shh.on('calibrating', renderCalib);
  Shh.on('panel', (ev) => { if (ev.id === 'settings' && !ev.open) Shh.mic.cancelCalibration(); });

  /* ───────── 등장 빈도 (4-1 A2) ───────── */
  let arrivalCustom = ARRIVAL_FIXED.indexOf(S.get('arrivalMin')) < 0;
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-arrival]');
    if (!el) return;
    arrivalCustom = el.dataset.arrival === 'custom';
    if (!arrivalCustom) S.set('arrivalMin', Number(el.dataset.arrival));
    renderArrival();
  });
  $('#arrival-input').addEventListener('change', (e) => {
    const v = clamp(Math.round(Number(e.target.value) || 5), 1, 30);
    e.target.value = v;
    S.set('arrivalMin', v);
  });
  function renderArrival() {
    const v = S.get('arrivalMin');
    $$('[data-arrival]').forEach((el) => {
      const on = el.dataset.arrival === 'custom' ? arrivalCustom : (!arrivalCustom && Number(el.dataset.arrival) === v);
      el.setAttribute('aria-pressed', String(on));
    });
    $('#arrival-custom').hidden = !arrivalCustom;
    if (document.activeElement !== $('#arrival-input')) $('#arrival-input').value = v;
  }

  /* ───────── 마리 수 (4-1 A9) ───────── */
  function renderCount() {
    $('#count-badge').hidden = !(S.get('count.show') || S.get('goal.on'));   // 오늘의 목표를 켜면 마리 수를 꺼 두었어도 보인다 (goal.js)
    $('#count-num').textContent = Shh.state.count[S.get('count.mode')] || 0;
  }

  /* ───────── 백색소음 팝오버 (4-4, 소리는 5단계) ───────── */
  let layerKey = '';
  function buildSounds() {
    $('#sound-chips').innerHTML = Shh.SOUNDS.map((s) =>
      '<button type="button" class="chip" data-sound="' + s.id + '">' + esc(s.name) + '</button>').join('');
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-sound]');
    if (!el) return;
    const layers = S.get('ambient.layers').slice();
    const i = layers.findIndex((l) => l.id === el.dataset.sound);
    if (i >= 0) layers.splice(i, 1);
    else if (layers.length < 3) layers.push({ id: el.dataset.sound, vol: 60 });   // W3: 최대 3개
    else { toast('소리는 3개까지 겹칠 수 있어요'); return; }
    S.set('ambient.layers', layers);
  });
  $('#sound-layers').addEventListener('input', (e) => {
    const id = e.target.dataset.layer;
    if (!id) return;
    S.set('ambient.layers', S.get('ambient.layers').map((l) => (l.id === id ? { id, vol: Number(e.target.value) } : l)));
  });
  $('#btn-theme-sound').addEventListener('click', () => {
    const theme = Shh.theme(S.get('themeId'));
    S.set('ambient.layers', theme.ambient.map((l) => ({ id: l.id, vol: l.vol })));
    toast(theme.name + ' 기본 소리로 바꿨어요');
  });
  function renderAmbient() {
    const layers = S.get('ambient.layers');
    const ids = layers.map((l) => l.id);
    $$('[data-sound]').forEach((el) => el.setAttribute('aria-pressed', String(ids.indexOf(el.dataset.sound) >= 0)));
    const host = $('#sound-layers');
    if (ids.join() !== layerKey) {   // 끌고 있는 슬라이더를 다시 만들지 않는다
      layerKey = ids.join();
      host.innerHTML = layers.map((l) => {
        const s = Shh.SOUNDS.find((x) => x.id === l.id) || { name: l.id };
        return '<label class="slider-row"><span class="row-label">' + esc(s.name) + '</span>' +
          '<input type="range" min="0" max="100" step="1" data-layer="' + l.id + '"><output></output></label>';
      }).join('');
    }
    layers.forEach((l) => {
      const input = $('[data-layer="' + l.id + '"]', host);
      if (!input) return;
      if (document.activeElement !== input) input.value = l.vol;
      input.nextElementSibling.textContent = l.vol;
    });
    $('#ambient-ico').setAttribute('href', S.get('ambient.on') ? '#i-sound' : '#i-sound-off');
  }

  /* ───────── 움직임 줄이기 (4-9 G3) ───────── */
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function renderMotion() {
    const mode = S.get('ui.reducedMotion');
    const on = mode === 'on' || (mode === 'auto' && mqReduce.matches);
    /* 12-08: 윈도우 '애니메이션 효과'가 꺼진 컴퓨터는 '자동'이 움직임을 줄인다 → 친구들이 멈춰 보이는 까닭을 알려 준다 */
    $('#motion-note').hidden = !on;
    $('#motion-note').textContent = mode === 'auto'
      ? '이 컴퓨터는 ‘애니메이션 효과’가 꺼져 있어 친구들이 숨쉬기만 해요. ‘끄기’를 누르면 움직여요.'
      : '친구들이 돌아다니지 않고 숨쉬기만 해요.';
    if (document.body.classList.contains('reduced') === on) return;
    document.body.classList.toggle('reduced', on);
    if (!Shh.stage.themeId) return;
    /* 6-6: 배경 움직임을 다시 걸고, 대기 동작은 숨쉬기만(또는 전부)으로 바꾼다 */
    Shh.stage.refreshScene();
    Shh.stage.actors.forEach((a) => { if (a.state === 'idle') Shh.motion.startIdle(a); });
  }
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', renderMotion);

  /* ───────── 상태 표시 ───────── */
  function renderState() {
    const st = Shh.state;
    $('#pause-note').hidden = !st.paused;
    $('#pause-label').textContent = st.paused ? '이어서' : '일시정지';
    $('#pause-ico').setAttribute('href', st.paused ? '#i-play' : '#i-pause');
    $('#btn-pause').title = (st.paused ? '이어서' : '일시정지') + ' (Space)';
    /* 판정(judge.js)이 유일한 입력: 상태 칩·소리 구름·소음 막대가 모두 이것을 따른다 */
    const j = st.judge;
    $('#status-chip').textContent = st.paused ? '잠깐 쉬는 중' : (j === 'loud' ? '잠깐! 너무 시끄러워요' : '친구들이 오고 있어요');
    $('#status-chip').dataset.state = st.paused ? 'paused' : j;
    $('#btn-shh').hidden = st.micMode !== 'manual';
    $('#btn-shh').setAttribute('aria-pressed', String(st.shh));
    $('#cloud').dataset.level = j === 'loud' ? '2' : (j === 'tense' ? '1' : '0');
    drawMeter();
    $('#full-ico').setAttribute('href', st.fullscreen ? '#i-unfull' : '#i-full');
    $('#btn-full').title = (st.fullscreen ? '전체 화면 끝내기' : '전체 화면') + ' (F)';
    renderCount();
  }

  /* ───────── 작동 중 창 투명도 (12-08 사용자 요청) ───────── */
  function renderGlass() {
    const g = clamp((Number(S.get('ui.glass')) || 0) / 100, 0, 0.9);
    document.body.style.setProperty('--glass', String(g));
    document.body.classList.toggle('glassy', g >= 0.3);   // 많이 비치면 아이콘 둘레에도 종이색 테두리
  }

  function render() {
    renderMotion();
    renderGlass();
    renderTheme();
    syncBindings();
    renderMeter();
    renderArrival();
    renderAmbient();
    Shh.sign.render();
    Shh.timer.render();
    Shh.collection.render();
    renderMic();
    renderState();
  }
  Shh.on('judge', renderState);
  Shh.on('count', renderCount);

  /* ───────── 미리보기 (4-1 A8) · 오늘의 친구 (4-7 C5) ───────── */
  $('#btn-preview').addEventListener('click', () => {
    Shh.spawner.preview();
    if (Shh.spawner.previewing) closePanel('settings');
  });
  Shh.on('preview', (on) => { $('#btn-preview').textContent = on ? '미리보기 끝내기' : '모든 친구 불러보기'; });
  $('#btn-today').addEventListener('click', () => Shh.collection.showToday());

  /* ───────── 장면 조작 (4-8) ───────── */
  function togglePause() {   // U6
    Shh.state.paused = !Shh.state.paused;
    renderState();
    Shh.emit('pause', Shh.state.paused);
  }
  function toggleShh() {   // 4-10 M2
    if (Shh.state.micMode !== 'manual') return;
    Shh.state.shh = !Shh.state.shh;
    Shh.judge.setManual(Shh.state.shh);   // '쉿!'도 판정을 거쳐 장면으로 간다
    renderState();
    Shh.emit('shh', Shh.state.shh);
  }
  function restart() {   // U7: 확인 1회, 도감은 유지
    confirmBox({ title: '처음부터 다시 시작할까요?', body: '친구들이 인사하고 돌아가요. 도감은 그대로 남아요.', ok: '처음부터' }).then((yes) => {
      if (!yes) return;
      Shh.state.count = { total: 0, now: 0 };
      Shh.state.shh = false;
      renderState();
      Shh.emit('restart');
      toast('처음부터 다시 시작해요');
    });
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => toast('이 브라우저에서는 전체 화면을 켤 수 없어요'));
  }
  document.addEventListener('fullscreenchange', () => {
    Shh.state.fullscreen = !!document.fullscreenElement;
    renderState();
    armIdle();
  });

  $('#btn-pause').addEventListener('click', togglePause);
  $('#btn-restart').addEventListener('click', restart);
  $('#btn-full').addEventListener('click', toggleFullscreen);
  $('#btn-shh').addEventListener('click', toggleShh);

  /* ───────── 단축키 (4-8 U4, 입력칸에선 무시) ───────── */
  function changeVolume(step) {
    const v = clamp(S.get('ambient.master') + step, 0, 100);
    S.set('ambient.master', v);
    toast('소리 크기 ' + v);
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') { if (closeTop()) e.preventDefault(); return; }
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const onButton = t.closest && t.closest('button, a, summary');
    if (onButton && (e.code === 'Space' || e.key === 'Enter')) return;   // 초점 있는 버튼은 원래 동작대로
    if (isOpen('intro') || isOpen('confirm')) return;                    // 안내·확인 창이 떠 있을 땐 쉬어 간다

    const digit = ['0', '1', '2', '3'].indexOf(e.code.replace('Digit', '').replace('Numpad', ''));   // 목소리 크기 0~3
    if (digit >= 0) { setStep(Shh.PRESETS[digit].id, true); e.preventDefault(); return; }

    let used = true;
    switch (e.code) {
      case 'Space': togglePause(); break;
      case 'KeyF': toggleFullscreen(); break;
      case 'KeyT': togglePanel('timer'); break;
      case 'KeyS': togglePanel('settings'); break;
      case 'KeyC': togglePanel('collection'); break;
      case 'KeyH': toggleShh(); break;
      case 'PageUp': case 'PageDown':   // 4-10 M3: 프레젠터 리모컨
        if (Shh.state.micMode === 'manual') toggleShh(); else used = false;
        break;
      case 'KeyM':
        S.set('ambient.on', !S.get('ambient.on'));
        toast(S.get('ambient.on') ? '백색소음 켬' : '백색소음 끔');
        break;
      case 'ArrowUp': changeVolume(5); break;
      case 'ArrowDown': changeVolume(-5); break;
      default: used = false;
    }
    if (used) e.preventDefault();
  });

  /* ───────── 단추 자동 숨김 (4-8 U3, 12-08: 전체 화면에서 · 늘 · 안 숨김) ───────── */
  let idleTimer = 0;
  function armIdle() {
    clearTimeout(idleTimer);
    document.body.classList.remove('chrome-hidden');
    armLinger();
    const mode = S.get('ui.hideButtons');
    const blocking = openIds().some((id) => panels[id].kind !== 'card');
    if (!Shh.state.started || blocking || mode === 'never' || (mode !== 'always' && !Shh.state.fullscreen)) return;
    idleTimer = setTimeout(() => document.body.classList.add('chrome-hidden'), IDLE_MS);
  }

  /* 작동 중에는 설정 창이 장면을 가리지 않게(12-08 사용자 요청): 20초 동안 손대지 않은 팝오버(테마·백색소음·표지판)와
     시간을 맞추다 둔 타이머 카드는 저절로 닫힌다. 설정 서랍과 흐르는 타이머는 그대로 둔다 */
  const LINGER_MS = 20000;
  let lingerTimer = 0;
  const lingering = () => openIds().filter((id) => panels[id].kind === 'popover' ||
    (id === 'timer' && (Shh.timer.status === 'idle' || Shh.timer.status === 'done')));
  function armLinger() {
    clearTimeout(lingerTimer);
    if (!Shh.state.started || !lingering().length) return;
    lingerTimer = setTimeout(() => lingering().forEach((id) => closePanel(id)), LINGER_MS);
  }
  Shh.on('timer', armLinger);
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((name) =>
    window.addEventListener(name, armIdle, { passive: true }));

  /* ───────── 첫 실행 안내 3단계 (7-1) ───────── */
  /* 처음: 테마 → 마이크 → 시작. 다시 올 때는 '시작' 한 장만(마이크와 소리는 클릭이 있어야 켜진다). */
  let introSteps = [1, 2, 3];
  let introStep = 0;
  let introMic = 'manual';   // 'mic' | 'manual'
  let introBusy = false;

  function introNote(text) {
    $$('.intro-note').forEach((el) => { el.textContent = text || ''; el.hidden = !text; });
  }
  /* 인스타그램·카카오톡 같은 앱 안 브라우저는 마이크를 막는 일이 많다(12-11 사용자: 인스타 링크를 휴대폰으로 먼저 연다) */
  const IN_APP = /Instagram|FBAN|FBAV|KAKAOTALK|NAVER\(inapp|Line\/|; wv\)/i.test(navigator.userAgent || '');
  function renderIntro() {
    if ($('#inapp-note')) $('#inapp-note').hidden = !IN_APP;
    $$('[data-intro-mic]').forEach((el) => {
      el.setAttribute('aria-pressed', String(el.dataset.introMic === introMic));
      el.disabled = introBusy || (el.dataset.introMic === 'mic' && !Shh.mic.supported);
    });
    $('#intro-mic-desc').textContent = Shh.mic.supported ? '교실 소리 크기를 재요' : '이 브라우저에서는 쓸 수 없어요';
    $('#btn-start').textContent = introMic === 'mic' ? '마이크 켜고 시작하기' : '마이크 없이 시작하기';
    $('#btn-start').disabled = introBusy;
  }
  function showIntroStep(i) {
    introStep = clamp(i, 0, introSteps.length - 1);
    $$('.intro-step').forEach((el) => { el.hidden = Number(el.dataset.step) !== introSteps[introStep]; });
    $$('[data-intro-prev]').forEach((el) => { el.hidden = introStep === 0; });
    const dots = $('#intro-dots');
    dots.hidden = introSteps.length < 3;
    dots.innerHTML = introSteps.map((s, k) => '<li' + (k === introStep ? ' class="is-on"' : '') + '></li>').join('');
    renderIntro();
  }
  /* mode: 'first'(처음) | 'return'(다시 옴) | 'replay'(설정에서 다시 보기) */
  function openIntro(mode) {
    introSteps = mode === 'return' ? [2, 3] : [1, 2, 3];
    introMic = Shh.mic.active ? 'mic' : (Shh.mic.supported && S.micPref() !== 'manual' ? 'mic' : 'manual');
    introNote('');
    showIntroStep(mode === 'return' ? 1 : 0);
    panels.intro.el.dataset.locked = mode === 'replay' ? '0' : '1';
    openPanel('intro');
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-intro-next]')) showIntroStep(introStep + 1);
    else if (e.target.closest('[data-intro-prev]')) showIntroStep(introStep - 1);
  });

  /* 마이크 허락은 고르는 그 클릭에서 바로 묻는다. 안 되면 '마이크 없이 쓰기'로 이어 준다 (N1·M1) */
  async function introStartMic() {
    if (Shh.mic.active) return true;
    introBusy = true; renderIntro();
    try { await Shh.mic.start(); introNote(''); return true; }
    catch (err) { introMic = 'manual'; introNote(micError(err)); return false; }
    finally { introBusy = false; renderIntro(); renderMic(); }
  }
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-intro-mic]');
    if (!el || introBusy) return;
    if (el.dataset.introMic === 'manual') {
      introMic = 'manual';
      introNote('');
      if (Shh.mic.active && !Shh.state.started) Shh.mic.stop();
      showIntroStep(introStep + 1);
      return;
    }
    introMic = 'mic';
    if (await introStartMic()) showIntroStep(introStep + 1);
  });
  $('#btn-start').addEventListener('click', async () => {
    if (introBusy) return;
    if (introMic === 'mic' && !(await introStartMic())) return;   // 실패하면 단추가 '마이크 없이 시작하기'로 바뀐다
    if (introMic === 'manual' && Shh.mic.active) Shh.mic.stop();
    S.setOnboarded(true);
    S.setMicPref(introMic);
    begin();
    panels.intro.el.dataset.locked = '0';
    closePanel('intro');
  });
  $('#btn-replay-intro').addEventListener('click', () => openIntro('replay'));

  /* 시작: 마이크가 켜져 있으면 마이크로, 아니면 마이크 없는 모드(4-10)로 */
  function begin() {
    const st = Shh.state;
    st.started = true;
    st.shh = false;
    st.micMode = Shh.mic.active ? 'mic' : 'manual';
    Shh.judge.reset();
    fillMicList();
    renderMic();
    renderState();
    Shh.emit('start', { micMode: st.micMode });
  }

  /* ───────── 모든 기록 지우기 (11장) ───────── */
  $('#btn-clear-all').addEventListener('click', () => {
    confirmBox({ title: '모든 기록을 지울까요?', body: '설정과 우리 반 도감, 그림 친구가 이 컴퓨터에서 지워져요. 되돌릴 수 없어요.', ok: '모두 지우기' }).then((yes) => {
      if (!yes) return;
      S.clearAll();
      (Shh.drawings ? Shh.drawings.wipe() : Promise.resolve()).then(() => location.reload());
    });
  });

  /* ───────── 개발용 표시 (8-7 ?debug=1) ───────── */
  function startDebug() {
    const el = $('#debug');
    el.hidden = false;
    let frames = 0, last = performance.now(), fps = 0;
    (function tick(now) {
      frames++;
      if (now - last >= 500) {
        fps = Math.round(frames * 1000 / (now - last));
        frames = 0; last = now;
      }
      requestAnimationFrame(tick);
    })(last);
    /* 소리 숫자는 0.1초마다 (1단계: dB · 음량% · 게이지 · 판정 상태) */
    setInterval(() => {
      const st = Shh.state, lv = Shh.mic.level, c = S.get('meter.calib');
      const on = Shh.mic.active;
      el.textContent = 'fps ' + fps + '\n테마 ' + S.get('themeId') +
        '\n마이크 ' + st.micMode + (on ? ' (켜짐)' : '') +
        '\ndB ' + (on ? lv.db.toFixed(1) : '-') +
        '\n음량 ' + (on ? lv.pct.toFixed(0) + '% (표시 ' + lv.shown.toFixed(0) + '%)' : '-') +
        '\n기준선 ' + S.get('meter.threshold') + '%' +
        '\n게이지 ' + (Shh.judge.gauge * 100).toFixed(0) + '%' +
        '\n판정 ' + st.judge + (st.shh ? ' (쉿)' : '') + (st.paused ? ' · 일시정지' : '') + (st.calibrating ? ' · 맞추는 중' : '') +
        '\n보정 바닥 ' + c.floorDb + ' / 말소리 ' + c.talkDb + 'dB' +
        '\n친구 ' + st.count.now + ' / 누적 ' + st.count.total + ' (화면 ' + Shh.stage.actors.length + ')' +
        '\n다음 친구 ' + Shh.spawner.progress.acc.toFixed(0) + ' / ' + Shh.spawner.progress.nextAt.toFixed(0) + '초' +
        (document.body.classList.contains('lite') ? '\n가벼운 모드' : '') + (Shh.fast ? '\nfast ×10' : '');
    }, 100);
  }

  /* ───────── 시작 ───────── */
  /* 예전 판에서 온 설정: 고른 단계의 기준선이 지금 값과 다르면 지금 값을 그 단계에 기억해 둔다(쓰던 기준선을 바꾸지 않는다) */
  (function () {
    const id = S.get('meter.preset'), t = S.get('meter.threshold');
    if (stepOf(id) && S.get('meter.stepAt.' + id) !== t) S.set('meter.stepAt.' + id, t);
  })();

  buildThemes();
  buildPresets();
  buildSounds();
  render();
  Shh.on('settings', render);

  fillMicList();
  openIntro(S.onboarded() ? 'return' : 'first');
  if (Shh.debug) startDebug();

  Shh.ui = { open: openPanel, close: closePanel, toggle: togglePanel, toast, confirm: confirmBox, render, renderState };
})();
