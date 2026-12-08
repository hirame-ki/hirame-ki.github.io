/* 쉿! 친구들이 와요 — alarm.js
   시끄러울 때 화면 경고 (12-03 사용자 요청: "화면이 띄듯이 쿵쿵하거나 빨간 경고가 깜빡깜빡")
   - 1단계(조마조마가 이어짐, spawner WARN_AT): 가장자리가 옅은 붉은빛으로 천천히 숨 쉬고, 장면이 '쿵' 한 번.
   - 2단계(시끄러움): 붉은빛이 1초에 한 번 밝아졌다 어두워지고, 장면이 '쿵쿵' — 시끄러운 동안 3초마다 되풀이.
   - 번쩍임 규칙(PRD 11장, WCAG 2.3.1 "1초에 3번 넘게 번쩍이지 않는다"): 가장 빨라도 1초에 한 번, 부드럽게 오르내린다.
   - 흔들리는 것은 장면(#quake: 배경·친구·날씨)뿐이고 버튼·표지판·타이머는 그대로다. 소리는 내지 않는다(sfx.js, 11장).
   - 움직임 줄이기: 흔들림·깜빡임 없이 붉은 가장자리만 가만히. 설정 「시끄러울 때」에서 끌 수 있다(warnFx).
   PRD 2장 "빨간 경고등 없이"와 다르지만, 사용자가 12-03에 넣기로 했다. */
(function () {
  'use strict';

  const G = Shh.motion.G, S = Shh.store;
  const $ = (id) => document.getElementById(id);
  const reduced = () => document.body.classList.contains('reduced');
  const on = () => S.get('warnFx') !== false;

  let level = 0;       // 지금 보여 주는 단계
  let beat = null;     // 2단계 '쿵쿵' 되풀이

  /* 쿵: 장면이 아래로 툭 내려앉았다가 통 튀어 오른다.
     움직이는 동안은 살짝 키워 둬서(가운데 기준) 화면 가장자리에 빈틈이 보이지 않게 한다 */
  function thump(power, delay) {
    const el = $('quake');
    if (!el || reduced()) return;
    const d = 12 * power, grow = 1 + d * 2.6 / 1080;
    G.timeline({ delay: delay || 0 })
      .to(el, { y: d, scale: grow, duration: 0.07, ease: 'power2.in', transformOrigin: '50% 50%' })
      .to(el, { y: 0, duration: 0.4, ease: 'back.out(2.6)' })
      .to(el, { scale: 1, duration: 0.25, ease: 'sine.inOut' });
  }
  const doubleThump = () => { thump(1); thump(0.75, 0.3); };

  /* 붉은 가장자리: lo~hi 사이를 half초에 한 번씩 오르내린다(1초 3번 미만).
     켜져 있는 동안은 판을 따로 띄워(will-change) GPU가 밝기만 바꾸게 한다 — 12-03 실측: 안 띄우면 화면 전체 그림자를
     매 장면 다시 칠해 4K 시끄러움+날씨가 20~33fps(기준 30) */
  function glow(lo, hi, half) {
    const el = $('warn-glow');
    if (!el) return;
    G.killTweensOf(el);
    el.style.willChange = 'opacity';
    if (reduced()) { G.to(el, { opacity: hi * 0.7, duration: 0.6, ease: 'sine.out' }); return; }
    G.timeline()
      .to(el, { opacity: hi, duration: 0.35, ease: 'sine.out' })
      .to(el, { opacity: lo, duration: half, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  function show(next) {
    if (!on()) next = 0;
    if (next === level) return;
    const prev = level;
    level = next;
    if (beat) { beat.kill(); beat = null; }
    document.body.dataset.alarm = String(next);   // CSS: 친구들 '!'가 붉어진다
    if (!next) {
      delete document.body.dataset.alarm;
      const el = $('warn-glow');
      if (el) { G.killTweensOf(el); G.to(el, { opacity: 0, duration: reduced() ? 0.4 : 0.8, ease: 'sine.inOut', onComplete: () => { el.style.willChange = ''; } }); }
      return;
    }
    if (next === 1) {
      glow(0.14, 0.42, 0.9);
      if (prev < 1) thump(0.5);
      return;
    }
    glow(0.32, 0.88, 0.5);
    doubleThump();
    const loop = () => { if (level !== 2) return; doubleThump(); beat = G.delayedCall(3, loop); };
    beat = G.delayedCall(3, loop);
  }

  Shh.on('alarm', (lv) => show(lv || 0));
  /* 설정에서 끄고 켜면 바로 맞춘다 */
  Shh.on('settings', (ev) => { if (ev && (ev.path === 'warnFx' || ev.path === '*')) { const want = Shh.state.alarm || 0; level = -1; show(want); } });

  Shh.alarm = { get level() { return level; }, thump: doubleThump };
})();
