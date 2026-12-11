/* 쉿! 친구들이 와요 — splash.js
   시작할 때 이 앱이 무엇인지 6~7초 모션 그래픽으로 알려 준다 (12-11 사용자 요청: 「웹을 시작할 때 이 웹의 특징을 알릴 수 있는 모션 그래픽 5~7초」).
   ① 로고·이름 → ② 조용하면 친구들이 놀러 와요(소리 막대 초록) → ③ 떠들면 깜짝 놀라 도망가요(빨강)
   → ④ 그린 그림을 찍으면 친구가 돼요(사진 → 오려 내기 → 이름표) → ⑤ 집중 타이머 · 배경 6가지 · 녹음 안 함 → 앱(시작 안내)으로.
   - 아무 곳이나 누르거나 아무 키나 누르면 건너뛴다. 설정 > 화면 「시작할 때 소개 보기」로 끌 수 있다.
   - 움직임 줄이기(설정 「켜기」, 또는 「자동」 + 기기 설정)일 때, 주소에 ?nosplash가 있을 때(시험 도구)는 나오지 않는다.
   - 1920×1080 판을 화면에 맞춰 줄이거나 늘린다. 흐림(blur)은 쓰지 않는다(태블릿 크롬이 꺼짐). 움직임은 transform·opacity만.
   - 친구 그림은 장면과 같은 Shh.char.svg, 아이 그림은 img/splash/(아이그림 폴더의 루돌프·고양이를 줄인 것). */
