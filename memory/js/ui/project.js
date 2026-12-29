// 작업 이어하기 (PRD FC-6, 12-11 사용자 요청): 사진 배치와 고른 옵션을 작은 파일(JSON)로 저장했다가 다시 불러온다.
// - 담는 것: 고른 옵션(S.opt), 학년도, 챕터 제목, 사진별 배치(달·순서·쓸 부분·문구·중심·따로 정한 시간과 모습), 뺀 사진, 기본 음악과 시작 위치.
// - 담지 않는 것: 사진·영상 파일과 그 이름(해시로만 알아본다), 명렬표 이름, 내 음악 파일, 내 PNG 프레임.
//   그래서 불러온 뒤에는 같은 사진을 다시 넣어야 하고, 이름과 내 음악·프레임도 다시 넣는다.
// - 서버로 보내지 않고, 사용자가 누를 때 이 PC에 파일로 내려받는다.
import { $, toast } from '../util.js';
import { S, DEF, START_MONTHS, saveOpt, emit } from '../state.js';
import { THEMES } from '../engine/themes.js';
import { TRACKS } from './tracks.js';
import { restoreMusic } from './music.js';
import { removed, setBook, applySaved, recordOf } from '../media/saved.js';

const APP = 'chueok-ttukttak';

export function saveProject() {
  const real = S.items.filter((i) => i.file);
  if (!real.length) { toast('저장할 사진 배치가 없어요. 사진을 넣은 뒤에 저장해 주세요.'); return false; }
  const opt = { ...S.opt };
  delete opt.splash;
  const data = {
    app: APP, v: 1, saved: new Date().toISOString(), opt, year: S.year, chapters: { ...S.chapters },
    items: real.map(recordOf), removed: [...removed],
    music: S.music ? { libs: S.music.parts.map((p) => p.lib || null), start: S.music.start || 0, cuts: S.music.parts.map((p) => Math.round(p.cut || 0)) } : null,
  };
  const name = `엔딩크레딧 작업 ${(S.opt.title || '우리 반').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40)}.json`;
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  // 다운로드는 저장됐는지 페이지가 알 수 없어 '저장했어요'라고 하지 않는다(PRD 8.6)
  toast(`작업 파일 「${name}」의 다운로드를 시작했어요. 다운로드 폴더에 있는지 확인해 주세요. 다음에 [작업 불러오기]로 이어서 해요.`, 6000);
  return true;
}

const okOpt = (k, v) => (k === 'stamp' ? v === null || typeof v === 'boolean' : k === 'trans' ? Array.isArray(v) && v.every((x) => typeof x === 'string') : typeof v === typeof DEF[k]);
export async function loadProject(file) {
  let o = null;
  try { o = JSON.parse(await file.text()); } catch (e) { o = null; }
  if (!o || o.app !== APP || !Array.isArray(o.items)) { toast('엔딩 크레딧에서 저장한 작업 파일이 아니에요. [작업 저장]으로 만든 파일을 골라 주세요.', 5000); return false; }
  for (const k of Object.keys(DEF)) if (k !== 'splash' && o.opt && k in o.opt && okOpt(k, o.opt[k])) S.opt[k] = o.opt[k];
  if (!THEMES[S.opt.theme]) S.opt.theme = DEF.theme;
  if (!o.opt || !START_MONTHS.includes(o.opt.startM)) S.opt.startM = DEF.startM; // 시작하는 달을 고르기 전에 저장한 작업은 3월에 시작한다
  S.chapters = {};
  for (const [k, v] of Object.entries(o.chapters || {})) if (/^\d{4}(\d{2})?$/.test(k) && typeof v === 'string') S.chapters[k] = v.slice(0, 30);
  if (Number.isInteger(o.year)) { S.wantYear = o.year; }
  setBook(new Map(o.items.filter((r) => r && typeof r.k === 'string').map((r) => [r.k, r])));
  removed.clear();
  for (const k of Array.isArray(o.removed) ? o.removed : []) if (typeof k === 'string') removed.add(k);
  // 이미 넣어 둔 사진이 있으면 바로 되살린다.
  let hit = 0;
  for (const it of S.items) if (applySaved(it)) hit++;
  saveOpt();
  emit('project');
  emit('chapters');
  emit('items');
  const libs = o.music && Array.isArray(o.music.libs) ? o.music.libs : [], known = libs.filter((id) => TRACKS.some((t) => t.id === id));
  // cuts: 곡마다 몇 초까지만 쓰고 다음 곡으로 넘길지(0이면 끝까지). 내 음악 파일이 섞여 있었으면 순서가 달라지므로 버린다.
  const cuts = known.length && known.length === libs.length && Array.isArray(o.music.cuts) ? o.music.cuts.map((c) => (Number.isFinite(+c) && +c > 0 ? +c : 0)) : [];
  if (known.length) restoreMusic(known, +o.music.start || 0, cuts);
  const own = libs.length > known.length ? ' 내 음악 파일은 다시 넣어 주세요.' : '';
  toast((hit ? `작업을 불러왔어요. 사진 ${hit}개의 배치를 되살렸어요.` : '작업을 불러왔어요. 이제 같은 사진을 다시 넣으면 배치를 되살려요.') + own, 6000);
  return true;
}

export function bindProject() {
  $('#projSave').addEventListener('click', saveProject);
  for (const id of ['#projLoad', '#projLoad2']) $(id).addEventListener('click', () => $('#projInput').click());
  $('#projInput').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) loadProject(f); });
}
