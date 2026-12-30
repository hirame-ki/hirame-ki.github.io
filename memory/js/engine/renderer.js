// 렌더러 (PRD 5장, 8.5): 장면 그리기와 비트맵 캐시. 시안의 class Renderer 를 이름과 동작 그대로 옮겼다.
// 입자(fx)와 색감(look, vig, grain)은 particles.js, looks.js 로 나눴다. 메서드 이름과 동작은 그대로다.
// 미리보기 모드에서 쓰는 videoEl, syncVideo, requestRedraw 는 무대(ui/stage.js)에 있다.
// 시안에 없는 것(12-11, 그림은 같다): warm(전환 셰이더 미리 컴파일), prepare 의 다음 사진 미리 읽기, dispose 뒤 늦게 읽힌 사진 닫기(dead).
// pull 의 영상 읽기 실패 다루기(12-11 사용자 휴대폰의 네이버 앱에서 'EncodingError: Decoding error.'로 만들기가 통째로 멈춤):
// 영상 디코더가 도중에 멈추면 그 자리부터 한 번 다시 열어 보고, 또 멈추면 그 영상만 마지막으로 읽은 장면(없으면 썸네일)으로 두고
// badClips 에 적는다. 읽기가 멈추지 않으면 그림은 시안과 같다.
// 12-29(사용자 요청, PRD F1-23): 사진·영상마다 테마나 전체 화면을 따로 정할 수 있어 장면을 그 테마로 그린다(on). 색감이 다른 장면이 이어지면 전환 동안 섞는다(look).
// 12-27(사용자 보고: 6분 영상 만들기가 실패하고, 다시 만들어도 곧 실패): 만들 때 원본 사진을 한 장씩 펼치고(load 의 turn), 다 쓴 캔버스를 바로 비운다(wipe). 그림은 같다.
import { clamp, smooth, rng, hash, mk, mb, toast, wipe } from '../util.js';
import { lightBitmap } from '../media/light.js';
import { th, frameStyle, lookOf, sceneOf, sceneNow, withScene } from '../state.js';
import { asSrc, caption as drawCaption } from './draw.js';
import { INTRO, CHAPTER, ending, FRAME, TEX, midF } from './themes.js';
import { GLT } from './gl.js';
import { fx as drawFx } from './particles.js';
import { look as drawLook, vig as vigOf, grain as grainOf } from './looks.js';
import { videoEl, syncVideo, requestRedraw } from '../ui/stage.js';

