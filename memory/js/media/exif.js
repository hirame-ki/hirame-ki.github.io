// 찍은 날짜 읽기 (PRD F1-3, 8.4: 외부 라이브러리 없이 자체 파서)
// 시안 reference/prototype.html 의 okDate, exifDate 를 그대로 옮김.
// JPG: EXIF DateTimeOriginal → DateTimeDigitized → DateTime. 그 밖(HEIC 등): 앞 512KB 안의 날짜 문자열 중 가장 이른 값.

export const okDate = (d) => (d instanceof Date && !isNaN(d) && d.getFullYear() > 1995 && d.getTime() < Date.now() + 1728e5 ? d : null);
export async function exifDate(f) {
  try {
    const buf = new Uint8Array(await f.slice(0, 524288).arrayBuffer()), dv = new DataView(buf.buffer); let s = null;
    const tiff = (o) => {
      const le = dv.getUint16(o) === 0x4949, u16 = (p) => dv.getUint16(o + p, le), u32 = (p) => dv.getUint32(o + p, le);
      const ifd = (p) => { const n = u16(p), m = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; m[u16(e)] = { c: u32(e + 4), v: u32(e + 8) }; } return m; };
      const str = (p) => { let t = ''; for (let i = 0; i < 19; i++) t += String.fromCharCode(buf[o + p + i] || 0); return t; };
      const d0 = ifd(u32(4)), ex = d0[0x8769] ? ifd(d0[0x8769].v) : {}, pick = (m, tag) => (m[tag] && m[tag].c >= 19 ? str(m[tag].v) : null);
      return pick(ex, 0x9003) || pick(ex, 0x9004) || pick(d0, 0x0132);
    };
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      for (let p = 2; p + 10 < buf.length && buf[p] === 0xff;) { const mkr = buf[p + 1], len = dv.getUint16(p + 2); if (mkr === 0xe1 && String.fromCharCode(buf[p + 4], buf[p + 5], buf[p + 6], buf[p + 7]) === 'Exif') { try { s = tiff(p + 10); } catch (e) { s = null; } break; } if (mkr === 0xda) break; p += 2 + len; }
    }
    let m = s && s.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
    if (!m) { const all = new TextDecoder('latin1').decode(buf).match(/(?:19|20)\d\d:[01]\d:[0-3]\d [0-2]\d:[0-5]\d:[0-5]\d/g); if (all) m = all.sort()[0].match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); }
    return m ? okDate(new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])) : null;
  } catch (e) { return null; }
}
