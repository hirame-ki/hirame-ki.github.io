/* 쉿! 친구들이 와요 — goal.js
   오늘의 목표 (12-09 사용자 요청): 친구가 정한 수만큼 모이면 다 같이 축하한다.
   왼쪽 위 마리 수 칸이 막대처럼 차오르고, 달성하면 약속(보상)을 화면 가운데에 크게 보여 준다.
   세는 수는 화면의 마리 수와 같다(count.mode: 온 친구 모두 · 지금 있는 친구).
   마리 수는 새로 열거나 '처음부터'를 누르면 0부터라, 목표도 그 판만 센다. */
(function () {
  'use strict';

  const S = Shh.store;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const TARGETS = [5, 10, 15, 20, 30];
  const REWARDS = ['자유 시간 5분', '칭찬 도장', '보드게임', '바깥 놀이'];
  const MAX = 99;
  const BANNER_SEC = 9;

  let done = false;        // 이번 판에서 이미 이뤘는가
  let seen = '';           // 마지막으로 본 목표(켬·수·세는 방법) — 바뀌었을 때만 '이뤘는가'를 다시 따진다
  let achieveTimer = 0, bannerTimer = 0;

  const cur = () => Shh.state.count[S.get('count.mode')] || 0;
  /* '지금 있는 친구'로 셀 때는 화면에 설 수 있는 수를 넘는 목표를 이룰 수 없다 */
  const ceil = () => (S.get('count.mode') === 'now' ? clamp(Number(S.get('ui.maxOnStage')) || 30, 1, MAX) : MAX);
  const target = () => clamp(Math.round(Number(S.get('goal.target')) || 10), 1, ceil());
  const cleanReward = (v) => String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').slice(0, 16);
  const span = (m) => (m < 60 ? m + '분' : Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : ''));

  /* 얼마나 걸릴지 미리 알려 준다 — 이룰 수 없는 목표를 정하지 않게 */
  function eta() {
    const t = target(), n = cur(), min = Number(S.get('arrivalMin')) || 5;
    if (!S.get('goal.on')) return '켜면 왼쪽 위 마리 수가 막대처럼 차올라요.';
    if (done) return (n >= t ? '벌써 ' + n + '마리가 모였어요. ' : '목표를 이뤘어요. ') + '더 큰 수로 정하면 다시 도전해요.';
    const tail = S.get('count.mode') === 'now' ? ' 숨은 친구는 빼고 세요.' : '';
    return '조용하면 약 ' + min + '분에 한 마리씩 와요. ' + (n ? '남은 ' + (t - n) : t) + '마리는 ' + span((t - n) * min) + '쯤 걸려요.' + tail;
  }

  function render() {
    const on = !!S.get('goal.on'), t = target(), n = cur();
    const badge = $('count-badge');
    badge.classList.toggle('has-goal', on);
    badge.classList.toggle('is-done', on && done);
    badge.title = on ? '오늘의 목표: 친구 ' + t + '마리' + (done ? ' (성공)' : '') : '오늘의 목표 정하기';
    $('goal-of').hidden = !on;
    $('goal-num').textContent = t;
    $('goal-ico').setAttribute('href', on && done ? '#i-check' : '#i-flag');
    $('goal-fill').style.transform = 'scaleX(' + (on ? clamp(n / t, 0, 1).toFixed(3) : 0) + ')';

    $('goal-target').textContent = t;
    document.querySelectorAll('[data-goal-target]').forEach((el) => {
      const v = Number(el.dataset.goalTarget);
      el.setAttribute('aria-pressed', String(v === t));
      el.disabled = v > ceil();
    });
    $('goal-eta').textContent = eta();
    const reward = cleanReward(S.get('goal.reward'));
    if (document.activeElement !== $('goal-reward')) $('goal-reward').value = reward;
    document.querySelectorAll('[data-goal-reward]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.goalReward === reward)));
  }

  /* 목표를 바꿨을 때: 이미 넘은 수로 정하면 축하 없이 '성공'으로만 둔다(갑자기 팡파르가 울리지 않게) */
  function sync() {
    const key = [S.get('goal.on'), target(), S.get('count.mode')].join('|');
    if (key !== seen) {
      seen = key;
      clearTimeout(achieveTimer);
      achieveTimer = 0;
      done = !!S.get('goal.on') && cur() >= target();
    }
    render();
  }

  function onCount() {
    if (S.get('goal.on') && !done && Shh.state.started && cur() >= target()) {
      done = true;
      achieveTimer = setTimeout(achieve, 1100);   // 마지막 친구가 자리에 오고 나서
    }
    render();
  }

  function hideBanner() {
    const el = $('goal-banner');
    clearTimeout(bannerTimer);
    if (el.hidden) return;
    el.classList.toggle('is-on', false);
    bannerTimer = setTimeout(() => { el.hidden = true; }, 350);
  }

  function achieve() {
    achieveTimer = 0;
    if (!S.get('goal.on')) return;
    const theme = Shh.theme(S.get('themeId'));
    Shh.stage.actors.forEach((a, i) => Shh.motion.celebrate(a, i * 0.05));
    if (theme && theme.confetti) Shh.weather.confetti(theme.confetti);
    const reward = cleanReward(S.get('goal.reward')).trim();
    $('goal-banner-sub').textContent = '친구 ' + target() + '마리가 모였어요';
    $('goal-banner-reward').textContent = reward;
    $('goal-banner-reward').hidden = !reward;
    const el = $('goal-banner');
    clearTimeout(bannerTimer);
    el.hidden = false;
    void el.offsetWidth;
    el.classList.toggle('is-on', true);
    bannerTimer = setTimeout(hideBanner, BANNER_SEC * 1000);
    Shh.emit('goal', { target: target(), reward });   // sfx.js: 팡파르
  }

  /* ───────── 오늘의 목표 창 ───────── */
  $('goal-targets').innerHTML = TARGETS.map((v) => '<button type="button" class="chip" data-goal-target="' + v + '">' + v + '마리</button>').join('');
  $('goal-rewards').innerHTML = REWARDS.map((r) => '<button type="button" class="chip" data-goal-reward="' + esc(r) + '">' + esc(r) + '</button>').join('');

  /* 수를 고르면 목표도 함께 켠다 */
  const setTarget = (v) => S.patch({ 'goal.target': clamp(Math.round(v), 1, ceil()), 'goal.on': true });
  document.addEventListener('click', (e) => {
    const step = e.target.closest('[data-goal-step]');
    if (step) { setTarget(target() + Number(step.dataset.goalStep)); return; }
    const pick = e.target.closest('[data-goal-target]');
    if (pick) { setTarget(Number(pick.dataset.goalTarget)); return; }
    const reward = e.target.closest('[data-goal-reward]');
    if (reward) { S.set('goal.reward', S.get('goal.reward') === reward.dataset.goalReward ? '' : reward.dataset.goalReward); return; }
    if (e.target.closest('#goal-banner')) hideBanner();
  });
  $('goal-reward').addEventListener('input', (e) => S.set('goal.reward', cleanReward(e.target.value)));
  $('goal-reward').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  Shh.on('count', onCount);
  Shh.on('settings', sync);
  Shh.on('restart', () => { clearTimeout(achieveTimer); achieveTimer = 0; done = false; hideBanner(); render(); });
  Shh.on('panel', (ev) => { if (ev.id === 'goal' && ev.open) render(); });

  sync();

  Shh.goal = {
    render,
    get done() { return done; },
    get current() { return cur(); },
    get target() { return target(); }
  };
})();
