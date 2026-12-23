// Windows that lie in the floor like pictures. Behind the glass pale hills under a clear or a dark sky; on the glass drops, and in every drop the hills
// upside down, because a drop is a lens. Where the drops are, glass.mjs works out. In the state of a film: windows: { n, data, drops: { n, data } }.
// data: EACH numbers for each window: x, y, z, chance of rain, its own number, how dark the sky is (0 to 1), strength, size;
// drops: DROP numbers for each drop: x, y, z of its place, size of its window, then half its width, how it is drawn out (2), how thin its upper end is,
// then its own number, that of its window, chance of rain, dark. The clip: a drop is not seen outside its glass: cx, cy, the middle of its window.
import { ROOM } from './stage.mjs';

export const PANE = { w: 88, h: 66, rim: 4.2 },
  EACH = 8,
  DROP = 16;
const HALF = `const vec2 H=vec2(${PANE.w / 2 - PANE.rim},${PANE.h / 2 - PANE.rim});`,
  // the land behind the window at a place (in millimetres of the pane), its edges soft over e
  LAND = `
const vec3 BLUE=vec3(.247,.357,.753),DUSK=vec3(.227,.29,.525);
float h1(float x,float id){return fract(sin(x*127.1+id*311.7)*43758.5453);}
vec3 blue(float a){return mix(vec3(1),BLUE,a);}
vec3 land(vec2 q,float id,float p,float g,float e){
 float wet=clamp((p-.5)*2.,0.,1.),far=.5+.5*clamp(-q.y/H.y,-1.,1.);
 vec3 c=blue(mix(.17-.09*far,.34+.10*wet+.10*far,g));
 vec2 sun=vec2((h1(1.,id)-.5)*1.1*H.x,-H.y*(.66-.3*h1(2.,id)));
 c=mix(c,vec3(1),(1.-g)*(1.-smoothstep(.0,.25,g))*clamp(.5+(H.y*.21-length(q-sun))/(2.*e),0.,1.));
 for(int j=0;j<3;j++){float f=float(j),a=h1(f*3.+5.,id)*6.3,b=h1(f*3.+6.,id)*6.3,s=(1.-.22*f)*H.x;
  float top=H.y*(.02+.27*f+(.15-.03*f)*sin(q.x/s*1.9+a)+.07*sin(q.x/s*4.3+b)+.02*sin(q.x/s*9.7+a+b));
  c=mix(c,mix(blue(.15+.11*f),mix(blue(.50+.15*f),DUSK,.12*f+.10*wet),g),clamp(.5+(q.y-top)/(2.*e),0.,1.));}
 return c;}`;
const VS = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec4 uFlat;out vec2 q;out vec3 wp;flat out vec4 k;${HALF}
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*H;wp=vec3(a.xy+q*b.w,a.z+1.9);k=vec4(a.w,b.xyz);
 if(uFlat.x>0.){q=c*uFlat.zw;gl_Position=vec4(c,0,1);}else gl_Position=see(wp);}`;
const FS = `#version 300 es
precision highp float;${ROOM}
in vec2 q;in vec3 wp;flat in vec4 k;uniform float uA;uniform vec4 uFlat;out vec4 o;${HALF}${LAND}
void main(){
 bool flat_=uFlat.x>0.;vec3 r=wp-uE;vec2 slip=flat_?vec2(0):r.xy/-r.z; // how far the eye slides for every unit it looks deeper
 float px=max(length(dFdx(q)),length(dFdy(q))),e=px*(.6+.75*(flat_?0.:soft(wp)));
 vec3 c=land(q+slip*22.,k.y,k.x,k.z,max(e,.55));
 // the frame: its inner side where we look at it aslant, the cross of the window, its edge
 vec2 deep=abs(q+slip*4.5)-H;float in_=clamp(.5+max(deep.x,deep.y)/(2.*e),0.,1.);c=mix(c,vec3(.80,.845,.955),in_);
 vec2 bar=vec2(abs(q.x)-1.2,abs(q.y+H.y*.16)-1.2),bs=vec2(abs(q.x+slip.x*4.5)-1.2,abs(q.y+slip.y*4.5+H.y*.16)-1.2);
 c=mix(c,vec3(.80,.845,.955),clamp(.5-min(bs.x,bs.y)/(2.*e),0.,1.));
 c=mix(c,vec3(1),clamp(.5-min(bar.x,bar.y)/(2.*e),0.,1.));
 vec2 rim=H-abs(q);float a=clamp(.5+min(rim.x,rim.y)/(2.*e),0.,1.)*k.w*uA;
 if(flat_&&a<.01){o=vec4(1);return;}
 o=flat_?vec4(mix(vec3(1),c,a),1):vec4(c*a,a);}`;
const DROP_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;layout(location=3)in vec4 d;uniform vec4 uFlat;
out vec2 l;out vec2 at;out vec3 wp;flat out vec4 kb;flat out vec4 kc;flat out vec3 kd;
void main(){
 float m=min(length(b.yz),.9),s=exp(m*.62),c2=clamp(b.y/max(length(b.yz),1e-5),-1.,1.),co=sqrt(.5+.5*c2),si=(b.z<0.?-1.:1.)*sqrt(.5-.5*c2);
 vec2 v=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.7,h=b.x*vec2(s,1./s);
 l=v*h;vec2 q=mat2(co,si,-si,co)*l;
 // from the box along its length into places of the drop as it hangs: q in millimetres of the pane
 at=q;kb=vec4(h,co,si);kc=c;kd=vec3(b.w,d.z,a.w);
 vec2 mid=a.xy-d.xy;wp=vec3(a.xy+q*a.w,a.z+1.9);l=mid/a.w+q;
 if(uFlat.x>0.)gl_Position=vec4(l/uFlat.zw*vec2(1,1),0,1);else gl_Position=see(wp);}`;
