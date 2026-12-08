/* 쉿! 친구들이 와요 — cutout.js
   학생 그림 사진에서 그림만 오려 낸다 (12-08 사용자 결정 「사진 누끼형」).
   사진은 이 컴퓨터 안에서만 계산하고 어디로도 보내지 않는다.

   1) 종이 빛 지도: 사진을 칸으로 나눠 칸마다 가장 밝은 쪽 색을 재고, 그림이 든 어두운 칸은 빼 가며 매끈한 2차 곡면으로 맞춘 뒤
      종이 칸에 남은 차이를 이웃으로 번져 메운다 → 그늘·누런 형광등 빛·휴대폰 그림자를 걷어 낸다.
   2) 잉크 세기 = 1 − (픽셀 ÷ 종이 빛)의 세 채널 중 가장 작은 값. 연노랑 크레파스(파랑 채널만 낮음)도 잡힌다.
   3) 종이 자리(사진마다 한 번): 종이 덩어리를 감싸는 볼록 껍질. 종이는 볼록한 네모라서 그림이 종이 끝에 닿아도 종이 안에 남는다.
      문턱을 넘은 곳 → 종이 밖(책상·바닥) 빼기 → 끊긴 선 잇기(닫기) → 선만 그린 그림의 안쪽 종이 메우기
      → 작은 티·멀리 떨어진 글씨·종이 끝을 따라 붙은 땅 띠 빼기(편집 화면에는 보여서 되살릴 수 있다).
   4) 스티커: 그림 둘레에 흰 테두리와 얇은 먹색 선(친구들 바깥 선과 같은 색)을 두른 PNG. 둘레 거리는 유클리드 거리 변환. */
