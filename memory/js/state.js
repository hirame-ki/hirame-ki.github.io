// 상태(S), 기본값(DEF), localStorage 저장·복원 (PRD 8.6)
// 시안 reference/prototype.html 의 '테마와 선택지'를 그대로 옮겼다.
// 사진, 영상, 음악 파일, 명렬표 이름, 챕터 제목은 저장하지 않는다. 저장하는 것은 S.opt(선택값과 문구 5개)뿐이다.
import { THEMES } from './engine/themes.js';

export const TR_NAMES = { Fade: '부드럽게', Dreamy: '꿈결', CrossZoom: '줌 블러', Directional: '밀어내기', Cube: '큐브', WaterDrop: '물방울', Swirl: '소용돌이', HeartWipe: '하트', PolkaDotsCurtain: '땡땡이', BookFlip: '책장 넘기기', Snapshot: '찰칵', PhotoDevelop: '사진 인화', FilmBurn: '필름 번', SlideProjector: '영사기', Clothesline: '빨랫줄', SketchDissolve: '연필 스케치', Highlighter: '형광펜', PaperFold: '종이 접기', CardDeal: '카드 펼치기', PetalGust: '벚꽃 바람', Snowflake: '눈송이' };
// 매거진~숲속 캠프는 테마의 프레임이다(themes2.js·themes3.js, 12-12 에 모두 새로 그림).
export const FRAMES = { theme: '테마 기본', full: '꽉 채우기', mag: '매거진', gallery: '전시회 액자', pop: '스낵 팝', motion: '사진 카드', line: '한 줄 드로잉', casa: '따뜻한 오후', road: '로드 무비', night: '심야 상영', mono: '흑백 사진관', disc: '앨범 재킷', window: '바탕화면', field: '운동회', bubble: '비눗방울', grid: '모눈 노트', mint: '민트 아침', ink: '파란 잉크', star: '별자리', neon: '네온 라임', wine: '와인빛 저녁', forest: '숲속 캠프', custom: '내 PNG 프레임' };
export const FXS = { auto: '계절 따라', petal: '벚꽃', snow: '눈', leaf: '낙엽', sparkle: '반짝이', confetti: '색종이', none: '없음' };
export const LOOKS = { theme: '테마 기본', none: '원본', warm: '따뜻하게', film: '필름', mono: '흑백', bright: '선명하게' };
export const SPEEDS = { fast: ['빠르게', 0.6], mid: ['보통', 0.9], slow: ['느리게', 1.3] };
export const MONTH_SUB = ['', '새해', '마무리', '새 학기, 첫 만남', '봄이 왔어요', '푸른 오월', '초여름', '한여름', '여름 방학', '2학기 시작', '가을', '늦가을', '겨울'];
export const DEF = { theme: 'pop', font: 'theme', trans: [], speed: 'mid', frame: 'theme', fx: 'auto', look: 'theme', stamp: null, dates: true, byMonth: true, byYear: false, startM: 3, fit: true, beat: true, clipA: true, psec: 3, csec: 5, res: '1080', fps: '30', quality: 'high', shape: 'wide', title: '우리 반의 1년', sub: '2026학년도 · 우리 반', msg: '1년 동안 정말 고마웠어!', from: '담임 선생님이', cast: '함께한 우리 반', splash: true }; // splash: 앱을 열 때 시작 소개(FC-5)
export const S = { items: [], chapters: {}, music: null, overlay: null, names: '', opt: { ...DEF } };
try { const o = JSON.parse(localStorage.getItem('class-year-video') || '{}'); for (const k of Object.keys(DEF)) if (k in o) S.opt[k] = o[k]; } catch (e) { /* 저장소 없음 */ }
if (!THEMES[S.opt.theme]) S.opt.theme = DEF.theme; // 옛 테마 이름이 저장돼 있으면 기본 테마로
if (!FRAMES[S.opt.frame]) S.opt.frame = 'theme';
if (!Array.isArray(S.opt.trans)) S.opt.trans = [];
export const START_MONTHS = [1, 2, 3]; // 한 해를 시작하는 달로 고를 수 있는 달(PRD F1-22)
if (!START_MONTHS.includes(S.opt.startM)) S.opt.startM = DEF.startM;
export function saveOpt() { try { localStorage.setItem('class-year-video', JSON.stringify(S.opt)); } catch (e) { /* 저장소 없음 */ } }
// 사진·영상마다 따로 정하는 모습(PRD F1-23, 12-29 사용자 요청). it.scene 은 'fill'(화면 가득, 넘치는 곳은 잘림), 'whole'(잘리지 않게 전부 보임),
// 테마 이름(그 테마의 사진 장면) 가운데 하나이고, 없으면 전체 설정을 따른다. 렌더러가 그 장면을 그리는 동안만 withScene 으로 바꿔 두므로,
// 테마 코드가 읽는 th()·frameStyle()·stampOn()·lookOf() 가 그 장면의 값을 돌려준다. 그리는 일은 기다림 없이 끝나 다른 코드와 섞이지 않는다.
export const SCENES = { fill: '화면 가득', whole: '전부 보이기' };
export const sceneOf = (it) => { const v = it && it.scene; return v && (SCENES[v] || THEMES[v]) ? v : null; };
export const sceneName = (v) => SCENES[v] || (THEMES[v] ? THEMES[v].name : '');
let one = null;
export const sceneNow = () => one; // 지금 그리는 장면에 따로 정한 모습(없으면 null)
export function withScene(id, fn) { const k = one; one = id || null; try { return fn(); } finally { one = k; } }
export const th = () => THEMES[one] || THEMES[S.opt.theme] || THEMES[DEF.theme];
export const frameStyle = () => (SCENES[one] ? one : THEMES[one] ? th().frame : S.opt.frame === 'theme' || (S.opt.frame === 'custom' && !S.overlay) ? th().frame : S.opt.frame);
export const lookOf = () => (S.opt.look === 'theme' ? th().look : S.opt.look);
export const stampOn = () => (S.opt.stamp == null ? th().stamp : S.opt.stamp);
export const seasonOf = (m) => (m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : m ? 'winter' : null);
export const SEASON_FX = { spring: 'petal', summer: 'sparkle', autumn: 'leaf', winter: 'snow' };
export const gkeyOf = (d) => d.getFullYear() * 100 + d.getMonth() + 1;
// 연도별·월별 정리(PRD F1-21, 12-24 사용자 요청: 졸업 영상). S.opt.byMonth 는 달마다 칸과 챕터를 두는지, S.opt.byYear 는 여러 해를 모두 넣고 해마다 챕터를 두는지다.
// 칸 열쇠는 달 칸이 연도*100+월(gkey), 해 칸이 학년도(네 자리)다. 챕터 제목(S.chapters)도 같은 열쇠로 둔다.
export const isYearKey = (key) => typeof key === 'number' && key < 10000;
export const YEAR_SUB = ['', '첫 번째 해', '두 번째 해', '세 번째 해', '네 번째 해', '다섯 번째 해', '여섯 번째 해', '일곱 번째 해', '여덟 번째 해', '아홉 번째 해', '열 번째 해', '열한 번째 해', '열두 번째 해'];
export const yearSub = (n) => (n < 1 ? '' : YEAR_SUB[n] || n + '번째 해');
export const chapSub = (key) => S.chapters[key] ?? (isYearKey(key) ? yearSub(usedYears().indexOf(key) + 1) : monthSub(key % 100));
// 2월 '마무리'는 3월에 시작하는 학년도의 마지막 달일 때만 맞는 말이다(F1-22)
const monthSub = (m) => (m === 2 && S.opt.startM !== 3 ? '봄을 기다리며' : MONTH_SUB[m]);
export const monthLabel = (key, fy) => (Math.floor(key / 100) !== fy ? Math.floor(key / 100) + '년 ' : '') + (key % 100) + '월';

