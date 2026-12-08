/* 쉿! 친구들이 와요 — weather.js
   날씨 덮개 + 알갱이 캔버스 (PRD 4-3 L1·L4, 6-3, 11장)
   - 시끄러울 때: 덮이기 1.2초, 걷히기 1.5초. 연출은 '흐려짐'까지만(번개·괴물·경고음 없음).
   - 알갱이(빗줄기·먼지·별가루·꽃가루)는 캔버스 한 장에서 최대 150개.
   - 덮개는 미리 그린 반투명 도형을 움직이는 방식(SVG 필터 없음).
   - 테마별: 안개 · 소나기 · 흐린 물 · 모래바람(사파리) · 눈보라(크리스마스) · 지지직 별빛(우주, 3-1).
   - 움직임 줄이기: 정지된 색조 변화만, 꽃가루 끔. 가벼운 모드: 알갱이 끔. */
(function () {
  'use strict';

  const W = 1920, H = 1080, MAX = 150;
  const G = Shh.motion.G;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const reduced = () => document.body.classList.contains('reduced');
  const lite = () => document.body.classList.contains('lite');

  /* 구름 한 덩이: 타원 몇 개를 겹친다.
     덩이마다 따로 떼어 둔다(6-5): 한 장의 큰 그림 안에서 움직이면 매 프레임 화면 전체를 다시 그리게 된다 */
  const puff = (cx, cy, s, fill, o) => '<div class="w-blob" style="left:' + Math.round(cx - 260 * s) + 'px;top:' + Math.round(cy - 90 * s) + 'px;width:' + Math.round(520 * s) + 'px;height:' + Math.round(160 * s) + 'px;opacity:' + o + '">' +
    '<svg viewBox="-260 -90 520 160" aria-hidden="true">' +
    [[0, 0, 190, 70], [-130, 18, 120, 52], [130, 14, 130, 56], [-40, -34, 110, 56], [70, -30, 96, 50]].map((e) =>
      '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '" fill="' + fill + '"/>').join('') + '</svg></div>';

  /* 테마별 날씨 (3-1). rain: 덮개와 함께 내리는 알갱이, rate: 1초에 몇 개 */
  const KINDS = {
    fog: {
      tint: ['#F1F5F1', 0.42],
      blobs: () => [[260, 420, 1.5], [980, 330, 1.9], [1640, 470, 1.6], [560, 720, 2.1], [1380, 800, 2.2], [120, 880, 1.7], [1820, 700, 1.5]].map((b) => puff(b[0], b[1], b[2], '#FFFDF8', 0.5)).join(''),
      from: (i) => ({ x: i % 2 ? 520 : -520, y: 0 }), rain: null
    },
    shower: {
      tint: ['#64748A', 0.24],
      blobs: () => [[200, 40, 1.9], [640, 10, 2.2], [1100, 50, 2.1], [1560, 16, 2.3], [1880, 70, 1.7], [900, 130, 1.5]].map((b, i) => puff(b[0], b[1], b[2], i % 2 ? '#7A8695' : '#8B96A4', 0.94)).join(''),
      from: () => ({ x: 0, y: -330 }), rain: 'rain'
    },
    murk: {
      tint: ['#CFE0D0', 0.5],
      blobs: () => [[300, 300, 1.8], [1100, 240, 2.2], [1700, 420, 1.7], [620, 640, 2.2], [1420, 760, 2.4], [160, 860, 1.8]].map((b) => puff(b[0], b[1], b[2], '#E8F0DE', 0.4)).join(''),
      from: (i) => ({ x: i % 2 ? 380 : -380, y: 60 }), rain: 'mote'
    },
    /* 사파리: 누런 모래바람이 한쪽에서 불어와 모래알이 옆으로 날린다 */
    sand: {
      tint: ['#E2B877', 0.3],
      blobs: () => [[220, 520, 1.9], [900, 430, 2.2], [1600, 560, 1.9], [520, 820, 2.3], [1300, 860, 2.4], [1820, 300, 1.5], [120, 240, 1.6]].map((b, i) => puff(b[0], b[1], b[2], i % 2 ? '#E9CC96' : '#F1DCAE', 0.55)).join(''),
      from: () => ({ x: -760, y: 30 }), rain: 'grit', rate: 46
    },
    /* 크리스마스: 눈보라. 하얀 구름이 덮이고 눈이 비스듬히 쏟아진다 */
    blizzard: {
      tint: ['#E6EEF7', 0.42],
      blobs: () => [[240, 120, 2], [760, 60, 2.3], [1300, 110, 2.2], [1800, 70, 2], [520, 520, 2.1], [1500, 600, 2.3], [140, 860, 1.8], [1060, 880, 2.2]].map((b, i) => puff(b[0], b[1], b[2], i % 2 ? '#F7FAFD' : '#E3EBF4', 0.62)).join(''),
      from: (i) => ({ x: 600, y: i % 2 ? -260 : -120 }), rain: 'snow', rate: 30
    },
    /* 달토끼 우주: 별빛이 지지직 흐려진다 — 어두운 성운이 덮이고 가는 잡음 줄이 깜빡인다 */
    static: {
      tint: ['#1B1D44', 0.4],
      blobs: () => [[280, 300, 2], [1000, 220, 2.3], [1680, 380, 2], [600, 700, 2.2], [1400, 760, 2.4], [160, 900, 1.8]].map((b, i) => puff(b[0], b[1], b[2], i % 2 ? '#2D2A5E' : '#3A3472', 0.5)).join(''),
      from: (i) => ({ x: i % 2 ? 420 : -420, y: 0 }), rain: 'static', rate: 40
    }
  };

  let host = null, canvas = null, ctx = null;
  let kind = null, active = false, drift = [];
  let parts = [], ticking = false, rainAcc = 0;

  function build(next) {
    if (!host || kind === next) return;
    kind = next;
    const k = KINDS[kind] || KINDS.fog;
    drift.forEach((t) => t.kill());
    drift = [];
    host.innerHTML = '<div class="w-tint" style="background:' + k.tint[0] + ';opacity:' + k.tint[1] + '"></div>' + k.blobs();
    G.set(host, { opacity: 0 });
    active = false;
  }

  /* 덮기(1.2초) · 걷기(1.5초) */
  function set(on) {
    if (!host) return;
    if (!kind) build((Shh.theme(Shh.store.get('themeId')) || {}).weather || 'fog');
    if (on === active) return;
    active = on;
    const k = KINDS[kind] || KINDS.fog;
    const blobs = Array.from(host.querySelectorAll('.w-blob'));
    drift.forEach((t) => t.kill());
    drift = [];
    G.killTweensOf([host].concat(blobs));
    if (on) {
      G.to(host, { opacity: 1, duration: reduced() ? 0.6 : 1.2, ease: 'sine.out' });
      if (reduced()) { G.set(blobs, { x: 0, y: 0 }); return; }
      blobs.forEach((b, i) => {
        const f = k.from(i);
        G.fromTo(b, { x: f.x, y: f.y }, { x: 0, y: 0, duration: 1.2, ease: 'power2.out', delay: i * 0.04 });
        drift.push(G.to(b, { x: (i % 2 ? -1 : 1) * rnd(24, 60), duration: rnd(5, 8), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.3 }));
      });
      tick();
    } else {
      G.to(host, { opacity: 0, duration: reduced() ? 0.6 : 1.5, ease: 'sine.inOut' });
      if (reduced()) return;
      blobs.forEach((b, i) => { const f = k.from(i); G.to(b, { x: f.x * 0.6, y: f.y * 0.6, duration: 1.5, ease: 'power1.in' }); });
    }
  }

  /* ───────── 알갱이 ───────── */
  const LEAF = ['#E26D5A', '#F2C14E', '#8DB36B', '#D98A4B'];
  const PETAL = ['#FFC4D0', '#FFE1E8', '#F9A8B8', '#FFF3D6'];
  const BLOOM = ['#F6C744', '#FFE08A', '#F29A3D', '#FFF3C4'];   // 사파리: 아카시아 노란 꽃송이
  function make(type, x, y, s, back) {
    const v = Shh.stage.view;
    switch (type) {
      case 'rain': return { type, x: rnd(v.x0 - 60, v.x1 + 200), y: v.y0 - 30, vx: -150, vy: rnd(1000, 1250), life: 1.3, max: 1.3 };
      case 'mote': return { type, x: rnd(v.x0, v.x1), y: rnd(v.y0, v.y1), vx: rnd(-26, 26), vy: rnd(-14, 14), life: 4, max: 4, size: rnd(2.5, 5) };
      case 'dust': return { type, x: x + rnd(-14, 14), y: y - rnd(0, 8), vx: rnd(-70, 70), vy: rnd(-90, -30), life: 0.6, max: 0.6, size: rnd(6, 11), color: dustColor() };
      case 'grit': return { type, x: v.x0 - rnd(10, 80), y: rnd(v.y0, v.y1), vx: rnd(760, 980), vy: rnd(-40, 50), life: 2.6, max: 2.6, size: rnd(7, 15), color: pick(['#C99A55', '#E2BE7F', '#B98A4A']) };
      case 'snow': return { type, x: rnd(v.x0 - 400, v.x1), y: v.y0 - rnd(10, 60), vx: rnd(110, 200), vy: rnd(230, 330), rot: rnd(0, 6.3), life: 5, max: 5, size: rnd(3, 6.5) };
      case 'static': return { type, x: rnd(v.x0, v.x1), y: rnd(v.y0, v.y1), vx: 0, vy: 0, life: rnd(0.18, 0.4), max: 0.4, size: rnd(18, 70), color: pick(['#FFFDF8', '#C9D6FF', '#9AA6E0']) };
      /* 우주 친구가 지나간 자리의 별가루 */
      case 'twinkle': { const k = Math.min(1.5, Math.max(0.6, (s || 90) / 90)); return { type, x: x + rnd(-8, 8) * k, y: y + rnd(-8, 8) * k, vx: (back || 0) * rnd(6, 20) + rnd(-10, 10), vy: rnd(-14, 14), life: rnd(0.55, 0.85), max: 0.85, size: rnd(4, 7) * k, color: pick(['#FFE9A8', '#FFFDF8', '#C9D6FF']) }; }
      /* 발밑 먼지(움직임 자국): s = 그 친구 키(px). 뒤쪽 위로 천천히 퍼지며 옅어진다 */
      case 'puff': { const k = Math.min(1.5, Math.max(0.6, (s || 90) / 90)); return { type, x: x + rnd(-6, 6) * k, y: y - rnd(0, 4) * k, vx: (back || 0) * rnd(14, 44) + rnd(-10, 10), vy: rnd(-30, -10), life: rnd(0.5, 0.75), max: 0.75, size: rnd(6, 9) * k, color: dustColor(), spin: rnd(0, 6.3) }; }
      case 'spark': return { type, x: x + rnd(-36, 36), y: y + rnd(-30, 30), vx: rnd(-80, 80), vy: rnd(-130, 20), g: 160, life: 0.8, max: 0.8, size: rnd(5, 9), color: pick(['#F2C14E', '#FFE9A8', '#FFFDF8']) };
      case 'bubble': return { type, x: x + rnd(-20, 20), y: y + rnd(-10, 10), vx: rnd(-30, 30), vy: rnd(-170, -90), life: 1.2, max: 1.2, size: rnd(4, 9) };
      case 'heart': return { type, x, y, vx: rnd(-8, 8), vy: -46, life: 1, max: 1, size: 13 };
      /* 깜짝 선(12-03 경고): '!' 말풍선 둘레로 짧은 선 다섯 개가 튀어 나갔다 사라진다. s = 그 친구의 원근 배율 */
      case 'shock': return { type, x, y, vx: 0, vy: 0, life: 0.55, max: 0.55, size: Math.max(0.6, s || 1), color: shockColor() };
      case 'leaves': case 'petals': case 'blooms':
        return { type: 'flake', x: rnd(v.x0, v.x1), y: v.y0 - rnd(10, 240), vx: rnd(-70, 70), vy: rnd(230, 360), rot: rnd(0, 6.3), vr: rnd(-4, 4), life: 3.6, max: 3.6, size: rnd(9, 15), color: pick(type === 'leaves' ? LEAF : (type === 'blooms' ? BLOOM : PETAL)) };
      case 'snowfall': return { type: 'snow', x: rnd(v.x0, v.x1), y: v.y0 - rnd(10, 240), vx: rnd(-40, 40), vy: rnd(200, 300), rot: rnd(0, 6.3), life: 4.4, max: 4.4, size: rnd(5, 10) };
      case 'stars': return { type: 'starfall', x: rnd(v.x0, v.x1), y: v.y0 - rnd(10, 240), vx: rnd(-50, 50), vy: rnd(220, 340), rot: rnd(0, 6.3), vr: rnd(-3, 3), life: 3.8, max: 3.8, size: rnd(9, 15), color: pick(['#FFE27A', '#FFF3C4', '#FFC94D', '#C9D6FF']) };
      case 'bubbles': return { type: 'bubble', x: rnd(v.x0, v.x1), y: v.y1 + rnd(10, 260), vx: rnd(-24, 24), vy: rnd(-420, -260), life: 3.4, max: 3.4, size: rnd(6, 16) };
      default: return null;
    }
  }
  function burst(type, x, y, n, s, back) {
    if (!ctx || (reduced() && type !== 'heart')) return;
    if ((type === 'puff' || type === 'twinkle') && lite()) return;
    for (let i = 0; i < (n || 1) && parts.length < MAX; i++) { const p = make(type, x, y, s, back); if (p) parts.push(p); }
    tick();
  }
  /* 축하 꽃가루 (6-2): 숲 낙엽 · 시골 꽃잎 · 바다 거품 · 사파리 노란 꽃송이 · 크리스마스 눈송이 · 우주 별 */
  function confetti(type) {
    if (reduced() || lite()) return;
    let n = 0;
    const id = setInterval(() => { burst(type || 'leaves', 0, 0, 14); if (++n >= 6) clearInterval(id); }, 110);
  }

  function star(x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }
  function heart(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.45, y - s * 0.95, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s, y - s * 0.3, x, y + s * 0.35);
    ctx.fill();
  }
  /* ───────── 움직임 자국 (12-03 사용자 요청) ─────────
     날기: 새 뒤로 휙 지나가는 펜 선 3줄 · 미끄러져 날기(하늘다람쥐): 2줄
     달리기: 몸 뒤 속도선 + 발밑 먼지 · 걷기: 발밑 작은 먼지 · 깡충: 내려앉을 때 먼지(motion.js)
     헤엄: 꼬리 쪽 거품 · 쏜살같이 헤엄(도망): 물빛 속도선 + 거품
     지나온 자리를 0.2~0.5초 기억해 그 길을 따라 선을 긋는다. 움직임 줄이기·가벼운 모드에서는 끈다 */
  const INK = '#3B2F2F';
  /* 단위는 그 친구의 보이는 키(vis). at: 선을 그을 높이, lines: 몸에서 옆으로 벌린 거리, keep: 기억하는 초, skip: 몸에 가려지는 앞부분 */
  const TRAIL = {
    fly: { at: 0.5, lines: [-0.17, 0, 0.17], keep: 0.42, skip: 0.5, width: 3, alpha: 0.55 },
    glide: { at: 0.5, lines: [-0.13, 0.13], keep: 0.55, skip: 0.55, width: 2.6, alpha: 0.45 },
    run: { at: 0, lines: [-0.3, -0.52, -0.74], keep: 0.24, skip: 0.6, width: 3, alpha: 0.45, dust: 0.24 },
    walk: { at: 0, dust: 0.7 },
    swim: { at: 0.5, bubble: 0.6 },
    dash: { at: 0.5, lines: [-0.15, 0.15], keep: 0.26, skip: 0.62, width: 3.4, alpha: 0.75, color: '#EAF7FA', bubble: 0.3 },
    /* 우주: 떠다니면 별가루, 쏜살같이 빠지면 금빛 속도선 + 별가루 */
    drift: { at: 0.5, twinkle: 0.5 },
    zoom: { at: 0.5, lines: [-0.15, 0.15], keep: 0.28, skip: 0.62, width: 3.4, alpha: 0.95, color: '#FFE9A8', twinkle: 0.3 }
  };
  const trails = [];
  const hex = (c, a) => 'rgba(' + parseInt(c.slice(1, 3), 16) + ',' + parseInt(c.slice(3, 5), 16) + ',' + parseInt(c.slice(5, 7), 16) + ',' + a.toFixed(3) + ')';
  const dustColor = () => { const t = Shh.theme(Shh.store.get('themeId')); return (t && t.palette && t.palette.dust) || '#EADBB8'; };
  const shockColor = () => { const t = Shh.theme(Shh.store.get('themeId')); return (t && t.palette && t.palette.shock) || INK; };
  const trailColor = () => { const t = Shh.theme(Shh.store.get('themeId')); return (t && t.palette && t.palette.trail) || INK; };
  /* 어두운 하늘(우주)에서는 반투명 선이 회색으로 섞여 보여서, 테마가 선을 더 진하게(trailAlpha 배) 그리게 한다 */
  const trailBoost = () => { const t = Shh.theme(Shh.store.get('themeId')); return (t && t.palette && t.palette.trailAlpha) || 1; };
  /* a: 배우, style: 위 TRAIL 이름. 멈추는 함수를 돌려준다(선은 남은 만큼 옅어지며 사라진다) */
  function trail(a, style) {
    const cfg = TRAIL[style];
    if (!ctx || !cfg || reduced() || lite()) return () => {};
    const t = { a, cfg, pts: [], acc: 0, on: true, last: null };
    trails.push(t);
    tick();
    return () => { t.on = false; };
  }
  function drawLine(t, off, now) {
    const c = t.cfg, pts = t.pts, n = pts.length;
    if (n < 3) return;
    const px = t.px, head = pts[n - 1], path = [];
    for (let i = n - 1; i >= 0; i--) {
      const p = pts[i];
      if (now - p.t > c.keep) break;
      if (Math.hypot(p.x - head.x, p.y - head.y) < c.skip * px) continue;
      const q = pts[Math.min(n - 1, i + 1)], r = pts[Math.max(0, i - 1)];
      const dx = q.x - r.x, dy = q.y - r.y, L = Math.hypot(dx, dy);
      if (L < 0.01) continue;
      let nx = -dy / L, ny = dx / L;
      if (ny < 0) { nx = -nx; ny = -ny; }   // 늘 아래쪽을 +로: 달리기 선은 발보다 위(-)에
      path.push({ x: p.x + nx * off * px, y: p.y + ny * off * px, t: p.t });
    }
    if (path.length < 2) return;
    const s = path[0], e = path[path.length - 1];
    const fade = Math.max(0, 1 - (now - s.t) / c.keep);   // 멈춘 뒤에는 통째로 옅어진다
    if (fade <= 0.02) return;
    const col = c.color || trailColor();
    const g = ctx.createLinearGradient(s.x, s.y, e.x, e.y);
    g.addColorStop(0, hex(col, Math.min(1, c.alpha * (c.color ? 1 : trailBoost())) * fade));
    g.addColorStop(1, hex(col, 0));
    ctx.strokeStyle = g;
    ctx.lineWidth = c.width * Math.min(1.4, Math.max(0.7, px / 90)) * (Math.abs(off) > 0.2 ? 0.8 : 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(s.x, s.y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke();
  }
  function trailFrame(now) {
    const off = reduced() || lite();
    for (let i = trails.length - 1; i >= 0; i--) {
      const t = trails[i], a = t.a, c = t.cfg;
      if (off || a.state === 'gone') { trails.splice(i, 1); continue; }
      if (t.on) {
        t.px = Shh.char.basePx(a.id) * (a.s || 1) * (a.sp.tall || 140) / 200;   // 보이는 키
        const x = a.x, y = a.y - t.px * c.at;
        t.pts.push({ x, y, t: now });
        /* 지나온 거리만큼 먼지·거품 */
        if (t.last && (c.dust || c.bubble || c.twinkle)) {
          t.acc += Math.hypot(x - t.last.x, y - t.last.y);
          const step = (c.dust || c.bubble || c.twinkle) * t.px;
          while (t.acc >= step) {
            t.acc -= step;
            const back = -(a.dir || 1);
            if (c.dust) burst('puff', a.x + back * t.px * 0.22, a.y, 1, t.px, back);
            else if (c.twinkle) burst('twinkle', a.x + back * t.px * 0.45, y, 1, t.px, back);
            else burst('bubble', a.x + back * t.px * 0.5, y, 1);
          }
        }
        t.last = { x, y };
      }
      while (t.pts.length && now - t.pts[0].t > (c.keep || 0.1) + 0.1) t.pts.shift();
      if (!t.on && !t.pts.length) { trails.splice(i, 1); continue; }
      if (c.lines) c.lines.forEach((o) => drawLine(t, o, now));
    }
    ctx.globalAlpha = 1;
  }

  function frame(time, deltaMs) {
    const dt = Math.min(0.05, (deltaMs || 16.7) / 1000);
    const k = KINDS[kind];
    if (active && k && k.rain && !reduced() && !lite()) {
      rainAcc += dt * (k.rate || (k.rain === 'rain' ? 80 : 14));
      while (rainAcc >= 1) { rainAcc -= 1; if (parts.length < MAX) parts.push(make(k.rain)); }
    }
    ctx.clearRect(0, 0, W, H);
    if (trails.length) trailFrame(time);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 80) { parts.splice(i, 1); continue; }
      if (p.g) p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const t = p.life / p.max;
      if (p.type === 'rain') {
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 4, p.y - 28); ctx.stroke();
      } else if (p.type === 'mote') {
        ctx.globalAlpha = 0.5 * Math.sin(Math.PI * t); ctx.fillStyle = '#EFE0B9';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.3); ctx.fill();
      } else if (p.type === 'puff') {   // 동그라미 셋이 뭉친 먼지 구름: 퍼지면서 옅어진다
        const r = p.size * (1.7 - t * 0.7), cy = p.y - r * 0.7;
        ctx.globalAlpha = 0.7 * Math.min(1, t * 1.8); ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, cy, r, 0, 6.3);
        ctx.moveTo(p.x + r * 1.5, cy + r * 0.25); ctx.arc(p.x + r * 0.85, cy + r * 0.25, r * 0.65, 0, 6.3);
        ctx.moveTo(p.x - r * 0.2, cy + r * 0.3); ctx.arc(p.x - r * 0.85, cy + r * 0.3, r * 0.6, 0, 6.3);
        ctx.fill();
      } else if (p.type === 'dust') {
        ctx.globalAlpha = 0.6 * t; ctx.fillStyle = p.color || '#E4D3AE';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.5 - t * 0.5), 0, 6.3); ctx.fill();
      } else if (p.type === 'spark') {
        ctx.globalAlpha = Math.min(1, t * 2); ctx.fillStyle = p.color; star(p.x, p.y, p.size * (0.5 + t * 0.5));
      } else if (p.type === 'bubble') {
        ctx.globalAlpha = 0.75 * Math.min(1, t * 3); ctx.fillStyle = '#EAF7FA';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.3); ctx.fill();
        ctx.globalAlpha *= 0.9; ctx.fillStyle = '#FFFDF8';
        ctx.beginPath(); ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.28, 0, 6.3); ctx.fill();
      } else if (p.type === 'shock') {   // 말풍선(반지름 23px)에서 바깥으로 선이 튀어 나간다
        const k = p.size, e = 1 - t, r0 = (30 + 12 * e) * k, len = (10 + 4 * (1 - e)) * k;
        ctx.globalAlpha = Math.min(1, t * 2.6); ctx.strokeStyle = p.color; ctx.lineWidth = 3.4 * Math.min(1.1, k); ctx.lineCap = 'round';
        ctx.beginPath();
        [-3.0, -2.25, -1.57, -0.89, -0.14].forEach((g) => { const c = Math.cos(g), sn = Math.sin(g); ctx.moveTo(p.x + c * r0, p.y + sn * r0); ctx.lineTo(p.x + c * (r0 + len), p.y + sn * (r0 + len)); });
        ctx.stroke();
      } else if (p.type === 'heart') {
        ctx.globalAlpha = Math.min(1, t * 2.2); ctx.fillStyle = '#FF9AA2'; heart(p.x, p.y, p.size * (1.15 - t * 0.15));
      } else if (p.type === 'grit') {   // 모래알: 옆으로 날리는 짧은 줄
        ctx.globalAlpha = 0.55 * Math.min(1, t * 3); ctx.strokeStyle = p.color; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.size, p.y - p.size * 0.05); ctx.stroke();
      } else if (p.type === 'snow') {   // 눈송이: 좌우로 살랑이며 내린다
        p.rot += dt * 2.2; p.x += Math.sin(p.rot) * 30 * dt;
        ctx.globalAlpha = 0.9 * Math.min(1, t * 4); ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.3); ctx.fill();
      } else if (p.type === 'static') {   // 지지직: 가는 가로 줄이 잠깐 번쩍
        ctx.globalAlpha = 0.5 * Math.sin(Math.PI * t); ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, 2.5);
      } else if (p.type === 'twinkle') {   // 별가루: 반짝이며 작아진다
        ctx.globalAlpha = 0.9 * Math.min(1, t * 2.5); ctx.fillStyle = p.color; star(p.x, p.y, p.size * (0.35 + t * 0.65));
      } else if (p.type === 'starfall') {
        p.rot += p.vr * dt; p.x += Math.sin(p.rot) * 30 * dt;
        ctx.globalAlpha = Math.min(1, t * 4); ctx.fillStyle = p.color; star(p.x, p.y, p.size * (0.8 + 0.2 * Math.sin(p.rot * 3)));
      } else if (p.type === 'flake') {
        p.rot += p.vr * dt; p.x += Math.sin(p.rot) * 40 * dt;
        ctx.globalAlpha = Math.min(1, t * 4); ctx.fillStyle = p.color;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, 6.3); ctx.fill(); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    const raining = active && k && k.rain && !reduced() && !lite();
    if (!parts.length && !raining && !trails.length) { G.ticker.remove(frame); ticking = false; }
  }
  function tick() {
    if (ticking || !ctx) return;
    ticking = true;
    G.ticker.add(frame);
  }

  function init() {
    host = document.getElementById('weather');
    canvas = document.getElementById('fx');
    if (!host || !canvas) return;
    canvas.width = W; canvas.height = H;
    ctx = canvas.getContext('2d');
  }
  init();

  Shh.on('fx', (e) => burst(e.kind, e.x, e.y, e.n, e.s, e.back));
  Shh.on('theme', (t) => { const was = active; build(t.weather || 'fog'); if (was) set(true); });

  Shh.weather = {
    set, burst, confetti, trail,
    get trails() { return trails.length; },
    get active() { return active; },
    get count() { return parts.length; },
    /* 개발·시험용: 입자를 손으로 한 프레임 움직인다 */
    step(ms) { if (ticking) frame(0, ms); }
  };
})();
