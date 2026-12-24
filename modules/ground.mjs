// The ground on which learning runs downhill, as a layer of the stage: a thin sheet over the table, its height worked out for every place, with strings,
// balls and see-through faces. In the state of a film:
// ground: { map: 0 the floor shows the spread, 1 its square; up: 0 flat on the table, 1 at its height; alpha; ring: a height that is marked, with all
// that lies under it (below 0: none); cut: the ground is cut open there, only what lies left of this middle is seen };
// lines: [[x, y, z, X, Y, Z, half its width in pixels, colour, alpha], ...]; faces: [[three points in a row, colour, alpha], ...]; both over the ground;
// under: lines that lie beneath it; balls: [[x, y, z, radius, colour, alpha, z of what lies under it], ...].
import { ROOM } from './stage.mjs';

export const S = 800, // of the table to 1 of the middle
  DEEP = 1000, // and to 1 of the spread
  HIGH = 172, // to 1 of the height
  OVER = 200, // so high the lowest place lies over the table
  LEFT = -2, // the middle goes from here
  RIGHT = 3, // to here
  NEAR = 0.2, // and the spread from here
  FAR = 3, // to here
  SQUARE = 1.055; // twice the spread at the lowest place: divided by it, the square of the spread grows there as fast as the spread, so both grounds are alike there
/** How far back a spread lies, on either map. */
export const back = (c, map) => -DEEP * (map ? c * (1 - map) + (map * c * c) / SQUARE : c);
/** The point of the ground over (m, c): height is that over its lowest place. */
export const place = (m, c, height, map = 0, up = 1) => [S * m, back(c, map), up * (OVER + HIGH * height)];

const COLOURS = { blue: [0.247, 0.357, 0.753], red: [0.812, 0.208, 0.09], ink: [0.078, 0.094, 0.169], pale: [0.56, 0.64, 0.9], side: [0.845, 0.88, 0.972], line: [0.231, 0.294, 0.525] },
  NX = 112,
  NY = 120;
const SHEET_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec2 a;layout(location=1)in vec3 b;uniform vec4 uG;out vec2 mc;out float high;out vec3 nrm;out vec3 wp;
void main(){float c=a.y,y=mix(c,c*c/${SQUARE},uG.x),dy=mix(1.,2.*c/${SQUARE},uG.x);
 wp=vec3(${S.toFixed(1)}*a.x,-${DEEP.toFixed(1)}*y,uG.y*(${OVER.toFixed(1)}+${HIGH.toFixed(1)}*b.x));
 float k=uG.y*${(HIGH / S).toFixed(6)};nrm=vec3(-k*b.y,k*b.z/dy*${(S / DEEP).toFixed(5)},1.);mc=a;high=b.x;gl_Position=see(wp);}`;
const SHEET_F = `#version 300 es
precision highp float;${ROOM}
in vec2 mc;in float high;in vec3 nrm;in vec3 wp;uniform vec4 uG;uniform float uA;out vec4 o;
float line(float v,float w){float f=fwidth(v);return clamp(.5+w-abs(fract(v+.5)-.5)/max(f,1e-6),0.,1.)*smoothstep(.45,.16,f);}
void main(){vec3 N=normalize(nrm);float lit=dot(N,normalize(vec3(-.46,-.20,.87))),px=uS.z;
 bool under=dot(N,uE-wp)<0.;
 vec3 c=mix(vec3(.735,.790,.955),vec3(1),smoothstep(-.35,.93,lit));
 if(under)c=mix(c,vec3(.70,.76,.93),.5);
 vec3 INK=vec3(.231,.294,.525);
 // the lines of the map: every half of the middle and of the spread
 float map=max(line(mc.x*2.,.45*px),line(mc.y*2.,.45*px));
 c=mix(c,INK,.42*map*uA);
 if(uG.z>=0.){float d=(high-uG.z)/max(fwidth(high),1e-6);c=mix(c,vec3(.247,.357,.753),.17*clamp(.5-d,0.,1.));c=mix(c,vec3(.247,.357,.753),clamp(.5+1.25*px-abs(d),0.,1.));}
 // its rim
 vec2 e=min(mc-vec2(${LEFT.toFixed(1)},${NEAR.toFixed(2)}),vec2(${RIGHT.toFixed(1)},${FAR.toFixed(1)})-mc)/max(fwidth(mc),1e-6);
 c=mix(c,INK,.8*clamp(1.1*px-min(e.x,e.y),0.,1.));
 float cut=uG.w-mc.x,ce=fwidth(mc.x);
 o=vec4(c,1)*uA*clamp(.5+cut/max(ce,1e-6),0.,1.);}`;
const SHADE_V = `#version 300 es
precision highp float;${ROOM}
uniform vec4 uP;uniform float uW;out vec2 p;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);p=mix(uP.xy-3.*uW,uP.zw+3.*uW,q);gl_Position=see(vec3(p,0));}`;
const SHADE_F = `#version 300 es
precision highp float;uniform vec4 uP;uniform float uW,uA;in vec2 p;out vec4 o;
float bell(float x){return 1./(1.+exp(-1.7*x));}
void main(){vec2 a=vec2(bell((p.x-uP.x)/uW)*bell((uP.z-p.x)/uW),bell((p.y-uP.y)/uW)*bell((uP.w-p.y)/uW));float k=a.x*a.y*uA;o=vec4(vec3(.17,.25,.60)*k,k);}`;
const LINE_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;out float x;flat out float w;flat out vec4 k;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 A=see(a.xyz),B=see(vec3(a.w,b.xy));vec2 s=B.xy/B.w*uS.xy-A.xy/A.w*uS.xy;s/=max(length(s),1e-3);
 w=b.z;float r=w+1.;vec4 m=q.y<0.?A:B;m.xy+=(vec2(-s.y,s.x)*q.x*r+s*q.y*.35*w)*2./uS.xy*m.w;x=q.x*r;k=c;gl_Position=m;}`;