// 화면 상태(시안에 없는 부분): 지금 단계, 가 본 가장 먼 단계
export const UI = { step: 1, reached: 1 };

// 한 해 (PRD F1-4, F1-5, F1-22, 시안에 없음): 시작하는 달(S.opt.startM)부터 열두 달. 기본은 3월~이듬해 2월(학년도)이고,
// 1월이나 2월에 시작하게 고를 수 있다(12-26 사용자 요청). 칸 열쇠(gkey)는 연도*100+월. 아래에서 '학년도'라고 적은 것은 모두 이 한 해다.
S.year = null; // 지금 한 해(시작하는 달이 든 해)
S.yearPinned = false; // 사용자가 패널에서 고르면 true
export const yearMonths = () => Array.from({ length: 12 }, (_, i) => ((S.opt.startM - 1 + i) % 12) + 1);
export const isSchoolYear = () => S.opt.startM === 3;
export const yearName = (y) => y + (isSchoolYear() ? '학년도' : '년'); // '2025학년도', 1·2월에 시작하면 '2025년'
export const outName = () => (isSchoolYear() ? '학년도 밖' : '다른 해');
export const endYear = (y) => (S.opt.startM === 1 ? y : y + 1); // 그 한 해의 마지막 달이 든 해
export const endMonth = () => yearMonths()[11];
export const syOf = (key) => { const y = Math.floor(key / 100); return key % 100 >= S.opt.startM ? y : y - 1; };
export const yearKeys = (fy) => yearMonths().map((m) => gkeyIn(fy, m));
export const inYear = (it) => S.year != null && syOf(it.gkey) === S.year;
// 영상에 넣는 범위: 연도별 정리를 켜면 모든 해, 끄면 고른 학년도 한 해
export const inScope = (it) => !!S.opt.byYear || inYear(it);
export const usable = (it) => !it.bad && inScope(it); // 영상에 들어가는 것
// 사진이 놓이는 칸: 월별 정리를 켜면 달(gkey), 끄면 해(학년도)
export const binOf = (it) => (S.opt.byMonth !== false ? it.gkey : syOf(it.gkey));
// 사진이 있는 학년도(오름차순)와, 그 가운데 영상에 들어가는 학년도
export const itemYears = () => [...new Set(S.items.map((i) => syOf(i.gkey)))].sort((a, b) => a - b);
export const usedYears = () => [...new Set(S.items.filter(usable).map((i) => syOf(i.gkey)))].sort((a, b) => a - b);
// 보드와 타임라인에 늘어놓는 학년도: 연도별 정리를 켜면 사진이 있는 해 모두, 끄면 고른 한 해
export const shownYears = () => (S.opt.byYear ? itemYears() : S.year != null ? [S.year] : []);
// 다른 해의 같은 달(달 칸 열쇠)
export const gkeyIn = (fy, month) => (month >= S.opt.startM ? fy : fy + 1) * 100 + month;
export const byOrder = (a, b) => a.gkey - b.gkey || a.sk - b.sk;
// 사진이 가장 많이 들어가는 학년도. 날짜를 읽은 것으로 세고, 그런 것이 없으면 '날짜 추정'까지 센다. 같으면 최근 해.
export function autoYear() {
  const ok = S.items.filter((i) => !i.bad), known = ok.filter((i) => !i.guessed), pool = known.length ? known : ok.length ? ok : S.items;
  const n = new Map();
  for (const it of pool) { const y = syOf(it.gkey); n.set(y, (n.get(y) || 0) + 1); }
  let best = null, bn = -1;
  for (const [y, c] of n) if (c > bn || (c === bn && y > best)) { best = y; bn = c; }
  return best;
}
export function fixYear() {
  if (!S.items.length) { S.year = null; S.yearPinned = false; return; }
  if (S.wantYear != null) { S.year = S.wantYear; S.yearPinned = true; S.wantYear = null; } // 불러온 작업의 학년도(ui/project.js)
  if (!S.yearPinned || S.year == null) S.year = autoYear();
}
export const yearsOf = () => [...new Set(S.items.map((i) => syOf(i.gkey)).concat(S.year != null ? [S.year] : []))].sort((a, b) => a - b);

