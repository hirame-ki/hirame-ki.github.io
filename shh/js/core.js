/* 쉿! 친구들이 와요 — core.js
   전역 객체 Shh, 이벤트 버스, 앱 상태 (PRD 8-2) */
(function () {
  'use strict';

  const q = new URLSearchParams(location.search);
  const listeners = {};

  const Shh = {
    version: '0.1.0',
    debug: q.get('debug') === '1',   // 8-7
    fast: q.get('fast') === '1',     // 8-7

    themes: {},
    themeOrder: [],

    /* 저장하지 않는, 지금 이 화면의 상태 */
    state: {
      started: false,          // 첫 실행 안내를 마쳤는지
      paused: false,           // 4-8 U6
      micMode: 'none',         // 'none' | 'mic' | 'manual'(마이크 없이, 4-10)
      judge: 'quiet',          // 'quiet' | 'tense' | 'loud' | 'recover' (1단계에서 judge.js가 바꿈)
      shh: false,              // 마이크 없는 모드의 '쉿!' (4-10 M2)
      calibrating: false,      // 보정 중 (4-2 N6) — 판정을 멈춘다
      alarm: 0,                // 경고 단계 0 평소 · 1 조마조마 경고 · 2 시끄러움 (12-03, spawner.js → alarm.js)
      fullscreen: false,
      count: { total: 0, now: 0 }   // 4-1 A9
    },

    on(name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
      return () => Shh.off(name, fn);
    },
    off(name, fn) {
      const list = listeners[name];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    emit(name, data) {
      (listeners[name] || []).slice().forEach((fn) => {
        try { fn(data); } catch (err) { console.error('[Shh] ' + name, err); }
      });
    },

    /* 테마 등록 (8-3). themes/*.js 가 부른다. */
    defineTheme(def) {
      if (!def || !def.id) return;
      if (!Shh.themes[def.id]) Shh.themeOrder.push(def.id);
      Shh.themes[def.id] = Object.assign(
        { rarityCount: { common: 6, uncommon: 4, rare: 2 }, ambient: [] },
        def
      );
    },
    theme(id) {
      return Shh.themes[id] || Shh.themes[Shh.themeOrder[0]];
    },

    /* 떠 있는 서식지(물속·우주·하늘 air): 바닥 먼지가 없고, 앞뒤 순서는 크기로 정한다 */
    floats(sp) { return sp.habitat === 'water' || sp.habitat === 'space' || sp.habitat === 'air'; },
    /* 헤엄치듯 떠다니며 옮겨 가는 친구: 물속 친구 모두 + 우주·하늘에서 move가 swim인 친구(위성·행성·혜성) */
    swims(sp) { return sp.habitat === 'water' || ((sp.habitat === 'space' || sp.habitat === 'air') && sp.move === 'swim'); }
  };

  /* 백색소음 14종 이름표 (4-4 W1 11종 + 새 테마 3종). 합성은 ambient.js */
  Shh.SOUNDS = [
    { id: 'white', name: '화이트 노이즈' },
    { id: 'pink', name: '핑크 노이즈' },
    { id: 'brown', name: '브라운 노이즈' },
    { id: 'rain', name: '빗소리' },
    { id: 'waves', name: '파도' },
    { id: 'stream', name: '시냇물' },
    { id: 'wind', name: '바람' },
    { id: 'birds', name: '새소리' },
    { id: 'crickets', name: '풀벌레' },
    { id: 'fire', name: '모닥불' },
    { id: 'chime', name: '풍경 소리' },
    /* 새 테마(12-03) 기본 소리 */
    { id: 'savanna', name: '사바나 초원' },
    { id: 'sleigh', name: '썰매 방울' },
    { id: 'hum', name: '우주 울림' }
  ];

  /* 기준선 프리셋 (4-2 N3, 초기값) → 12-09 사용자 요청으로 목소리 크기 0~3단계. 기준선은 단계마다 설정(meter.stepAt)에 기억한다 */
  Shh.PRESETS = [
    { id: 'silent', step: 0, name: '침묵', desc: '말하지 않기', threshold: 30 },
    { id: 'whisper', step: 1, name: '속삭임', desc: '짝에게만 들리게', threshold: 50 },
    { id: 'pair', step: 2, name: '짝 대화', desc: '둘이서 이야기', threshold: 65 },
    { id: 'group', step: 3, name: '모둠 활동', desc: '모둠끼리 이야기', threshold: 80 }
  ];

  window.Shh = Shh;
})();
