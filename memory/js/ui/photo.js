// 사진 다듬기 (PRD F1-17, 12-11 사용자 요청): 사진마다 한 줄 문구와 '가장 중요한 곳'(중심)을 정한다.
// - 12-29 사용자 요청으로 이 사진만의 시간과 모습(테마·전체 화면)도 여기서 정한다(own.js, PRD F1-23).
// - 사진 칸을 두 번 누르거나 Enter 메뉴의 '문구·시간·모습 정하기'로, 미리보기에서는 재생 막대의 연필 단추로 연다(영상은 '쓸 부분 고르기' 창이 열린다, clip.js).
// - 문구는 그 사진이 나오는 동안 화면 아래에 자막처럼 나온다(engine/draw.js caption). 문구가 있으면 날짜 글은 그리지 않는다.
// - 중심은 사진을 한 번 눌러 정한다. 사진이 프레임에 맞게 잘리거나 천천히 확대될 때 그곳이 가운데로 온다(engine/draw.js cover).
//   브라우저에 얼굴 찾기(FaceDetector)가 있으면 불러올 때 자동으로 잡아 두고(media/import.js), 여기서 고칠 수 있다.
// - 파일은 바꾸지 않고 it.caption(글), it.focus({ x, y }, 0~1)만 정한다. 저장하지 않는다.
import { clamp, SOFT } from '../util.js';
import { lightBitmap } from '../media/light.js';
import { icon } from './icons.js';
import { ownFields } from './own.js';

export const CAP_MAX = 24;
const r3 = (v) => Math.round(v * 1000) / 1000;
let cur = null;
export const photoIsOpen = () => !!cur;

