/* The solid things of the party: a round table on a red column, the stair beside it, and the red and blue columns of many other parties.
 * All are flat pieces that are drawn from the back to the front; nothing here knows what they mean. Heights are given in the units of the floor. */
import { ROOM } from './stage.mjs';
import { BLUE, RED } from './round.mjs';

const VERTEX = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec3 a;layout(location=1)in vec4 b;layout(location=2)in vec2 c;out vec4 k;out vec2 p;
void main(){k=b;p=c;gl_Position=see(a);}`;
const FRAGMENT = `#version 300 es
precision highp float;in vec4 k;in vec2 p;out vec4 o;
void main(){float r=min(1.,length(p)),a=k.a*(1.-r*r*(3.-2.*r));o=vec4(k.rgb*a,a);}`;
const N = 72, // corners of a circle
  ring = Array.from({ length: N + 1 }, (_, i) => [Math.cos((2 * Math.PI * i) / N), Math.sin((2 * Math.PI * i) / N)]),
  mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u),
  WHITE = [1, 1, 1],
  NIGHT = [0.17, 0.25, 0.6],
  TOP = mix(BLUE, WHITE, 0.86),
  FRONT = mix(BLUE, WHITE, 0.6),
  SIDE = mix(BLUE, WHITE, 0.42),
  PLATE = [0.955, 0.968, 1],
  RIM = mix(BLUE, WHITE, 0.7);

export class Raised {
  constructor(stage) {
    const gl = stage.gl;
    this.order = 'floor';
    this.program = stage.program(VERTEX, FRAGMENT);
    this.v = gl.createVertexArray();
    this.b = gl.createBuffer();
    gl.bindVertexArray(this.v);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
    [[3, 0], [4, 12], [2, 28]].forEach(([n, at], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, at);
    });
    gl.bindVertexArray(null);
  }
  /** A piece with three or more corners. at: the places in the piece that say where it is soft: 0 full, 1 gone. */
  piece(points, colour, alpha = 1, at) {
    const put = (i) => this.out.push(...points[i], ...colour, alpha, ...(at ? at[i] : [0, 0]));
    for (let i = 2; i < points.length; i++) {
      put(0);
      put(i - 1);
      put(i);
    }
  }
  /** A soft shadow, w x h, on something that lies at height z. */
  shadow(x, y, z, w, h, alpha) {
    if (alpha > 0.003) this.piece([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w, y + b * h, z]), NIGHT, alpha, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  }
  /** A line of a width between two points. */
  line([x, y, z], [X, Y, Z], width, colour, alpha = 1) {
    const l = Math.hypot(X - x, Y - y) || 1,
      a = (-(Y - y) / l) * (width / 2),
      b = ((X - x) / l) * (width / 2);
    this.piece([[x + a, y + b, z], [X + a, Y + b, Z], [X - a, Y - b, Z], [x - a, y - b, z]], colour, alpha);
  }
  /** Something round that stands from z to Z. */
  round(x, y, r, z, Z, colour, top, few = 1) {
    for (let i = 0; i < N / 2; i += few) {
      const [a, b] = [ring[i], ring[i + few]],
        light = 0.5 - 0.5 * (a[0] + b[0]) * 0.5; // from the left
      this.piece([[x + r * a[0], y + r * a[1], z], [x + r * b[0], y + r * b[1], z], [x + r * b[0], y + r * b[1], Z], [x + r * a[0], y + r * a[1], Z]], light > 0.5 ? mix(colour, WHITE, 0.34 * (light - 0.5)) : colour.map((c) => c * (1 - 0.34 * (0.5 - light))));
    }
    this.piece(ring.filter((_, i) => i < N && i % few === 0).map(([a, b]) => [x + r * a, y + r * b, Z]), top);
  }
  /** A block from x to X and y to Y, z to Z high, seen from the front; its right side where the eye is to the right of it. */
  block(x, X, y, Y, z, Z, eye) {
    if (Z - z < 0.02) return;
    if (eye > X) this.piece([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], SIDE);
    if (eye < x) this.piece([[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], SIDE);
    this.piece([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], FRONT);
    this.piece([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], TOP);
  }
  /** state.raised: { table: { x, y, r, z, thick, column, seams: heights of the steps on its column }, stair: null or { x: where its first block begins, deep, blocks: [[width, height], ...], step: how high one
   * step is }, marks: [[x, y, z, w, h, alpha], ...] shadows of the cards on what they stand, many: null or { r, step, all: [[x, y, z, red, blue], ...] } }
   * state.lines: the threads, [{ x, y, z, X, Y, Z, width, colour, alpha }]. */
  draw(stage, lens, { raised, lines, layer, come = 1 }) {
    if (layer !== this || !raised || come < 0.004) return;
    const { gl } = stage,
      { table: o, stair, marks, many } = raised,
      eye = lens.E[0];
    this.out = [];
    if (many) {
      const { r, step } = many;
      for (const [x, y, z, , blue] of many.all) this.shadow(x + r + 14, y + 16, 0, 2.9 * r, 1.4 * r, 0.24 * (1 - Math.min(1, z / 400)) * (0.6 + 0.1 * blue));
      for (const [x, y, z, red, blue] of [...many.all].sort((a, b) => a[1] - b[1])) {
        for (let k = 0; k < blue; k++) this.block(x + r * 1.75, x + r * 3.55, y - r * 0.8, y + r * 0.8, z + k * step + (k ? 5 : 0), z + (k + 1) * step, eye);
        // a small table on its column
        this.round(x, y, 0.62 * r, z, z + red * step, RED, RED, 6);
        this.round(x, y, 1.45 * r, z + red * step, z + red * step + 9, RIM, PLATE, 3);
      }
    }
    // the higher the table, the farther and the softer its shadow
    const up = o.z,
      wide = o.r * 1.18 + 0.2 * up;
    this.shadow(o.x + 8 + 0.2 * up, o.y + 14 + 0.24 * up, 0, wide, wide, 0.62 - Math.min(0.3, 0.0011 * up));
    if (stair) {
      const { deep: d, blocks, step } = stair;
      let x = stair.x;
      for (const [w, h] of blocks) {
        if (h > 0.02) this.shadow(x + w / 2 + 10, 0.55 * d, 0, 0.75 * w + 20, 0.8 * d, 0.3);
        x += w;
      }
      x = stair.x;
      for (const [w, h] of blocks) {
        this.block(x, x + w, -d, d, 0, h, eye);
        // where one step ends and the next begins
        for (let k = h - step; k > 0.02; k -= step) this.piece([[x, d, k - 0.9], [x + w, d, k - 0.9], [x + w, d, k + 0.9], [x, d, k + 0.9]], BLUE, 0.55);
        if (h > 0.02) this.line([x, d - 1, h], [x + w, d - 1, h], 2.2, BLUE);
        x += w;
      }
    }
    if (up > 0.02) this.round(o.x, o.y, o.column, 0, up, RED, RED);
    // where the steps of the stair are, on the column
    for (const z of o.seams ?? [])
      if (z > 2 && z < up - 2)
        for (let i = 0; i < N / 2; i++) {
          const [a, b] = [ring[i], ring[i + 1]].map(([p, q]) => [o.x + (o.column + 0.4) * p, o.y + (o.column + 0.4) * q]);
          this.piece([[...a, z - 1.6], [...b, z - 1.6], [...b, z + 1.6], [...a, z + 1.6]], mix(RED, WHITE, 0.72));
        }
    this.round(o.x, o.y, o.r, up, up + o.thick, RIM, PLATE);
    for (let i = 0; i < N; i++) this.line([o.x + o.r * ring[i][0], o.y + o.r * ring[i][1], up + o.thick], [o.x + o.r * ring[i + 1][0], o.y + o.r * ring[i + 1][1], up + o.thick], 1.6, mix(BLUE, WHITE, 0.45));
    for (const m of marks) this.shadow(...m);
    for (const l of lines) this.line([l.x, l.y, l.z], [l.X, l.Y, l.Z], l.width, l.colour, l.alpha);
    stage.use(this.program, lens);
    const data = new Float32Array(this.out);
    for (let i = 6; i < data.length; i += 9) data[i] *= come;
    gl.bindVertexArray(this.v);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 9);
  }
}
