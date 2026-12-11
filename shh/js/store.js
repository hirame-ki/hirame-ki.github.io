/* 쉿! 친구들이 와요 — store.js
   저장·불러오기·버전 이전 (PRD 4-9 G1, 8-3). 이 브라우저(localStorage)에만 둔다. */
(function () {
  'use strict';

  const PREFIX = 'shh.v1.';
  const KEY_SETTINGS = PREFIX + 'settings';
  const KEY_CLASSES = PREFIX + 'classes';
  const KEY_ONBOARDED = PREFIX + 'onboarded';
  const KEY_MIC_PREF = PREFIX + 'micMode';
  const VERSION = 1;

  /* 8-3 설정 형식 */
  const DEFAULTS = {
    version: VERSION,
    themeId: 'christmas',   /* 처음 열 때 크리스마스 맵 (12-09) — 이미 쓰던 기기는 저장된 맵 그대로 */
    classId: 'c1',
    mic: { deviceId: 'default', echo: 'all' },
    meter: {
      threshold: 50, preset: 'whisper', showOnScreen: false,
      showBar: true, barSize: 'M',   // 화면 소리 막대 0~100 (12-08 사용자 요청)
      /* 12-09 사용자 요청: 소리 민감도 −10~10(한 칸 1.5dB, mic.js toPct) · 목소리 크기 단계별 기준선(ui.js) */
      sens: 0, showStep: true,
      stepAt: { silent: 30, whisper: 50, pair: 65, group: 80 },
      calib: { floorDb: -60, talkDb: -35, soundKey: null }
    },
    tooLoud: 'runaway',
    warnFx: true,            // 시끄러울 때 붉은 가장자리·화면 쿵쿵 (12-03 사용자 요청)
    arrivalMin: 5,
    /* 등장 친구 (12-08 사용자 요청): 'base' 기본 친구만 · 'mix' 기본 + 우리 반 그림 친구 · 'only' 그림 친구만 (drawings.js) */
    friends: { mode: 'base', tags: true },   // tags: 그림 친구 이름표 보이기 (12-09)
    /* 오늘의 목표 (12-09 사용자 요청, goal.js): 친구 target마리가 모이면 축하. reward는 달성하면 보여 줄 약속(16자) */
    goal: { on: false, target: 10, reward: '' },
    count: { show: true, mode: 'total' },
    ambient: { on: true, master: 30, layers: [{ id: 'fire', vol: 40 }, { id: 'wind', vol: 25 }, { id: 'sleigh', vol: 25 }] },   // 처음 여는 맵(크리스마스) 기본 소리
    sfx: { on: true, vol: 30 },
    timer: { lastSec: 2400, display: 'numbers', size: 'M', chime: true, soundOn: false, soundOff: false },
    sign: { text: '집중 시간', icon: 'pencil', visible: true, size: 'M', pos: [0.5, 0.12] },
    /* hideButtons: 가만히 있으면 단추 숨기기 'full'(전체 화면에서만) | 'always' | 'never'
       glass: 작동 중 창 투명도 0~90% (12-08 사용자 요청) */
    ui: { reducedMotion: 'auto', hideButtons: 'full', glass: 0, maxOnStage: 30, splash: true }
  };

  const DEFAULT_CLASSES = { list: [{ id: 'c1', name: '1반' }], records: {} };

  const clone = (v) => JSON.parse(JSON.stringify(v));
  const cleanName = (v) => String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 8);
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

  /* 기본값 위에 저장값을 덮는다. 배열은 통째로 바꾼다. 기본값에 없는 키는 버린다. */
  function merge(base, saved) {
    const out = clone(base);
    if (!isObj(saved)) return out;
    Object.keys(out).forEach((k) => {
      if (!(k in saved) || saved[k] === undefined) return;
      if (isObj(out[k])) out[k] = merge(out[k], saved[k]);
      else if (out[k] === null || saved[k] === null || typeof out[k] === typeof saved[k]) out[k] = saved[k];
    });
    return out;
  }

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (err) { return false; }   // 저장 공간이 막혀 있어도 화면은 계속 동작
  }

  /* 나중에 형식이 바뀌면 여기서 옮긴다 */
  function migrate(saved) {
    if (!isObj(saved)) return null;
    /* 12-08: ui.autoHide(참·거짓) → ui.hideButtons */
    if (isObj(saved.ui) && typeof saved.ui.autoHide === 'boolean' && saved.ui.hideButtons === undefined) {
      saved.ui.hideButtons = saved.ui.autoHide ? 'full' : 'never';
    }
    return saved;
  }

  let data = merge(DEFAULTS, migrate(read(KEY_SETTINGS)));
  data.version = VERSION;

  let classes = (function () {
    const saved = read(KEY_CLASSES);
    if (!isObj(saved) || !Array.isArray(saved.list) || !saved.list.length) return clone(DEFAULT_CLASSES);
    if (!isObj(saved.records)) saved.records = {};
    return saved;
  })();
  if (!classes.list.some((c) => c.id === data.classId)) data.classId = classes.list[0].id;

  function walk(path) {
    const keys = path.split('.');
    let node = data;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!isObj(node[keys[i]])) return null;
      node = node[keys[i]];
    }
    return { node, key: keys[keys.length - 1] };
  }

  Shh.store = {
    defaults: () => clone(DEFAULTS),
    all: () => data,

    get(path) {
      const at = walk(path);
      return at ? at.node[at.key] : undefined;
    },

    /* 값을 바꾸고 저장한 뒤 'settings' 이벤트를 낸다 */
    set(path, value) {
      const at = walk(path);
      if (!at) return;
      if (JSON.stringify(at.node[at.key]) === JSON.stringify(value)) return;
      at.node[at.key] = value;
      write(KEY_SETTINGS, data);
      Shh.emit('settings', { path, value });
    },

    /* 여러 값을 한 번에 (이벤트는 한 번) */
    patch(pairs) {
      let changed = false;
      Object.keys(pairs).forEach((path) => {
        const at = walk(path);
        if (!at || JSON.stringify(at.node[at.key]) === JSON.stringify(pairs[path])) return;
        at.node[at.key] = pairs[path];
        changed = true;
      });
      if (!changed) return;
      write(KEY_SETTINGS, data);
      Shh.emit('settings', { path: '*' });
    },

    classes: () => classes,
    currentClass: () => classes.list.find((c) => c.id === data.classId) || classes.list[0],
    saveClasses() { write(KEY_CLASSES, classes); Shh.emit('classes'); },

    /* 반·테마별 도감 기록 { 종id: { n: 만난 횟수, first: 'YYYY-MM-DD' } } */
    record(themeId, classId) {
      const rec = classes.records[classId || data.classId];
      return (rec && rec[themeId]) || {};
    },

    /* 친구를 만났다고 적는다 (4-7 C2). 돌려주는 값: { isNew, n } */
    meet(themeId, spId) {
      const cid = data.classId;
      const rec = classes.records[cid] = classes.records[cid] || {};
      const th = rec[themeId] = rec[themeId] || {};
      const isNew = !th[spId];
      if (isNew) {
        const d = new Date();
        th[spId] = { n: 0, first: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
      }
      th[spId].n += 1;
      write(KEY_CLASSES, classes);
      Shh.emit('classes');
      return { isNew, n: th[spId].n };
    },

    /* 반 프로필 (4-7 C4). 저장하는 것은 반 이름뿐이다 (11장) */
    addClass(name) {
      const id = 'c' + Date.now().toString(36);
      classes.list.push({ id, name: cleanName(name) || (classes.list.length + 1) + '반' });
      this.saveClasses();
      this.set('classId', id);
      return id;
    },
    renameClass(id, name) {
      const c = classes.list.find((x) => x.id === id);
      if (!c || !cleanName(name)) return;
      c.name = cleanName(name);
      this.saveClasses();
    },
    deleteClass(id) {
      if (classes.list.length < 2) return false;
      classes.list = classes.list.filter((c) => c.id !== id);
      delete classes.records[id];
      if (data.classId === id) this.set('classId', classes.list[0].id);
      this.saveClasses();
      return true;
    },
    resetClass(id) {   // C7
      delete classes.records[id];
      this.saveClasses();
    },

    /* 내보내기·가져오기 (C6) */
    exportData() {
      return { app: 'shh-friends', version: VERSION, exported: new Date().toISOString(), classes: clone(classes), classId: data.classId };
    },
    importData(obj) {
      if (!isObj(obj) || obj.app !== 'shh-friends' || !isObj(obj.classes) || !Array.isArray(obj.classes.list) || !obj.classes.list.length) return false;
      const list = [], records = {};
      obj.classes.list.slice(0, 30).forEach((c, i) => {
        if (!isObj(c)) return;
        const id = /^c[a-z0-9]{1,12}$/.test(c.id) ? c.id : 'c' + (i + 1);
        if (list.some((x) => x.id === id)) return;
        list.push({ id, name: cleanName(c.name) || (i + 1) + '반' });
        const src = isObj(obj.classes.records) && isObj(obj.classes.records[c.id]) ? obj.classes.records[c.id] : {};
        const rec = {};
        Object.keys(src).forEach((themeId) => {
          if (!Shh.themes[themeId] || !isObj(src[themeId])) return;
          const out = {};
          Object.keys(src[themeId]).forEach((spId) => {
            const r = src[themeId][spId], sp = Shh.species && Shh.species[spId];
            if (!sp || sp.theme !== themeId || !isObj(r)) return;
            const n = Math.max(1, Math.min(99999, Math.round(Number(r.n) || 1)));
            out[spId] = { n, first: /^\d{4}-\d{2}-\d{2}$/.test(r.first) ? r.first : '' };
          });
          if (Object.keys(out).length) rec[themeId] = out;
        });
        records[id] = rec;
      });
      if (!list.length) return false;
      classes = { list, records };
      write(KEY_CLASSES, classes);
      if (!list.some((c) => c.id === data.classId)) { data.classId = list.some((c) => c.id === obj.classId) ? obj.classId : list[0].id; write(KEY_SETTINGS, data); }
      Shh.emit('classes');
      Shh.emit('settings', { path: '*' });
      return true;
    },

    /* 보정할 때 켜져 있던 백색소음 (4-2 N7). 예: "wind:60+birds:25@30", 꺼져 있으면 "off" */
    ambientKey() {
      const a = data.ambient;
      if (!a.on || !a.layers.length || !a.master) return 'off';
      return a.layers.map((l) => l.id + ':' + l.vol).join('+') + '@' + a.master;
    },

    /* 지난번에 고른 방식: 'mic' | 'manual' | null(처음) */
    micPref: () => { try { return localStorage.getItem(KEY_MIC_PREF); } catch (e) { return null; } },
    setMicPref(v) { try { localStorage.setItem(KEY_MIC_PREF, v); } catch (e) { /* 무시 */ } },

    onboarded: () => { try { return localStorage.getItem(KEY_ONBOARDED) === '1'; } catch (e) { return false; } },
    setOnboarded(v) {
      try { v ? localStorage.setItem(KEY_ONBOARDED, '1') : localStorage.removeItem(KEY_ONBOARDED); } catch (e) { /* 무시 */ }
    },

    /* 11장: 모든 기록 지우기 — 이 앱의 키만 지운다 */
    clearAll() {
      try {
        Object.keys(localStorage).filter((k) => k.indexOf(PREFIX) === 0).forEach((k) => localStorage.removeItem(k));
      } catch (e) { /* 무시 */ }
    }
  };
})();
