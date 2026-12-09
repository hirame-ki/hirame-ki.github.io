/* 쉿! 친구들이 와요 — spawner.js
   등장 엔진 (PRD 4-1) + 시끄러울 때 반응 (4-3)
   - A1 조용한 시간 누적기: '조용함' 판정일 때만 시간이 쌓인다.
   - 시간은 setTimeout이 아니라 한 프레임씩 더해 간다 → 일시정지(U6)·탭 숨김(N10)에서 저절로 멈춘다.
   - 판정(judge)이 유일한 입력이다. 마이크 소리 자체는 여기로 오지 않는다. */
(function () {
  'use strict';

  const S = Shh.store, M = Shh.motion, G = M.G, ST = Shh.stage;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const $ = (id) => document.getElementById(id);
  const reduced = () => document.body.classList.contains('reduced');

  /* 초기값 — 현장 테스트로 조정 (4장 머리말) */
  const RARITY = [['common', 0.65], ['uncommon', 0.28], ['rare', 0.07]];   // A3
  const FIRST_SEC = [10, 20];        // A2: 첫 등장
  const SAME_MAX = 3;                // A5: 같은 종은 화면에 3마리까지
  const FLEE_FIRST = 2, FLEE_EVERY = 5;   // L2
  const RARE_NOTICE = 1.5;           // 6-2: 희귀 등장 1.5초 전 예고
  const PREVIEW_GAP = 2, PREVIEW_HOLD = 12;   // A8
  /* 12-03 사용자 요청 */
  const ROAM_PAUSE = [1.8, 4.5];     // 돌아다니다 잠깐 쉬는 초 ("잠시 멈추는 건 좋지만 가만히만 있지 않게")
  const RESTLESS = 8;                // 이만큼(초) 서 있었으면 움직이는 수·하품 차례를 따지지 않고 옮겨 간다(가벼운 모드는 2배)
  const BIT_CHANCE = 0.15;           // 쉬는 차례에 하품·기지개·두리번을 할 확률(6-2 '가끔 하는 행동') — 한 뒤엔 곧 움직인다
  const WARN_AT = 0.35;              // 조마조마 게이지가 이만큼 차면 친구들이 깜짝 놀라 경고한다
  const COVER_SEC = 1.2;             // 12-09: 다른 친구 뒤에 몸의 반 넘게 가려진 채 이만큼 쉬면 먼저 비켜 간다(coveredSet)

  let begun = false;
  let acc = 0, nextAt = rnd(FIRST_SEC[0], FIRST_SEC[1]);
  let loud = false, fleeIn = 0, fledOnce = false, warned = false;
  let fled = {};             // L5: 도망간 종은 다음에 올 가능성 1.5배
  let pending = null;        // 예고 중인 희귀 친구 { id, left }
  let previewing = null;
  let today = fresh(), streak = 0;

  function fresh() { return { met: 0, ids: [], newIds: [], bestQuiet: 0 }; }
  const interval = () => S.get('arrivalMin') * 60 * rnd(0.7, 1.3) / (Shh.fast ? 10 : 1);   // A2, 8-7
  const live = () => ST.actors.filter((a) => !a.preview && a.state !== 'gone' && a.state !== 'leaving' && a.state !== 'fleeing');
  function syncCount() {
    Shh.state.count.now = live().length;
    Shh.emit('count', Shh.state.count);
  }

  /* ───────── 누가 올까 (A3·A5·L5) ───────── */
  function choose() {
    const theme = Shh.theme(ST.themeId);
    const ids = Shh.speciesOf[theme.id] || [];
    const here = live(), on = {};
    here.forEach((a) => { on[a.id] = (on[a.id] || 0) + 1; });
    /* 등장 친구(12-08): 그림 친구는 drawings.js가 공평하게 돌려 가며 고른다. 그림이 없으면 기본 친구가 온다 */
    const D = Shh.drawings, mode = S.get('friends.mode');
    if (D && mode !== 'base' && D.ids().length && (mode === 'only' || Math.random() < D.share())) {
      const id = D.next(on);
      if (id || mode === 'only') return id;
    }
    const ok = ids.filter((id) => {
      if ((on[id] || 0) >= SAME_MAX) return false;
      const z = theme.zones[Shh.species[id].habitat];
      if (!(z && z.points)) return true;
      /* 나뭇가지·지붕처럼 앉을 자리가 정해진 곳은 그 자리 새가 z.max보다 적고, 지금 화면에 보이는 빈자리가 남아 있을 때만.
         12-09: 예전엔 화면 밖 자리까지 세어서 좁은 화면에서 새 두 마리가 한 자리에 겹쳐 앉았다 */
      return here.filter((a) => a.home === z).length < (z.max || z.points.length) && ST.perchRoom(id) > 0;
    });
    if (!ok.length) return null;
    let r = Math.random(), grade = 'common';
    for (let i = 0; i < RARITY.length; i++) { if (r < RARITY[i][1]) { grade = RARITY[i][0]; break; } r -= RARITY[i][1]; }
    let pool = ok.filter((id) => Shh.species[id].rarity === grade);
    if (!pool.length) pool = ok.filter((id) => Shh.species[id].rarity === 'common');
    if (!pool.length) pool = ok;
    const rec = S.record(theme.id);
    const w = pool.map((id) => (rec[id] ? 1 : 2) * (fled[id] ? 1.5 : 1));   // 못 만난 종 2배, 도망간 종 1.5배
    let t = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { t -= w[i]; if (t <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  /* A4: 화면이 가득 차면 가장 오래 있던 '자주' 친구 하나가 천천히 걸어 나간다 */
  function trim() {
    const list = live();
    if (list.length < S.get('ui.maxOnStage')) return;
    const calm = list.filter((a) => a.state === 'idle' || (a.state === 'entering' && a.roaming)).sort((a, b) => a.born - b.born);
    const who = calm.find((a) => a.sp.rarity === 'common') || calm[0];
    if (who) depart(who);
  }
  function depart(a) {
    if (a.state === 'gone') return;
    M.leave(a, ST.exit(a)).then(() => { ST.remove(a); syncCount(); });
    syncCount();
  }

  /* ───────── 등장 ───────── */
  function arrive(id, opt) {
    const sp = Shh.species[id];
    const preview = !!(opt && opt.preview);
    if (!sp) return null;
    if (!preview) trim();
    const to = ST.place(sp);
    const a = ST.spawn(id, to, { preview });
    if (!a) return null;
    a.goal = to;
    a.roamIn = rnd(1.5, 4);   // 자리를 잡고 조금 쉬었다가 돌아다니기 시작
    const plan = ST.entrance(sp, to);
    M.enter(a, plan);
    if (preview) return a;   // A8: 미리보기는 도감·마리 수에 남기지 않는다

    const res = sp.drawing ? { isNew: false } : S.meet(sp.theme, id);   // 그림 친구는 도감에 적지 않는다
    Shh.state.count.total += 1;
    today.met += 1;
    if (today.ids.indexOf(id) < 0) today.ids.push(id);
    if (res.isNew) today.newIds.push(id);
    fled[id] = false;
    syncCount();
    if (sp.rarity === 'rare') {
      const at = plan.peek ? plan.peek.out : to;
      Shh.weather.burst('spark', at.x, at.y - a.px * 0.5, 8);
      caption('아주 귀한 친구 ‘' + sp.name + '’' + josa(sp.name) + ' 왔어요!');
    }
    if (res.isNew) newBadge(to);
    Shh.emit('arrive', { id, sp, isNew: res.isNew, rare: sp.rarity === 'rare' });
    return a;
  }
  const josa = (word) => ((word.charCodeAt(word.length - 1) - 0xAC00) % 28 > 0 ? '이' : '가');

  let captionTimer = 0;
  function caption(text) {
    const el = $('caption');
    el.textContent = text;
    el.hidden = false;
    G.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => G.to(el, { opacity: 0, duration: 0.4, onComplete: () => { el.hidden = true; } }), 3000);
  }
  /* 가장자리가 은은하게 한 번 밝아졌다 어두워진다 (번쩍임 아님, 11장) */
  function glow() {
    G.killTweensOf($('rare-glow'));
    G.timeline().to($('rare-glow'), { opacity: 1, duration: 1.2, ease: 'sine.inOut' }).to($('rare-glow'), { opacity: 0, duration: 1.8, ease: 'sine.inOut' });
  }
  /* 첫 발견: '새로 발견!' 배지가 '우리 반' 버튼으로 날아간다 (6-2) */
  function newBadge(to) {
    const btn = document.querySelector('[data-open="collection"]');
    if (!btn) return;
    const v = ST.view, r = btn.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'new-badge';
    el.textContent = '새로 발견!';
    document.body.appendChild(el);
    const x0 = (to.x - v.x0) * v.scale, y0 = (to.y - v.y0) * v.scale - 150 * v.scale;
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    const tl = G.timeline({ delay: 0.9, onComplete: () => el.remove() });
    G.set(el, { x: x0, y: y0, xPercent: -50, yPercent: -50, scale: 0.4, opacity: 0 });
    if (reduced()) { tl.set(el, { x: tx, y: ty + r.height, scale: 1 }).to(el, { opacity: 1, duration: 0.3 }).to(el, { opacity: 0, duration: 0.4 }, '+=1.4'); return; }
    tl.to(el, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)' })
      .to(el, { x: tx, y: ty, scale: 0.5, duration: 0.8, ease: 'power2.inOut' }, '+=0.7')
      .to(el, { opacity: 0, duration: 0.2 }, '-=0.2')
      .fromTo(btn, { scale: 1 }, { scale: 1.1, duration: 0.14, yoyo: true, repeat: 1, clearProps: 'transform' }, '-=0.1');
  }

  /* ───────── 경고 단계 (12-03 사용자 요청) ─────────
     0 평소 · 1 경고(조마조마가 이어짐: 친구들이 깜짝 놀라 "더 커지면 안 돼요!") · 2 시끄러움(날씨 + 달아남).
     화면 연출(붉은 가장자리·쿵쿵)은 alarm.js가 'alarm' 이벤트를 받아서 한다 */
  function setAlarm(level) {
    if ((Shh.state.alarm || 0) === level) return;
    Shh.state.alarm = level;
    Shh.emit('alarm', level);
  }
  function warn() {
    warned = true;
    setAlarm(1);
    const freeze = S.get('tooLoud') === 'freeze';
    ST.actors.slice().forEach((a) => M.startle(a, freeze));
  }
  function unwarn() {
    if (!warned || loud) return;
    warned = false;
    setAlarm(0);
    ST.actors.slice().forEach((a) => { if (a.state === 'startled') { M.relief(a); a.backIn = 1.4; } });
  }

  /* ───────── 시끄러울 때 (4-3) ───────── */
  function goLoud() {
    loud = true;
    warned = true;
    streak = 0;
    if (pending) { pending = null; acc = nextAt; }   // 예고만 하고 못 온 희귀 친구는 조용해지면 다시 뽑는다
    fleeIn = FLEE_FIRST;
    fledOnce = false;
    setAlarm(2);
    Shh.weather.set(true);                                    // L1: 테마별 날씨
    const freeze = S.get('tooLoud') === 'freeze';
    ST.actors.slice().forEach((a) => M.startle(a, freeze));   // L1: '!' 말풍선 + 몸이 굳음 / L3: 숨쉬기만
  }
  function calm() {
    loud = false;
    warned = false;
    setAlarm(0);
    Shh.weather.set(false);                                   // L4: 1.5초 동안 걷힘
    ST.actors.slice().forEach((a) => { if (a.state === 'startled') { M.relief(a); a.backIn = 1.4; } });
  }
  /* L2: 희귀 친구가 가장 늦게 도망간다. 12-03: 덤불·땅속이 아니라 화면 밖으로 달아난다(stage.fleeExit) */
  function fleeSome(n) {
    const rank = { common: 0, uncommon: 1, rare: 2 };
    const list = ST.actors.filter((a) => a.state === 'startled').map((a) => ({ a, k: rank[a.sp.rarity] + Math.random() * 0.9 })).sort((p, q) => p.k - q.k);
    list.slice(0, n).forEach((p) => {
      if (!p.a.preview) fled[p.a.id] = true;
      M.flee(p.a, ST.fleeExit(p.a)).then(() => { ST.remove(p.a); syncCount(); });
    });
    syncCount();
  }

  /* ───────── 가끔 하는 행동 (6-2): 하품·기지개·친구 쪽 보기 ───────── */
  function bit(a) {
    const k = pick(['yawn', 'stretch', 'look']);
    if (k === 'look') {
      let best = null;
      ST.actors.forEach((b) => { if (b !== a && b.state !== 'gone') { const d = Math.abs(b.x - a.x); if (!best || d < best.d) best = { b, d }; } });
      if (best) M.sometimes(a, 'look', best.b);
    } else M.sometimes(a, k);
  }
  /* 돌아다니기 (12-03): 땅·물·우주 친구는 서식지 안 다른 자리로, 나뭇가지·지붕의 새는 하늘을 돌아 다른 가지로.
     12-09 사용자 「새 동선을 다양하게」: 새(forage가 있는 종)는 가끔(30%) 땅에 내려와 7~14초 놀다가 빈 가지로 돌아간다.
     'hop'은 콩콩 뛰며 쪼고, 'sit'은 내려앉아 쉰다. 'stay'를 돌려주면 움직이지 않고 기다린다(움직이는 수에 넣지 않음) */
  const FORAGE_CHANCE = 0.3, GROUND_SEC = [7, 14];
  function wander(a) {
    if (a.home) {
      if (a.sp.move !== 'fly') return false;
      const fg = a.sp.forage;
      if (a.zone !== a.home) {   // 땅에 내려와 있다
        if ((a.groundLeft || 0) > 0 || !fly(a, ST.flight(a))) {   // 놀 시간이 남았거나 빈 가지가 없으면 땅에서 더
          if (fg !== 'hop') { a.roamIn = rnd(1.5, 3); return 'stay'; }
          return stroll(a);
        }
        return true;
      }
      if (fg && Math.random() < FORAGE_CHANCE) {
        const to = ST.landing(a);
        if (to && fly(a, to)) { a.groundLeft = rnd(GROUND_SEC[0], GROUND_SEC[1]); return true; }
      }
      return fly(a, ST.flight(a));
    }
    return stroll(a);
  }
  /* 12-09 사용자 「겹쳐서 한 마리만 보임 — 다른 맵도 점검」: 우주(고리 행성·북두칠성·은하수 곁)·붐비는 물속에서
     쉬는 친구가 다른 친구 뒤에 몸의 반 넘게 가려진 채 오래(실측 최장 15초) 있었다.
     둘 다 쉬는 중에 뒤에 그려지는 쪽(zOf가 작은 쪽)이 반 넘게 가려졌으면 그 친구를 먼저 움직인다.
     앞으로 지나가는 친구(날거나 걷는 중)는 세지 않는다 — 스쳐 갈 때마다 앉은 새가 날아오르지 않게. 상자는 발 x±몸 0.25배, 키 tall */
  function coveredSet() {
    const out = new Set();
    const B = [];
    ST.actors.forEach((a) => {
      if (a.state === 'gone' || a.state === 'leaving' || a.state === 'fleeing') return;
      const k = Shh.char.basePx(a.id) * (a.s || 1), h = k * ((a.sp.tall || 140) / 200);
      B.push({ a, x0: a.x - k * 0.25, x1: a.x + k * 0.25, y0: a.y - h, y1: a.y, area: k * 0.5 * h, z: +ST.zOf(a) });
    });
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j];
      const w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0); if (w <= 0) continue;
      const h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (h <= 0) continue;
      const back = p.z < q.z ? p : q, front = back === p ? q : p;
      if (front.a.state === 'idle' && w * h > back.area * 0.5) out.add(back.a);
    }
    return out;
  }
  function stroll(a) {
    const to = ST.roam(a);
    if (!to) return false;
    a.goal = to;
    return M.roam(a, to);
  }
  function fly(a, to) {
    if (!to) return false;
    if (a.zone === a.home) a.recent = [[a.x, a.y]].concat(a.recent || []).slice(0, 2);   // 방금 앉았던 두 자리는 덜 고른다
    a.goal = { x: to.x, y: to.y, s: to.s, zone: to.zone };
    a.band = to.band;   // 다른 새가 다른 높이로 날도록(stage.skyBand)
    M.sometimes(a, 'flight', to);
    return true;
  }

  /* ───────── 미리보기 (A8) ───────── */
  function preview() {
    if (previewing) { endPreview(); return; }
    /* 등장 친구 설정대로: 기본 친구 · 기본 + 그림 친구 · 그림 친구만(그림이 없으면 기본) */
    const base = (Shh.speciesOf[ST.themeId] || []).slice(), drawn = Shh.drawings ? Shh.drawings.ids() : [], mode = S.get('friends.mode');
    const ids = !drawn.length || mode === 'base' ? base : (mode === 'only' ? drawn : base.concat(drawn));
    previewing = { ids, i: 0, left: 0, actors: [] };
    $('preview-note').hidden = false;
    Shh.emit('preview', true);
  }
  function endPreview(now) {
    if (!previewing) return;
    previewing.actors.forEach((a) => { if (!a || a.state === 'gone') return; if (now) ST.remove(a); else M.leave(a, ST.exit(a)).then(() => ST.remove(a)); });
    previewing = null;
    $('preview-note').hidden = true;
    Shh.emit('preview', false);
  }

  /* ───────── 가벼운 모드 (6-5): 프레임이 5초 넘게 25ms를 넘기면 켠다 ───────── */
  let avg = 16.7, slowFor = 0, lastAt = 0;
  function perf(ms) {
    const now = performance.now(), gap = now - lastAt;
    lastAt = now;
    if (document.body.classList.contains('lite')) return;
    if (document.hidden || gap > 250) { avg = 16.7; slowFor = 0; return; }   // 탭이 가려졌던 구간은 세지 않는다
    avg = avg * 0.95 + gap * 0.05;
    slowFor = avg > 25 ? slowFor + gap / 1000 : 0;
    if (slowFor >= 5) setLite(true);
  }
  function setLite(on) {
    if (document.body.classList.contains('lite') === on) return;
    document.body.classList.toggle('lite', on);
    slowFor = 0; avg = 16.7;
    ST.refreshScene();
    ST.actors.forEach((a) => { if (a.state === 'idle') M.startIdle(a); });
    Shh.emit('lite', on);
  }

  /* ───────── 한 프레임 ───────── */
  function step(dt) {
    const st = Shh.state;
    if (!st.started || st.paused) return;   // U6: 등장·도망 멈춤. 캐릭터의 대기 동작은 계속된다

    if (previewing && !loud) {
      previewing.left -= dt;
      if (previewing.left <= 0) {
        if (previewing.i < previewing.ids.length) {
          previewing.actors.push(arrive(previewing.ids[previewing.i++], { preview: true }));
          previewing.left = previewing.i < previewing.ids.length ? PREVIEW_GAP : PREVIEW_HOLD;
        } else endPreview();
      }
    }

    if (loud) {
      if (S.get('tooLoud') !== 'runaway') return;   // L3: 아무도 떠나지 않는다
      fleeIn -= dt;
      if (fleeIn <= 0) {                            // L2: 2초 뒤 1마리, 이후 5초마다 1~2마리
        fleeSome(fledOnce ? pick([1, 2]) : 1);
        fledOnce = true;
        fleeIn = FLEE_EVERY;
      }
      return;
    }

    /* 12-03 경고: 조마조마가 어느 정도 이어지면(게이지 35%) 친구들이 깜짝 놀란다. 조용해지면(judge 'quiet') 안도 */
    if (!warned && st.judge === 'tense' && Shh.judge && Shh.judge.gauge >= WARN_AT) warn();

    streak += dt;
    if (streak > today.bestQuiet) today.bestQuiet = streak;

    /* 돌아다니기: 조용할 때만. 한꺼번에 움직이는 친구는 3분의 1쯤(가벼운 모드는 5분의 1, 쉬는 시간 2.5배).
       12-03 실측: 30마리 중 13마리가 함께 걸으면 1080p에서도 40fps대로 떨어져 11마리(35%)로 줄였다 */
    const roamOk = !warned && (st.judge === 'quiet' || st.judge === 'recover');
    const lite = document.body.classList.contains('lite');
    let movers = 0;
    ST.actors.forEach((a) => { if (a.roaming || a.flying) movers++; });
    const cap = Math.max(3, Math.ceil(ST.actors.length * (lite ? 0.2 : 0.35)));
    const covered = roamOk ? coveredSet() : null;
    for (let i = ST.actors.length - 1; i >= 0; i--) {
      const a = ST.actors[i];
      if (a.backIn > 0) {   // 놀라서 멈춘 자리가 덤불 뒤·화면 끝이면 제자리로 마저 나온다
        a.backIn -= dt;
        if (a.backIn <= 0 && a.state === 'idle' && a.goal && !a.zone.points && Math.hypot(a.goal.x - a.x, a.goal.y - a.y) > 40 && M.roam(a, a.goal)) movers++;
        continue;
      }
      if (a.state !== 'idle' || !roamOk) { a.calmFor = 0; a.coverFor = 0; continue; }
      a.calmFor = (a.calmFor || 0) + dt;   // 제자리에 서 있은 초
      if (a.groundLeft > 0) a.groundLeft -= dt;   // 땅에 내려온 새가 놀 시간(12-09)
      a.coverFor = covered.has(a) ? (a.coverFor || 0) + dt : 0;   // 가려진 채 쉰 초(12-09)
      const restless = a.calmFor >= RESTLESS * (lite ? 2 : 1) || a.coverFor >= COVER_SEC;   // 가려진 친구는 곧 비켜 간다
      a.roamIn = (a.roamIn === undefined ? rnd(1.5, 4) : a.roamIn) - dt;
      if (a.roamIn > 0 && !restless) continue;
      a.roamIn = rnd(ROAM_PAUSE[0], ROAM_PAUSE[1]) * (lite ? 2.5 : 1);
      /* 12-03 실측: 하품 차례·자리 꽉 참·갈 곳 못 찾음이 겹치면 20초 넘게 서 있었다(사파리 아기 코끼리 22.5초).
         그래서 이 셋은 다음 차례를 짧게 잡는다 */
      if (movers >= cap + (restless ? 2 : 0)) { a.roamIn = rnd(0.6, 1.4) * (lite ? 2 : 1); continue; }   // 움직이는 친구가 많으면 자리가 나는 대로 곧(오래 서 있던 친구는 두 자리 더)
      if (!restless && Math.random() < BIT_CHANCE) { bit(a); a.roamIn = rnd(1.4, 2.6) * (lite ? 2 : 1); continue; }
      const w = wander(a);
      if (w === true) movers++;
      else if (!w) a.roamIn = rnd(0.5, 1.2);   // 갈 자리를 못 찾으면 금방 다시 찾는다
    }

    if (pending) {
      pending.left -= dt;
      if (pending.left <= 0) { const id = pending.id; pending = null; arrive(id); }
      return;
    }
    if (st.judge !== 'quiet' || previewing) return;   // A1
    acc += dt;
    if (acc < nextAt) return;
    acc = 0;
    nextAt = interval();
    const id = choose();
    if (!id) return;
    if (Shh.species[id].rarity === 'rare') { pending = { id, left: RARE_NOTICE }; glow(); }
    else arrive(id);
  }
  G.ticker.add((time, deltaMs) => {
    perf(deltaMs);
    step(Math.min(0.1, (deltaMs || 16.7) / 1000));
  });

  /* ───────── 이벤트 ───────── */
  Shh.on('judge', (ev) => {
    if (!Shh.state.started) return;
    if (ev.state === 'loud') goLoud();
    else if (ev.prev === 'loud') calm();
    else if (ev.state === 'quiet') unwarn();
  });
  Shh.on('start', () => {
    if (begun) return;
    begun = true;
    acc = 0; nextAt = rnd(FIRST_SEC[0], FIRST_SEC[1]);
  });
  /* U7 처음부터: 친구들이 인사하며 퇴장, 누적기·오늘 기록 초기화(도감은 유지) */
  Shh.on('restart', () => {
    endPreview();
    pending = null;
    if (loud) { loud = false; Shh.weather.set(false); }
    warned = false;
    setAlarm(0);
    ST.actors.slice().forEach(depart);
    acc = 0; nextAt = rnd(FIRST_SEC[0], FIRST_SEC[1]);
    fled = {}; today = fresh(); streak = 0;
    syncCount();
  });
  Shh.on('theme', () => {
    endPreview(true);
    pending = null;
    fled = {};
    G.delayedCall(0.5, syncCount);
  });
  Shh.on('drawings', () => syncCount());   // 그림 친구를 지우면 장면에서도 빠진다
  Shh.on('settings', (ev) => {
    /* 시끄러운 도중에 '장면이 멈춰요'로 바꾸면 그 자리에서 숨쉬기만 하게 한다 */
    if (loud && ev && (ev.path === 'tooLoud' || ev.path === '*')) {
      const freeze = S.get('tooLoud') === 'freeze';
      ST.actors.forEach((a) => { if (a.state === 'startled') M.startle(a, freeze); });
    }
  });

  Shh.spawner = {
    preview, endPreview, setLite, arrive, choose,
    get previewing() { return !!previewing; },
    get loud() { return loud; },
    get progress() { return { acc, nextAt }; },
    today: () => ({ met: today.met, ids: today.ids.slice(), newIds: today.newIds.slice(), bestQuiet: today.bestQuiet }),
    /* 개발·시험용: 시간을 손으로 흘려 보낸다 */
    step(sec) { for (let t = 0; t < sec; t += 0.1) step(0.1); }
  };
})();
