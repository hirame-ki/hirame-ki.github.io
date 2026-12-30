// 화면에 보일 사진을 줄여서 읽기 (PRD 8.5, 2026-12-30 사용자 보고: 사파리에서 사진을 넣고 또 넣으려고 하면 첫 화면으로 나가진다)
// 사파리는 탭이 메모리를 너무 많이 쓰면 탭을 끝내고 페이지를 처음부터 다시 연다. 그러면 넣은 사진이 모두 빠지고 첫 화면이 나온다.
// createImageBitmap(파일, { resizeWidth }) 은 줄여 달라고 해도 원본 크기로 한 번 펼친다(1,200만 화소 48MB, 4,800만 화소 192MB).
// 사파리(WebKit)에서는 <img> 로 읽어 캔버스에 그리면, 500만 화소 밑이 될 때까지 가로세로를 반씩 줄여서 펼친다(1,200만 화소가 12MB).
// WebKit 소스에서 확인했다: BitmapImageDescriptor.cpp 의 maximumSubsamplingLevel, 캔버스에 <img> 를 그릴 때만 AllowImageSubsampling::Yes.
// - 사파리에서는 앱 전체에서 한 번에 한 장만 읽는다(불러오기, 미리보기, 타일이 함께 쓴다).
// - 영상을 만들 때는 쓰지 않는다. 반씩 줄이므로 1080p 에는 화소가 조금 모자랄 수 있다(renderer.js 의 load 가 원본에서 한 장씩 읽는다).
// - 다른 브라우저는 <img> 로 읽어도 줄여 펼치지 않으므로 전과 같다.
import { mk, isWebKit, wipe } from '../util.js';

let lane = Promise.resolve();
export function lightBitmap(blob, w, quality) {
  if (!isWebKit()) return createImageBitmap(blob, { resizeWidth: w, resizeQuality: quality });
  const p = lane.then(() => viaImg(blob, w, quality));
  lane = p.catch(() => {});
  return p;
}
async function viaImg(blob, w, quality) {
  const url = URL.createObjectURL(blob), img = new Image();
  let c = null;
  try {
    // decode() 를 부르면 원본 크기로 펼치므로 load 만 기다린다
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('사진을 열지 못했어요')); img.src = url; });
    c = mk(w, Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth)));
    const x = c.getContext('2d');
    x.imageSmoothingQuality = quality;
    x.drawImage(img, 0, 0, c.width, c.height);
    return await createImageBitmap(c);
  } finally { img.removeAttribute('src'); URL.revokeObjectURL(url); wipe(c); }
}
