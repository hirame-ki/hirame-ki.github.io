/* 쉿! 친구들이 와요 — collection.js
   우리 반 도감 (PRD 4-7): 반별 기록, 카드, 반 프로필, 내보내기·가져오기, 오늘의 친구.
   - 저장하는 것은 반 이름과 '어느 친구를 몇 번, 언제 처음 만났는지'뿐이다. 학생 이름은 받지 않는다 (11장).
   - 한 줄 설명은 넣지 않았다: 3-2에 따라 출처를 확인한 사실만 써야 해서, 확인 전에는 비워 둔다. 배지는 3-3 표의 것만. */
(function () {
  'use strict';

  const S = Shh.store, M = Shh.motion;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GRADES = [
    { id: 'common', name: '자주 만나요', info: '조용하면 가장 먼저 놀러 오는 친구들이에요.' },
    { id: 'uncommon', name: '가끔 만나요', info: '조용한 시간이 쌓여야 얼굴을 내밀어요.' },
    { id: 'rare', name: '아주 귀해요', info: '오래 조용해야 만날 수 있는 귀한 친구예요.' }
  ];

  let tab = null, open = false, rigs = [], formMode = null;

  const day = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Number(m[1]) + '. ' + Number(m[2]) + '. ' + Number(m[3]) + '.' : ''; };

  function card(id, rec) {
    const sp = Shh.species[id];
    if (!rec) {   // C3: 못 만난 친구는 실루엣 + '?', 이름은 숨긴다
      return '<div class="spec-card"><div class="pic">' + Shh.char.svg(id, { sil: true }) + '<em>?</em></div><span>아직 못 만났어요</span></div>';
    }
    const first = day(rec.first);
    return '<div class="spec-card is-met"><div class="pic">' + Shh.char.svg(id) + '</div><b>' + esc(sp.name) + '</b>' +
      '<span>' + rec.n + '번 만났어요</span>' + (first ? '<small>처음 만난 날 ' + first + '</small>' : '') +
      (sp.badges.length ? '<div class="badges">' + sp.badges.map((b) => '<i>' + esc(b) + '</i>').join('') + '</div>' : '') + '</div>';
  }

  function stopIdle() {
    rigs.forEach((r) => { M.stopIdle(r); r.dead = true; });
    rigs = [];
  }
  /* 카드 속 친구는 창이 열려 있을 때만 움직인다 */
  function startIdle() {
    stopIdle();
    $('collection-body').querySelectorAll('.is-met svg.chr').forEach((svg) => {
      const sp = Shh.species[svg.dataset.species], r = M.rig(svg);
      M.idle(r, sp.idle);
      rigs.push(r);
    });
  }

  function render() {
    const cls = S.currentClass();
    $('class-label').textContent = '우리 반 · ' + cls.name;
    if (!open) return;
    if (!tab || !Shh.themes[tab]) tab = S.get('themeId');
    const theme = Shh.theme(tab), ids = Shh.speciesOf[theme.id] || [], rec = S.record(theme.id);
    const list = S.classes().list;
    $('collection-sum').textContent = cls.name + ': ' + ids.length + '종 중 ' + ids.filter((id) => rec[id]).length + '종 만났어요';   // C1
    $('class-chips').innerHTML = list.map((c) =>
      '<button type="button" class="chip" data-class="' + esc(c.id) + '" aria-pressed="' + (c.id === cls.id) + '">' + esc(c.name) + '</button>').join('');
    $('class-add').disabled = list.length >= 30;
    $('class-delete').hidden = list.length < 2;
    $('collection-tabs').innerHTML = Shh.themeOrder.map((id) =>
      '<button type="button" class="chip" role="tab" data-collection-tab="' + id + '" aria-pressed="' + (id === theme.id) + '">' + esc(Shh.themes[id].name) + '</button>').join('');
    stopIdle();
    $('collection-body').innerHTML = GRADES.map((g) => {
      const mine = ids.filter((id) => Shh.species[id].rarity === g.id);
      return '<section class="grade"><h3>' + g.name + ' <small>' + g.info + '</small></h3><div class="cards">' + mine.map((id) => card(id, rec[id])).join('') + '</div></section>';
    }).join('');
    startIdle();
  }

  /* ───────── 반 프로필 (C4) ───────── */
  function showForm(mode) {
    formMode = mode;
    const form = $('class-form'), input = $('class-name');
    form.hidden = !mode;
    if (!mode) return;
    input.value = mode === 'rename' ? S.currentClass().name : '';
    input.focus();
    input.select();
  }
  $('class-add').addEventListener('click', () => showForm(formMode === 'add' ? null : 'add'));
  $('class-rename').addEventListener('click', () => showForm(formMode === 'rename' ? null : 'rename'));
  $('class-cancel').addEventListener('click', () => showForm(null));
  $('class-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('class-name').value.trim();
    if (!name) { $('class-name').focus(); return; }
    if (formMode === 'add') { S.addClass(name); Shh.ui.toast('‘' + S.currentClass().name + '’ 도감을 만들었어요'); }
    else S.renameClass(S.get('classId'), name);
    showForm(null);
  });
  $('class-delete').addEventListener('click', () => {
    const cls = S.currentClass();
    Shh.ui.confirm({ title: '‘' + cls.name + '’ 기록을 지울까요?', body: '이 반과 이 반의 도감·그림 친구가 함께 지워져요. 되돌릴 수 없어요.', ok: '지우기' }).then((yes) => {
      if (!yes || !S.deleteClass(cls.id)) return;
      if (Shh.drawings) Shh.drawings.dropClass(cls.id);
      Shh.ui.toast('‘' + cls.name + '’ 기록을 지웠어요');
    });
  });
  /* C7: 반별 도감 초기화는 두 번 확인한다 */
  $('class-reset').addEventListener('click', () => {
    const cls = S.currentClass();
    Shh.ui.confirm({ title: '‘' + cls.name + '’ 도감을 비울까요?', body: '만난 친구 기록이 모두 지워져요.', ok: '비우기' }).then((yes) => {
      if (!yes) return;
      Shh.ui.confirm({ title: '정말 비울까요?', body: '비운 도감은 되돌릴 수 없어요.', ok: '정말 비우기' }).then((sure) => {
        if (!sure) return;
        S.resetClass(cls.id);
        Shh.ui.toast('‘' + cls.name + '’ 도감을 비웠어요');
      });
    });
  });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-collection-tab]');
    if (t) { tab = t.dataset.collectionTab; render(); return; }
    const c = e.target.closest('[data-class]');
    if (c) { showForm(null); S.set('classId', c.dataset.class); }
  });

  /* ───────── 내보내기·가져오기 (C6) ───────── */
  $('btn-export').addEventListener('click', () => {
    const d = new Date(), ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const url = URL.createObjectURL(new Blob([JSON.stringify(S.exportData(), null, 1)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = '쉿친구들_도감_' + ymd + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    Shh.ui.toast('도감 파일을 내려받았어요');
  });
  $('btn-import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2000000) { Shh.ui.toast('도감 파일이 아니에요'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      let obj = null;
      try { obj = JSON.parse(reader.result); } catch (err) { obj = null; }
      if (!obj || obj.app !== 'shh-friends') { Shh.ui.toast('도감 파일이 아니에요'); return; }
      Shh.ui.confirm({ title: '가져온 파일로 바꿀까요?', body: '지금 이 컴퓨터의 반과 도감이 파일 내용으로 바뀌어요.', ok: '바꾸기' }).then((yes) => {
        if (!yes) return;
        Shh.ui.toast(S.importData(obj) ? '도감을 가져왔어요' : '도감 파일을 읽지 못했어요');
      });
    };
    reader.onerror = () => Shh.ui.toast('도감 파일을 읽지 못했어요');
    reader.readAsText(file);
  });

  /* ───────── 오늘의 친구 (C5, 문구 7-3) ───────── */
  function showToday() {
    const t = Shh.spawner.today();
    const sec = Math.floor(t.bestQuiet);
    $('today-met').textContent = t.met + '마리';
    $('today-new').textContent = t.newIds.length + '마리';
    $('today-quiet').textContent = sec < 60 ? sec + '초' : Math.floor(sec / 60) + '분';
    $('today-faces').innerHTML = t.ids.slice(-8).map((id) => Shh.char.svg(id)).join('');
    Shh.ui.open('today');
  }

  Shh.on('panel', (ev) => {
    if (ev.id !== 'collection') return;
    open = ev.open;
    if (open) { tab = S.get('themeId'); render(); }
    else { stopIdle(); showForm(null); }
  });
  Shh.on('classes', render);
  Shh.on('settings', (ev) => { if (!ev || ev.path === '*' || ev.path === 'classId') render(); });

  Shh.collection = { render, showToday };
})();
