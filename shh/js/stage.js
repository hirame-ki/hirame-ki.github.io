/* 쉿! 친구들이 와요 — stage.js
   배경 레이어, 원근, 캐릭터 배치 (PRD 4-1 A6·A7, 6-3, 6-5, 7장)
   - 장면은 1920×1080 '세계'에 그리고, 화면에는 꽉 차게(cover) 맞춘다. 4K에서도 같은 비율.
   - 배경은 4겹: 하늘 → 먼 배경 → 가까운 배경(여기까지 #scene-bg) → 앞쪽 풀·바위(#scene-front, 캐릭터보다 앞).
   - 캐릭터 1마리 = 절대 위치 div 안의 인라인 SVG. 이동은 div의 transform만 바꾼다. */
(function () {
  'use strict';

  const W = 1920, H = 1080;   // 기준 해상도 (7장)
  const FADE_MS = 1200;       // 테마 전환 크로스페이드 (7-1)
  const $ = (id) => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let current = null;
  let view = { x0: 0, x1: W, y0: 0, y1: H, scale: 1 };
  const actors = [];
  let seq = 1;

  /* ───────── 화면 맞춤 ───────── */
  function fit() {
    const world = $('world');
    if (!world) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.max(vw / W, vh / H);
    const ox = (vw - W * s) / 2, oy = (vh - H * s) / 2;
    world.style.transform = 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
    view = { scale: s, x0: -ox / s, x1: (vw - ox) / s, y0: -oy / s, y1: (vh - oy) / s };
  }
  window.addEventListener('resize', fit);

  /* ───────── 배경 ───────── */
  /* 그림이 아직 없는 테마(2차 등)는 색 띠만 깐다 */
  function placeholder(theme) {
    const p = theme.palette, gid = 'sky-' + theme.id;
    const stops = p.sky.map((c, i) => '<stop offset="' + (p.sky.length === 1 ? 0 : i / (p.sky.length - 1)) + '" stop-color="' + c + '"/>').join('');
    const band = (d, fill) => '<path d="' + d + '" fill="' + fill + '"/>';
    return {
      defs: '<linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' + stops + '</linearGradient>',
      back: '<rect width="' + W + '" height="' + H + '" fill="url(#' + gid + ')"/>' +
        band('M0 520 C240 430 420 470 640 440 C860 410 1010 360 1240 420 C1480 480 1700 400 1920 450 L1920 1080 L0 1080Z', p.far[0]) +
        band('M0 600 C200 540 460 580 700 520 C940 460 1180 540 1400 500 C1620 460 1780 520 1920 500 L1920 1080 L0 1080Z', p.far[1]) +
        band('M0 700 C300 640 520 690 800 650 C1100 610 1300 690 1560 650 C1740 620 1840 660 1920 640 L1920 1080 L0 1080Z', p.near[0]) +
        band('M0 760 C260 720 600 770 900 730 C1200 690 1500 760 1920 720 L1920 1080 L0 1080Z', p.near[1]) +
        band('M0 810 C400 780 800 812 1200 790 C1500 774 1750 800 1920 784 L1920 1080 L0 1080Z', p.floor),
      front: ''
    };
  }
  const wrap = (inner) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' + inner + '</svg>';

  function addLayer(host, html, first) {
    const layer = document.createElement('div');
    layer.className = 'scene-layer';
    layer.innerHTML = html;
    const old = Array.from(host.children);
    host.appendChild(layer);
    const reduced = document.body.classList.contains('reduced');
    if (first || reduced) { old.forEach((el) => el.remove()); layer.classList.add('is-on'); }
    else {
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-on')));
      old.forEach((el) => el.classList.remove('is-on'));
      setTimeout(() => old.forEach((el) => el.remove()), FADE_MS + 100);
    }
    return layer;
  }

  /* ───────── 배경 그림 도우미 (themes/*.js 의 draw()가 쓴다) ───────── */
  const at = (o) => (o ? ' ' + o : '');
  const art = {
    P: (d, fill, a) => '<path d="' + d + '" fill="' + fill + '"' + at(a) + '/>',
    E: (cx, cy, rx, ry, fill, a) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + at(a) + '/>',
    C: (cx, cy, r, fill, a) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + at(a) + '/>',
    R: (x, y, w, h, fill, rx, a) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"' + at(a) + '/>',
    L: (d, color, w, a) => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"' + at(a) + '/>',
    G: (inner, a) => '<g' + at(a) + '>' + inner + '</g>',
    /* 펜 선 묶음(12-03): 묶음 안 도형들의 바깥에 선을 두른다. spec = '굵기[,색[,진하기]]' — art.NEAR·MID·FAR·SKY.
       움직이는 묶음(data-sway 등)은 그 묶음 자신이나 안쪽에 펜을 걸어야 선이 같이 움직인다 */
    pen: (inner, spec, a) => '<g data-pen="' + (spec || art.NEAR) + '"' + at(a) + '>' + inner + '</g>',
    NEAR: '2.2', MID: '1.8,#3B2F2F,.5', FAR: '1.4,#3B2F2F,.26', SKY: '1.8,#9DB0B6,.9',
    /* A.at(…, s)처럼 크기를 바꾼 묶음 안에서는 굵기를 1/s로 해야 화면에서 같은 굵기가 된다 */
    sc: (spec, s) => { const v = String(spec).split(','); v[0] = (Number(v[0]) / (s || 1)).toFixed(2); return v.join(','); },
    /* 자리(x, y)와 크기(s)를 정한 묶음. 안쪽 묶음에 움직임 속성(a)을 건다 */
    at: (x, y, s, inner, a) => '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"><g' + at(a) + '>' + inner + '</g></g>',
    /* 구름: sec초에 화면을 가로지른다 (6-3) */
    cloud: (x, y, s, sec, fill, o, pen) => '<g data-drift="' + sec + '" opacity="' + (o || 0.9) + '" data-pen="' + (pen || art.SKY) + '">' +
      [[0, 0, 120, 44], [-84, 12, 76, 34], [86, 10, 84, 36], [-26, -24, 70, 36], [46, -20, 62, 32]].map((e) =>
        art.E(Math.round(x + e[0] * s), Math.round(y + e[1] * s), Math.round(e[2] * s), Math.round(e[3] * s), fill || '#FFFDF8')).join('') + '</g>',
    /* 풀 포기: sway를 주면 3~5초로 흔들린다 */
    tuft: (x, y, s, fill, sway, pen) => art.at(x, y, s, art.P('M-13 0 Q-20 -20 -12 -32 Q-7 -15 -5 0Z M-4 0 Q-6 -30 2 -46 Q8 -24 6 0Z M7 0 Q13 -18 21 -27 Q17 -9 14 0Z', fill),
      (sway ? 'data-sway="' + sway + '" ' : '') + 'data-pen="' + (pen || (1.6 / (s || 1)).toFixed(2)) + '"'),
    /* 먼 새 떼 (60~90초마다) */
    flock: (x, y, color, sec) => '<g data-flock="' + (sec || 75) + '">' + [[0, 0], [34, 14], [62, -6], [92, 20], [24, 38]].map((p) =>
      art.L('M' + (x + p[0] - 9) + ' ' + (y + p[1] - 4) + ' q5 -3 9 4 q4 -7 9 -4', color, 3)).join('') + '</g>'
  };

  /* ───────── 새 배경 붓 (2026-12-08 사용자 결정 「B로 사파리부터」) ─────────
     펜 선 없이 그린다: 덩어리마다 세 톤(해 쪽 가장자리는 밝은 테, 반대쪽 아래는 그늘) · 먼 것일수록 연하고 안개 속으로 ·
     손으로 그린 듯 둥근 모양. 빛은 오른쪽 위(해)에서 온다.
     const K = Shh.art.brush('sa', 1208) — 테마마다 다른 머리글자로 잘라내기·물감 id를 만든다(테마를 바꿀 때 두 배경이 잠깐 함께 있다).
     같은 씨앗이면 늘 같은 그림. 모은 정의는 draw()가 { defs: K.defs.join('') }로 넘긴다 */
  art.brush = function (prefix, seed) {
    let s = seed || 1, uid = 0;
    const defs = [];
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const R = (a, b) => a + (b - a) * rnd();
    const n1 = (v) => Math.round(v * 10) / 10;
    const pt = (p) => n1(p[0]) + ' ' + n1(p[1]);
    const shift = (pts, dx, dy) => pts.map((p) => [p[0] + dx, p[1] + dy]);
    const P = (d, fill, a) => '<path d="' + d + '" fill="' + fill + '"' + at(a) + '/>';
    const E = (cx, cy, rx, ry, fill, a) => '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) + '" ry="' + n1(ry) + '" fill="' + fill + '"' + at(a) + '/>';
    const C = (cx, cy, r, fill, a) => '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '" fill="' + fill + '"' + at(a) + '/>';
    const G = (inner, a) => '<g' + at(a) + '>' + inner + '</g>';
    const mv = (dx, dy) => 'transform="translate(' + n1(dx) + ' ' + n1(dy) + ')"';
    const id = (name) => prefix + '-' + name;
    const clipWith = (shape, inner, a) => { const k = id('c' + (++uid)); defs.push('<clipPath id="' + k + '">' + shape + '</clipPath>'); return '<g clip-path="url(#' + k + ')"' + at(a) + '>' + inner + '</g>'; };
    const clip = (d, inner, a) => clipWith('<path d="' + d + '"/>', inner, a);
    /* 세로 물감(하늘·물·땅): stops = [[자리, 색, 진하기?], …]. 돌려받은 'url(#…)'을 칠할 색으로 쓴다 */
    const grad = (tag, name, stops, a) => {
      defs.push('<' + tag + ' id="' + id(name) + '"' + at(a) + '>' + stops.map((t) => '<stop offset="' + t[0] + '" stop-color="' + t[1] + '"' + (t[2] === undefined ? '' : ' stop-opacity="' + t[2] + '"') + '/>').join('') + '</' + tag + '>');
      return 'url(#' + id(name) + ')';
    };
    const linear = (name, stops) => grad('linearGradient', name, stops, 'x1="0" y1="0" x2="0" y2="1"');
    const radial = (name, stops) => grad('radialGradient', name, stops);

    /* 점들을 부드럽게 잇는 길(캣멀-롬 → 베지어) */
    function smooth(pts, closed) {
      const n = pts.length, Q = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
      let d = 'M' + pt(pts[0]);
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
        d += 'C' + pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + ' ' + pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + ' ' + pt(p2);
      }
      return d + (closed ? 'Z' : '');
    }
    /* 왼→오 능선을 그리고 아래로 닫은 땅 */
    const ridge = (pts, bottom) => smooth(pts, false) + 'L' + pt([pts[pts.length - 1][0], bottom || 1100]) + 'L' + pt([pts[0][0], bottom || 1100]) + 'Z';
    /* 울퉁불퉁 둥근 덩어리의 점들. flat: 가운데에서 이 비율보다 아래는 눌러 납작하게(바닥에 놓인 바위) */
    function blobPts(cx, cy, rx, ry, k, amp, flat) {
      const pts = [], ph = R(0, Math.PI * 2);
      for (let i = 0; i < k; i++) {
        const a = ph + (i / k) * Math.PI * 2, r = 1 + R(-amp, amp);
        let y = cy + Math.sin(a) * ry * r;
        if (flat !== undefined && y > cy + ry * flat) y = cy + ry * flat + (y - cy - ry * flat) * 0.3;
        pts.push([cx + Math.cos(a) * rx * r, y]);
      }
      return pts;
    }
    /* 두 톤: 그늘색을 깔고, 해 쪽으로 민 기본색을 같은 모양 안에만 얹는다 → 반대쪽 가장자리에 그늘이 남는다 */
    const tone = (d, base, dark, dx, dy, extra, a) => clip(d, P(d, dark) + P(d, base, mv(dx, -dy)) + (extra || ''), a);
    /* 세 톤: col = [밝은 테, 기본, 그늘]. v = 기본색을 미는 거리, u = 밝은 테 두께(모양에서 반대로 민 모양을 뺀 초승달, evenodd) */
    function tone3(pts, col, v, u, extra, a) {
      const d = smooth(pts, true);
      return clip(d, P(d, col[2]) + P(d, col[1], mv(v[0], v[1])) + P(d + smooth(shift(pts, -u[0], -u[1]), true), col[0], 'fill-rule="evenodd"') + (extra || ''), a);
    }
    /* 끝으로 갈수록 가늘어지는 줄기·가지(2차 곡선 p0→c→p1, 굵기 w0→w1) */
    function limb(p0, c, p1, w0, w1) {
      const N = 16, L = [], Rr = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, u = 1 - t;
        const x = u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], y = u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1];
        const tx = 2 * u * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), ty = 2 * u * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
        const len = Math.hypot(tx, ty) || 1, w = (w0 + (w1 - w0) * t) / 2;
        L.push([x - (ty / len) * w, y + (tx / len) * w]); Rr.push([x + (ty / len) * w, y - (tx / len) * w]);
      }
      const dl = Math.hypot(p1[0] - c[0], p1[1] - c[1]) || 1, tip = [p1[0] + (p1[0] - c[0]) / dl * w1 * 0.5, p1[1] + (p1[1] - c[1]) / dl * w1 * 0.5];
      return 'M' + L.map(pt).join('L') + 'Q' + pt(tip) + ' ' + pt(Rr[Rr.length - 1]) + 'L' + Rr.reverse().slice(1).map(pt).join('L') + 'Z';
    }
    /* 잎 지붕(아카시아·덤불): 아래는 거의 평평, 위는 봉긋한 혹 m개 */
    function canopyPts(cx, cy, w, h, m) {
      const pts = [[cx - w * 0.5, cy + h * 0.14], [cx - w * 0.36, cy + h * 0.4], [cx - w * 0.1, cy + h * 0.47], [cx + w * 0.16, cy + h * 0.45], [cx + w * 0.38, cy + h * 0.38], [cx + w * 0.5, cy + h * 0.1]];
      for (let i = 1; i < m * 2; i++) {
        const t = 1 - i / (m * 2), x = cx - w * 0.5 + w * t, k = (x - cx) / (w * 0.5), base = cy - h * 0.5 * (1 - 0.45 * k * k);
        pts.push([x + R(-0.015, 0.015) * w, base + (i % 2 ? -h * R(0.12, 0.22) : h * R(0.02, 0.08))]);
      }
      return pts;
    }
    /* 잎 지붕 한 덩이: 아래 그늘 띠 + 혹 위 햇빛 테 */
    const leafy = (cx, cy, w, h, m, col) => tone3(canopyPts(cx, cy, w, h, m), col, [w * 0.02, -h * 0.34], [w * 0.012, -h * 0.13]);
    /* 풀 포기: 뒤쪽 잎은 짙게(col[1]), 앞쪽 잎은 밝게(col[0]) */
    function tuft(x, y, sz, col, a) {
      let back = '', front = '';
      const n = 7;
      for (let i = 0; i < n; i++) {
        const k = -1 + (2 * i) / (n - 1) + R(-0.12, 0.12);
        const hgt = sz * R(28, 44) * (1 - Math.abs(k) * 0.4), bw = sz * R(2.6, 3.8);
        const bx = x + k * sz * 9, tip = [x + k * sz * 24 + R(-3, 3) * sz, y - hgt];
        const d = 'M' + pt([bx - bw, y + 2]) + 'Q' + pt([bx + k * sz * 4 - bw * 0.2, y - hgt * 0.5]) + ' ' + pt(tip) + 'Q' + pt([bx + k * sz * 4 + bw * 0.9, y - hgt * 0.45]) + ' ' + pt([bx + bw, y + 2]) + 'Z';
        if (i % 2) back += P(d, col[1]); else front += P(d, col[0]);
      }
      return G(back + front, a);
    }
    /* 들꽃: 꽃잎 다섯 + 가운데 */
    const flower = (x, y, r, petal, mid) => [0, 72, 144, 216, 288].map((deg) => E(x, y - r * 0.62, r * 0.46, r * 0.62, petal, 'transform="rotate(' + deg + ' ' + n1(x) + ' ' + n1(y) + ')"')).join('') + C(x, y, r * 0.38, mid);
    /* 뭉게구름: 바닥이 평평한 띠 위로 봉긋한 덩이 넷, 아래쪽이 살짝 그늘진다. sec초에 화면을 가로지른다(6-3).
       col = [몸, 아래 그늘, 윗면 빛] */
    function cloud(x, y, w, h, sec, col, o) {
      col = col || ['#FFF8EE', '#F6E2D0', '#FFFEFA'];
      const r = h * 0.2;
      const bumps = [[x + w * 0.2, y - h * 0.4, h * 0.34], [x + w * 0.42, y - h * 0.6, h * 0.5], [x + w * 0.65, y - h * 0.48, h * 0.4], [x + w * 0.84, y - h * 0.3, h * 0.26]];
      const shape = bumps.map((c) => C(c[0], c[1], c[2], '#000')).join('') + '<rect x="' + n1(x) + '" y="' + n1(y - 2 * r) + '" width="' + n1(w) + '" height="' + n1(2 * r) + '" rx="' + n1(r) + '"/>';
      const inner = '<rect x="' + n1(x - 10) + '" y="' + n1(y - h * 1.3) + '" width="' + n1(w + 20) + '" height="' + n1(h * 1.4) + '" fill="' + col[0] + '"/>' +
        '<rect x="' + n1(x - 10) + '" y="' + n1(y - h * 0.2) + '" width="' + n1(w + 20) + '" height="' + n1(h * 0.3) + '" fill="' + col[1] + '"/>' +
        bumps.slice(0, 3).map((c) => E(c[0] + c[2] * 0.22, c[1] - c[2] * 0.42, c[2] * 0.55, c[2] * 0.3, col[2])).join('');
      return G(clipWith(shape, inner), 'data-drift="' + sec + '" opacity="' + (o || 0.94) + '"');
    }
    return { defs, R, n1, pt, shift, P, E, C, G, mv, id, clip, clipWith, linear, radial, smooth, ridge, blobPts, tone, tone3, limb, canopyPts, leafy, tuft, flower, cloud };
  };
  Shh.art = art;

  /* ───────── 움직이는 배경 조각 떼어 내기 (12-03) ─────────
     펜 선이 든 큰 배경 SVG 안에서 구름·나뭇잎이 움직이면, 브라우저가 그 자리 배경을 매 장면 다시 그린다(1080p 60→47fps).
     움직이는 조각마다 작은 div+SVG로 떼어 내면 GPU가 옮기기만 한다(배경은 한 번만 그림).
     겹침 순서: 조각 위에 그려지던 정지 그림이 조각과 겹치면, 그 그림부터는 다음 '판'(div)으로 나눠 조각 위에 둔다.
     data-over 조각(물속 햇살·굴뚝 연기)은 뒤 그림 위로 올라가도 괜찮은 것이라 나누지 않는다. */
  const ANIM_ATTR = ['data-drift', 'data-flock', 'data-sway', 'data-twinkle', 'data-bob', 'data-rise'];
  const ANIM = ANIM_ATTR.map((a) => '[' + a + ']').join(',');
  const SVGNS = 'http://www.w3.org/2000/svg';
  function worldBox(el) {
    let b;
    try { b = el.getBBox(); } catch (e) { return null; }
    if (!b || (!b.width && !b.height)) return null;
    const m = el.getCTM();
    if (!m) return null;
    const xs = [], ys = [];
    [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].forEach((p) => {
      xs.push(m.a * p[0] + m.c * p[1] + m.e); ys.push(m.b * p[0] + m.d * p[1] + m.f);
    });
    /* getBBox는 선 굵기를 모른다: 가장 굵은 선의 반만큼 넓힌다 */
    let sw = 0;
    [el].concat(Array.from(el.querySelectorAll('[stroke-width]'))).forEach((n) => {
      const v = parseFloat(n.getAttribute('stroke-width'));
      if (v > sw && n.getAttribute('stroke') !== 'none') sw = v;
    });
    const pad = sw * Math.hypot(m.a, m.b) / 2 + 3;
    return { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, x2: Math.max(...xs) + pad, y2: Math.max(...ys) + pad };
  }
  const hit = (a, b, tol) => Math.min(a.x2, b.x2) - Math.max(a.x, b.x) > tol && Math.min(a.y2, b.y2) - Math.max(a.y, b.y) > tol;
  function lift(layer) {
    const svg = layer.querySelector('svg');
    if (!svg || !svg.querySelector(ANIM) || !svg.getBBox().width) return;   // 아직 화면에 안 그려졌으면 예전처럼 둔다
    const items = [];
    Array.from(svg.children).forEach((k) => {
      if (k.tagName === 'defs') return;
      if (k.matches(ANIM)) { items.push({ el: k, piece: true }); return; }
      items.push({ el: k, piece: false });
      k.querySelectorAll(ANIM).forEach((a) => { if (!a.parentElement.closest(ANIM)) items.push({ el: a, piece: true }); });
    });
    /* 1) 조각: 제자리에서 크기·회전축을 재고 div로 옮긴다 */
    items.forEach((it) => {
      if (!it.piece) return;
      const el = it.el, b = worldBox(el);
      if (!b) { it.piece = false; return; }
      const v = (a) => (el.getAttribute(a) || '').split(',').map(Number);
      const env = { x: b.x, y: b.y, x2: b.x2, y2: b.y2 };
      let org = null;
      if (el.hasAttribute('data-drift') || el.hasAttribute('data-flock')) { env.x = -1e5; env.x2 = 1e5; if (el.hasAttribute('data-flock')) env.y -= 40; }
      if (el.hasAttribute('data-bob')) env.y -= v('data-bob')[1] || 6;
      if (el.hasAttribute('data-rise')) { const dw = (b.x2 - b.x) * 0.15, dh = (b.y2 - b.y) * 0.15; env.x -= dw; env.x2 += dw; env.y -= 90 + dh; env.y2 += dh; }
      if (el.hasAttribute('data-sway')) {
        let px, py;
        if (el.dataset.pivot) { const p = el.dataset.pivot.split(/[ ,]+/).map(Number); px = p[0]; py = p[1]; }
        else {   // 예전 transformOrigin '50% 100%' = 자기 상자의 아래 가운데
          const lb = el.getBBox(), m = el.getCTM(), lx = lb.x + lb.width / 2, ly = lb.y + lb.height;
          px = m.a * lx + m.c * ly + m.e; py = m.b * lx + m.d * ly + m.f;
        }
        /* 축을 중심으로 ±각도만큼 돌린 상자의 모서리·변 가운데를 모두 담는다 (축 가까운 쪽은 거의 안 움직인다) */
        const deg = v('data-sway')[1] || 2, mx = (b.x + b.x2) / 2, my = (b.y + b.y2) / 2;
        [-1, -0.5, 0.5, 1].forEach((k) => {
          const t = k * deg * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
          [[b.x, b.y], [b.x2, b.y], [b.x, b.y2], [b.x2, b.y2], [mx, b.y], [mx, b.y2], [b.x, my], [b.x2, my]].forEach((p) => {
            const qx = px + (p[0] - px) * c - (p[1] - py) * sn, qy = py + (p[0] - px) * sn + (p[1] - py) * c;
            env.x = Math.min(env.x, qx); env.x2 = Math.max(env.x2, qx); env.y = Math.min(env.y, qy); env.y2 = Math.max(env.y2, qy);
          });
        });
        org = [px, py];
      }
      const x = Math.floor(b.x), y = Math.floor(b.y), w = Math.ceil(b.x2) - x, h = Math.ceil(b.y2) - y;
      const pm = el.parentNode === svg ? null : el.parentNode.getCTM();
      const div = document.createElement('div');
      div.className = 'lift';
      div.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
      div.dataset.box = [x, y, w, h].join(',');
      if (org) div.dataset.org = (org[0] - x).toFixed(1) + 'px ' + (org[1] - y).toFixed(1) + 'px';
      ANIM_ATTR.forEach((a) => { if (el.hasAttribute(a)) { div.setAttribute(a, el.getAttribute(a)); el.removeAttribute(a); } });
      el.removeAttribute('data-pivot');
      if (div.hasAttribute('data-twinkle') || div.hasAttribute('data-rise')) el.removeAttribute('opacity');   // 진하기는 div가 맡는다(예전과 같은 값)
      const s = document.createElementNS(SVGNS, 'svg');
      s.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
      s.setAttribute('aria-hidden', 'true');
      let host = s;
      if (pm) { host = document.createElementNS(SVGNS, 'g'); host.setAttribute('transform', 'matrix(' + [pm.a, pm.b, pm.c, pm.d, pm.e, pm.f].map((n) => +n.toFixed(4)).join(' ') + ')'); s.appendChild(host); }
      host.appendChild(el);
      div.appendChild(s);
      it.div = div; it.env = env; it.over = div.hasAttribute('data-over') || el.hasAttribute('data-over');
      el.removeAttribute('data-over');
    });
    /* 2) 정지 그림: 아직 위로 띄운 조각과 겹치면 그 그림부터 새 판 */
    const out = [];
    let pending = [], seg = null;
    const flush = () => { pending.forEach((p) => out.push(p.div)); pending = []; };
    items.forEach((it) => {
      if (it.piece) { pending.push(it); return; }
      const b = worldBox(it.el);
      if (!b) return;   // 조각만 들어 있던 빈 묶음
      if (pending.some((p) => !p.over && hit(p.env, b, 6))) {
        flush();
        const div = document.createElement('div'), s = document.createElementNS(SVGNS, 'svg');
        div.className = 'lift plate';
        s.setAttribute('aria-hidden', 'true');
        div.appendChild(s);
        seg = { div, s, box: { x: b.x, y: b.y, x2: b.x2, y2: b.y2 } };
        out.push(div);
      }
      if (seg) {
        seg.s.appendChild(it.el);
        seg.box = { x: Math.min(seg.box.x, b.x), y: Math.min(seg.box.y, b.y), x2: Math.max(seg.box.x2, b.x2), y2: Math.max(seg.box.y2, b.y2) };
        const x = Math.floor(seg.box.x), y = Math.floor(seg.box.y), w = Math.ceil(seg.box.x2) - x, h = Math.ceil(seg.box.y2) - y;
        seg.div.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
        seg.s.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
      }
    });
    flush();
    out.forEach((d) => layer.appendChild(d));
    layer.dataset.lift = out.filter((d) => !d.classList.contains('plate')).length + '/' + out.filter((d) => d.classList.contains('plate')).length;
  }

  let sceneTweens = [];
  function apply(themeId) {
    const theme = Shh.theme(themeId);
    if (!theme || !$('scene-bg') || current === theme.id) return;
    const first = current === null;
    current = theme.id;
    fit();
    clear(true);   // 테마가 바뀌면 그 테마의 친구들은 돌아간다

    const art = theme.draw ? theme.draw() : placeholder(theme);
    const oldTweens = sceneTweens;
    setTimeout(() => oldTweens.forEach((t) => t.kill()), first ? 0 : FADE_MS + 100);
    const back = addLayer($('scene-bg'), wrap((art.defs ? '<defs>' + art.defs + '</defs>' : '') + art.back), first);
    const front = addLayer($('scene-front'), wrap(art.front || ''), first);
    Shh.char.penLayer(back); Shh.char.penLayer(front);   // 배경 펜 선(12-03)
    lift(back); lift(front);                               // 움직이는 조각은 따로 떼어 낸다(12-03 성능)
    sceneTweens = Shh.motion ? Shh.motion.scene(back).concat(Shh.motion.scene(front)) : [];

    document.body.dataset.theme = theme.id;
    document.body.dataset.sign = theme.sign || 'log';
    document.documentElement.style.setProperty('--accent', theme.palette.accent);
    Shh.emit('theme', theme);
  }
  /* 가벼운 모드·움직임 줄이기가 바뀌면 배경 움직임을 다시 건다 */
  function refreshScene() {
    sceneTweens.forEach((t) => t.kill());
    sceneTweens = [];
    if (!Shh.motion || !current) return;
    document.querySelectorAll('#scene-bg .scene-layer.is-on, #scene-front .scene-layer.is-on').forEach((el) => { sceneTweens = sceneTweens.concat(Shh.motion.scene(el)); });
  }

  /* 테마 목록·첫 안내에 쓰는 작은 그림 (7-1: 아이콘 48px) */
  function swatch(themeId) {
    const p = Shh.theme(themeId).palette;
    return '<svg viewBox="0 0 48 48" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="48" height="48" fill="' + p.sky[0] + '"/>' +
      (p.sky.length > 2 ? '<rect y="14" width="48" height="34" fill="' + p.sky[1] + '"/>' : '') +
      '<path d="M0 26 C10 18 18 22 26 19 C34 16 40 22 48 20 L48 48 L0 48Z" fill="' + p.far[1] + '"/>' +
      '<path d="M0 33 C12 27 22 33 32 29 C40 26 44 30 48 29 L48 48 L0 48Z" fill="' + p.near[0] + '"/>' +
      '<path d="M0 40 C14 37 30 41 48 38 L48 48 L0 48Z" fill="' + p.floor + '"/>' +
      '</svg>';
  }

  /* ───────── 자리 지도 (A6) · 원근 (A7) ───────── */
  function zoneOf(name) {
    const zones = Shh.theme(current).zones;
    const z = zones[name] || zones[Object.keys(zones)[0]];
    return Array.isArray(z) ? { y: z } : z;
  }
  /* 화면 아래쪽일수록 크고 앞에 (배율 0.6~1.0) */
  function depthAt(z, y) {
    if (typeof z.depth === 'number') return z.depth;
    if (Array.isArray(z.depth)) return rnd(z.depth[0], z.depth[1]);
    return 0.6 + 0.4 * clamp((y / H - 0.55) / 0.37, 0, 1);
  }
  const hides = () => (Shh.theme(current).hides || []).filter((hd) => hd.x > view.x0 + 40 && hd.x < view.x1 - 40);
  const inHide = (x, y, pad) => hides().some((hd) => Math.abs(x - hd.x) < hd.w / 2 + pad && y > hd.top - 10);
  /* 덤불·바위(높이 150px 안팎) 뒤에 숨을 수 있는 크기인가. 기린·코끼리·산타는 덤불 뒤로 숨지 않고 화면 끝으로 드나든다 */
  const fitsHide = (sp) => sp.sizeRatio * H <= 150;
  /* 표지판 자리(월드 좌표). 우주·하늘에 떠 있는 친구가 표지판 뒤에 가려 앉지 않게 한다. 표지판은 끌어서 옮길 수 있어 그때그때 잰다 */
  function signBox() {
    const el = $('sign');
    if (!el || el.hidden) return null;
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    const s = view.scale || 1;
    return { x0: r.left / s + view.x0, x1: r.right / s + view.x0, y0: r.top / s + view.y0, y1: r.bottom / s + view.y0 };
  }
  /* 발 위치(x, y), 높이 h인 친구가 표지판과 겹치는가 */
  const underSign = (box, x, y, h) => !!box && x + h * 0.55 > box.x0 - 24 && x - h * 0.55 < box.x1 + 24 && y > box.y0 - 24 && y - h < box.y1 + 24;
  /* 들어오는 중·날아가는 중·돌아다니는 중인 친구는 갈 자리(goal)에 있다고 친다.
     self: 자기 자신은 빼고, px: 이 자리에 올 친구의 크기 — 큰 친구끼리는 더 멀리 떨어져야 덜 겹친다 */
  const gap = (x, y, self, px) => actors.reduce((m, a) => {
    if (a === self || a.state === 'gone') return m;
    const q = (a.flying || a.state === 'entering') && a.goal ? a.goal : a;
    return Math.min(m, Math.hypot(q.x - x, (q.y - y) * 1.7) - ((a.px || 0) + (px || 0)) * 0.22);
  }, 9999);

  /* ───────── 새가 앉는 자리 (12-09 사용자 「새 두 종이 같은 자리만 오가며 동선이 겹쳐 한 마리만 보임 — 다양하게, 다른 맵도」) ─────────
     맵마다 앉을 자리를 9~11곳으로 늘렸고(테마 zones.*.points), 고를 때는
     - 지금 화면에 보이는 자리만 센다: 16:9보다 좁은 화면(16:10·4:3 전자칠판, 작은 창)은 가장자리 자리가 화면 밖이다.
       예전엔 화면 밖 자리도 빈자리로 세어서, 남은 자리에 두 마리가 그대로 겹쳐 앉았다
     - 표지판 밑, 다른 새가 앉았거나 날아가 앉을 자리 곁(90px, 큰 새는 몸의 1.3배),
       키 큰 땅 친구(산타·기린…)가 앞을 가리고 선 자리는 뺀다. 땅 친구도 앉은 새 앞은 피해 선다(blocksBird) */
  const perchPx = (id, z) => Shh.char.basePx(id) * (typeof z.depth === 'number' ? z.depth : 0.82);
  function perchSpots(z, px) {
    const box = signBox();
    return (z.points || []).filter((p) => p[0] > view.x0 + 60 && p[0] < view.x1 - 60 && p[1] - px * 0.9 > view.y0 + 8 && !underSign(box, p[0], p[1], px));
  }
  /* (x, y)에서 가장 가까운 다른 친구까지 거리 — 가는 중인 친구는 갈 자리(goal)에 있다고 친다 */
  const crowdAt = (x, y, self) => actors.reduce((m, b) => {
    if (b === self || b.state === 'gone') return m;
    const q = (b.flying || b.state === 'entering') && b.goal ? b.goal : b;
    return Math.min(m, Math.hypot(q.x - x, (q.y - y) * 1.7));
  }, 9999);
  /* 종 id인 땅 친구가 (x, y)에 배율 s로 서면, 발이 (bx, by)인 새의 몸 아래쪽을 가리는가 */
  const covers = (id, x, y, s, bx, by) => {
    const sp = Shh.species[id], k = Shh.char.basePx(id) * s;
    return by < y - 4 && y - k * ((sp && sp.tall) || 140) / 200 < by - 26 && Math.abs(bx - x) < k * 0.36 + 16;
  };
  /* 땅 친구가 설 자리 (x, y)가 앉은 새(날아가 앉을 새) 앞을 가리는가 */
  const blocksBird = (id, x, y, s, self) => actors.some((b) => {
    if (b === self || b.state === 'gone' || !b.home) return false;
    const q = (b.flying || b.state === 'entering') && b.goal ? b.goal : b;
    return (q.zone || b.zone) === b.home && covers(id, x, y, s, q.x, q.y);
  });
  /* 새 자리 (bx, by) 앞을 땅 친구가 가리고 섰는가(걸어가는 중이면 갈 자리 기준) */
  const perchHidden = (bx, by, self) => actors.some((b) => {
    if (b === self || b.state === 'gone' || b.home || Shh.floats(b.sp) || (b.zone && b.zone.points)) return false;
    const q = (b.roaming || b.state === 'entering') && b.goal ? b.goal : b;
    return covers(b.id, q.x, q.y, q.s || b.s || 1, bx, by);
  });
  /* 12-09 사용자 「겹쳐서 한 마리만 보임 — 다른 맵도 점검」: 실측(4분, 22마리)에서 작은 친구가 큰 친구(산타·순록·곰·기린·타조·송아지…)
     바로 뒤에 서서 몸의 반 넘게 가린 채 지내는 일이 맵마다 36~114번 있었다. 자리를 고를 때 이런 자리는 피한다.
     이 자리에 서면 다른 친구에게 몸의 반 넘게 가려지거나 다른 친구를 반 넘게 가리는가(상자: 발 x±몸 0.25배, 키 tall, 앞뒤는 zOf처럼) */
  function hidesAt(sp, x, y, s, self) {
    const k = Shh.char.basePx(sp.id) * s, h = k * ((sp.tall || 140) / 200), area = k * 0.5 * h;
    const z = Shh.floats(sp) ? 200 + s * 600 : y;
    return actors.some((b) => {
      if (b === self || b.state === 'gone' || b.state === 'leaving' || b.state === 'fleeing') return false;
      const q = (b.flying || b.state === 'entering') && b.goal ? b.goal : b;
      const bs = q.s || b.s || 1, kb = Shh.char.basePx(b.id) * bs, hb = kb * ((b.sp.tall || 140) / 200);
      const w = Math.min(x + k * 0.25, q.x + kb * 0.25) - Math.max(x - k * 0.25, q.x - kb * 0.25);
      if (w <= 0) return false;
      const hh = Math.min(y, q.y) - Math.max(y - h, q.y - hb);
      if (hh <= 0) return false;
      const zb = Shh.floats(b.sp) ? 200 + bs * 600 : q.y;
      return w * hh > (zb > z ? area : kb * 0.5 * hb) * 0.5;
    });
  }
  function freePerches(z, self, px) {
    const room = Math.max(90, px * 1.3);
    return perchSpots(z, px).filter((p) => crowdAt(p[0], p[1], self) >= room && !perchHidden(p[0], p[1], self));
  }
  /* 이 종의 새가 지금 앉을 수 있는 빈자리 수 (spawner.choose) */
  function perchRoom(id) {
    const z = zoneOf(Shh.species[id].habitat);
    return z.points ? freePerches(z, null, perchPx(id, z)).length : 0;
  }

  /* 종의 서식 자리에서, 다른 친구와 가장 덜 겹치는 곳을 고른다 */
  function place(sp) {
    const z = zoneOf(sp.habitat);
    const px = Shh.char.basePx(sp.id);
    let best = null;
    if (z.points) {
      /* 빈 가지 가운데 아무 데나(덜 붐빌수록 조금 더). 예전처럼 늘 가장 먼 끝자리만 고르면 새들이 같은 몇 자리만 쓴다 */
      freePerches(z, null, perchPx(sp.id, z)).forEach((p) => {
        const d = Math.min(crowdAt(p[0], p[1]), 600) * 0.4 + rnd(0, 320);
        if (!best || d > best.d) best = { x: p[0], y: p[1], d };
      });
      /* 빈자리가 없을 때(미리보기처럼 choose를 거치지 않을 때)만 예전처럼 가장 덜 붐비는 자리 */
      if (!best) z.points.forEach((p) => {
        const d = gap(p[0], p[1]) + rnd(0, 40);
        if (p[0] > view.x0 + 60 && p[0] < view.x1 - 60 && (!best || d > best.d)) best = { x: p[0], y: p[1], d };
      });
      if (best) return { x: best.x, y: best.y, s: depthAt(z, best.y), zone: z };
    }
    const mx = Math.max(110, px * 0.5);
    const x0 = Math.max(view.x0 + mx, z.x ? z.x[0] * W : 0), x1 = Math.min(view.x1 - mx, z.x ? z.x[1] * W : W);
    const y0 = Math.max(z.y[0] * H, view.y0 + px * 0.9), y1 = Math.min(z.y[1] * H, view.y1 - 70);
    const box = signBox();
    for (let i = 0; i < 16; i++) {
      const x = rnd(x0, x1), y = rnd(y0, Math.max(y0 + 1, y1));
      if (inHide(x, y, px * 0.3)) continue;
      if (underSign(box, x, y, px)) continue;
      if (!Shh.floats(sp) && blocksBird(sp.id, x, y, depthAt(z, y))) continue;   // 앉은 새 앞을 가리고 서지 않게(12-09)
      const d = gap(x, y, null, px) - (hidesAt(sp, x, y, depthAt(z, y), null) ? 400 : 0);   // 큰 친구 뒤에 숨거나 남을 가리는 자리는 뒤로(12-09)
      if (!best || d > best.d) best = { x, y, d };
    }
    if (!best) best = { x: rnd(x0, x1), y: rnd(y0, y1) };
    return { x: best.x, y: best.y, s: depthAt(z, best.y), zone: z };
  }

  /* 돌아다니기 (12-03 사용자 요청 "멀뚱멀뚱하지 않게"): 지금 자리에서 몇 걸음~화면 반쯤 떨어진, 다른 친구와 덜 겹치는 곳.
     땅 친구는 주로 옆으로, 물속·우주 친구는 위아래로도 떠다닌다. 덤불 안·표지판 밑은 고르지 않는다 */
  function roam(a) {
    const z = a.zone;
    if (!z || z.points || !z.y) return null;
    const px = a.px, base = Shh.char.basePx(a.id), float = Shh.floats(a.sp);
    const slow = a.sp.move === 'burrow' && a.sp.habitat === 'floor';   // 불가사리·성게: 조금씩 기어간다
    const bird = !!a.home;   // 땅에 내려와 노는 새(12-09): 콩콩 몇 걸음씩
    const far = slow ? [70, 220] : (bird ? [60, 240] : (float ? [140, 560] : [170, 780]));
    const mx = Math.max(110, px * 0.5);
    const x0 = Math.max(view.x0 + mx, z.x ? z.x[0] * W : 0), x1 = Math.min(view.x1 - mx, z.x ? z.x[1] * W : W);
    const y0 = Math.max(z.y[0] * H, view.y0 + base * 0.9), y1 = Math.max(y0 + 1, Math.min(z.y[1] * H, view.y1 - 70));
    if (x1 <= x0) return null;
    const box = signBox();
    let best = null;
    for (let i = 0; i < 12; i++) {
      const ang = rnd(0, Math.PI * 2), r = rnd(far[0], far[1]);
      const x = clamp(a.x + Math.cos(ang) * r, x0, x1);
      const y = clamp(a.y + Math.sin(ang) * r * (float ? 0.55 : 0.22), y0, y1);
      if (Math.hypot(x - a.x, y - a.y) < far[0] * 0.6) continue;
      if (inHide(x, y, px * 0.3) || underSign(box, x, y, px)) continue;
      if (!float && !bird && blocksBird(a.id, x, y, z.depth === undefined ? depthAt(z, y) : a.s, a)) continue;   // 앉은 새 앞은 피해 선다(12-09)
      const g = gap(x, y, a, px);
      let score = Math.min(g, 380) + (g > 0 ? rnd(0, 140) : 0);   // 다른 친구와 겹칠 자리는 운으로 뽑히지 않게(12-09)
      if (hidesAt(a.sp, x, y, z.depth === undefined ? depthAt(z, y) : a.s, a)) score -= 400;   // 큰 친구 뒤·남을 가리는 자리는 뒤로
      if (!best || score > best.score) best = { x, y, score };
    }
    if (!best) return null;
    /* 물속·우주(깊이 범위)는 가까워졌다 멀어졌다 조금씩, 땅은 세로 위치로 원근 */
    const s = Array.isArray(z.depth) ? clamp(a.s + rnd(-0.08, 0.08), z.depth[0], z.depth[1]) : (z.depth === undefined ? depthAt(z, best.y) : a.s);
    return { x: best.x, y: best.y, s, zone: z };
  }

  /* 지금 자리에서 조금 옮긴 자리 (가끔 하는 행동: 짧게 자리 옮기기) */
  function nudge(a, dx, dy) {
    const z = a.zone;
    if (!z || z.points || !z.y) return null;
    const mx = Math.max(110, a.px * 0.5);
    const x = clamp(a.x + dx, Math.max(view.x0 + mx, z.x ? z.x[0] * W : 0), Math.min(view.x1 - mx, z.x ? z.x[1] * W : W));
    const y = clamp(a.y + dy, z.y[0] * H, Math.min(z.y[1] * H, view.y1 - 70));
    if (inHide(x, y, a.px * 0.3)) return null;
    if (underSign(signBox(), x, y, a.px)) return null;
    return { x, y, s: z.depth === undefined ? depthAt(z, y) : a.s, zone: z };
  }

  /* 날고 있는 다른 새와 다른 하늘 높이(12-09): 몇 번 뽑아 다른 새들의 높이(band)에서 가장 먼 값 */
  function skyBand(a, lo, hi) {
    const used = actors.filter((b) => b !== a && b.flying && typeof b.band === 'number').map((b) => b.band);
    let best = null;
    for (let i = 0; i < 8; i++) {
      const y = rnd(lo, Math.max(lo + 1, hi));
      const d = used.reduce((m, u) => Math.min(m, Math.abs(u - y)), 9999);
      if (!best || d > best.d) best = { y, d };
    }
    return best.y;
  }
  /* 날아가는 길의 점이 표지판에 가리지 않게: 표지판 아래로 내린다 (표지판은 끌어서 옮길 수 있어 그때그때 잰다) */
  const belowSign = (via, px) => {
    const box = signBox();
    if (box) via.forEach((p) => { if (p.x > box.x0 - 80 && p.x < box.x1 + 80) p.y = Math.max(p.y, box.y1 + px + 16); });
    return via;
  };

  /* 새가 가끔 날아오르는 길 (12-03, 12-09 사용자 「동선을 다양하게」): 비어 있는 다른 가지(지붕·바위)에 앉는다.
     - 짧게(45%): 가까운 가지로 낮은 무지개 한 번
     - 크게: 가운데 쪽으로 크게 돌기 · 바깥쪽으로 나갔다 돌아오기 · 제자리 위에서 한 바퀴 휘돌기 가운데 하나
     - 날고 있는 다른 새와는 다른 높이로(skyBand), 방금 앉았던 두 자리는 덜 고른다(a.recent)
     - 땅에 내려왔던 새(forage)는 비스듬히 날아올라 빈 가지로. 빈 가지가 없으면 땅에서 더 논다(null)
     앉을 데가 없으면 하늘을 돌아 제자리로 온다. 하늘다람쥐(glide)는 돌지 않고 낮은 쪽 가지로 미끄러져 간다 */
  function flight(a) {
    const z = a.home || a.zone;
    if (!z || !z.points) return null;
    const grounded = a.zone !== z, px = perchPx(a.id, z);
    let spots = freePerches(z, a, px).filter((p) => Math.hypot(a.x - p[0], a.y - p[1]) > 12);
    if (a.sp.glide && !grounded) { const down = spots.filter((p) => p[1] > a.y - 40); if (down.length) spots = down; }   // 미끄러지기는 위로 못 간다
    if (!spots.length) {
      if (grounded) return null;
      spots = [[a.x, a.y]];
    }
    const recent = a.recent || [];
    const short = !grounded && Math.random() < 0.45;
    let best = null;
    spots.forEach((p) => {
      const d = Math.hypot(p[0] - a.x, p[1] - a.y);
      let score = Math.min(crowdAt(p[0], p[1], a), 500) * 0.4 + rnd(0, 320);
      if (recent.some((r) => Math.abs(r[0] - p[0]) < 4 && Math.abs(r[1] - p[1]) < 4)) score -= 260;
      if (short) score -= d * 0.4;
      if (!best || score > best.score) best = { x: p[0], y: p[1], score, d };
    });
    const ceil = Math.max(view.y0 + px * 0.8 + 20, 120);
    const top = Math.max(ceil, Math.min(250, Math.min(a.y, best.y) - 90));   // 높은 가지(소나무 잎 방석 등) 둘레에선 조금 더 높이
    const low = Math.max(top + 80, Math.min(H * 0.42, Math.min(a.y, best.y) - px * 0.6));
    const sx = (x) => clamp(x, view.x0 + 140, view.x1 - 140);
    const sy = (y) => clamp(y, ceil, H * 0.8);
    const side = a.x < (view.x0 + view.x1) / 2 ? 1 : -1;   // 화면 가운데 쪽
    let via, band;
    if (a.sp.glide) {   // 미끄러지기: 가운데가 살짝 처진 한 번의 곡선
      via = [{ x: sx((a.x + best.x) / 2), y: (a.y + best.y) / 2 + rnd(50, 110) }];
      if (Math.abs(best.x - a.x) < 200) via.unshift({ x: sx(a.x + side * rnd(260, 420)), y: a.y + rnd(30, 70) });
      band = via[0].y;
    } else if (grounded) {   // 땅에서 가지로: 비스듬히 날아올라 한 번 휘어 앉는다
      band = skyBand(a, Math.max(top, best.y - 230), Math.max(top + 1, best.y - 70));
      via = [{ x: sx(a.x + (best.x - a.x) * 0.25 + rnd(-60, 60)), y: sy(Math.min(a.y - 90, (a.y + band) / 2)) }, { x: sx(a.x + (best.x - a.x) * 0.7 + rnd(-60, 60)), y: band }];
    } else if (short && best.d > 12 && best.d < 640) {   // 짧게: 낮은 무지개 한 번
      band = skyBand(a, sy(Math.min(a.y, best.y) - 170), sy(Math.min(a.y, best.y) - 60));
      via = [{ x: (a.x + best.x) / 2 + rnd(-40, 40), y: band }];
    } else {
      band = skyBand(a, top, low);
      const r = Math.random();
      if (r < 0.5) {   // 가운데 쪽으로 날아올라 크게 돌아
        const far = sx(a.x + side * rnd(480, 900));
        via = [{ x: sx(a.x + side * rnd(140, 260)), y: sy(rnd(band + 40, low + 40)) }, { x: far, y: band }, { x: sx((far + best.x) / 2 + rnd(-120, 120)), y: sy(rnd(band + 20, low)) }];
      } else if (r < 0.75) {   // 바깥쪽으로 나갔다가 돌아 들어와
        const out = sx(a.x - side * rnd(160, 320));
        via = [{ x: out, y: sy(rnd(band + 30, low)) }, { x: sx((out + best.x) / 2), y: band }, { x: sx(best.x + (best.x >= a.x ? 1 : -1) * rnd(60, 160)), y: sy(rnd(band + 20, low)) }];
      } else {   // 제자리 위에서 한 바퀴 휘돌고
        const R = rnd(100, 160), cx = sx(a.x + side * R * 0.9), cy = band + R;
        via = [{ x: sx(cx - side * R), y: sy(cy) }, { x: cx, y: sy(band) }, { x: sx(cx + side * R), y: sy(cy) }, { x: cx, y: sy(cy + R * 0.55) }, { x: sx(cx - side * R * 0.6), y: sy(cy - R * 0.2) }, { x: sx((cx + best.x) / 2), y: sy(rnd(band, low)) }];
      }
    }
    belowSign(via, px);
    let len = 0, prev = a;
    via.concat([best]).forEach((p) => { len += Math.hypot(p.x - prev.x, p.y - prev.y); prev = p; });
    const dur = clamp(len / (a.sp.glide ? 320 : 380), a.sp.glide ? 1.8 : (via.length === 1 ? 1.4 : 3.2), 7.5);
    return { x: best.x, y: best.y, s: depthAt(z, best.y), zone: z, via, dur, band };
  }

  /* 땅에 내려앉기 (12-09 사용자 「동선을 다양하게」): 작은 새(forage 'hop')는 땅에 내려와 콩콩 뛰며 쪼고, 큰 새('sit')는 내려앉아 쉰다.
     땅 친구와 덜 겹치는 곳으로, 한 번 떠올랐다가 비스듬히 내려앉는다. 땅이 붐비면 내려오지 않는다 */
  function landing(a) {
    const gz = Shh.theme(current).zones.ground;
    if (!gz || !gz.y || !a.home) return null;
    const base = Shh.char.basePx(a.id), mx = Math.max(110, base * 0.5);
    const x0 = Math.max(view.x0 + mx, gz.x ? gz.x[0] * W : 0), x1 = Math.min(view.x1 - mx, gz.x ? gz.x[1] * W : W);
    const y0 = Math.max(gz.y[0] * H, view.y0 + base * 0.9), y1 = Math.max(y0 + 1, Math.min(gz.y[1] * H, view.y1 - 70));
    if (x1 <= x0) return null;
    const box = signBox();
    let best = null;
    for (let i = 0; i < 14; i++) {
      const x = clamp(a.x + rnd(-700, 700), x0, x1), y = rnd(y0, y1);
      if (inHide(x, y, base * 0.3) || underSign(box, x, y, base)) continue;
      if (hidesAt(a.sp, x, y, depthAt(gz, y), a)) continue;   // 큰 친구 뒤엔 내려앉지 않는다(12-09)
      const g = gap(x, y, a, base * depthAt(gz, y)), score = Math.min(g, 300) + rnd(0, 120);
      if (!best || score > best.score) best = { x, y, g, score };
    }
    if (!best || best.g < 70) return null;
    const px = base * depthAt(gz, best.y);
    const via = belowSign([{ x: clamp(a.x + (best.x - a.x) * 0.4 + rnd(-60, 60), view.x0 + 100, view.x1 - 100), y: Math.max(Math.min(a.y, best.y) - rnd(50, 130), 150) }], px);
    const len = Math.hypot(via[0].x - a.x, via[0].y - a.y) + Math.hypot(best.x - via[0].x, best.y - via[0].y);
    return { x: best.x, y: best.y, s: depthAt(gz, best.y), zone: gz, via, dur: clamp(len / 360, 1.6, 4), band: via[0].y };
  }

  function nearestHide(x, limit) {
    let best = null;
    hides().forEach((hd) => { const d = Math.abs(hd.x - x); if (d < (limit || 9999) && (!best || d < best.d)) best = { hd, d }; });
    return best && best.hd;
  }
  const sideX = (x, px) => (x < (view.x0 + view.x1) / 2 ? view.x0 - px * 0.7 : view.x1 + px * 0.7);

  /* 등장 계획 (6-1). 가끔·아주 귀해요 등급은 빼꼼(peek)으로 나온다 */
  function entrance(sp, to) {
    const px = Shh.char.basePx(sp.id) * to.s;
    const land = !to.zone.points && !Shh.floats(sp) && sp.move !== 'fly';
    const style = sp.move === 'group' ? (sp.habitat === 'water' ? 'swim' : 'fly') : sp.move;
    const plan = { style, to, from: { x: sideX(to.x, px), y: to.y, s: to.s } };
    const hd = land && fitsHide(sp) ? nearestHide(to.x, 760) : null;

    if (sp.rarity !== 'common') {
      if (hd) {
        const x = clamp(to.x, hd.x - hd.w * 0.25, hd.x + hd.w * 0.25), full = Shh.char.basePx(sp.id);
        plan.peek = { at: { x, y: hd.top + full * 1.12 }, out: { x, y: hd.top + full * 0.3 }, s: 1 };
        if (style !== 'walk' && style !== 'hop') plan.style = 'walk';
      } else {
        const ex = plan.from.x, inward = ex < to.x ? 1 : -1;
        plan.peek = { at: { x: ex, y: to.y }, out: { x: ex + inward * px * 0.62, y: to.y }, s: to.s };
        if (style === 'burrow' || style === 'float') plan.style = Shh.floats(sp) ? 'swim' : 'walk';
      }
      return plan;
    }
    if (style === 'hop' && hd) plan.from = { x: clamp(to.x, hd.x - hd.w * 0.3, hd.x + hd.w * 0.3), y: hd.top + Shh.char.basePx(sp.id) * 1.1, s: 1 };
    else if (style === 'fly') plan.from = { x: to.x + (Math.random() < 0.5 ? -1 : 1) * rnd(500, 800), y: view.y0 - px - 40, s: to.s };
    else if (style === 'swim') plan.from.y = clamp(to.y + rnd(-140, 140), H * 0.12, H * 0.9);
    return plan;
  }

  /* 퇴장 계획. 도망(6-1)과 조용한 퇴장이 함께 쓴다 */
  function exit(a) {
    const sp = a.sp, px = a.px;
    const land = !a.zone.points && !Shh.floats(sp) && sp.move !== 'fly';
    if (sp.move === 'burrow') return { style: 'burrow' };
    if (sp.move === 'float') return { style: 'sink' };
    if (Shh.swims(sp)) return { style: 'swim', to: { x: sideX(a.x, px), y: clamp(a.y + rnd(-80, 80), H * 0.1, H * 0.92), s: a.s } };
    if (sp.move === 'fly' || sp.move === 'group' || a.zone.points) return { style: 'fly', to: { x: a.x + (a.x < W / 2 ? -1 : 1) * rnd(260, 520), y: view.y0 - px - 60, s: a.s } };
    const hd = land && fitsHide(sp) && (sp.move === 'hop' || sp.rarity !== 'common') ? nearestHide(a.x, 700) : null;
    if (hd) return { style: sp.move === 'hop' ? 'hop' : 'walk', to: { x: clamp(a.x, hd.x - hd.w * 0.3, hd.x + hd.w * 0.3), y: hd.top + Shh.char.basePx(sp.id) * 1.12, s: 1 } };
    return { style: sp.move === 'hop' ? 'hop' : 'walk', to: { x: sideX(a.x, px), y: a.y, s: a.s } };
  }

  /* 도망 계획 (12-03 사용자 요청 "놀라서 화면 밖으로 뛰어가거나 날아가거나 달아나는 모션"):
     덤불 뒤·땅속으로 숨지 않고, 가까운 화면 끝 밖으로 달아난다.
     run 달리기 · hop 깡충깡충 · fly 날아오름 · dash 쏜살같이(물속·우주) · jet 해파리 솟구침 · roll 데굴데굴(불가사리·성게) */
  function fleeExit(a) {
    const sp = a.sp, px = a.px;
    const side = a.x < (view.x0 + view.x1) / 2 ? -1 : 1;
    const outX = side < 0 ? view.x0 - px * 0.75 - 60 : view.x1 + px * 0.75 + 60;
    const up = { x: a.x + side * rnd(380, 720), y: view.y0 - px - 80, s: a.s };
    if (sp.habitat === 'water') {
      if (sp.move === 'float') return { style: 'jet', to: { x: a.x + side * rnd(140, 300), y: view.y0 - px - 60, s: a.s } };
      return { style: 'dash', to: { x: outX, y: clamp(a.y + rnd(-110, 70), H * 0.12, H * 0.9), s: a.s } };
    }
    if (Shh.floats(sp)) {   // 우주·하늘: 까치 떼는 날갯짓하며, 나머지는 금빛 줄을 그으며 쌩
      if (sp.move === 'group') return { style: 'fly', to: up };
      return { style: 'dash', to: { x: outX, y: clamp(a.y - rnd(40, 220), H * 0.04, H * 0.85), s: a.s } };
    }
    if (a.zone.points || sp.move === 'fly' || sp.move === 'group') return { style: 'fly', to: up };
    if (sp.move === 'burrow' && sp.habitat === 'floor') return { style: 'roll', to: { x: outX, y: a.y, s: a.s } };
    return { style: sp.move === 'hop' || sp.roam === 'hop' ? 'hop' : 'run', to: { x: outX, y: a.y, s: a.s } };
  }

  /* ───────── 배우 만들기 ───────── */
  function spawn(id, to, opt) {
    const sp = Shh.species[id];
    const host = $('scene-actors');
    if (!sp || !host) return null;
    const G = Shh.motion.G;
    const px = Shh.char.basePx(id);
    const el = document.createElement('div');
    el.className = 'actor';
    el.innerHTML = '<div class="actor-flip"><div class="actor-body" style="width:' + px.toFixed(1) + 'px;height:' + px.toFixed(1) + 'px;left:' + (-px / 2).toFixed(1) + 'px;top:' + (-px * 0.94).toFixed(1) + 'px"></div></div><div class="actor-bubble">!</div>';
    const flip = el.firstChild, body = flip.firstChild, bubble = el.lastChild;

    /* 무리 생물(A5): 3~5개체가 한 묶음으로, 1마리로 센다 */
    const n = sp.group ? Math.round(rnd(sp.group[0], sp.group[1])) : 1;
    const members = [];
    for (let i = 0; i < n; i++) {
      const m = document.createElement('div');
      m.className = 'actor-member';
      m.innerHTML = Shh.char.svg(id);
      body.appendChild(m);
      if (i > 0) G.set(m, { x: -px * (0.34 + 0.3 * Math.floor((i + 1) / 2)) + rnd(-8, 8), y: (i % 2 ? -1 : 1) * px * (0.2 + 0.1 * Math.floor((i - 1) / 2)) + rnd(-6, 6), scale: rnd(0.8, 0.95) });
      members.push({ el: m, rig: Shh.motion.rig(m.firstChild) });
    }
    const anc = body.querySelector('[data-anchor="bubble"]');
    const k = px / 200;
    const a = {
      uid: seq++, id, sp, el, flip, body, bubble, members,
      x: to.x, y: to.y, s: to.s, px: px * to.s, dir: 1, zone: to.zone || zoneOf(sp.habitat),
      home: (to.zone || zoneOf(sp.habitat)).points ? (to.zone || zoneOf(sp.habitat)) : null,   // 나뭇가지·지붕 새의 제 자리(땅에 내려와도 남는다, 12-09)
      anchor: anc ? [(Number(anc.getAttribute('cx')) - 100) * k, (Number(anc.getAttribute('cy')) - 188) * k] : [0, -px * 0.8],
      state: 'new', born: performance.now(), preview: !!(opt && opt.preview), tl: null
    };
    retag(a);
    G.set(el, { x: to.x, y: to.y, scale: to.s, opacity: 0 });
    el.style.setProperty('--pen', Shh.char.penWidth(id, to.s).toFixed(2) + 'px');   // 펜 선이 화면에서 비슷한 굵기로
    el.style.zIndex = zOf(a);
    host.appendChild(el);
    actors.push(a);
    return a;
  }
  /* 그림 친구 이름표 (12-09 사용자 요청): 머리 바로 위의 작은 표. 좌우로 뒤집히지 않게 flip 밖에 둔다.
     이름은 종(sp.tag, drawings.js)에 있고, 고치면 무대에 있는 친구도 retag로 바로 바뀐다 */
  function retag(a) {
    const text = a.sp.tag || '';
    if (!text) { if (a.tag) { a.el.removeChild(a.tag); a.tag = null; } return; }
    if (!a.tag) {
      a.tag = document.createElement('div');
      a.tag.className = 'actor-tag';
      a.el.appendChild(a.tag);
    }
    a.tag.textContent = text;
    /* 몸 판(높이 px)에서 그림 꼭대기까지: 발이 판의 0.95, 그림 키가 판의 tall/200 */
    a.tag.style.top = (Shh.char.basePx(a.id) * (0.01 - a.sp.tall / 200) - 6).toFixed(1) + 'px';
  }
  /* 앞뒤 순서 = 세로 위치(A7). 물속·우주는 크기가 큰 쪽이 앞 */
  function zOf(a) { return String(Math.round(Shh.floats(a.sp) ? 200 + a.s * 600 : a.y)); }

  function remove(a) {
    if (!a || a.state === 'gone') return;
    a.state = 'gone';
    Shh.motion.killActor(a);
    Shh.motion.haltIdle(a);
    a.members.forEach((m) => { m.rig.dead = true; });
    a.el.remove();
    const i = actors.indexOf(a);
    if (i >= 0) actors.splice(i, 1);
  }
  function clear(fade) {
    actors.slice().forEach((a) => {
      if (!fade) { remove(a); return; }
      a.state = 'leaving';
      Shh.motion.G.to(a.el, { opacity: 0, duration: 0.4, onComplete: () => remove(a) });
    });
  }

  Shh.stage = {
    W, H, actors,
    get view() { return view; },
    get themeId() { return current; },
    apply, swatch, fit, refreshScene,
    place, nudge, roam, flight, landing, perchRoom, entrance, exit, fleeExit, spawn, remove, clear, zOf, nearestHide, retag
  };
})();
