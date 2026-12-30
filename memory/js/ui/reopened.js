// 페이지가 저절로 다시 열렸을 때 알리기 (PRD F1-24, 2026-12-30 사용자 보고: 사파리에서 사진을 더 넣으려고 하면 첫 화면으로 나가진다)
// 휴대폰 브라우저는 메모리가 모자라면 탭을 끝냈다가 처음부터 다시 연다. 사진은 저장하지 않으므로 모두 빠지고, 아무 말 없이 첫 화면이 나온다.
// 페이지가 막을 수 없는 일이라, 다시 열리면 오프닝을 건너뛰고 사진 넣기(2단계)로 가서 무슨 일이 있었는지와 할 일을 알린다.
// - 넣은 사진과 영상의 '수'만 sessionStorage 에 적어 둔다(탭을 닫으면 없어진다). 사진, 이름, 파일 이름은 적지 않는다.
// - 사용자가 닫거나 새로고침하면 pagehide 가 와서 지운다. 브라우저가 탭을 끝내면 오지 않으므로 적힌 것이 남는다.
// - 오프닝을 건너뛰는 일은 문서 머리의 splash-gate.js 가 같은 열쇠를 보고 한다.
import { $ } from '../util.js';
import { S, on } from '../state.js';
import { icon } from './icons.js';

const KEY = 'class-year-live';
const count = () => { const real = S.items.filter((i) => !i.sample), v = real.filter((i) => i.type === 'video').length; return [real.length - v, v]; };
function note() { try { const n = count(); if (n[0] || n[1]) sessionStorage.setItem(KEY, n.join()); else sessionStorage.removeItem(KEY); } catch (e) { /* 저장소 없음 */ } }

// 지난번에 저절로 닫혔으면 안내를 띄우고 true
export function bindReopened() {
  let last = null;
  try { last = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { /* 저장소 없음 */ }
  on('items', note);
  addEventListener('pagehide', () => { try { sessionStorage.removeItem(KEY); } catch (e) { /* 저장소 없음 */ } });
  addEventListener('pageshow', (e) => { if (e.persisted) note(); }); // 뒤로 가기로 그대로 되살아났다
  const m = /^(\d{1,5}),(\d{1,5})$/.exec(last || '');
  if (!m) return false;
  const what = [+m[1] && `사진 ${+m[1]}장`, +m[2] && `영상 ${+m[2]}개`].filter(Boolean).join('과 '), box = $('#reopened'), text = document.createElement('div'), b = document.createElement('b');
  b.textContent = '페이지가 다시 열려서 사진이 빠졌어요';
  text.append(b, ...[
    `넣어 둔 ${what}를 다시 골라 주세요. 사진은 어디에도 저장하지 않아서 페이지가 다시 열리면 사라져요. 고른 테마와 제목은 그대로예요.`,
    '기기의 메모리가 모자라면 브라우저가 페이지를 다시 열어요. 다른 앱과 탭을 닫고 10장쯤씩 나눠 넣어 보세요.',
  ].map((t) => { const p = document.createElement('p'); p.textContent = t; return p; }));
  box.innerHTML = `<span class="pw-ico">${icon('info', { size: 20 })}</span>`;
  box.append(text);
  box.hidden = false;
  return true;
}
