/* 테마: 우리 숲 (PRD 3-1, 5-4)
   배경: 겹겹 능선, 소나무·참나무, 바위 계곡, 아침 안개. 시끄러우면 짙은 안개가 내려온다. */
(function () {
  'use strict';

  /* ───────── 배경 (6-3: 하늘 → 먼 배경 → 가까운 배경 / 앞쪽 풀·바위) ─────────
     2026-12-08 새 그림(사용자 「B로 사파리부터」 뒤 나머지 테마도): 펜 선 없이 Shh.art.brush로 덩어리마다 세 톤,
     멀수록 푸르고 연한 겹겹 능선과 아침 안개. 해는 오른쪽 위. 자리(가지 끝·숨는 덤불과 바위·계곡)는 예전과 같다 */
  function draw() {
    const K = Shh.art.brush('fo', 1203);
    const { R, n1, pt, P, E, C, G, smooth, ridge, blobPts, tone, tone3, limb, canopyPts, leafy, tuft, flower, cloud } = K;
    const PINE = ['#78AC80', '#4E8463', '#3A684E'];        // 솔잎 방석: 햇빛 테·기본·그늘
    const PINE_M = ['#8DB894', '#6C9C7A', '#5A8869'];      // 가운데 언덕의 소나무(조금 멀어서 연하게)
    const OAK = ['#B2D48E', '#7FAE68', '#5D8A4D'];
    const OAK_M = ['#A9CD94', '#86B27A', '#6E9A68'];
    const BARK_P = ['#B8775C', '#8C5544'], BARK_O = ['#9C7C5E', '#735A44'];
    const ROCK = ['#D6D6CB', '#ABACA2', '#8B8C83'];
    const CLOUD = ['#FBFDFB', '#E1ECE8', '#FFFFFF'];

    /* ── 하늘: 위는 맑은 하늘색, 아래로 갈수록 아침 햇살의 크림색 ── */
    const sky = K.linear('sky', [[0, '#BCDCE6'], [0.36, '#D9ECEA'], [0.62, '#EEF2E4'], [1, '#F5EFDC']]);
    const glow = K.radial('glow', [[0, '#FFFBEA', 0.95], [0.28, '#FFF6DA', 0.6], [0.6, '#F2F3DF', 0.22], [1, '#F2F3DF', 0]]);
    const haze = K.linear('haze', [[0, '#EEF4EC', 0], [0.6, '#EEF4EC', 0.55], [1, '#EEF4EC', 0.2]]);
    const mist = K.radial('mist', [[0, '#FFFFFF', 0.8], [0.55, '#FFFFFF', 0.45], [1, '#FFFFFF', 0]]);
    const water = K.linear('water', [[0, '#DFF3F1'], [0.5, '#B3DCDF'], [1, '#92C7CD']]);
    const soil = K.linear('soil', [[0, '#E2D3A8'], [1, '#D5C192']]);

    let back = '<rect width="1920" height="1080" fill="' + sky + '"/>' +
      C(1300, 196, 380, glow) + C(1300, 196, 78, '#FFF6DA') + C(1306, 190, 62, '#FFFCEF') +
      cloud(240, 186, 300, 90, 110, CLOUD) + cloud(940, 126, 210, 66, 86, CLOUD) + cloud(1640, 330, 230, 70, 128, CLOUD, 0.86) +
      G([[0, 0], [34, 14], [62, -6], [92, 20], [24, 38]].map((p) => '<path d="M' + (260 + p[0] - 9) + ' ' + (330 + p[1] - 4) + ' q5 -3 9 4 q4 -7 9 -4" fill="none" stroke="#7F998C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>').join(''), 'data-flock="78"');

    /* ── 겹겹 능선: 멀수록 푸르고 밝게. 능선 위에는 작은 바늘잎나무 줄 ── */
    const along = (pts, x) => {   // 꺾은선 능선에서 x 자리의 높이
      for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
      return pts[pts.length - 1][1];
    };
    function treeline(pts, x0, x1, step, h0, h1, color) {
      let d = '';
      for (let x = x0; x < x1; x += step * R(0.7, 1.3)) {
        const y = along(pts, x) + 4, h = R(h0, h1), w = h * 0.34;
        d += 'M' + pt([x - w, y]) + 'Q' + pt([x - w * 0.5, y - h * 0.45]) + ' ' + pt([x, y - h]) + 'Q' + pt([x + w * 0.5, y - h * 0.45]) + ' ' + pt([x + w, y]) + 'Z';
      }
      return P(d, color);
    }
    const r1 = [[-20, 452], [140, 410], [300, 432], [460, 396], [640, 418], [820, 382], [1000, 414], [1180, 392], [1360, 420], [1540, 388], [1720, 410], [1940, 396]];
    back += P(ridge(r1), '#C6DBD6') + treeline(r1, 60, 760, 26, 12, 22, '#BAD1CC') + treeline(r1, 1220, 1900, 26, 12, 22, '#BAD1CC');
    const r2 = [[-20, 520], [180, 482], [360, 506], [560, 470], [780, 498], [960, 476], [1180, 470], [1400, 500], [1600, 464], [1800, 486], [1940, 470]];
    back += P(ridge(r2), '#AFCAC1') + treeline(r2, -10, 620, 30, 18, 32, '#A3C1B7') + treeline(r2, 1060, 1930, 30, 18, 32, '#A3C1B7');
    back += '<rect x="0" y="380" width="1920" height="240" fill="' + haze + '"/>';
    /* 아침 안개: 골짜기에 낮게 깔린 띠(천천히 오르내린다) */
    back += G(E(420, 566, 360, 34, mist) + E(1180, 532, 440, 40, mist) + E(1740, 590, 300, 30, mist), 'data-bob="9,7"');
    const r3 = [[-20, 600], [160, 560], [340, 584], [520, 552], [720, 572], [940, 540], [1160, 572], [1380, 546], [1600, 566], [1800, 540], [1940, 556]];
    /* 셋째 능선은 둥근 나무 꼭대기가 이어진 숲 가장자리: 같은 색 동그라미를 능선 위에 겹쳐 올리고, 해 쪽 윗가장자리만 살짝 밝게 */
    let crowns = '', lit = '';
    for (let x = -10; x < 1940; x += R(26, 40)) {
      const y = along(r3, x) + 6, r = R(14, 24);
      crowns += C(x, y - r * 0.4, r, '#97B8A9');
      lit += C(x + r * 0.18, y - r * 0.4 - r * 0.16, r * 0.9, '#A8C6B8');
    }
    back += G(lit) + G(crowns) + P(ridge(r3), '#97B8A9');
    /* 두 언덕 사이로 보이는 골짜기 풀밭(개울이 지나는 바닥) */
    back += P(ridge([[560, 700], [760, 692], [980, 686], [1200, 692], [1440, 702]]), '#A3C5A2');

    /* ── 가까운 언덕 둘(왼쪽은 해를 받아 밝고, 오른쪽은 짙다) ── */
    back += tone3([[-20, 640], [160, 602], [380, 612], [560, 664], [700, 704], [820, 742], [1000, 768], [1000, 1100], [-20, 1100]], ['#9DCB8D', '#79AE84', '#62966F'], [22, -14], [10, -8]);
    back += tone3([[1940, 628], [1760, 598], [1560, 640], [1400, 690], [1260, 734], [1120, 758], [920, 770], [920, 1100], [1940, 1100]], ['#73A981', '#518C66', '#437A57'], [22, -14], [10, -8]);
    /* 언덕 위 작은 소나무·참나무 */
    const pine = (x, y, s) => tone(limb([x, y], [x - 4 * s, y - 70 * s], [x + 2 * s, y - 150 * s], 13 * s, 6 * s), BARK_P[0], BARK_P[1], 3 * s, 0) +
      leafy(x - 34 * s, y - 104 * s, 100 * s, 30 * s, 2, PINE_M) + leafy(x + 38 * s, y - 124 * s, 96 * s, 28 * s, 2, PINE_M) + leafy(x, y - 158 * s, 132 * s, 38 * s, 3, PINE_M);
    const oak = (x, y, s) => tone(limb([x, y], [x + 2 * s, y - 40 * s], [x, y - 84 * s], 15 * s, 9 * s), BARK_O[0], BARK_O[1], 4 * s, 0) +
      [[-34, -104, 40], [36, -100, 44], [0, -134, 58], [10, -168, 36]].map((c) => tone3(blobPts(x + c[0] * s, y + c[1] * s, c[2] * s, c[2] * 0.88 * s, 10, 0.07), OAK_M, [c[2] * s * 0.16, -c[2] * s * 0.22], [c[2] * s * 0.07, -c[2] * s * 0.12])).join('');
    back += pine(110, 664, 0.62) + oak(470, 670, 0.5) + pine(660, 714, 0.46) + oak(1270, 730, 0.46) + pine(1430, 690, 0.56) + oak(1850, 642, 0.62);

    /* ── 바위 계곡: 두 언덕 사이로 내려오는 개울과 작은 웅덩이 ── */
    /* 개울: 두 언덕 사이 골짜기 풀밭을 굽이굽이 지나 앞으로 나온다. 멀수록 가늘고 굽이가 납작하다 */
    const brook = [[1084, 694, 1.2], [1012, 699, 1.8], [1064, 706, 2.6], [962, 716, 3.8], [1054, 730, 5.6], [944, 746, 8.5], [974, 760, 11], [990, 774, 15]];
    /* 가운데 줄의 수직 방향으로 폭만큼 벌리되, 땅에 누운 물길이라 세로 폭은 반으로 눌러 준다 */
    const bank = (sgn) => brook.map((c, i) => {
      const a = brook[Math.max(0, i - 1)], b = brook[Math.min(brook.length - 1, i + 1)], t = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [c[0] - sgn * (b[1] - a[1]) / t * c[2], c[1] + sgn * (b[0] - a[0]) / t * c[2] * 0.5];
    });
    back += P(smooth(bank(1).concat(bank(-1).reverse()), true), water) +
      '<path d="M1040 729 q7 -2 13 0 M950 745 q8 -2 15 0" fill="none" stroke="#EAF8F6" stroke-width="2" stroke-linecap="round" opacity=".9"/>' +
      G(E(1012, 699, 3, 1, '#FFFFFF') + E(1058, 731, 4, 1.3, '#FFFFFF') + E(980, 760, 5, 1.6, '#FFFFFF'), 'data-twinkle="2.4" data-over');
    const stone = (cx, cy, rx, ry) => tone3(blobPts(cx, cy, rx, ry, 9, 0.07, 0.5), ROCK, [rx * 0.14, -ry * 0.24], [rx * 0.07, -ry * 0.16]);
    back += stone(884, 768, 50, 30) + stone(1112, 770, 60, 34) + stone(934, 786, 24, 13) + stone(1062, 790, 20, 10);

    /* ── 풀 둔덕과 흙 바닥(친구들이 걷는 곳) ── */
    back += P(ridge([[-20, 768], [200, 758], [420, 768], [640, 760], [880, 770], [1100, 762], [1340, 770], [1580, 758], [1800, 766], [1940, 762]]), '#8DB86C');
    back += P(ridge([[-20, 786], [240, 776], [480, 786], [720, 778], [960, 788], [1200, 778], [1440, 786], [1680, 776], [1940, 784]]), soil);
    back += [[70, 782, 0.6], [110, 786, 0.42], [380, 784, 0.55], [610, 780, 0.5], [640, 784, 0.36], [920, 788, 0.6], [1130, 780, 0.45], [1300, 784, 0.58], [1330, 788, 0.4], [1620, 778, 0.5], [1850, 784, 0.6], [1880, 788, 0.4]]
      .map((t) => tuft(t[0], t[1], t[2], ['#86B567', '#6C9A52'])).join('');
    back += P(ridge([[-20, 1000], [320, 988], [720, 1000], [1120, 986], [1520, 998], [1940, 988]]), '#D0BB8C');
    /* 흙 결·작은 돌·떨어진 잎 */
    let tex = '';
    for (let i = 0; i < 70; i++) {
      const x = R(-10, 1930), y = R(806, 1070), s = 0.6 + (y - 800) / 320, l = R(12, 24) * s;
      tex += '<path d="M' + pt([x, y]) + 'q' + n1(l / 2) + ' ' + n1(-R(1.5, 3.5) * s) + ' ' + n1(l) + ' 0" fill="none" stroke="' + (i % 4 ? '#D4C092' : '#EDE2C2') + '" stroke-width="' + n1(2.2 * s) + '" stroke-linecap="round"/>';
    }
    for (let i = 0; i < 10; i++) {
      const x = R(40, 1880), y = R(820, 1060), r = R(5, 9) * (0.7 + (y - 800) / 400);
      tex += E(x, y, r * 1.5, r, '#B9A57A') + E(x + r * 0.25, y - r * 0.3, r * 1.05, r * 0.55, '#CDBB92');
    }
    const leaf = (x, y, deg, col) => '<g transform="rotate(' + deg + ' ' + x + ' ' + y + ')">' + P('M' + (x - 12) + ' ' + y + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 12) + ' ' + y + ' Q' + x + ' ' + (y + 8) + ' ' + (x - 12) + ' ' + y + 'Z', col[0]) +
      '<path d="M' + (x - 9) + ' ' + y + ' L' + (x + 9) + ' ' + y + '" stroke="' + col[1] + '" stroke-width="1.6" stroke-linecap="round"/></g>';
    tex += [[300, 862, 20, ['#E2735C', '#B9503E']], [640, 942, -30, ['#F0BE52', '#C99536']], [1180, 882, 40, ['#E2735C', '#B9503E']], [1560, 902, 10, ['#F0BE52', '#C99536']],
      [980, 1002, -15, ['#D98A4B', '#B06B33']], [1760, 962, 25, ['#E2735C', '#B9503E']], [470, 1010, 60, ['#D98A4B', '#B06B33']]].map((f) => leaf(f[0], f[1], f[2], f[3])).join('');
    back += tex;
    back += [[440, 798, 0.7], [700, 808, 0.9], [1240, 804, 0.8], [1500, 794, 0.7], [560, 902, 0.9], [1340, 938, 1], [820, 968, 0.8]].map((t) => tuft(t[0], t[1], t[2], ['#8DBB6C', '#6E9C54'])).join('');
    back += [[330, 880, '#FFFFFF', '#F2C14E'], [760, 930, '#F6C9D2', '#E98A9C'], [1210, 906, '#FFFFFF', '#F2C14E'], [1640, 930, '#F6C9D2', '#E98A9C'], [1060, 1012, '#FFFFFF', '#F2C14E']]
      .map((f) => flower(f[0], f[1], 7, f[2], f[3])).join('');
    /* 버섯 두 송이(나무 밑동 곁) */
    const shroom = (x, y, s) => E(x, y - 6 * s, 4.5 * s, 8 * s, '#F4EBDD') + P('M' + n1(x - 13 * s) + ' ' + n1(y - 9 * s) + ' Q' + n1(x - 12 * s) + ' ' + n1(y - 24 * s) + ' ' + x + ' ' + n1(y - 25 * s) + ' Q' + n1(x + 12 * s) + ' ' + n1(y - 24 * s) + ' ' + n1(x + 13 * s) + ' ' + n1(y - 9 * s) + 'Z', '#D9604C') +
      C(x - 5 * s, y - 17 * s, 2.4 * s, '#FFF4E8') + C(x + 5 * s, y - 14 * s, 1.8 * s, '#FFF4E8') + C(x + 1 * s, y - 21 * s, 1.6 * s, '#FFF4E8');
    back += shroom(318, 820, 1) + shroom(336, 826, 0.7) + shroom(1588, 822, 0.9);

    /* ── 큰 소나무(왼쪽)와 참나무(오른쪽): 가지 끝 방석은 새·하늘다람쥐가 앉는 자리(zones.tree) ── */
    let wood = '';
    [[[236, 816], [262, 540], [270, 236], 40, 18], [[258, 488], [330, 476], [404, 458], 17, 7], [[250, 648], [312, 638], [376, 624], 15, 6], [[262, 330], [214, 300], [176, 286], 11, 5], [[266, 300], [318, 276], [354, 262], 10, 4]]
      .forEach((l) => { wood += tone(limb(l[0], l[1], l[2], l[3], l[4]), BARK_P[0], BARK_P[1], l[3] * 0.36, 0); });
    /* 붉은 소나무 껍질: 거북등 무늬 몇 개 */
    wood += [[246, 760, 9], [252, 700, 8], [258, 620, 7], [262, 560, 7], [258, 420, 6], [264, 380, 5]].map((b) => P('M' + (b[0] - b[2]) + ' ' + b[1] + ' q' + b[2] + ' ' + (-b[2] * 0.5) + ' ' + (b[2] * 2) + ' 0', 'none', 'stroke="#7A4A3A" stroke-width="2.4" stroke-linecap="round"')).join('');
    back += E(222, 820, 120, 11, '#C9B98C') + wood;
    back += G(leafy(150, 330, 236, 62, 3, PINE) + leafy(380, 344, 244, 64, 3, PINE) + leafy(262, 254, 330, 84, 4, PINE) + leafy(232, 192, 214, 58, 3, PINE) + leafy(336, 286, 150, 44, 2, PINE) +
      leafy(398, 466, 122, 32, 2, PINE) + leafy(370, 632, 114, 30, 2, PINE), 'data-sway="5,1.2" data-pivot="250 400"');
    let wood2 = '';
    [[[1640, 820], [1630, 600], [1642, 428], 54, 28], [[1632, 552], [1560, 540], [1500, 520], 19, 8], [[1630, 688], [1580, 676], [1530, 658], 16, 7], [[1642, 470], [1700, 420], [1760, 392], 16, 7]]
      .forEach((l) => { wood2 += tone(limb(l[0], l[1], l[2], l[3], l[4]), BARK_O[0], BARK_O[1], l[3] * 0.36, 0); });
    wood2 += P('M1622 790 q6 -40 0 -80 M1652 760 q-4 -36 2 -70 M1628 620 q4 -30 -2 -60', 'none', 'stroke="#6A5240" stroke-width="3" stroke-linecap="round"');
    back += E(1650, 822, 128, 12, '#C9B98C') + wood2;
    const crown = (c) => tone3(blobPts(c[0], c[1], c[2], c[2] * 0.86, 11, 0.07), OAK, [c[2] * 0.16, -c[2] * 0.22], [c[2] * 0.07, -c[2] * 0.12]);
    back += G([[1540, 392, 78], [1762, 382, 86], [1600, 318, 96], [1716, 300, 104], [1650, 360, 92], [1572, 236, 74], [1728, 214, 80], [1652, 172, 64], [1800, 300, 64], [1490, 318, 56]].map(crown).join('') +
      leafy(1508, 522, 110, 30, 2, OAK) + leafy(1538, 662, 104, 28, 2, OAK), 'data-sway="4.4,1" data-pivot="1640 440"');

    /* ── 앞쪽(친구보다 앞): 왼쪽 덤불·오른쪽 이끼 바위·키 큰 풀. 친구들이 빼꼼 내다보는 자리(hides) ── */
    const BUSH_B = ['#7BB27B', '#57905D', '#40754A'], BUSH_F = ['#96C68A', '#6EA667', '#518953'], TALL_B = ['#7DB067', '#5E8F50'];
    const lump = (cx, cy, r, col, ry) => { ry = ry || r * 0.9; return tone3(blobPts(cx, cy, r, ry, 11, 0.06), col, [r * 0.16, -ry * 0.24], [r * 0.06, -ry * 0.14]); };
    let front = lump(262, 1066, 238, BUSH_B, 76) + lump(150, 992, 92, BUSH_B) + lump(392, 1002, 88, BUSH_B) + lump(270, 966, 102, BUSH_F) +
      lump(206, 934, 46, BUSH_F) + lump(330, 924, 42, BUSH_F) + lump(120, 964, 34, BUSH_F);
    front += [[176, 942], [300, 952], [372, 970], [236, 990], [136, 1008]].map((b) => C(b[0], b[1], 6.5, '#E2584A') + C(b[0] - 2, b[1] - 2, 2, '#FFB4A6')).join('');
    const rockPts = blobPts(1692, 1006, 162, 106, 11, 0.05, 0.55), rockD = smooth(rockPts, true);
    /* 바위 윗면을 덮은 이끼: 바위 모양 안쪽에만 보이게 잘라 바위 둘레를 따라간다 */
    const mossD = smooth(blobPts(1640, 918, 150, 46, 12, 0.16), true);
    front += tuft(1842, 936, 1.3, TALL_B) + E(1680, 1076, 190, 18, '#B8AA80') + tone3(rockPts, ROCK, [24, -16], [12, -12]) +
      K.clip(rockD, P(mossD, '#7FA85B') + P(mossD, '#97BF6E', 'transform="translate(10 -6)"') + P(mossD, '#AFD283', 'transform="translate(18 -12) scale(1)"', '')) +
      tone3(blobPts(1552, 1058, 60, 34, 9, 0.07, 0.5), ['#C9CAC0', '#A2A398', '#86877E'], [9, -7], [5, -6]);
    const TALL = ['#86BE6E', '#5F9653'];
    front += tuft(1500, 1076, 2.3, TALL, 'data-sway="4,3"') + tuft(1880, 1082, 2.5, TALL, 'data-sway="3.6,3"') + tuft(520, 1082, 2, TALL, 'data-sway="4.4,3"') +
      tuft(760, 1088, 1.5, TALL, 'data-sway="3.8,4"') + tuft(1180, 1090, 1.6, TALL, 'data-sway="4.6,4"') + tuft(40, 1076, 2.2, TALL, 'data-sway="4,3"');

    return { defs: K.defs.join(''), back, front };
  }

  Shh.defineTheme({
    id: 'forest', name: '우리 숲', desc: '다람쥐, 고라니와 반달가슴곰',
    zones: {
      ground: { y: [0.75, 0.9] },
      /* 새가 앉는 자리: 소나무 가지 방석 둘·잎 방석 위 셋, 참나무 가지 둘·잎 덩이 위 둘 (12-09 늘림, 앉은 새는 4마리까지) */
      tree: { points: [[396, 448], [368, 614], [1508, 508], [1538, 648], [142, 297], [455, 305], [372, 208], [1487, 279], [1795, 245]], depth: 0.82, max: 4 },
      sky: { y: [0.1, 0.36] }
    },
    hides: [{ x: 266, top: 912, w: 320 }, { x: 1690, top: 906, w: 300 }],
    draw,
    weather: 'fog', sign: 'log', confetti: 'leaves',
    ambient: [{ id: 'wind', vol: 60 }, { id: 'birds', vol: 25 }],
    /* 테마 고르기 작은 그림(stage.js swatch): 12-08 새 배경 색에 맞춤 */
    palette: {
      sky: ['#C6E1E8', '#EEF2E4'],
      far: ['#AFCAC1', '#97B8A9'],
      near: ['#79AE84', '#518C66'],
      floor: '#DCCA9D',
      accent: '#E26D5A'
    }
  });

  /* ───────── 우리 숲 12종 (3-2). 한 종 = 실루엣 1 + 무늬 1 + 색 1만 과장 (5-2) ───────── */
  const D = Shh.defineSpecies;

  D({
    id: 'squirrel', name: '다람쥐', theme: 'forest',
    rarity: 'common', size: 0.055, habitat: 'ground', move: 'hop', idle: ['tail', 'ear', 'tilt'],
    palette: { base: '#C98A4B', shade: '#A86E37', belly: '#F7E7C6', stripe: '#6E4A2C', nut: '#8A5A33' },
    build: (h, c, kit) => kit.critter(c, {
      tail: h.tail('bushy', 76, 172, c.base, 1.02) + h.line('M66 160 C44 142 46 112 62 100', c.stripe, 6),
      tailPivot: [74, 168],
      hold: h.ellipse(124, 150, 7.5, 9, c.nut) + h.blob('M116 146 Q124 136 132 146 Q124 150 116 146Z', c.stripe),
      head: {
        at: [112, 102, 35, 33],
        ears: [{ x: 91, y: 75, s: 0.88, inner: '#E9B98A' }, { x: 127, y: 71, s: 0.88, inner: '#E9B98A' }],
        mark: h.stripes(['M103 70 Q106 79 105 88', 'M118 69 Q120 78 119 87'], c.stripe, 4.6) +
          h.ellipse(117, 119, 23, 14.5, c.belly),
        nose: { r: 2.6, dy: 1 }, mouthY: 0.56
      }
    })
  });

  D({
    id: 'hare', name: '산토끼', theme: 'forest',
    rarity: 'common', size: 0.075, habitat: 'ground', move: 'hop', idle: ['ear', 'tilt', 'tail'], tall: 152,
    palette: { base: '#B7A38B', belly: '#F6EDE0', ear: '#F2B8B0' },
    build: (h, c, kit) => kit.critter(c, {
      tail: h.tail('short', 62, 166, c.belly, 1.15), tailPivot: [68, 166],
      head: {
        at: [112, 108, 33, 30], bubbleUp: 46,
        ears: [{ x: 99, y: 84, type: 'long', inner: c.ear, deg: -9, s: 1.02 }, { x: 123, y: 82, type: 'long', inner: c.ear, deg: 9, s: 1.02 }],
        mark: h.ellipse(117, 123, 20, 12, c.belly),
        nose: { r: 2.4, dy: 1.5, fill: '#E58E8E' }, mouthY: 0.58
      }
    })
  });

  D({
    id: 'raccoondog', name: '너구리', theme: 'forest',
    rarity: 'common', size: 0.08, habitat: 'ground', move: 'walk', idle: ['tail', 'tilt', 'ear'],
    palette: { base: '#A58C74', belly: '#EBDFCB', mask: '#7B6252' },
    build: (h, c, kit) => kit.critter(c, {
      tail: h.tail('bushy', 76, 176, c.base, 0.8) + h.ellipse(66, 121, 13, 10, c.mask, -24), tailPivot: [74, 170],
      feet: c.mask, armFill: c.mask,
      head: {
        at: [112, 103, 37, 32],
        ears: [{ x: 87, y: 78, s: 0.8, inner: c.mask }, { x: 134, y: 74, s: 0.8, inner: c.mask }],
        mark: h.ellipse(100, 108, 13, 10.5, c.mask, -18) + h.ellipse(131, 108, 12, 10.5, c.mask, 18) + h.ellipse(117, 121, 16, 11, c.belly),
        nose: { r: 3, dy: 1 }, mouthY: 0.6
      }
    })
  });

  D({
    id: 'waterdeer', name: '고라니', theme: 'forest',
    rarity: 'common', size: 0.13, habitat: 'ground', move: 'walk', idle: ['ear', 'graze', 'tail'], tall: 142,
    palette: { base: '#C9A06A', belly: '#F4E6CC', ear: '#EBCBA4', hoof: '#6E5A48' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 136, 43, 26], legW: 11, hoof: c.hoof,
      tail: h.tail('short', 45, 128, c.belly, 0.8),
      head: {
        at: [140, 86, 29, 27],
        ears: [{ x: 121, y: 68, type: 'leaf', s: 1.05, inner: c.ear, deg: -34 }, { x: 155, y: 64, type: 'leaf', s: 1.05, inner: c.ear, deg: 30 }],
        snout: { rx: 13, ry: 9, dx: 4, dy: 2, fill: c.belly }, nose: { r: 3.2, dx: 6, dy: 1.5 }, mouthY: 0.64,
        /* 고라니의 표시인 작은 송곳니: 가는 선을 두른 작은 세모(굵은 펜 선을 두르면 이가 너무 커 보여 무늬로 뺀다) */
        front: [139.8, 147.8].map((x) => '<path class="m" d="M' + (x - 1.5) + ' 105.8 L' + (x + 1.5) + ' 105.8 L' + x + ' 109.6Z" fill="' + h.LIGHT + '" stroke="#8A6F5C" stroke-width=".8" stroke-linejoin="round"/>').join('')
      }
    })
  });

  D({
    id: 'pheasant', name: '꿩', theme: 'forest',
    rarity: 'common', size: 0.085, habitat: 'ground', move: 'walk', idle: ['peck', 'tail', 'tilt'], tall: 128,
    palette: { base: '#C8783F', belly: '#E3A860', head: '#3E8E76', face: '#E5604F', tail: '#B98A50', dark: '#7A4A28' },
    build: (h, c, kit) => kit.bird(c, {
      body: [92, 148, 35, 28], bodyDeg: -8, legFill: '#9A8F86',
      tail: h.blob('M66 142 Q22 122 4 82 Q9 78 16 84 Q38 112 76 130Z', c.tail) + h.stripes(['M22 94 L28 89', 'M34 108 L41 102', 'M48 121 L55 114'], c.dark, 3.4),
      tailPivot: [68, 138],
      wing: h.blob('M68 148 Q72 128 96 132 Q106 150 88 162 Q72 162 68 148Z', c.shade),
      bodyMark: h.spots([[104, 152, 2.4], [112, 144, 2.4], [110, 160, 2.2]], c.dark, 0.55),
      head: {
        at: [120, 102, 27, 25], fill: c.head,
        back: h.ellipse(112, 124, 17, 6.5, h.LIGHT, -14),
        mark: h.ellipse(123, 106, 18, 10.5, c.face),
        beak: { s: 0.8, fill: '#F2DCA6' }, blush: false
      }
    })
  });

  D({
    id: 'woodpecker', name: '딱따구리', theme: 'forest',
    rarity: 'common', size: 0.055, habitat: 'tree', move: 'fly', forage: 'hop', idle: ['peck', 'tilt', 'wing'], tall: 122,
    palette: { base: '#4F4747', belly: '#F6EFE2', cap: '#E5533D', bill: '#8A8F99' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 150, 30, 31], shadow: 30, legFill: '#8A8F99',
      tail: h.blob('M72 166 Q58 178 60 190 Q74 186 82 172Z', c.base),
      wing: h.blob('M70 148 Q74 126 94 132 Q102 152 86 166 Q72 164 70 148Z', c.shade) + h.spots([[80, 144, 2.6], [88, 152, 2.6], [80, 156, 2.4]], h.LIGHT),
      wingPivot: [90, 136],
      bodyMark: h.ellipse(104, 174, 10, 6, c.cap),
      head: {
        at: [110, 108, 28, 27],
        mark: h.ellipse(118, 114, 20, 17, c.belly) + h.blob('M86 98 Q90 78 111 79 Q130 80 135 97 Q111 88 86 98Z', c.cap),
        beak: { s: 1.2, fill: c.bill }
      }
    })
  });

  D({
    id: 'boarlet', name: '아기 멧돼지', theme: 'forest',
    rarity: 'uncommon', size: 0.08, habitat: 'ground', move: 'walk', idle: ['tail', 'ear', 'graze'], tall: 118,
    palette: { base: '#B5814F', stripe: '#F2E0B8', snout: '#E9A99B', hoof: '#6E4F3A', ear: '#E8B79A' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 140, 44, 30], legW: 11, hoof: c.hoof, neck: false, belly: false,
      tail: h.tail('curl', 46, 134, c.shade, 0.7), tailPivot: [46, 134],
      bodyMark: h.stripes(['M52 126 Q84 114 118 124', 'M48 140 Q84 130 120 139', 'M54 154 Q86 146 116 153'], c.stripe, 5.2),
      head: {
        at: [136, 114, 31, 29],
        ears: [{ x: 118, y: 89, type: 'pointy-soft', s: 0.85, inner: c.ear, deg: -20 }, { x: 148, y: 86, type: 'pointy-soft', s: 0.85, inner: c.ear, deg: 14 }],
        mark: h.stripes(['M128 88 Q132 98 131 108'], c.stripe, 4.6),
        front: h.ellipse(152, 126, 11.5, 9, c.snout) + h.spots([[148.5, 126, 1.7], [155.5, 126, 1.7]], '#B8756A'),
        mouth: 'smile', mouthY: 0.8, puff: [170, 132]
      }
    })
  });

  D({
    id: 'badger', name: '오소리', theme: 'forest',
    rarity: 'uncommon', size: 0.07, habitat: 'ground', move: 'walk', idle: ['tilt', 'tail', 'graze'], tall: 116,
    palette: { base: '#9A9590', belly: '#766D66', dark: '#6F665F', face: '#F6F1E8' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 144, 46, 26], legW: 12, legFill: c.dark, neck: false,
      tail: h.tail('short', 42, 142, c.base, 1.1),
      head: {
        at: [138, 118, 31, 27], fill: c.face,
        ears: [{ x: 119, y: 97, s: 0.68, fill: c.dark, inner: c.face }, { x: 150, y: 93, s: 0.68, fill: c.dark, inner: c.face }],
        mark: h.stripes(['M128 136 Q126 114 121 99', 'M151 136 Q154 114 151 96'], '#857B73', 12),
        nose: { r: 3.2, dx: 6, dy: 2 }, mouthY: 0.68
      }
    })
  });

  D({
    id: 'marten', name: '담비', theme: 'forest',
    rarity: 'uncommon', size: 0.07, habitat: 'ground', move: 'hop', idle: ['tail', 'tilt', 'ear'], tall: 124,
    badges: ['멸종위기 Ⅱ급'],
    palette: { base: '#EDBB4C', belly: '#FFF1C9', dark: '#5E493A', ear: '#E9C7A0' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 142, 45, 22], legW: 10, legFill: c.dark,
      tail: h.blob('M50 138 Q14 134 6 102 Q4 90 16 92 Q28 114 58 126Z', c.dark), tailPivot: [50, 134],
      head: {
        at: [138, 102, 28, 26],
        ears: [{ x: 121, y: 81, s: 0.74, fill: c.dark, inner: c.ear }, { x: 149, y: 77, s: 0.74, fill: c.dark, inner: c.ear }],
        mark: h.blob('M110 102 Q111 75 138 76 Q165 77 166 100 Q150 89 136 91 Q121 93 110 102Z', c.dark),
        snout: { rx: 12, ry: 8, dx: 3, dy: 1, fill: c.belly }, nose: { r: 2.8, dx: 5, dy: 1 }, mouthY: 0.62
      }
    })
  });

  D({
    id: 'owl', name: '부엉이', theme: 'forest',
    rarity: 'uncommon', size: 0.09, habitat: 'tree', move: 'fly', idle: ['tilt', 'wing', 'ear'], tall: 138,
    palette: { base: '#A9794A', belly: '#EBD3A6', disc: '#F3E2BE', bill: '#D9A441' },
    build: (h, c, kit) => kit.bird(c, {
      body: [100, 150, 33, 34], legs: [91, 109], legFill: c.bill,
      wing: h.blob('M70 150 Q70 124 92 128 Q102 150 86 170 Q72 166 70 150Z', c.shade), wingPivot: [88, 132],
      bodyMark: h.stripes(['M102 150 l0 7', 'M112 146 l0 7', 'M108 162 l0 7', 'M119 158 l0 7'], c.shade, 3.2),
      head: {
        at: [106, 102, 35, 31], eyeR: 6.2, blush: 'both',
        ears: [{ x: 83, y: 78, type: 'pointy-soft', s: 0.8, deg: -26 }, { x: 129, y: 76, type: 'pointy-soft', s: 0.8, deg: 26 }],
        mark: h.circle(97.6, 106.3, 14, c.disc) + h.circle(122.1, 106.3, 14, c.disc),
        beak: { s: 0.62, fill: c.bill, dx: 0.11, dy: 0.44, deg: 90 }
      }
    })
  });

  D({
    id: 'bear', name: '반달가슴곰', theme: 'forest',
    rarity: 'rare', size: 0.22, habitat: 'ground', move: 'walk', idle: ['tilt', 'ear', 'tail'], tall: 148,
    badges: ['천연기념물', '멸종위기 Ⅰ급'],
    palette: { base: '#66554E', muzzle: '#CDAE90', moon: '#FFF3D6', ear: '#8F786B' },
    build: (h, c, kit) => kit.critter(c, {
      body: [94, 150, 37, 32], belly: false, shadow: 52, arms: false,
      tail: h.tail('short', 58, 168, c.base, 0.8),
      /* 가슴의 반달 무늬 */
      bodyMark: h.blob('M76 136 Q100 160 126 134 Q122 152 100 158 Q80 154 76 136Z', c.moon),
      head: {
        at: [110, 96, 38, 34], ring: '#8F786B',
        ears: [{ x: 83, y: 69, s: 1.05, inner: c.ear }, { x: 137, y: 65, s: 1.05, inner: c.ear }],
        snout: { rx: 15.5, ry: 11.5, dx: 2, dy: 1, fill: c.muzzle }, nose: { r: 3.8, dx: 3, dy: 0 }, mouthY: 0.6
      }
    })
  });

  D({
    id: 'flyingsquirrel', name: '하늘다람쥐', theme: 'forest',
    rarity: 'rare', size: 0.05, habitat: 'tree', move: 'fly', glide: true, idle: ['tail', 'tilt', 'ear'], tall: 132,
    badges: ['천연기념물', '멸종위기 Ⅱ급'],
    palette: { base: '#A99B8C', belly: '#FBF4E6', ear: '#F2C4B8' },
    build: (h, c, kit) => kit.critter(c, {
      body: [94, 152, 29, 27],
      /* 날개막: 몸 양옆으로 펼쳐지는 망토 */
      /* 펜 선을 두르면 밑변이 곧은 판처럼 보여서, 아래 가장자리를 천처럼 물결지게 했다 */
      tail: h.blob('M72 168 Q34 172 24 142 Q22 130 34 132 Q50 152 80 156Z', c.shade) +
        h.blob('M58 132 Q26 156 40 182 Q56 175 70 183 Q100 191 130 183 Q144 175 154 181 Q160 154 132 132Z', c.shade) +
        h.blob('M64 141 Q40 160 50 176 Q62 171 74 178 Q100 184 126 178 Q138 171 146 175 Q148 156 126 141Z', h.tint(c.base, 0.12)),
      tailPivot: [72, 166],
      head: {
        at: [110, 106, 36, 33], eyeR: 6.6,
        ears: [{ x: 89, y: 79, s: 0.78, inner: c.ear }, { x: 132, y: 75, s: 0.78, inner: c.ear }],
        mark: h.ellipse(116, 122, 22, 13, c.belly),
        nose: { r: 2.4, dy: 1.5, fill: '#E58E8E' }, mouthY: 0.58
      }
    })
  });
})();
