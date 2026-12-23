// The print on the pages of the first film: words exactly as large as their share, a red field for all the others. A layer of the stage.
import { ROOM, clamp } from './stage.mjs';
import { block, cells, plan } from './tree.mjs';
import { K } from './maths.mjs';

const REACH = 14 / 84, // the letters of the stage carry this much air on every side
  WIDE = 1.2, // so much a word may be stretched to fill its place
  F = 24; // numbers to a mark
const INK = 0,
  RED = 1,
  FIELD = 4, // a filled rectangle: 4 + colour
  FINE = 8; // what is too fine to set: lines of marks

const VERT = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;layout(location=3)in vec4 d;layout(location=4)in vec4 e;layout(location=5)in vec4 f;
out vec2 u;out vec2 q;out vec3 wp;flat out vec4 k;flat out vec4 box;flat out vec4 more;flat out vec2 wet;
void main(){vec2 s=vec2(gl_VertexID&1,gl_VertexID>>1);
 // a: middle of the page and its size; b: a rectangle on it; c: its place in the sheet of letters; d: kind, strength, lift, seed; e: free;
 // f: how far the page is turned on the floor, how far this mark has come, and how: 0 it develops, 1 it soaks in from below
 vec2 g=b.zw;float m=0.;if(d.x>3.5){vec3 at=vec3(a.xy+(b.xy+.5*g-.5)*a.w,a.z);m=(1.5+1.5*soft(at)/uS.z)*dot(at-uE,uF)/uC.z/a.w;}
 q=b.xy-m+s*(g+2.*m);vec2 l=(q-.5)*a.w;float c_=cos(f.x),s_=sin(f.x);wp=vec3(a.xy+vec2(c_*l.x-s_*l.y,s_*l.x+c_*l.y),a.z+d.z);wet=f.yz;u=mix(c.xy,c.zw,s);k=vec4(d.xy,a.w,d.w);box=b;more=e;gl_Position=see(wp);}`;
const FRAG = `#version 300 es
precision highp float;${ROOM}
in vec2 u;in vec2 q;in vec3 wp;flat in vec4 k;flat in vec4 box;flat in vec4 more;flat in vec2 wet;uniform sampler2D t;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030)+k.w*.137);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
// how far this place has come: in soft spots, never everywhere at once
float come(){if(wet.x>=1.)return 1.;if(wet.x<=0.)return 0.;
 vec2 p=q*vec2(1.3,1.1);float s=.25*(sin(7.*p.x+2.1*sin(4.1*p.y+k.w)+1.7*k.w)+sin(8.*p.y+1.8*sin(5.3*p.x+2.3*k.w)+2.9*k.w))+.5;
 return smoothstep(0.,1.,wet.y>.5?(1.75*wet.x-(box.y+box.w-q.y)/max(box.w,1e-4)-.3*s)/.3:(1.7*wet.x-s)/.7);}