const DROP_F = `#version 300 es
precision highp float;${ROOM}
in vec2 l;in vec2 at;in vec3 wp;flat in vec4 kb;flat in vec4 kc;flat in vec3 kd;uniform float uA;uniform vec4 uFlat;out vec4 o;${HALF}${LAND}
void main(){
 vec2 h=kb.xy,q=at;float thin=kd.x,id=kc.y;
 // no drop is round: its rim hangs where the glass held it; one that runs is thin at the top
 float w=.5*(h.x+h.y),up=clamp(-q.y/(1.5*max(h.x,h.y)),0.,1.);q.x*=1.+1.15*thin*up;
 vec2 z=vec2(kb.z*q.x+kb.w*q.y,-kb.w*q.x+kb.z*q.y)/h;
 float an=atan(z.y,z.x),big=smoothstep(.5,1.6,w)*(1.-.8*thin);
 float R=1.+big*(.075*sin(2.*an+kc.x*40.)+.055*sin(3.*an+kc.x*71.)+.02*sin(5.*an+kc.x*23.));
 float d=length(z)/R,px=max(length(dFdx(at)),length(dFdy(at))),e=px*(.6+.75*(uFlat.x>0.?0.:soft(wp)));
 float a=clamp(.5+(1.-d)*min(h.x,h.y)/(2.*e),0.,1.);
 vec2 rim=H-abs(l);a*=clamp(.5+min(rim.x,rim.y)/(2.*e),0.,1.)*kd.y*uA;
 if(a<.004)discard;
 vec2 n=vec2(kb.z*z.x-kb.w*z.y,kb.w*z.x+kb.z*z.y)/R;d=min(d,1.);
 // the lens: what is right is seen left, what is below above; at the rim it sees far round
 vec2 view=-n*vec2(H.x*.8,H.y)*(.55+.55*d*d*d)+vec2(0,H.y*.10);
 vec3 c=land(view,id,kc.z,kc.w,max(H.y*e/max(w,.01),.9));
 float dark=mix(.45,1.,kc.w);
 c=mix(c,DUSK,dark*smoothstep(.70,1.02,d)*(.42-.30*n.y));     // the steep rim, darker above
 c=mix(c,vec3(1),.55*smoothstep(.35,.85,n.y)*smoothstep(1.05,.8,d)); // the light gathers below
 float g=length((n-vec2(-.30,-.42))*vec2(1.,1.5));c=mix(c,vec3(1),.92*clamp(.5+(.17-g)*w/(2.*e),0.,1.)*smoothstep(.35,.8,w/ (2.*e)));
 o=vec4(c*a,a);}`;

/** The windows of a film on its stage. Returns print(set, layer, window, drops): a window of eight numbers and its drops as a picture. */
export function windows(stage) {
  const { gl } = stage,
    pane = stage.program(VS, FS),
    drop = stage.program(DROP_V, DROP_F),
    layer = (each) => {
      const vao = gl.createVertexArray(),
        buf = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let k = 0; k < each / 4; k++) {
        gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 4 * each, 16 * k);
        gl.vertexAttribDivisor(k, 1);
      }
      gl.bindVertexArray(null);
      return (data, n) => {
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      };
    },
    panes = layer(EACH),
    drops = layer(DROP),
    both = (w, set) => {
      if (w.n) {
        set(pane);
        panes(w.data, w.n);
      }
      if (w.drops?.n) {
        set(drop);
        drops(w.drops.data, w.drops.n);
      }
    };
  stage.add({
    order: 'top',
    draw(_, lens, { windows: w, come = 1 }) {
      if (w)
        both(w, (p) => {
          stage.use(p, lens);
          gl.uniform1f(p.at.uA, come);
          gl.uniform4f(p.at.uFlat, 0, 0, 0, 0);
        });
    },
  });
  /** w: the window alone at 0, 0 with its drops, printed with its white border into a picture of W x H. */
  return function print(tex, k, w, W, H) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, k);
    gl.viewport(0, 0, W, H);
    both(w, (p) => {
      gl.useProgram(p.p);
      gl.uniform1f(p.at.uA, 1);
      gl.uniform3f(p.at.uS, W, H, 1);
      gl.uniform4f(p.at.uFlat, 1, 0, PANE.w / 2 - PANE.rim, PANE.h / 2 - PANE.rim);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(f);
  };
}