const LINE_F = `#version 300 es
precision highp float;${ROOM}
in float x;flat in float w;flat in vec4 k;out vec4 o;
void main(){float a=clamp((w-abs(x))*uS.z+.5,0.,1.)*k.a;o=vec4(k.rgb*a,a);}`;
const FACE_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec3 a;layout(location=1)in vec4 b;out vec4 k;void main(){k=b;gl_Position=see(a);}`;
const FACE_F = `#version 300 es
precision highp float;in vec4 k;out vec4 o;void main(){o=vec4(k.rgb*k.a,k.a);}`;
const BALL_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform float uK;out vec2 q;flat out vec4 k;flat out float r;
void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;k=b;float u=uC.z/dot(a.xyz-uE,uF);r=a.w*u;vec3 p;
 if(uK<.5){float up=max(0.,a.z-a.w-c.x);q*=2.4;p=vec3(a.xy+vec2(.36,.30)*(a.w+up)+q*(a.w*.8+up*.22),c.x+2.);k.a*=.40/(1.+up/(2.*a.w));}
 else{q*=1.+2./r;p=a.xyz+(uR*q.x-uN*q.y)*a.w;}
 gl_Position=see(p);}`;
const BALL_F = `#version 300 es
precision highp float;${ROOM}
in vec2 q;flat in vec4 k;flat in float r;uniform float uK;out vec4 o;
void main(){if(uK<.5){float a=exp(-dot(q,q)*1.15)*k.a;o=vec4(vec3(.17,.25,.60)*a,a);return;}
 float l=length(q),e=.6/(r*uS.z),a=clamp((1.+e-l)/(2.*e),0.,1.)*k.a;vec3 n=vec3(q,sqrt(max(0.,1.-min(1.,l*l))));
 vec3 N=n.x*uR-n.y*uN-n.z*uF;float d=dot(normalize(N),normalize(vec3(-.42,-.40,.81)));
 vec3 c=mix(k.rgb*vec3(.52,.50,.68),k.rgb,smoothstep(-.6,.45,d));c=mix(c,vec3(1),.62*smoothstep(.93,.995,d)+.16*smoothstep(.3,1.,d));
 o=vec4(c*a,a);}`;

