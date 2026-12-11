// 렌더러 (PRD 5장, 8.5): 장면 그리기와 비트맵 캐시. 시안의 class Renderer 를 이름과 동작 그대로 옮겼다.
// 입자(fx)와 색감(look, vig, grain)은 particles.js, looks.js 로 나눴다. 메서드 이름과 동작은 그대로다.
// 미리보기 모드에서 쓰는 videoEl, syncVideo, requestRedraw 는 무대(ui/stage.js)에 있다.
// 시안에 없는 것(12-11, 그림은 같다): warm(전환 셰이더 미리 컴파일), prepare 의 다음 사진 미리 읽기, dispose 뒤 늦게 읽힌 사진 닫기(dead).
// pull 의 영상 읽기 실패 다루기(12-11 사용자 휴대폰의 네이버 앱에서 'EncodingError: Decoding error.'로 만들기가 통째로 멈춤):
// 영상 디코더가 도중에 멈추면 그 자리부터 한 번 다시 열어 보고, 또 멈추면 그 영상만 마지막으로 읽은 장면(없으면 썸네일)으로 두고
// badClips 에 적는다. 읽기가 멈추지 않으면 그림은 시안과 같다.
import { clamp, smooth, rng, hash, mk, mb, toast } from '../util.js';
import { th, frameStyle } from '../state.js';
import { asSrc, caption as drawCaption } from './draw.js';
import { INTRO, CHAPTER, ending, FRAME, TEX } from './themes.js';
import { GLT } from './gl.js';
import { fx as drawFx } from './particles.js';
import { look as drawLook, vig as vigOf, grain as grainOf } from './looks.js';
import { videoEl, syncVideo, requestRedraw } from '../ui/stage.js';