export function openPhoto(it, { onApply = null, onClose = null } = {}) {
  if (cur) cur.close();
  if (!it || it.type !== 'photo' || it.bad) return false;
  const st = { f: it.focus ? { x: it.focus.x, y: it.focus.y } : null };
  const dlg = document.createElement('dialog');
  dlg.className = 'clipdlg photodlg side';
  dlg.setAttribute('aria-labelledby', 'photoTitle');
  dlg.innerHTML = `
    <div class="clip-head">
      <div class="clip-heading"><h2 class="clip-title" id="photoTitle">사진 다듬기</h2><p class="clip-file"></p></div>
      <button type="button" class="btn ghost clip-x" data-act="cancel" aria-label="닫기">${icon('close', { size: 20 })}</button>
    </div>
    <div class="photo-cols">
    <div class="photo-left">
    <div class="photo-stage">
      <div class="photo-pick" tabindex="0" role="slider" aria-label="가장 중요한 곳" aria-describedby="photoHelp" aria-valuemin="0" aria-valuemax="100">
        <canvas></canvas><span class="photo-pt" hidden></span>
      </div>
    </div>
    <p class="clip-help" id="photoHelp">얼굴처럼 꼭 보여야 하는 곳을 한 번 눌러 주세요. 사진이 프레임에 맞게 잘리거나 천천히 확대될 때 그곳이 가운데로 와요. 화살표 키로도 옮길 수 있어요.</p>
    <p class="photo-state" aria-live="polite"></p>
    </div>
    <div class="photo-right">
    <div class="field">
      <div class="slider-top"><label class="field-label" for="photoCap">한 줄 문구</label><output class="photo-count" for="photoCap"></output></div>
      <input type="text" id="photoCap" maxlength="${CAP_MAX}" placeholder="예: 체육대회 계주 1등!" autocomplete="off">
      <p class="hint small">이 사진이 나오는 동안 화면 아래에 자막처럼 나와요. 비워 두면 찍은 날짜가 나와요.</p>
    </div>
    </div>
    </div>
    <div class="clip-foot">
      <button type="button" class="btn ghost" data-act="reset">중심 지우기</button>
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn primary" data-act="apply">적용</button>
    </div>`;
  const q = (s) => dlg.querySelector(s), pick = q('.photo-pick'), cv = q('canvas'), pt = q('.photo-pt'), cap = q('#photoCap'), state = q('.photo-state');
  q('.clip-file').textContent = it.name;
  cap.value = it.caption || '';
  let closed = false, big = null;
  // 시간은 문구 아래(넓은 화면에서는 오른쪽 단), 모습은 창 너비 전체에 둔다
  const own = ownFields([it], { onEnter: () => apply() }), time = own.el.querySelector('.own-time');
  q('.photo-right').append(time);
  q('.clip-foot').before(own.el);

  // 처음에는 썸네일을 그리고, 큰 그림이 읽히면 바꿔 그린다.
  function show(img) {
    cv.width = img.width; cv.height = img.height;
    cv.getContext('2d', SOFT).drawImage(img, 0, 0);
  }
  if (it.thumb) show(it.thumb);
  if (it.blob) lightBitmap(it.blob, 960, 'medium').then((b) => { if (closed) { b.close(); return; } big = b; show(b); }, () => {});

  function paint() {
    const f = st.f;
    pt.hidden = !f;
    if (f) { pt.style.left = f.x * 100 + '%'; pt.style.top = f.y * 100 + '%'; }
    pick.setAttribute('aria-valuenow', String(Math.round((f ? f.x : 0.5) * 100)));
    pick.setAttribute('aria-valuetext', f ? `왼쪽에서 ${Math.round(f.x * 100)}%, 위에서 ${Math.round(f.y * 100)}%` : '정하지 않음');
    state.textContent = f ? (it.focus && it.focus.auto && f.x === it.focus.x && f.y === it.focus.y ? '얼굴을 찾아 중심을 잡아 두었어요. 다른 곳을 누르면 바뀌어요.' : '중심을 정했어요.') : '중심을 정하지 않았어요. 사진 가운데를 기준으로 잘라요.';
    q('[data-act="reset"]').disabled = !f;
    q('.photo-count').textContent = `${cap.value.length}/${CAP_MAX}`;
  }
  const setAt = (x, y) => { st.f = { x: r3(clamp(x, 0, 1)), y: r3(clamp(y, 0, 1)) }; paint(); };
  let down = false;
  const at = (e) => { const r = cv.getBoundingClientRect(); setAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  pick.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; down = true; try { pick.setPointerCapture(e.pointerId); } catch (er) { /* 이미 끝남 */ } pick.focus({ preventScroll: true }); at(e); e.preventDefault(); });
  pick.addEventListener('pointermove', (e) => { if (down) at(e); });
  const up = () => { down = false; };
  pick.addEventListener('pointerup', up);
  pick.addEventListener('pointercancel', up);
  pick.addEventListener('keydown', (e) => {
    const d = e.shiftKey ? 0.1 : 0.02, f = st.f || { x: 0.5, y: 0.5 };
    const mv = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
    if (mv) { e.preventDefault(); e.stopPropagation(); setAt(f.x + mv[0], f.y + mv[1]); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); st.f = null; paint(); }
  });
  cap.addEventListener('input', paint);
  cap.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); apply(); } });
  // 창 안의 키는 뒤쪽 화면(단계 넘기기, 되돌리기)으로 가지 않게 한다.
  dlg.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });

  function close() {
    if (closed) return;
    closed = true;
    cur = null;
    own.dispose();
    if (big) big.close();
    if (dlg.open) dlg.close();
    dlg.remove();
    if (onClose) onClose();
  }
  function apply() {
    const caption = cap.value.replace(/\s+/g, ' ').trim().slice(0, CAP_MAX), f = st.f, old = it.focus || null;
    // 자동으로 잡은 중심을 그대로 두었으면 '자동' 표시를 지키고, 손으로 정하면 지운다.
    const focus = f ? (old && old.auto && old.x === f.x && old.y === f.y ? old : { x: f.x, y: f.y }) : null;
    const same = caption === (it.caption || '') && (focus ? !!old && old.x === focus.x && old.y === focus.y : !old);
    const more = own.value();
    close();
    if (onApply && (!same || Object.keys(more).length)) onApply({ caption, focus, same, ...more });
  }
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'reset') { st.f = null; paint(); pick.focus({ preventScroll: true }); }
    else if (a === 'cancel') close();
    else if (a === 'apply') apply();
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  cur = { close, it };
  paint();
  document.body.append(dlg);
  dlg.showModal();
  own.shown();
  cap.focus({ preventScroll: true });
  return true;
}
