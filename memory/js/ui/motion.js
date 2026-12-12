// 화면 모션 도우미 (PRD 6.5). 모두 transform 과 opacity 만 움직이고, 움직임 줄이기 설정이면 바로 끝 모습을 보인다.
// - rollHTML: 글자 롤. 글자를 한 자씩 감싸 두고, CSS 가 마우스를 올렸을 때 위로 굴린다(.rc::after 가 같은 글자를 아래에서 올린다).
//   화면 글자(textContent)와 읽어 주는 이름은 그대로다(::after 의 글자는 content 의 대체 글자를 비워 읽지 않게 한다).
// - reveal: 줄 단위 등장. 가려진 줄 안에서 글자가 아래에서 올라온다.
import { reducedMotion } from '../util.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 글자 롤 마크업. enter 가 참이면 글자가 바뀐 때이므로 아래에서 한 번 굴러 올라온다.
export function rollHTML(text, enter = false) {
  const chars = [...String(text)].map((c, i) => (c === ' ' ? ' ' : `<span class="rc" data-t="${esc(c)}" style="--i:${i}"><i>${esc(c)}</i></span>`)).join('');
  return `<span class="roll${enter && !reducedMotion() ? ' in' : ''}">${chars}</span>`;
}

// el 의 글자를 text 로 바꾸고, animate 가 참이면 아래에서 올라오게 한다.
export function reveal(el, text, animate = true) {
  const line = document.createElement('span'), inner = document.createElement('span');
  line.className = 'rv' + (animate && !reducedMotion() ? ' go' : '');
  inner.textContent = text;
  line.append(inner);
  el.textContent = '';
  el.append(line);
}
