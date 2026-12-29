// 영상 쓸 부분 고르기 (PRD F1-15, 12-10 사용자 요청: 앞부분이 아닌 특정 부분을 골라 넣기)
// - 영상 칸을 두 번 누르거나, 칸 왼쪽 위 영상 표시를 누르거나, Enter 메뉴의 '쓸 부분 고르기'로 연다.
// - 필름 띠 막대에서 밝은 칸을 끌어 옮기고, 양 끝 손잡이나 길이 칸의 숫자로 길이를 바꾼다(2초부터 영상 끝까지. 12-29 사용자 요청으로 12초 제한을 없앴다). [영상 전체]는 처음부터 끝까지다. 막대의 다른 곳을 누르면 칸이 그리로 간다.
//   키보드: 화살표 0.1초, Shift+화살표 1초, PageUp·PageDown 10초, Home·End 끝까지.
// - [미리 보기]는 고른 부분만 소리와 함께 틀고 끝에서 멈춘다. 끄는 동안에는 손잡이 자리 장면을 보여 준다.
// - 파일은 바꾸지 않고 it.clip = { start, end }(초)만 정한다. 처음부터 '클립 최대 길이'와 같으면 null(기본값)로 둔다.
import { mb, clamp, SOFT } from '../util.js';
import { S, CLIP_MIN } from '../state.js';
import { icon } from './icons.js';
import { ownFields } from './own.js';

