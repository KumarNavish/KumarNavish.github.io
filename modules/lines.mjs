/* Lines on the floor: soft where the camera is not sharp, round at their ends (one without a length is a dot), and one filled triangle. */
import { ROOM } from './stage.mjs';

const LINE_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;
out vec2 p;out vec3 wp;flat out vec4 k;flat out vec2 s;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,v=b.xy-a.xy;float l=length(v);vec2 d=l>1e-4?v/l:vec2(1,0),n=vec2(-d.y,d.x);
 vec3 at=vec3(q.x<0.?a.xy:b.xy,a.z);float far=dot(at-uE,uF)/uC.z,g=a.w*.5+(1.+1.4*soft(at)/uS.z)*far;
 p=vec2(q.x<0.?-g:l+g,q.y*g);wp=vec3(a.xy+d*p.x+n*p.y,a.z);k=c;s=vec2(l,a.w*.5);gl_Position=see(wp);}`;
const LINE_F = `#version 300 es
precision highp float;${ROOM}
in vec2 p;in vec3 wp;flat in vec4 k;flat in vec2 s;out vec4 o;
void main(){float px=max(length(dFdx(p)),length(dFdy(p))),e=px*(.6+soft(wp)),d=length(vec2(p.x-clamp(p.x,0.,s.x),p.y));
 // a line that is wider out of focus is as much paler
 float a=smoothstep(-e,e,s.y-d)*min(1.,(s.y+.35*px)/(.5*e+.35*px))*k.a;o=vec4(k.rgb*a,a);}`;
const AREA_V = `#version 300 es
precision highp float;${ROOM}
uniform vec3 uP[3];void main(){gl_Position=see(uP[gl_VertexID]);}`;
const AREA_F = `#version 300 es
precision highp float;uniform vec4 uK;out vec4 o;void main(){o=vec4(uK.rgb*uK.a,uK.a);}`;

export class Lines {
  constructor(stage) {
    const gl = stage.gl;
    this.order = 'floor';
    this.line = stage.program(LINE_V, LINE_F);
    this.area = stage.program(AREA_V, AREA_F);
    this.empty = gl.createVertexArray();
    this.v = gl.createVertexArray();
    this.b = gl.createBuffer();
    gl.bindVertexArray(this.v);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, 16 * i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }
  /** state.lines: [{ x, y, X, Y, width, colour: [r, g, b], alpha }]; state.area: { at: [[x, y], [x, y], [x, y]], colour, alpha } */
  draw(stage, lens, { lines, area, layer, come = 1 }) {
    if (layer !== this || come < 0.004) return;
    const { gl } = stage;
    if (area?.alpha > 0.003) {
      stage.use(this.area, lens);
      gl.uniform3fv(this.area.at['uP[0]'], area.at.flatMap(([x, y]) => [x, y, 0]));
      gl.uniform4f(this.area.at.uK, ...area.colour, area.alpha * come);
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const L = lines.filter((l) => l.alpha > 0.003);
    if (!L.length) return;
    stage.use(this.line, lens);
    gl.bindVertexArray(this.v);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L.flatMap((l) => [l.x, l.y, 0, l.width, l.X, l.Y, 0, 0, ...l.colour, l.alpha * come])), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.length);
  }
}