export class Renderer {
  constructor(W, H, mode, canvas) {
    Object.assign(this, { W, H, mode, s: W / 1920, hint: 0, tick: 0, plan: null, lk: 'none' });
    this.out = canvas || mk(W, H); this.out.width = W; this.out.height = H; this.ctx = this.out.getContext('2d');
    this.A = mk(W, H); this.B = mk(W, H); this.C = mk(W, H);
    this.cache = new Map(); this.pending = new Map(); this.maxCache = mode === 'export' ? 8 : 14; this.failed = new Set(); this.badClips = new Set(); this.bg = {}; this.glt = undefined; this.iters = new Set();
  }
  gl() { if (this.glt === undefined) { try { this.glt = new GLT(this.W, this.H); } catch (e) { console.warn('WebGL을 쓸 수 없어 기본 전환으로 바꿔요', e); this.glt = null; } } return this.glt; }
  // 이 계획이 쓰는 전환 셰이더를 미리 컴파일해 둔다(gl.js warm). 미리보기가 계획을 새로 세울 때마다 부른다.
  warm(P) { const g = this.gl(); if (g) g.warm([...new Set(P.segs.map((s) => s.tr).filter((n) => n && n !== 'Fade'))]); }
  dispose() {
    this.dead = true;
    for (const v of this.cache.values()) if (v.bmp.close) v.bmp.close(); this.cache.clear();
    for (const s of this.iters) if (s._iter && s._iter.return) s._iter.return(); this.iters.clear();
    if (this.glt) clearTimeout(this.glt.warmT);
    const gl = this.glt && this.glt.gl, ext = gl && gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
  }
  needW(it) { return Math.round(it.aspect >= 1.3 ? this.W * 1.25 : this.H * 1.2 * it.aspect); }
  img(it) { if (it.sample) return it.src; if (this.failed.has(it.id)) return null; const c = this.cache.get(it.id); if (c) { c.u = ++this.tick; return c.bmp; } this.load(it); return null; }
  load(it) {
    if (!it || it.sample || it.type !== 'photo' || this.cache.has(it.id) || this.failed.has(it.id)) return Promise.resolve();
    if (this.pending.has(it.id)) return this.pending.get(it.id);
    const p = (async () => {
      const w = clamp(this.needW(it), 64, 4096); let bmp;
      try { bmp = await createImageBitmap(it.blob, { resizeWidth: w, resizeQuality: 'high' }); } catch (e) { bmp = await createImageBitmap(it.blob); }
      if (this.dead) { if (bmp.close) bmp.close(); return; }
      this.cache.set(it.id, { bmp, u: ++this.tick });
      while (this.cache.size > this.maxCache) { let lk = null, lu = Infinity; for (const [k, v] of this.cache) if (v.u < lu) { lu = v.u; lk = k; } const v = this.cache.get(lk); if (v.bmp.close) v.bmp.close(); this.cache.delete(lk); }
    })().catch((e) => {
      // 넣은 뒤에 파일이 사라졌거나(USB 뽑음, 폴더 옮김) 읽을 수 없다. 프레임마다 다시 읽지 않게 적어 두고 썸네일로 그린다(12-11 검토).
      console.warn('사진을 읽지 못했어요', it.name, e); this.failed.add(it.id);
      if (this.mode === 'preview' && !this.warned) { this.warned = true; toast('사진 파일을 다시 읽지 못했어요. 사진이 있던 USB나 폴더가 그대로 있는지 확인해 주세요.', 5000); }
    }).finally(() => { this.pending.delete(it.id); if (this.mode === 'preview') requestRedraw(); });
    this.pending.set(it.id, p); return p;
  }
  active(t) {
    const P = this.plan, segs = P.segs; let i = clamp(this.hint, 0, segs.length - 1);
    while (i > 0 && segs[i].start > t) i--;
    while (i < segs.length - 1 && segs[i + 1].start <= t) i++;
    this.hint = i; const cur = segs[i];
    if (i > 0 && t < cur.start + P.Tr) return { a: segs[i - 1], b: cur, p: clamp((t - cur.start) / P.Tr, 0, 1) };
    return { a: cur, b: null, p: 0 };
  }
  src(seg, lt) {
    const it = seg.item; if (!it) return null;
    if (seg.kind === 'video') {
      if (this.mode === 'export') { if (seg._fr) return asSrc(seg._fr); }
      else if (this.mode === 'preview') { const v = videoEl(it); syncVideo(v, seg.clipStart + clamp(lt, 0, seg.dur)); if (v.readyState >= 2 && v.videoWidth) return { img: v, w: v.videoWidth, h: v.videoHeight }; }
      return asSrc(it.thumb);
    }
    const b = this.img(it), o = b ? asSrc(b) : asSrc(it.thumb); if (o && it.focus) o.f = it.focus; return o; // f: 사진의 중심(draw.js cover)
  }
  async prepare(t, f, fps) {
    const { a, b } = this.active(t), segs = this.plan.segs;
    // 다음 사진 두 장은 기다리지 않고 읽기만 시작해 둔다. 장면이 바뀔 때마다 사진 읽기를 기다리느라 만들기가 멈추던 시간을 줄인다.
    for (let i = (b || a).i + 1, n = 0; i < segs.length && n < 2; i++) if (segs[i].kind === 'photo') { this.load(segs[i].item); n++; }
    for (const s of b ? [a, b] : [a]) { if (s.kind === 'photo') await this.load(s.item); else if (s.kind === 'video') await this.pull(s, f, fps); }
    for (const s of this.iters) if (s !== a && s !== b && f >= s._f1 - 1) { if (s._iter && s._iter.return) s._iter.return(); s._iter = null; s._fr = null; this.iters.delete(s); }
  }
  async pull(s, f, fps) {
    if (s._done) return;
    // open(from): from 번째 프레임부터 읽는 디코더를 연다. 처음에는 from 이 없어 첫 프레임(_f0)부터다.
    const open = async (from) => {
      const MB = await mb(), it = s.item;
      s._f0 = Math.ceil(s.start * fps - 1e-6); s._f1 = Math.ceil((s.start + s.dur) * fps - 1e-6);
      const k0 = from === undefined ? s._f0 : from;
      const ts = []; for (let k = k0; k < s._f1; k++) ts.push(Math.max(0, s.clipStart + k / fps - s.start));
      const dw = it.vw || 1280, dh = it.vh || 720, sc = it.aspect >= 1.3 ? Math.max(this.W / dw, this.H / dh) : this.H / dh;
      const sink = new MB.CanvasSink(it.vt, { width: Math.max(2, Math.round((dw * sc) / 2) * 2), height: Math.max(2, Math.round((dh * sc) / 2) * 2), fit: 'fill', poolSize: 3 });
      s._iter = sink.canvasesAtTimestamps(ts); s._next = k0; this.iters.add(s);
    };
    // 읽기가 멈추면 그 자리부터 한 번 다시 열고, 또 멈추면 이 영상은 지금까지 읽은 장면으로 둔다(만들기를 멈추지 않는다).
    const broke = async (e) => {
      console.warn('영상을 읽다가 멈췄어요', s.item && s.item.name, e);
      const at = s._next === undefined ? s._f0 : s._next;
      if (s._iter && s._iter.return) { try { s._iter.return().catch(() => {}); } catch (e2) { /* 이미 닫힘 */ } }
      s._iter = null;
      if (s._retried) { s._done = true; this.badClips.add(s.item.id); return false; }
      s._retried = true;
      try { await open(at); return true; } catch (e2) { console.warn(e2); s._done = true; this.badClips.add(s.item.id); return false; }
    };
    if (!s._iter) { try { await open(); } catch (e) { if (!(await broke(e))) return; } }
    while (s._iter && s._next <= f) {
      let r;
      try { r = await s._iter.next(); } catch (e) { if (await broke(e)) continue; break; }
      s._next++; if (r.done) { s._iter = null; s._done = true; break; } if (r.value) s._fr = r.value.canvas;
    }
  }
  seg(ctx, s, lt) {
    const T = th(); ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    try {
      if (s.kind === 'intro') INTRO[T.id](this, ctx, s, lt);
      else if (s.kind === 'chapter') CHAPTER[T.id](this, ctx, s, lt);
      else if (s.kind === 'ending') ending(this, ctx, s, lt, T);
      else (FRAME[frameStyle()] || FRAME.full)(this, ctx, s, lt, this.src(s, lt));
      // 사진별 문구(시안에 없음). 옵션 타일(mini)에는 그리지 않는다.
      if (s.item && s.item.caption && this.mode !== 'mini') drawCaption(this, ctx, s.item.caption, lt, T.cf, T.cw || 400);
    } catch (e) { console.warn(e); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.W, this.H); }
    ctx.restore();
  }
  draw(t) {
    const P = this.plan; if (!P || !P.segs.length) return {};
    const { W, H } = this, { a, b, p } = this.active(t), C = this.C.getContext('2d');
    if (b) {
      this.seg(this.A.getContext('2d'), a, t - a.start); this.seg(this.B.getContext('2d'), b, t - b.start);
      const e = smooth(p); let done = false;
      if (b.tr && b.tr !== 'Fade') { const g = this.gl(), out = g && g.draw(this.A, this.B, e, b.tr); if (out) { C.drawImage(out, 0, 0, W, H); done = true; } }
      if (!done) { C.globalAlpha = 1; C.drawImage(this.A, 0, 0); C.globalAlpha = e; C.drawImage(this.B, 0, 0); C.globalAlpha = 1; }
      if (a.fx === b.fx) this.fx(C, a.fx, t, 1); else { this.fx(C, a.fx, t, 1 - e); this.fx(C, b.fx, t, e); }
    } else { this.seg(C, a, t - a.start); this.fx(C, a.fx, t, 1); }
    this.look(t);
    const k = t < 0.6 ? 1 - t / 0.6 : t > P.total - 1.2 ? (t - (P.total - 1.2)) / 1.2 : 0;
    if (k > 0) { this.ctx.fillStyle = `rgba(0,0,0,${clamp(k, 0, 1)})`; this.ctx.fillRect(0, 0, W, H); }
    return { a, b };
  }
  still(seg, lt) { const C = this.C.getContext('2d'); this.seg(C, seg, lt); this.fx(C, seg.fx, lt, 1); this.look(lt); }
  // 입자와 색감 (particles.js, looks.js)
  fx(ctx, type, t, alpha) { drawFx(this, ctx, type, t, alpha); }
  look(t) { drawLook(this, t); }
  vig() { return vigOf(this); }
  grain() { return grainOf(this); }
  tex(key) {
    if (this.bg[key]) return this.bg[key];
    const { W, H, s } = this, c = mk(W, H), x = c.getContext('2d'), r = rng(hash(key));
    if (key === 'kraft') {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#dcc7a3'); g.addColorStop(1, '#cbb088'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 2600; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(120,90,50,.07)' : 'rgba(255,250,235,.09)'; x.lineWidth = (0.6 + r()) * s; const px = r() * W, py = r() * H, a = r() * Math.PI, l = (8 + r() * 26) * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    } else if (TEX[key]) TEX[key](x, W, H, s, r); // 새 테마 배경(themes2.js)
    else {
      x.fillStyle = '#26413a'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { const px = r() * W, py = r() * H, rad = (120 + r() * 380) * s, g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      x.lineCap = 'round'; for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = (10 + r() * 40) * s; const px = r() * W, py = r() * H; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (r() - 0.5) * 300 * s, py + (r() - 0.5) * 80 * s, px + (r() - 0.5) * 500 * s, py + (r() - 0.5) * 60 * s); x.stroke(); }
      const f = H * 0.035; x.fillStyle = '#7a4f2c'; x.fillRect(0, 0, W, f); x.fillRect(0, H - f * 1.4, W, f * 1.4); x.fillRect(0, 0, f, H); x.fillRect(W - f, 0, f, H);
      x.lineCap = 'butt'; for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(40,20,5,.2)'; x.lineWidth = 1.2 * s; const yy = r() * f; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy + (r() - 0.5) * 4 * s); x.stroke(); }
      x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(f, f, W - 2 * f, 4 * s); x.fillStyle = '#5d3a1e'; x.fillRect(0, H - f * 1.4, W, f * 0.35);
      x.fillStyle = '#f2efe6'; x.fillRect(W * 0.7, H - f * 1.62, W * 0.05, f * 0.28); x.fillStyle = '#ffd84d'; x.fillRect(W * 0.78, H - f * 1.6, W * 0.035, f * 0.25);
    }
    return (this.bg[key] = c);
  }
}
