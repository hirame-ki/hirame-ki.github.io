// 제작자 칩과 오픈톡방 칩 (12-15 사용자 요청, PRD FC-7)
// - 평소에는 로고만 보이고, 마우스가 가까이 오면(칩 둘레 12px) 천천히 옆으로 펼쳐져 글이 나온다. 누르면 새 창으로 연다.
// - PC: 상단 바 오른쪽 끝. 펼쳐질 때 왼쪽으로 자라고 상단 바의 다른 것을 밀지 않는다(자리는 로고 두 개만큼만 잡는다).
// - 휴대폰(좁은 화면): 화면 맨 아래(패널 아래)에 로고 둘만 둔다. 상단 바는 화면을 내려도 따라오는 자리라 넣지 않았다
//   (360px 폰에서 단계 글과 붙고, 344px 에서는 줄이 넘어갔다). 마우스가 없으므로 한 번 누르면 펼쳐지고(다른 칩은 잠깐 숨는다),
//   펼쳐진 칩을 다시 누르면 연다. 다른 곳을 누르거나 6초가 지나면 접힌다. 다음 단추 가까이에 있어도 잘못 눌러 바로 넘어가지 않는다.
// - 사진·영상·이름과는 상관없는 바깥 링크다. 누르기 전에는 그 사이트에 아무것도 보내지 않는다.
import { logo } from './icons.js';

export const WHO = [
  { id: 'insta', label: '제작', name: '@hirame.ki', href: 'https://www.instagram.com/hirame.ki/', say: '제작 @hirame.ki, 인스타그램 프로필 열기(새 창)' },
  { id: 'kakao', label: '톡방 운영자', name: '@hirame.ki', href: 'https://open.kakao.com/o/pfvtbDKi', say: '톡방 운영자 @hirame.ki, 카카오톡 오픈톡방 열기(새 창)' },
];
const STAY = 6000; // 손가락으로 펼친 칩이 저절로 접힐 때까지(ms)

const chip = (w) => `<a class="who" data-who="${w.id}" href="${w.href}" target="_blank" rel="noopener noreferrer" aria-label="${w.say}">`
  + `<span class="who-logo" aria-hidden="true">${logo(w.id)}</span>`
  + `<span class="who-text" aria-hidden="true"><span class="who-in"><i>${w.label}</i><b>${w.name}</b></span></span></a>`;

export function renderWho() {
  const hosts = [...document.querySelectorAll('[data-who-set]')];
  for (const host of hosts) host.innerHTML = `<div class="who-row">${WHO.map(chip).join('')}</div>`;
  const chips = hosts.flatMap((host) => [...host.querySelectorAll('.who')]);
  let timer = 0;
  const close = () => { clearTimeout(timer); for (const a of chips) a.classList.remove('open'); };
  for (const a of chips) {
    // 손가락(펜 포함)으로 누른 것인지 적어 둔다. 마우스는 가까이 오면 이미 펼쳐져 있으므로 바로 연다.
    a.addEventListener('pointerdown', (e) => { a._touch = e.pointerType !== 'mouse'; });
    a.addEventListener('click', (e) => {
      if (!a._touch) return;
      if (a.classList.contains('open')) { close(); return; } // 펼쳐진 칩을 누르면 연다(링크가 그대로 열린다)
      e.preventDefault();
      close(); a.classList.add('open');
      timer = setTimeout(close, STAY);
    });
  }
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest || !e.target.closest('.who')) close(); }, true);
}
