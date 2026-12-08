/* 테마: 제주 바다 (PRD 3-1, 5-4)
   배경: 주상절리와 현무암 바위, 연산호, 해초, 수면에 뜬 테왁. 시끄러우면 물이 뿌옇게 흐려진다. */
(function () {
  'use strict';

  /* ───────── 배경 (6-3: 수면 → 먼 바위·주상절리 → 모래 바닥 / 앞쪽 현무암 바위·해초) ─────────
     2026-12-08 새 그림(사용자 「B로 사파리부터」 뒤 나머지 테마도): 펜 선 없이 Shh.art.brush로 덩어리마다 세 톤.
     물속은 위가 밝은 옥빛, 아래로 갈수록 짙은 바다색. 멀수록 물빛에 묻혀 푸르고 연하다. 빛은 수면(위)에서 내려온다.
     수면에 뜬 테왁과 망사리, 육각 돌기둥 주상절리, 구멍 숭숭 현무암, 몽글몽글 연산호, 모래 물결과 일렁이는 빛 그물.
     자리(물속 헤엄 띠·모래 바닥, 앞 바위 두 곳 hides)는 예전과 같다 */
  function draw() {
    const K = Shh.art.brush('je', 1210);
    const { R, P, E, C, G, smooth, ridge, blobPts, tone3, limb, cloud } = K;
    const RT = (x, y, w, h, fill, rx, a) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (a ? ' ' + a : '') + '/>';
    const LN = (d, col, w, a) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (a ? ' ' + a : '') + '/>';
    const BASALT = ['#767D91', '#585E70', '#404556'];      // 빛 받은 윗면·기본·그늘
    const BASALT_F = ['#7E8598', '#5D6376', '#444959'];    // 앞쪽 바위(친구 앞이라 너무 검지 않게)
    const CORAL = { pink: ['#FAB6CD', '#E97FA8', '#C65E88'], orange: ['#FFCB93', '#F39C58', '#D27B3D'], violet: ['#D8BCF0', '#AE88D8', '#8B66BA'] };
    const WEED = [['#7CD4A4', '#44A27A', '#2C7A58'], ['#9ADFB6', '#5DBB8A', '#3E976E']];

    /* 연산호: 줄기는 연하고 가지 끝마다 몽글몽글한 꽃송이. 바닥 가운데를 축으로 흔들린다 */
    const coral = (x, y, s, col, sec) => {
      const tips = [[-34, -82], [30, -96], [-2, -118], [-20, -54], [20, -64]];
      let st = '', tp = '';
      tips.forEach((t) => {
        st += P(limb([x, y], [x + t[0] * s * 0.25, y + t[1] * s * 0.55], [x + t[0] * s, y + t[1] * s], 13 * s, 5 * s), col[0], 'opacity=".9"');
        [[0, -6, 12], [-9, 2, 9], [9, 3, 9], [0, 8, 8]].forEach((b) => {
          const bx = x + t[0] * s + b[0] * s, by = y + t[1] * s + b[1] * s, r = b[2] * s;
          tp += C(bx, by, r, col[2]) + C(bx - r * 0.12, by - r * 0.16, r * 0.82, col[0]) + C(bx - r * 0.02, by - r * 0.04, r * 0.84, col[1]);
        });
      });
      return G(st + tp, 'data-sway="' + (sec || 6) + ',1.5"');
    };
    /* 해초: 물결처럼 구불구불, 위로 갈수록 가늘다. 왼쪽 반은 밝게 */
    const weed = (x, y, s, col, sec) => {
      const N = 12, mid = [], L = [], Rr = [], ph = R(0, 6);
      for (let i = 0; i <= N; i++) {
        const t = i / N, cx = x + Math.sin(t * 5.2 + ph) * 14 * s * (0.3 + t), cy = y - t * 200 * s, w = (1 - t * 0.78) * 9 * s;
        mid.push([cx, cy]); L.push([cx - w, cy]); Rr.push([cx + w, cy]);
      }
      return G(P(smooth(L.concat(Rr.slice().reverse()), true), col[1]) + P(smooth(L.concat(mid.slice().reverse()), true), col[0]) +
        LN(smooth(mid, false), col[2], 1.6 * s, 'opacity=".45"'), 'data-sway="' + (sec || 4) + ',4"');
    };
    /* 현무암: 위가 물빛을 받아 밝고, 구멍이 숭숭 */
    const pores = (list, dark, rim) => list.map((p) => E(p[0], p[1], p[2], p[2] * 0.66, dark) + LN('M' + (p[0] - p[2] * 0.7) + ' ' + (p[1] + p[2] * 0.42) + ' Q' + p[0] + ' ' + (p[1] + p[2] * 0.85) + ' ' + (p[0] + p[2] * 0.7) + ' ' + (p[1] + p[2] * 0.42), rim, 1.6)).join('');
    const rock = (cx, cy, rx, ry, col, holes) => tone3(blobPts(cx, cy, rx, ry, 12, 0.05, 0.45), col, [-rx * 0.06, -ry * 0.22], [-rx * 0.03, -ry * 0.1]) + pores(holes, '#363A47', col[0]);
    const bubbles = (x, y, sec) => G([[0, 0, 7], [16, -26, 4.5], [-8, -46, 3.5]].map((b) => C(x + b[0], y + b[1], b[2], '#E8F8FB', 'opacity=".5"') + C(x + b[0] - b[2] * 0.3, y + b[1] - b[2] * 0.3, b[2] * 0.32, '#FFFFFF')).join(''),
      'data-rise="' + sec + '" data-over');

    /* ── 수면 위 하늘과 물속 ── */
    const air = K.linear('air', [[0, '#EEF8F8'], [1, '#D4F0F2']]);
    const sea = K.linear('sea', [[0, '#8ED8E2'], [0.14, '#5EBBD3'], [0.46, '#3391BD'], [0.76, '#2674A3'], [1, '#1F6491']]);
    const ray = K.linear('ray', [[0, '#FFFFFF', 0.32], [0.55, '#FFFFFF', 0.1], [1, '#FFFFFF', 0]]);
    const sand = K.linear('sand', [[0, '#CBD2BA'], [0.18, '#E4DBB9'], [1, '#F0E2BF']]);
    const shine = K.radial('shine', [[0, '#FFFFFF', 0.5], [1, '#FFFFFF', 0]]);
    let wave = 'M0 88 Q80 72 160 88';
    for (let x = 320; x <= 1920; x += 160) wave += ' T' + x + ' 88';
    let back = RT(0, 0, 1920, 100, air) + cloud(1240, 58, 230, 56, 150, ['#FFFFFF', '#E3F0F2', '#FFFFFF'], 0.92) +
      P(wave + ' L1920 1080 L0 1080Z', sea) + E(430, 112, 420, 40, shine) + LN(wave, '#FFFFFF', 4, 'opacity=".75"');

    /* 물속으로 드는 햇살 */
    back += G(P('M240 92 L400 92 L780 840 L470 840Z', ray) + P('M900 92 L1010 92 L1250 840 L1050 840Z', ray) + P('M1500 92 L1640 92 L1720 840 L1450 840Z', ray), 'data-twinkle="6" data-over');

    /* ── 먼 바위: 멀수록 물빛에 묻혀 연하다. 위 가장자리는 빛을 받아 살짝 밝다 ── */
    const lift = (d, rim, base) => P(d, rim) + P(d, base, 'transform="translate(0 6)"');
    back += lift(ridge([[-20, 712], [200, 676], [420, 700], [640, 664], [860, 698], [1080, 670], [1300, 700], [1520, 662], [1740, 690], [1940, 668]]), '#5FAACC', '#519FC4');
    back += lift('M0 720 C80 600 170 650 250 560 C310 500 370 590 440 640 C520 700 610 720 720 800 L720 880 L0 880Z', '#4993BC', '#3A86B1');
    /* 주상절리: 위에서 본 육각 돌기둥. 윗면 밝고, 왼쪽 면은 빛, 오른쪽 면은 그늘 */
    const column = (x, top, w, col) => {
      const b = 880, a = x + w * 0.2, c = x + w * 0.8, r = x + w;
      return P('M' + x + ' ' + (top + 6) + 'L' + a + ' ' + top + 'L' + c + ' ' + top + 'L' + r + ' ' + (top + 6) + 'L' + r + ' ' + b + 'L' + x + ' ' + b + 'Z', col[2]) +
        P('M' + x + ' ' + (top + 6) + 'L' + a + ' ' + (top + 12) + 'L' + a + ' ' + b + 'L' + x + ' ' + b + 'Z', col[1]) +
        P('M' + c + ' ' + (top + 12) + 'L' + r + ' ' + (top + 6) + 'L' + r + ' ' + b + 'L' + c + ' ' + b + 'Z', col[3]) +
        P('M' + x + ' ' + (top + 6) + 'L' + a + ' ' + top + 'L' + c + ' ' + top + 'L' + r + ' ' + (top + 6) + 'L' + c + ' ' + (top + 12) + 'L' + a + ' ' + (top + 12) + 'Z', col[0]);
    };
    back += [150, 230, 190, 280, 240, 320, 270, 360, 300, 380, 340].map((h, i) => column(1380 + i * 50, 800 - h, 48, ['#78BAD9', '#5AA2C8', '#4791BC', '#3A82AE'])).join('');
    back += lift('M760 800 C860 730 960 760 1060 720 C1160 690 1260 760 1400 800 L1400 880 L760 880Z', '#3F8BB5', '#3380AC');
    back += [120, 200, 170, 250, 210, 290].map((h, i) => column(1640 + i * 50, 800 - h, 48, ['#6AAED2', '#4B94BE', '#3982AF', '#2F739F'])).join('');
    back += lift('M0 800 C60 700 150 720 220 680 C290 650 340 720 400 800 L400 880 L0 880Z', '#3A86B0', '#2F79A4');
    /* 물속을 떠도는 작은 알갱이 */
    back += G(Array.from({ length: 34 }, () => C(R(20, 1900), R(140, 780), R(1.4, 3), '#E6F6FA')).join(''), 'opacity=".45"');

    /* ── 모래 바닥: 물결 자국과 수면에서 내려온 빛 그물 ── */
    back += P(ridge([[-20, 840], [300, 818], [700, 852], [1000, 834], [1300, 816], [1600, 848], [1940, 828]]), sand);
    back += P(ridge([[-20, 990], [500, 968], [1300, 1000], [1940, 974]]), '#EAD9B0', 'opacity=".7"');
    let rip = '', ripL = '';
    [[90, 884], [420, 872], [760, 896], [1120, 878], [1480, 890], [1780, 874], [240, 930], [600, 944], [980, 936], [1340, 950], [1700, 934], [120, 1000], [480, 1012], [860, 1022], [1240, 1004], [1600, 1018]].forEach((p, i) => {
      const w = 60 + (i % 3) * 18, d = 'M' + p[0] + ' ' + p[1] + ' q' + (w / 2) + ' -9 ' + w + ' 0 t' + w + ' 0';
      rip += d + ' '; ripL += 'M' + p[0] + ' ' + (p[1] - 3) + ' q' + (w / 2) + ' -9 ' + w + ' 0 t' + w + ' 0 ';
    });
    back += LN(rip, '#D8C69B', 3.2) + LN(ripL, '#FBF1D6', 2.4);
    let net = '';
    [[600, 878, 150], [1160, 866, 130], [1600, 880, 110], [300, 960, 120], [980, 990, 140]].forEach((c) => {
      for (let k = 0; k < 9; k++) {
        const x = c[0] + R(-c[2], c[2]), y = c[1] + R(-14, 14), rx = R(14, 26);
        net += smooth(blobPts(x, y, rx, rx * 0.36, 6, 0.25), true);
      }
    });
    back += LN(net, '#FFF8E2', 2.2, 'opacity=".4"');

    /* ── 바닥의 바위·산호·해초·조개 (친구들 뒤) ── */
    back += rock(718, 832, 124, 66, BASALT, [[660, 828, 9], [712, 812, 7], [770, 838, 8], [804, 818, 6], [688, 846, 6]]) +
      rock(1190, 836, 92, 46, BASALT, [[1140, 832, 8], [1196, 820, 7], [1240, 840, 7]]);
    back += [[440, 930, '#F8C9D8'], [1060, 984, '#FFF8EC'], [1500, 920, '#F8C9D8'], [860, 1012, '#FFF8EC']].map((s) =>
      P('M' + (s[0] - 13) + ' ' + s[1] + ' Q' + s[0] + ' ' + (s[1] - 24) + ' ' + (s[0] + 13) + ' ' + s[1] + ' Q' + s[0] + ' ' + (s[1] + 5) + ' ' + (s[0] - 13) + ' ' + s[1] + 'Z', s[2]) +
      LN('M' + s[0] + ' ' + (s[1] + 2) + ' L' + s[0] + ' ' + (s[1] - 16) + ' M' + s[0] + ' ' + (s[1] + 2) + ' L' + (s[0] - 7) + ' ' + (s[1] - 12) + ' M' + s[0] + ' ' + (s[1] + 2) + ' L' + (s[0] + 7) + ' ' + (s[1] - 12), '#E3A9BC', 1.4, 'opacity=".7"')).join('');
    back += [[300, 962, 8], [1240, 952, 9], [1720, 902, 7], [660, 992, 7], [1420, 1010, 6]].map((s) =>
      tone3(blobPts(s[0], s[1], s[2] * 1.5, s[2], 8, 0.08, 0.5), BASALT, [-s[2] * 0.2, -s[2] * 0.35], [-s[2] * 0.1, -s[2] * 0.2])).join('');
    back += bubbles(700, 620, 8) + bubbles(1220, 560, 10) + bubbles(330, 500, 9);
    back += weed(520, 852, 0.9, WEED[0], 4.2) + weed(560, 858, 0.7, WEED[1], 3.6) + weed(1380, 848, 1, WEED[0], 4.6) + weed(1426, 854, 0.74, WEED[1], 3.8) + weed(980, 848, 0.6, WEED[1], 4) +
      coral(690, 790, 0.8, CORAL.pink) + coral(784, 800, 0.56, CORAL.orange, 5.4) + coral(1186, 806, 0.62, CORAL.violet, 6.6);

    /* ── 수면에 뜬 테왁과 망사리(해녀가 쓰는 주황 공과 그물 자루) ── */
    const tewak = (x, y, r) => C(x, y, r, '#D9692A') + C(x - r * 0.12, y - r * 0.14, r * 0.86, '#F28C38') + E(x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.17, '#FFD1A1') +
      LN('M' + (x - r * 0.95) + ' ' + (y + r * 0.1) + ' Q' + x + ' ' + (y + r * 0.42) + ' ' + (x + r * 0.95) + ' ' + (y + r * 0.1), '#FFF6EA', r * 0.1);
    let mesh = '';
    for (let k = -3; k <= 3; k++) mesh += 'M' + (560 + k * 9) + ' 104 L' + (560 + k * 3) + ' 176 ';
    for (let k = 0; k < 4; k++) mesh += 'M' + (536 + k * 4) + ' ' + (118 + k * 16) + ' L' + (584 - k * 4) + ' ' + (118 + k * 16) + ' ';
    back += G(P('M530 100 Q560 200 590 100Z', '#F4E6C6', 'opacity=".45"') + LN(mesh, '#FFFDF8', 1.6, 'opacity=".6"') + C(552, 150, 7, '#8C6A55', 'opacity=".6"') + C(566, 164, 6, '#7B5C4A', 'opacity=".6"') +
      tewak(560, 76, 34) + E(560, 92, 46, 5, '#FFFFFF', 'opacity=".5"'), 'data-bob="3.4,7"');
    back += G(tewak(1480, 82, 20) + E(1480, 92, 28, 4, '#FFFFFF', 'opacity=".5"'), 'data-bob="4,6"');

    /* ── 앞쪽 현무암 바위와 해초 숲: 문어가 빼꼼 내다보는 자리(hides) ── */
    let front = rock(170, 1012, 222, 122, BASALT_F, [[90, 1000, 13], [180, 968, 10], [270, 1010, 12], [150, 1046, 9], [320, 1050, 8], [60, 950, 7]]) +
      rock(1752, 1032, 196, 112, BASALT_F, [[1650, 1030, 12], [1740, 998, 10], [1830, 1040, 11], [1700, 1060, 8], [1790, 960, 7]]);
    front += weed(60, 1080, 1.5, WEED[0], 4.4) + weed(330, 1090, 1.2, WEED[1], 3.8) + coral(250, 916, 0.9, CORAL.pink) + coral(96, 912, 0.6, CORAL.orange, 5.6) +
      weed(1560, 1084, 1.3, WEED[1], 4) + weed(1890, 1088, 1.5, WEED[0], 4.6) + coral(1800, 944, 0.7, CORAL.violet, 6.4) +
      weed(900, 1100, 0.8, WEED[1], 3.6) + weed(1180, 1104, 0.7, WEED[0], 4.2);

    return { defs: K.defs.join(''), back, front };
  }

  Shh.defineTheme({
    id: 'jeju', name: '제주 바다', desc: '자리돔, 문어와 남방큰돌고래',
    zones: {
      water: { y: [0.3, 0.7], depth: [0.74, 1] },
      floor: { y: [0.81, 0.9] }
    },
    hides: [{ x: 180, top: 930, w: 340 }, { x: 1740, top: 955, w: 320 }],
    draw,
    weather: 'murk', sign: 'basalt', confetti: 'bubbles',
    ambient: [{ id: 'waves', vol: 60 }],
    palette: {
      sky: ['#D4F0F2', '#3391BD', '#1F6491'],
      far: ['#3A86B1', '#2F79A4'],
      near: ['#5D6376', '#585E70'],
      floor: '#F0E2BF',
      dust: '#F7EED6',   // 모래 먼지
      accent: '#5DBB8A'
    }
  });

  /* ───────── 제주 바다 12종 (3-2) ───────── */
  const D = Shh.defineSpecies;

  D({
    id: 'damselfish', name: '자리돔', theme: 'jeju',
    rarity: 'common', size: 0.045, habitat: 'water', move: 'group', group: [3, 5], idle: ['tail', 'fin'], tall: 78,
    palette: { base: '#B7C6DA', shade: '#8FA2BC', belly: '#EEF3F8', fin: '#7F93B0' },
    build: (h, c, kit) => kit.fish(c, {
      body: [106, 124, 40, 28], eyeR: 4.6,
      dorsal: 'M84 102 Q100 82 126 99 Q106 104 84 102Z',
      fin: 'M100 132 q-14 6 -15 19 q13 1 21 -10Z',
      bodyMark: h.blob('M68 118 Q84 98 110 97 Q136 98 144 114 Q124 104 104 106 Q84 108 68 118Z', c.shade) + h.circle(90, 105, 4.4, h.LIGHT)   // 등의 흰 점
    })
  });

  D({
    id: 'puffer', name: '복어', theme: 'jeju',
    rarity: 'common', size: 0.075, habitat: 'water', move: 'swim', idle: ['fin', 'tail', 'puff'], tall: 110,
    palette: { base: '#EFC65C', shade: '#D9A53D', belly: '#FFF6DC', fin: '#F2A65A', spot: '#B98A2E' },
    build: (h, c, kit) => kit.fish(c, {
      body: [104, 122, 45, 41], mouth: 'o',
      tail: 'M62 122 C48 116 40 100 34 108 Q42 122 34 136 C40 144 48 128 62 122Z',
      dorsal: 'M92 84 Q100 68 114 82 Q104 88 92 84Z',
      fin: 'M88 132 q-16 2 -20 16 q16 4 24 -8Z',
      bodyMark: h.spots([[84, 100, 4], [100, 94, 3.2], [72, 116, 3.4], [118, 96, 2.8], [90, 114, 2.6]], c.spot, 0.7) +
        h.spots([[62, 100, 3], [72, 88, 3], [88, 80, 3], [122, 82, 3], [138, 92, 3], [148, 108, 3], [146, 140, 3], [132, 156, 3], [112, 163, 3], [90, 161, 3], [72, 150, 3], [61, 134, 3]], c.base)
    })
  });

  D({
    id: 'hermitcrab', name: '소라게', theme: 'jeju',
    rarity: 'common', size: 0.055, habitat: 'floor', move: 'walk', idle: ['claw', 'tilt', 'sway'], tall: 116,
    palette: { base: '#F2845C', shade: '#D96A45', shell: '#F3D9B1', swirl: '#E3A977' },
    build: (h, c) =>
      h.shadow(100, 188, 46) +
      h.part('leg-back', h.limb('M112 172 L104 186', c.shade, 6) + h.limb('M128 174 L124 187', c.shade, 6), [120, 172]) +
      /* 소라 껍데기: 위로 갈수록 작아지는 세 층 */
      h.part('body', h.circle(62, 88, 11, c.shell) + h.circle(70, 108, 21, c.shell) + h.ellipse(84, 142, 42, 38, c.shell) +
        h.stripes(['M52 124 Q78 112 112 124', 'M46 146 Q80 132 124 146', 'M54 100 Q68 94 86 102'], c.swirl, 5.5) + h.ellipse(108, 164, 20, 16, c.swirl)) +
      h.part('leg-front', h.limb('M120 174 L114 187', c.base, 6) + h.limb('M138 174 L140 187', c.base, 6), [129, 173]) +
      h.part('head', h.line('M122 136 Q120 122 113 116', c.shade, 2.6) + h.line('M136 136 Q140 122 147 118', c.shade, 2.6) +
        h.ellipse(128, 154, 24, 21, c.base) +
        h.face({ eyes: [[120, 150], [136, 150]], r: 4.6, blush: [[110, 160, 5.2], [146, 159, 4.6]], mouth: [128, 161, 'smile'] }) +
        h.anchor(126, 104), [120, 168]) +
      h.part('claw', h.ellipse(156, 170, 14, 10.5, c.base, -18) + h.blob('M160 160 Q174 152 176 164 Q168 166 162 168Z', c.shade), [146, 172])
  });

  D({
    id: 'starfish', name: '불가사리', theme: 'jeju',
    rarity: 'common', size: 0.05, habitat: 'floor', move: 'burrow', idle: ['spin', 'tilt'], tall: 106,
    palette: { base: '#FF9C6B', shade: '#EE7F52', dot: '#FFD0B0' },
    build: (h, c) => {
      const pts = [], dots = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 19 : 44, a = (-90 + i * 36) * Math.PI / 180;
        pts.push((100 + r * Math.cos(a)).toFixed(1) + ' ' + (138 + r * Math.sin(a)).toFixed(1));
        if (i % 2 === 0) dots.push([100 + 38 * Math.cos(a), 138 + 38 * Math.sin(a), 3.4]);
      }
      return h.shadow(100, 188, 42) +
        h.part('body', '<path d="M' + pts.join(' L') + 'Z" fill="' + c.base + '" stroke="' + c.base + '" stroke-width="18" stroke-linejoin="round"/>' + h.spots(dots, c.dot)) +
        h.part('head', h.face({ eyes: [[91, 134], [109, 134]], r: 4.8, blush: [[82, 144, 5.4], [118, 144, 5.4]], mouth: [100, 144, 'smile'] }) + h.anchor(104, 70), [100, 150]);
    }
  });

  D({
    id: 'jellyfish', name: '해파리', theme: 'jeju',
    rarity: 'common', size: 0.09, habitat: 'water', move: 'float', idle: ['pulse', 'arms', 'bob'], tall: 118,
    palette: { base: '#F7C6E0', shade: '#E9A3CB', light: '#FCE4F0' },
    build: (h, c) =>
      ['M72 114 C64 132 80 146 72 168', 'M90 116 C84 136 98 152 90 178', 'M110 116 C116 136 102 152 110 178', 'M128 114 C136 132 120 146 128 168']
        .map((d, i) => h.part('arm-' + (i + 1), h.limb(d, i % 3 ? c.shade : c.light, 6.5), [Number(d.slice(1, 4)), 114])).join('') +
      h.part('body', h.blob('M54 112 C54 68 146 68 146 112 Q135 123 123 114 Q112 125 100 114 Q88 125 77 114 Q65 123 54 112Z', c.base) + h.ellipse(82, 86, 13, 7, c.light, -24)) +
      h.part('head', h.face({ eyes: [[90, 98], [112, 98]], r: 5, blush: [[80, 108, 5.6], [122, 108, 5.6]], mouth: [101, 106, 'smile'] }) + h.anchor(104, 54), [100, 112])
  });

  D({
    id: 'urchin', name: '성게', theme: 'jeju',
    rarity: 'common', size: 0.045, habitat: 'floor', move: 'burrow', idle: ['puff', 'sway'], tall: 104,
    palette: { base: '#8E7CC3', shade: '#6F5DA8', light: '#B5A8DD' },
    build: (h, c) => {
      let spikes = '';
      for (let i = 0; i < 13; i++) {
        const a = (-200 + i * 18.4) * Math.PI / 180, r0 = 26, r1 = i % 2 ? 54 : 49;
        spikes += h.pill(100 + r0 * Math.cos(a), 148 + r0 * Math.sin(a), 100 + r1 * Math.cos(a), 148 + r1 * Math.sin(a), 7, i % 2 ? c.shade : c.light);
      }
      return h.shadow(100, 188, 42) +
        h.part('body', spikes + h.ellipse(100, 150, 37, 34, c.base)) +
        h.part('head', h.face({ eyes: [[90, 146], [110, 146]], r: 4.8, blush: [[80, 157, 5.4], [120, 157, 5.4]], mouth: [100, 157, 'smile'] }) + h.anchor(104, 78), [100, 170]);
    }
  });

  D({
    id: 'octopus', name: '문어', theme: 'jeju',
    rarity: 'uncommon', size: 0.12, habitat: 'floor', move: 'walk', idle: ['arms', 'tilt', 'pulse'], tall: 134,
    palette: { base: '#F27A6A', shade: '#D95F52', light: '#FFB3A2' },
    build: (h, c) => {
      const arms = ['M70 136 C54 150 44 164 30 168 C20 170 20 182 32 182', 'M82 146 C74 162 66 176 52 184', 'M96 150 C94 166 90 178 84 186',
        'M108 150 C112 166 116 178 122 186', 'M120 146 C130 160 140 174 154 184', 'M132 136 C148 150 158 162 172 166 C182 168 182 180 170 182'];
      return h.shadow(100, 188, 60) +
        arms.map((d, i) => h.part('arm-' + (i + 1), h.limb(d, i === 2 || i === 3 ? c.base : c.shade, 13), [Number(d.split(' ')[0].slice(1)), 140])).join('') +
        h.part('body', h.ellipse(100, 108, 46, 42, c.base) + h.spots([[72, 84, 5], [86, 72, 3.6], [126, 78, 4.4], [64, 100, 3]], c.light, 0.8)) +
        h.part('head', h.face({ eyes: [[90, 114], [114, 114]], r: 5.6, blush: [[78, 126, 6.4], [126, 126, 6.4]], mouth: [102, 126, 'o'] }) + h.anchor(106, 50), [100, 140]);
    }
  });

  D({
    id: 'seahorse', name: '해마', theme: 'jeju',
    rarity: 'uncommon', size: 0.07, habitat: 'water', move: 'swim', idle: ['fin', 'bob', 'tail'], tall: 138,
    palette: { base: '#F6B84B', shade: '#E09A2E', belly: '#FFE7A8' },
    build: (h, c) =>
      /* 돌돌 말린 꼬리 */
      h.part('tail', h.limb('M98 146 C112 160 110 182 92 182 C78 182 78 164 90 164 C97 164 99 172 93 174', c.base, 11), [98, 146]) +
      h.part('fin', h.blob('M82 108 Q62 110 60 128 Q74 132 84 124Z', c.shade), [82, 116]) +
      h.part('body', h.ellipse(98, 122, 22, 31, c.base, -8) + h.ellipse(105, 124, 12, 23, c.belly, -8) + h.stripes(['M97 108 L113 108', 'M97 119 L115 119', 'M98 130 L114 130', 'M100 141 L111 141'], c.shade, 2.6, 0.6)) +
      h.part('head', h.blob('M92 58 Q96 44 104 54 Q110 42 116 56Z', c.shade) + h.pill(122, 84, 146, 90, 11, c.base) + h.circle(148, 90, 6.4, c.shade) + h.ellipse(106, 78, 23, 21, c.base) +
        h.face({ eyes: [[101, 76], [117, 76]], r: 4.8, blush: [[93, 87, 5.2]], puff: [160, 92] }) + h.anchor(106, 36), [100, 96])
  });

  D({
    id: 'nudibranch', name: '갯민숭달팽이', theme: 'jeju',
    rarity: 'uncommon', size: 0.045, habitat: 'floor', move: 'walk', idle: ['ear', 'tail', 'sway'], tall: 82,
    palette: { base: '#5B8DEF', shade: '#3F6FD0', line: '#FFD95A', horn: '#FF9C4B' },
    build: (h, c) =>
      h.shadow(100, 188, 56) +
      /* 등 뒤쪽의 꽃잎 같은 아가미 */
      h.part('tail', h.ellipse(58, 138, 6, 13, c.horn, -24) + h.ellipse(70, 134, 6, 14, c.horn, 0) + h.ellipse(82, 138, 6, 13, c.horn, 24), [70, 150]) +
      h.part('body', h.blob('M36 176 C34 152 70 142 112 144 C150 144 170 154 168 172 C168 184 152 187 122 187 L54 187 C42 187 36 183 36 176Z', c.base) +
        h.line('M46 180 Q100 190 160 178', c.line, 5) + h.line('M60 156 Q96 148 128 152', c.line, 5)) +
      h.part('ear-l', h.pill(132, 146, 128, 126, 7, c.horn), [132, 146]) + h.part('ear-r', h.pill(150, 146, 154, 126, 7, c.horn), [150, 146]) +
      h.part('head', h.face({ eyes: [[134, 162], [152, 162]], r: 4.6, blush: [[125, 172, 5], [160, 171, 4.6]], mouth: [143, 172, 'smile'] }) + h.anchor(140, 104), [140, 176])
  });

  D({
    id: 'wrasse', name: '혹돔', theme: 'jeju',
    rarity: 'uncommon', size: 0.12, habitat: 'water', move: 'swim', idle: ['fin', 'tail', 'tilt'], tall: 100,
    palette: { base: '#EE8E86', shade: '#D8706A', belly: '#FBD3CB', fin: '#D8706A' },
    build: (h, c, kit) => kit.fish(c, {
      body: [102, 126, 50, 35],
      dorsal: 'M62 100 Q84 78 112 88 Q92 96 62 100Z',
      fin: 'M88 134 q-18 6 -20 22 q16 2 26 -12Z',   /* 펜 선이 들어가 지느러미가 입가를 가려 보여서 조금 뒤로 */
      /* 이마와 턱의 혹 */
      bodyMark: h.circle(132, 98, 19, c.base) + h.circle(140, 150, 11, c.base) + h.ellipse(126, 90, 8, 5, c.light, -20, 0.7)
    })
  });

  D({
    id: 'dolphin', name: '남방큰돌고래', theme: 'jeju',
    rarity: 'rare', size: 0.22, habitat: 'water', move: 'swim', idle: ['tail', 'fin', 'bob'], tall: 108,
    badges: ['해양보호생물'],
    palette: { base: '#B4C9DF', shade: '#93ABC6', belly: '#FBF3EC' },
    build: (h, c) =>
      h.part('tail', h.blob('M36 124 C24 118 14 106 5 104 Q12 124 5 146 C14 142 24 132 36 124Z', c.shade), [36, 124]) +
      /* 뒤로 누운 둥근 등지느러미 */
      h.part('fin-top', h.blob('M92 90 Q94 66 78 56 Q108 60 124 88Z', c.shade), [106, 90]) +
      /* 둥근 이마와 뭉툭한 주둥이 */
      h.part('body', h.blob('M30 124 C44 96 86 80 122 82 C152 82 172 92 176 108 C186 108 197 112 198 121 C198 130 186 134 172 134 C158 154 120 161 84 154 C60 150 42 140 30 124Z', c.base) +
        h.blob('M52 140 C88 160 146 158 174 132 C150 142 100 146 52 140Z', c.belly)) +
      h.part('fin', h.blob('M120 144 Q120 166 102 174 Q102 154 108 144Z', c.shade), [114, 146]) +
      h.part('head', h.face({ eyes: [[140, 108], [160, 108]], r: 5.6, blush: [[129, 121, 6.2], [169, 119, 5.2]], mouth: [180, 123, 'smile'], puff: [206, 116] }) + h.anchor(142, 62), [140, 124])
  });

  D({
    id: 'seaturtle', name: '바다거북', theme: 'jeju',
    rarity: 'rare', size: 0.15, habitat: 'water', move: 'swim', idle: ['fin', 'bob', 'tilt'], tall: 104,
    palette: { base: '#8DB36B', shade: '#6F9652', skin: '#D9E6A8', rim: '#F3E7B5' },
    build: (h, c) =>
      h.part('tail', h.blob('M56 128 Q32 136 26 154 Q46 152 62 138Z', c.skin), [58, 130]) +
      h.blob('M118 104 Q130 78 154 70 Q148 92 132 110Z', h.shade(c.skin, 0.1)) +
      h.part('body', h.ellipse(94, 126, 50, 28, c.rim) + h.ellipse(94, 116, 48, 31, c.base) +
        h.stripes(['M66 100 Q94 90 122 100', 'M54 118 L134 118', 'M82 92 L78 142', 'M108 92 L112 142'], c.shade, 3.2)) +
      h.part('fin', h.blob('M116 134 Q104 170 74 178 Q84 150 100 130Z', c.skin), [112, 132]) +
      h.part('head', h.ellipse(138, 118, 12, 10, c.skin) + h.ellipse(156, 112, 22, 19, c.skin) +
        h.face({ eyes: [[152, 108], [167, 108]], r: 4.6, blush: [[144, 119, 5.2], [173, 118, 4.4]], mouth: [160, 119, 'smile'] }) + h.anchor(156, 70), [140, 120])
  });
})();