(function () {
  'use strict';

  const WORK = 1000;                       // 계산 크기(긴 변 px)
  const INNER = 480;                       // 저장하는 스티커에서 그림 부분의 긴 변(px)
  const PAPER = [255, 253, 248];           // 흰 테두리 = 패널 종이색 #FFFDF8
  const LINE = [74, 58, 51];               // 바깥 선 = 친구들 바깥 선 #4A3A33 (characters.js LINE)
  const T_MIN = 0.084, T_MAX = 0.34;       // 오려 내기 문턱 범위(1~9단계)

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  /* 슬라이더 1~9 → 문턱. 9로 갈수록 흐린 색까지 넣는다 */
  const level = (v) => T_MAX - (clamp(v, 1, 9) - 1) * (T_MAX - T_MIN) / 8;

  /* ───────── 사진 읽기 ───────── */
  /* 사진 파일 → 그릴 수 있는 그림. 휴대폰 사진의 회전(EXIF)을 바로잡는다. 못 읽으면 null */
  async function decode(file) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* 아래 <img>로 */ }
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = canvas(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, 0, 0);
      return c;
    } catch (e) { return null; }
    finally { URL.revokeObjectURL(url); }
  }

  /* ───────── 종이 빛 지도 ───────── */
  const TERMS = (u, v) => [1, u, v, u * u, u * v, v * v];
  const quad = (co, u, v) => co[0] + co[1] * u + co[2] * v + co[3] * u * u + co[4] * u * v + co[5] * v * v;
  function solve(A, b) {   // 6×6 가우스 소거(부분 피벗)
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      const d = A[i][i] || 1e-12;
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / d;
        if (!f) continue;
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
      x[i] = s / (A[i][i] || 1e-12);
    }
    return x;
  }
  /* 무게 wts인 칸들로 세 채널 곡면을 맞춘다 */
  function fit(us, vs, vals, wts) {
    const A = Array.from({ length: 6 }, () => new Float64Array(6)), B = [0, 1, 2].map(() => new Float64Array(6));
    for (let i = 0; i < us.length; i++) {
      if (!wts[i]) continue;
      const t = TERMS(us[i], vs[i]);
      for (let a = 0; a < 6; a++) {
        for (let b = 0; b < 6; b++) A[a][b] += t[a] * t[b];
        for (let c = 0; c < 3; c++) B[c][a] += t[a] * vals[c][i];
      }
    }
    for (let a = 0; a < 6; a++) A[a][a] += 1e-3;   // 칸이 적을 때 풀이가 튀지 않게
    return B.map((b) => solve(A.map((r) => Float64Array.from(r)), Float64Array.from(b)));
  }

  /* 칸마다 종이 빛(RGB)을 돌려준다: { C, gx, gy, light: [Float32Array×3] } */
  function paperLight(px, W, H) {
    const C = Math.max(10, Math.round(Math.max(W, H) / 36));
    const gx = Math.ceil(W / C), gy = Math.ceil(H / C), n = gx * gy;
    const us = new Float64Array(n), vs = new Float64Array(n), lum = new Float64Array(n), spread = new Float64Array(n);
    const vals = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
    const hist = new Uint32Array(64);
    for (let cy = 0; cy < gy; cy++) for (let cx = 0; cx < gx; cx++) {
      const x0 = cx * C, y0 = cy * C, x1 = Math.min(W, x0 + C), y1 = Math.min(H, y0 + C);
      hist.fill(0);
      let cnt = 0;
      for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
        const i = (y * W + x) * 4;
        hist[(px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 10]++;
        cnt++;
      }
      let need = Math.max(1, Math.round(cnt * 0.12)), cut = 63;   // 칸에서 가장 밝은 12%
      for (; cut > 0; cut--) { need -= hist[cut]; if (need <= 0) break; }
      let low = Math.max(1, Math.round(cnt * 0.12)), dark = 0;     // 가장 어두운 12%
      for (; dark < 63; dark++) { low -= hist[dark]; if (low <= 0) break; }
      spread[cy * gx + cx] = (cut - dark) * 4;   // 칸 안의 밝기 차: 종이·그늘은 작고, 선·크레파스는 크다
      let r = 0, g = 0, b = 0, m = 0;
      for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
        const i = (y * W + x) * 4;
        if (((px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 10) >= cut) { r += px[i]; g += px[i + 1]; b += px[i + 2]; m++; }
      }
      const k = cy * gx + cx;
      m = m || 1;
      us[k] = (x0 + x1) / W - 1; vs[k] = (y0 + y1) / H - 1;
      vals[0][k] = r / m; vals[1][k] = g / m; vals[2][k] = b / m;
      lum[k] = (r * 0.3 + g * 0.59 + b * 0.11) / m;
    }
    /* 처음에는 밝은 쪽 60% 칸으로 시작한다(책상이 넓게 찍혀도 종이 쪽에서 출발하게) */
    const sorted = Array.from(lum).sort((a, b) => a - b), start = sorted[Math.floor(n * 0.4)];
    const wts = new Uint8Array(n);
    for (let k = 0; k < n; k++) wts[k] = lum[k] >= start ? 1 : 0;
    let coef = fit(us, vs, vals, wts);
    /* 곡면보다 많이 어두운 칸(그림·책상)은 빼고 다시 맞춘다. 세 채널 중 가장 어두운 비율로 따진다 */
    const ratio = (k) => Math.min(vals[0][k] / Math.max(8, quad(coef[0], us[k], vs[k])), vals[1][k] / Math.max(8, quad(coef[1], us[k], vs[k])), vals[2][k] / Math.max(8, quad(coef[2], us[k], vs[k])));
    [0.2, 0.12, 0.08, 0.06].forEach((drop) => {
      let kept = 0;
      for (let k = 0; k < n; k++) { wts[k] = ratio(k) > 1 - drop ? 1 : 0; kept += wts[k]; }
      if (kept >= 8) coef = fit(us, vs, vals, wts);
    });
    /* 종이 칸: 밝은 칸 + 그늘진 종이(휴대폰 그림자) — 고르고(밝기 차 작음) 색이 그대로인(세 채널이 같이 어두워진) 칸 */
    for (let k = 0; k < n; k++) {
      let lo = 9, hi = 0;
      for (let c = 0; c < 3; c++) { const q = vals[c][k] / Math.max(8, quad(coef[c], us[k], vs[k])); if (q < lo) lo = q; if (q > hi) hi = q; }
      wts[k] = lo > 0.94 || (spread[k] < 28 && hi - lo < 0.06 && lo > 0.4) ? 1 : 0;
    }
    /* 곡면이 못 따라간 그늘: 종이 칸의 남은 비율을 이웃으로 번져 그림 칸까지 메운 뒤 부드럽게 */
    const res = [0, 1, 2].map(() => new Float32Array(n)), known = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      if (!wts[k]) continue;
      known[k] = 1;
      for (let c = 0; c < 3; c++) res[c][k] = vals[c][k] / Math.max(8, quad(coef[c], us[k], vs[k]));
    }
    let left = n - known.reduce((a, b) => a + b, 0);
    if (left === n) { for (let c = 0; c < 3; c++) res[c].fill(1); left = 0; known.fill(1); }
    while (left > 0) {
      const add = [];
      for (let k = 0; k < n; k++) {
        if (known[k]) continue;
        const cx = k % gx, cy = (k - cx) / gx;
        let s0 = 0, s1 = 0, s2 = 0, m = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= gx || y >= gy) continue;
          const j = y * gx + x;
          if (!known[j]) continue;
          s0 += res[0][j]; s1 += res[1][j]; s2 += res[2][j]; m++;
        }
        if (m) add.push([k, s0 / m, s1 / m, s2 / m]);
      }
      if (!add.length) break;
      add.forEach((a) => { known[a[0]] = 1; res[0][a[0]] = a[1]; res[1][a[0]] = a[2]; res[2][a[0]] = a[3]; });
      left -= add.length;
    }
    /* 부드럽게 하는 것은 메운 칸만: 잰 종이 칸까지 섞으면 그림자 한가운데가 밝게 뭉개져 '흐린 색까지'에서 그림자가 그림으로 잡힌다 */
    for (let pass = 0; pass < 2; pass++) for (let c = 0; c < 3; c++) {
      const src = Float32Array.from(res[c]);
      for (let k = 0; k < n; k++) {
        if (wts[k]) continue;
        const cx = k % gx, cy = (k - cx) / gx;
        let s = 0, m = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= gx || y >= gy) continue;
          s += src[y * gx + x]; m++;
        }
        res[c][k] = s / m;
      }
    }
    const light = [0, 1, 2].map((c) => {
      const L = new Float32Array(n);
      for (let k = 0; k < n; k++) L[k] = Math.max(24, quad(coef[c], us[k], vs[k]) * res[c][k]);
      return L;
    });
    return { C, gx, gy, light };
  }

  /* ───────── 준비: 사진 → 계산용 자료 ─────────
     돌려주는 값 st = { W, H, ink(Uint8 0~255), rgb(종이를 흰색으로 맞춘 RGBA), sheet(종이 자리 또는 null),
                       rim(종이 끝·사진 끝 표시)·rimLen·area(종이 넓이), bg(5단계의 땅 띠 자리), fill5(5단계에서 메운 칠한 곳),
                       view(편집 화면에 보일 자리) } */
  function prepare(img) {
    const iw = img.width || img.videoWidth, ih = img.height || img.videoHeight;
    if (!iw || !ih) return null;
    const k = Math.min(1, WORK / Math.max(iw, ih));
    const W = Math.max(8, Math.round(iw * k)), H = Math.max(8, Math.round(ih * k));
    const cv = canvas(W, H), cx = cv.getContext('2d', { willReadFrequently: true });
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(img, 0, 0, W, H);
    const px = cx.getImageData(0, 0, W, H).data;
    const P = paperLight(px, W, H), N = W * H;
    const ink = new Uint8Array(N), rgb = new Uint8ClampedArray(N * 4);
    /* 칸 가운데 사이를 겹선형으로 잇는다 */
    const ax = new Int32Array(W), fx = new Float32Array(W), ay = new Int32Array(H), fy = new Float32Array(H);
    for (let x = 0; x < W; x++) { const g = clamp((x + 0.5) / P.C - 0.5, 0, P.gx - 1); ax[x] = Math.min(P.gx - 2, Math.floor(g)); fx[x] = P.gx > 1 ? g - ax[x] : 0; if (P.gx < 2) ax[x] = 0; }
    for (let y = 0; y < H; y++) { const g = clamp((y + 0.5) / P.C - 0.5, 0, P.gy - 1); ay[y] = Math.min(P.gy - 2, Math.floor(g)); fy[y] = P.gy > 1 ? g - ay[y] : 0; if (P.gy < 2) ay[y] = 0; }
    const gx = P.gx, two = (a, b) => (P.gx > 1 ? b : a);
    for (let y = 0; y < H; y++) {
      const r0 = ay[y] * gx, r1 = P.gy > 1 ? r0 + gx : r0, wy = fy[y];
      for (let x = 0; x < W; x++) {
        const c0 = ax[x], c1 = two(c0, c0 + 1), wx = fx[x], i = y * W + x, j = i * 4;
        let m = 9;
        for (let c = 0; c < 3; c++) {
          const L = P.light[c];
          const top = L[r0 + c0] + (L[r0 + c1] - L[r0 + c0]) * wx, bot = L[r1 + c0] + (L[r1 + c1] - L[r1 + c0]) * wx;
          const q = px[j + c] / (top + (bot - top) * wy);
          if (q < m) m = q;
          rgb[j + c] = 255 * Math.pow(clamp((q - 0.03) / 0.95, 0, 1), 1.12);   // 종이는 흰색으로, 색은 조금 또렷하게
        }
        rgb[j + 3] = 255;
        ink[i] = 255 * clamp(1 - m, 0, 1);
      }
    }
    const sheet = paperSheet(ink, W, H) || frameSheet(ink, px, W, H), rim = new Uint8Array(N);
    /* 종이 끝(종이 밖과 맞닿은 곳)과 사진 끝: 이 줄을 따라 길게 붙은 덩어리는 땅·풀밭 같은 배경으로 본다 */
    let rimLen = 0, area = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      rim[i] = x === 0 || y === 0 || x === W - 1 || y === H - 1 || (sheet && (!sheet[i] || !sheet[i - 1] || !sheet[i + 1] || !sheet[i - W] || !sheet[i + W])) ? 1 : 0;
      if (!sheet || sheet[i]) { area++; rimLen += rim[i]; }
    }
    const st = { W, H, ink, rgb, sheet, rim, rimLen, area, bg: null, fill5: null, view: { x: 0, y: 0, w: W, h: H } };
    /* 땅 띠와 '종이 끝에 닿은 칠한 곳'은 가운데 문턱(5단계)에서 한 번 정한다: 엄격한 쪽(1단계)에서는 띠가 조각나 띠로 보이지 않고,
       넉넉한 쪽(9단계)에서는 크레파스가 다 그림으로 잡혀 남은 빈틈이 칠한 곳인지 알 수 없다 */
    const rec = new Uint8Array(N), S = sortOut(st, candidates(st, level(5), rec));
    if (rec.some((v) => v)) st.fill5 = rec;
    if (S.main) {
      const bg = new Uint8Array(N);
      let any = 0;
      for (let i = 0; i < N; i++) { const k = S.L.lab[i]; if (k && k !== S.main && S.strip[k]) { bg[i] = 1; any = 1; } }
      if (any) st.bg = bg;
    }
    /* 편집 화면에 보일 자리: 가장 넉넉한 문턱의 후보 덩어리 모두 + 여유. 자동으로 빼 둔 먼 해·이름·땅도 되살리기 붓으로 넣을 수 있게.
       그 밖은 오려 낸 그림에도 넣지 않는다 */
    const L = label(candidates(st, T_MIN), W, H), minA = N * 0.0003;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    L.comps.forEach((c) => {
      if (!c || c.area < minA) return;
      if (c.x0 < x0) x0 = c.x0; if (c.y0 < y0) y0 = c.y0; if (c.x1 > x1) x1 = c.x1; if (c.y1 > y1) y1 = c.y1;
    });
    if (x1 >= 0) {
      const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.08) + 12;
      const x = Math.max(0, x0 - pad), y = Math.max(0, y0 - pad);
      st.view = { x, y, w: Math.min(W, x1 + 1 + pad) - x, h: Math.min(H, y1 + 1 + pad) - y };
    }
    return st;
  }

  /* ───────── 종이 자리 ─────────
     책상 위에서 찍은 종이 = 종이 덩어리를 감싸는 볼록 껍질. 종이는 볼록한 네모라서
     그림이 종이 끝에 닿아 책상과 이어져도 그림은 종이 안에 남는다(예전에는 책상과 함께 통째로 빠졌다).
     사진마다 한 번 정해 막대를 움직여도 종이 자리가 바뀌지 않는다.
     둘레는 조금 깎아 종이 가장자리 그늘이 선으로 잡히지 않게 한다. 종이가 사진을 거의 채우면(스캔·바짝 찍기) null */
  const shrink = (sheet, W, H) => morph(sheet, W, H, Math.max(3, Math.round(Math.max(W, H) * 0.008)), false);
  /* ① 책상이 종이보다 어두운 사진: 5단계 문턱에서 그림이 아닌 곳(종이) 덩어리 */
  function paperSheet(ink, W, H) {
    const N = W * H, m = inkMask(ink, W, H, Math.round(level(5) * 255));
    for (let i = 0; i < N; i++) m[i] ^= 1;
    const P = label(m, W, H), cs = P.comps;
    let big = 0;
    for (let k = 1; k < cs.length; k++) if (!big || cs[k].area > cs[big].area) big = k;
    if (!big || cs[big].area < N * 0.12) return null;
    /* 큰 그림이 종이를 둘로 가르기도 해서 큰 종이 조각은 다 넣는다.
       다만 종이가 사진 끝에 닿지 않았는데 사진 끝에 걸친 조각은 옆에 놓인 다른 종이·공책으로 본다 */
    const part = new Uint8Array(cs.length);
    for (let k = 1; k < cs.length; k++) part[k] = k === big || (cs[k].area >= cs[big].area * 0.08 && (cs[k].border === 0 || cs[big].border > 0)) ? 1 : 0;
    const H0 = hullMask(P.lab, part, W, H);
    return H0.cnt > N * 0.97 ? null : shrink(H0.mask, W, H);
  }
  /* ② 밝은 책상(교실 흰·회색 책상): 종이 빛 지도가 책상도 '그늘진 종이'로 맞춰 책상이 그림으로 잡히지 않는다.
     대신 종이 둘레 그늘이 가장 넉넉한 문턱에서 닫힌 테두리로 잡히면, 그 안 빈 곳이 네모를 닮았고
     테두리 밖이 안보다 어두울 때만 종이로 본다(그림으로 그린 큰 네모는 안팎이 같은 종이라 밝기가 같다) */
  function frameSheet(ink, px, W, H) {
    const N = W * H, T = Math.round(T_MIN * 255), r = Math.max(1, Math.round(Math.max(W, H) / 380));
    const m = morph(morph(inkMask(ink, W, H, T), W, H, r, true), W, H, r, false);
    for (let i = 0; i < N; i++) m[i] ^= 1;
    const P = label(m, W, H), cs = P.comps;
    let best = 0;
    for (let k = 1; k < cs.length; k++) if (!cs[k].border && (!best || cs[k].area > cs[best].area)) best = k;
    if (!best) return null;
    /* 종이 끝에서 끝까지 닿은 큰 그림은 종이 안을 둘로 가른다: 테두리 안의 큰 조각은 다 넣는다 */
    const pick = new Uint8Array(cs.length);
    let sum = 0;
    for (let k = 1; k < cs.length; k++) if (!cs[k].border && cs[k].area >= cs[best].area * 0.08) { pick[k] = 1; sum += cs[k].area; }
    if (sum < N * 0.2) return null;
    const H0 = hullMask(P.lab, pick, W, H), h = H0.hull;
    /* 네모 닮음: 껍질의 왼·위·오른·아래 끝점 넷으로 만든 사각형이 껍질을 거의 다 덮는다(동그라미는 64%) */
    let a = h[0], b = h[0], c = h[0], d = h[0];
    h.forEach((p) => {
      if (p[0] < a[0] || (p[0] === a[0] && p[1] < a[1])) a = p;
      if (p[1] < b[1] || (p[1] === b[1] && p[0] > b[0])) b = p;
      if (p[0] > c[0] || (p[0] === c[0] && p[1] > c[1])) c = p;
      if (p[1] > d[1] || (p[1] === d[1] && p[0] < d[0])) d = p;
    });
    const q = [a, b, c, d];
    let s = 0;
    for (let j = 0; j < 4; j++) s += q[j][0] * q[(j + 1) % 4][1] - q[(j + 1) % 4][0] * q[j][1];
    if (Math.abs(s) / 2 < H0.cnt * 0.93) return null;
    const inner = morph(H0.mask, W, H, 10, false), near = morph(H0.mask, W, H, 6, true), far = morph(H0.mask, W, H, 16, true);
    let si = 0, ni = 0, so = 0, no = 0;
    for (let i = 0; i < N; i++) {
      if (ink[i] > T) continue;
      const j = i * 4, lum = px[j] * 0.3 + px[j + 1] * 0.59 + px[j + 2] * 0.11;
      if (H0.mask[i] && !inner[i]) { si += lum; ni++; } else if (far[i] && !near[i]) { so += lum; no++; }
    }
    if (!ni || !no || so / no > (si / ni) * 0.94) return null;
    return shrink(H0.mask, W, H);
  }
  /* lab 덩어리 중 pick[k]인 것들을 감싸는 볼록 껍질을 칠한 판. { hull, mask, cnt } */
  function hullMask(lab, pick, W, H) {
    const pts = [];
    for (let y = 0; y < H; y++) {
      let l = -1, r = -1;
      for (let x = 0, i = y * W; x < W; x++, i++) if (pick[lab[i]]) { if (l < 0) l = x; r = x; }
      if (l >= 0) { pts.push([l, y]); if (r > l) pts.push([r, y]); }
    }
    const hull = convexHull(pts), n = hull.length, mask = new Uint8Array(W * H);
    let cnt = 0;
    for (let y = 0; y < H; y++) {   // 볼록 다각형이라 줄마다 한 구간
      let lo = Infinity, hi = -Infinity;
      for (let j = 0; j < n; j++) {
        const p = hull[j], q = hull[(j + 1) % n];
        if ((p[1] - y) * (q[1] - y) > 0) continue;
        if (p[1] === q[1]) { lo = Math.min(lo, p[0], q[0]); hi = Math.max(hi, p[0], q[0]); continue; }
        const x = p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1]);
        if (x < lo) lo = x; if (x > hi) hi = x;
      }
      for (let x = Math.max(0, Math.ceil(lo - 1e-6)), e = Math.min(W - 1, Math.floor(hi + 1e-6)); x <= e; x++) { mask[y * W + x] = 1; cnt++; }
    }
    return { hull, mask, cnt };
  }
  /* 볼록 껍질(단조 사슬). pts = [[x, y], …] → 껍질 꼭짓점 차례 */
  function convexHull(pts) {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop();
    return lo.concat(up);
  }

  /* ───────── 덩어리 다루기 ───────── */
  /* 4방향 이웃으로 덩어리를 나눈다. comps[k] = { area, border(사진 가장자리에 닿은 픽셀 수), x0, y0, x1, y1 } */
  function label(m, W, H) {
    const N = W * H, lab = new Int32Array(N), stack = new Int32Array(N), comps = [null];
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (!m[i] || lab[i]) continue;
      n++;
      let sp = 0, area = 0, border = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
      stack[sp++] = i; lab[i] = n;
      while (sp) {
        const p = stack[--sp], x = p % W, y = (p - x) / W;
        area++;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = n; stack[sp++] = p - 1; }
        if (x < W - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = n; stack[sp++] = p + 1; }
        if (y > 0 && m[p - W] && !lab[p - W]) { lab[p - W] = n; stack[sp++] = p - W; }
        if (y < H - 1 && m[p + W] && !lab[p + W]) { lab[p + W] = n; stack[sp++] = p + W; }
      }
      comps.push({ area, border, x0, y0, x1, y1 });
    }
    return { lab, comps };
  }
  /* 네모 붓으로 넓히기(grow) · 깎기(!grow). 가로·세로 따로, 누적 합으로 */
  function morph(m, W, H, r, grow) {
    const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H), ps = new Int32Array(Math.max(W, H) + 1);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) ps[x + 1] = ps[x] + m[y * W + x];
      for (let x = 0; x < W; x++) {
        const a = Math.max(0, x - r), b = Math.min(W - 1, x + r), s = ps[b + 1] - ps[a];
        tmp[y * W + x] = grow ? (s > 0 ? 1 : 0) : (s === b - a + 1 ? 1 : 0);
      }
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) ps[y + 1] = ps[y] + tmp[y * W + x];
      for (let y = 0; y < H; y++) {
        const a = Math.max(0, y - r), b = Math.min(H - 1, y + r), s = ps[b + 1] - ps[a];
        out[y * W + x] = grow ? (s > 0 ? 1 : 0) : (s === b - a + 1 ? 1 : 0);
      }
    }
    return out;
  }
  function bbox(m, W, H) {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!m[y * W + x]) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  /* ───────── 그림 자리 찾기 ───────── */
  /* 문턱 T(0~255)를 넘은 곳. 사진 잡티(그늘진 곳일수록 많다)는 낱알로 흩어져 있다:
     닫기 전에 아주 작은 덩어리를 지워야 뭉쳐서 얼룩이 되지 않는다 */
  function inkMask(ink, W, H, T) {
    const N = W * H, m = new Uint8Array(N);
    for (let i = 0; i < N; i++) m[i] = ink[i] > T ? 1 : 0;
    const dust = Math.max(6, Math.round(N / 60000)), D = label(m, W, H);
    for (let i = 0; i < N; i++) if (D.lab[i] && D.comps[D.lab[i]].area < dust) m[i] = 0;
    return m;
  }
  /* 그림 후보: 문턱 → 종이 밖(책상·바닥) 빼기 → 끊긴 크레파스 선 잇기(닫기) → 선만 그린 그림의 안쪽 종이 메우기 */
  function candidates(st, t, rec) {
    const { W, H, ink, sheet } = st, N = W * H;
    let m = inkMask(ink, W, H, Math.round(t * 255));
    if (sheet) for (let i = 0; i < N; i++) if (!sheet[i]) m[i] = 0;
    const r = Math.max(1, Math.round(Math.max(W, H) / 380));
    m = morph(morph(m, W, H, r, true), W, H, r, false);
    return fillInside(st, m, rec);
  }
  /* 그림 안쪽 메우기. 빈 곳(종이 안에서 그림이 아닌 곳) 덩어리마다
     - 종이 끝·사진 끝에 닿지 않으면(선에 둘러싸임) 메운다.
     - 닿았어도 바탕 종이가 아니고(닿은 길이·넓이가 작음) 크레파스로 칠해져 있으면(또는 5단계에서 그렇게 메운 자리면) 메운다:
       종이 끝에 닿아 선이 열린 머리·몸통. 칠하지 않은 곳(종이 끝에 닿은 두 다리 사이)은 그대로 둔다.
     rec이 있으면 둘째 까닭으로 메운 곳을 적는다 */
  function fillInside(st, m, rec) {
    const { W, H, ink, sheet, rim, rimLen, area, fill5 } = st, N = W * H, free = new Uint8Array(N);
    for (let i = 0; i < N; i++) free[i] = m[i] || (sheet && !sheet[i]) ? 0 : 1;
    const L = label(free, W, H), n = L.comps.length, touch = new Int32Array(n), shade = new Int32Array(n), was = new Int32Array(n);
    for (let i = 0; i < N; i++) {
      const k = L.lab[i];
      if (!k) continue;
      if (rim[i]) touch[k]++;
      if (ink[i] >= 16) shade[k]++;
      if (fill5 && fill5[i]) was[k]++;
    }
    const fill = new Uint8Array(n);
    for (let k = 1; k < n; k++) {
      const a = L.comps[k].area;
      fill[k] = !touch[k] ? 1 : (touch[k] < rimLen * 0.1 && a < area * 0.3 && (shade[k] >= a * 0.3 || was[k] >= a * 0.5) ? 2 : 0);
    }
    for (let i = 0; i < N; i++) {
      const f = fill[L.lab[i]];
      if (!f) continue;
      m[i] = 1;
      if (rec && f === 2) rec[i] = 1;
    }
    return m;
  }
  /* 덩어리를 나누고 띠(종이 끝·사진 끝을 따라 길게 붙은 땅·풀밭·하늘 띠: 닿은 길이가 긴 변의 절반 이상이거나,
     5단계에서 띠였던 자리)를 가린 뒤 주인공을 고른다. 주인공 = 띠가 아닌 가장 큰 덩어리,
     그것이 너무 작으면(그림 전체가 띠 하나인 경우 등) 그냥 가장 큰 덩어리 */
  function sortOut(st, m) {
    const { W, H, rim, bg } = st, N = W * H, L = label(m, W, H), cs = L.comps, n = cs.length;
    const hug = new Int32Array(n), inBg = new Int32Array(n), strip = new Uint8Array(n);
    for (let i = 0; i < N; i++) {
      const k = L.lab[i];
      if (!k) continue;
      if (rim[i]) hug[k]++;
      if (bg && bg[i]) inBg[k]++;
    }
    let top = 0, main = 0;
    for (let k = 1; k < n; k++) {
      const c = cs[k];
      strip[k] = hug[k] >= 0.5 * Math.max(c.x1 - c.x0 + 1, c.y1 - c.y0 + 1) || inBg[k] >= c.area * 0.5 ? 1 : 0;
      if (!top || c.area > cs[top].area) top = k;
      if (!strip[k] && (!main || c.area > cs[main].area)) main = k;
    }
    if (!main || cs[main].area < cs[top].area * 0.25) main = top;
    return { L, strip, main };
  }
  function autoMask(st, t) {
    const { W, H } = st, N = W * H, m = candidates(st, t), { L, strip, main } = sortOut(st, m), cs = L.comps;
    if (!main) return m;
    /* 작은 티와 멀리 떨어진 것(이름 글씨·구석의 해)은 뺀다: 주인공의 3% 이상이면서 그 둘레(가로·세로 20% 여유) 안에 있거나, 30% 이상으로 큰 것만 */
    const M = cs[main], mw = M.x1 - M.x0 + 1, mh = M.y1 - M.y0 + 1;
    const nx0 = M.x0 - mw * 0.2, nx1 = M.x1 + mw * 0.2, ny0 = M.y0 - mh * 0.2, ny1 = M.y1 + mh * 0.2;
    const minArea = Math.max(M.area * 0.03, N * 0.0003);
    const keep = new Uint8Array(cs.length);
    for (let k = 1; k < cs.length; k++) {
      const c = cs[k];
      const near = c.x1 >= nx0 && c.x0 <= nx1 && c.y1 >= ny0 && c.y0 <= ny1;
      keep[k] = k === main || (!strip[k] && c.area >= minArea && (near || c.area >= M.area * 0.3)) ? 1 : 0;
    }
    for (let i = 0; i < N; i++) m[i] = L.lab[i] ? keep[L.lab[i]] : 0;
    return m;
  }

  /* 손질(manual: 1 지움 · 2 되살림)을 얹고, 편집 화면 밖은 뺀다.
     지우개로 지우다 남은 부스러기(가장 큰 덩어리의 0.6% 미만)는 흰 테두리 점으로 붙지 않게 뺀다 */
  function finalMask(st, auto, manual) {
    const { W, H, view: v } = st, out = new Uint8Array(W * H);
    for (let y = v.y; y < v.y + v.h; y++) for (let x = v.x; x < v.x + v.w; x++) {
      const i = y * W + x, h = manual[i];
      out[i] = h === 1 ? 0 : (h === 2 ? 1 : auto[i]);
    }
    const L = label(out, W, H);
    let big = 0;
    for (let k = 1; k < L.comps.length; k++) if (L.comps[k].area > big) big = L.comps[k].area;
    const min = Math.max(30, big * 0.006);
    if (L.comps.some((c) => c && c.area < min)) {
      for (let i = 0; i < out.length; i++) if (L.lab[i] && L.comps[L.lab[i]].area < min) out[i] = 0;
    }
    return out;
  }

  /* ───────── 편집 화면 그리기 ─────────
     그림으로 잡힌 곳은 제 색, 빠진 곳은 흐린 회색. img = W×H ImageData, 고친 곳(rect)만 다시 칠한다 */
  function paintView(st, auto, manual, img, rect) {
    const { W, rgb } = st, d = img.data, r = rect || st.view;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = y * W + x, j = i * 4, h = manual[i], on = h === 1 ? 0 : (h === 2 ? 1 : auto[i]);
      if (on) { d[j] = rgb[j]; d[j + 1] = rgb[j + 1]; d[j + 2] = rgb[j + 2]; }
      else { d[j] = 64 + rgb[j] * 0.4; d[j + 1] = 62 + rgb[j + 1] * 0.4; d[j + 2] = 66 + rgb[j + 2] * 0.4; }   // 빠진 곳: 어둡고 흐리게
      d[j + 3] = 255;
    }
  }

  /* ───────── 거리 변환 (Felzenszwalb–Huttenlocher) ───────── */
  function dt1(f, n, d, v, z) {
    let k = 0;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  }
  /* 안쪽(in=1)까지의 거리(px) */
  function edt(inside, W, H) {
    const g = new Float64Array(W * H), n = Math.max(W, H);
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < W * H; i++) g[i] = inside[i] ? 0 : 1e20;
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) f[y] = g[y * W + x];
      dt1(f, H, d, v, z);
      for (let y = 0; y < H; y++) g[y * W + x] = d[y];
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) f[x] = g[y * W + x];
      dt1(f, W, d, v, z);
      for (let x = 0; x < W; x++) g[y * W + x] = Math.sqrt(d[x]);
    }
    return g;
  }

  /* ───────── 스티커 만들기 ─────────
     mask(W×H) 자리의 그림을 흰 테두리 + 먹색 선 스티커로. flip: 좌우 뒤집기. 돌려주는 값: canvas 또는 null(그림 없음) */
  function render(st, mask, flip) {
    const { W, H, rgb } = st, b = bbox(mask, W, H);
    if (!b) return null;
    const s = Math.min(2, INNER / Math.max(b.w, b.h));
    const iw = Math.max(1, Math.round(b.w * s)), ih = Math.max(1, Math.round(b.h * s));
    const BW = Math.max(6, Math.round(Math.max(iw, ih) * 0.03)), LW = Math.max(3, Math.round(Math.max(iw, ih) * 0.0105));
    const pad = BW + LW + 3, ow = iw + pad * 2, oh = ih + pad * 2;
    /* 그림 자리(알파)와 색을 계산 크기에서 잘라, 부드럽게 키워 스티커 크기로 옮긴다 */
    const src = canvas(b.w, b.h), sx = src.getContext('2d'), part = sx.createImageData(b.w, b.h), alpha = sx.createImageData(b.w, b.h);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const i = (b.y + y) * W + (b.x + x), j = (y * b.w + x) * 4;
      part.data[j] = rgb[i * 4]; part.data[j + 1] = rgb[i * 4 + 1]; part.data[j + 2] = rgb[i * 4 + 2]; part.data[j + 3] = 255;
      alpha.data[j + 3] = mask[i] ? 255 : 0;
    }
    const big = (data) => {
      sx.putImageData(data, 0, 0);
      const c = canvas(ow, oh), x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(src, 0, 0, b.w, b.h, pad, pad, iw, ih);
      return x.getImageData(0, 0, ow, oh).data;
    };
    const col = big(part), cov = big(alpha);
    const inside = new Uint8Array(ow * oh);
    for (let i = 0; i < ow * oh; i++) inside[i] = cov[i * 4 + 3] >= 128 ? 1 : 0;
    const dist = edt(inside, ow, oh);
    const out = canvas(ow, oh), ox = out.getContext('2d'), od = ox.createImageData(ow, oh), o = od.data;
    for (let i = 0; i < ow * oh; i++) {
      const d = dist[i], j = i * 4;
      const a = clamp(BW + LW + 0.5 - d, 0, 1);
      if (!a) continue;
      const ln = clamp(d - BW + 0.5, 0, 1), k = clamp((cov[j + 3] - 40) / 175, 0, 1);
      for (let c = 0; c < 3; c++) {
        const base = PAPER[c] + (LINE[c] - PAPER[c]) * ln;
        o[j + c] = base + (col[j + c] - base) * k;
      }
      o[j + 3] = 255 * a;
    }
    ox.putImageData(od, 0, 0);
    if (!flip) return out;
    const fl = canvas(ow, oh), fx = fl.getContext('2d');
    fx.translate(ow, 0); fx.scale(-1, 1);
    fx.drawImage(out, 0, 0);
    return fl;
  }

  Shh.cutout = { decode, prepare, autoMask, finalMask, paintView, render, level, bbox };
})();