// 그래픽 프로세스가 죽었다 살아나면(화면이 하얗게 번쩍임) 캔버스와 WebGL 이 모두 지워진다. 렌더러가 보관해 둔 그림(테마 배경, 비네트, 필름 입자)과
// WebGL 을 버려서 다음 장면에서 새로 만들게 한다(ui/recover.js 가 부른다, PRD 8.5). 시안에 없다.
const LIVE = new Set();
// 그래픽이 끊긴 횟수. 영상을 만드는 동안 이 값이 바뀌면 그 사이의 프레임이 빈 그림일 수 있으므로 만들기를 멈춘다(export.js).
let LOST = 0;
export const gfxLost = () => LOST;
export function markGfxLost() { LOST++; }
export function resetRenderers() { for (const R of LIVE) R.regfx(); }
export { wipe };
export class Renderer {
  constructor(W, H, mode, canvas) {
    LIVE.add(this);
    Object.assign(this, { W, H, mode, s: W / 1920, hint: 0, tick: 0, plan: null, lk: 'none' });
    this.out = canvas || mk(W, H); this.out.width = W; this.out.height = H; this.ctx = this.out.getContext('2d');
    this.A = mk(W, H); this.B = mk(W, H); this.C = mk(W, H);
    this.cache = new Map(); this.pending = new Map(); this.maxCache = mode === 'export' ? 8 : 14; this.failed = new Set(); this.badClips = new Set(); this.bg = {}; this.glt = undefined; this.iters = new Set();
  }
  regfx() { this.bg = {}; this._vig = null; this._gr = null; if (this.glt) clearTimeout(this.glt.warmT); this.glt = undefined; if (this.mode === 'preview' && this.plan) this.warm(this.plan); }
  gl() { if (this.glt && this.glt.gl.isContextLost()) { clearTimeout(this.glt.warmT); this.glt = undefined; } if (this.glt === undefined) { try { this.glt = new GLT(this.W, this.H); } catch (e) { console.warn('WebGL을 쓸 수 없어 기본 전환으로 바꿔요', e); this.glt = null; } } return this.glt; }
  // 이 계획이 쓰는 전환 셰이더를 미리 컴파일해 둔다(gl.js warm). 미리보기가 계획을 새로 세울 때마다 부른다.
  warm(P) { const g = this.gl(); if (g) g.warm([...new Set(P.segs.map((s) => s.tr).filter((n) => n && n !== 'Fade'))]); }
  // 읽어 둔 원본 사진을 비운다. 다음에 그릴 때 다시 읽는다. 아직 읽는 중인 사진은 다 읽히면 버린다(gen).
  empty() { this.gen = (this.gen || 0) + 1; for (const v of this.cache.values()) if (v.bmp.close) v.bmp.close(); this.cache.clear(); }
  // 한동안 그리지 않는다(사진 넣기 단계, 12-30): 읽어 둔 사진과 테마 배경을 비운다. 다시 그릴 때 새로 만든다.
  rest() { this.empty(); for (const c of Object.values(this.bg)) wipe(c); this.bg = {}; }
  dispose() {
    this.dead = true; LIVE.delete(this); this.empty();
    for (const s of [...this.iters]) this.endClip(s);
    if (this.glt) clearTimeout(this.glt.warmT);
    const gl = this.glt && this.glt.gl, ext = gl && gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
    for (const c of [this.out, this.A, this.B, this.C, this._vig, this.D, this.glt && this.glt.c, ...(this._gr || []), ...Object.values(this.bg)]) wipe(c);
  }
  // 영상 클립 하나를 다 썼다: 디코더를 닫고 프레임을 받던 캔버스를 비운다.
  endClip(s) { if (s._iter && s._iter.return) s._iter.return(); s._iter = null; s._fr = null; for (const c of s._cv || []) wipe(c); s._cv = null; this.iters.delete(s); }
  // '화면 가득'인 세로 사진은 너비를 화면에 맞추므로 그만큼 크게 읽는다.
  needW(it) { if (it.aspect < 1.3 && sceneOf(it) === 'fill') return Math.round(this.W * 1.1); return Math.round(it.aspect >= 1.3 ? this.W * 1.25 : this.H * 1.2 * it.aspect); }
  img(it) { if (it.sample) return it.src; if (this.failed.has(it.id)) return null; const c = this.cache.get(it.id); if (c) { c.u = ++this.tick; if (!this.fits(c, it)) this.load(it); return c.bmp; } this.load(it); return null; }
  // 읽어 둔 사진이 지금 모습에 쓸 만큼 큰가(모습을 '화면 가득'으로 바꾸면 더 크게 다시 읽는다)
  fits(c, it) { return !!c && c.w >= Math.min(4096, this.needW(it)); }
  load(it) {
    if (!it || it.sample || it.type !== 'photo' || this.fits(this.cache.get(it.id), it) || this.failed.has(it.id)) return Promise.resolve();
    if (this.pending.has(it.id)) return this.pending.get(it.id);
    // 만들 때는 앞 사진을 다 펼친 뒤에 다음 사진을 펼친다(12-27). createImageBitmap 은 줄여 달라고 해도 원본 크기로 한 번 펼치므로
    // (1,200만 화소는 48MB, 5,000만 화소는 200MB) 여러 장을 같이 읽으면 그만큼이 한꺼번에 든다.
    const turn = this.mode === 'export' ? this.lane : null, gen = this.gen;
    const p = (async () => {
      if (turn) { await turn; if (this.dead) return; }
      const w = clamp(this.needW(it), 64, 4096); let bmp;
      // 미리보기와 타일은 사파리에서 줄여서 한 장씩 읽는다(media/light.js, 12-30)
      try { bmp = await (this.mode === 'export' ? createImageBitmap(it.blob, { resizeWidth: w, resizeQuality: 'high' }) : lightBitmap(it.blob, w, 'high')); } catch (e) { bmp = await createImageBitmap(it.blob); }
      if (this.dead || gen !== this.gen) { if (bmp.close) bmp.close(); return; }
      const old = this.cache.get(it.id); if (old && old.bmp.close) old.bmp.close();
      this.cache.set(it.id, { bmp, w, u: ++this.tick });
      while (this.cache.size > this.maxCache) { let lk = null, lu = Infinity; for (const [k, v] of this.cache) if (v.u < lu) { lu = v.u; lk = k; } const v = this.cache.get(lk); if (v.bmp.close) v.bmp.close(); this.cache.delete(lk); }
    })().catch((e) => {
      // 넣은 뒤에 파일이 사라졌거나(USB 뽑음, 폴더 옮김) 읽을 수 없다. 프레임마다 다시 읽지 않게 적어 두고 썸네일로 그린다(12-11 검토).
      console.warn('사진을 읽지 못했어요', it.name, e); this.failed.add(it.id);
      if (this.mode === 'preview' && !this.warned) { this.warned = true; toast('사진 파일을 다시 읽지 못했어요. 사진이 있던 USB나 폴더가 그대로 있는지 확인해 주세요.', 5000); }
    }).finally(() => { this.pending.delete(it.id); if (this.mode === 'preview') requestRedraw(); });
    this.pending.set(it.id, p); this.lane = p; return p;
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
    for (const s of b ? [a, b] : [a]) {
      if (s.kind === 'photo') await this.load(s.item); else if (s.kind === 'video') await this.pull(s, f, fps);
      // 오프닝과 챕터가 크게 보이는 대표 사진(첫 사진, 그 달의 첫 사진)도 원본으로 읽어 둔다(12-12 새 테마). 별자리 테마의 오프닝은 둘째 사진을 크게 보인다.
      else for (const h of s.kind === 'intro' ? segs.filter((x) => x.item).slice(0, 2).map((x) => x.item) : s.kind === 'chapter' ? (s.items || []).slice(0, 1) : []) await this.load(h);
    }
    for (const s of this.iters) if (s !== a && s !== b && f >= s._f1 - 1) this.endClip(s);
  }
  async pull(s, f, fps) {
    if (s._done) return;
    // open(from): from 번째 프레임부터 읽는 디코더를 연다. 처음에는 from 이 없어 첫 프레임(_f0)부터다.
    const open = async (from) => {
      const MB = await mb(), it = s.item;
      s._f0 = Math.ceil(s.start * fps - 1e-6); s._f1 = Math.ceil((s.start + s.dur) * fps - 1e-6);
      const k0 = from === undefined ? s._f0 : from;
      const ts = []; for (let k = k0; k < s._f1; k++) ts.push(Math.max(0, s.clipStart + k / fps - s.start));
      const dw = it.vw || 1280, dh = it.vh || 720, sc = it.aspect >= 1.3 || sceneOf(it) === 'fill' ? Math.max(this.W / dw, this.H / dh) : this.H / dh;
      const sink = new MB.CanvasSink(it.vt, { width: Math.max(2, Math.round((dw * sc) / 2) * 2), height: Math.max(2, Math.round((dh * sc) / 2) * 2), fit: 'fill', poolSize: 3 });
      s._iter = sink.canvasesAtTimestamps(ts); s._next = k0; this.iters.add(s);
    };
    // 읽기가 멈추면 그 자리부터 한 번 다시 열고, 또 멈추면 이 영상은 지금까지 읽은 장면으로 둔다(만들기를 멈추지 않는다).
    const broke = async (e) => {
      console.warn('영상을 읽다가 멈췄어요', s.item && s.item.name, e);
      const at = s._next === undefined ? s._f0 : s._next;
      if (s._iter && s._iter.return) { try { s._iter.return().catch(() => {}); } catch (e2) { /* 이미 닫힘 */ } }
      s._iter = null;
      if (this.dead) { s._done = true; return false; } // 만들기가 이미 멈췄다. 디코더를 다시 열면 닫을 사람이 없다
      if (s._retried) { s._done = true; this.badClips.add(s.item.id); return false; }
      s._retried = true;
      try { await open(at); return true; } catch (e2) { console.warn(e2); s._done = true; this.badClips.add(s.item.id); return false; }
    };
    if (!s._iter) { try { await open(); } catch (e) { if (!(await broke(e))) return; } }
    while (s._iter && s._next <= f) {
      let r;
      try { r = await s._iter.next(); } catch (e) { if (await broke(e)) continue; break; }
      s._next++; if (r.done) { s._iter = null; s._done = true; break; } if (r.value) { s._fr = r.value.canvas; (s._cv = s._cv || new Set()).add(s._fr); }
    }
  }
  // 그 장면의 모습(따로 정한 테마나 전체 화면)으로 fn 을 부른다. 정하지 않은 장면은 전체 설정 그대로다.
  on(s, fn) { return withScene(s && sceneOf(s.item), fn); }
  seg(ctx, s, lt) { this.on(s, () => this.paint(ctx, s, lt)); }
  paint(ctx, s, lt) {
    const T = th(), cf = midF(T.cf); this.cap = cf.fam ? { fam: cf.fam, wt: cf.wt } : { fam: T.cf, wt: T.cw || 400 }; ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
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
      const same = sceneOf(a.item) === sceneOf(b.item);
      if (a.fx === b.fx && same) this.on(a, () => this.fx(C, a.fx, t, 1)); else { this.on(a, () => this.fx(C, a.fx, t, 1 - e)); this.on(b, () => this.fx(C, b.fx, t, e)); }
      if (same) this.on(a, () => this.look(t)); else this.lookMix(t, a, b, e);
    } else { this.seg(C, a, t - a.start); this.on(a, () => { this.fx(C, a.fx, t, 1); this.look(t); }); }
    const k = t < 0.6 ? 1 - t / 0.6 : t > P.total - 1.2 ? (t - (P.total - 1.2)) / 1.2 : 0;
    if (k > 0) { this.ctx.fillStyle = `rgba(0,0,0,${clamp(k, 0, 1)})`; this.ctx.fillRect(0, 0, W, H); }
    return { a, b };
  }
  still(seg, lt) { const C = this.C.getContext('2d'); this.seg(C, seg, lt); this.on(seg, () => { this.fx(C, seg.fx, lt, 1); this.look(lt); }); }
  // 입자와 색감 (particles.js, looks.js)
  fx(ctx, type, t, alpha) { drawFx(this, ctx, type, t, alpha); }
  // 테마를 따로 정한 장면은 그 테마의 색감을 쓴다. 3단계에서 색감을 직접 골랐으면 모든 장면이 그 색감이다(lookOf).
  lkNow() { return sceneNow() ? lookOf() : this.lk; }
  look(t) { drawLook(this, t, this.lkNow()); }
  // 모습이 다른 두 장면 사이의 전환: 앞 장면의 색감으로 그린 것 위에 뒤 장면의 색감으로 그린 것을 진행(e)만큼 겹친다. 색감이 같으면 한 번만 그린다.
  lookMix(t, a, b, e) {
    const kind = () => this.lkNow() + (th().flat ? '·flat' : '');
    this.on(a, () => this.look(t));
    if (this.on(a, kind) === this.on(b, kind)) return;
    const D = this.D || (this.D = mk(this.W, this.H));
    this.on(b, () => drawLook(this, t, this.lkNow(), D.getContext('2d')));
    this.ctx.save(); this.ctx.globalAlpha = e; this.ctx.drawImage(D, 0, 0); this.ctx.restore();
  }
  vig() { return vigOf(this); }
  grain() { return grainOf(this); }
  tex(key) {
    if (this.bg[key]) return this.bg[key];
    const { W, H, s } = this, c = mk(W, H), x = c.getContext('2d'), r = rng(hash(key));
    if (TEX[key]) TEX[key](x, W, H, s, r); // 테마 배경(themes2.js)
    else { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
    return (this.bg[key] = c);
  }
}
