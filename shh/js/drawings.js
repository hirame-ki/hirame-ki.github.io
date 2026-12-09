/* 쉿! 친구들이 와요 — drawings.js
   우리 반 그림 친구 (12-08 사용자 결정 「사진 누끼형」 · 등장 친구: 기본만 / 기본 + 그림 / 그림만).
   - 학생 그림 사진(파일·카메라·실물화상기) → cutout.js가 이 컴퓨터 안에서 그림만 오려 스티커 PNG로 만든다.
   - 저장: 이 브라우저의 IndexedDB에 반마다. 원본 사진은 저장하지 않고, 이름은 받지 않는다(11장).
   - 장면: 그림 하나 = 친구 한 종(id 'drw-…'). 몸 한 판짜리 종이 인형이라 뒤뚱뒤뚱 걷거나 깡충 뛰고, 가끔 제자리에서 콩(motion.js jig).
     테마가 바뀌면 그 테마의 땅(땅·바닷바닥·달)에서 논다. 도감·'새로 발견' 배지에는 넣지 않는다. */
(function () {
  'use strict';

  const S = Shh.store, CUT = Shh.cutout;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const toast = (t, ms) => Shh.ui && Shh.ui.toast(t, ms);

  const MAX_PER_CLASS = 40;
  /* 보이는 크기(넓이의 제곱근 ÷ 화면 높이). 기본 친구는 0.045(쇠똥구리) ~ 0.42(기린) */
  const AREA = { S: 0.12, M: 0.165, L: 0.22 };
  const BRUSH = { S: 7, M: 14, L: 26 };          // 붓 반지름(화면 px)
  const LAND = ['ground', 'floor', 'moon'];      // 테마마다 걸어 다닐 땅
  const KEY_CAM = 'shh.v1.camId';

  /* ───────── 저장 (IndexedDB, 안 되면 이 화면을 닫을 때까지만) ───────── */
  const DB = 'shh-friends', STORE = 'drawings';
  let dbp = null, memOnly = false;
  function db() {
    if (!dbp) dbp = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => { if (!rq.result.objectStoreNames.contains(STORE)) rq.result.createObjectStore(STORE, { keyPath: 'id' }); };
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
      rq.onblocked = () => reject(new Error('blocked'));
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then((d) => new Promise((resolve, reject) => {
      const t = d.transaction(STORE, mode), rq = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(rq ? rq.result : undefined);
      t.onerror = t.onabort = () => reject(t.error);
    }));
  }
  const put = (rec) => (memOnly ? Promise.resolve() : tx('readwrite', (s) => s.put(rec)).catch(() => { memOnly = true; }));
  const del = (id) => (memOnly ? Promise.resolve() : tx('readwrite', (s) => s.delete(id)).catch(() => {}));

  let all = [];      // 모든 반의 그림 { id, classId, png(Blob), w, h, size, move, made, name(이름표, 12-09) }
  let mine = [];     // 지금 반의 그림(만든 순서)
  const urls = {};   // 그림 id → blob 주소
  const spId = (rec) => 'drw-' + rec.id;
  /* 이름표 (12-09 사용자 요청): 그림마다 8자까지. 적지 않아도 되고, 그림과 함께 이 컴퓨터에만 남는다 */
  const cleanTag = (v) => String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 8);
  const showTags = () => document.body.classList.toggle('no-tags', !S.get('friends.tags'));

  async function load() {
    try { all = (await tx('readonly', (s) => s.getAll())) || []; }
    catch (e) { memOnly = true; all = []; }
    all = all.filter((r) => r && r.png instanceof Blob && r.w > 0 && r.h > 0);
    sync();
  }

  /* ───────── 친구 종으로 등록 ───────── */
  function land() {
    const t = Shh.theme((Shh.stage && Shh.stage.themeId) || S.get('themeId'));
    const z = (t && t.zones) || {};
    return LAND.find((k) => z[k]) || Object.keys(z).find((k) => !(z[k] && z[k].points)) || 'ground';
  }
  function register(rec) {
    const id = spId(rec);
    if (!urls[rec.id]) urls[rec.id] = URL.createObjectURL(rec.png);
    const url = urls[rec.id], A = rec.w / rec.h;
    /* 200×200 판 안에 긴 변 176으로, 발(아래 가운데)이 (100, 190)에 오게 */
    const Wv = A >= 1 ? 176 : 176 * A, Hv = A >= 1 ? 176 / A : 176;
    const f = (v) => Math.round(v * 10) / 10;
    let sp = Shh.species[id];
    if (!sp) {
      sp = { id, theme: '*', drawing: true, noPen: true, rarity: 'common', colors: {}, badges: [] };
      Object.defineProperty(sp, 'habitat', { get: land, enumerable: true });
      Shh.species[id] = sp;
    }
    sp.name = '그림 친구';
    sp.tag = cleanTag(rec.name);              // 머리 위 이름표(stage.js retag)
    if (rec.savedName === undefined) rec.savedName = sp.tag;   // 저장돼 있는 이름(고쳤는지 견줄 때)
    sp.move = rec.move === 'hop' ? 'hop' : 'walk';
    sp.waddle = sp.move === 'walk';          // 뒤뚱뒤뚱(motion.js stepCycle)
    sp.idle = ['sway', 'jig'];
    sp.tall = Hv;
    /* 길쭉한 그림도 넓이가 비슷하게 보이도록 넓이로 크기를 맞춘다 */
    sp.sizeRatio = sp.size = Math.min(0.36, (AREA[rec.size] || AREA.M) / Math.sqrt(clamp(A, 0.25, 4)));
    sp.build = (h) => h.shadow(100, 188, f(Math.min(Wv, 160) * 0.36)) +
      h.part('body', '<image href="' + url + '" x="' + f(100 - Wv / 2) + '" y="' + f(190 - Hv) + '" width="' + f(Wv) + '" height="' + f(Hv) + '" preserveAspectRatio="none"/>') +
      h.anchor(f(100 + Wv * 0.16), f(190 - Hv - 4));
  }
  function unregister(rec) {
    const id = spId(rec);
    Shh.stage.actors.slice().forEach((a) => { if (a.id === id) Shh.stage.remove(a); });
    delete Shh.species[id];
    Shh.char.forget(id);
    const u = urls[rec.id];
    if (u) { delete urls[rec.id]; setTimeout(() => URL.revokeObjectURL(u), 1500); }
  }
  /* 지금 반의 그림만 친구로 둔다 */
  function sync() {
    const cid = S.get('classId');
    const want = all.filter((r) => r.classId === cid).sort((a, b) => a.made - b.made);
    mine.forEach((r) => { if (want.indexOf(r) < 0) unregister(r); });
    want.forEach(register);
    mine = want;
    bag = bag.filter((id) => Shh.species[id]);
    renderList();
    renderNote();
    Shh.emit('drawings', mine.length);
  }

  /* ───────── 누가 올까 (spawner.js가 묻는다) ───────── */
  const ids = () => mine.map(spId).filter((id) => Shh.species[id]);
  /* 그림이 적을 땐 같은 그림이 2~3마리까지, 많으면 한 마리씩 */
  const cap = (n) => (n >= 8 ? 1 : (n >= 3 ? 2 : 3));
  /* '기본 + 그림'에서 그림 친구가 올 몫: 그림 1장 25% … 6장 50% … 60%까지 */
  const share = () => clamp(ids().length / (ids().length + 6), 0.25, 0.6);
  let bag = [];
  /* 공평하게: 모든 그림이 한 번씩 온 뒤에야 다시 섞는다. on = 지금 화면에 있는 종별 수 */
  function next(on) {
    const list = ids();
    if (!list.length) return null;
    const c = cap(list.length);
    for (let round = 0; round < 2; round++) {
      if (!bag.length) {
        bag = list.slice();
        for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      }
      const i = bag.findIndex((id) => list.indexOf(id) >= 0 && (on[id] || 0) < c);
      if (i >= 0) return bag.splice(i, 1)[0];
      bag = [];
    }
    return null;
  }

  /* ───────── 오른쪽 아래 '등장 친구 설정' 창의 안내 ───────── */
  function renderNote() {
    const el = $('friends-note');
    if (!el) return;
    const n = mine.length, mode = S.get('friends.mode');
    el.textContent = n ? '우리 반 그림 친구 ' + n + '명' : (mode === 'base' ? '아직 그림 친구가 없어요.' : '아직 그림 친구가 없어서 기본 친구가 와요.');
  }

  /* ───────── 그림 친구 창: 목록 ───────── */
  let view = 'list';
  function show(v) {
    view = v;
    ['list', 'cam', 'edit', 'busy'].forEach((k) => { $('draw-' + k + '-view').hidden = k !== v; });
  }
  const segOf = (rec, key, opts) => '<div class="seg">' + opts.map((o) =>
    '<button type="button" data-draw-opt="' + esc(rec.id) + ':' + key + ':' + o[0] + '" aria-pressed="' + (rec[key] === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
  function renderList() {
    if (!$('draw-grid')) return;
    $('draw-sum').textContent = S.currentClass().name + ' · ' + mine.length + '명';
    $('draw-empty').hidden = mine.length > 0;
    $('draw-grid').innerHTML = mine.map((r, i) => '<div class="draw-card">' +
      '<div class="pic"><img src="' + urls[r.id] + '" alt="그림 친구 ' + (i + 1) + '"></div>' +
      /* 이름표는 저장한 뒤에도 여기서 고친다 — 연필 그림으로 고칠 수 있는 칸임을 알린다 */
      '<label class="draw-name-wrap" title="눌러서 이름표를 적거나 고쳐요"><svg class="ico" aria-hidden="true"><use href="#i-pencil"/></svg>' +
      '<input type="text" class="draw-name" data-draw-name="' + esc(r.id) + '" maxlength="8" value="' + esc(cleanTag(r.name)) + '" placeholder="이름표 적기" aria-label="그림 친구 ' + (i + 1) + ' 이름표" autocomplete="off"></label>' +
      segOf(r, 'size', [['S', '작게'], ['M', '보통'], ['L', '크게']]) +
      segOf(r, 'move', [['walk', '뒤뚱뒤뚱'], ['hop', '깡충깡충']]) +
      '<button type="button" class="link-btn" data-draw-del="' + esc(r.id) + '">지우기</button></div>').join('');
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-draw-opt]');
    if (o) {
      const p = o.dataset.drawOpt.split(':'), rec = all.find((r) => r.id === p[0]);
      if (!rec || rec[p[1]] === p[2]) return;
      rec[p[1]] = p[2];
      put(rec);
      register(rec);
      renderList();
      return;
    }
    const d = e.target.closest('[data-draw-del]');
    if (!d) return;
    const rec = all.find((r) => r.id === d.dataset.drawDel);
    if (!rec) return;
    Shh.ui.confirm({ title: '이 그림 친구를 지울까요?', body: '지운 그림은 되돌릴 수 없어요.', ok: '지우기' }).then((yes) => {
      if (!yes) return;
      all = all.filter((r) => r !== rec);
      del(rec.id);
      sync();
      toast('그림 친구를 지웠어요');
    });
  });

  /* ───────── 사진 넣기: 여러 장이면 한 장씩 차례로 오린다 ───────── */
  let queue = [], qDone = 0, ed = null;
  const room = () => MAX_PER_CLASS - mine.length;
  function addFiles(files) {
    files = files.filter((f) => f && (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name)));
    if (!files.length) { toast('사진 파일을 골라 주세요'); return; }
    const left = room() - queue.length - (ed ? 1 : 0);
    if (left <= 0) { toast('그림 친구는 한 반에 ' + MAX_PER_CLASS + '명까지예요', 2600); return; }
    if (files.length > left) toast(left + '장만 넣을게요. 그림 친구는 한 반에 ' + MAX_PER_CLASS + '명까지예요', 2800);
    queue = queue.concat(files.slice(0, left));
    if (!ed && !working) { qDone = 0; nextPhoto(); }
  }
  const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  let working = false;   // 사진을 읽고 그림을 찾는 중
  async function nextPhoto() {
    if (working) return;
    const file = queue.shift();
    if (!file) { ed = null; show('list'); return; }
    working = true;
    show('busy');
    let st = null, msg = '이 사진을 열지 못했어요';
    try {
      await frame();
      const img = await CUT.decode(file);
      if (!img && /heic|heif/i.test(file.type + file.name)) msg = '아이폰 사진(HEIC)은 열 수 없어요. JPG로 바꿔 주세요';
      if (img) { st = CUT.prepare(img); if (img.close) img.close(); }
    } catch (e) { st = null; }
    working = false;
    if (!st) { toast(msg, 3000); qDone++; nextPhoto(); return; }
    openEditor(st);
  }

  /* ───────── 카메라 · 실물화상기: 찍는 순간 한 장만 쓰고 바로 끈다 ───────── */
  let stream = null;
  function camStop() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    const v = $('draw-video');
    if (v) v.srcObject = null;
  }
  async function camStart() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('이 브라우저에서는 카메라를 쓸 수 없어요'); return; }
    if (room() - queue.length - (ed ? 1 : 0) <= 0) { toast('그림 친구는 한 반에 ' + MAX_PER_CLASS + '명까지예요', 2600); return; }
    show('cam');
    camStop();
    let want = $('draw-cam-select').value;
    if (!want) { try { want = localStorage.getItem(KEY_CAM) || ''; } catch (e) { want = ''; } }
    const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: want ? Object.assign({ deviceId: { exact: want } }, size) : size });
    } catch (err) {
      if (want && err && err.name === 'OverconstrainedError') { try { localStorage.removeItem(KEY_CAM); } catch (e) { /* 무시 */ } $('draw-cam-select').value = ''; return camStart(); }
      toast(err && (err.name === 'NotAllowedError' || err.name === 'SecurityError') ? '카메라가 막혀 있어요. 사진 파일로 넣어 주세요' : '카메라를 켜지 못했어요', 3000);
      show('list');
      return;
    }
    if (view !== 'cam') { camStop(); return; }   // 켜는 사이에 창을 닫았으면 바로 끈다
    const v = $('draw-video');
    v.srcObject = stream;
    try { await v.play(); } catch (e) { /* 무시 */ }
    try {
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      const cur = stream && stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings().deviceId;
      const sel = $('draw-cam-select');
      sel.innerHTML = cams.map((d, i) => '<option value="' + esc(d.deviceId) + '">' + esc(d.label || '카메라 ' + (i + 1)) + '</option>').join('');
      if (cur) sel.value = cur;
      sel.hidden = cams.length < 2;
    } catch (e) { /* 목록을 못 읽어도 지금 카메라로 찍는다 */ }
  }
  $('draw-cam-select').addEventListener('change', (e) => {
    try { localStorage.setItem(KEY_CAM, e.target.value); } catch (err) { /* 무시 */ }
    camStart();
  });
  $('draw-snap').addEventListener('click', () => {
    const v = $('draw-video');
    if (!stream || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    camStop();
    qDone = 0;
    const st = CUT.prepare(c);
    if (st) openEditor(st); else show('list');
  });
  $('draw-cam-cancel').addEventListener('click', () => { camStop(); show(ed ? 'edit' : 'list'); });
  $('draw-cam').addEventListener('click', camStart);
  $('draw-pick').addEventListener('click', () => $('draw-file').click());
  $('draw-file').addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length) addFiles(files);
  });
  /* 창 위로 사진을 끌어 놓아도 된다 */
  const pane = document.querySelector('[data-panel="drawings"]');
  pane.addEventListener('dragover', (e) => { if (view === 'list') { e.preventDefault(); pane.classList.add('is-drop'); } });
  pane.addEventListener('dragleave', (e) => { if (!pane.contains(e.relatedTarget)) pane.classList.remove('is-drop'); });
  pane.addEventListener('drop', (e) => {
    pane.classList.remove('is-drop');
    if (view !== 'list') return;
    e.preventDefault();
    addFiles(Array.from((e.dataTransfer && e.dataTransfer.files) || []));
  });

  /* ───────── 오려 내기 편집 ───────── */
  const cvs = $('draw-canvas'), ring = $('draw-ring');
  function openEditor(st) {
    ed = { st, sense: 5, manual: new Uint8Array(st.W * st.H), flip: false, undo: [], tool: 'erase', brush: 'M', result: null };
    $('draw-name-new').value = '';   // 이름표 칸은 그림마다 비워서 시작한다
    ed.auto = CUT.autoMask(st, CUT.level(ed.sense));
    cvs.width = st.view.w; cvs.height = st.view.h;
    cvs.classList.remove('is-flip');
    ed.ctx = cvs.getContext('2d');
    ed.img = ed.ctx.createImageData(st.W, st.H);
    $('draw-sense').value = ed.sense;
    paint();
    renderTools();
    show('edit');
    preview(true);
  }
  function paint(rect) {
    CUT.paintView(ed.st, ed.auto, ed.manual, ed.img, rect);
    const v = ed.st.view, r = rect || v;
    ed.ctx.putImageData(ed.img, -v.x, -v.y, r.x, r.y, r.w, r.h);
  }
  function renderTools() {
    document.querySelectorAll('[data-draw-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.drawTool === ed.tool)));
    document.querySelectorAll('[data-draw-brush]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.drawBrush === ed.brush)));
    $('draw-undo').disabled = !ed.undo.length;
    const total = qDone + 1 + queue.length;
    $('draw-queue').textContent = total > 1 ? (qDone + 1) + ' / ' + total : '';
    $('draw-skip').textContent = queue.length ? '건너뛰기' : '취소';
  }
  /* 오른쪽 미리 보기: 실제로 저장될 스티커 */
  let prevTimer = 0;
  function preview(now) {
    clearTimeout(prevTimer);
    const run = () => {
      if (!ed) return;
      ed.result = CUT.render(ed.st, CUT.finalMask(ed.st, ed.auto, ed.manual), ed.flip);
      $('draw-none').hidden = !!ed.result;
      $('draw-result').hidden = !ed.result;
      $('draw-save').disabled = !ed.result;
      if (ed.result) $('draw-result').src = ed.result.toDataURL('image/png');
    };
    if (now) run(); else prevTimer = setTimeout(run, 60);
  }
  /* 화면 좌표 → 계산 크기 좌표 */
  function toImg(e) {
    const r = cvs.getBoundingClientRect(), v = ed.st.view;
    let fx = (e.clientX - r.left) / r.width;
    if (ed.flip) fx = 1 - fx;
    return { x: v.x + fx * v.w, y: v.y + (e.clientY - r.top) / r.height * v.h, k: v.w / r.width };
  }
  function stamp(p, q) {
    const { W, view: v } = ed.st, rad = BRUSH[ed.brush] * p.k, rr = rad * rad, val = ed.tool === 'erase' ? 1 : 2;
    const len = q ? Math.hypot(p.x - q.x, p.y - q.y) : 0, steps = Math.max(1, Math.ceil(len / Math.max(1, rad * 0.4)));
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let s = q ? 1 : 0; s <= steps; s++) {
      const t = s / steps, cx = q ? q.x + (p.x - q.x) * t : p.x, cy = q ? q.y + (p.y - q.y) * t : p.y;
      const ax = Math.max(v.x, Math.floor(cx - rad)), bx = Math.min(v.x + v.w - 1, Math.ceil(cx + rad));
      const ay = Math.max(v.y, Math.floor(cy - rad)), by = Math.min(v.y + v.h - 1, Math.ceil(cy + rad));
      for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rr) ed.manual[y * W + x] = val;
      }
      if (ax < x0) x0 = ax; if (ay < y0) y0 = ay; if (bx > x1) x1 = bx; if (by > y1) y1 = by;
    }
    if (x1 >= x0 && y1 >= y0) paint({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  function moveRing(e) {
    const box = cvs.parentNode.getBoundingClientRect(), d = BRUSH[ed.brush] * 2;
    ring.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - box.left) + 'px;top:' + (e.clientY - box.top) + 'px';
    ring.hidden = false;
  }
  let painting = false, last = null;
  cvs.addEventListener('pointerdown', (e) => {
    if (!ed || e.button > 0) return;
    e.preventDefault();
    cvs.setPointerCapture(e.pointerId);
    ed.undo.push(ed.manual.slice());
    if (ed.undo.length > 15) ed.undo.shift();
    painting = true;
    last = toImg(e);
    stamp(last, null);
    moveRing(e);
  });
  cvs.addEventListener('pointermove', (e) => {
    if (!ed) return;
    if (e.pointerType !== 'touch') moveRing(e);
    if (!painting) return;
    const p = toImg(e);
    stamp(p, last);
    last = p;
  });
  const endStroke = () => { if (!painting) return; painting = false; last = null; renderTools(); preview(); };
  cvs.addEventListener('pointerup', endStroke);
  cvs.addEventListener('pointercancel', endStroke);
  cvs.addEventListener('pointerleave', () => { if (!painting) ring.hidden = true; });

  let senseTimer = 0;
  $('draw-sense').addEventListener('input', (e) => {
    if (!ed) return;
    ed.sense = Number(e.target.value);
    clearTimeout(senseTimer);
    senseTimer = setTimeout(() => { if (!ed) return; ed.auto = CUT.autoMask(ed.st, CUT.level(ed.sense)); paint(); preview(); }, 40);
  });
  function undo() {
    if (!ed || !ed.undo.length) return;
    ed.manual = ed.undo.pop();
    paint();
    renderTools();
    preview();
  }
  document.addEventListener('click', (e) => {
    if (!ed) return;
    const t = e.target.closest('[data-draw-tool]');
    if (t) { ed.tool = t.dataset.drawTool; renderTools(); return; }
    const b = e.target.closest('[data-draw-brush]');
    if (b) { ed.brush = b.dataset.drawBrush; renderTools(); }
  });
  $('draw-undo').addEventListener('click', undo);
  $('draw-flip').addEventListener('click', () => {
    if (!ed) return;
    ed.flip = !ed.flip;
    cvs.classList.toggle('is-flip', ed.flip);
    preview(true);
  });
  window.addEventListener('keydown', (e) => {
    if (view !== 'edit' || !ed || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || !pane.classList.contains('is-open')) return;
    if (e.target.id === 'draw-name-new') return;   // 이름표 칸에서는 글자 되돌리기
    e.preventDefault();
    undo();
  });
  $('draw-skip').addEventListener('click', () => { ed = null; qDone++; nextPhoto(); });
  $('draw-save').addEventListener('click', async () => {
    if (!ed) return;
    if (room() <= 0) { toast('그림 친구는 한 반에 ' + MAX_PER_CLASS + '명까지예요', 2600); return; }
    const cv = CUT.render(ed.st, CUT.finalMask(ed.st, ed.auto, ed.manual), ed.flip);
    if (!cv) return;
    $('draw-save').disabled = true;
    const png = await new Promise((resolve) => cv.toBlob(resolve, 'image/png'));
    $('draw-save').disabled = false;
    if (!png) { toast('그림을 저장하지 못했어요'); return; }
    const rec = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), classId: S.get('classId'),
      png, w: cv.width, h: cv.height, size: 'M', move: mine.length % 2 ? 'hop' : 'walk', made: Date.now(),
      name: cleanTag($('draw-name-new').value)
    };
    all.push(rec);
    await put(rec);
    sync();
    toast(memOnly ? '그림 친구가 생겼어요. 이 브라우저는 저장이 안 돼 창을 닫으면 사라져요' : '그림 친구가 생겼어요', memOnly ? 3600 : 1800);
    ed = null;
    qDone++;
    nextPhoto();
  });

  /* 편집 화면의 이름표 칸: Enter는 저장 */
  $('draw-name-new').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    if (!$('draw-save').disabled) $('draw-save').click();
  });

  /* ───────── 이름표: 적는 대로 무대의 친구에게 바로 붙고, 칸을 떠날 때 저장한다 ───────── */
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-draw-name]');
    if (!el) return;
    const rec = all.find((r) => r.id === el.dataset.drawName);
    if (!rec) return;
    rec.name = cleanTag(el.value);
    const sp = Shh.species[spId(rec)];
    if (!sp) return;
    sp.tag = rec.name;
    Shh.stage.actors.forEach((a) => { if (a.sp === sp) Shh.stage.retag(a); });
  });
  /* 칸을 떠날 때 저장한다. 한글 입력기에 따라 change가 안 올 수도 있어 focusout에서도 보고, 바뀐 것만 한 번 저장한다 */
  function saveName(e) {
    const el = e.target.closest && e.target.closest('[data-draw-name]');
    if (!el) return;
    const rec = all.find((r) => r.id === el.dataset.drawName);
    if (!rec) return;
    el.value = rec.name = cleanTag(el.value);
    if (rec.name === (rec.savedName || '')) return;
    rec.savedName = rec.name;
    put(rec);
    toast(rec.name ? '이름표를 고쳤어요 · ' + rec.name : '이름표를 지웠어요');
  }
  document.addEventListener('change', saveName);
  document.addEventListener('focusout', saveName);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.closest && e.target.closest('[data-draw-name]')) e.target.blur();
  });

  /* ───────── 창 열고 닫기 · 반 바뀜 ───────── */
  Shh.on('panel', (ev) => {
    if (ev.id !== 'drawings') return;
    if (ev.open) { renderList(); show(ed ? 'edit' : (working ? 'busy' : 'list')); }
    else { camStop(); ring.hidden = true; if (view === 'cam') show(ed ? 'edit' : 'list'); }
  });
  Shh.on('settings', (ev) => {
    if (!ev || ev.path === '*' || ev.path === 'classId') sync();
    else if (ev.path === 'friends.mode') renderNote();
    showTags();
  });
  showTags();
  Shh.on('classes', renderList);

  /* 반을 지우면 그 반 그림도 지운다(collection.js) */
  function dropClass(classId) {
    all.filter((r) => r.classId === classId).forEach((r) => del(r.id));
    all = all.filter((r) => r.classId !== classId);
    sync();
  }
  /* 모든 기록 지우기(11장) */
  function wipe() {
    camStop();
    return new Promise((resolve) => {
      const done = () => resolve();
      const go = () => { try { const rq = indexedDB.deleteDatabase(DB); rq.onsuccess = rq.onerror = rq.onblocked = done; } catch (e) { done(); } };
      if (dbp) dbp.then((d) => { d.close(); go(); }, go); else go();
      setTimeout(done, 1500);
    });
  }

  Shh.drawings = {
    ids, next, share, dropClass, wipe,
    get count() { return mine.length; }
  };
  load();
})();
