/* 테마: 크리스마스 (2026-12-03 사용자 요청으로 추가 — PRD 3-1 「계절·명절」의 성탄 눈마을을 따로 한 테마로 만듦)
   배경: 저녁 눈마을. 장식 트리, 불 켜진 오두막, 눈 덮인 나무와 울타리, 가로등. 시끄러우면 눈보라가 친다.
   루돌프(빨간 코)는 쓰지 않고 보통 순록으로 그렸다. 원본 영상은 분위기만 참고했다. */
(function () {
  'use strict';

  const r1 = (v) => Math.round(v * 10) / 10;
  const starD = (cx, cy, R, r, n, rot) => Shh.char.h.starD(cx, cy, R, r, n, rot);   // characters.js

  /* ───────── 배경 (6-3: 하늘 → 눈 덮인 산·숲 → 마을 / 앞쪽 눈더미) ─────────
     2026-12-08 새 그림(사용자 「B로 사파리부터」 뒤 나머지 테마도): 펜 선 없이 Shh.art.brush로 덩어리마다 세 톤.
     저녁 눈마을: 보랏빛 하늘과 달, 빛 받은 면·그늘 면으로 나뉜 눈산, 눈 쓴 전나무 숲, 통나무 오두막(처마 꼬마전구·창 불빛),
     장식 트리, 눈 덮인 울타리, 가로등, 겨울나무. 빛은 오른쪽 위 달에서 온다.
     자리(가로등 위·울타리 기둥·겨울나무 가지, 앞 눈더미 두 곳)는 예전과 같다 */
  function draw() {
    const K = Shh.art.brush('xm', 1224);
    const { R, P, E, C, G, smooth, ridge, blobPts, tone3, limb, cloud } = K;
    const RT = (x, y, w, h, fill, rx, a) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (a ? ' ' + a : '') + '/>';
    const LN = (d, col, w, a) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (a ? ' ' + a : '') + '/>';
    const SNOW = '#F4F8FC', SNOW_L = '#FFFFFF', SNOW_S = '#D3DEEE';
    const PINE = ['#5FA07A', '#3E7D5A', '#2C6044'];      // 빛·기본·그늘
    const BARK = ['#86695A', '#6E5444', '#54402F'];
    const LOG = ['#C98B60', '#B06D47', '#8E5537'];
    const IRON = ['#56627A', '#3F4A5E'];

    /* 눈 뭉치: 오른쪽 위가 빛 테, 왼쪽 아래가 푸른 그늘 */
    const lump = (x, y, rx, ry) => E(x, y, rx, ry, SNOW_S) + E(x + rx * 0.1, y - ry * 0.14, rx * 0.83, ry * 0.83, SNOW_L) + E(x + rx * 0.03, y - ry * 0.05, rx * 0.86, ry * 0.86, SNOW);
    /* 4각 반짝 별 묶음 */
    const twinkles = (list, sec) => G(list.map((s) => P(starD(s[0], s[1], s[2], s[2] * 0.3, 4), '#FFF6D8')).join(''), 'data-twinkle="' + sec + '" data-over');

    /* ── 하늘: 위는 짙은 남보라, 지평선 쪽은 연보라·분홍. 오른쪽 위 달 ── */
    const sky = K.linear('sky', [[0, '#34407F'], [0.4, '#5E6BB0'], [0.66, '#9EA6D6'], [0.86, '#D6C9E4'], [1, '#EDDCE6']]);
    const moonGlow = K.radial('moon', [[0, '#FFF6DA', 0.7], [0.35, '#F3EBD8', 0.3], [1, '#E9E4F0', 0]]);
    const warm = K.radial('warm', [[0, '#FFE9A8', 0.8], [0.45, '#FFE2A0', 0.32], [1, '#FFE2A0', 0]]);
    const haze = K.linear('haze', [[0, '#E4E2F2', 0], [0.7, '#E4E2F2', 0.55], [1, '#E4E2F2', 0.2]]);
    const field = K.linear('field', [[0, '#F7FAFD'], [1, '#E9EFF8']]);
    let back = RT(0, 0, 1920, 1080, sky) +
      C(1600, 190, 230, moonGlow) + C(1600, 190, 64, '#EFE1BC') + C(1606, 184, 60, '#FFF4D6') + C(1580, 176, 12, '#F1E5C3') + C(1618, 208, 8, '#F1E5C3') + C(1632, 166, 6, '#F1E5C3');
    back += G(Array.from({ length: 40 }, () => C(R(20, 1900), R(20, 380), R(1, 2.2), '#FFFFFF')).join(''), 'opacity=".6"');
    back += twinkles([[120, 90, 14], [430, 220, 10], [760, 70, 12], [1060, 200, 9], [1820, 110, 13]], 2.6) +
      twinkles([[280, 300, 9], [640, 160, 13], [940, 110, 10], [1310, 70, 12], [1420, 260, 9], [1760, 330, 10]], 3.4);
    back += cloud(440, 176, 270, 72, 130, ['#C6CAEA', '#A9AFD9', '#DDE0F4'], 0.72) + cloud(1180, 128, 200, 56, 110, ['#C6CAEA', '#A9AFD9', '#DDE0F4'], 0.62);

    /* ── 눈 덮인 산: 봉우리마다 달 쪽(오른쪽) 면은 밝고, 왼쪽 면은 푸른 그늘 ── */
    const peak = (px, py, w, base, lit, dark) => {
      const h = base - py, m = px + w * 0.12;
      return P('M' + (px - w) + ' ' + base + ' Q' + (px - w * 0.45) + ' ' + (py + h * 0.32) + ' ' + px + ' ' + py + ' Q' + (px + w * 0.04) + ' ' + (py + h * 0.5) + ' ' + m + ' ' + base + 'Z', dark) +
        P('M' + px + ' ' + py + ' Q' + (px + w * 0.5) + ' ' + (py + h * 0.3) + ' ' + (px + w) + ' ' + base + ' L' + m + ' ' + base + ' Q' + (px + w * 0.04) + ' ' + (py + h * 0.5) + ' ' + px + ' ' + py + 'Z', lit);
    };
    back += [[120, 452, 190], [470, 424, 220], [820, 392, 230], [1160, 446, 200], [1480, 408, 230], [1830, 440, 210]].map((p) => peak(p[0], p[1], p[2], 620, '#DCE2F3', '#AEB7DC')).join('');
    back += [[300, 492, 170], [660, 470, 180], [1000, 500, 170], [1320, 478, 190], [1660, 496, 170]].map((p) => peak(p[0], p[1], p[2], 620, '#E6EAF6', '#BCC4E3')).join('');
    back += RT(0, 520, 1920, 100, haze);

    /* ── 먼 전나무 숲: 작은 세모 나무, 달 쪽 반은 밝고 꼭대기에 눈 ── */
    const fir = (x, y, s, col) => P('M' + (x - 16 * s) + ' ' + y + ' L' + x + ' ' + (y - 48 * s) + ' L' + x + ' ' + y + 'Z', col[1]) + P('M' + x + ' ' + (y - 48 * s) + ' L' + (x + 16 * s) + ' ' + y + ' L' + x + ' ' + y + 'Z', col[0]) +
      P('M' + (x - 7 * s) + ' ' + (y - 27 * s) + ' L' + x + ' ' + (y - 48 * s) + ' L' + (x + 7 * s) + ' ' + (y - 27 * s) + ' Q' + x + ' ' + (y - 23 * s) + ' ' + (x - 7 * s) + ' ' + (y - 27 * s) + 'Z', SNOW);
    let firs = '';
    for (let x = 10; x < 1920; x += R(30, 64)) firs += fir(x, 596 + R(-6, 6), R(0.75, 1.15), ['#9AAFD3', '#7F95C0']);
    back += firs + P(ridge([[-20, 600], [240, 584], [480, 598], [720, 590], [960, 582], [1200, 598], [1440, 590], [1660, 582], [1940, 588]]), '#D5DEF0');
    back += P(ridge([[-20, 664], [200, 628], [420, 640], [640, 656], [860, 672], [1040, 640], [1260, 646], [1480, 652], [1700, 628], [1940, 640]]), '#F7FAFE') +
      P(ridge([[-20, 670], [200, 634], [420, 646], [640, 662], [860, 678], [1040, 646], [1260, 652], [1480, 658], [1700, 634], [1940, 646]]), '#E5ECF7');

    /* ── 통나무 오두막: 처마 꼬마전구, 노란 창 불빛, 문에 화환, 굴뚝 연기 ── */
    back += RT(1440, 500, 30, 84, '#9C5B3C', 3) + RT(1456, 500, 14, 84, '#B36C48', 3) + LN('M1440 520 L1470 520 M1440 540 L1470 540 M1440 560 L1470 560', '#7E4830', 2) + lump(1455, 500, 21, 8);
    back += G(C(1458, 470, 14, '#F4F8FC') + C(1470, 446, 11, '#F4F8FC') + C(1462, 420, 9, '#F4F8FC'), 'data-rise="7" data-over');
    back += RT(1276, 600, 232, 132, LOG[1]);
    for (let y = 604, i = 0; y < 730; y += 18, i++) back += RT(1276, y, 232, 15, i % 2 ? '#B8774F' : LOG[1], 7) + RT(1280, y + 1, 224, 4, LOG[0], 2) + C(1278, y + 7.5, 7.5, '#D9A47A') + C(1278, y + 7.5, 3.5, '#A86A45');
    back += C(1336, 662, 96, warm) + RT(1306, 634, 60, 54, '#8E5537', 7) + RT(1310, 638, 52, 46, '#FFD97A', 5) + RT(1310, 638, 52, 14, '#FFE9A8', 5) + LN('M1336 640 L1336 682 M1312 661 L1360 661', '#8A5A3C', 4);
    back += RT(1408, 638, 54, 94, '#6A3F28', 24) + RT(1412, 642, 46, 90, '#7E4C31', 22) + RT(1438, 646, 18, 84, '#8E5A3B', 16) +
      [[-14, 0], [-10, -10], [0, -14], [10, -10], [14, 0], [10, 10], [0, 14], [-10, 10]].map((q) => C(1435 + q[0], 670 + q[1], 6.5, q[1] < 0 && q[0] > -4 ? PINE[0] : PINE[1])).join('') +
      P('M1428 684 L1435 678 L1442 684 L1438 694 L1435 686 L1432 694Z', '#D2453A') + C(1449, 692, 3, '#E9C46A');
    back += P('M1238 616 L1392 492 L1392 606 Q1312 606 1238 616Z', '#E3EAF6') + P('M1392 492 L1546 616 Q1470 606 1392 606Z', SNOW_L) +
      P('M1238 616 Q1392 600 1546 616 L1546 630 Q1392 616 1238 630Z', '#C4D2E8') +
      Array.from({ length: 12 }, (v, i) => { const x = 1250 + i * 24, y = 628 - Math.sin(i / 11 * Math.PI) * 9; return P('M' + (x - 4) + ' ' + y + ' L' + x + ' ' + (y + 10 + (i % 3) * 5) + ' L' + (x + 4) + ' ' + y + 'Z', '#E9F2FB'); }).join('');
    back += G(Array.from({ length: 14 }, (v, i) => { const x = 1248 + i * 22, y = 632 - Math.sin(i / 13 * Math.PI) * 10; return C(x, y, 4.6, ['#FF8A8A', '#FFE27A', '#8FE3A8', '#9FD4F5'][i % 4]); }).join(''), 'data-twinkle="1.8" data-over');

    /* ── 눈 덮인 나무 울타리: 기둥 꼭대기는 새가 앉는 자리(980,698) ── */
    back += [800, 860, 920, 980, 1040, 1100, 1160].map((x) => RT(x - 9, 702, 18, 66, '#A97C50', 4) + RT(x + 1, 702, 8, 66, '#BD9064', 3)).join('') +
      RT(786, 722, 390, 12, '#9C7148', 4) + RT(786, 748, 390, 12, '#9C7148', 4) + RT(786, 722, 390, 4, '#B78A5C', 2) + RT(786, 748, 390, 4, '#B78A5C', 2) +
      [800, 860, 920, 980, 1040, 1100, 1160].map((x) => lump(x, 702, 12, 6)).join('') + P('M784 722 Q980 712 1178 722 L1178 727 Q980 718 784 727Z', SNOW);

    /* ── 눈 바닥: 친구들이 걷는 곳. 푸른 그늘 띠·발자국·작은 둔덕 ── */
    back += P(ridge([[-20, 776], [320, 758], [640, 780], [960, 782], [1280, 784], [1600, 760], [1940, 774]]), field) +
      P('M0 860 C400 840 800 866 1200 852 C1500 842 1760 858 1920 850 L1920 900 C1600 908 1200 892 800 904 C400 914 160 900 0 906Z', '#DCE5F2', 'opacity=".75"') +
      P(ridge([[-20, 990], [500, 966], [1300, 1000], [1940, 972]]), '#EAF0F8') +
      [[620, 900], [700, 930], [1180, 960], [1260, 990], [360, 1000]].map((p) => E(p[0], p[1], 9, 5, '#D2DCEB') + E(p[0] + 22, p[1] - 8, 9, 5, '#D2DCEB')).join('') +
      [[900, 880, 26], [1500, 930, 30], [420, 920, 24]].map((m) => lump(m[0], m[1], m[2] * 1.8, m[2] * 0.7)).join('') +
      G(Array.from({ length: 24 }, () => { const x = R(40, 1880), y = R(800, 1040), r = R(3, 6); return P(starD(x, y, r, r * 0.28, 4), '#FFFFFF'); }).join(''), 'opacity=".8"');

    back += C(1340, 790, 120, warm) + E(1340, 790, 110, 16, '#FFE9B0', 'opacity=".35"');   // 오두막 창 불빛이 눈 위에

    /* ── 가로등: 등불 지붕 위 눈은 새가 앉는 자리(170,494) ── */
    back += E(170, 804, 130, 22, warm) + RT(165, 540, 10, 262, IRON[1]) + RT(171, 540, 4, 262, IRON[0]) + RT(150, 794, 40, 12, IRON[1], 3) +
      C(170, 528, 80, warm) + P('M150 548 L190 548 L184 512 L156 512Z', '#FFE39C') + P('M158 544 L182 544 L178 516 L162 516Z', '#FFF3C9') +
      RT(146, 546, 48, 8, IRON[1], 3) + P('M148 514 L170 496 L192 514Z', IRON[1]) + P('M170 496 L192 514 L170 514Z', IRON[0]) + lump(170, 497, 18, 6);

    /* ── 장식 트리: 층마다 세 톤 + 눈 가장자리, 방울·금빛 줄, 깜빡이는 꼬마전구와 별 ── */
    const tierD = (cx, top, bottom, half) => 'M' + (cx - half) + ' ' + bottom + ' Q' + cx + ' ' + (bottom + 18) + ' ' + (cx + half) + ' ' + bottom + ' L' + cx + ' ' + top + 'Z';
    const tier = (cx, top, bottom, half) => {
      const d = tierD(cx, top, bottom, half);
      return K.clip(d, P(d, PINE[2]) + P(d, PINE[1], 'transform="translate(12 -4)"') + P(d + tierD(cx - 7, top + 5, bottom + 5, half), PINE[0], 'fill-rule="evenodd"'));
    };
    const tierSnow = (cx, bottom, half) => {
      let d = 'M' + (cx - half) + ' ' + bottom;
      for (let i = 1; i <= 6; i++) {
        const x = cx - half + (2 * half) * i / 6, y = bottom + 18 * (1 - Math.pow((x - cx) / half, 2)) * 0.9;
        d += ' Q' + (x - half / 6).toFixed(1) + ' ' + (y + 12).toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      d += ' Q' + cx + ' ' + (bottom + 4) + ' ' + (cx - half) + ' ' + bottom + 'Z';
      return P(d, SNOW_S, 'transform="translate(-2 3)"') + P(d, SNOW);
    };
    const ball = (x, y, r, col) => C(x, y, r, col[1]) + C(x + r * 0.12, y - r * 0.12, r * 0.8, col[0]) + C(x + r * 0.35, y - r * 0.38, r * 0.26, '#FFFFFF', 'opacity=".85"');
    const BALL = { r: ['#E65A4E', '#B83A30'], b: ['#5C8FD6', '#3A64A8'], g: ['#F6CF62', '#D9A73A'] };
    back += C(560, 760, 150, warm, 'opacity=".5"') + RT(546, 744, 30, 40, '#7A5A42', 4) + RT(561, 744, 15, 40, '#8E6B50', 4) +
      tier(560, 560, 750, 136) + tierSnow(560, 750, 136) + tier(560, 470, 650, 112) + tierSnow(560, 650, 112) + tier(560, 392, 556, 86) + tierSnow(560, 556, 86) +
      LN('M466 704 Q560 680 650 712 M490 610 Q560 594 630 616 M512 520 Q560 508 604 522', '#D9A73A', 5) + LN('M466 702 Q560 678 650 710 M490 608 Q560 592 630 614 M512 518 Q560 506 604 520', '#F6D77A', 2) +
      [[500, 728, 10, 'r'], [600, 736, 10, 'b'], [652, 722, 9, 'g'], [540, 690, 9, 'g'], [520, 632, 9, 'b'], [598, 628, 10, 'r'], [560, 590, 8, 'g'], [536, 534, 8, 'r'], [584, 540, 8, 'b']].map((b) => ball(b[0], b[1], b[2], BALL[b[3]])).join('');
    back += G([[470, 716, '#FFE27A'], [560, 708, '#FF9AA2'], [626, 700, '#9FE0F0'], [500, 664, '#9FE0F0'], [616, 658, '#FFE27A'], [544, 618, '#FF9AA2'], [526, 576, '#FFE27A'], [596, 584, '#9FE0F0'], [560, 498, '#FF9AA2'], [548, 456, '#FFE27A']]
      .map((b) => C(b[0], b[1], 5, b[2])).join(''), 'data-twinkle="1.6" data-over');
    back += C(560, 384, 70, warm) + P(starD(560, 384, 30, 13, 5), '#E3AE2E') + P(starD(561, 382, 26, 11, 5), '#F8D35A');

    /* ── 겨울나무(오른쪽): 가지 위에 눈. 가지 두 곳(1614,566)(1820,490)은 새가 앉는 자리 ── */
    const branch = (p0, c, p1, w0, w1) => P(limb(p0, c, p1, w0, w1), BARK[1]) + LN('M' + p0[0] + ' ' + (p0[1] - w0 * 0.3) + ' Q' + c[0] + ' ' + (c[1] - w0 * 0.45) + ' ' + p1[0] + ' ' + (p1[1] - w1 * 0.6), SNOW, Math.max(3, w1 * 0.9));
    back += E(1716, 818, 90, 10, '#D5DEEC') + K.clip(limb([1716, 816], [1708, 600], [1722, 372], 34, 12), P(limb([1716, 816], [1708, 600], [1722, 372], 34, 12), BARK[2]) + P(limb([1716, 816], [1708, 600], [1722, 372], 34, 12), BARK[1], 'transform="translate(6 0)"')) +
      branch([1712, 602], [1660, 586], [1598, 572], 15, 5) + branch([1716, 522], [1780, 502], [1842, 494], 14, 5) + branch([1718, 432], [1680, 406], [1650, 380], 10, 4) + branch([1722, 402], [1760, 374], [1790, 352], 9, 3) +
      LN('M1728 790 Q1734 700 1724 600 Q1722 520 1728 440', SNOW, 3, 'opacity=".55"');
    back += G(LN('M1724 370 Q1730 340 1720 316 M1724 352 Q1700 330 1690 318 M1726 356 Q1748 336 1756 320', BARK[1], 6) + LN('M1722 362 Q1728 338 1720 318', SNOW, 3), 'data-sway="4.6,1.6" data-pivot="1724 372"');

    /* ── 앞쪽 눈더미·호랑가시 덤불·지팡이 사탕: 친구들이 빼꼼 내다보는 자리(hides) ── */
    const holly = (cx, cy, s) => [[-22, -6, -30], [8, -14, 20], [26, 4, 50], [-4, 10, -60]].map((l) => {
      const x = cx + l[0] * s, y = cy + l[1] * s, w = 20 * s, h = 8 * s;
      const d = 'M' + (x - w) + ' ' + y + ' Q' + (x - w * 0.6) + ' ' + (y - h * 1.4) + ' ' + (x - w * 0.3) + ' ' + (y - h * 0.7) + ' Q' + x + ' ' + (y - h * 1.6) + ' ' + (x + w * 0.3) + ' ' + (y - h * 0.7) + ' Q' + (x + w * 0.6) + ' ' + (y - h * 1.4) + ' ' + (x + w) + ' ' + y +
        ' Q' + (x + w * 0.6) + ' ' + (y + h * 1.4) + ' ' + (x + w * 0.3) + ' ' + (y + h * 0.7) + ' Q' + x + ' ' + (y + h * 1.6) + ' ' + (x - w * 0.3) + ' ' + (y + h * 0.7) + ' Q' + (x - w * 0.6) + ' ' + (y + h * 1.4) + ' ' + (x - w) + ' ' + y + 'Z';
      return G(P(d, PINE[1]) + LN('M' + (x - w * 0.8) + ' ' + y + ' L' + (x + w * 0.8) + ' ' + y, PINE[0], 1.6 * s), 'transform="rotate(' + l[2] + ' ' + x + ' ' + y + ')"');
    }).join('');
    const berry = (x, y) => C(x, y, 6.5, '#B83A30') + C(x + 1, y - 1, 5.2, '#E04A3E') + C(x + 2.4, y - 2.4, 1.8, '#FFD7D2');
    let front = lump(262, 1064, 250, 76) + lump(150, 1000, 90, 82) + lump(392, 1006, 86, 78) + lump(270, 970, 98, 90) +
      holly(216, 930, 1.2) + holly(330, 924, 1) + [[206, 922], [224, 930], [214, 940], [334, 916], [348, 926]].map((b) => berry(b[0], b[1])).join('');
    const caneD = 'M1580 1000 L1580 930 Q1580 898 1608 898 Q1636 898 1636 926 L1624 926 Q1624 910 1608 910 Q1592 910 1592 930 L1592 1000Z';
    front += lump(1700, 1066, 240, 74) + lump(1600, 1004, 84, 76) + lump(1810, 1010, 92, 84) + lump(1708, 970, 96, 88) +
      K.clip(caneD, P(caneD, '#FFFDF8') + LN('M1574 994 L1598 980 M1574 972 L1598 958 M1574 950 L1598 936 M1576 928 Q1588 906 1604 902 M1612 900 L1630 914', '#D2453A', 6) + RT(1576, 926, 7, 76, '#000000', 0, 'opacity=".07"')) +
      lump(1586, 1000, 22, 8) + lump(560, 1088, 120, 30) + lump(1180, 1090, 140, 32);

    return { defs: K.defs.join(''), back, front };
  }

  Shh.defineTheme({
    id: 'christmas', name: '크리스마스', desc: '눈사람, 순록과 산타 할아버지',
    zones: {
      ground: { y: [0.76, 0.9] },
      /* 새가 앉는 자리: 가로등 위·울타리 기둥 셋·겨울나무 가지 둘·장식 트리 층 끝 넷·오두막 지붕 꼭대기 (12-09 늘림, 앉은 새는 4마리까지) */
      tree: { points: [[170, 494], [980, 698], [1614, 566], [1820, 490], [800, 698], [1160, 698], [488, 557], [632, 557], [466, 651], [654, 651], [1392, 494]], depth: 0.82, max: 4 },
      air: { y: [0.16, 0.42], depth: [0.8, 1] }
    },
    hides: [{ x: 266, top: 918, w: 320 }, { x: 1704, top: 918, w: 300 }],
    draw,
    weather: 'blizzard', sign: 'holly', confetti: 'snowfall',
    ambient: [{ id: 'fire', vol: 40 }, { id: 'wind', vol: 25 }, { id: 'sleigh', vol: 25 }],
    palette: {
      sky: ['#34407F', '#C9C6E6'],
      far: ['#AEB7DC', '#D5DEF0'],
      near: ['#E5ECF7', '#DCE5F2'],
      floor: '#F4F8FC',
      dust: '#D2DFEE',
      accent: '#C8453B'
    }
  });

  /* ───────── 크리스마스 12종 (5-2) ───────── */
  const D = Shh.defineSpecies;
  const SNOWW = '#FBFDFF', SNOWS = '#DCE7F3', COAL = '#3B3B44';

  D({
    id: 'snowman', name: '눈사람', theme: 'christmas',
    rarity: 'common', size: 0.17, habitat: 'ground', move: 'burrow', roam: 'hop', idle: ['tilt', 'arms', 'sway'], tall: 168,   // 돌아다닐 땐 통통 뛰어서
    palette: { base: SNOWW, shade: SNOWS, scarf: '#D2453A', scarf2: '#F2C14E', hat: '#3E7D5A', twig: '#8A6448', carrot: '#F28C38' },
    build: (h, c) =>
      h.shadow(100, 188, 44) +
      h.part('arm-1', h.limb('M78 118 L52 98 M62 106 L54 92', c.twig, 4.4), [78, 118]) +
      h.part('body', h.ellipse(100, 154, 38, 33, c.base) + h.ellipse(112, 164, 22, 18, c.shade, -20, 0.7) +
        h.ellipse(100, 112, 28, 24, c.base) + h.ellipse(110, 120, 16, 12, c.shade, -20, 0.7) +
        h.spots([[106, 104, 3.4], [107, 118, 3.4], [106, 146, 3.6], [106, 162, 3.6]], COAL)) +
      h.part('arm-2', h.limb('M124 114 L150 94 M140 102 L148 88', c.twig, 4.4), [124, 114]) +
      h.part('head',
        h.ellipse(100, 70, 25, 23, c.base) +
        /* 빨간 목도리: 목에 두르고 한쪽 끝이 늘어진다 */
        h.blob('M74 88 Q100 100 126 88 L126 96 Q100 108 74 96Z', c.scarf) + h.blob('M80 94 L78 118 L90 118 L90 98Z', c.scarf) + h.stripes(['M80 110 L89 110'], c.scarf2, 3) +
        /* 방울 달린 털모자 */
        h.blob('M76 58 Q78 32 102 30 Q124 32 126 56 Q102 50 76 58Z', c.hat) + h.blob('M74 58 Q100 48 128 56 L128 64 Q100 56 74 66Z', h.LIGHT) + h.circle(104, 28, 7, h.LIGHT) +
        /* 당근 코 */
        h.blob('M108 74 L132 78 L108 82 Q105 78 108 74Z', c.carrot) +
        h.face({ eyes: [[94, 68], [112, 68]], r: 4.2, blush: [[86, 80, 5]], mouth: [102, 86, 'smile'], puff: [140, 76] }) + h.anchor(104, 12), [100, 92])
  });

  D({
    id: 'gingerbread', name: '진저브레드 쿠키', theme: 'christmas',
    rarity: 'common', size: 0.06, habitat: 'ground', move: 'hop', idle: ['tilt', 'arms', 'sway'], tall: 128,
    palette: { base: '#C98A4B', icing: '#FFFDF8', button: '#D2453A', button2: '#3E8E5E' },
    build: (h, c) =>
      h.shadow(100, 188, 36) +
      h.part('leg-back', h.limb('M90 152 L80 180', c.shade, 18) + h.line('M78 172 l6 3', c.icing, 2.6), [90, 152]) +
      h.part('arm-1', h.limb('M82 118 L58 132', c.shade, 17), [82 , 118]) +
      h.part('body', h.ellipse(100, 134, 26, 30, c.base) + h.spots([[102, 120, 4], [103, 136, 4], [102, 152, 4]], c.button) + h.spots([[102, 120, 1.6], [103, 136, 1.6], [102, 152, 1.6]], c.button2)) +
      h.part('leg-front', h.limb('M110 152 L120 180', c.base, 18) + h.line('M116 172 l7 -2', c.icing, 2.6), [110, 152]) +
      h.part('arm-2', h.limb('M118 118 L144 130', c.base, 17) + h.line('M140 124 l-1 9', c.icing, 2.6), [118, 118]) +
      h.part('head', h.circle(102, 80, 28, c.base) +
        h.line('M84 64 Q102 52 120 64', c.icing, 2.6) +
        h.face({ eyes: [[95, 80], [112, 80]], r: 4.6, blush: [[86, 92, 5.6], [120, 91, 5]], mouth: [104, 94, 'smile'], puff: [138, 88] }) + h.anchor(104, 34), [100, 108])
  });

  D({
    id: 'giftbox', name: '선물 상자', theme: 'christmas',
    rarity: 'common', size: 0.065, habitat: 'ground', move: 'hop', idle: ['ear', 'puff', 'tilt'], tall: 132,
    palette: { base: '#D9534A', lid: '#E8695E', ribbon: '#F2C14E', ribbon2: '#E0A92E' },
    build: (h, c) =>
      h.shadow(100, 188, 46) +
      h.part('body', h.blob('M62 112 L138 112 L138 176 Q138 186 128 186 L72 186 Q62 186 62 176Z', c.base) +
        h.blob('M92 112 L108 112 L108 186 L92 186Z', c.ribbon)) +
      h.part('head',
        /* 리본 고리 두 개: 귀처럼 팔랑인다 */
        h.part('ear-l', h.blob('M98 92 Q74 70 70 86 Q70 98 98 96Z', c.ribbon) + h.blob('M94 92 Q80 82 78 88 Q80 94 94 94Z', c.ribbon2), [98, 94]) +
        h.part('ear-r', h.blob('M102 92 Q126 70 130 86 Q130 98 102 96Z', c.ribbon) + h.blob('M106 92 Q120 82 122 88 Q120 94 106 94Z', c.ribbon2), [102, 94]) +
        h.blob('M56 96 Q56 92 60 92 L140 92 Q144 92 144 96 L144 112 Q144 116 140 116 L60 116 Q56 116 56 112Z', c.lid) +
        h.blob('M92 92 L108 92 L108 116 L92 116Z', c.ribbon) + h.circle(100, 94, 6, c.ribbon2) +
        h.face({ eyes: [[80, 144], [120, 144]], r: 5, blush: [[72, 156, 6], [128, 156, 6]], mouth: [100, 156, 'smile'], puff: [154, 150] }) + h.anchor(100, 60), [100, 186])
  });

  D({
    id: 'cardinal', name: '홍관조', theme: 'christmas',
    rarity: 'common', size: 0.05, habitat: 'tree', move: 'fly', forage: 'hop', idle: ['tilt', 'wing', 'peck'], tall: 128,
    palette: { base: '#D9443A', belly: '#E8665A', mask: '#3B2F2F', bill: '#F29A3D' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 150, 31, 31], shadow: 30, legFill: '#9A8F86',
      tail: h.blob('M68 160 Q44 170 36 186 Q56 186 74 172Z', c.shade),
      wing: h.blob('M66 148 Q70 126 94 132 Q104 150 86 168 Q70 166 66 148Z', c.shade) + h.stripes(['M74 146 Q82 150 90 146', 'M74 156 Q82 160 88 156'], h.shade(c.base, 0.2), 2.4),
      wingPivot: [90, 134],
      head: {
        at: [110, 108, 27, 26],
        /* 뾰족 솟은 머리깃 */
        back: h.blob('M92 96 Q88 62 104 70 Q100 84 106 92Z', c.base),
        mark: h.blob('M118 112 Q122 102 134 104 Q140 112 138 122 Q128 128 118 112Z', c.mask),
        beak: { s: 1.15, fill: c.bill }, blush: 'left'
      }
    })
  });

  D({
    id: 'penguin', name: '펭귄', theme: 'christmas',
    rarity: 'common', size: 0.1, habitat: 'ground', move: 'walk', waddle: true, idle: ['wing', 'tilt', 'sway'], tall: 150,   // 뒤뚱뒤뚱 걷기
    palette: { base: '#3E4560', belly: '#FBFDFF', foot: '#F2A03D', scarf: '#3E8E5E', scarf2: '#D2453A' },
    build: (h, c) =>
      h.shadow(100, 188, 40) +
      h.part('leg-back', h.foot(88, 184, 12, h.shade(c.foot, 0.06))) +
      h.part('body', h.ellipse(98, 136, 38, 50, c.base) + h.cls(h.ellipse(108, 144, 26, 40, c.belly), 'i')) +
      h.part('leg-front', h.foot(114, 184, 12, c.foot)) +
      h.part('wing-r', h.blob('M76 116 Q60 140 64 166 Q76 160 84 130Z', h.shade(c.base, 0.06)), [80, 118]) +
      h.part('head', h.ellipse(102, 84, 31, 28, c.base) + h.blob('M98 90 Q100 70 114 72 Q130 74 130 92 Q128 108 110 108 Q98 106 98 90Z', c.belly) +
        h.beak(126, 94, 0.9, c.foot) +
        /* 줄무늬 목도리 */
        h.blob('M70 104 Q100 120 132 106 L132 116 Q100 130 70 114Z', c.scarf) + h.stripes(['M84 113 L86 121', 'M100 117 L100 125', 'M116 115 L114 123'], c.scarf2, 3.4) +
        h.blob('M76 110 L72 136 L84 136 L86 114Z', c.scarf) +
        h.face({ eyes: [[106, 86], [120, 86]], r: 4.6, blush: [[100, 98, 5]], puff: [144, 96] }) + h.anchor(106, 44), [100, 110])
  });

  D({
    id: 'snowflake', name: '눈송이', theme: 'christmas',
    rarity: 'common', size: 0.055, habitat: 'air', move: 'float', idle: ['spin', 'bob'], tall: 132,
    palette: { base: '#CFE6FA', core: '#FBFDFF', tip: '#A9D2F2' },
    build: (h, c) => {
      let arms = '';
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 - 90) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        const x1 = 100 + 30 * ca, y1 = 110 + 30 * sa, x2 = 100 + 62 * ca, y2 = 110 + 62 * sa;
        arms += h.pill(x1, y1, x2, y2, 9, c.base);
        const bx = 100 + 46 * ca, by = 110 + 46 * sa;
        [-1, 1].forEach((k) => {
          const b = a + k * 0.75;
          arms += h.pill(bx, by, bx + 14 * Math.cos(b), by + 14 * Math.sin(b), 6, c.base);
        });
        arms += h.circle(x2, y2, 6, c.tip);
      }
      return h.part('body', arms + h.circle(100, 110, 32, c.core)) +
        h.part('head', h.face({ eyes: [[92, 108], [110, 108]], r: 4.6, blush: [[84, 120, 5.4], [117, 120, 5]], mouth: [101, 120, 'smile'], puff: [140, 116] }) + h.anchor(104, 34), [100, 120]);
    }
  });

  D({
    id: 'reindeer', name: '순록', theme: 'christmas',
    rarity: 'uncommon', size: 0.22, habitat: 'ground', move: 'walk', idle: ['ear', 'graze', 'tail'], tall: 172,
    palette: { base: '#A9744E', belly: '#EAD7BC', antler: '#E2CDA6', hoof: '#5A4438', ear: '#E2B48E', collar: '#D2453A', bell: '#F2C14E' },
    build: (h, c, kit) => kit.quad(c, {
      body: [84, 138, 43, 26], legW: 11, hoof: c.hoof,
      tail: h.tail('short', 44, 128, c.belly, 0.8),
      head: {
        at: [140, 92, 27, 24],
        /* 가지 친 뿔 (먼 쪽은 조금 작게) */
        back: h.limb('M128 74 C122 56 112 46 100 40 M118 54 L108 58 M122 62 C120 52 126 44 132 38', c.antler, 5) +
          h.limb('M150 72 C152 54 162 42 174 36 M160 50 L170 54 M156 58 C160 48 156 40 150 34', c.antler, 5),
        ears: [{ x: 124, y: 76, type: 'leaf', s: 0.8, inner: c.ear, deg: -60 }, { x: 160, y: 74, type: 'leaf', s: 0.8, inner: c.ear, deg: 56 }],
        snout: { rx: 13, ry: 9.5, dx: 5, dy: 2, fill: c.belly }, nose: { r: 3.4, dx: 9, dy: 2, fill: '#3B2F2F' }, mouthY: 0.66,
        /* 목에 건 방울 목걸이 */
        front: h.blob('M120 112 Q136 124 156 114 L156 120 Q136 130 120 118Z', c.collar) + h.circle(138, 126, 5, c.bell) + h.line('M136 128 l4 0', '#B5862E', 1.6)
      }
    })
  });

  D({
    id: 'fox', name: '여우', theme: 'christmas',
    rarity: 'uncommon', size: 0.085, habitat: 'ground', move: 'walk', idle: ['tail', 'ear', 'tilt'], tall: 128,
    palette: { base: '#E07B39', belly: '#FBEBD6', leg: '#5A3E32', ear: '#5A3E32', tip: '#FFFDF8' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 142, 42, 22], legW: 10, legFill: c.leg, neck: false,
      /* 끝이 흰 풍성한 꼬리 */
      tail: h.blob('M48 138 C24 140 6 128 8 110 C10 100 22 98 30 106 C38 116 46 126 56 128Z', c.base) + h.blob('M8 110 C10 100 22 98 30 106 C24 110 16 112 8 110Z', c.tip), tailPivot: [52, 134],
      head: {
        at: [136, 110, 28, 24],
        ears: [{ x: 120, y: 88, type: 'pointy-soft', s: 1.05, fill: c.base, inner: c.ear, deg: -14 }, { x: 148, y: 86, type: 'pointy-soft', s: 1.05, fill: c.base, inner: c.ear, deg: 12 }],
        mark: h.blob('M122 118 Q132 134 152 132 Q168 128 166 116 Q150 122 136 116Z', c.belly),
        snout: { rx: 12, ry: 7.5, dx: 8, dy: 3, fill: c.belly }, nose: { r: 3, dx: 14, dy: 2 }, mouthY: 0.66
      }
    })
  });

  D({
    id: 'teddy', name: '곰 인형', theme: 'christmas',
    rarity: 'uncommon', size: 0.075, habitat: 'ground', move: 'walk', idle: ['tilt', 'ear', 'tail'], tall: 140,
    palette: { base: '#C9925E', belly: '#F1D7B0', muzzle: '#F1D7B0', ear: '#F1D7B0', bow: '#D2453A', stitch: '#8A5A33' },
    build: (h, c, kit) => kit.critter(c, {
      body: [94, 150, 33, 31],
      tail: h.tail('short', 62, 166, c.base, 0.8),
      /* 배의 하트 덧댐천 + 바늘땀 */
      bodyMark: h.blob('M90 156 Q82 144 90 142 Q96 140 98 148 Q100 140 106 142 Q114 146 106 156 L98 166Z', '#E58E8E') +
        h.stripes(['M86 172 l4 0', 'M94 174 l4 0', 'M102 172 l4 0'], c.stitch, 1.8),
      head: {
        at: [110, 98, 37, 33],
        ears: [{ x: 84, y: 72, s: 0.95, inner: c.ear }, { x: 136, y: 68, s: 0.95, inner: c.ear }],
        mark: h.line('M110 66 L110 72 M110 76 L110 82', c.stitch, 1.8),
        snout: { rx: 15, ry: 11, dx: 2, dy: 1, fill: c.muzzle }, nose: { r: 3.6, dx: 3, dy: 0 }, mouthY: 0.6,
        /* 목에 맨 빨간 나비 리본 */
        front: h.blob('M110 130 Q96 120 94 130 Q96 140 110 134Z', c.bow) + h.blob('M110 130 Q124 120 126 130 Q124 140 110 134Z', c.bow) + h.circle(110, 132, 4.2, h.shade(c.bow, 0.08))
      }
    })
  });

  D({
    id: 'bells', name: '크리스마스 종', theme: 'christmas',
    rarity: 'uncommon', size: 0.07, habitat: 'air', move: 'float', idle: ['spin', 'bob'], tall: 130,
    palette: { base: '#F2C14E', shade: '#D9A23A', bow: '#D2453A', leaf: '#3E8E5E' },
    build: (h, c) => {
      const bell = (cx, cy, s, fill) => h.blob('M' + (cx - 26 * s) + ' ' + (cy + 30 * s) + ' Q' + (cx - 24 * s) + ' ' + (cy - 2 * s) + ' ' + (cx - 18 * s) + ' ' + (cy - 18 * s) + ' Q' + cx + ' ' + (cy - 40 * s) + ' ' + (cx + 18 * s) + ' ' + (cy - 18 * s) +
        ' Q' + (cx + 24 * s) + ' ' + (cy - 2 * s) + ' ' + (cx + 26 * s) + ' ' + (cy + 30 * s) + ' Q' + cx + ' ' + (cy + 38 * s) + ' ' + (cx - 26 * s) + ' ' + (cy + 30 * s) + 'Z', fill) +
        h.circle(cx, cy + 36 * s, 6 * s, h.shade(fill, 0.12));
      return h.part('body', bell(76, 118, 0.82, c.shade) + bell(116, 122, 1, c.base) +
        /* 두 종을 묶은 리본과 호랑가시 잎: 종 꼭대기에 얹힌다 */
        h.ellipse(68, 90, 14, 6.5, c.leaf, -30) + h.ellipse(90, 84, 14, 6.5, c.leaf, 24) +
        h.blob('M94 96 Q74 76 70 92 Q70 104 94 102Z', c.bow) + h.blob('M100 96 Q122 78 126 94 Q124 106 100 102Z', c.bow) + h.circle(97, 99, 6.5, h.shade(c.bow, 0.1))) +
        h.part('head', h.face({ eyes: [[109, 124], [124, 124]], r: 4.4, blush: [[102, 135, 5], [131, 134, 4.6]], mouth: [116, 136, 'smile'], puff: [150, 130] }) + h.anchor(100, 30), [110, 140]);
    }
  });

  D({
    id: 'snowyowl', name: '흰올빼미', theme: 'christmas',
    rarity: 'rare', size: 0.085, habitat: 'tree', move: 'fly', forage: 'sit', idle: ['tilt', 'wing', 'tail'], tall: 136,
    palette: { base: '#F7F8FA', belly: '#FFFFFF', fleck: '#7A726C', bill: '#5A5352', ring: '#F6D860' },
    build: (h, c, kit) => kit.bird(c, {
      body: [100, 150, 34, 34], legs: [91, 109], legFill: '#E9E4DA',
      tail: h.blob('M72 168 Q60 180 64 188 Q76 186 82 176Z', c.base),
      wing: h.blob('M70 150 Q70 124 92 128 Q102 150 86 170 Q72 166 70 150Z', '#E9ECF0') + h.spots([[80, 142, 2.2], [88, 152, 2.2], [78, 158, 2], [86, 162, 2]], c.fleck),
      wingPivot: [88, 132],
      bodyMark: h.spots([[106, 160, 1.8], [116, 152, 1.8], [112, 170, 1.8], [96, 172, 1.6]], c.fleck, 0.7),
      head: {
        at: [106, 104, 34, 30], eyeR: 5.8, ring: c.ring, blush: 'both',
        mark: h.spots([[90, 84, 1.6], [104, 80, 1.6], [118, 84, 1.6]], c.fleck, 0.7),
        beak: { s: 0.6, fill: c.bill, dx: 0.11, dy: 0.46, deg: 90 }
      }
    })
  });

  D({
    id: 'santa', name: '산타 할아버지', theme: 'christmas',
    rarity: 'rare', size: 0.25, habitat: 'ground', move: 'walk', idle: ['tilt', 'arms'], tall: 160,
    palette: { base: '#D2453A', fur: '#FFFDF8', skin: '#F6D2B8', boot: '#3B2F2F', belt: '#3B2F2F', buckle: '#F2C14E', sack: '#B88A5A' },
    build: (h, c) =>
      h.shadow(100, 188, 50) +
      /* 어깨에 멘 선물 자루 */
      h.part('tail', h.blob('M56 76 Q30 70 26 104 Q24 136 48 140 Q72 140 76 110 Q76 86 56 76Z', c.sack) + h.line('M50 80 Q58 72 66 78', '#8A6440', 3), [62, 100]) +
      h.part('leg-back', h.pill(88, 160, 86, 178, 16, h.shade(c.base, 0.08)) + h.ellipse(88, 182, 13, 7, c.boot), [88, 158]) +
      h.part('arm-1', h.limb('M80 112 Q66 100 62 86', c.base, 15) + h.circle(62, 84, 8, c.boot), [80, 112]) +
      h.part('body', h.ellipse(100, 138, 36, 36, c.base) + h.blob('M64 150 Q100 166 136 150 L136 162 Q100 178 64 162Z', c.fur) +
        h.blob('M64 132 Q100 142 136 132 L136 144 Q100 154 64 144Z', c.belt) + h.blob('M94 132 L110 132 L110 146 L94 146Z', c.buckle) + h.blob('M98 136 L106 136 L106 142 L98 142Z', c.belt) +
        h.line('M104 104 L104 130', h.shade(c.base, 0.12), 2.4)) +
      h.part('leg-front', h.pill(112, 160, 114, 178, 16, c.base) + h.ellipse(116, 182, 13, 7, c.boot), [112, 158]) +
      h.part('arm-2', h.limb('M122 116 Q138 126 142 140', c.base, 15) + h.circle(143, 143, 8, c.boot), [122, 116]) +
      h.part('head',
        /* 흰 수염 */
        h.blob('M80 82 Q78 118 104 124 Q130 120 130 86 Q104 96 80 82Z', c.fur) +
        h.ellipse(104, 72, 24, 22, c.skin) +
        /* 방울 달린 산타 모자 */
        h.blob('M80 64 Q84 34 108 34 Q128 34 136 52 Q144 64 142 74 Q132 62 128 56 Q126 62 128 64Z', c.base) + h.circle(142, 76, 7, c.fur) +
        h.blob('M78 64 Q104 54 130 62 L130 70 Q104 62 78 72Z', c.fur) +
        h.blob('M96 88 Q104 80 112 88 Q120 82 122 90 Q112 96 104 92 Q96 96 88 90 Q90 82 96 88Z', c.fur) +
        h.ellipse(108, 84, 4.6, 3.6, '#E9A08E') +
        h.face({ eyes: [[98, 76], [114, 76]], r: 4.2, blush: [[89, 84, 5.4], [121, 83, 5]], puff: [138, 92] }) + h.anchor(108, 22), [102, 108])
  });
})();