const STEP = 0.1, BIG = 1, PAGE = 10;
const r1 = (t) => Math.round(t * 10) / 10;
const f1 = (t) => Math.floor(t * 10 + 1e-6) / 10;
export const fmtT = (t) => { t = Math.max(0, r1(t)); const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(1).padStart(4, '0')}`; };
export const lenText = (s) => `${+(+s).toFixed(1)}초`;
// 고르지 않았을 때 쓰는 부분: 처음부터 '클립 최대 길이'(PRD 8장 표)
export const defRange = (it) => ({ s: 0, e: f1(Math.min(S.opt.csec, it.dur)) });

let cur = null;
// 사진 다듬기·사진 정리 창(photo.js, tidy.js, class 'side')이 열려 있을 때도 참이다. 뒤쪽 화면의 되돌리기·끌어 놓기를 막는 데 쓴다.
export const clipIsOpen = () => !!cur || !!document.querySelector('dialog.side[open]');

// 영상 한 장면을 썸네일(가로 360)로 만든다. 불러올 때(importVideo)와 같은 방법이다.
export async function thumbAt(it, t) {
  if (!it.vt) return null;
  const MB = await mb(), w = await new MB.CanvasSink(it.vt, { width: 360 }).getCanvas(clamp(t, 0, Math.max(0, it.dur - 0.05)));
  return w ? createImageBitmap(w.canvas) : null;
}

export function openClip(it, { onApply = null, onClose = null } = {}) {
  if (cur) cur.close();
  if (!it || it.type !== 'video' || it.bad || !(it.dur > 0)) return false;
  const d = it.dur, D = f1(d), minL = Math.min(CLIP_MIN, D), maxL = D, def = defRange(it);
  const st = it.clip ? { s: r1(it.clip.start), e: r1(it.clip.end) } : { ...def };
  st.s = clamp(st.s, 0, Math.max(0, D - minL));
  st.e = clamp(st.e, st.s + minL, f1(Math.min(d, st.s + maxL)));

  const dlg = document.createElement('dialog');
  dlg.className = 'clipdlg';
  dlg.setAttribute('aria-labelledby', 'clipTitle');
  dlg.setAttribute('aria-describedby', 'clipHelp');
  dlg.innerHTML = `
    <div class="clip-head">
      <div class="clip-heading"><h2 class="clip-title" id="clipTitle">쓸 부분 고르기</h2><p class="clip-file"></p></div>
      <button type="button" class="btn ghost clip-x" data-act="cancel" aria-label="닫기">${icon('close', { size: 20 })}</button>
    </div>
    <div class="clip-view"><video playsinline preload="auto"></video><p class="clip-err" hidden>이 영상은 여기서 미리 볼 수 없어요. 막대로 고를 수는 있어요.</p></div>
    <div class="clip-bar">
      <button type="button" class="btn ghost" data-act="play"><span class="clip-pi"></span><span class="clip-pt"></span></button>
      <p class="clip-range" aria-live="polite"></p>
      <div class="own-num clip-len"><label for="clipLen">길이</label><input type="number" id="clipLen" inputmode="decimal" step="0.5"><span aria-hidden="true">초</span></div>
      <button type="button" class="fchip" data-act="all">영상 전체</button>
    </div>
    <div class="clip-track">
      <canvas class="clip-strip" aria-hidden="true"></canvas>
      <div class="clip-shade l" aria-hidden="true"></div>
      <div class="clip-shade r" aria-hidden="true"></div>
      <div class="clip-win" role="slider" tabindex="0" aria-label="쓸 부분 위치" aria-orientation="horizontal"></div>
      <div class="clip-h l" role="slider" tabindex="0" aria-label="시작" aria-orientation="horizontal"></div>
      <div class="clip-h r" role="slider" tabindex="0" aria-label="끝" aria-orientation="horizontal"></div>
      <div class="clip-ph" aria-hidden="true" hidden></div>
    </div>
    <div class="clip-scale" aria-hidden="true"><span>0:00</span><span class="clip-total"></span></div>
    <p class="clip-help" id="clipHelp"></p>
    <div class="clip-foot">
      <button type="button" class="btn ghost" data-act="reset"></button>
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn primary" data-act="apply">적용</button>
    </div>`;
  const q = (s) => dlg.querySelector(s);
  const video = q('video'), track = q('.clip-track'), strip = q('.clip-strip'), win = q('.clip-win'), hl = q('.clip-h.l'), hr = q('.clip-h.r');
  const shL = q('.clip-shade.l'), shR = q('.clip-shade.r'), ph = q('.clip-ph'), range = q('.clip-range'), playBtn = q('[data-act="play"]');
  q('.clip-file').textContent = `${it.name} · 전체 ${fmtT(d).replace(/\.\d$/, '')}`;
  q('.clip-total').textContent = fmtT(d).replace(/\.\d$/, '');
  q('[data-act="reset"]').textContent = `처음 ${lenText(def.e)}로`;
  const help = q('.clip-help');
  if (D <= CLIP_MIN) help.textContent = '영상이 짧아서 전부 써요.';
  else { // '(2초~20초)'는 한 줄에 붙여 쓴다
    const nb = document.createElement('span');
    nb.className = 'nowrap';
    nb.textContent = `(${lenText(minL)}~${lenText(maxL)})`;
    help.append('밝은 칸을 끌어 쓸 부분으로 옮기고, 양 끝을 끌어 길이를 바꿔요', nb, '. 막대의 다른 곳을 누르면 그리로 가요.');
  }

  /* ---- 칸 그리기 ---- */
  const lenIn = q('#clipLen'), own = ownFields([it]);
  lenIn.min = String(minL); lenIn.max = String(maxL); lenIn.disabled = D <= CLIP_MIN;
  q('.clip-foot').before(own.el);
  const pct = (t) => (t / d) * 100 + '%';
  function paint() {
    const len = r1(st.e - st.s);
    win.style.left = pct(st.s);
    win.style.width = ((st.e - st.s) / d) * 100 + '%';
    hl.style.left = pct(st.s);
    hr.style.left = pct(st.e);
    shL.style.width = pct(st.s);
    shR.style.left = pct(st.e);
    if (document.activeElement !== lenIn) lenIn.value = String(len);
    q('[data-act="all"]').setAttribute('aria-pressed', String(st.s < 0.05 && st.e > D - 0.05));
    range.innerHTML = `<b>${fmtT(st.s)} ~ ${fmtT(st.e)}</b> · ${lenText(len)}`;
    const set = (el, min, max, now, text) => { el.setAttribute('aria-valuemin', String(r1(min))); el.setAttribute('aria-valuemax', String(r1(max))); el.setAttribute('aria-valuenow', String(r1(now))); el.setAttribute('aria-valuetext', text); };
    set(win, 0, Math.max(0, D - len), st.s, `${fmtT(st.s)}부터 ${lenText(len)}`);
    set(hl, Math.max(0, st.e - maxL), st.e - minL, st.s, `시작 ${fmtT(st.s)}, ${lenText(len)}`);
    set(hr, st.s + minL, f1(Math.min(d, st.s + maxL)), st.e, `끝 ${fmtT(st.e)}, ${lenText(len)}`);
  }
  const setStart = (t) => { st.s = r1(clamp(t, Math.max(0, st.e - maxL), st.e - minL)); paint(); };
  const setEnd = (t) => { st.e = r1(clamp(t, st.s + minL, f1(Math.min(d, st.s + maxL)))); paint(); };
  const moveWin = (t) => { const len = r1(st.e - st.s); st.s = r1(clamp(t, 0, Math.max(0, f1(d - len)))); st.e = r1(st.s + len); paint(); };

  /* ---- 미리 보기 ---- */
  const url = URL.createObjectURL(it.file);
  let want = null, playing = false, rid = 0, closed = false;
  video.src = url;
  const phAt = (t) => { ph.hidden = false; ph.style.left = pct(clamp(t, 0, d)); };
  function seekTo(t) {
    want = t;
    if (video.readyState >= 1 && !video.seeking) { video.currentTime = want; want = null; }
  }
  video.addEventListener('loadedmetadata', () => { if (want == null) want = st.s; seekTo(want); });
  video.addEventListener('seeked', () => { if (want != null) { const t = want; want = null; video.currentTime = t; } else if (!playing) phAt(video.currentTime); });
  video.addEventListener('error', () => { q('.clip-err').hidden = false; playBtn.disabled = true; });
  // 손잡이를 끄는 동안 보여 줄 장면: 끝 손잡이는 고른 부분의 마지막 장면
  const showFrame = (which) => { const t = which === 'r' ? Math.max(st.s, st.e - 0.05) : st.s; phAt(t); seekTo(t); };
  function setPlayBtn(on) {
    q('.clip-pi').innerHTML = icon(on ? 'pause' : 'play', { size: 20 });
    q('.clip-pt').textContent = on ? '멈춤' : '미리 보기';
    playBtn.setAttribute('aria-pressed', String(on));
  }
  const cancelTick = () => { if (!rid) return; if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(rid); else cancelAnimationFrame(rid); rid = 0; };
  const loop = () => { rid = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick); };
  function tick() {
    rid = 0;
    if (!playing) return;
    const t = video.currentTime;
    phAt(t);
    if (t >= st.e - 0.03) { stop(true); return; }
    loop();
  }
  function stop(atEnd) {
    playing = false;
    cancelTick();
    if (!video.paused) video.pause();
    setPlayBtn(false);
    if (atEnd) seekTo(st.s);
  }
  function play() {
    if (playing) { stop(false); return; }
    playing = true;
    setPlayBtn(true);
    want = null;
    video.currentTime = st.s;
    const p = video.play();
    if (p && p.catch) p.catch(() => { if (playing) stop(false); });
    loop();
  }
  video.addEventListener('timeupdate', () => { if (playing && video.currentTime >= st.e - 0.03) stop(true); });
  video.addEventListener('ended', () => { if (playing) stop(true); });
  video.addEventListener('pause', () => { if (playing) stop(false); });

  /* ---- 필름 띠 ---- */
  async function drawStrip() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.max(1, Math.round(strip.clientWidth * dpr)), H = Math.max(1, Math.round(strip.clientHeight * dpr));
    strip.width = W;
    strip.height = H;
    const g = strip.getContext('2d', SOFT);
    g.fillStyle = '#2B2F36';
    g.fillRect(0, 0, W, H);
    if (!it.vt) return;
    const n = Math.max(1, Math.ceil(W / Math.max(8, H * (it.aspect || 16 / 9)))), fw = Math.ceil(W / n);
    const ts = Array.from({ length: n }, (_, k) => Math.min(d - 0.05, ((k + 0.5) / n) * d));
    try {
      const MB = await mb(), sink = new MB.CanvasSink(it.vt, { width: fw, height: H, fit: 'cover' });
      let k = 0;
      for await (const w of sink.canvasesAtTimestamps(ts)) {
        if (closed || strip.width !== W) break;
        if (w) g.drawImage(w.canvas, Math.round((k * W) / n), 0, fw, H);
        k++;
      }
      if (!closed) strip.dataset.ready = String(k);
    } catch (er) { console.warn(er); }
  }
  let rt = 0;
  const onResize = () => { clearTimeout(rt); rt = setTimeout(drawStrip, 150); };

  /* ---- 끌기 ---- */
  let drag = null;
  const timeAt = (x) => { const r = strip.getBoundingClientRect(); return (clamp((x - r.left) / r.width, 0, 1)) * d; };
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const h = e.target.closest('.clip-h'), onWin = e.target.closest('.clip-win'), t = timeAt(e.clientX);
    stop(false);
    let mode = 'w', off = t - st.s;
    if (h) mode = h === hl ? 'l' : 'r';
    else if (!onWin) { off = (st.e - st.s) / 2; moveWin(t - off); } // 막대의 다른 곳: 칸 가운데가 그 자리로
    drag = { mode, off, pid: e.pointerId };
    try { track.setPointerCapture(e.pointerId); } catch (er) { /* 이미 끝남 */ }
    (h || win).focus({ preventScroll: true });
    track.classList.add('dragging');
    e.preventDefault();
    showFrame(mode);
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const t = timeAt(e.clientX);
    if (drag.mode === 'l') setStart(t);
    else if (drag.mode === 'r') setEnd(t);
    else moveWin(t - drag.off);
    showFrame(drag.mode);
  });
  const endDrag = (e) => { if (!drag || e.pointerId !== drag.pid) return; drag = null; track.classList.remove('dragging'); };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  /* ---- 키보드 ---- */
  function sliderKey(e, which) {
    const k = e.key, step = e.shiftKey ? BIG : STEP;
    let dv = null, abs = null;
    if (k === 'ArrowRight' || k === 'ArrowUp') dv = step;
    else if (k === 'ArrowLeft' || k === 'ArrowDown') dv = -step;
    else if (k === 'PageUp') dv = PAGE;
    else if (k === 'PageDown') dv = -PAGE;
    else if (k === 'Home') abs = -Infinity;
    else if (k === 'End') abs = Infinity;
    else return;
    e.preventDefault();
    e.stopPropagation();
    stop(false);
    if (which === 'l') setStart(abs ?? st.s + dv);
    else if (which === 'r') setEnd(abs ?? st.e + dv);
    else moveWin(abs ?? st.s + dv);
    showFrame(which);
  }
  win.addEventListener('keydown', (e) => sliderKey(e, 'w'));
  hl.addEventListener('keydown', (e) => sliderKey(e, 'l'));
  hr.addEventListener('keydown', (e) => sliderKey(e, 'r'));
  // 창 안의 키는 뒤쪽 화면(단계 넘기기, 되돌리기)으로 가지 않게 한다.
  dlg.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });

  // 길이를 숫자로: 시작은 그대로 두고 끝을 옮긴다. 영상 끝을 넘으면 시작을 당긴다.
  const setLen = (v) => { const len = clamp(r1(v), minL, maxL); st.e = f1(Math.min(d, st.s + len)); st.s = r1(Math.max(0, st.e - len)); paint(); };
  lenIn.addEventListener('input', () => { const v = parseFloat(lenIn.value); if (v >= minL) { stop(false); setLen(v); showFrame('r'); } });
  lenIn.addEventListener('blur', () => { lenIn.value = String(r1(st.e - st.s)); });
  lenIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });

  /* ---- 단추, 닫기 ---- */
  function close() {
    if (closed) return;
    closed = true;
    cur = null;
    own.dispose();
    stop(false);
    removeEventListener('resize', onResize);
    clearTimeout(rt);
    try { video.removeAttribute('src'); video.load(); } catch (er) { /* 이미 닫힘 */ }
    URL.revokeObjectURL(url);
    if (dlg.open) dlg.close();
    dlg.remove();
    if (onClose) onClose();
  }
  async function apply() {
    const next = Math.abs(st.s - def.s) < 0.05 && Math.abs(st.e - def.e) < 0.05 ? null : { start: st.s, end: st.e };
    const prev = it.clip || null;
    const same = next ? !!prev && Math.abs(prev.start - next.start) < 0.05 && Math.abs(prev.end - next.end) < 0.05 : !prev;
    const more = own.value();
    close();
    if (!onApply || (same && !Object.keys(more).length)) return;
    let thumb = null;
    if (!same) try { thumb = await thumbAt(it, next ? next.start + Math.min(0.6, (next.end - next.start) * 0.3) : Math.min(0.6, d * 0.3)); } catch (er) { console.warn(er); }
    onApply(same ? undefined : next, thumb, more);
  }
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'play') play();
    else if (a === 'reset') { stop(false); st.s = def.s; st.e = def.e; paint(); showFrame('l'); }
    else if (a === 'all') { stop(false); st.s = 0; st.e = D; paint(); showFrame('l'); }
    else if (a === 'cancel') close();
    else if (a === 'apply') apply();
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  cur = { close, it };
  setPlayBtn(false);
  paint();
  document.body.append(dlg);
  dlg.showModal();
  own.shown();
  win.focus({ preventScroll: true });
  phAt(st.s);
  drawStrip();
  addEventListener('resize', onResize);
  return true;
}