// 모듈끼리 알리기: 'items'(사진이 바뀜), 'import'(불러오기 진행), 'chapters'(챕터 제목)
const bus = new EventTarget();
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const on = (type, fn) => bus.addEventListener(type, (e) => fn(e.detail));

// 영상 쓸 부분 (PRD F1-15, 12-10 사용자 요청). it.clip = { start, end }(초)이 없으면 PRD 8장 표대로 처음부터 '클립 최대 길이'만큼.
// dur 은 장면 길이로 시안과 같이 최소 1.5초다(clip 이 없으면 시안의 식과 같다). end 는 실제로 쓰는 영상의 끝(표시용).
// 12-29 사용자 요청으로 가장 긴 길이(12초)를 없앴다. 영상 끝까지 쓸 수 있다.
export const CLIP_MIN = 2;
// '클립 최대 길이'(S.opt.csec): 2~CSEC_MAX 초이고, CSEC_ALL 이면 '끝까지'(영상마다 전체)다.
export const CSEC_MAX = 60, CSEC_ALL = 3600;
export const csecText = () => (S.opt.csec >= CSEC_ALL ? '끝까지' : S.opt.csec + '초');
// 사진 한 장만 따로 정한 시간(F1-23, 초). 정하지 않았으면 0.
export const SEC_MIN = 1.5, SEC_MAX = 60;
export const secOf = (it) => (it && it.type === 'photo' && Number.isFinite(it.sec) && it.sec > 0 ? Math.min(SEC_MAX, Math.max(SEC_MIN, it.sec)) : 0);
export function clipOf(it, csec = S.opt.csec) {
  const d = it.dur || 3;
  if (it.clip) {
    const start = Math.min(Math.max(0, it.clip.start), Math.max(0, d - 0.1)), end = Math.min(d, Math.max(start, it.clip.end));
    return { start, end, dur: Math.max(1.5, end - start), custom: true };
  }
  const end = Math.min(csec, d);
  return { start: 0, end, dur: Math.max(1.5, end), custom: false };
}
