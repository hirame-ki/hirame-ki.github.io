// HEIC를 JPEG로 바꾸기 (PRD 8.2, 8.4): heic-to 1.6.7 CSP 빌드를 HEIC가 들어올 때만 불러온다.
// 시안의 ensureHeic 그대로, 불러오기에 실패하면 다음에 다시 시도한다.
const HEIC_URL = 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/csp/heic-to.js';
let heicP = null;
export const ensureHeic = () => heicP || (heicP = import(HEIC_URL).then((m) => m.heicTo).catch((e) => { heicP = null; throw e; }));
