/* 쉿! 친구들이 와요 — characters.js
   부품 함수 h, 조립 틀 kit, Shh.defineSpecies, SVG 생성 (PRD 5장)
   - 말랑 플랫(5-1) + 바깥 선과 명암: 그라데이션·필터 없음. 친구 둘레에만 먹색 선, 몸·머리·다리 아래쪽에 그늘 한 겹.
     (PRD 5-1은 「외곽선 없음」, 12-03엔 부위마다 펜 선이었으나 2026-12-08 사용자가 비교 그림을 보고 「바깥 선 + 명암(B)」으로 정함 → 아래 penLines)
   - 캐릭터 1종 = viewBox 0 0 200 200, 기준점은 발 가운데(100, 188), 기본은 오른쪽을 본다 (5-6).
   - 얼굴 부품(5-3)은 face() 한 곳에서 만들어 36종의 눈·볼·입이 같아 보이게 한다. */
(function () {
  'use strict';

  const INK = '#3B2F2F', LIGHT = '#FFFDF8', BLUSH = '#FF9AA2', SIL = '#CFC8C0';
  const LINE = '#4A3A33';   // 친구 바깥 선: 눈(INK)보다 조금 연한 먹색(12-08 비교 그림 B)
  const r1 = (v) => Math.round(v * 10) / 10;

  /* ───────── 색 ───────── */
  function toHsl(hex) {
    const v = parseInt(hex.slice(1), 16);
    const r = (v >> 16 & 255) / 255, g = (v >> 8 & 255) / 255, b = (v & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let hh = max === r ? (g - b) / d + (g < b ? 6 : 0) : (max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    return [hh / 6, s, l];
  }
  function fromHsl(hh, s, l) {
    const f = (p, q, t) => {
      t = (t + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const to = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
    return ('#' + to(f(p, q, hh + 1 / 3)) + to(f(p, q, hh)) + to(f(p, q, hh - 1 / 3))).toUpperCase();
  }
  /* 5-7: 음영색은 기본색의 명도를 10~12% 낮춰 자동 계산 */
  function shade(hex, amt) { const c = toHsl(hex); return fromHsl(c[0], c[1], Math.max(0.12, c[2] - (amt || 0.11))); }
  function tint(hex, amt) { const c = toHsl(hex); return fromHsl(c[0], c[1] * 0.9, Math.min(0.96, c[2] + (amt || 0.1))); }

  /* ───────── 부품 함수 h (5-7) ───────── */
  const rot = (deg, cx, cy) => (deg ? ' transform="rotate(' + deg + ' ' + cx + ' ' + cy + ')"' : '');
  const op = (o) => (o === undefined || o === 1 ? '' : ' opacity="' + o + '"');

  const h = {
    INK, LIGHT, shade, tint,

    /* 부위 그룹. pivot은 회전 중심(관절)의 viewBox 좌표 */
    part: (name, content, pivot) =>
      '<g data-part="' + name + '"' + (pivot ? ' data-pivot="' + r1(pivot[0]) + ' ' + r1(pivot[1]) + '"' : '') + '>' + content + '</g>',

    shadow: (cx, cy, rx) =>
      '<ellipse data-part="shadow" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + r1(rx * 0.2) + '" fill="' + INK + '" opacity=".13"/>',

    ellipse: (cx, cy, rx, ry, fill, deg, o) =>
      '<ellipse cx="' + r1(cx) + '" cy="' + r1(cy) + '" rx="' + r1(rx) + '" ry="' + r1(ry) + '" fill="' + fill + '"' + rot(deg, r1(cx), r1(cy)) + op(o) + '/>',

    circle: (cx, cy, r, fill, o) =>
      '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="' + fill + '"' + op(o) + '/>',

    blob: (d, fill, o) => '<path d="' + d + '" fill="' + fill + '"' + op(o) + '/>',

    /* 끝이 둥근 선. 수염·줄무늬처럼 '무늬'로 쓴다 → 펜 선을 두르지 않는다 */
    line: (d, color, w, o, cls) =>
      '<path' + (cls ? ' class="' + cls + '"' : '') + ' d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 2.4) + '" stroke-linecap="round" stroke-linejoin="round"' + op(o) + '/>',

    /* 굵은 선으로 그린 '몸'(다리·꼬리·뿔·촉수). 무늬와 달리 펜 선을 두른다 */
    limb: (d, color, w, o) => h.line(d, color, w, o, 's'),

    pill: (x1, y1, x2, y2, w, color) => h.limb('M' + r1(x1) + ' ' + r1(y1) + ' L' + r1(x2) + ' ' + r1(y2), color, w),

    /* 도형 문자열의 첫 태그에 class를 붙인다. 'i' = 안쪽 가는 선(배·주둥이), 'm' = 선 없는 무늬 */
    cls: (str, c) => str.replace(/^<(\w+)/, '<$1 class="' + c + '"'),

    /* 5-3 눈: 짙은 갈색 세로 타원 + 흰 하이라이트 2개(큰 점 35%, 작은 점 15%) */
    eye(cx, cy, r) {
      r = r || 5;
      const ry = r * 1.2;
      return '<g data-part="eye"><g class="eye-in">' +
        h.ellipse(cx, cy, r, ry, INK) +
        h.circle(cx - r * 0.3, cy - ry * 0.36, r * 0.35, LIGHT) +
        h.circle(cx + r * 0.34, cy + ry * 0.28, r * 0.16, LIGHT) + '</g></g>';
    },

    blush: (cx, cy, r) => h.ellipse(cx, cy, r || 6.5, (r || 6.5) * 0.62, BLUSH, 0, 0.55),

    mouth(cx, cy, type) {
      if (type === 'smile') return h.line('M' + r1(cx - 4) + ' ' + r1(cy) + ' Q' + r1(cx) + ' ' + r1(cy + 4.5) + ' ' + r1(cx + 4) + ' ' + r1(cy), INK, 2.2);
      if (type === 'o') return h.ellipse(cx, cy + 1, 2.6, 3.2, INK);
      /* 기본 'ω' */
      return h.line('M' + r1(cx - 5.5) + ' ' + r1(cy) + ' q2.75 4 5.5 0 q2.75 4 5.5 0', INK, 2.2);
    },

    nose: (cx, cy, r, fill) => h.ellipse(cx, cy, r || 3, (r || 3) * 0.72, fill || INK),

    /* 귀: round · long · leaf · pointy-soft. s는 크기 배율, inner는 안쪽 색 */
    ear(cx, cy, type, fill, inner, deg, s) {
      s = s || 1;
      let out;
      if (type === 'long') {
        out = h.ellipse(cx, cy - 20 * s, 7.5 * s, 24 * s, fill) + (inner ? h.ellipse(cx, cy - 19 * s, 3.6 * s, 16 * s, inner) : '');
      } else if (type === 'leaf') {   /* 사슴·염소·송아지의 나뭇잎 모양 귀 */
        out = h.ellipse(cx, cy - 9 * s, 8.5 * s, 16 * s, fill) + (inner ? h.ellipse(cx, cy - 8 * s, 4.4 * s, 10.5 * s, inner) : '');
      } else if (type === 'pointy-soft') {
        const p = (k) => 'M' + r1(cx - 11 * s * k) + ' ' + r1(cy + 6 * s) + ' Q' + r1(cx - 8 * s * k) + ' ' + r1(cy - 15 * s * k) + ' ' + r1(cx) + ' ' + r1(cy - 18 * s * k) +
          ' Q' + r1(cx + 8 * s * k) + ' ' + r1(cy - 15 * s * k) + ' ' + r1(cx + 11 * s * k) + ' ' + r1(cy + 6 * s) + 'Z';
        out = h.blob(p(1), fill) + (inner ? h.blob(p(0.55), inner) : '');
      } else {
        out = h.circle(cx, cy, 10.5 * s, fill) + (inner ? h.circle(cx, cy + 1 * s, 5.8 * s, inner) : '');
      }
      return deg ? '<g' + rot(deg, cx, cy) + '>' + out + '</g>' : out;
    },

    foot: (cx, cy, rx, fill) => h.ellipse(cx, cy, rx, rx * 0.58, fill),

    /* 짧고 굵은 다리 + 둥근 발 (5-2) */
    leg: (x, top, bottom, w, fill, footFill) =>
      h.pill(x, top, x, bottom - w * 0.3, w, fill) + h.foot(x + w * 0.18, bottom - w * 0.18, w * 0.72, footFill || fill),

    tail(type, x, y, fill, s) {
      s = s || 1;
      if (type === 'short') return h.circle(x, y, 9 * s, fill);
      if (type === 'curl') return h.limb('M' + x + ' ' + y + ' q' + r1(-14 * s) + ' ' + r1(-4 * s) + ' ' + r1(-12 * s) + ' ' + r1(-18 * s) + ' q' + r1(3 * s) + ' ' + r1(-12 * s) + ' ' + r1(12 * s) + ' ' + r1(-8 * s), fill, 7 * s);
      /* bushy: 몸 뒤에서 위로 말려 올라가는 풍성한 꼬리 */
      return h.blob('M' + x + ' ' + y + ' c' + r1(-40 * s) + ' ' + r1(-8 * s) + ' ' + r1(-44 * s) + ' ' + r1(-66 * s) + ' ' + r1(-12 * s) + ' ' + r1(-78 * s) +
        ' c' + r1(24 * s) + ' ' + r1(-8 * s) + ' ' + r1(32 * s) + ' ' + r1(28 * s) + ' ' + r1(20 * s) + ' ' + r1(54 * s) + 'Z', fill);
    },

    wing: (d, fill) => h.blob(d, fill),
    /* 펼친 날개(12-03 사용자 요청 "날아다닐 땐 날개를 펴고"): 어깨(sx, sy)에서 위로 뻗고, 뒤(왼쪽) 가장자리에 둥근 깃이 셋.
       L = 길이, W = 너비. 깃 사이에는 가는 선(무늬)을 긋는다. kit.bird가 날 때만 보이게 쓴다 */
    openWing(sx, sy, L, W, fill) {
      const P = (x, y) => [sx + x * W, sy + y * L];
      const f = (p) => r1(p[0]) + ' ' + r1(p[1]);
      const base = P(0.36, 0.1), tip = P(-0.04, -1);
      const v = [tip, P(-0.52, -0.82), P(-0.88, -0.52), P(-1, -0.18), P(-0.52, 0.12)];   // 깃과 깃 사이(골)
      let d = 'M' + f(base) + ' C' + f(P(0.66, -0.36)) + ' ' + f(P(0.46, -0.94)) + ' ' + f(tip);
      for (let i = 1; i < v.length; i++) {
        const a = v[i - 1], b = v[i], dx = b[0] - a[0], dy = b[1] - a[1], k = i === v.length - 1 ? 0.18 : 0.3;
        d += ' Q' + f([(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]) + ' ' + f(b);   // 바깥으로 부푼 깃 끝
      }
      d += ' Q' + f(P(-0.06, 0.34)) + ' ' + f(base) + 'Z';
      const root = P(-0.14, -0.06);
      const lines = v.slice(1, 4).map((p) => 'M' + f(root) + ' L' + f([root[0] + (p[0] - root[0]) * 0.62, root[1] + (p[1] - root[1]) * 0.62])).join(' ');
      return h.blob(d, fill) + h.line(lines, shade(fill, 0.14), 2.2);
    },
    fin: (d, fill) => h.blob(d, fill),
    spots: (list, fill, o) => list.map((p) => h.circle(p[0], p[1], p[2] || 3, fill, o)).join(''),
    stripes: (list, color, w, o) => list.map((d) => h.line(d, color, w || 4, o)).join(''),

    /* 부리: 오른쪽을 향한 말랑한 세모 */
    beak(cx, cy, s, fill, deg) {
      s = s || 1;
      return '<path d="M' + r1(cx) + ' ' + r1(cy - 4.6 * s) + ' Q' + r1(cx + 10 * s) + ' ' + r1(cy - 2 * s) + ' ' + r1(cx + 11 * s) + ' ' + r1(cy) +
        ' Q' + r1(cx + 10 * s) + ' ' + r1(cy + 2 * s) + ' ' + r1(cx) + ' ' + r1(cy + 4.6 * s) + ' Q' + r1(cx - 3 * s) + ' ' + r1(cy) + ' ' + r1(cx) + ' ' + r1(cy - 4.6 * s) + 'Z" fill="' + fill + '"' + rot(deg, cx, cy) + '/>';
    },

    /* 별 모양 path 자료: 꼭짓점 n개(기본 5), 바깥 반지름 R, 안쪽 반지름 r, 첫 꼭짓점 각도 rot(기본 위쪽) — 크리스마스·우주 테마 */
    starD(cx, cy, R, r, n, rot) {
      let d = '';
      const k = n || 5, a0 = (rot === undefined ? -90 : rot) * Math.PI / 180;
      for (let i = 0; i < k * 2; i++) {
        const a = a0 + i * Math.PI / k, rr = i % 2 ? r : R;
        d += (i ? 'L' : 'M') + r1(cx + rr * Math.cos(a)) + ' ' + r1(cy + rr * Math.sin(a));
      }
      return d + 'Z';
    },
    /* 끝이 둥근 통통한 별: 같은 색 둥근 선으로 모서리를 굴린다(펜 선은 .ow로 따라 둥글게) */
    star: (cx, cy, R, r, fill, round, n, rot) => '<path d="' + h.starD(cx, cy, R, r, n, rot) + '" fill="' + fill + '" stroke="' + fill + '" stroke-width="' + (round || 8) + '" stroke-linejoin="round"/>',

    /* '!' 말풍선 자리 (5-6) */
    anchor: (x, y) => '<circle data-anchor="bubble" cx="' + x + '" cy="' + y + '" r=".1" fill="none"/>',

    /* 얼굴 한 벌: 눈(뜬 눈·웃는 눈·감은 눈) + 볼터치 + 입(기본·놀람) + '휴~' 입김.
       표정 4종(5-3)은 svg의 data-face = base · happy · surprise · relief 로 바꾼다. */
    face(o) {
      const r = o.r || 5;
      const eyes = o.eyes.map((e) => h.eye(e[0], e[1], e[2] || r)).join('');
      const arc = (e, up) => {
        const k = e[2] || r;
        return up
          ? h.line('M' + r1(e[0] - k) + ' ' + r1(e[1] + k * 0.35) + ' Q' + r1(e[0]) + ' ' + r1(e[1] - k * 1.15) + ' ' + r1(e[0] + k) + ' ' + r1(e[1] + k * 0.35), INK, 2.6)
          : h.line('M' + r1(e[0] - k) + ' ' + r1(e[1] - k * 0.15) + ' Q' + r1(e[0]) + ' ' + r1(e[1] + k * 0.95) + ' ' + r1(e[0] + k) + ' ' + r1(e[1] - k * 0.15), INK, 2.6);
      };
      const happy = o.eyes.map((e) => arc(e, true)).join('');
      const closed = o.eyes.map((e) => arc(e, false)).join('');
      const blush = (o.blush || []).map((b) => h.blush(b[0], b[1], b[2])).join('');
      let mouth = '', mo = '', puff = '';
      if (o.mouth) {
        mouth = h.mouth(o.mouth[0], o.mouth[1], o.mouth[2] || 'w');
        mo = h.ellipse(o.mouth[0], o.mouth[1] + 1.5, 3, 3.8, INK);
      }
      const pf = o.puff || (o.mouth ? [o.mouth[0] + 15, o.mouth[1] + 3] : null);
      if (pf) puff = h.circle(pf[0], pf[1], 4.2, LIGHT, 0.92) + h.circle(pf[0] + 7.5, pf[1] - 3.5, 2.6, LIGHT, 0.92);
      return h.part('face',
        '<g class="f-eyes">' + eyes + '</g><g class="f-happy">' + happy + '</g><g class="f-closed">' + closed + '</g>' + blush +
        '<g class="f-mouth">' + mouth + '</g><g class="f-mouth-o">' + mo + '</g><g class="f-puff">' + puff + '</g>' + (o.extra || ''));
    }
  };

  /* ───────── 조립 틀 kit: 부품을 같은 비율(5-2)로 묶어 주는 뼈대 ─────────
     종마다 색·귀·꼬리·무늬 값만 바꿔 넣는다. 특이한 몸(게·불가사리 등)은 테마 파일에서 h로 직접 그린다. */
  const kit = {
    /* 머리 + 귀 + 얼굴. at = [cx, cy, rx, ry?] */
    head(c, o) {
      const cx = o.at[0], cy = o.at[1], rx = o.at[2], ry = o.at[3] || o.at[2];
      const fill = o.fill || c.base;
      const ears = (o.ears || []).map((e, i) =>
        h.part(i === 0 ? 'ear-l' : 'ear-r', h.ear(e.x, e.y, e.type || 'round', e.fill || fill, e.inner, e.deg, e.s), [e.x, e.y + 6])).join('');
      const ex1 = cx - rx * 0.24, ex2 = cx + rx * 0.46, ey = cy + ry * 0.14;
      const er = o.eyeR || Math.max(4.4, Math.min(6.4, rx * 0.155));
      const mx = cx + rx * 0.12, my = cy + ry * (o.mouthY || 0.5);
      let muzzle = '';
      if (o.snout) muzzle += h.cls(h.ellipse(mx + (o.snout.dx || 0), cy + ry * 0.5 + (o.snout.dy || 0), o.snout.rx, o.snout.ry, o.snout.fill || c.belly || LIGHT), 'i');
      if (o.nose) muzzle += h.nose(mx + (o.nose.dx || 0), cy + ry * 0.34 + (o.nose.dy || 0), o.nose.r, o.nose.fill);
      if (o.beak) muzzle += h.beak(cx + rx * (o.beak.dx === undefined ? 0.62 : o.beak.dx), cy + ry * (o.beak.dy === undefined ? 0.36 : o.beak.dy), o.beak.s || 1, o.beak.fill || '#F2A03D', o.beak.deg);
      /* 부리가 있으면 오른쪽 볼터치는 부리에 가려 뺀다. 어두운 털은 눈 둘레를 밝게(ring) 해 눈이 보이게 한다 */
      const bl = [[cx - rx * 0.56, cy + ry * 0.46, er * 1.25], [cx + rx * 0.8, cy + ry * 0.44, er * 1.05]];
      const blush = o.blush === false ? [] : (o.blush === 'both' || (!o.beak && o.blush !== 'left') ? bl : [bl[0]]);
      const ring = o.ring ? h.ellipse(ex1, ey, er + 2.2, er * 1.2 + 2.2, o.ring) + h.ellipse(ex2, ey, er + 2.2, er * 1.2 + 2.2, o.ring) : '';
      const face = h.face({
        eyes: [[ex1, ey], [ex2, ey]], r: er, blush,
        mouth: o.beak || o.mouth === false ? null : [mx, my, o.mouth || 'w'],
        puff: o.puff || (o.beak || o.mouth === false ? [cx + rx * 1.25, cy + ry * 0.5] : null)
      });
      return h.part('head',
        (o.back || '') + ears + h.ellipse(cx, cy, rx, ry, fill) + (o.mark || '') + ring + muzzle + face + (o.front || '') +
        h.anchor(cx + rx * 0.2, cy - ry - (o.bubbleUp || 14)),
        [cx - rx * 0.1, cy + ry * 0.85]);
    },

    /* 앉은 작은 동물: 다람쥐·토끼·너구리·곰·고양이 …
       12-03: 걸을 때 발과 앞발이 따로 움직이도록 앞발(paw, 든 도토리 포함)을 발(leg-front)에서 떼어 냈다 */
    critter(c, o) {
      const b = o.body || [92, 151, 31, 29];
      const footY = 183, ff = o.feet || c.shade;
      const ax = b[0] + b[2] * 0.62, ay = b[1] - b[3] * 0.08;
      return h.shadow(100, 188, o.shadow || 44) +
        (o.tail ? h.part('tail', o.tail, o.tailPivot || [b[0] - b[2] * 0.6, b[1] + b[3] * 0.5]) : '') +
        h.part('leg-back', h.foot(b[0] - 6, footY, 13, shade(ff, 0.05)), [b[0] - 6, footY]) +
        h.part('body', h.ellipse(b[0], b[1], b[2], b[3], c.base) +
          (o.belly === false ? '' : h.cls(h.ellipse(b[0] + b[2] * 0.3, b[1] + b[3] * 0.14, b[2] * 0.58, b[3] * 0.7, c.belly || tint(c.base, 0.2)), 'i')) + (o.bodyMark || '')) +
        h.part('leg-front', h.foot(b[0] + 20, footY, 13, ff), [b[0] + 20, footY]) +
        (o.arms === false ? '' : h.part('paw', h.ellipse(ax, ay, 7, 10.5, o.armFill || c.shade, -24) + (o.hold || ''), [ax + 3, ay - 8])) +
        kit.head(c, o.head) + (o.front || '');
    },

    /* 네 발로 선 동물: 고라니·염소·송아지·개 … */
    quad(c, o) {
      const b = o.body || [90, 133, 46, 29];
      const lw = o.legW || 13, top = b[1] + b[3] * 0.45, lf = o.legFill || c.base, hoof = o.hoof;
      const xs = o.legs || [b[0] - b[2] * 0.62, b[0] - b[2] * 0.3, b[0] + b[2] * 0.34, b[0] + b[2] * 0.66];
      const neck = o.neck === false ? '' : h.blob(o.neck || ('M' + r1(b[0] + b[2] * 0.42) + ' ' + r1(b[1] - b[3] * 0.9) + ' Q' + r1(b[0] + b[2] * 0.9) + ' ' + r1(b[1] - b[3] * 1.5) + ' ' + r1(b[0] + b[2] * 1.2) + ' ' + r1(b[1] - b[3] * 0.9) +
        ' L' + r1(b[0] + b[2] * 0.98) + ' ' + r1(b[1] + b[3] * 0.25) + ' Q' + r1(b[0] + b[2] * 0.5) + ' ' + r1(b[1] + b[3] * 0.3) + ' ' + r1(b[0] + b[2] * 0.42) + ' ' + r1(b[1] - b[3] * 0.9) + 'Z'), c.base);
      /* 12-03: 다리마다 따로 묶고 엉덩이·어깨(top)를 관절로 둔다 → 걸을 때 네 다리가 저마다 앞뒤로 */
      const far = (x) => h.part('leg-back', h.leg(x, top, 186, lw, shade(lf, 0.07), hoof && shade(hoof, 0.06)), [x, top]);
      const near = (x) => h.part('leg-front', h.leg(x, top, 188, lw, lf, hoof), [x, top]);
      return h.shadow(100, 188, o.shadow || 56) +
        (o.tail ? h.part('tail', o.tail, o.tailPivot || [b[0] - b[2] * 0.92, b[1] - b[3] * 0.3]) : '') +
        far(xs[1]) + far(xs[3]) +
        h.part('body', neck + h.ellipse(b[0], b[1], b[2], b[3], c.base) +
          (o.belly === false ? '' : h.cls(h.ellipse(b[0] + b[2] * 0.1, b[1] + b[3] * 0.42, b[2] * 0.7, b[3] * 0.5, c.belly || tint(c.base, 0.18)), 'i')) + (o.bodyMark || '')) +
        near(xs[0]) + near(xs[2]) +
        kit.head(c, o.head) + (o.front || '');
    },

    /* 새: 병아리·닭·오리·참새·까치 … */
    bird(c, o) {
      const b = o.body || [94, 146, 36, 33];
      const lc = o.legFill || '#F2A03D', lx = o.legs || [b[0] - 9, b[0] + 11], ly = b[1] + b[3] * 0.82;
      const leg = (x) => h.pill(x, ly, x, 183, o.legW || 4.2, lc) + h.limb('M' + r1(x - 4) + ' 185 L' + r1(x + 7) + ' 185', lc, o.legW || 4.2);
      /* 접은 날개(.wf): 앉아 있거나 걸을 때 */
      const wing = o.wing === false ? '' : h.cls(h.part(o.wingPart || 'wing-r',
        o.wing || h.ellipse(b[0] - b[2] * 0.2, b[1] + b[3] * 0.05, b[2] * 0.56, b[3] * 0.42, c.wing || c.shade, 22),
        o.wingPivot || [b[0] + b[2] * 0.2, b[1] - b[3] * 0.25]), 'wf');
      /* 12-03 펼친 날개 한 쌍(.wo, 날 때만 — CSS data-pose="fly"): 먼 쪽(wing-back)은 몸 뒤에, 가까운 쪽(wing-open)은 몸 앞에.
         어깨는 등 뒤쪽에 둔다: 머리가 큰 친구(부엉이)도 올린 날개가 머리 뒤로 비죽 나와 보이게. 기울기는 motion.js flapCycle이 준다.
         색은 접은 날개 색을 그대로 쓴다 */
      let open = ['', ''];
      if (o.wing !== false) {
        const wf = o.wingFill || ((o.wing || '').match(/fill="([^"]+)"/) || [])[1] || c.wing || c.shade;
        /* span = [길이 배, 너비 배]: 독수리처럼 날개가 큰 새(12-08) */
        const span = [].concat(o.span || 1);
        const sx = b[0] - b[2] * 0.12, sy = b[1] - b[3] * 0.42, L = Math.max(b[2], b[3]) * 1.7 * span[0], W = b[2] * (span[1] || span[0]);
        const fx = sx + b[2] * 0.12, fy = sy - b[3] * 0.04;
        open = [h.cls(h.part('wing-back', h.openWing(fx, fy, L * 0.92, W * 0.9, shade(wf, 0.1)), [fx, fy]), 'wo'),
          h.cls(h.part('wing-open', h.openWing(sx, sy, L, W, wf), [sx, sy]), 'wo')];
      }
      return h.shadow(100, 188, o.shadow || 40) +
        (o.tail ? h.part('tail', o.tail, o.tailPivot || [b[0] - b[2] * 0.8, b[1] - b[3] * 0.1]) : '') +
        open[0] +
        h.part('leg-back', leg(lx[0]), [lx[0], ly]) +
        h.part('body', h.ellipse(b[0], b[1], b[2], b[3], c.base, o.bodyDeg) +
          (o.belly === false ? '' : h.cls(h.ellipse(b[0] + b[2] * 0.26, b[1] + b[3] * 0.22, b[2] * 0.62, b[3] * 0.62, c.belly || tint(c.base, 0.16)), 'i')) + (o.bodyMark || '')) +
        h.part('leg-front', leg(lx[1]), [lx[1], ly]) +
        wing + open[1] + kit.head(c, o.head) + (o.front || '');
    },

    /* 물고기: 자리돔·복어·혹돔 … (물속이라 바닥 그림자는 없다) */
    fish(c, o) {
      const b = o.body || [104, 122, 48, 36];
      const tailD = o.tail || ('M' + r1(b[0] - b[2] * 0.82) + ' ' + b[1] + ' C' + r1(b[0] - b[2] * 1.3) + ' ' + r1(b[1] - b[3] * 0.2) + ' ' + r1(b[0] - b[2] * 1.62) + ' ' + r1(b[1] - b[3] * 0.95) + ' ' + r1(b[0] - b[2] * 1.72) + ' ' + r1(b[1] - b[3] * 0.5) +
        ' Q' + r1(b[0] - b[2] * 1.5) + ' ' + b[1] + ' ' + r1(b[0] - b[2] * 1.72) + ' ' + r1(b[1] + b[3] * 0.5) + ' C' + r1(b[0] - b[2] * 1.62) + ' ' + r1(b[1] + b[3] * 0.95) + ' ' + r1(b[0] - b[2] * 1.3) + ' ' + r1(b[1] + b[3] * 0.2) + ' ' + r1(b[0] - b[2] * 0.82) + ' ' + b[1] + 'Z');
      const ex1 = b[0] + b[2] * 0.2, ex2 = b[0] + b[2] * 0.64, ey = b[1] - b[3] * 0.08, er = o.eyeR || 5;
      return h.part('tail', h.blob(tailD, c.fin || c.shade), [b[0] - b[2] * 0.8, b[1]]) +
        (o.dorsal ? h.part('fin-top', h.blob(o.dorsal, c.fin || c.shade), [b[0], b[1] - b[3] * 0.8]) : '') +
        h.part('body', (o.bodyD ? h.blob(o.bodyD, c.base) : h.ellipse(b[0], b[1], b[2], b[3], c.base)) +
          (o.belly === false ? '' : h.cls(h.ellipse(b[0] + b[2] * 0.12, b[1] + b[3] * 0.42, b[2] * 0.72, b[3] * 0.48, c.belly || tint(c.base, 0.2)), 'i')) + (o.bodyMark || '')) +
        h.part('fin', h.blob(o.fin || ('M' + r1(b[0] - 4) + ' ' + r1(b[1] + 6) + ' q-18 6 -20 22 q16 2 26 -12Z'), c.fin || c.shade), [b[0] - 2, b[1] + 8]) +
        h.part('head', h.face({
          eyes: [[ex1, ey], [ex2, ey]], r: er,
          blush: [[ex1 - er * 1.9, ey + er * 2.2, er * 1.2], [ex2 + er * 1.5, ey + er * 2.1, er]],
          mouth: [b[0] + b[2] * 0.46, b[1] + b[3] * 0.34, o.mouth || 'smile']
        }) + (o.front || '') + h.anchor(b[0] + b[2] * 0.3, b[1] - b[3] - 16), [b[0], b[1]]);
    }
  };

  /* ───────── 종 등록 (5-6) ───────── */
  Shh.species = {};
  Shh.speciesOf = {};   // 테마 id → 종 id 배열(정의한 순서)

  /* 5-5: 화면 높이 대비 보이는 키(원근 배율 1.0일 때).
     12-03 사용자 요청("기린이 새랑 크기가 비슷해서 실제감이 없어")으로 종마다 숫자로 정한다.
     실제 키(m)를 0.14 × 키^0.7 쯤으로 줄여 0.045(쇠똥구리·병아리) ~ 0.42(기린) 사이에 둔다:
     큰 동물은 실제 비율에 가깝게 크고, 작은 친구도 얼굴은 읽히게. 글자(S·M·L·XL)도 그대로 받는다 */
  const SIZES = { S: 0.06, M: 0.09, L: 0.13, XL: 0.18 };

  Shh.defineSpecies = function (def) {
    if (!def || !def.id || Shh.species[def.id]) return;
    const p = def.palette || {};
    def.colors = Object.assign({ shade: shade(p.base || '#C98A4B'), light: tint(p.base || '#C98A4B') }, p);
    def.tall = def.tall || 140;                 // 그림에서 캐릭터가 차지하는 키(viewBox 단위)
    def.sizeRatio = typeof def.size === 'number' ? def.size : (SIZES[def.size] || SIZES.M);
    def.badges = def.badges || [];
    Shh.species[def.id] = def;
    (Shh.speciesOf[def.theme] = Shh.speciesOf[def.theme] || []).push(def.id);
  };

  /* ───────── 바깥 선 + 명암 (2026-12-08 사용자 결정 「B로 사파리부터」 — 12-03 부위마다 펜 선 대신) ─────────
     1) 바깥 선: 친구 그림 전체를 한 벌 더 복사해, 도형마다 먹색으로 펜 굵기만큼 키운 '밑그림 층'(.ol)을 맨 뒤(그림자 바로 위)에 깐다.
        → 겉 둘레에만 선이 남고, 부위끼리 겹치는 곳(머리-몸, 다리-몸, 귀 밑동)에는 선이 생기지 않는다.
        밑그림 층도 부위 이름(data-part)·관절(data-pivot)을 그대로 지녀 motion.js rig가 같은 동작을 같이 건다(다리 순번은 층마다 따로 센다).
        몸 도형 = 채운 도형(반투명·class m 제외) + h.limb/h.pill 굵은 선. 얼굴·눈·그림자·말풍선 자리는 뺀다.
     2) 명암: 몸·머리·다리에 바로 든 원·타원마다 아래·오른쪽 가장자리에 초승달 그늘을 덧그린다(위에서 오는 빛, 아래 shadeShape).
        잘라내기(clipPath) 없이 길(path) 하나만 더 든다. 먼 쪽 다리는 한 번 더 어둡게.
     선 굵기는 CSS 변수 --ow(viewBox 단위, 보이는 굵기). 장면에서는 stage.js가 배우 크기에 맞춘다. */
  const NS = 'http://www.w3.org/2000/svg';
  const SHAPE = /^(ellipse|circle|path|rect|polygon)$/;
  const hasCls = (el, c) => (' ' + (el.getAttribute('class') || '') + ' ').indexOf(' ' + c + ' ') >= 0;
  /* 0 = 선 없음, 1 = 채운 도형, 2 = 굵은 선으로 그린 몸. anyLine: 배경처럼 묶음 안의 선을 모두 몸으로 볼 때 */
  function kindOf(el, P, anyLine) {
    if (!SHAPE.test(el.localName) || el.getAttribute('data-part') === 'shadow' || el.hasAttribute('data-anchor') || hasCls(el, 'm')) return 0;
    for (let n = el; n && n !== P; n = n.parentNode) {
      const o = n.getAttribute('opacity');
      if (o !== null && o !== '' && Number(o) < 1) return 0;
    }
    const fill = el.getAttribute('fill');
    if (fill && fill !== 'none') return 1;
    return (anyLine || hasCls(el, 's')) && el.getAttribute('stroke') ? 2 : 0;
  }
  /* 원·타원·네모를 펜 굵기만큼 키운다. 선(stroke)으로 테두리를 그리는 것보다 칠하기가 훨씬 가볍다
     (12-03 실측: 선으로 두르면 1080p 30마리에서 60 → 47fps). w가 없으면 CSS 변수 --ow로 키운다 */
  function grow(n, w) {
    const num = (a) => Number(n.getAttribute(a)) || 0;
    const css = (prop, v, k) => prop + ':calc(' + v + 'px + var(--ow)' + (k ? ' * ' + k : '') + ')';
    if (n.localName === 'circle') {
      if (w) n.setAttribute('r', (num('r') + w).toFixed(1)); else n.setAttribute('style', css('r', num('r')));
    } else if (n.localName === 'ellipse') {
      if (w) { n.setAttribute('rx', (num('rx') + w).toFixed(1)); n.setAttribute('ry', (num('ry') + w).toFixed(1)); }
      else n.setAttribute('style', css('rx', num('rx')) + ';' + css('ry', num('ry')));
    } else if (n.localName === 'rect') {
      if (w) {
        n.setAttribute('x', num('x') - w); n.setAttribute('y', num('y') - w);
        n.setAttribute('width', num('width') + 2 * w); n.setAttribute('height', num('height') + 2 * w);
        n.setAttribute('rx', num('rx') + w);
      } else n.setAttribute('style', css('x', num('x'), -1) + ';' + css('y', num('y'), -1) + ';' + css('width', num('width'), 2) + ';' + css('height', num('height'), 2) + ';' + css('rx', num('rx')));
    } else return false;
    return true;
  }
  /* 도형 s를 그 자리에서 밑그림으로 바꾼다. w가 숫자면 그 굵기(배경), 없으면 CSS 변수 --ow를 쓴다(캐릭터) */
  function toUnder(s, kind, w) {
    const sw = Number(s.getAttribute('stroke-width')) || 2.4, stroked = s.getAttribute('stroke') && s.getAttribute('stroke') !== 'none';
    Array.from(s.attributes).forEach((a) => {
      if (/^(fill|stroke|stroke-width|opacity|class|style)$/.test(a.name) || a.name.indexOf('data-') === 0) s.removeAttribute(a.name);
    });
    const wide = (cls) => {
      if (w) s.setAttribute('stroke-width', (sw + 2 * w).toFixed(1));
      else { s.setAttribute('class', cls); s.setAttribute('style', '--w:' + sw + 'px'); }
    };
    if (kind === 2) { s.setAttribute('fill', 'none'); wide('os'); }
    else if (stroked) wide('ow');   // 같은 색 둥근 선으로 모서리를 굴린 도형(불가사리): 그 선 굵기만큼 밑그림도 넓힌다
    else if (grow(s, w)) s.setAttribute('stroke', 'none');   // 원·타원·네모는 선 대신 한 둘레 큰 도형으로(그리기 비용이 훨씬 적다)
    return s;
  }
  /* 밑그림 한 개(배경용): 도형을 복사해 바꾸고, 묶음 P 안의 회전·이동 묶음은 그대로 감싼다 */
  function underlay(doc, s, P, w, anyLine) {
    let node = toUnder(s.cloneNode(false), kindOf(s, P, anyLine), w);
    for (let n = s.parentNode; n && n !== P; n = n.parentNode) {
      const g = doc.createElementNS(NS, 'g');
      if (n.getAttribute('transform')) g.setAttribute('transform', n.getAttribute('transform'));
      g.appendChild(node);
      node = g;
    }
    return node;
  }
  /* 묶음 P마다: 하위 묶음(isUnit)으로 끊기는 '자기 도형' 줄을 모아, 그 줄 바로 앞에 밑그림을 깐다 (배경 펜 선) */
  function underlays(doc, groups, isUnit, owner, opt) {
    groups.forEach((P) => {
      const o = opt(P);
      let run = [], start = null;
      const flush = () => {
        if (run.length) {
          const g = doc.createElementNS(NS, 'g');
          g.setAttribute('class', 'ol');
          if (o.w) {
            g.setAttribute('fill', o.color); g.setAttribute('stroke', o.color);
            g.setAttribute('stroke-width', (2 * o.w).toFixed(1)); g.setAttribute('stroke-linejoin', 'round'); g.setAttribute('stroke-linecap', 'round');
            if (o.opacity < 1) g.setAttribute('opacity', o.opacity);
          }
          run.forEach((s) => g.appendChild(underlay(doc, s, P, o.w, o.anyLine)));
          P.insertBefore(g, start);
        }
        run = []; start = null;
      };
      Array.from(P.children).forEach((c) => {
        if (isUnit(c)) { flush(); return; }
        const list = (SHAPE.test(c.localName) ? [c] : Array.from(c.querySelectorAll('*')).filter((d) => owner(d) === P)).filter((d) => kindOf(d, P, o.anyLine));
        if (!list.length) return;
        if (!start) start = c;
        run = run.concat(list);
      });
      flush();
    });
  }
  /* 명암을 줄 도형: 몸·머리·다리 묶음에 바로 든 원·타원(기본색 칠, 무늬·안쪽·반투명 제외, 너무 작은 것 제외).
     빛은 왼쪽 위: 같은 도형을 왼쪽 위로 (너비 7%, 높이 20%) 옮긴 것과 겹치지 않는 아래·오른쪽 초승달을 그늘색으로 덧그린다.
     12-08 비교 그림 B는 이 초승달을 잘라내기(clipPath)로 그렸다 — 같은 모양을 잘라내기 없이 길(path) 하나로 그린다(타원 두 개의 호) */
  const SHADED = /^(body|head|leg-front|leg-back)$/;
  const MOON = (() => {
    const dx = -0.14, dy = -0.4, L = Math.hypot(dx, dy), k = Math.sqrt(1 - L * L / 4), nx = -dy / L, ny = dx / L;
    return [[dx / 2 + k * nx, dy / 2 + k * ny], [dx / 2 - k * nx, dy / 2 - k * ny]];   // 단위 원 두 개가 만나는 두 점
  })();
  function shadeShape(doc, s) {
    const f = s.getAttribute('fill') || '';
    if (!/^#[0-9a-fA-F]{6}$/.test(f) || f.toUpperCase() === INK || f.toUpperCase() === LIGHT || s.hasAttribute('opacity') || hasCls(s, 'i') || hasCls(s, 'm') || hasCls(s, 's')) return;
    const num = (a) => Number(s.getAttribute(a)) || 0;
    const circle = s.localName === 'circle';
    const cx = num('cx'), cy = num('cy'), rx = circle ? num('r') : num('rx'), ry = circle ? num('r') : num('ry');
    if (rx < 4.5 || ry < 4.5) return;
    const pt = (q) => r1(cx + q[0] * rx) + ' ' + r1(cy + q[1] * ry), R = r1(rx) + ' ' + r1(ry);
    const moon = doc.createElementNS(NS, 'path');
    /* 제 둘레의 큰 호(오른쪽·아래)로 갔다가, 옮긴 도형의 작은 호로 돌아온다 */
    moon.setAttribute('d', 'M' + pt(MOON[0]) + 'A' + R + ' 0 1 1 ' + pt(MOON[1]) + 'A' + R + ' 0 0 0 ' + pt(MOON[0]) + 'Z');
    moon.setAttribute('fill', shade(f, 0.1));
    if (s.getAttribute('transform')) moon.setAttribute('transform', s.getAttribute('transform'));
    s.parentNode.insertBefore(moon, s.nextSibling);
  }
  function penLines(markup) {
    const doc = new DOMParser().parseFromString('<svg xmlns="' + NS + '">' + markup + '</svg>', 'image/svg+xml');
    const root = doc.documentElement;
    if (root.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) return markup;
    /* 1) 바깥 선 층: 그림 전체를 복사해 밑그림으로 바꾼다 */
    const ol = doc.createElementNS(NS, 'g');
    ol.setAttribute('class', 'ol');
    Array.from(root.children).forEach((c) => { if (c.getAttribute('data-part') !== 'shadow') ol.appendChild(c.cloneNode(true)); });
    Array.from(ol.querySelectorAll('[data-part="face"],[data-part="eye"],[data-anchor],.i')).forEach((n) => n.remove());   // 안쪽 도형(.i)은 둘레에 닿지 않는다
    const shapes = Array.from(ol.querySelectorAll('*')).filter((n) => SHAPE.test(n.localName));
    const kinds = shapes.map((n) => kindOf(n, ol, false));   // 반투명 묶음을 보려면 묶음 속성을 지우기 전에 잰다
    shapes.forEach((n, i) => { if (kinds[i]) toUnder(n, kinds[i]); else n.remove(); });
    Array.from(ol.querySelectorAll('g')).forEach((g) => ['opacity', 'fill', 'stroke', 'stroke-width', 'style'].forEach((a) => g.removeAttribute(a)));
    /* 2) 명암: 먼 쪽 다리는 한 번 더 어둡게(먼 쪽 펼친 날개는 kit.bird가 이미 어둡게 칠한다), 몸·머리·다리의 둥근 도형엔 아래·오른쪽 그늘 */
    Array.from(root.querySelectorAll('[data-part="leg-back"]')).forEach((P) => P.querySelectorAll('*').forEach((n) => {
      ['fill', 'stroke'].forEach((a) => { const v = n.getAttribute(a); if (v && /^#[0-9a-fA-F]{6}$/.test(v) && v.toUpperCase() !== INK) n.setAttribute(a, shade(v, 0.1)); });
    }));
    Array.from(root.querySelectorAll('g[data-part]')).filter((P) => SHADED.test(P.getAttribute('data-part'))).forEach((P) => {
      Array.from(P.children).filter((n) => n.localName === 'ellipse' || n.localName === 'circle').forEach((n) => shadeShape(doc, n));
    });
    const first = Array.from(root.children).find((c) => c.getAttribute('data-part') !== 'shadow');
    root.insertBefore(ol, first || null);
    const out = new XMLSerializer().serializeToString(root);
    return out.slice(out.indexOf('>') + 1, out.lastIndexOf('</svg>'));
  }

  /* 배경 펜 선: 테마 그림에서 Shh.art.pen()으로 묶은 <g data-pen="굵기[,색[,진하기]]">마다 같은 방식으로 깐다.
     멀리 있는 것은 가늘고 연하게(공기 원근), 가까운 것은 먹색으로. stage.js가 배경을 깔 때 한 번 부른다 */
  function penLayer(el) {
    const isUnit = (n) => n.localName === 'g' && n.hasAttribute('data-pen');
    const owner = (n) => { for (let p = n.parentNode; p && p !== el; p = p.parentNode) { if (isUnit(p)) return p; } return null; };
    underlays(document, Array.from(el.querySelectorAll('g[data-pen]')), isUnit, owner, (P) => {
      const v = P.getAttribute('data-pen').split(',');
      return { w: Number(v[0]) || 2, color: v[1] || INK, opacity: v[2] ? Number(v[2]) : 1, anyLine: true };
    });
  }

  const cache = {};
  function inner(id) {
    if (!cache[id]) {
      const sp = Shh.species[id], art = sp.build(h, sp.colors, kit);
      cache[id] = sp.noPen ? art : penLines(art);   // 학생 그림 친구(drawings.js)는 테두리를 두른 사진 스티커라 펜 선·명암을 덧그리지 않는다
    }
    return cache[id];
  }

  /* opt.sil: 미발견 실루엣(5-6) — 같은 그림을 한 색으로 칠하고 얼굴을 지운다
     opt.small: 도감·오늘 카드처럼 작게 그릴 때 — 바깥 선을 작은 그림에 맞는 굵기로(--pen-small) */
  function svg(id, opt) {
    if (!Shh.species[id]) return '';
    opt = opt || {};
    return '<svg class="chr' + (opt.sil ? ' sil' : '') + (opt.small ? ' small' : '') + (Shh.species[id].puppet ? ' puppet' : '') + '" viewBox="0 0 200 200" data-species="' + id + '" data-face="base" aria-hidden="true">' + inner(id) + '</svg>';
  }

  /* 장면에서 배우 한 마리의 바깥 선 굵기(viewBox 단위). 화면(1080 기준)에서 약 2px이 되게 하되(12-08 바깥 선만 남아 조금 굵게),
     작은 친구는 선이 그림을 덮지 않게, 큰 친구는 너무 가늘지 않게 묶는다 */
  function penWidth(id, s) {
    const onScreen = basePx(id) * (s || 1);
    /* 아주 큰 친구(기린·산타)는 화면에서 3.2px을 넘지 않게 */
    return Math.min(Math.max(2, Math.min(4, 2 * 200 / onScreen)), 3.2 * 200 / onScreen);
  }

  /* 1080 높이 장면에서 원근 배율 1.0일 때 svg 한 변의 길이(px) */
  const GROW = 1.12;   // 모든 친구(그림 친구 포함)를 조금 크게 (12-09 사용자 「약간 작은 느낌, 전체적으로 소폭 키우기」)
  function basePx(id) {
    const sp = Shh.species[id];
    return 1080 * sp.sizeRatio * GROW * 200 / sp.tall;
  }

  const CSS =
    '.chr{display:block;overflow:visible;--ow:var(--pen,2.4px)}' +
    '.chr .ol{fill:' + LINE + ';stroke:' + LINE + ';stroke-linejoin:round;stroke-linecap:round}' +
    '.chr .ol>*,.chr .ol g>*{stroke-width:calc(var(--ow) * 2)}' +
    '.chr .ol .os{fill:none;stroke-width:calc(var(--w) + var(--ow) * 2)}' +
    '.chr .ol .ow{stroke-width:calc(var(--w) + var(--ow) * 2)}' +
    /* 닫힌 도형 테두리는 모서리를 둥글게 잇지 않는다: 매끈한 곡선에선 차이가 없고, 둥근 이음은 매 장면 다시 그릴 때 무겁다
       (12-03 실측 1080p 제주 30마리 51→58fps). 선(.os)과 자기 선이 굵은 도형(.ow, 불가사리)은
       그 둥근 선을 감싸야 해서 그대로 둥글게(뾰족하게 이으면 끝마다 검은 가시가 생긴다) */
    '.chr .ol path:not(.os):not(.ow),.chr .ol polygon:not(.os):not(.ow){stroke-linejoin:miter;stroke-miterlimit:3}' +
    '.chr.small{--ow:var(--pen-small,3.2px)}' +
    '.chr.sil .ol,.chr.sil .ol *{fill:#B4ACA3!important;stroke:#B4ACA3!important}' +
    '.chr.sil .ol .os{fill:none!important}' +
    '.chr.sil .ol [stroke="none"]{stroke:none!important}' +
    '.chr .eye-in,.chr [data-part="eye"]{transform-box:fill-box;transform-origin:50% 50%}' +
    '.chr [data-part="eye"]{transition:transform .12s ease}' +
    '.chr .f-happy,.chr .f-closed,.chr .f-mouth-o,.chr .f-puff{display:none}' +
    /* 12-03 날 때 자세(motion.js flapCycle): 접은 날개(.wf)를 숨기고 펼친 날개(.wo)를 꺼낸다 */
    '.chr .wo,.chr[data-pose="fly"] .wf{display:none}' +
    '.chr[data-pose="fly"] .wo{display:inline}' +
    '.chr[data-face="happy"] .f-eyes,.chr[data-face="relief"] .f-eyes{display:none}' +
    '.chr[data-face="happy"] .f-happy,.chr[data-face="relief"] .f-closed,.chr[data-face="relief"] .f-puff{display:inline}' +
    '.chr[data-face="surprise"] .f-mouth{display:none}' +
    '.chr[data-face="surprise"] .f-mouth-o{display:inline}' +
    '.chr[data-face="surprise"] [data-part="eye"]{transform:scale(1.22)}' +
    '.chr.sil [data-part="face"],.chr.sil [data-part="shadow"]{display:none}' +
    '.chr.sil *{fill:' + SIL + '!important;stroke:' + SIL + '!important}' +
    '.chr.sil [fill="none"]{fill:none!important}' +
    /* 그림 부품 친구(puppet.js)는 칠(fill)이 아니라 그림(image)이라 한 색 필터로 실루엣을 만든다 */
    '.chr.sil.puppet{filter:brightness(0) invert(80%) sepia(14%)}';
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  /* 지운 그림 친구의 그림을 잊는다(drawings.js) */
  const forget = (id) => { delete cache[id]; };

  Shh.char = { h, kit, svg, basePx, penWidth, penLayer, forget, SIZES, INK, LIGHT, SIL };
})();
