/* A push that runs over the table from a photo: a soft ring of red that grows and gets weaker. A layer of the stage, under the cards; it draws
 * state.ripples, a list of [x, y, radius, width, strength]. */
import { ROOM } from './stage.mjs';

const VS = `#version 300 es
precision highp float;${ROOM}
uniform vec4 uP;out vec2 q;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*(uP.z+2.5*uP.w);gl_Position=see(vec3(uP.xy+q,0.));}`,
  FS = `#version 300 es
precision highp float;${ROOM}
in vec2 q;uniform vec4 uP;uniform float uA;out vec4 o;
void main(){float d=(length(q)-uP.z)/uP.w,a=uA*(d>0.?exp(-7.*d*d):exp(-1.1*d*d));o=vec4(vec3(.835,.213,.092)*a,a);}`;

export function ripples(stage) {
  const { gl } = stage,
    program = stage.program(VS, FS),
    none = gl.createVertexArray();
  stage.add({
    order: 'floor',
    draw(_, lens, { ripples: all, come = 1 }) {
      if (!all?.length) return;
      stage.use(program, lens);
      gl.bindVertexArray(none);
      for (const [x, y, r, wide, a] of all) {
        if (a * come < 0.004) continue;
        gl.uniform4f(program.at.uP, x, y, r, wide);
        gl.uniform1f(program.at.uA, a * come);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
  });
}