vec3 col(float c){return c<.5?vec3(.078,.094,.169):c<1.5?vec3(.812,.208,.09):c<2.5?vec3(1):vec3(.247,.357,.753);}
void main(){float a,r=soft(wp),on=k.y*come();
 vec2 dx=dFdx(q),dy=dFdy(q);float px=max(length(dx),length(dy));
 if(k.x<3.5){vec2 g=fwidth(u)*vec2(textureSize(t,0));float p=max(max(g.x,g.y),1e-4)/28.;float d=texture(t,u).r-.5,e=min(p*(.62+r),.42);
  a=clamp(.5+d/(2.*e),0.,1.);a=a*a*(3.-2.*a);a*=mix(1.,.8,smoothstep(.2,.42,p*(.62+r)));o=vec4(col(k.x)*a*on,a*on);return;}
 vec2 h=.5*box.zw,p=abs(q-box.xy-h)-h;float e=(.55+r)*px;
 a=clamp(.5-p.x/(2.*e),0.,1.)*clamp(.5-p.y/(2.*e),0.,1.);
 if(k.x<7.5){o=vec4(col(k.x-4.)*a*on,a*on);return;}
 // lines of marks around the square more.x (more.z: under the line more.x), ever smaller towards the edge of the page
 float s0=more.x,m=more.z>.5?q.y:max(q.x,q.y),dep=clamp((m-s0)/max(1.-s0,1e-5),0.,1.),band=floor(dep*3.999),l=more.y*pow(.66,band);
 float row=floor(q.y/l),y=fract(q.y/l),w=l*2.9,x=q.x/w+hash(vec2(row,band)),n=floor(x),f=fract(x),len=.45+.45*hash(vec2(n+band*77.,row)),ey=e/l,ex=e/w;
 float mark=clamp(.5+(.29-abs(y-.5))/(2.*ey),0.,1.)*clamp(.5+(len*.5-abs(f-.5))/(2.*ex),0.,1.);
 mark*=.62+.38*step(.35,hash(vec2(floor(f*7.)+n*9.,row+3.)));
 float fine=smoothstep(.25,.7,max(ey,ex*1.4));float far=hash(vec2(floor(q.x/l/7.+hash(vec2(floor(q.y/l/2.5),5.))),floor(q.y/l/2.5)+40.));a*=mix(mark*.8,.17+.26*far,fine)*clamp(.5+(m-s0)/(2.*e),0.,1.);
 o=vec4(col(1.)*a*on,a*on);}`;

/** What stands on a page: see page(). pages: the sentences (Gap), with their words. */
export class Print {
  constructor(stage, gaps) {
    Object.assign(this, { stage, gaps });
    const { gl } = stage;
    this.program = stage.program(VERT, FRAG);
    this.vao = gl.createVertexArray();
    this.at = new Float32Array(F * 60000);
    this.buffer = gl.createBuffer();
    stage.add({ order: 'top', draw: (_, lens, state) => state.pages && this.draw(lens, state.pages, state.come ?? 1) });
    this.cells = new Float64Array(4 * 50);
  }
  /** The ink of a word: its box and where its letters stand, in units of the size of the letters. */
  shape(s) {
    const known = (this.shapes ??= new Map());
    let o = known.get(s);
    if (o) return o;
    const { letters } = this.stage,
      at = [];
    let x = 0,
      l = 9,
      r = -9,
      t = 9,
      b = -9;
    for (const ch of s) {
      const g = letters.glyph(ch);
      if (g.w) {
        at.push([g, x]);
        l = Math.min(l, x + g.x + REACH);
        r = Math.max(r, x + g.x + g.w - REACH);
        t = Math.min(t, g.y + REACH);
        b = Math.max(b, g.y + g.h - REACH);
      }
      x += g.go;
    }
    // small marks keep some air, so that a full stop is not a blot
    const air = (a, z, least) => (z - a < least ? [(a + z - least) / 2, (a + z + least) / 2] : [a, z]);
    [l, r] = air(l, r, 0.26);
    [t, b] = air(t, b, 0.52);
    known.set(s, (o = { at, l, t, w: r - l, h: b - t }));
    return o;
  }
  aspects(i) {
    return this.gaps[i].w.map((w) => {
      const o = this.shape(w);
      return o.w / o.h;
    });
  }
  /** Which word lies where on page i: the four above, all others in lines under them. */
  plan(i) {
    const g = this.gaps[i];
    return (g.lie ??= plan(Float64Array.from(g.shares(1)), this.aspects(i)));
  }
  /** The places of all words of page i at T, and last where that begins which is too fine to set. */
  places(i, T) {
    const own = ((this.known ??= [])[i] ??= { T: NaN, cells: new Float64Array(this.cells.length) });
    if (own.T !== T) cells(this.plan(i), this.gaps[i].shares((own.T = T)), own.cells);
    return own.cells;
  }
  put([px, py, pz, pw], x, y, w, h, u, v, U, V, colour, alpha, lift, seed, a, b, flat) {
    const { at } = this;
    let k = this.n++ * F;
    at[k++] = px; at[k++] = py; at[k++] = pz; at[k++] = pw;
    at[k++] = x; at[k++] = y; at[k++] = w; at[k++] = h;
    at[k++] = u; at[k++] = v; at[k++] = U; at[k++] = V;
    at[k++] = colour; at[k++] = alpha; at[k++] = lift; at[k++] = seed;
    at[k++] = a; at[k++] = b; at[k++] = flat; at[k++] = 0;
    at[k++] = this.spin; at[k++] = this.wet; at[k++] = this.soak; at[k] = 0;
  }
  /** A word whose ink fills a box of the page, stretched a little if that makes it larger. */
  word(o, page, x, y, w, h, colour, alpha, pad = 0.08, lift = 0) {
    const q = Math.min(w, h) * pad;
    let sx = (w - 2 * q) / o.w,
      sy = (h - 2 * q) / o.h;
    if (sx > sy * WIDE) sx = sy * WIDE;
    else if (sy > sx * WIDE) sy = sx * WIDE;
    if (!(sx > 0)) return;
    const X = x + (w - o.w * sx) / 2 - o.l * sx,
      Y = y + (h - o.h * sy) / 2 - o.t * sy;
    for (const [g, dx] of o.at) this.put(page, X + (dx + g.x) * sx, Y + g.y * sy, g.w * sx, g.h * sy, g.u, g.v, g.U, g.V, colour, alpha, lift, 0, 0, 0, 0);
  }
  field(page, x, y, w, h, kind, alpha, a = 0, b = 0, seed = 0, flat = 0) {
    this.put(page, x, y, w, h, 0, 0, 0, 0, kind, alpha, 0, seed, a, b, flat);
  }
  /** All words but the four of page i. come: how far they have come, the larger ones first. */
  others(i, T, page, alpha, come = 1) {
    const g = this.gaps[i],
      c = this.places(i, T),
      p = g.shares(T),
      n = g.w.length,
      under = c[4 * n + 1];
    this.wet = clamp(2 * come - 1);
    this.field(page, 0, under, 1, 1 - under, FINE, alpha, under, Math.min(0.8 * Math.sqrt(p[n - 1] / 2.4), (1 - under) / 3.4), i, 1);
    for (let k = K; k < n; k++) {
      this.wet = clamp(come * 2.2 - (1.2 * (k - K)) / (n - K));
      if (this.wet > 0) this.word(this.shape(g.w[k]), page, ...c.subarray(4 * k, 4 * k + 4), RED, alpha, 0.07);
    }
  }
  /** Where the four words of page i lie at T if all others together are m, in the unit square. */
  four(i, T, m, c = this.cells) {
    return block(this.plan(i).head, this.gaps[i].shares(T), 1, 1 - m, c);
  }
  /** One page: { i, x, y, z, w: size, spin, alpha, T, m: the share shown for all other words, whole: with all words, or else the others are one
   * red field below; four: [four], how far each of the four words has developed, rest: how far the others have, or how far the red has soaked in;
   * least: the smallest share that is possible: what lies between it and m is pale } */
  page(o) {
    const g = this.gaps[o.i],
      { T, m, four, rest = 1 } = o,
      page = [o.x, o.y, o.z, o.w];
    this.spin = o.spin ?? 0;
    this.soak = 0;
    let c;
    if (o.whole) {
      this.others(o.i, T, page, o.alpha, rest);
      c = this.places(o.i, T);
    } else {
      const least = o.least ?? m;
      this.wet = rest;
      this.soak = 1;
      if (m - least > 1e-6) this.field(page, 0, 1 - m, 1, m - least, FIELD + RED, 0.3 * o.alpha);
      this.field(page, 0, 1 - least, 1, least, FIELD + RED, o.alpha, 0, 0, o.i % 7);
      this.soak = 0;
      c = this.four(o.i, T, m);
    }
    for (let k = 0; k < K; k++) {
      this.wet = four ? four[k] : 1;
      if (this.wet > 0) this.word(this.shape(g.w[k]), page, ...c.subarray(4 * k, 4 * k + 4), INK, o.alpha);
    }
  }
  /** come: 0 to 1, how far the film has come in over the home page. */
  draw(lens, pages, come) {
    if (come < 1) pages = pages.map((o) => ({ ...o, alpha: o.alpha * come }));
    const { gl } = this.stage;
    this.n = 0;
    for (const o of pages) if (o.alpha > 0.004) this.page(o);
    if (!this.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.at.subarray(0, this.n * F), gl.DYNAMIC_DRAW);
    this.run(lens, this.buffer, 0, this.n);
  }
  run(lens, buffer, from, count) {
    const { gl } = this.stage;
    this.stage.use(this.program, lens);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.stage.letters.tex);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let k = 0; k < F / 4; k++) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 4, gl.FLOAT, false, F * 4, (from * F + 4 * k) * 4);
      gl.vertexAttribDivisor(k, 1);
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  }
}
