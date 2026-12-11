// WebGL 전환 효과 (PRD 7.3). 시안의 GLHEAD 와 class GLT 를 이름과 동작 그대로 옮겼다.
// 셰이더는 gl-transitions(MIT) 21종이고 assets/transitions.json 에 있다(시안의 gl-data 와 같은 내용).
// 셰이더를 쓸 수 없으면 draw() 가 null 을 돌려주고, 렌더러가 2D 크로스페이드로 바꾼다.
// 시안에 없는 것(12-11 사용자 요청, 전환 속도): warm(names). 시안은 전환이 처음 나오는 프레임에서 셰이더를 컴파일해
// 그 프레임이 0.1~0.7초 멈췄다(0.9초짜리 전환이 거의 건너뛰어짐). 미리보기는 쓸 전환을 미리 알려 두고, 컴파일은
// 브라우저가 뒤에서 하게 한 뒤(KHR_parallel_shader_compile) 끝난 것부터 받아 둔다. 그리는 결과는 같다.
import { mk } from '../util.js';

// 전환 표 GLD (시안의 gl-data). 앱을 열 때 한 번 받는다. 받지 못하면 빈 표가 되고, 모든 전환이 크로스페이드로 바뀐다.
export const GLD = await fetch(new URL('../../assets/transitions.json', import.meta.url)).then((r) => (r.ok ? r.json() : {})).catch((e) => { console.warn('전환 효과 표를 받지 못했어요', e); return {}; });

export const GLHEAD = 'precision highp float;\nvarying vec2 _uv;\nuniform sampler2D from, to;\nuniform float progress, ratio, _fromR, _toR;\nvec4 getFromColor(vec2 uv){return texture2D(from,uv);}\nvec4 getToColor(vec2 uv){return texture2D(to,uv);}\n';
export class GLT {
  constructor(W, H) {
    const c = (this.c = mk(W, H)), gl = (this.gl = c.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false }));
    if (!gl) throw new Error('WebGL 없음');
    this.vs = this.sh(gl.VERTEX_SHADER, 'attribute vec2 _p;varying vec2 _uv;void main(){gl_Position=vec4(_p,0.0,1.0);_uv=vec2(0.5)*(_p+vec2(1.0));}');
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 4, -1, -1, 4]), gl.STATIC_DRAW);
    this.tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.viewport(0, 0, W, H); this.progs = {}; this.pend = {};
  }
  sh(type, src) { const gl = this.gl, s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(e); } return s; }
  // 컴파일과 링크를 시키기만 하고 결과는 묻지 않는다(물으면 끝날 때까지 멈춘다).
  begin(name) {
    const gl = this.gl, fs = gl.createShader(gl.FRAGMENT_SHADER), pr = gl.createProgram();
    gl.shaderSource(fs, GLHEAD + GLD[name].g + '\nvoid main(){gl_FragColor=transition(_uv);}'); gl.compileShader(fs);
    gl.attachShader(pr, this.vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    return { pr, fs };
  }
  prog(name) {
    if (name in this.progs) return this.progs[name];
    const gl = this.gl, T = GLD[name]; let P = null;
    if (T) {
      try {
        const q = this.pend[name] || this.begin(name), pr = q.pr; delete this.pend[name];
        if (!gl.getShaderParameter(q.fs, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(q.fs); gl.deleteShader(q.fs); throw new Error(e); }
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
        P = { pr, a: gl.getAttribLocation(pr, '_p'), u: {}, params: Object.keys(T.t).map((k) => [gl.getUniformLocation(pr, k), T.t[k], T.p[k]]) };
        for (const k of ['from', 'to', 'progress', 'ratio', '_fromR', '_toR']) P.u[k] = gl.getUniformLocation(pr, k);
      } catch (e) { console.warn('전환 효과를 쓸 수 없어요', name, e); P = null; }
    }
    return (this.progs[name] = P);
  }
  // 곧 쓸 전환을 미리 컴파일해 둔다. 뒤에서 컴파일할 수 없는 브라우저에서는 시켜만 두고, 처음 쓸 때 prog() 가 받는다.
  warm(names) {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    if (this.par === undefined) this.par = gl.getExtension('KHR_parallel_shader_compile');
    for (const name of names) if (GLD[name] && !(name in this.progs) && !(name in this.pend)) this.pend[name] = this.begin(name);
    gl.flush();
    if (this.par && !this.warmT) this.warmT = setTimeout(() => this.warmTick(), 50);
  }
  warmTick() {
    const gl = this.gl; this.warmT = 0;
    if (gl.isContextLost()) { this.pend = {}; return; }
    for (const name of Object.keys(this.pend)) {
      if (!gl.getProgramParameter(this.pend[name].pr, this.par.COMPLETION_STATUS_KHR)) continue;
      // 다 된 것은 받아 두고 한 번 그려 본다(처음 그릴 때 드는 준비도 미리 끝낸다). 이 그림은 쓰지 않고, 다음 draw() 가 덮어쓴다.
      if (this.prog(name)) { this.blank(); this.paint(this.progs[name], 0); }
    }
    if (Object.keys(this.pend).length) this.warmT = setTimeout(() => this.warmTick(), 50);
  }
  // 아직 그림을 올린 적 없는 텍스처에 1픽셀을 넣어 둔다(빈 텍스처로 그리면 브라우저가 경고를 낸다).
  blank() {
    if (this.filled) return; const gl = this.gl; this.filled = true;
    this.tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); });
  }
  draw(a, b, p, name) {
    const P = this.prog(name); if (!P) return null; const gl = this.gl;
    [a, b].forEach((img, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); });
    this.filled = true; return this.paint(P, p);
  }
  // 시안 draw() 의 그리는 부분. 텍스처 두 장은 이미 올라가 있다.
  paint(P, p) {
    const gl = this.gl, ratio = this.c.width / this.c.height;
    gl.useProgram(P.pr); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.enableVertexAttribArray(P.a); gl.vertexAttribPointer(P.a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(P.u.from, 0); gl.uniform1i(P.u.to, 1); gl.uniform1f(P.u.progress, p); gl.uniform1f(P.u.ratio, ratio); gl.uniform1f(P.u._fromR, ratio); gl.uniform1f(P.u._toR, ratio);
    for (const [loc, type, v] of P.params) {
      if (!loc || v == null) continue;
      if (type === 'float') gl.uniform1f(loc, v); else if (type === 'int') gl.uniform1i(loc, v); else if (type === 'bool') gl.uniform1i(loc, v ? 1 : 0);
      else if (type === 'vec2') gl.uniform2fv(loc, v); else if (type === 'vec3') gl.uniform3fv(loc, v); else if (type === 'vec4') gl.uniform4fv(loc, v); else if (type === 'ivec2') gl.uniform2iv(loc, v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3); return this.c;
  }
}