(function () {
  'use strict';
  const S = Shh.store, G = window.gsap;
  if (!G || S.get('ui.splash') === false) return;
  if (/[?&]nosplash\b/.test(location.search)) return;
  const pref = S.get('ui.reducedMotion');
  if (pref === 'on' || (pref === 'auto' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;

  /* 판: 가로 화면은 1920×1080, 세로 화면(휴대폰, 12-11)은 1080×1920. 자리는 판 px.
     FEET 발이 닿는 높이 · GROUND 땅 윗선 · XS 친구 넷의 발 자리 · KID_BOTTOM 종이 속 그림 아래 끝(css .sp-kid top + 300) */
  const PORT = innerHeight > innerWidth * 1.05;
  const L = PORT ? { W: 1080, H: 1920, FEET: 1560, GROUND: 1500, XS: [150, 375, 705, 930], KID_BOTTOM: 1360 }
    : { W: 1920, H: 1080, FEET: 925, GROUND: 872, XS: [520, 745, 1185, 1405], KID_BOTTOM: 800 };
  /* 친구 넷: 크리스마스 둘 + 다른 맵 둘(맵이 여러 개임을 보여 준다). h = 보이는 키(판 px), x = 발 자리 */
  const CAST = [
    { id: 'snowman', h: 250 },
    { id: 'penguin', h: 175 },
    { id: 'puppy', h: 165 },
    { id: 'hare', h: 175 }
  ].map((c, i) => Object.assign(c, { x: L.XS[i] })).filter((c) => Shh.species[c.id]);
  const FEET = L.FEET;
  const MID = L.W / 2;
  const KID = { src: 'img/splash/kid-reindeer.webp', w: 495, h: 420, name: '루루' };
  const BUNNY = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#58B56F"/>' +
    '<g fill="#FFF8EC" stroke="#3B2F2F" stroke-width="2.6"><ellipse cx="23" cy="18" rx="6.4" ry="13.4" transform="rotate(-14 23 18)"/><ellipse cx="41" cy="18" rx="6.4" ry="13.4" transform="rotate(14 41 18)"/></g>' +
    '<ellipse cx="23.4" cy="19.5" rx="2.7" ry="8.2" transform="rotate(-14 23.4 19.5)" fill="#F7B2C1"/><ellipse cx="40.6" cy="19.5" rx="2.7" ry="8.2" transform="rotate(14 40.6 19.5)" fill="#F7B2C1"/>' +
    '<ellipse cx="32" cy="40" rx="20.5" ry="17.5" fill="#FFF8EC" stroke="#3B2F2F" stroke-width="2.6"/>' +
    '<ellipse cx="23.6" cy="37" rx="2.8" ry="3.3" fill="#3B2F2F"/><ellipse cx="40.4" cy="37" rx="2.8" ry="3.3" fill="#3B2F2F"/>' +
    '<circle cx="24.6" cy="35.8" r="1.05" fill="#FFF"/><circle cx="41.4" cy="35.8" r="1.05" fill="#FFF"/>' +
    '<ellipse cx="18.6" cy="44" rx="3.7" ry="2.4" fill="#F59BAE" opacity=".85"/><ellipse cx="45.4" cy="44" rx="3.7" ry="2.4" fill="#F59BAE" opacity=".85"/>' +
    '<g fill="#FFD9C2" stroke="#3B2F2F" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><rect x="29.7" y="40.4" width="4.6" height="12.4" rx="2.3"/><rect x="24.4" y="48.4" width="15.2" height="10.4" rx="4.6"/>' +
    '<path d="M28.4 52.3h7.2M28.4 55.3h7.2" fill="none" stroke-width="1.5"/></g></svg>';
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const CHIPS = [
    ['<b>⏱</b>집중 타이머'],
    ['<span class="sp-sw"></span>배경 6가지 · 친구 73종'],
    ['<b>🔒</b>녹음 안 함 · 무료']
  ];

  /* ───────── 판 만들기 ───────── */
  const el = (tag, cls, html, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (par) par.appendChild(e); return e; };
  const root = el('div', 'splash' + (PORT ? ' is-port' : ''));
  root.setAttribute('aria-hidden', 'true');
  const ground = el('div', 'sp-ground', '', root);   // 땅은 화면 폭 끝까지(판 밖까지) 깐다
  const board = el('div', 'sp-board', '', root);
  const title = el('div', 'sp-title', '', board);
  const logo = el('span', 'sp-logo', BUNNY, title);
  const name = el('h2', 'sp-name', '', title);
  const NAME = '쉿! 친구들이 와요';
  const letters = [...NAME].map((ch, i) => el('span', i < 2 ? 'sp-ch sp-shh' : 'sp-ch', ch === ' ' ? '&nbsp;' : ch, name));
  const tag = el('p', 'sp-tag', '소리에 반응하는 교실 집중 화면', board);

  const cap = (cls, ico, text) => el('div', 'sp-cap ' + cls, '<span class="sp-pill"><span class="sp-ico">' + ico + '</span>' + text + '</span>', board);
  const caps = [cap('is-ok', '🤫', '조용하면 친구들이 놀러 와요'), cap('is-loud', '📢', '떠들면 깜짝 놀라 도망가요!'), cap('is-kid', '🎨', '그린 그림을 찍으면 친구가 돼요')];
  const meter = el('div', 'sp-meter', '<i class="sp-mic">' + MIC + '</i><div class="sp-track"><i class="sp-fill"></i><i class="sp-line"></i></div><b class="sp-num">0</b>', board);
  const fill = meter.querySelector('.sp-fill'), num = meter.querySelector('.sp-num');

  const actors = CAST.map((c) => {
    const sp = Shh.species[c.id];
    const size = c.h * 200 / (sp.tall || 180);
    const a = el('div', 'sp-actor', Shh.char.svg(c.id) + '<span class="sp-bang">!</span>', board);
    a.style.width = a.style.height = size.toFixed(1) + 'px';
    a.style.left = (c.x - size / 2).toFixed(1) + 'px';
    a.style.top = (FEET - size * 0.95).toFixed(1) + 'px';
    const bang = a.querySelector('.sp-bang');
    bang.style.top = (size * (0.95 - (sp.tall || 180) / 200) - 70).toFixed(1) + 'px';
    return Object.assign({ a, bang, size }, c);
  });

  const paper = el('div', 'sp-paper', '<img alt="" src="' + KID.src + '">', board);
  const finder = el('div', 'sp-finder', '<i></i><i></i><i></i><i></i><span>찰칵!</span>', board);
  const kid = el('div', 'sp-kid', '<img alt="" src="' + KID.src + '"><div class="sp-kidtag"><span>' + KID.name + '</span></div>', board);
  const KID_LAND = FEET - L.KID_BOTTOM;   // 종이 속 그림 아래 끝에서 땅까지
  const chips = el('div', 'sp-chips', CHIPS.map((c) => '<span class="sp-chip">' + c[0] + '</span>').join(''), board);
  const chipEls = [...chips.children];
  const sw = chips.querySelector('.sp-sw');
  if (sw && Shh.stage && Shh.stage.swatch && Shh.themeOrder) sw.innerHTML = Shh.themeOrder.slice(0, 6).map((id) => '<i>' + Shh.stage.swatch(id) + '</i>').join('');
  const glow = el('div', 'sp-glow', '', board);
  const flash = el('div', 'sp-flash', '', board);
  const skip = el('p', 'sp-skip', '누르면 건너뛰어요', board);
  document.body.appendChild(root);

  /* 판을 화면에 맞춘다(넘치지 않게, 가운데) */
  function fit() {
    const k = Math.min(innerWidth / L.W, innerHeight / L.H), ox = (innerWidth - L.W * k) / 2, oy = (innerHeight - L.H * k) / 2;
    board.style.transform = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px) scale(' + k.toFixed(5) + ')';
    ground.style.top = (oy + L.GROUND * k).toFixed(1) + 'px';
  }
  fit();
  addEventListener('resize', fit);

  /* ───────── 처음 모습 ───────── */
  G.set([logo, ...letters, tag, ...caps, meter, paper, finder, kid, ...chipEls, glow, flash, skip], { opacity: 0 });
  G.set(actors.map((x) => x.a), { opacity: 0 });
  G.set(actors.map((x) => x.bang), { scale: 0, opacity: 0 });
  G.set(kid.querySelector('.sp-kidtag'), { scale: 0, opacity: 0 });
  G.set(kid, { transformOrigin: '50% 100%' });
  G.set(fill, { scaleX: 0.14 });

  /* ───────── 장면 ───────── */
  const lv = { v: 12 };
  const zone = (v) => (v >= 50 ? 'is-loud' : v >= 35 ? 'is-warn' : 'is-ok');
  const showLv = () => {
    fill.style.transform = 'scaleX(' + (lv.v / 100).toFixed(3) + ')';
    const z = zone(lv.v);
    if (meter.dataset.z !== z) { meter.dataset.z = z; meter.className = 'sp-meter ' + z; }
    num.textContent = Math.round(lv.v);
  };
  const tl = G.timeline({ paused: true, defaults: { ease: 'power2.out' } });
  /* ① 로고·이름 */
  tl.fromTo(logo, { scale: 0.2, rotation: -25, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.55, ease: 'back.out(2.2)' }, 0.08)
    .fromTo(letters, { y: 46, scale: 0.6, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.4)', stagger: 0.035 }, 0.22)
    .fromTo(tag, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }, 0.62)
    .to(skip, { opacity: 0.75, duration: 0.4 }, 0.8);

  /* ② 조용하면 친구들이 놀러 와요 */
  const A = 1.0;
  tl.fromTo(caps[0], { y: 30, scale: 0.7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2)' }, A)
    .fromTo(meter, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }, A + 0.05)
    .to(lv, { v: 18, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 1, onUpdate: showLv }, A + 0.1);
  actors.forEach((x, i) => {
    const t = A + 0.2 + i * 0.24, fromX = x.x < MID ? -260 : 260;
    tl.set(x.a, { opacity: 1 }, t)
      .fromTo(x.a, { x: fromX, y: -40 }, { x: 0, duration: 0.42, ease: 'power1.out' }, t)
      .fromTo(x.a, { y: -40 }, { keyframes: [{ y: -150, duration: 0.2, ease: 'power2.out' }, { y: 0, duration: 0.22, ease: 'power2.in' }] }, t)
      .fromTo(x.a, { scaleY: 1, scaleX: 1 }, { keyframes: [{ scaleY: 0.82, scaleX: 1.12, duration: 0.08 }, { scaleY: 1, scaleX: 1, duration: 0.18, ease: 'back.out(3)' }], transformOrigin: '50% 95%' }, t + 0.42);
  });

  /* ③ 떠들면 깜짝 놀라 도망가요 */
  const B = 2.5;
  tl.to(caps[0], { y: -24, opacity: 0, duration: 0.18, ease: 'power1.in' }, B)
    .fromTo(caps[1], { y: 30, scale: 0.7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, B + 0.06)
    .to(lv, { v: 88, duration: 0.32, ease: 'power2.out', onUpdate: showLv }, B)
    .to(glow, { opacity: 1, duration: 0.3 }, B + 0.1)
    .fromTo(meter, { x: 0 }, { keyframes: [{ x: -12, duration: 0.05 }, { x: 11, duration: 0.06 }, { x: -8, duration: 0.06 }, { x: 6, duration: 0.06 }, { x: 0, duration: 0.06 }] }, B + 0.25)
    .to(name, { keyframes: [{ rotation: -1.5, duration: 0.06 }, { rotation: 1.5, duration: 0.08 }, { rotation: 0, duration: 0.08 }] }, B + 0.25);
  actors.forEach((x, i) => {
    const dir = x.x < MID ? -1 : 1;
    tl.to(x.bang, { scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(3)' }, B + 0.2 + i * 0.03)
      .to(x.a, { keyframes: [{ y: -50, duration: 0.14, ease: 'power2.out' }, { y: 0, duration: 0.14, ease: 'power2.in' }] }, B + 0.2 + i * 0.03)
      .to(x.a, { x: dir * 1100, duration: 0.55, ease: 'power2.in' }, B + 0.55 + i * 0.07)
      .to(x.bang, { opacity: 0, duration: 0.15 }, B + 0.95 + i * 0.07);
  });
  tl.to(glow, { opacity: 0, duration: 0.35 }, B + 1.0)
    .to(meter, { y: 20, opacity: 0, duration: 0.25, ease: 'power1.in' }, B + 1.0)
    .to(lv, { v: 14, duration: 0.3, onUpdate: showLv }, B + 1.0);

  /* ④ 그린 그림을 찍으면 친구가 돼요 */
  const C = 3.7;
  tl.to(caps[1], { y: -24, opacity: 0, duration: 0.18, ease: 'power1.in' }, C)
    .fromTo(caps[2], { y: 30, scale: 0.7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, C + 0.06)
    .fromTo(paper, { x: 620, rotation: 12, opacity: 0 }, { x: 0, rotation: -4, opacity: 1, duration: 0.38, ease: 'power3.out' }, C + 0.05)
    .fromTo(finder, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out' }, C + 0.42)
    .to(flash, { keyframes: [{ opacity: 0.9, duration: 0.05 }, { opacity: 0, duration: 0.3, ease: 'power1.out' }] }, C + 0.7)
    .fromTo(finder.querySelector('span'), { scale: 0.4 }, { scale: 1, duration: 0.25, ease: 'back.out(3)' }, C + 0.7)
    .to(finder, { opacity: 0, duration: 0.2 }, C + 1.0)
    .set(kid, { opacity: 1 }, C + 0.82)
    .to(paper, { scale: 0.92, y: 40, opacity: 0, duration: 0.3, ease: 'power1.in' }, C + 0.85)
    /* 종이에서 그림만 떨어져 나와 땅으로 깡충 */
    .fromTo(kid, { x: 0, y: 0, scale: 1, rotation: -4 }, { keyframes: [{ y: -90, scale: 1.06, rotation: 4, duration: 0.22, ease: 'power2.out' }, { y: KID_LAND, scale: 0.86, rotation: 0, duration: 0.3, ease: 'power2.in' }] }, C + 0.88)
    .to(kid, { keyframes: [{ scaleY: 0.74, scaleX: 0.95, duration: 0.07 }, { scaleY: 0.86, scaleX: 0.86, duration: 0.16, ease: 'back.out(3)' }] }, C + 1.4)
    .to(kid.querySelector('.sp-kidtag'), { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(3)' }, C + 1.45);

  /* ⑤ 집중 타이머 · 배경 6가지 · 녹음 안 함 + 친구들이 다시 모여 폴짝 */
  const D = 5.2;
  tl.to(caps[2], { y: -24, opacity: 0, duration: 0.18, ease: 'power1.in' }, D)
    .fromTo(chipEls, { y: 30, scale: 0.6, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.32, ease: 'back.out(2.2)', stagger: 0.12 }, D + 0.05);
  actors.forEach((x, i) => {
    const dir = x.x < MID ? -1 : 1, t = D + 0.1 + i * 0.08;
    tl.set(x.bang, { opacity: 0 }, t)
      .fromTo(x.a, { x: dir * 700 }, { x: 0, duration: 0.42, ease: 'power2.out' }, t)
      .fromTo(x.a, { y: 0 }, { keyframes: [{ y: -110, duration: 0.2, ease: 'power2.out' }, { y: 0, duration: 0.22, ease: 'power2.in' }] }, t);
  });
  const jump = [logo, ...actors.map((x) => x.a)];
  tl.to(jump, { keyframes: [{ y: -60, duration: 0.18, ease: 'power2.out' }, { y: 0, duration: 0.2, ease: 'power2.in' }], stagger: 0.03 }, D + 0.85)
    .to(kid, { keyframes: [{ y: KID_LAND - 60, duration: 0.18, ease: 'power2.out' }, { y: KID_LAND, duration: 0.2, ease: 'power2.in' }] }, D + 0.85)
    .to(letters, { keyframes: [{ y: -14, duration: 0.15 }, { y: 0, duration: 0.18 }], stagger: 0.02 }, D + 0.85);
  /* 앱으로 */
  const END = D + 1.25;
  tl.to(root, { opacity: 0, duration: 0.45, ease: 'power1.in' }, END)
    .call(done, null, END + 0.47);

  /* ───────── 시작 · 건너뛰기 · 끝 ───────── */
  let over = false;
  function done() {
    if (over) return;
    over = true;
    tl.kill();
    removeEventListener('resize', fit);
    removeEventListener('keydown', onKey, true);
    root.remove();
    Shh.emit('splash-done');
  }
  function skipNow() {
    if (over) return;
    tl.pause();
    G.to(root, { opacity: 0, duration: 0.25, ease: 'power1.in', onComplete: done });
    setTimeout(done, 400);   // 화면 갱신이 멈춘 창(가려진 탭 등)에서도 반드시 걷힌다
  }
  function onKey(e) {
    if (over) return;
    e.preventDefault();
    e.stopImmediatePropagation();   // 소개가 떠 있는 동안 누른 키(스페이스·F·S…)가 앱 단축키로 넘어가지 않게
    skipNow();
  }
  root.addEventListener('pointerdown', (e) => { e.preventDefault(); skipNow(); });
  addEventListener('keydown', onKey, true);

  /* 글꼴(Jua)과 친구·아이 그림을 기다렸다가(길어도 0.9초) 시작한다. 기다리는 동안엔 크림색 바탕과 땅만 보인다 */
  G.set(board, { opacity: 0 });
  const imgs = CAST.map((c) => 'img/puppet/' + c.id + '.webp').concat([KID.src]).map((src) => new Promise((res) => { const im = new Image(); im.onload = im.onerror = res; im.src = src; }));
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load('100px Jua', NAME).catch(() => {}) : Promise.resolve();
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  Promise.race([Promise.all([fontReady].concat(imgs)), wait(900)]).then(() => {
    if (over) return;
    G.set(board, { opacity: 1 });
    tl.play(0);
  });
  Shh.splash = { skip: skipNow, get playing() { return !over; }, timeline: tl };
})();