/** of: a Ground of published-maths.mjs. */
export function grounds(stage, of) {
  const { gl } = stage,
    sheet = stage.program(SHEET_V, SHEET_F),
    shade = stage.program(SHADE_V, SHADE_F),
    line = stage.program(LINE_V, LINE_F),
    face = stage.program(FACE_V, FACE_F),
    ball = stage.program(BALL_V, BALL_F),
    none = gl.createVertexArray();
  // the places it is worked out for: closer where the spread is small
  const v = new Float32Array((NX + 1) * (NY + 1) * 5);
  for (let j = 0, o = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++, o += 5) {
      const m = LEFT + ((RIGHT - LEFT) * i) / NX,
        c = NEAR + (FAR - NEAR) * (j / NY) ** 1.5,
        e = of.at(m, c);
      v.set([m, c, e.L - of.least, e.along, e.back], o);
    }
  const buffers = (list, stride, div) => {
    const vao = gl.createVertexArray(),
      buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    list.forEach(([n, from], k) => {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, n, gl.FLOAT, false, 4 * stride, 4 * from);
      if (div) gl.vertexAttribDivisor(k, 1);
    });
    return [vao, buf];
  };
  const [vSheet] = buffers([[2, 0], [3, 2]], 5);
  gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  const ix = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix);
  gl.bindVertexArray(null);
  const [vLine, bLine] = buffers([[4, 0], [4, 4], [4, 8]], 12, true),
    [vFace, bFace] = buffers([[3, 0], [4, 3]], 7),
    [vBall, bBall] = buffers([[4, 0], [4, 4], [4, 8]], 12, true);
  gl.bindVertexArray(null);
  let column = -1;
  /** The squares from the farthest to the nearest: the camera stands in front of column k. */
  const order = (k) => {
    if (k === column) return;
    column = k;
    const all = new Uint16Array(NX * NY * 6),
      cols = Array.from({ length: NX }, (_, i) => i).sort((a, b) => Math.abs(b - k) - Math.abs(a - k));
    let o = 0;
    for (let j = NY - 1; j >= 0; j--)
      for (const i of cols) {
        const a = j * (NX + 1) + i,
          b = a + NX + 1;
        all.set([a, a + 1, b, b, a + 1, b + 1], o);
        o += 6;
      }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.DYNAMIC_DRAW);
  };
  const send = (list, vao, buf) => {
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flat()), gl.DYNAMIC_DRAW);
    },
    lines = (list, lens, come) => {
      if (!list?.length) return;
      send(list.map(([x, y, z, X, Y, Z, w, colour, alpha]) => [x, y, z, X, Y, Z, w, 0, ...COLOURS[colour], alpha * come]), vLine, bLine);
      stage.use(line, lens);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
    };
  stage.add({
    order: 'floor',
    draw(_, lens, { ground: g, under, come = 1 }) {
      const a = (g?.alpha ?? 0) * come;
      if (a > 0.004) {
        // its shadow on the table
        const top = OVER + HIGH * 10;
        stage.use(shade, lens);
        gl.uniform4f(shade.at.uP, LEFT * S + 0.3 * top * g.up, back(FAR, g.map) + 0.36 * top * g.up, Math.min(RIGHT, g.cut ?? RIGHT) * S + 0.3 * top * g.up, back(NEAR, g.map) + 0.2 * top * g.up);
        gl.uniform1f(shade.at.uW, 40 + 260 * g.up);
        gl.uniform1f(shade.at.uA, 0.17 * a);
        gl.bindVertexArray(none);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      lines(under, lens, come);
      if (a <= 0.004) return;
      gl.bindVertexArray(vSheet);
      order(Math.max(-1, Math.min(NX, Math.round(((lens.E[0] / S - LEFT) / (RIGHT - LEFT)) * NX))));
      stage.use(sheet, lens);
      gl.uniform4f(sheet.at.uG, g.map, g.up, g.ring ?? -1, g.cut ?? 9);
      gl.uniform1f(sheet.at.uA, a);
      gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
    },
  });
  stage.add({
    order: 'top',
    draw(_, lens, { faces, lines: over, balls, come = 1 }) {
      if (faces?.length) {
        send(faces.flatMap(([p, colour, alpha]) => [0, 3, 6].map((k) => [...p.slice(k, k + 3), ...COLOURS[colour], alpha * come])), vFace, bFace);
        stage.use(face, lens);
        gl.drawArrays(gl.TRIANGLES, 0, faces.length * 3);
      }
      lines(over, lens, come);
      if (balls?.length) {
        // the farthest first
        const far = (b) => (b[0] - lens.E[0]) * lens.F[0] + (b[1] - lens.E[1]) * lens.F[1] + (b[2] - lens.E[2]) * lens.F[2];
        send([...balls].sort((a, b) => far(b) - far(a)).map(([x, y, z, r, colour, alpha, under = 0]) => [x, y, z, r, ...COLOURS[colour], alpha * come, under, 0, 0, 0]), vBall, bBall);
        stage.use(ball, lens);
        for (const k of [0, 1]) {
          gl.uniform1f(ball.at.uK, k);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, balls.length);
        }
      }
      gl.bindVertexArray(null);
    },
  });
}
