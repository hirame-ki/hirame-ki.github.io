/* 테마: 사파리 초원 (2026-12-03 사용자 요청으로 추가 — PRD 3장은 사바나를 기본에서 뺐으나 사용자가 넣기로 함)
   배경: 노을빛 하늘, 먼 평정봉(메사), 우산 모양 아카시아, 물웅덩이, 흰개미 둔덕, 바위 언덕.
   시끄러우면 누런 모래바람이 불어온다. 원본 영상은 분위기만 참고하고 그림·동물 구성은 새로 정했다. */
(function () {
  'use strict';

  /* ───────── 배경 (6-3: 하늘 → 먼 배경 → 가까운 배경 / 앞쪽 풀·바위) ─────────
     2026-12-08 새 그림(사용자 「그래픽이 너무 허접해」 → 비교 그림을 보고 「B로 사파리부터」): 펜 선 없이 Shh.art.brush로
     덩어리마다 세 톤, 먼 메사·초원은 안개 속으로. 해는 오른쪽 위. 자리(가지 끝 잎 방석·숨는 덤불과 바위·물웅덩이)는 예전과 같다 */
  function draw() {
    const K = Shh.art.brush('sa', 1208);
    const { R, n1, pt, P, E, C, G, clip, smooth, ridge, blobPts, tone, tone3, limb, canopyPts, leafy, tuft, flower, cloud } = K;
    const mv = K.mv;
    const BARK = ['#8C6A50', '#6B4F3E'];
    const LEAF = ['#B0C873', '#86A253', '#67823F'];
    const GRASS = ['#DDBB66', '#C49C4A'];

    /* ── 하늘: 위는 노을빛, 아래로 갈수록 밝은 크림. 해 둘레에 빛무리 ── */
    const sky = K.linear('sky', [[0, '#EEC2A2'], [0.3, '#F6D7BA'], [0.5, '#FBE9D0'], [1, '#FCEDD6']]);
    const glow = K.radial('glow', [[0, '#FFF9EA', 0.95], [0.25, '#FFF2D8', 0.7], [0.6, '#FCE5C2', 0.28], [1, '#FCE5C2', 0]]);
    const haze = K.linear('haze', [[0, '#FCEBD3', 0], [0.72, '#FCEBD3', 0.42], [1, '#FCEBD3', 0.12]]);
    const ground = K.linear('ground', [[0, '#F1DDB0'], [1, '#E8CC94']]);
    const water = K.linear('water', [[0, '#CBE9E2'], [0.5, '#A5D5D2'], [1, '#8BC3C5']]);

    let back = '<rect width="1920" height="1080" fill="' + sky + '"/>' +
      C(1440, 300, 430, glow) + C(1440, 300, 88, '#FFF3D9') + C(1446, 294, 70, '#FFF9EC') +
      cloud(230, 200, 300, 92, 120) + cloud(930, 126, 200, 64, 96) + cloud(1690, 228, 250, 76, 136) +
      G([[0, 0], [34, 14], [62, -6], [92, 20], [24, 38]].map((p) => '<path d="M' + (600 + p[0] - 9) + ' ' + (286 + p[1] - 4) + ' q5 -3 9 4 q4 -7 9 -4" fill="none" stroke="#A58671" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>').join(''), 'data-flock="75"');

    /* ── 먼 평정봉(메사): 위가 평평한 바위산. 해를 등진 왼쪽 비탈은 그늘, 윗면 가장자리는 햇빛 ── */
    const mesa = 'M-20 520 L-20 476 C30 474 80 472 118 466 L150 448 Q160 438 178 436 L196 431 L420 429 Q436 429 446 439 L470 463 C520 475 600 483 700 489 C860 497 1000 495 1130 487 L1188 476 L1212 454 Q1220 446 1234 446 L1416 444 Q1430 444 1438 454 L1462 478 C1560 490 1700 492 1820 486 C1870 484 1900 482 1940 482 L1940 560 L-20 560Z';
    back += clip(mesa, P(mesa, '#F0D2BE') + P(mesa, '#CDA18E', mv(0, 6)) + P(mesa, '#DDB4A0', mv(16, 6)) +
      /* 바위 결: 가로로 흐린 띠 두 줄 */
      P('M150 458 C230 455 330 459 452 455 L456 461 C330 465 230 461 150 464Z', '#D6AA96') + P('M1200 466 C1280 463 1360 467 1450 463 L1454 469 C1360 473 1280 469 1200 472Z', '#D6AA96'));
    back += '<rect x="0" y="380" width="1920" height="200" fill="' + haze + '"/>';

    /* ── 먼 초원과 아주 먼 아카시아 ── */
    back += P(ridge([[-20, 514], [200, 507], [420, 515], [640, 507], [880, 511], [1120, 503], [1360, 511], [1600, 505], [1940, 509]]), '#EFD5A5');
    const farTree = (x, y, s) => P(limb([x, y + 2], [x - 2 * s, y - 40 * s], [x + 2 * s, y - 84 * s], 7 * s, 4 * s), '#C7AC88') +
      P(limb([x, y - 46 * s], [x - 18 * s, y - 64 * s], [x - 38 * s, y - 86 * s], 4.5 * s, 2.5 * s), '#C7AC88') +
      P(limb([x + 1 * s, y - 52 * s], [x + 20 * s, y - 70 * s], [x + 40 * s, y - 90 * s], 4.5 * s, 2.5 * s), '#C7AC88') +
      P(smooth(canopyPts(x, y - 100 * s, 178 * s, 36 * s, 3), true), '#C9BC8E');
    back += [[150, 522, 0.5], [610, 514, 0.42], [1010, 518, 0.46], [1330, 512, 0.4], [1880, 516, 0.5]].map((t) => farTree(t[0], t[1], t[2])).join('');

    /* ── 가운데 초원 ── */
    back += P(ridge([[-20, 598], [240, 586], [480, 598], [720, 590], [960, 580], [1200, 596], [1440, 588], [1660, 580], [1940, 588]]), '#E8CA8D');
    /* 먼 덤불: 낮고 넓게 */
    const bush = (x, y, r) => tone3(canopyPts(x, y - r * 0.42, r * 3, r * 1.2, 3), ['#C9C690', '#AEAE74', '#969A63'], [r * 0.15, -r * 0.38], [r * 0.06, -r * 0.16]);
    back += [[90, 614, 16], [330, 606, 20], [520, 614, 14], [880, 600, 18], [1180, 608, 15], [1560, 600, 20], [1720, 606, 14]].map((t) => bush(t[0], t[1], t[2])).join('');
    /* 마른 풀 결: 멀수록 작고 흐리게 */
    let mid = '';
    for (let i = 0; i < 46; i++) {
      const y = R(610, 752), s = 0.45 + (y - 600) / 300, x = R(-10, 1930), l = R(10, 20) * s;
      mid += '<path d="M' + pt([x, y]) + 'q' + n1(l / 2) + ' ' + n1(-R(1, 2.5) * s) + ' ' + n1(l) + ' 0" fill="none" stroke="' + (i % 3 ? '#DEBF80' : '#F2DFB4') + '" stroke-width="' + n1(2 * s) + '" stroke-linecap="round"/>';
    }
    back += mid;

    /* ── 흰개미 둔덕: 해 쪽(오른쪽) 가장자리가 밝다 ── */
    const moundPts = [[720, 724], [730, 694], [737, 662], [744, 630], [750, 606], [756, 590], [763, 581], [770, 586], [775, 598], [780, 582], [787, 574], [794, 581], [798, 600], [803, 632], [810, 668], [818, 700], [828, 724]];
    back += E(744, 725, 72, 9, '#DDBB80') +
      tone3(moundPts, ['#E8AE7A', '#D48F5C', '#B57347'], [10, -3], [7, -2], E(758, 642, 5, 7, '#9E623C') + E(791, 614, 4, 6, '#9E623C') + E(778, 680, 5, 6.5, '#9E623C'));

    /* ── 물웅덩이: 젖은 모래 둘레 + 하늘이 비친 물 + 가끔 반짝이는 물빛 ── */
    back += P(smooth(blobPts(1200, 721, 242, 42, 16, 0.035), true), '#D9B983') + P(smooth(blobPts(1200, 716, 216, 31, 16, 0.035), true), water) +
      E(1196, 703, 150, 6, '#D9F0EA', 'opacity=".8"') +
      G(E(1140, 710, 34, 3.5, '#F4FBF7') + E(1252, 718, 44, 3.5, '#F4FBF7') + E(1194, 726, 18, 3, '#F4FBF7'), 'data-twinkle="3" data-over');
    const reeds = (x, y, s, flip) => {
      let o = '';
      for (let i = 0; i < 6; i++) {
        const k = (i - 2.5) / 2.5, hgt = s * R(38, 58), tip = [x + (k * 10 + (flip ? -8 : 8)) * s, y - hgt];
        o += P('M' + pt([x + k * 6 * s - 2.4 * s, y]) + 'Q' + pt([x + k * 7 * s, y - hgt * 0.6]) + ' ' + pt(tip) + 'Q' + pt([x + k * 7 * s + 3 * s, y - hgt * 0.55]) + ' ' + pt([x + k * 6 * s + 2.4 * s, y]) + 'Z', i % 2 ? '#7E9C4C' : '#97B45C');
      }
      return o;
    };
    back += reeds(992, 726, 1, false) + reeds(1022, 720, 0.7, false) + reeds(1392, 722, 1, true) + reeds(1414, 716, 0.75, true);

    /* ── 바위 언덕(코피): 둥근 바위 셋 ── */
    const ROCK = ['#E3CDB1', '#C9A887', '#A98A6D'];
    const boulder = (cx, cy, rx, ry) => E(cx - rx * 0.15, cy + ry * 0.55, rx * 1.05, ry * 0.2, '#D6B47E') +
      tone3(blobPts(cx, cy, rx, ry, 9, 0.07, 0.5), ROCK, [rx * 0.14, -ry * 0.24], [rx * 0.07, -ry * 0.16]);
    back += boulder(1676, 680, 64, 42) + boulder(1540, 694, 50, 33) + boulder(1604, 716, 98, 48);

    /* ── 풀 띠와 모래 바닥(친구들이 걷는 곳) ── */
    back += P(ridge([[-20, 770], [200, 762], [420, 772], [640, 764], [880, 774], [1100, 764], [1340, 772], [1580, 762], [1800, 770], [1940, 766]]), '#DCBB79');
    back += P(ridge([[-20, 786], [240, 778], [480, 788], [720, 780], [960, 790], [1200, 780], [1440, 788], [1680, 778], [1940, 786]]), ground);
    /* 풀 띠 위 풀 무더기 */
    back += [[60, 784, 0.6], [92, 788, 0.42], [380, 786, 0.55], [600, 782, 0.5], [628, 786, 0.36], [930, 790, 0.6], [1110, 782, 0.45], [1300, 786, 0.58], [1330, 790, 0.4], [1620, 780, 0.5], [1860, 786, 0.6], [1888, 790, 0.4]]
      .map((t) => tuft(t[0], t[1], t[2], ['#D6B366', '#BF9748'])).join('');
    /* 앞쪽으로 갈수록 조금 짙은 모래 띠 */
    back += P(ridge([[-20, 1002], [320, 990], [720, 1002], [1120, 988], [1520, 1000], [1940, 990]]), '#E5C78E');
    /* 모래 결과 작은 돌 */
    let tex = '';
    for (let i = 0; i < 80; i++) {
      const x = R(-10, 1930), y = R(806, 1070), s = 0.6 + (y - 800) / 320, l = R(12, 26) * s;
      tex += '<path d="M' + pt([x, y]) + 'q' + n1(l / 2) + ' ' + n1(-R(1.5, 3.5) * s) + ' ' + n1(l) + ' 0" fill="none" stroke="' + (i % 4 ? '#E2C68E' : '#F7EAC9') + '" stroke-width="' + n1(2.2 * s) + '" stroke-linecap="round"/>';
    }
    for (let i = 0; i < 12; i++) {
      const x = R(40, 1880), y = R(820, 1060), r = R(5, 9) * (0.7 + (y - 800) / 400);
      tex += E(x, y, r * 1.5, r, '#C9AA7A') + E(x + r * 0.25, y - r * 0.3, r * 1.05, r * 0.55, '#DCC29A');
    }
    back += tex;
    back += [[440, 800, 0.7], [720, 810, 0.9], [1260, 806, 0.8], [1520, 796, 0.7], [580, 904, 0.9], [1360, 940, 1], [860, 970, 0.8]]
      .map((t) => tuft(t[0], t[1], t[2], GRASS)).join('');
    back += [[320, 870, '#F6C744', '#C8642A'], [660, 944, '#FFF1D0', '#F2B544'], [1200, 884, '#F6C744', '#C8642A'], [1580, 904, '#FFF1D0', '#F2B544'], [1000, 1004, '#F29A3D', '#B4532A'], [1760, 964, '#F6C744', '#C8642A']]
      .map((f) => flower(f[0], f[1], 8, f[2], f[3])).join('');

    /* ── 큰 아카시아 두 그루: 낮은 가지 끝 잎 방석은 코뿔새·독수리가 앉는 자리(zones.tree) ── */
    function bigTree(o) {
      let wood = '';
      o.limbs.forEach((l) => { wood += tone(limb(l[0], l[1], l[2], l[3], l[4]), BARK[0], BARK[1], l[3] * 0.36, 0); });
      const leaves = o.leaves.map((c) => leafy(c[0], c[1], c[2], c[3], c[4], LEAF)).join('');
      return E(o.shadow[0], o.shadow[1], o.shadow[2], o.shadow[3], '#DCC08A') + wood + G(leaves, 'data-sway="' + o.sway + '" data-pivot="' + o.pivot + '"');
    }
    back += bigTree({
      shadow: [214, 818, 130, 12],
      limbs: [[[250, 822], [238, 640], [258, 430], 34, 17], [[252, 572], [196, 528], [146, 494], 15, 6], [[256, 512], [330, 482], [398, 464], 15, 6], [[258, 452], [226, 412], [196, 372], 11, 5], [[260, 444], [300, 404], [334, 370], 11, 5]],
      leaves: [[206, 304, 222, 54, 3], [330, 300, 198, 50, 3], [262, 354, 452, 80, 5], [142, 494, 112, 30, 2], [398, 464, 116, 30, 2]],
      sway: '5,1.1', pivot: '258 420'
    });
    back += bigTree({
      shadow: [1660, 812, 118, 11],
      limbs: [[[1700, 816], [1712, 640], [1704, 470], 28, 15], [[1700, 644], [1650, 612], [1606, 584], 13, 5], [[1704, 584], [1760, 558], [1812, 544], 13, 5], [[1704, 502], [1676, 472], [1660, 448], 9, 4], [[1706, 494], [1740, 468], [1758, 450], 9, 4]],
      leaves: [[1676, 400, 176, 46, 3], [1704, 438, 352, 80, 4], [1606, 584, 106, 28, 2], [1812, 544, 110, 28, 2]],
      sway: '4.4,1', pivot: '1704 480'
    });

    /* ── 앞쪽(친구보다 앞): 왼쪽 덤불·오른쪽 바위·키 큰 풀. 친구들이 빼꼼 내다보는 자리(hides) ── */
    const BUSH_B = ['#9CB862', '#7B9749', '#617C3C'], BUSH_F = ['#B2CC72', '#8EAA55', '#718D45'];
    const lump = (cx, cy, r, col, ry) => { ry = ry || r * 0.9; return tone3(blobPts(cx, cy, r, ry, 11, 0.06), col, [r * 0.16, -ry * 0.24], [r * 0.06, -ry * 0.14]); };
    let front = lump(262, 1070, 240, BUSH_B, 78) + lump(150, 996, 88, BUSH_B) + lump(388, 1004, 84, BUSH_B) + lump(268, 970, 100, BUSH_F) +
      lump(204, 938, 46, BUSH_F) + lump(332, 928, 42, BUSH_F) + lump(120, 968, 34, BUSH_F);
    front += [[178, 944], [298, 954], [370, 976], [236, 992], [140, 1010]].map((b) => flower(b[0], b[1], 8, '#F6C744', '#C8642A')).join('');
    front += E(1680, 1076, 190, 18, '#CDAE79') + tone3(blobPts(1696, 1012, 160, 104, 11, 0.05, 0.55), ROCK, [24, -16], [12, -12]) +
      tone3(blobPts(1552, 1058, 60, 34, 9, 0.07, 0.5), ['#DCC4A6', '#C2A080', '#A28368'], [9, -7], [5, -6]);
    const TALL = ['#D6B05A', '#B88F42'];
    front += tuft(1490, 1078, 2.4, TALL, 'data-sway="4,3"') + tuft(1880, 1082, 2.6, TALL, 'data-sway="3.6,3"') + tuft(530, 1082, 2.1, TALL, 'data-sway="4.4,3"') +
      tuft(780, 1088, 1.5, TALL, 'data-sway="3.8,4"') + tuft(1180, 1090, 1.6, TALL, 'data-sway="4.6,4"') + tuft(30, 1078, 2.3, TALL, 'data-sway="4,3"');

    return { defs: K.defs.join(''), back, front };
  }

  Shh.defineTheme({
    id: 'safari', name: '사파리 초원', desc: '미어캣, 기린과 아기 코끼리',
    zones: {
      ground: { y: [0.76, 0.9] },
      /* 새가 앉는 자리: 아카시아 가지 끝 넷·잎 지붕 위 넷, 흰개미 둔덕 꼭대기, 바위 언덕 (12-09 늘림, 앉은 새는 4마리까지) */
      tree: { points: [[150, 478], [392, 448], [1612, 568], [1806, 528], [200, 272], [440, 310], [1640, 374], [1838, 398], [787, 577], [1590, 669]], depth: 0.82, max: 4 },
      sky: { y: [0.1, 0.36] }
    },
    hides: [{ x: 266, top: 916, w: 320 }, { x: 1696, top: 910, w: 300 }],
    draw,
    weather: 'sand', sign: 'savanna', confetti: 'blooms',
    ambient: [{ id: 'wind', vol: 45 }, { id: 'savanna', vol: 35 }],
    /* 테마 고르기 작은 그림(stage.js swatch)·모래바람 색: 12-08 새 배경 색에 맞춤 */
    palette: {
      sky: ['#F1C9AB', '#FBE9D0'],
      far: ['#DDB4A0', '#E8CA8D'],
      near: ['#DCBB79', '#C49C4A'],
      floor: '#EFD9A8',
      dust: '#F1DDB0',
      accent: '#D9822B'
    }
  });

  /* ───────── 사파리 초원 13종(12-08 독수리 더함). 한 종 = 실루엣 1 + 무늬 1 + 색 1만 과장 (5-2) ───────── */
  const D = Shh.defineSpecies;

  D({
    id: 'meerkat', name: '미어캣', theme: 'safari',
    rarity: 'common', size: 0.07, habitat: 'ground', move: 'burrow', idle: ['tilt', 'tail', 'ear'], tall: 150,
    palette: { base: '#D8B98C', belly: '#F4E6C8', patch: '#6B5444', ear: '#B89870' },
    build: (h, c) =>
      h.shadow(100, 188, 34) +
      h.part('tail', h.limb('M86 176 Q62 180 54 166', c.base, 8) + h.limb('M58 170 Q55 167 54 164', c.patch, 8), [86, 176]) +
      h.part('leg-back', h.foot(90, 184, 11, h.shade(c.base, 0.08)), [90, 184]) +
      h.part('body', h.ellipse(100, 140, 25, 42, c.base) + h.cls(h.ellipse(107, 146, 14, 31, c.belly), 'i') +
        h.stripes(['M80 122 Q84 126 82 132', 'M78 142 Q83 146 81 152'], c.shade, 3, 0.6)) +
      h.part('leg-front', h.foot(112, 184, 11, c.shade), [112, 184]) +
      /* 가슴 앞에 모은 두 손: 망보는 자세 (12-03 걸을 때 발과 따로 움직이게 떼어 냄) */
      h.part('paw', h.ellipse(114, 118, 6, 9, c.shade, -30) + h.ellipse(122, 120, 5.5, 8.5, c.base, -30), [116, 110]) +
      h.part('head',
        h.part('ear-l', h.circle(88, 74, 6.5, c.ear), [88, 78]) + h.part('ear-r', h.circle(116, 70, 5.5, c.ear), [116, 74]) +
        h.ellipse(102, 84, 22, 20, c.base) + h.blob('M110 76 Q132 80 138 90 Q132 98 114 96Z', c.base) +
        /* 눈가의 짙은 얼룩 */
        h.ellipse(97, 87, 8.5, 7.5, c.patch, -10) + h.ellipse(113, 86, 8, 7.5, c.patch, 10) +
        h.ellipse(97, 87, 6.2, 6.6, c.belly) + h.ellipse(113, 86, 6, 6.6, c.belly) +
        h.nose(137, 90, 2.8) +
        h.face({ eyes: [[97, 87], [113, 86]], r: 4.4, blush: [[88, 98, 5]], mouth: [124, 98, 'smile'], puff: [146, 98] }) +
        h.anchor(104, 46), [100, 102])
  });

  D({
    id: 'zebra', name: '얼룩말', theme: 'safari',
    rarity: 'common', size: 0.19, habitat: 'ground', move: 'walk', idle: ['tail', 'ear', 'graze'], tall: 150,
    palette: { base: '#FBF6EC', stripe: '#3F3A40', belly: '#FFFDF8', hoof: '#4A4448', muzzle: '#5E5860', ear: '#E9D6D0' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 132, 44, 27], legW: 11, hoof: c.hoof, legFill: '#F1EADD',
      tail: h.limb('M44 124 Q30 136 32 156', c.base, 5) + h.ellipse(32, 160, 5, 8, c.stripe), tailPivot: [44, 124],
      bodyMark: h.stripes(['M62 110 Q58 130 66 152', 'M76 106 Q72 128 80 156', 'M92 106 Q88 130 96 158', 'M108 108 Q104 128 110 150', 'M122 92 Q114 104 118 118', 'M48 118 Q46 132 52 146'], c.stripe, 5.5) +
        /* 목 위로 곧게 선 갈기 */
        h.blob('M118 92 Q124 74 140 62 Q146 60 150 64 Q136 76 128 96Z', c.stripe),
      head: {
        at: [142, 82, 26, 25],
        ears: [{ x: 126, y: 62, type: 'leaf', s: 0.95, inner: c.ear, deg: -26 }, { x: 156, y: 58, type: 'leaf', s: 0.95, inner: c.ear, deg: 22 }],
        mark: h.stripes(['M128 66 Q134 70 132 78', 'M140 62 Q144 68 142 74', 'M152 64 Q152 70 150 76'], c.stripe, 3.6),
        snout: { rx: 14, ry: 10, dx: 6, dy: 2, fill: c.muzzle }, nose: { r: 2.4, dx: 10, dy: 2, fill: '#2E2A2E' }, mouthY: 0.66
      }
    })
  });

  D({
    id: 'flamingo', name: '홍학', theme: 'safari',
    rarity: 'common', size: 0.14, habitat: 'ground', move: 'walk', idle: ['peck', 'tilt', 'wing'], tall: 172,
    palette: { base: '#F7A1B3', shade: '#EC7E97', belly: '#FCC9D3', leg: '#E9879B', bill: '#2F2A2E' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 100, 32, 23], legFill: c.leg, legW: 4.4, legs: [90, 100], shadow: 32,
      tail: h.blob('M66 96 Q52 92 48 102 Q58 108 70 106Z', c.shade) + h.ellipse(52, 101, 5, 4, c.bill), tailPivot: [66, 100],
      wing: h.blob('M68 96 Q74 80 98 86 Q108 100 92 112 Q74 112 68 96Z', c.shade), wingPivot: [94, 88],
      /* 길게 휜 목 */
      bodyMark: h.limb('M114 88 C132 76 128 58 116 50 C106 42 112 30 122 28', c.base, 11),
      head: {
        at: [124, 28, 15, 13], eyeR: 4.4, mouth: false, blush: 'left',
        /* 아래로 꺾인 부리: 밝은 뿌리 + 검은 끝 */
        front: h.blob('M134 24 Q150 24 156 34 Q158 42 152 46 Q150 36 140 34 Q134 32 134 24Z', '#F6E3E6') + h.blob('M150 34 Q158 38 156 46 Q152 48 150 44Z', c.bill),
        puff: [164, 34], bubbleUp: 12
      }
    })
  });

  D({
    id: 'warthog', name: '혹멧돼지', theme: 'safari',
    rarity: 'common', size: 0.095, habitat: 'ground', move: 'walk', idle: ['tail', 'ear', 'graze'], tall: 124,
    palette: { base: '#A57F6B', mane: '#5E4638', snout: '#C99E8A', hoof: '#5A4438', ear: '#D3A894', tusk: '#FFF6E6' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 140, 44, 28], legW: 10, hoof: c.hoof, neck: false,
      /* 달릴 때 곧게 세우는 꼬리 */
      tail: h.limb('M46 132 L40 104', c.base, 4.5) + h.ellipse(40, 100, 4.5, 7, c.mane), tailPivot: [46, 132],
      bodyMark: h.blob('M52 120 Q70 104 104 106 Q122 108 128 118 Q104 112 84 116 Q66 118 52 120Z', c.mane),
      head: {
        at: [134, 120, 30, 27],
        back: h.blob('M110 100 Q114 88 126 92 Q122 100 118 106Z', c.mane),
        ears: [{ x: 118, y: 96, type: 'pointy-soft', s: 0.8, inner: c.ear, deg: -30 }, { x: 146, y: 94, type: 'pointy-soft', s: 0.8, inner: c.ear, deg: 18 }],
        /* 얼굴 양옆의 혹 */
        mark: h.circle(124, 124, 4.5, c.shade) + h.circle(150, 112, 4, c.shade),
        front: h.ellipse(156, 132, 13, 10, c.snout) + h.spots([[152, 131, 1.8], [160, 131, 1.8]], '#7A5848') +
          '<path class="m" d="M144 136 Q140 124 150 120 Q146 128 150 134Z" fill="' + c.tusk + '" stroke="#8A6F5C" stroke-width=".9" stroke-linejoin="round"/>' +
          '<path class="m" d="M166 134 Q172 124 166 118 Q168 128 162 134Z" fill="' + c.tusk + '" stroke="#8A6F5C" stroke-width=".9" stroke-linejoin="round"/>',
        mouth: 'smile', mouthY: 0.8, puff: [176, 134]
      }
    })
  });

  D({
    id: 'hornbill', name: '코뿔새', theme: 'safari',
    rarity: 'common', size: 0.065, habitat: 'tree', move: 'fly', forage: 'hop', idle: ['tilt', 'wing', 'peck'], tall: 128,
    palette: { base: '#F5F2EA', wing: '#3F3A3C', bill: '#F6C744', ring: '#E9A33A', cap: '#55504F' },
    build: (h, c, kit) => kit.bird(c, {
      body: [92, 150, 30, 30], shadow: 30, legFill: '#5A5352',
      tail: h.blob('M68 160 Q40 168 30 186 Q50 188 74 172Z', c.wing) + h.stripes(['M44 178 L60 170'], c.base, 3.4),
      wing: h.blob('M66 148 Q70 124 94 130 Q104 150 86 168 Q70 166 66 148Z', c.wing) + h.spots([[78, 142, 2.6], [88, 150, 2.6], [78, 156, 2.4]], c.base),
      wingPivot: [90, 134],
      head: {
        at: [106, 106, 26, 25], mouth: false, blush: 'left',
        mark: h.blob('M82 96 Q88 80 108 80 Q126 82 130 96 Q108 88 82 96Z', c.cap),
        /* 큰 바나나 모양 부리 */
        front: h.blob('M122 98 Q150 94 168 112 Q172 120 166 122 Q150 112 126 116Z', c.bill) + h.blob('M124 98 Q140 92 150 98 Q138 100 126 104Z', c.ring),
        puff: [178, 120]
      }
    })
  });

  /* 12-08 사용자 요청 "사파리에 독수리도": 흰 머리·짙은 갈색 몸·노란 갈고리 부리. 아카시아 가지에 앉고, 날 때는 큰 날개를 편다 */
  D({
    id: 'eagle', name: '독수리', theme: 'safari',
    rarity: 'uncommon', size: 0.1, habitat: 'tree', move: 'fly', forage: 'sit', soar: true, idle: ['tilt', 'wing', 'tail'], tall: 124,
    palette: { base: '#7A5139', belly: '#94694F', wing: '#4A2E20', white: '#FBF7EE', bill: '#F6C344', hook: '#DE9B2E', leg: '#F2B53E' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 142, 32, 36], legs: [86, 104], legFill: c.leg, legW: 5.6, shadow: 38, span: [1.5, 1.3],
      /* 흰 꽁지깃: 부채처럼 아래로 */
      tail: h.blob('M70 162 Q52 170 46 190 Q56 196 66 188 Q68 196 78 192 Q80 178 82 166Z', c.white), tailPivot: [74, 164],
      /* 접은 큰 날개: 끝 깃이 꽁지 쪽으로 길게 */
      wing: h.blob('M66 128 Q70 104 96 110 Q110 134 100 164 Q92 184 70 186 Q76 170 70 160 Q62 146 66 128Z', c.wing) +
        h.stripes(['M78 150 Q84 158 82 168', 'M88 146 Q94 156 92 168'], '#6E4A38', 2.6),
      wingPivot: [90, 112],
      /* 흰 목털: 머리에서 가슴으로 이어진다 */
      bodyMark: h.blob('M94 104 Q110 98 128 106 Q130 122 114 130 Q98 128 94 104Z', c.white),
      head: {
        at: [112, 96, 28, 25], fill: c.white, eyeR: 5, blush: 'left',
        /* 뒤통수의 삐죽한 깃 */
        back: h.blob('M88 92 Q76 98 80 110 Q86 104 92 104Z', c.white) + h.blob('M90 104 Q80 114 86 122 Q90 114 96 112Z', c.white),
        /* 노란 갈고리 부리 */
        front: h.blob('M135 92 Q151 88 160 98 Q165 106 161 116 Q158 121 154 116 Q155 108 147 106 L137 106 Q132 100 135 92Z', c.bill) +
          h.blob('M155 109 Q161 111 160 117 Q158 121 154 116Z', c.hook) + h.blob('M137 106 L148 106 Q151 110 146 113 Q140 114 137 110Z', c.hook),
        mouth: false, puff: [174, 112]
      }
    })
  });

  D({
    id: 'dungbeetle', name: '쇠똥구리', theme: 'safari',
    rarity: 'common', size: 0.045, habitat: 'ground', move: 'walk', rollBall: true, idle: ['arms', 'tilt'], tall: 96,   // 걸으면 공이 데굴데굴
    palette: { base: '#3F5D78', shade: '#304A62', shine: '#6E92B4', leg: '#2C3E50', ball: '#9C7452', ballD: '#7F5C40' },
    build: (h, c) =>
      h.shadow(100, 188, 58) +
      h.part('leg-back', h.limb('M66 168 L54 184', c.leg, 5) + h.limb('M82 172 L80 186', c.leg, 5), [74, 170]) +
      h.part('body', h.ellipse(80, 156, 30, 24, c.base) + h.line('M80 134 L80 178', c.shade, 2.4) +
        h.ellipse(70, 146, 8, 4.5, c.shine, -24, 0.8)) +
      h.part('leg-front', h.limb('M96 172 L100 186', c.leg, 5), [96, 172]) +
      /* 앞발로 미는 동그란 공 */
      h.part('hold', h.circle(146, 160, 27, c.ball) + h.spots([[136, 150, 3.4], [154, 166, 3], [148, 146, 2.4], [140, 172, 2.6]], c.ballD) +
        h.ellipse(138, 148, 7, 4, '#B78F6A', -30, 0.8), [146, 160]) +
      h.part('arm-1', h.limb('M108 156 Q116 150 120 154', c.leg, 5), [108, 156]) +
      h.part('arm-2', h.limb('M106 166 Q114 166 120 170', c.leg, 5), [106, 166]) +
      h.part('head', h.ellipse(104, 148, 15, 14, c.shade) + h.ellipse(100, 148, 5.2, 6, '#E4EEF8') + h.ellipse(111, 148, 5.2, 6, '#E4EEF8') +
        h.part('ear-l', h.limb('M100 136 Q98 126 92 122', c.leg, 3.4), [100, 136]) + h.part('ear-r', h.limb('M108 136 Q112 126 118 124', c.leg, 3.4), [108, 136]) +
        h.face({ eyes: [[100, 148], [111, 148]], r: 3.6, blush: [[94, 156, 4]], mouth: [106, 156, 'smile'], puff: [124, 142] }) + h.anchor(104, 106), [98, 160])
  });

  D({
    id: 'giraffe', name: '기린', theme: 'safari',
    rarity: 'uncommon', size: 0.42, habitat: 'ground', move: 'walk', idle: ['ear', 'graze', 'tail'], tall: 186,
    palette: { base: '#F2C66D', patch: '#C27A3E', belly: '#FBE6B8', hoof: '#6E5240', ear: '#F6D9A0', horn: '#8A6442' },
    build: (h, c, kit) => kit.quad(c, {
      body: [82, 128, 38, 22], legW: 9.5, hoof: c.hoof,
      /* 길고 곧은 목 */
      neck: 'M96 122 C104 96 116 66 128 40 L148 46 C138 72 126 100 122 126Z',
      tail: h.limb('M46 120 Q38 134 40 150', c.base, 4) + h.ellipse(40, 154, 4.5, 7, c.horn), tailPivot: [46, 120],
      bodyMark: h.blob('M122 52 Q126 42 134 40 Q130 50 128 58Z', c.horn) +
        h.blob('M110 74 Q116 70 120 76 Q118 84 112 84 Q106 80 110 74Z', c.patch) + h.blob('M118 96 Q126 92 128 100 Q124 108 118 106 Q114 100 118 96Z', c.patch) +
        h.blob('M126 56 Q132 54 132 62 Q128 68 124 64Z', c.patch) +
        [[60, 116], [80, 112], [100, 118], [70, 134], [92, 136], [112, 132], [56, 134]].map((p) =>
          h.blob('M' + (p[0] - 7) + ' ' + (p[1] - 4) + ' Q' + p[0] + ' ' + (p[1] - 9) + ' ' + (p[0] + 7) + ' ' + (p[1] - 3) + ' Q' + (p[0] + 8) + ' ' + (p[1] + 5) + ' ' + p[0] + ' ' + (p[1] + 7) + ' Q' + (p[0] - 8) + ' ' + (p[1] + 5) + ' ' + (p[0] - 7) + ' ' + (p[1] - 4) + 'Z', c.patch)).join(''),
      head: {
        at: [148, 36, 20, 17], eyeR: 4.4,
        /* 머리 위 뭉툭한 뿔 두 개 */
        back: h.pill(140, 22, 138, 8, 4.5, c.horn) + h.circle(138, 7, 4.2, c.horn) + h.pill(152, 21, 154, 8, 4.5, c.horn) + h.circle(154, 7, 4.2, c.horn),
        ears: [{ x: 130, y: 28, type: 'leaf', s: 0.6, inner: c.ear, deg: -70 }, { x: 160, y: 24, type: 'leaf', s: 0.6, inner: c.ear, deg: 60 }],
        snout: { rx: 11, ry: 8, dx: 6, dy: 2, fill: c.belly }, nose: { r: 2, dx: 10, dy: 2 }, mouthY: 0.7, bubbleUp: 22
      }
    })
  });

  D({
    id: 'cheetah', name: '치타', theme: 'safari',
    rarity: 'uncommon', size: 0.12, habitat: 'ground', move: 'walk', idle: ['tail', 'tilt', 'ear'], tall: 128,
    palette: { base: '#EBB95C', belly: '#FBEBC6', spot: '#5E4632', ear: '#F6D9A0', hoof: '#D79B45' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 136, 46, 22], legW: 10, neck: false,
      tail: h.limb('M44 132 C22 140 16 160 26 176', c.base, 8) + h.stripes(['M22 158 l7 -1', 'M22 166 l7 1'], c.spot, 3) + h.circle(27, 177, 4.6, c.spot), tailPivot: [44, 132],
      bodyMark: h.spots([[58, 126, 2.8], [70, 120, 2.8], [84, 118, 2.8], [98, 120, 2.8], [112, 124, 2.6], [64, 136, 2.6], [78, 132, 2.8], [92, 132, 2.8], [106, 136, 2.6], [56, 146, 2.4], [120, 134, 2.4], [74, 146, 2.4]], c.spot),
      head: {
        at: [136, 108, 27, 24],
        ears: [{ x: 120, y: 88, s: 0.66, fill: c.base, inner: c.spot }, { x: 148, y: 84, s: 0.66, fill: c.base, inner: c.spot }],
        /* 눈물 줄무늬: 눈 안쪽에서 입가로 */
        mark: h.stripes(['M129 113 Q128 122 132 130', 'M151 113 Q154 121 150 128'], c.spot, 3) + h.spots([[124, 96, 1.8], [134, 92, 1.8], [146, 94, 1.8]], c.spot),
        snout: { rx: 12, ry: 8, dx: 3, dy: 1, fill: c.belly }, nose: { r: 2.8, dx: 4, dy: 1, fill: '#4A3A30' }, mouthY: 0.64
      }
    })
  });

  D({
    id: 'hippo', name: '하마', theme: 'safari',
    rarity: 'uncommon', size: 0.15, habitat: 'ground', move: 'walk', idle: ['ear', 'tilt', 'tail'], tall: 112,
    palette: { base: '#A99AC0', belly: '#D8C3D6', snout: '#C9B2D0', ear: '#E8B9C8', hoof: '#857598' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 142, 50, 32], legW: 16, hoof: c.hoof, neck: false, shadow: 62,
      tail: h.tail('short', 38, 136, c.shade, 0.6), tailPivot: [40, 136],
      head: {
        at: [134, 118, 32, 27],
        ears: [{ x: 116, y: 94, s: 0.56, inner: c.ear }, { x: 140, y: 90, s: 0.56, inner: c.ear }],
        /* 크고 넓적한 주둥이 */
        front: h.cls(h.ellipse(158, 132, 21, 16, c.snout), 'i') + h.spots([[152, 124, 2.4], [164, 124, 2.4]], '#7E6D92') +
          h.line('M146 140 Q158 146 170 140', h.INK, 2.2),
        mouth: false, puff: [184, 132]
      }
    })
  });

  D({
    id: 'ostrich', name: '타조', theme: 'safari',
    rarity: 'uncommon', size: 0.24, habitat: 'ground', move: 'walk', idle: ['peck', 'tilt', 'wing'], tall: 178,
    palette: { base: '#4A4446', wing: '#F5F2EA', neck: '#E9C9BE', leg: '#E3A29C', bill: '#E8B59A' },
    build: (h, c, kit) => kit.bird(c, {
      body: [90, 104, 36, 27], legFill: c.leg, legW: 6.4, legs: [84, 100], shadow: 40, belly: false,
      tail: h.blob('M58 92 Q40 80 38 98 Q44 108 60 106Z', c.wing), tailPivot: [60, 98],
      wing: h.blob('M62 102 Q66 82 92 86 Q104 104 84 118 Q66 116 62 102Z', c.wing) + h.stripes(['M72 98 Q80 102 86 98', 'M70 108 Q80 112 88 108'], '#D9D2C4', 2.4),
      wingPivot: [90, 90],
      bodyMark: h.limb('M112 92 C122 76 116 56 118 40 C118 32 122 28 126 26', c.neck, 10),
      head: {
        at: [128, 26, 15, 14], fill: c.neck, eyeR: 5,
        back: h.circle(120, 14, 5, '#B9A9A2') + h.circle(128, 12, 4.4, '#B9A9A2'),
        beak: { s: 1.05, fill: c.bill, dx: 0.88, dy: 0.42 }, blush: 'left', bubbleUp: 16
      }
    })
  });

  D({
    id: 'babyelephant', name: '아기 코끼리', theme: 'safari',
    rarity: 'rare', size: 0.2, habitat: 'ground', move: 'walk', idle: ['ear', 'tail', 'tilt'], tall: 138,
    palette: { base: '#A8B7C8', belly: '#C3CFDC', ear: '#EBC2CA', nail: '#F6EFE2', hoof: '#A8B7C8' },
    build: (h, c, kit) => kit.quad(c, {
      body: [82, 132, 50, 36], legW: 19, neck: false, shadow: 66,
      tail: h.limb('M34 124 Q26 138 28 150', c.shade, 4) + h.ellipse(28, 153, 4, 6, h.shade(c.base, 0.25)), tailPivot: [34, 124],
      front: h.spots([[60, 184, 2.6], [112, 184, 2.6], [117, 184, 2.4], [65, 184, 2.4]], c.nail),
      head: {
        at: [134, 102, 34, 31],
        /* 먼 쪽 귀는 머리 뒤로 조금, 가까운 쪽 커다란 부채 귀는 머리 옆을 덮는다(mark) */
        ears: [{ x: 146, y: 76, s: 0.9, inner: c.ear }],
        mark: h.part('ear-r', h.blob('M117 76 C97 70 83 86 85 106 C87 128 101 140 117 132 C125 116 127 90 117 76Z', c.base) +
          h.blob('M113 86 C101 84 93 96 95 108 C97 122 105 128 113 124 C117 112 119 96 113 86Z', c.ear), [115, 80]),
        back: h.line('M128 72 Q130 64 126 58 M134 72 Q138 64 136 58', '#7F8EA0', 2.4),
        /* 아래로 늘어졌다 살짝 들린 코 */
        front: h.limb('M160 112 C174 122 176 140 170 152 C168 158 176 160 178 154', c.base, 13),
        mouth: 'smile', mouthY: 0.72, nose: false, puff: [186, 124]
      }
    })
  });

  D({
    id: 'lion', name: '사자', theme: 'safari',
    rarity: 'rare', size: 0.16, habitat: 'ground', move: 'walk', idle: ['tail', 'tilt', 'ear'], tall: 140,
    palette: { base: '#E5AE58', belly: '#F7DFAE', mane: '#C9732F', muzzle: '#FBEBCB', ear: '#C9732F', hoof: '#D59A45' },
    build: (h, c, kit) => kit.quad(c, {
      body: [84, 138, 46, 27], legW: 13, neck: false,
      tail: h.limb('M42 130 C24 132 16 118 22 104', c.base, 6) + h.ellipse(23, 100, 7, 9, c.mane), tailPivot: [42, 130],
      head: {
        at: [136, 104, 29, 27],
        /* 둥글게 부푼 갈기: 꽃잎처럼 여러 덩이 */
        back: [[110, 86, 17], [122, 70, 17], [140, 64, 17], [158, 72, 16], [166, 90, 15], [104, 106, 16], [112, 124, 16], [130, 132, 15], [160, 112, 14]].map((p) => h.circle(p[0], p[1], p[2], c.mane)).join(''),
        ears: [{ x: 120, y: 80, s: 0.62, fill: c.base, inner: c.mane }, { x: 150, y: 78, s: 0.62, fill: c.base, inner: c.mane }],
        snout: { rx: 13, ry: 9.5, dx: 4, dy: 1, fill: c.muzzle }, nose: { r: 3.2, dx: 5, dy: 0, fill: '#8A5A4A' }, mouthY: 0.64
      }
    })
  });
})();
