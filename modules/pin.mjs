// A pin that stands on the floor, a thread that is laid round it in a circle, and threads to photos, in the state of a film:
// pin: { x, y, z, alpha, big, lean: [x, y] }: big: its size, lean: how far its head stands beside its point, in parts of its length;
// circle: [x, y, radius, from, to]: from which angle to which it lies there, in radians; hand: [x, y] where a hand holds the end of the thread that draws it;
// ties: [[x, y, X, Y, slack, { colour: 'blue' | 'red' | 'ink' | 'pale', wide, alpha, under }], ...]: threads on the table; slack: how far each hangs to the side, in
// parts of its length; under: beneath the cards; without the last one: thin and blue; rings: [[x, y, radius, alpha], ...]: small rings on the table.
import { ROOM } from './stage.mjs';

export const PIN = { high: 104, head: 10.5 }; // the middle of its head above the point, and the head's radius
const VS = `#version 300 es
precision highp float;${ROOM}
uniform vec4 uP;uniform vec4 uQ;uniform float uK;out vec2 q;out vec3 wp;flat out float px;flat out float unit;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c;vec3 p;float g=0.;
 float d=dot(uP.xyz-uE,uF);unit=uC.z/d;
 if(uK<.5){p=vec3(uP.xy+c*(uP.w+14./unit),0);q=c*(uP.w+14./unit);}                 // a circle on the floor
 else if(uK<1.5){                                                                  // a line between two points of the room
  vec4 a=see(uP.xyz),b=see(uQ.xyz);vec2 A=a.xy/a.w*uS.xy,B=b.xy/b.w*uS.xy,l=B-A;float n=max(length(l),1e-3);l/=n;
  float w=max(uP.w*unit,.8)+1.5+2.*soft(uP.xyz);wp=mix(uP.xyz,uQ.xyz,c.y*.5+.5);px=w;
  vec4 m=mix(a,b,c.y*.5+.5);m.xy+=vec2(-l.y,l.x)*c.x*w*2./uS.xy*m.w;q=vec2(c.x*w,c.y);gl_Position=m;return;}
 else if(uK<2.5){p=uP.xyz+(uR*c.x-uN*c.y)*(uP.w+3./unit)*1.35;q=c*(uP.w+3./unit)*1.35;} // its head, always towards us
 else{p=vec3(uP.xy+c*uP.w*3.,0);q=c*3.;}                                           // a soft shadow
 wp=p;gl_Position=see(p);}`;
const FS = `#version 300 es
precision highp float;${ROOM}
in vec2 q;in vec3 wp;flat in float px;flat in float unit;uniform vec4 uP;uniform vec4 uI;uniform vec4 uQ;uniform float uK,uT;out vec4 o;
void main(){float a;vec3 c=uI.rgb;
 if(uK<.5){float l=length(q),e=fwidth(l),b=soft(wp)*e;a=clamp((uT*e+e*.7+b-abs(l-uP.w))/(e*1.4+2.*b),0.,1.)*min(1.,(uT*e+.4*e)/(uT*e+.7*b));
  if(uQ.y-uQ.x<6.283){float w=mod(atan(q.y,q.x)-uQ.x,6.2831853),n=uQ.y-uQ.x;a*=clamp(.5+min(w,n-w)*uP.w/(2.*e),0.,1.)*step(w,n+.1);}}
 else if(uK<1.5){float b=soft(wp)/uS.z,w=max(uP.w*unit,.8);a=clamp((w+.6+b-abs(q.x))/(1.2+2.*b),0.,1.)*min(1.,w/(w+.6*b));c=mix(c,vec3(1),.35*clamp(.5-q.x/w*.5,0.,1.));}
 else if(uK<2.5){float r=length(q)/uP.w,e=fwidth(r)*(.8+soft(wp));a=clamp((1.+e-r)/(2.*e),0.,1.);
  vec3 n=vec3(q.x,-q.y,0.)/uP.w;n.z=sqrt(max(0.,1.-min(1.,r*r)));vec3 N=n.x*uR+n.y*-uN*1.-n.z*uF;
  float l=dot(normalize(N),normalize(vec3(-.42,-.55,.72)));c=mix(c*vec3(.62,.5,.62),c,smoothstep(-.5,.5,l));c=mix(c,vec3(1),.5*smoothstep(.93,1.,l)+.12*smoothstep(.4,1.,l));}
 else{float r=dot(q,q);a=exp(-r*1.6);}
 o=vec4(c*a*uI.a,a*uI.a);}`;
