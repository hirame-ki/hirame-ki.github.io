/* 쉿! 친구들이 와요 — motion.js
   GSAP 동작 모음 (PRD 6장). 움직임은 모두 여기서만 만든다.
   - 6-1 이동 유형: walk · hop · peek · fly · swim · burrow · float · group
   - 6-2 상황별 동작: 대기(숨쉬기·깜빡임·종별) · 놀람 · 도망 · 안도 · 축하 · 조용한 퇴장
   - 6-5 성능: 화면 이동은 div의 transform(x·y)만 바꾼다. will-change는 이동 중에만.
   - 6-6 움직임 줄이기: 이동은 0.6초 페이드, 대기는 숨쉬기만. */
(function () {
  'use strict';

  const G = window.gsap;
  if (!G) { console.error('[Shh] lib/gsap.min.js 가 없어요'); return; }
  if (window.MotionPathPlugin) G.registerPlugin(window.MotionPathPlugin);
  if (window.CustomEase) {
    G.registerPlugin(window.CustomEase);
    /* 수줍은 걸음: 천천히 나서서 조심스럽게 멈춘다 */
    window.CustomEase.create('shy', 'M0,0 C0.18,0.02 0.3,0.3 0.5,0.62 0.68,0.9 0.82,1 1,1');
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduced = () => document.body.classList.contains('reduced');
  const lite = () => document.body.classList.contains('lite');
  const done = (tl) => new Promise((resolve) => { tl.eventCallback('onComplete', resolve); });
  /* 6-5: 화면에 25마리를 넘으면 깜빡임·꼬리 동작을 절반으로 */
  const crowd = () => (Shh.stage && Shh.stage.actors.length > 25 ? 2 : 1);

  /* ───────── 뼈대 잡기: svg의 부위를 찾아 관절(회전 중심)을 정한다 (5-6) ───────── */
  function rig(svg) {
    const parts = {}, seen = {}, ol = svg.querySelector('.ol');
    /* 12-08 바깥 선 층(.ol)은 그림 전체의 복사본이라 같은 부위가 두 번 나온다(선 층, 그림 층). 둘 다 같은 동작을 받고,
       순번(__n)은 층마다 따로 센다(다리 걸음 위상). 선 층 부위는 같은 순번의 그림 부위(__twin)를 기준으로 관절을 맞춘다 */
    svg.querySelectorAll('[data-part]').forEach((el) => {
      const name = el.dataset.part, key = (ol && ol.contains(el) ? 'o:' : 'f:') + name;
      el.__n = seen[key] = seen[key] === undefined ? 0 : seen[key] + 1;
      (parts[name] = parts[name] || []).push(el);
      if (el.dataset.pivot) G.set(el, { svgOrigin: el.dataset.pivot });
      else if (name !== 'eye') G.set(el, { transformOrigin: '50% 50%' });
    });
    if (ol) Object.keys(parts).forEach((name) => {
      const fill = parts[name].filter((el) => !ol.contains(el));
      parts[name].forEach((el) => { if (ol.contains(el)) el.__twin = fill[el.__n]; });
    });
    const sp = Shh.species[svg.dataset.species];
    return {
      svg, parts,
      eyes: Array.from(svg.querySelectorAll('.eye-in')),
      /* 부품 인형 친구(puppet.js, 12-09): 부위 움직임을 매 장면 고치고(fine), 큰 머리는 고개 동작을 줄인다(amp) */
      fine: !!(sp && sp.puppet), amp: (sp && sp.headAmp) || 1,
      speed: rnd(0.85, 1.15),          // 6-2: 같은 종이라도 ±15% 다르게
      tweens: [], calls: [], frozen: false, dead: false
    };
  }

  const keep = (r, tween) => { r.tweens.push(tween); return tween; };
  /* 친구 그림 전체를 계속 움직이는 동작(둥실·흔들·빙글·뿌)은 그 그림을 따로 띄워 GPU가 옮기게 한다:
     펜 선이 든 그림을 매 장면 다시 그리지 않도록(12-03 성능). 안쪽 지느러미·숨쉬기는 그 작은 판 안에서만 다시 그린다 */
  const own = (r) => { r.svg.style.willChange = 'transform'; return r.svg; };
  function later(r, sec, fn) {
    const c = G.delayedCall(sec, fn);
    r.calls.push(c);
    if (r.calls.length > 24) r.calls = r.calls.filter((x) => x.isActive());
    return c;
  }
  /* min~max초마다 fn을 부른다(시작 시점도 무작위) */
  function every(r, min, max, fn) {
    const run = () => {
      if (r.dead || r.frozen) return;
      fn();
      later(r, rnd(min, max) / r.speed * crowd(), run);
    };
    later(r, rnd(0.4, max), run);
  }
  const has = (r, name) => r.parts[name] && r.parts[name].length;

  /* 부위(그림 안쪽)를 흔드는 대기 동작도 숨쉬기처럼 한 번 넘어가는 동안 steps번만 고쳐 그린다.
     12-03 실측(제주 30마리): 쉬지 않고 흔드는 꼬리·지느러미·팔 69개가 매 장면 펜 선 그림을 다시 칠해 1080p 56fps → 끄면 60.
     from에 없는 값은 쉼 값(회전·x·y 0, 크기 1)에서 출발한다 */
  const REST = { rotation: 0, x: 0, y: 0, scaleX: 1, scaleY: 1 };
  /* 부품 인형 친구(그림 부품, 펜 선 없음)는 다시 칠해도 가벼워 몇 장 고치기 대신 매 장면 고친다(12-09) */
  const fineEl = (els) => { const e = Array.isArray(els) ? els[0] : els, s = e && e.ownerSVGElement; return !!(s && s.classList.contains('puppet')); };
  /* 단, 매 장면(60번)이면 쉬지 않는 꼬리 흔들기 같은 대기 동작이 30마리 내내 다시 칠해 1080p 47~55fps까지 떨어졌다(12-09 p5 실측)
     → 대기·짧은 동작은 1초에 30번(친구가 25마리를 넘으면 24번)까지만. 걸음은 아래 gait에서 따로 */
  const fineHz = () => (crowd() > 1 ? 24 : 30);
  function stepTo(els, from, to, steps, vars) {
    const p = { t: 0 }, keys = Object.keys(to), fine = fineEl(els);
    if (fine) steps = Math.max(steps, Math.round((vars && vars.duration || 0.4) * fineHz()));
    let last = -1;
    return G.to(p, Object.assign({ t: 1, ease: 'sine.inOut', onUpdate: () => {
      const q = Math.round(p.t * steps);
      if (q === last) return;
      last = q;
      const v = {};
      keys.forEach((k) => { const f = from[k] !== undefined ? from[k] : REST[k]; v[k] = f + (to[k] - f) * q / steps; });
      G.set(els, v);
    } }, vars));
  }
  /* 가끔 하는 짧은 동작: 대기 동작을 멈출 때(stopIdle) 함께 끊기도록 r.calls에 넣는다(오래된 것은 걸러 냄) */
  const brief = (r, tw) => { r.calls.push(tw); if (r.calls.length > 24) r.calls = r.calls.filter((x) => x.isActive()); return tw; };
  /* 머리를 크게 움직이는 동안은 숨쉬기(머리 y)를 쉰다: 둘이 번갈아 고쳐 그리면 떨려 보인다 */
  const headBusy = (r, tw) => { r.busyUntil = Math.max(r.busyUntil || 0, performance.now() + tw.totalDuration() * 1000 + 60); return brief(r, tw); };

  /* ───────── 대기 동작 (6-2) ───────── */
  const IDLE = {
    tail: (r) => has(r, 'tail') && keep(r, stepTo(r.parts.tail, { rotation: -5 }, { rotation: 7 }, 6, { duration: rnd(1.1, 1.7) / r.speed * crowd(), yoyo: true, repeat: -1 })),
    swish: (r) => has(r, 'tail') && keep(r, stepTo(r.parts.tail, { rotation: -11 }, { rotation: 11 }, 5, { duration: rnd(0.45, 0.65) / r.speed * crowd(), yoyo: true, repeat: -1 })),
    flick: (r) => has(r, 'tail') && every(r, 3, 6, () => brief(r, stepTo(r.parts.tail, {}, { rotation: 18 }, 2, { duration: 0.11, yoyo: true, repeat: 3 }))),
    ear: (r) => has(r, 'ear-r') && every(r, 2.5, 5, () => brief(r, stepTo(pick([r.parts['ear-r'], r.parts['ear-l'] || r.parts['ear-r']]), {}, { rotation: -15 }, 2, { duration: 0.09, yoyo: true, repeat: 3 }))),
    tilt: (r) => has(r, 'head') && every(r, 3, 6, () => headBusy(r, stepTo(r.parts.head, {}, { rotation: pick([-7, 6, 8]) * r.amp }, 4, { duration: 0.45, yoyo: true, repeat: 1, repeatDelay: rnd(0.5, 1.2) }))),
    peck: (r) => has(r, 'head') && every(r, 4, 7, () => headBusy(r, stepTo(r.parts.head, {}, { rotation: 24 * r.amp, y: 5 * r.amp }, 3, { duration: 0.16, yoyo: true, repeat: 3 }))),
    graze: (r) => has(r, 'head') && every(r, 6, 10, () => headBusy(r, stepTo(r.parts.head, {}, { rotation: 22 * r.amp, y: 9 * r.amp }, 5, { duration: 0.6, yoyo: true, repeat: 1, repeatDelay: rnd(0.9, 1.6) }))),
    wing: (r) => every(r, 3, 6, () => brief(r, stepTo([].concat(r.parts['wing-r'] || [], r.parts['wing-l'] || []), {}, { rotation: -20 }, 2, { duration: 0.1, yoyo: true, repeat: 5 }))),
    /* 팔 부품으로 그린 짧은 날개(부품 인형 펭귄, 12-09)를 가끔 파닥파닥: 왼쪽(arm-1)은 +, 오른쪽(arm-2)은 - 가 바깥 위 */
    flap: (r) => has(r, 'arm-1') && every(r, 3, 6, () => [['arm-1', 20], ['arm-2', -20]].forEach(([k, d]) =>
      r.parts[k] && brief(r, stepTo(r.parts[k], {}, { rotation: d }, 2, { duration: 0.1, yoyo: true, repeat: 5 })))),
    fin: (r) => has(r, 'fin') && keep(r, stepTo(r.parts.fin, { rotation: -10 }, { rotation: 14 }, 5, { duration: rnd(0.6, 0.85) / r.speed, yoyo: true, repeat: -1 })),
    puff: (r) => every(r, 5, 9, () => G.to(own(r), { scale: 1.09, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1, transformOrigin: '50% 60%' })),
    bob: (r) => keep(r, G.fromTo(own(r), { y: 3 }, { y: -4, duration: rnd(1.4, 2) / r.speed, ease: 'sine.inOut', yoyo: true, repeat: -1 })),
    sway: (r) => keep(r, G.fromTo(own(r), { rotation: -2.5 }, { rotation: 2.5, duration: rnd(1.8, 2.6) / r.speed, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 94%' })),
    /* 해파리처럼 몸을 오므렸다 펴기(숨쉬기 대신 — idle()이 몸 숨쉬기를 건너뛴다) */
    pulse: (r) => { if (!has(r, 'body')) return; G.set(r.parts.body, { transformOrigin: '50% 30%' }); keep(r, stepTo(r.parts.body, { scaleX: 1, scaleY: 1 }, { scaleX: 1.07, scaleY: 0.92 }, 5, { duration: rnd(0.9, 1.2) / r.speed, yoyo: true, repeat: -1 })); },
    arms: (r) => Object.keys(r.parts).filter((k) => k.indexOf('arm') === 0).forEach((k, i) =>
      keep(r, stepTo(r.parts[k], { rotation: -6 }, { rotation: 7 }, 5, { duration: rnd(1, 1.5) / r.speed, delay: i * 0.13, yoyo: true, repeat: -1 }))),
    spin: (r) => keep(r, G.fromTo(own(r), { rotation: -7 }, { rotation: 7, duration: rnd(2.2, 3) / r.speed, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 62%' })),
    claw: (r) => has(r, 'claw') && every(r, 2.5, 5, () => brief(r, stepTo(r.parts.claw, {}, { rotation: -22 }, 2, { duration: 0.14, yoyo: true, repeat: 3 }))),
    /* 종이 인형(학생 그림 친구, 12-08): 가끔 제자리에서 콩 뛰었다가 말랑하게 내려앉는다. 그림 판을 통째로 옮겨 다시 그리지 않는다 */
    jig: (r) => every(r, 3.5, 7.5, () => brief(r, G.timeline()
      .to(own(r), { y: -12, scaleY: 1.05, scaleX: 0.96, duration: 0.17, ease: 'power2.out', transformOrigin: '50% 94%' })
      .to(r.svg, { y: 0, scaleY: 1, scaleX: 1, duration: 0.15, ease: 'power2.in' })
      .to(r.svg, { scaleY: 0.9, scaleX: 1.07, duration: 0.07, ease: 'sine.out' })
      .to(r.svg, { scaleY: 1, scaleX: 1, duration: 0.2, ease: 'back.out(3)' }))),
    /* 몸 살랑: 발밑을 축으로 아주 살짝 몸을 기울였다 폈다. 작은 친구일수록 조금 더(r.rockDeg, startIdle이 키로 정함) */
    rock: (r) => keep(r, G.fromTo(own(r), { rotation: -(r.rockDeg || 1.6) }, { rotation: r.rockDeg || 1.6, duration: rnd(2.2, 3) / r.speed, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 94%' }))
  };
  /* 쉬지 않고 이어지는 대기 동작. 이것이 하나도 없는 친구(가지에 앉은 새·선물 상자 …)는 몇 초마다 하는 동작 사이에
     숨쉬기만 남아 멈춰 보인다 → 몸 살랑(rock)을 더한다(12-08 사용자 요청 "계속해서 조금씩 움직이게"). 그림 판을 통째로 돌려 다시 그리지 않는다 */
  const STEADY = ['tail', 'swish', 'fin', 'bob', 'sway', 'pulse', 'arms', 'spin'];

  /* 숨쉬기는 아주 작게 움직여서(몸 2.5%·머리 1.4) 들이쉬는 반 번에 8번만 고쳐 그려도 눈에는 같다.
     30마리가 매 장면 펜 선 그림을 다시 그리지 않게(12-03 실측 1080p 제주 56→60fps) */
  function breathe(r, el, prop, from, to, half, yieldsToHead) {
    const p = { t: 0 }, STEPS = 8;
    let last = -1;
    keep(r, G.to(p, { t: 1, duration: half, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rnd(0, 1.5), onUpdate: () => {
      const q = Math.round(p.t * STEPS);
      if (q === last) return;
      if (yieldsToHead && r.busyUntil && performance.now() < r.busyUntil) return;   // 고개 돌리기·쪼기 동안은 쉰다
      last = q;
      G.set(el, { [prop]: from + (to - from) * q / STEPS });
    } }));
  }

  /* breathOnly: 숨쉬기만 (장면 멈춤 4-3 L3, 움직임 줄이기 6-6) */
  function idle(r, kinds, breathOnly) {
    stopIdle(r);
    r.frozen = false;
    const half = rnd(1.5, 2) / r.speed;   // 한 번 들이쉬고 내쉬는 데 3~4초
    const list = breathOnly || reduced() ? [] : (kinds || []).slice(0, lite() ? 1 : 3);   // 가벼운 모드: 종별 동작 절반
    r.busyUntil = 0;
    /* 몸을 오므렸다 펴는 친구(pulse)는 그 동작이 숨쉬기를 대신한다(둘이 번갈아 고쳐 그리면 떨려 보임) */
    if (has(r, 'body') && list.indexOf('pulse') < 0) { G.set(r.parts.body, { transformOrigin: '50% 100%' }); breathe(r, r.parts.body, 'scaleY', 1, 1.025, half); }
    if (has(r, 'head')) breathe(r, r.parts.head, 'y', 0, -1.4, half, true);
    if (breathOnly || reduced()) return;
    if (r.eyes.length) every(r, 3, 6, () => brief(r, stepTo(r.eyes, {}, { scaleY: 0.1 }, 2, { duration: 0.06, ease: 'none', yoyo: true, repeat: 1 })));   // 그림 친구는 눈 부위가 없다
    list.forEach((k) => { if (IDLE[k]) IDLE[k](r); });
    if (!list.some((k) => STEADY.indexOf(k) >= 0)) IDLE.rock(r);
  }

  function stopIdle(r) {
    r.frozen = true;
    r.tweens.forEach((t) => t.kill());
    r.calls.forEach((c) => c.kill());
    r.tweens = []; r.calls = [];
    const all = [];
    Object.keys(r.parts).forEach((k) => { if (k !== 'eye' && k !== 'shadow') all.push.apply(all, r.parts[k]); });
    G.killTweensOf(all.concat(r.eyes, [r.svg]));
    G.to(all, { rotation: 0, scaleX: 1, scaleY: 1, x: 0, y: 0, duration: 0.2, overwrite: true });
    if (r.eyes.length) G.to(r.eyes, { scaleY: 1, duration: 0.1, overwrite: true });
    G.to(r.svg, { rotation: 0, scale: 1, y: 0, duration: 0.2, overwrite: true });
  }

  /* ───────── 배우(actor) 공통 ───────── */
  const rigs = (a) => a.members.map((m) => m.rig);
  const setFace = (a, name) => a.members.forEach((m) => m.rig.svg.setAttribute('data-face', name));
  /* 몸 살랑 각도: 키 60px 새 2.6° · 200px 1.3° · 큰 친구 1.1° (끝이 1~3px쯤 움직인다) */
  const startIdle = (a, breathOnly) => rigs(a).forEach((r) => { r.rockDeg = clamp(260 / visOf(a), 1.1, 2.6); idle(r, a.sp.idle, breathOnly); });
  const haltIdle = (a) => rigs(a).forEach(stopIdle);
  function turn(a, dir) { a.dir = dir; G.set(a.flip, { scaleX: dir }); }
  const moving = (a, on) => a.el.classList.toggle('is-moving', on);   // 이동 중 표시(시험·디버그용). 판 띄우기는 늘(app.css .actor)
  /* 보이는 키(px, 1080 세계 기준). 걸음 빠르기·깡충 높이·놀라 뛰는 높이를 친구 크기에 맞춘다(12-03 크기 다양화) */
  const visOf = (a) => a.sp.sizeRatio * 1080 * (a.s || 1);
  const alarmed = () => !!Shh.state.alarm;
  function setPos(a, x, y, s) {
    a.x = x; a.y = y;
    if (s !== undefined) a.s = s;
    G.set(a.el, { x, y, scale: a.s });
    a.el.style.zIndex = Shh.stage.zOf(a);
  }
  function killActor(a) {
    G.killTweensOf([a.el, a.flip, a.body, a.bubble]);
    if (a.tl) { a.tl.kill(); a.tl = null; }
    /* 가던 길이 끊기면(놀람·도망·사라짐) 걸음·날갯짓 반복도 바로 멈춘다 — 그대로 두면 서 있는데도 다리가 계속 움직인다 */
    if (a.moveStop) { const s = a.moveStop; a.moveStop = null; s(true); }
    if (a.trail) { a.trail(); a.trail = null; }
    a.flying = false;
  }
  /* 쉬는 자세로: now면 바로, 아니면 0.12초에 걸쳐 */
  const rest = (els, props, now) => { if (!els || (Array.isArray(els) && !els.length)) return; if (now) G.set(els, props); else G.to(els, Object.assign({ duration: 0.12 }, props)); };
  const setPose = (a, name) => a.members.forEach((m) => { if (name) m.rig.svg.setAttribute('data-pose', name); else m.rig.svg.removeAttribute('data-pose'); });
  /* 움직임 자국(weather.js): 땅 위에서만 먼지, 나뭇가지·지붕·물에서는 그 자리에 맞는 것만 */
  function trailOf(a, style) {
    const ground = !(a.zone && a.zone.points) && !Shh.floats(a.sp);
    if (style === 'fly' || style === 'glide') return a.sp.glide ? 'glide' : style;
    /* 우주·하늘(air): 거품 대신 별가루, 물빛 속도선 대신 금빛 속도선 */
    if (style === 'swim' || style === 'dash') return a.sp.habitat !== 'water' ? (style === 'swim' ? 'drift' : 'zoom') : style;
    if (style === 'drift') return a.sp.habitat === 'space' ? 'drift' : null;   // 둥실 떠 옮기기: 우주에서만 별가루
    if (style === 'jet') return 'swim';                                         // 해파리 솟구침: 거품
    if (style === 'roll') return 'run';                                         // 데굴데굴 달아남: 속도선 + 모래 먼지
    if ((style === 'run' || style === 'walk') && ground) return style;
    return null;
  }
  const landDust = (a) => {
    if (a.zone && a.zone.points || Shh.floats(a.sp) || reduced() || lite()) return;
    const vis = Shh.char.basePx(a.id) * a.s * (a.sp.tall || 140) / 200;
    Shh.emit('fx', { kind: 'puff', x: a.x, y: a.y, n: 2, s: vis * 0.9, back: -(a.dir || 1) });
  };

  /* 다리·날개·꼬리처럼 그림 안쪽 부위를 흔드는 반복 동작은 한 번 넘어갈 때 steps번만 고쳐 그린다(숨쉬기와 같은 요령).
     12-03 돌아다니기로 여러 마리가 함께 걸어도, 펜 선 그림을 매 장면 다시 그리지 않게. fn(k): k = -1 ~ 1 */
  function swing(half, steps, fn, fine) {
    const p = { t: 0 };
    let last = -1;
    return G.to(p, { t: 1, duration: half, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: () => {
      const q = fine ? p.t * steps : Math.round(p.t * steps);
      if (q === last) return;
      last = q;
      fn(q / steps * 2 - 1);
    } });
  }
  const partsOf = (a, names) => { const out = []; rigs(a).forEach((r) => names.forEach((n) => { if (r.parts[n]) out.push.apply(out, r.parts[n]); })); return out; };

  /* ───────── 다리·발·날개 (12-03 사용자 요청 "날아다닐 땐 날개를 펴고, 움직일 땐 발이 움직이는 묘사도") ─────────
     다리마다 걸음 위상을 준다: 네발(kit.quad)은 대각선 짝(가까운 뒷다리+먼 앞다리 / 가까운 앞다리+먼 뒷다리)이 함께,
     두 발(새·사람 모양·앉은 동물)은 번갈아. 관절(data-pivot)에 매달린 다리는 앞뒤로 흔들고, 발만 있는 친구
     (다람쥐·고양이·펭귄 … 발 도형뿐, path 없음)는 발을 앞뒤로 민다. 둘 다 앞으로 내딛는 동안 발을 살짝 든다 */
  function legSet(a) {
    const out = [];
    /* 펜 선(path)이 없는 다리는 미끄러지듯 앞뒤로(slide) — 단, 부품 인형 다리는 그림(image)뿐이어도 관절이 있으니 돌린다 */
    const pup = !!a.sp.puppet, sl = (el) => !pup && !(el.__twin || el).querySelector('path');
    rigs(a).forEach((r) => {
      (r.parts['leg-front'] || []).forEach((el) => out.push({ el, ph: el.__n % 2 ? 0.5 : 0, slide: sl(el) }));
      (r.parts['leg-back'] || []).forEach((el) => out.push({ el, ph: el.__n % 2 ? 0 : 0.5, slide: sl(el) }));
    });
    return out;
  }
  /* 팔: 다리가 있으면 같은 쪽 다리와 엇갈려 흔들고(산타·진저브레드), 다리가 없으면 팔로 걷는다(문어).
     무언가를 든 팔(쇠똥구리 공·달토끼 절구)은 그대로. side: 깡충 뛸 때 팔을 올리는 쪽(arm-1 +, arm-2 -) */
  function armSet(a, withLegs) {
    const out = [];
    rigs(a).forEach((r) => {
      if (r.parts.hold) return;
      Object.keys(r.parts).filter((k) => /^arm-\d+$/.test(k)).forEach((k) => {
        const i = Number(k.slice(4)) - 1;
        r.parts[k].forEach((el) => out.push({ el, ph: withLegs ? (i % 2 ? 0 : 0.5) : (i % 2) * 0.5, amp: withLegs ? 14 : 12, side: i % 2 ? -1 : 1 }));
      });
      (r.parts.paw || []).forEach((el) => out.push({ el, ph: 0, amp: 8, side: -1 }));
    });
    return out;
  }
  /* 걸음 한 바퀴(두 걸음)를 steps번만 고쳐 그린다(숨쉬기와 같은 요령: 펜 선 그림을 매 장면 다시 그리지 않게).
     run: 달아날 때 — 더 크게, 더 높이. roll: 쇠똥구리 공이 1초에 도는 각도 */
  function gait(a, half, run, roll) {
    const legs = legSet(a), arms = armSet(a, legs.length > 0);
    const head = !run && (a.sp.headBob || partsOf(a, ['wing-open']).length) ? partsOf(a, ['head']) : [];   // 닭·오리처럼 걸음마다 고개를 앞뒤로
    const ball = roll ? partsOf(a, ['hold']) : [];
    if (!legs.length && !arms.length) {
      /* 다리 없이 걷는 친구(갯민숭달팽이): 몸을 늘였다 줄였다 하며 꿈틀꿈틀 */
      const inch = G.fromTo(a.body, { scaleX: 1, scaleY: 1 }, { scaleX: 1.07, scaleY: 0.94, duration: half, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 100%' });
      return (now) => { inch.kill(); rest(a.body, { scaleX: 1, scaleY: 1 }, now); };
    }
    /* legAmp(부품 인형 친구, 12-09): 다리 뿌리를 크게 돌리면 이음매가 드러나는 그림(산타 0.55·진저브레드 0.8)은 덜 흔든다 */
    const la = a.sp.legAmp || 1, amp = (run ? 30 : 19) * la, lift = run ? 7 : 5, push = run ? 10 : 8;
    /* 막 멈춘 대기 동작이 0.2초 동안 부위를 제자리로 돌리는 중이면(stopIdle) 그 되돌리기를 끊는다 — 안 그러면 첫 걸음을 덮어쓴다 */
    G.killTweensOf(legs.map((L) => L.el).concat(arms.map((A) => A.el), head, ball));
    /* 관절 없는 다리는 윗변 가운데를 축으로. 선 층 다리는 조금 더 커서(선 굵기만큼) 그림 층 다리의 윗변 가운데에 맞춘다 */
    legs.forEach((L) => {
      if (L.slide || L.el.dataset.pivot) return;
      const f = (L.el.__twin || L.el).getBBox(), b = L.el.getBBox();
      G.set(L.el, { transformOrigin: (f.x + f.width / 2 - b.x).toFixed(2) + 'px ' + (f.y - b.y).toFixed(2) + 'px' });
    });
    /* 한 바퀴를 몇 장으로: 12-03 트레이스 실측 — 30마리 중 13마리가 걸을 때 그래픽 처리(GPU)가 3초 중 2.8초 바빴다
       (걸음마다 펜 선 그림을 다시 칠함). 그래서 1초에 15장 안팎만(만화의 '두 장 찍기'쯤): 종종걸음 6장 ~ 큰 걸음 10장 */
    const fine = !!a.sp.puppet;
    /* 부품 인형 친구는 1초에 60번(매 장면), 친구가 25마리를 넘으면 30번 */
    const cyc = half * 2, N = fine ? Math.max(6, Math.round(cyc * (crowd() > 1 ? 30 : 60))) : run ? 6 : clamp(Math.round(cyc * 15), 6, 10), p = { t: 0 };
    let last = -1, turns = 0;
    const tw = G.to(p, { t: 1, duration: cyc, ease: 'none', repeat: -1, onRepeat: () => { turns++; }, onUpdate: () => {
      const q = Math.min(N - 1, Math.floor(p.t * N));
      if (q === last) return;
      last = q;
      const u = q / N;
      legs.forEach((L) => {
        const f = 2 * Math.PI * (u + L.ph), s = Math.sin(f), up = Math.max(0, Math.cos(f));
        G.set(L.el, L.slide ? { x: push * s, y: -lift * up } : { rotation: -amp * s, y: -lift * 0.6 * up });
      });
      arms.forEach((A) => G.set(A.el, { rotation: (run ? 1.6 : 1) * A.amp * Math.sin(2 * Math.PI * (u + A.ph)) }));
      if (head.length) G.set(head, { x: 2.6 * Math.sin(4 * Math.PI * u) });
      if (ball.length) G.set(ball, { rotation: roll * cyc * (turns + u) });
    } });
    return (now) => { tw.kill(); rest(legs.map((L) => L.el).concat(arms.map((A) => A.el), head), { rotation: 0, x: 0, y: 0 }, now); };
  }

  /* 걸음: 몸이 걸음마다 통통, 다리가 앞뒤로. half: 한 걸음 초 — 큰 친구는 느긋하게 성큼, 작은 친구는 종종.
     펭귄·오리(waddle)는 걸음마다 몸을 좌우로 뒤뚱 */
  function stepCycle(a, half, run, roll) {
    const t = half || 0.2;
    const bob = Math.max(1.5, visOf(a) * 0.03) / (a.s || 1);
    const tl = G.timeline({ repeat: -1 });
    tl.to(a.body, { y: -bob, duration: t, ease: 'sine.out' }).to(a.body, { y: 0, duration: t, ease: 'sine.in' });
    const wad = a.sp.waddle && !run ? G.fromTo(a.body, { rotation: -5 }, { rotation: 5, duration: t, ease: 'sine.inOut', yoyo: true, repeat: -1 }) : null;
    const legs = gait(a, t, run, roll);
    return (now) => { tl.kill(); if (wad) wad.kill(); legs(now); rest(a.body, wad ? { y: 0, rotation: 0 } : { y: 0 }, now); };
  }

  /* 깡충 한 번의 다리 모양: push 박차기 → tuck 공중에서 접기(팔은 번쩍) → reach 내려앉으며 뻗기 → rest */
  function hopPoser(a) {
    const legs = legSet(a), arms = armSet(a, legs.length > 0);
    if (!legs.length && !arms.length) return null;
    G.killTweensOf(legs.map((L) => L.el).concat(arms.map((A) => A.el)));
    const P = { push: [24, -6, 0, 8], tuck: [-8, 2, -5, -26], reach: [-18, 6, -2, -12], rest: [0, 0, 0, 0] };
    return (name) => {
      const p = P[name];
      legs.forEach((L) => G.set(L.el, L.slide ? { x: p[1] * (L.ph ? 0.75 : 1), y: p[2] } : { rotation: p[0] * (L.ph ? 0.8 : 1) * (a.sp.legAmp || 1), y: p[2] * 0.6 }));
      arms.forEach((A) => G.set(A.el, { rotation: -p[3] * A.side }));
    };
  }

  /* 날갯짓 (12-03): 새(kit.bird)는 접은 날개를 숨기고 펼친 날개 한 쌍을 꺼내(data-pose="fly") 위로 활짝 ↔ 아래로 내려친다.
     옆에서 본 날갯짓이라 날개가 위아래로 뒤집히며(scaleY) 가운데서 얇아진다. 다리는 몸 뒤로 접는다.
     까치 떼처럼 처음부터 펼친 날개는 그대로 위아래로, 펭귄 같은 짧은 날개는 파닥파닥 */
  const flapHalf = (a) => clamp(0.085 + visOf(a) / 1600, 0.1, 0.17);   // 작은 새는 빠르게, 큰 새는 느긋하게
  function flapCycle(a, t) {
    /* soar(12-08 독수리): 큰 날개를 편 채 느긋하게 얕게 친다. 놀라 달아날 때(t)는 다른 새처럼 빠르게 */
    const soar = !t && a.sp.soar;
    const half = t || (soar ? 0.34 : flapHalf(a));
    const near = partsOf(a, ['wing-open']), far = partsOf(a, ['wing-back']);
    if (near.length && a.sp.puppet) {
      /* 그림 날개(부품 인형 친구, 12-09): 날개 편 그림 한 벌로 바꿔 끼우고(.wo), 두 날개를 어깨를 축으로 위아래로 크게 돌린다.
         가까운 날개는 몸 뒤쪽(왼쪽)으로 뻗어 있어 + 가 위, 먼 날개는 - 가 위. 내려칠 때는 날개가 조금 짧아 보이게(앞뒤로 눕는 느낌) */
      setPose(a, 'fly');
      G.killTweensOf(near.concat(far));
      const lean = t ? 0 : 8;
      if (lean) G.to(a.body, { rotation: lean, duration: 0.25, ease: 'sine.out' });
      /* 종마다 날개 범위 [내려침, 위]: 흰올빼미는 그림부터 날개를 높이 들어서 위로는 거의 안 올리고 크게 내려친다(위로 더 들면 날개 뿌리가 몸에서 벌어짐) */
      const fn = a.sp.flapNear || [-40, 20], ff = a.sp.flapFar || [20, -10];
      const sw = swing(half, 1, (k) => {
        const up = (k + 1) / 2, sc = 0.84 + 0.16 * up;   // 1 = 위로 활짝, 0 = 아래로 내려침
        G.set(near, { rotation: fn[0] + (fn[1] - fn[0]) * up, scaleX: sc, scaleY: sc });
        G.set(far, { rotation: ff[0] + (ff[1] - ff[0]) * up, scaleX: sc, scaleY: sc });   // 먼 날개는 몸 뒤라 반만(뿌리가 몸에서 떨어지지 않게)
      }, true);
      return (now) => { sw.kill(); G.set(near.concat(far), { rotation: 0, scaleX: 1, scaleY: 1 }); if (lean) rest(a.body, { rotation: 0 }, now); setPose(a, null); };
    }
    if (near.length) {
      setPose(a, 'fly');
      const legs = partsOf(a, ['leg-front', 'leg-back']);
      G.killTweensOf(near.concat(far, legs));
      G.set(legs, { rotation: 40, y: -2 });
      const lean = t ? 0 : 10;   // 날아갈 땐 몸을 앞으로 기울인다(달아나며 파닥일 땐 달리기 숙임을 그대로)
      if (lean) G.to(a.body, { rotation: lean, duration: 0.25, ease: 'sine.out' });
      /* 위: 등 뒤로 비스듬히 활짝(가까운 날개 -32°, 먼 날개는 더 뒤로 -52° → 두 장이 부채처럼) ↔ 아래: 뒤집혀 몸 아래 뒤쪽으로 */
      const sw = swing(half, soar ? 4 : 3, (k) => {
        const up = soar ? 0.62 + 0.38 * (k + 1) / 2 : (k + 1) / 2;   // 1 = 위로 활짝, 0 = 아래로 내려침
        G.set(near, { scaleY: -0.7 + 1.7 * up, rotation: 30 - 62 * up });
        G.set(far, { scaleY: -0.7 + 1.7 * up, rotation: 40 - 92 * up });
      });
      return (now) => { sw.kill(); G.set(near.concat(far), { scaleY: 1, rotation: 0 }); rest(legs, { rotation: 0, y: 0 }, now); if (lean) rest(a.body, { rotation: 0 }, now); setPose(a, null); };
    }
    const wl = partsOf(a, ['wing-l']), wr = partsOf(a, ['wing-r']), wings = wl.concat(wr);
    if (!wings.length) return () => {};
    G.killTweensOf(wings);
    if (a.sp.move === 'group' || a.sp.move === 'fly') {
      const sw = swing(half, 4, (k) => G.set(wings, { scaleY: -0.55 + 1.55 * (k + 1) / 2 }));
      return (now) => { sw.kill(); rest(wings, { scaleY: 1 }, now); };
    }
    const sw = swing(half, 4, (k) => G.set(wings, { rotation: -11 - 23 * k }));   // 12° ↔ -34°
    return (now) => { sw.kill(); rest(wings, { rotation: 0 }, now); };
  }
  /* 활공(하늘다람쥐): 날개막을 옆으로 넓게 펴고 네 발을 쭉 뻗는다. 몸은 살짝 앞으로 숙인다 */
  function glidePose(a) {
    if (a.sp.puppet) {   /* 그림 친구(12-09): 날개막을 편 그림 한 벌(.wo)로 바꿔 끼운다 */
      setPose(a, 'fly');
      G.to(a.body, { rotation: 8, duration: 0.25, ease: 'sine.out' });
      return (now) => { rest(a.body, { rotation: 0 }, now); setPose(a, null); };
    }
    const cape = partsOf(a, ['tail']), back = partsOf(a, ['leg-back']), front = partsOf(a, ['leg-front']), paws = partsOf(a, ['paw']);
    G.killTweensOf(cape.concat(back, front, paws));
    /* 날개막 묶음의 관절(꼬리 밑동)이 아니라 몸 가운데(94, 160)를 기준으로 넓힌다 */
    cape.forEach((el) => { const pv = (el.dataset.pivot || '94 160').split(' ').map(Number); G.set(el, { rotation: 0, scaleX: 1.34, scaleY: 0.8, x: -0.34 * (94 - pv[0]), y: 0.2 * (160 - pv[1]) }); });
    G.set(back, { x: -38, y: -4 });   // 네 발을 날개막 모서리까지 쭉
    G.set(front, { x: 36, y: -6 });
    G.set(paws, { rotation: -62, x: 6 });
    G.to(a.body, { rotation: 8, duration: 0.25, ease: 'sine.out' });
    return (now) => { G.set(cape.concat(back, front, paws), { scaleX: 1, scaleY: 1, x: 0, y: 0, rotation: 0 }); rest(a.body, { rotation: 0 }, now); };
  }
  /* 헤엄: 몸을 좌우로, 꼬리를 흔들고, 지느러미(바다거북은 앞발)로 노를 젓는다 */
  function wiggleCycle(a, t) {
    const half = t || 0.28, tails = partsOf(a, ['tail']), fins = partsOf(a, ['fin']);
    G.killTweensOf(tails.concat(fins));
    const body = G.fromTo(a.body, { rotation: -4 }, { rotation: 4, duration: half, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    const sw = tails.length || fins.length ? swing(half * 0.7, 3, (k) => { if (tails.length) G.set(tails, { rotation: 16 * k }); if (fins.length) G.set(fins, { rotation: -20 * k }); }) : null;
    return (now) => { body.kill(); if (sw) sw.kill(); rest(a.body, { rotation: 0 }, now); rest(tails.concat(fins), { rotation: 0 }, now); };
  }
  /* 착지할 때 말랑 눌림 */
  const squash = (tl, a, at) => tl.to(a.body, { scaleY: 0.86, scaleX: 1.1, duration: 0.07, ease: 'sine.out', transformOrigin: '50% 100%' }, at)
    .to(a.body, { scaleY: 1, scaleX: 1, duration: 0.16, ease: 'back.out(3)', transformOrigin: '50% 100%' }, '>');

  /* 한 곳에서 다른 곳으로. style: walk · run · hop · fly · glide · swim · dash · drift · creep · roll · jet
     opt: dur · ease · lift · via · fast(깡충 도망) · trail(자국을 바꿀 때) */
  function travel(a, to, style, opt) {
    opt = opt || {};
    const from = { x: a.x, y: a.y };
    const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 4) turn(a, dx > 0 ? 1 : -1);
    const tl = G.timeline();
    let stop = null;
    moving(a, true);
    const pos = { x: from.x, y: from.y };
    const apply = () => { a.x = pos.x; a.y = pos.y; G.set(a.el, { x: pos.x, y: pos.y }); a.el.style.zIndex = Shh.stage.zOf(a); };
    if (a.trail) a.trail();
    const ts = opt.trail !== undefined ? opt.trail : trailOf(a, style);
    a.trail = ts && Shh.weather && Shh.weather.trail ? Shh.weather.trail(a, ts) : null;
    const vis = visOf(a), s = a.s || 1;

    if (style === 'hop') {
      /* 한 번에 몸 길이쯤: 큰 친구(달토끼)는 성큼 높이, 작은 친구(병아리)는 종종 낮게 */
      const stride = Math.max(55, vis * (opt.fast ? 1.5 : 1.05));
      const n = clamp(Math.round(dist / stride), opt.fast ? 3 : 2, 12), t = opt.fast ? 0.24 : clamp(0.3 + vis / 900, 0.32, 0.5);
      const hgt = clamp(vis * (opt.fast ? 0.32 : 0.42), 12, 80) / s;
      const pose = hopPoser(a), wings = opt.flap ? flapCycle(a, 0.1) : null;   // 다리: 박차고·접고·뻗고 / 병아리는 달아날 때 날개도 파닥
      for (let i = 0; i < n; i++) {
        const at = i * (t + (opt.fast ? 0.02 : 0.1));
        tl.to(pos, { x: from.x + dx * (i + 1) / n, y: from.y + dy * (i + 1) / n, duration: t, ease: 'none', onUpdate: apply }, at)
          .to(a.body, { y: -hgt, duration: t / 2, ease: 'power1.out' }, at)
          .to(a.body, { y: 0, duration: t / 2, ease: 'power1.in' }, at + t / 2);
        if (pose) tl.call(pose, ['push'], at).call(pose, ['tuck'], at + t * 0.25).call(pose, ['reach'], at + t * 0.7).call(pose, ['rest'], at + t + 0.03);
        squash(tl, a, at + t);
        tl.call(landDust, [a], at + t);
      }
      stop = (now) => { if (pose) pose('rest'); if (wings) wings(now); };
    } else if (style === 'fly' || style === 'glide') {
      const dur = opt.dur || clamp(dist / 300, 1.5, 3.6);
      const lift = opt.lift === undefined ? -clamp(dist * 0.28, 60, 260) : opt.lift;
      stop = a.sp.glide ? glidePose(a) : flapCycle(a);
      /* opt.via: 하늘을 돌아오는 길(가끔 날아오르기). 가는 쪽이 바뀌면 몸도 돌린다 */
      const path = opt.via ? opt.via.concat([{ x: to.x, y: to.y }]) : [{ x: from.x + dx * 0.35, y: from.y + dy * 0.35 + lift }, { x: from.x + dx * 0.75, y: from.y + dy * 0.8 + lift * 0.5 }, { x: to.x, y: to.y }];
      let lastX = from.x;
      const fly = opt.via ? () => { const vx = pos.x - lastX; lastX = pos.x; if (Math.abs(vx) > 0.8 && Math.sign(vx) !== a.dir) turn(a, Math.sign(vx)); apply(); } : apply;
      tl.to(pos, { duration: dur, ease: opt.ease || 'sine.inOut', onUpdate: fly, motionPath: { path, curviness: opt.via ? 1.1 : 1.3 } });
    } else if (style === 'swim' || style === 'dash') {
      const dur = opt.dur || (style === 'dash' ? clamp(dist / 900, 0.7, 1.2) : clamp(dist / (60 + vis * 0.6), 2, 7));
      const amp = style === 'dash' ? 10 : clamp(vis * 0.3, 12, 46), k = Math.max(2, Math.round(dist / 260));
      const path = [];
      for (let i = 1; i <= k; i++) path.push({ x: from.x + dx * i / k, y: from.y + dy * i / k + (i < k ? (i % 2 ? -amp : amp) : 0) });
      stop = wiggleCycle(a, style === 'dash' ? 0.12 : 0.3);
      tl.to(pos, { duration: dur, ease: style === 'dash' ? 'power2.in' : 'sine.inOut', onUpdate: apply, motionPath: { path, curviness: 1.4 } });
    } else if (style === 'drift') {
      /* 둥실둥실 떠서 옮겨 가기(해파리·눈송이·종·별·행성): 몸은 흔들지 않고 느긋한 물결 길로 */
      const dur = opt.dur || clamp(dist / (40 + vis * 0.15), 2.6, 9);
      const amp = clamp(vis * 0.18, 10, 40), k = Math.max(2, Math.round(dist / 220));
      const path = [];
      for (let i = 1; i <= k; i++) path.push({ x: from.x + dx * i / k, y: from.y + dy * i / k + (i < k ? (i % 2 ? -amp : amp) : 0) });
      tl.to(pos, { duration: dur, ease: 'sine.inOut', onUpdate: apply, motionPath: { path, curviness: 1.5 } });
    } else if (style === 'creep') {
      /* 엉금엉금(불가사리·성게): 아주 느리게, 몸을 살짝 기우뚱거리며 */
      const dur = opt.dur || clamp(dist / 26, 2.5, 8);
      const wob = G.fromTo(a.body, { rotation: -4 }, { rotation: 4, duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      stop = (now) => { wob.kill(); rest(a.body, { rotation: 0 }, now); };
      tl.to(pos, { x: to.x, y: to.y, duration: dur, ease: 'sine.inOut', onUpdate: apply });
    } else if (style === 'roll') {
      /* 데굴데굴: 몸 둘레만큼씩 구르며 쌩 (flip 안이라 가는 쪽으로 구른다) */
      const dur = opt.dur || clamp(dist / 650, 0.8, 1.5);
      const turns = dist / (Math.PI * Math.max(30, vis * 0.85));
      tl.to(pos, { x: to.x, y: to.y, duration: dur, ease: opt.ease || 'power2.in', onUpdate: apply });
      tl.to(a.body, { rotation: 360 * turns, duration: dur, ease: opt.ease || 'power2.in', transformOrigin: '50% 62%' }, 0);
      stop = () => G.set(a.body, { rotation: 0 });
    } else if (style === 'jet') {
      /* 해파리 솟구침: 갓을 오므렸다 펴며 위로 쭉쭉 세 번 */
      const n = 3, seg = 0.42;
      for (let i = 0; i < n; i++) {
        const at = i * seg;
        tl.to(a.body, { scaleY: 0.78, scaleX: 1.14, duration: 0.12, ease: 'sine.out' }, at)
          .to(a.body, { scaleY: 1.1, scaleX: 0.9, duration: 0.14, ease: 'sine.in' }, at + 0.12)
          .to(pos, { x: from.x + dx * (i + 1) / n, y: from.y + dy * (i + 1) / n, duration: seg, ease: 'power2.out', onUpdate: apply }, at + 0.1);
      }
      stop = (now) => rest(a.body, { scaleX: 1, scaleY: 1 }, now);
    } else {
      /* 걷기·달리기: 빠르기는 키에 맞춘다(기린은 성큼성큼 빠르게, 미어캣은 종종). 달릴 때는 몸을 앞으로 숙인다.
         새는 달아날 때 날개를 펴고 파닥이며 뛴다(opt.flap). 쇠똥구리는 걸은 거리만큼 공을 굴린다 */
      const run = style === 'run';
      const speed = run ? Math.max(900, vis * 5) : 38 + vis * 0.38;
      const dur = opt.dur || (run ? clamp(dist / speed, 0.75, 1.3) : clamp(dist / speed, 1.4, 9));
      const roll = a.sp.rollBall ? (dist / dur) / (s * Shh.char.basePx(a.id) / 200) / 27 * 57.3 : 0;
      const legs = stepCycle(a, run ? clamp(0.05 + vis / 3000, 0.06, 0.13) : clamp(0.13 + vis / 1000, 0.16, 0.42), run, roll);
      const wings = opt.flap ? flapCycle(a, 0.09) : null;
      if (run) G.to(a.body, { rotation: 7, duration: 0.15 });
      stop = (now) => { legs(now); if (wings) wings(now); if (run) rest(a.body, { rotation: 0 }, now); };
      tl.to(pos, { x: to.x, y: to.y, duration: dur, ease: run ? 'power2.in' : (opt.ease || 'shy'), onUpdate: apply });
    }
    /* 원근(A7): 앞뒤로 움직이면 크기도 함께 바뀐다 */
    if (to.s !== undefined && Math.abs(to.s - a.s) > 0.005) {
      const sc = { s: a.s };
      tl.to(sc, { s: to.s, duration: tl.duration(), ease: 'none', onUpdate: () => { a.s = sc.s; G.set(a.el, { scale: sc.s }); } }, 0);
    }
    a.tl = tl;
    a.moveStop = stop;   // 길이 끊기면 killActor가 부른다
    return done(tl).then(() => { if (a.moveStop === stop) a.moveStop = null; if (stop) stop(); if (a.trail) { a.trail(); a.trail = null; } moving(a, false); a.x = to.x; a.y = to.y; a.px = Shh.char.basePx(a.id) * a.s; });
  }

  const fadeIn = (a, at) => { setPos(a, at.x, at.y); return done(G.timeline().fromTo(a.el, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'sine.out' })); };
  const fadeOut = (a) => done(G.timeline().to(a.el, { opacity: 0, duration: 0.6, ease: 'sine.in' }));
  const wait = (sec) => new Promise((resolve) => G.delayedCall(sec, resolve));

  /* 두리번: 좌우를 한 번씩 살핀다 */
  async function lookAround(a) {
    const d = a.dir;
    await wait(0.25); turn(a, -d);
    await wait(0.45); turn(a, d);
    await wait(0.3);
  }

  /* ───────── 등장 (6-1) ─────────
     plan = { style, from, to, peek?: { at, out } }
     peek(가끔·아주 귀해요): 덤불·바위·화면 끝 뒤에서 머리만 빼꼼 → 두리번 → 1초 멈춤 → 나옴 */
  async function enter(a, plan) {
    a.state = 'entering';
    G.set(a.el, { opacity: 1 });
    if (reduced()) { await fadeIn(a, plan.to); return settle(a); }

    if (plan.peek) {
      setPos(a, plan.peek.at.x, plan.peek.at.y, plan.peek.s);
      turn(a, plan.to.x >= plan.peek.at.x ? 1 : -1);
      a.tl = G.timeline().to(a.el, { x: plan.peek.out.x, y: plan.peek.out.y, duration: 0.5, ease: 'back.out(1.6)' });
      await done(a.tl);
      a.x = plan.peek.out.x; a.y = plan.peek.out.y;
      await lookAround(a);
      await wait(1);
      if (a.state !== 'entering') return;
      await travel(a, plan.to, plan.style === 'burrow' || plan.style === 'float' ? 'walk' : plan.style);
    } else if (plan.style === 'burrow') {
      setPos(a, plan.to.x, plan.to.y);
      Shh.emit('fx', { kind: 'dust', x: plan.to.x, y: plan.to.y, n: 5 });
      a.tl = G.timeline().fromTo(a.body, { scaleY: 0 }, { scaleY: 1.1, duration: 0.3, ease: 'power2.out', transformOrigin: '50% 100%' })
        .to(a.body, { scaleY: 1, duration: 0.18, ease: 'sine.inOut', transformOrigin: '50% 100%' });
      await done(a.tl);
    } else if (plan.style === 'float') {
      setPos(a, plan.to.x, plan.to.y + 30);
      a.tl = G.timeline().fromTo(a.el, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'sine.out' }).to(a.el, { y: plan.to.y, duration: 1.4, ease: 'sine.out' }, 0);
      Shh.emit('fx', { kind: 'spark', x: plan.to.x, y: plan.to.y - 60 * a.s, n: 4 });
      await done(a.tl);
      a.y = plan.to.y;
    } else {
      setPos(a, plan.from.x, plan.from.y, plan.from.s);
      await travel(a, plan.to, plan.style);
    }
    if (a.state !== 'entering') return;
    if (plan.style === 'walk') await lookAround(a);   // 걸어 들어와 멈춘 뒤 두리번
    return settle(a);
  }
  function settle(a) {
    if (a.state !== 'entering' && a.state !== 'calm') return;
    a.state = 'idle';
    a.roaming = false;
    setFace(a, 'base');
    startIdle(a);
    /* 시끄러운(경고) 동안 막 내려앉거나 걸어 들어온 친구도 같이 놀란다 */
    if (alarmed()) startle(a, Shh.store.get('tooLoud') === 'freeze');
  }

  /* 깜짝 선: '!' 말풍선 둘레로 짧은 선이 튀어 나간다(weather.js 'shock') */
  const shock = (a) => {
    const s = a.s || 1;
    Shh.emit('fx', { kind: 'shock', x: a.x + a.dir * a.anchor[0] * s, y: a.y + (a.anchor[1] - 33) * s, s });
  };

  /* ───────── 놀람 (6-2 · 12-03 경고): 펄쩍 뛰었다 털썩 + 놀란 눈 + '!'가 두근두근 → 파르르 떨며 굳음 ─────────
     12-03 사용자 요청 "소리가 커지면 깜짝 놀라는 모습으로, 더 커지지 말라는 경고처럼": 뛰는 높이는 키에 맞추고,
     말풍선 둘레에 깜짝 선, 말풍선은 계속 두근거린다(빨간 '!'는 CSS body[data-alarm]) */
  function startle(a, breathing) {
    if (a.state === 'gone' || a.state === 'fleeing' || a.state === 'leaving' || a.flying) return;
    killActor(a);
    moving(a, false);
    haltIdle(a);
    a.state = 'startled';
    a.roaming = false;
    setFace(a, 'surprise');
    G.set(a.body, { scaleX: 1, scaleY: 1, rotation: 0, x: 0, y: 0 });
    const vis = visOf(a), s = a.s || 1;
    const tl = G.timeline();
    G.set(a.bubble, { x: a.dir * a.anchor[0], y: a.anchor[1] });
    if (!reduced()) {
      a.el.classList.add('is-alarm');   // 떠는 동안 '!' 말풍선 판도 따로 띄운다(몸 판은 늘 따로)
      const jump = clamp(vis * 0.2, 9, 44) / s;
      tl.to(a.body, { y: -jump, scaleY: 1.1, scaleX: 0.93, duration: 0.15, ease: 'power2.out' })
        .to(a.body, { y: 0, scaleY: 1, scaleX: 1, duration: 0.15, ease: 'power2.in' })
        .to(a.body, { scaleY: 0.9, scaleX: 1.08, duration: 0.06, ease: 'sine.out' })
        .to(a.body, { scaleY: 1, scaleX: 1, duration: 0.2, ease: 'back.out(3)' });
      shock(a);
    }
    tl.fromTo(a.bubble, { scale: 0, opacity: 1 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' }, 0.05);
    if (breathing) tl.call(() => startIdle(a, true));                    // 장면 멈춤: 숨쉬기만
    else if (!reduced()) {
      tl.to(a.bubble, { scale: 1.16, duration: 0.32, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 0.4);                       // '!' 두근두근
      tl.to(a.body, { x: clamp(vis * 0.012, 1, 3.2) / s, duration: 0.06, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 0.6);   // 굳어서 파르르
    }
    a.tl = tl;
  }

  /* ───────── 도망 (6-2 · 12-03): 깜짝! 펄쩍 → 가는 쪽으로 돌아 웅크렸다 → 화면 밖으로 쌩 ─────────
     12-03 사용자 요청 "놀라서 화면 밖으로 뛰어가거나 날아가거나 달아나는 모션". exit = stage.fleeExit(a):
     run 달리기(몸 숙이고 다리 빠르게 + 속도선·먼지) · hop 깡충깡충 · fly 날아오름 · dash 쏜살같이 · jet 솟구침 · roll 데굴데굴.
     '!' 말풍선은 달아나는 머리 위에 그대로 달고 간다. 움직임 줄이기에서는 제자리에서 옅어지기만 */
  async function flee(a, exit) {
    if (a.state === 'gone' || a.state === 'fleeing') return;
    killActor(a);
    haltIdle(a);
    a.state = 'fleeing';
    a.roaming = false;
    G.set(a.body, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 });
    if (reduced()) { G.to(a.bubble, { scale: 0, duration: 0.12 }); await fadeOut(a); return; }
    a.el.classList.add('is-alarm');
    setFace(a, 'surprise');
    const to = exit.to || { x: a.x, y: a.y, s: a.s };
    const dir = Math.abs(to.x - a.x) > 4 ? (to.x > a.x ? 1 : -1) : a.dir;
    const vis = visOf(a), s = a.s || 1;
    turn(a, dir);
    G.set(a.bubble, { x: dir * a.anchor[0], y: a.anchor[1] });
    G.fromTo(a.bubble, { scale: 0.6, opacity: 1 }, { scale: 1.2, duration: 0.18, ease: 'back.out(3)' });
    shock(a);
    /* 깜짝! 펄쩍 뛰었다가 → 웅크려 힘을 모은다 */
    a.tl = G.timeline()
      .to(a.body, { y: -clamp(vis * 0.28, 12, 56) / s, scaleY: 1.13, scaleX: 0.9, duration: 0.17, ease: 'power2.out' })
      .to(a.body, { y: 0, scaleY: 1, scaleX: 1, duration: 0.15, ease: 'power2.in' })
      .to(a.body, { scaleY: 0.8, scaleX: 1.14, duration: 0.11, ease: 'sine.out' });
    await done(a.tl);
    if (a.state !== 'fleeing') return;
    G.to(a.body, { scaleY: 1, scaleX: 1, duration: 0.1 });
    /* 박차고 나가는 발밑 먼지(땅 친구만) */
    const kick = (n) => { if (!Shh.floats(a.sp) && !(a.zone && a.zone.points)) Shh.emit('fx', { kind: 'puff', x: a.x - dir * vis * 0.2, y: a.y, n, s: vis, back: -dir }); };
    if (exit.style === 'fly') {
      await travel(a, to, 'fly', { dur: 1.15, lift: -50, ease: 'power2.in' });
    } else if (exit.style === 'dash') {
      Shh.emit('fx', { kind: a.sp.habitat === 'water' ? 'bubble' : 'twinkle', x: a.x, y: a.y - vis * 0.5, n: 6, s: vis });
      await travel(a, to, 'dash');
    } else if (exit.style === 'jet') {
      Shh.emit('fx', { kind: 'bubble', x: a.x, y: a.y - vis * 0.3, n: 6 });
      await travel(a, to, 'jet');
    } else if (exit.style === 'roll') {
      kick(2);
      await travel(a, to, 'roll');
    } else if (exit.style === 'hop') {
      kick(3);
      await travel(a, to, 'hop', { fast: true, trail: 'run', flap: true });
    } else {
      kick(4);
      await travel(a, to, 'run', { flap: true });   // 닭·타조·펭귄은 날개를 파닥이며 뛴다(날개 없는 친구는 그대로)
    }
  }

  /* ───────── 안도 (6-2): 눈 감고 '휴~', 작은 하트 하나, 평소 대기로 (0.8초) ───────── */
  function relief(a) {
    if (a.state !== 'startled' && a.state !== 'calm') return;
    killActor(a);
    haltIdle(a);
    a.el.classList.remove('is-alarm');
    G.set(a.body, { x: 0 });
    G.to(a.bubble, { scale: 0, duration: 0.15 });
    setFace(a, 'relief');
    a.state = 'calm';
    Shh.emit('fx', { kind: 'heart', x: a.x + 18 * a.s, y: a.y - a.px * 0.86, n: 1 });
    const tl = G.timeline();
    if (!reduced()) tl.to(a.body, { scaleY: 0.95, duration: 0.3, ease: 'sine.out', transformOrigin: '50% 100%' }).to(a.body, { scaleY: 1, duration: 0.5, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    else tl.to({}, { duration: 0.8 });
    tl.call(() => settle(a));
    a.tl = tl;
  }

  /* ───────── 축하 (6-2): 제자리 폴짝 2회 ───────── */
  function celebrate(a, delay) {
    /* 돌아다니던 친구도 그 자리에 서서 함께 축하한다(날아가는 새는 내려앉은 뒤) */
    if (a.state === 'entering' && a.roaming && !reduced()) { killActor(a); moving(a, false); a.state = 'idle'; a.roaming = false; startIdle(a); }
    if (a.state !== 'idle' || reduced()) return;
    setFace(a, 'happy');
    const tl = G.timeline({ delay: delay || 0 });
    for (let i = 0; i < 2; i++) {
      tl.to(a.body, { y: -30 * a.s, duration: 0.2, ease: 'power2.out' }).to(a.body, { y: 0, duration: 0.2, ease: 'power2.in' });
      squash(tl, a, '>');
    }
    tl.call(() => { if (a.state === 'idle') setFace(a, 'base'); }, null, '+=0.6');
  }

  /* ───────── 조용한 퇴장 (6-2): 인사하듯 흔들 → 천천히 걸어 나감 (2~3초) ───────── */
  async function leave(a, exit) {
    if (a.state === 'gone' || a.state === 'leaving' || a.state === 'fleeing') return;
    killActor(a);
    haltIdle(a);
    a.state = 'leaving';
    a.roaming = false;
    a.el.classList.remove('is-alarm');
    G.to(a.bubble, { scale: 0, duration: 0.12 });
    G.set(a.body, { x: 0 });
    setFace(a, 'happy');
    if (reduced()) { await fadeOut(a); return; }
    await done(G.timeline().to(a.body, { rotation: -7, duration: 0.18, ease: 'sine.inOut', transformOrigin: '50% 100%' })
      .to(a.body, { rotation: 7, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: 2, transformOrigin: '50% 100%' })
      .to(a.body, { rotation: 0, duration: 0.15 }));
    setFace(a, 'base');
    const style = exit.style === 'fly' ? 'fly' : (exit.style === 'swim' ? 'swim' : (exit.style === 'hop' ? 'hop' : 'walk'));
    if (exit.style === 'burrow' || exit.style === 'sink') { await fadeOut(a); return; }
    await Promise.race([travel(a, exit.to, style, { dur: style === 'walk' ? clamp(Math.abs(exit.to.x - a.x) / 320, 2, 3) : undefined, ease: 'sine.in' }), wait(3.4)]);
  }

  /* ───────── 가끔 하는 행동 (6-2, 20~40초마다 한 번) ───────── */
  function sometimes(a, kind, to) {
    if (a.state !== 'idle' || reduced()) return;
    if (kind === 'shift' && to) {   // 짧게 자리 옮기기
      haltIdle(a);
      a.state = 'entering';
      const sw = Shh.swims(a.sp) ? 'swim' : (a.sp.move === 'fly' || a.sp.move === 'group' ? 'fly' : (a.sp.move === 'hop' ? 'hop' : 'walk'));
      travel(a, to, sw, { dur: sw === 'swim' ? 2 : undefined }).then(() => settle(a));
    } else if (kind === 'flight' && to) {   // 새: 가끔 날아올라 하늘을 돌고 다른 가지에 앉는다(12-03)
      haltIdle(a);
      a.state = 'entering';
      const tr = travel(a, to, a.sp.glide ? 'glide' : 'fly', { via: to.via, dur: to.dur, ease: 'sine.inOut' });
      a.flying = true;
      /* 12-09: 땅에 내려앉거나(stage.landing) 가지로 돌아가면 사는 자리(zone)도 바뀐다 — 땅에선 콩콩 돌아다니고 먼지가 난다 */
      tr.then(() => { a.flying = false; if (to.zone) a.zone = to.zone; settle(a); });
    } else if (kind === 'yawn') {   // 하품
      setFace(a, 'surprise');
      G.timeline().to(a.body, { scaleY: 1.05, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1, transformOrigin: '50% 100%' })
        .call(() => { if (a.state === 'idle') setFace(a, 'relief'); }, null, 0.55)
        .call(() => { if (a.state === 'idle') setFace(a, 'base'); }, null, 1.5);
    } else if (kind === 'stretch') {   // 기지개
      setFace(a, 'happy');
      G.timeline().to(a.body, { scaleY: 1.08, scaleX: 0.95, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 1, transformOrigin: '50% 100%' })
        .call(() => { if (a.state === 'idle') setFace(a, 'base'); });
    } else if (kind === 'look' && to) {   // 가까운 친구 쪽으로 고개 돌리기
      const d = a.dir;
      turn(a, to.x >= a.x ? 1 : -1);
      G.delayedCall(rnd(1.5, 2.5), () => { if (a.state === 'idle') turn(a, d); });
    }
  }

  /* ───────── 돌아다니기 (12-03 사용자 요청 "멀뚱멀뚱하지 않게, 잠깐 멈추는 건 좋지만 가만히만 있지 않게") ─────────
     서식지 안의 다른 자리(stage.roam)로 옮겨 가서 잠깐 쉰다. 쉬는 시간과 한꺼번에 움직이는 수는 spawner가 정한다.
     걷기·깡충(땅) · 헤엄(물) · 둥실(해파리·눈송이·별·행성) · 엉금엉금(불가사리·성게) · 쏙 뿅(미어캣) · 날기(별똥별·로켓·까치 떼) */
  function roamStyle(a) {
    const sp = a.sp;
    if (a.home && a.zone !== a.home) return 'hop';   // 땅에 내려온 새(12-09)는 콩콩
    if (sp.roam) return sp.roam;
    if (sp.move === 'burrow') return sp.habitat === 'floor' ? 'creep' : 'pop';
    if (sp.habitat === 'water') return sp.move === 'float' ? 'drift' : (sp.move === 'walk' ? 'walk' : 'swim');
    if (Shh.floats(sp)) return sp.move === 'fly' || sp.move === 'group' ? 'fly' : 'drift';
    return sp.move === 'hop' ? 'hop' : 'walk';
  }
  function roam(a, to) {
    if (a.state !== 'idle' || reduced() || !to) return false;
    const style = roamStyle(a);
    const keepIdle = style === 'drift';   // 떠다니는 친구는 둥실·빙글 대기 동작을 그대로 두고 옮겨 간다
    if (!keepIdle) haltIdle(a);
    setFace(a, 'base');   // 하품하다(눈 감은 채) 걸어가지 않게
    a.state = 'entering';
    a.roaming = true;
    const end = () => {
      if (a.state !== 'entering' || !a.roaming) return;
      if (keepIdle && !alarmed()) { a.state = 'idle'; a.roaming = false; return; }
      settle(a);
    };
    if (style === 'pop') popTo(a, to).then(end);
    else travel(a, to, style, style === 'fly' ? { lift: -clamp(Math.hypot(to.x - a.x, to.y - a.y) * 0.2, 40, 160) } : null).then(end);
    return true;
  }
  /* 쏙 들어갔다가 다른 자리에서 뿅 (미어캣·눈사람이 아닌 굴 친구) */
  async function popTo(a, to) {
    Shh.emit('fx', { kind: 'dust', x: a.x, y: a.y, n: 4 });
    a.tl = G.timeline().to(a.body, { scaleY: 0, duration: 0.26, ease: 'power2.in', transformOrigin: '50% 100%' });
    await done(a.tl);
    if (a.state !== 'entering') return;
    setPos(a, to.x, to.y, to.s);
    a.px = Shh.char.basePx(a.id) * a.s;
    a.tl = G.timeline().to({}, { duration: rnd(0.5, 1.1) });
    await done(a.tl);
    if (a.state !== 'entering') return;
    Shh.emit('fx', { kind: 'dust', x: to.x, y: to.y, n: 5 });
    a.tl = G.timeline().fromTo(a.body, { scaleY: 0 }, { scaleY: 1.1, duration: 0.3, ease: 'power2.out', transformOrigin: '50% 100%' })
      .to(a.body, { scaleY: 1, duration: 0.18, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    await done(a.tl);
  }

  /* ───────── 배경의 상시 움직임 (6-3) ─────────
     data-drift="초"  구름: 왼쪽 → 오른쪽으로 가로지름
     data-sway="초,각도"  풀·나뭇잎 흔들림      data-twinkle="초"  물빛·별 반짝임
     data-bob="초,px"  둥실      data-rise="초"  굴뚝 연기      data-flock="초"  먼 새 떼 */
  function scene(root) {
    const tw = [];
    if (reduced() || lite()) return tw;   // 6-5 가벼운 모드: 배경 움직임을 모두 끈다
    const each = (attr, fn) => root.querySelectorAll('[' + attr + ']').forEach((el) => fn(el, el.getAttribute(attr).split(',').map(Number)));
    /* 떼어 낸 조각(div.lift, stage.js)은 상자를 data-box로 들고 있다. div 자리 = 그림 자리라 옮기는 값은 예전과 같다 */
    const boxOf = (el) => { const b = el.dataset.box; if (!b) return el.getBBox(); const v = b.split(',').map(Number); return { x: v[0], y: v[1], width: v[2], height: v[3] }; };
    each('data-drift', (el, v) => {
      const box = boxOf(el), span = 1920 + box.width + 80;
      tw.push(G.fromTo(el, { x: -(box.x + box.width + 40) }, { x: 1920 - box.x + 40, duration: v[0], ease: 'none', repeat: -1 }).progress((box.x + box.width + 40) / span));
    });
    each('data-flock', (el, v) => {
      const box = boxOf(el);
      tw.push(G.fromTo(el, { x: -(box.x + box.width + 60), y: 0 }, { x: 1920 - box.x + 60, y: -40, duration: 26, ease: 'none', repeat: -1, repeatDelay: v[0] || 70, delay: rnd(8, 30) }));
    });
    /* 흔들기 축: 조각은 data-org(div 안 px), SVG 그대로면 data-pivot(세계 좌표) 또는 아래 가운데 */
    const origin = (el) => el.dataset.org ? { transformOrigin: el.dataset.org } : el.dataset.pivot ? { svgOrigin: el.dataset.pivot } : { transformOrigin: '50% 100%' };
    each('data-sway', (el, v) => tw.push(G.fromTo(el, { rotation: -(v[1] || 2) }, Object.assign({ rotation: v[1] || 2, duration: (v[0] || 4) * rnd(0.85, 1.15), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rnd(0, 2) }, origin(el)))));
    each('data-twinkle', (el, v) => tw.push(G.fromTo(el, { opacity: 0.25 }, { opacity: 1, duration: (v[0] || 2) * rnd(0.8, 1.2), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rnd(0, 3) })));
    each('data-bob', (el, v) => tw.push(G.fromTo(el, { y: 0 }, { y: -(v[1] || 6), duration: (v[0] || 3) * rnd(0.85, 1.15), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rnd(0, 2) })));
    each('data-rise', (el, v) => tw.push(G.fromTo(el, { y: 0, opacity: 0.7, scale: 0.7 }, { y: -90, opacity: 0, scale: 1.3, duration: v[0] || 6, ease: 'sine.out', repeat: -1, delay: rnd(0, v[0] || 6), transformOrigin: '50% 50%' })));
    return tw;
  }

  /* 탭이 숨겨지면 GSAP은 rAF와 함께 멈춘다. 돌아왔을 때 한꺼번에 따라잡지 않게 한다 (6-5) */
  G.ticker.lagSmoothing(500, 33);
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.ticker.sleep(); else G.ticker.wake(); });

  Shh.motion = { G, rig, idle, stopIdle, enter, startle, flee, relief, celebrate, leave, sometimes, roam, roamStyle, scene, travel, turn, setPos, setFace, startIdle, haltIdle, settle, killActor, wait, visOf };
})();