const BLUE = [0.247, 0.357, 0.753],
  RED = [0.812, 0.208, 0.09],
  INKS = { blue: BLUE, red: RED, ink: [0.078, 0.094, 0.169], pale: [0.663, 0.714, 0.878] };

/** How to draw one part: a circle (0), a line (1), a head (2) or a soft shadow (3). */
function brush(stage) {
  const { gl } = stage,
    prog = stage.program(VS, FS),
    { at } = prog,
    none = gl.createVertexArray(),
    start = (lens) => {
      stage.use(prog, lens);
      gl.bindVertexArray(none);
    };
  const part = (kind, p, colour, alpha, thick = 1, q = p) => {
    if (alpha < 0.004) return;
    gl.uniform1f(at.uK, kind);
    gl.uniform1f(at.uT, thick);
    gl.uniform4f(at.uP, ...p);
    gl.uniform4f(at.uQ, ...q);
    gl.uniform4f(at.uI, ...colour, alpha);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return { start, part };
}
/** A thin line on the floor, under the cards. In the state: middle: [x, from y, to y, how much of it is drawn]. */
export function middle(stage) {
  const { start, part } = brush(stage);
  stage.add({
    order: 'floor',
    draw(_, lens, { middle: m, come = 1 }) {
      if (!m?.[3]) return;
      start(lens);
      const c = (m[1] + m[2]) / 2,
        h = ((m[2] - m[1]) / 2) * m[3];
      part(1, [m[0], c - h, 0, 0.6], [0.663, 0.714, 0.878], come, 1, [m[0], c + h, 0, 0]);
    },
  });
}
/** The points of a thread that is not quite tight: it lies in one long bend. */
const thread = ([x, y, X, Y, slack]) =>
  Array.from({ length: Math.abs(slack) > 0.002 ? 11 : 2 }, (_, k, n = Math.abs(slack) > 0.002 ? 10 : 1) => {
    const u = k / n,
      off = 4 * u * (1 - u) * slack * (1 + 0.5 * (u - 0.5));
    return [x + (X - x) * u - (Y - y) * off, y + (Y - y) * u + (X - x) * off];
  });
const laid = (part, t) => {
  const { colour = 'blue', wide = 1, alpha = 0.9 } = t[5] ?? {};
  thread(t).forEach((p, k, all) => k && part(1, [...all[k - 1], 1, wide], INKS[colour], alpha, 1, [...p, 1, 0]));
};
export function pins(stage) {
  const { start, part: brushed } = brush(stage);
  stage.add({
    order: 'floor',
    draw(_, lens, { ties = [], come = 1 }) {
      const under = ties.filter((t) => t[5]?.under);
      if (!under.length || come < 0.004) return;
      start(lens);
      for (const t of under) laid((kind, at, colour, alpha, ...more) => brushed(kind, at, colour, alpha * come, ...more), t);
    },
  });
  stage.add({
    order: 'top',
    draw(_, lens, { circle, hand, pin, ties = [], rings = [], come = 1 }) {
      if ((!circle && !pin && !ties.length) || come < 0.004) return;
      const part = (kind, at, colour, alpha, ...more) => brushed(kind, at, colour, alpha * come, ...more);
      start(lens);
      if (circle) part(0, [circle[0], circle[1], 0, circle[2]], BLUE, 1, 1.1, [circle[3], circle[4], 0, 0]);
      if (hand) part(1, [pin.x, pin.y, 0, 0.8], BLUE, 1, 1, [hand[0], hand[1], 0, 0]);
      for (const t of ties) if (!t[5]?.under) laid(part, t);
      for (const [x, y, r, alpha] of rings) part(0, [x, y, 0, r], BLUE, alpha, 1.6, [0, 7, 0, 0]);
      if (!pin) return;
      const { x, y, z = 0, alpha = 1, big = 1, lean = [0, 0] } = pin,
        h = z + PIN.high,
        X = x + lean[0] * PIN.high,
        Y = y + lean[1] * PIN.high;
      part(3, [X + 0.34 * h, Y + 0.46 * h, 0, PIN.head * big * (0.8 + 0.006 * h)], [0.17, 0.25, 0.6], 0.3 * alpha);
      part(1, [x + 0.34 * z, y + 0.46 * z, 0, 1.6], [0.17, 0.25, 0.6], 0.13 * alpha, 1, [X + 0.34 * h, Y + 0.46 * h, 0, 0]);
      part(1, [x, y, z, 1.15 * big], [0.23, 0.29, 0.52], alpha, 1, [X, Y, h, 0]);
      part(2, [X, Y, h, PIN.head * big], RED, alpha);
    },
  });
}
