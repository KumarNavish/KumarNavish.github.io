import * as T from 'three'

// The same studio panorama is sufficient for turned metal and for the exit
// ray of a marble. Sample its mip pyramid directly, with no cube-map bake
// every time the reader opens a scene.
const vertex = `
varying vec3 world,normalW,base;
void main(){
 mat4 frame=modelMatrix;
 #ifdef USE_INSTANCING
  frame=frame*instanceMatrix;
 #endif
 world=(frame*vec4(position,1.)).xyz;
 normalW=normalize(mat3(frame)*normal);
 base=color.rgb;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const lighting = `
uniform sampler2D roomMap;
varying vec3 world,normalW,base;
vec3 lamp=normalize(vec3(-.56,.8,-.38));
vec3 windowLight(vec3 ray,float blur){
 vec2 uv=vec2(atan(ray.z,ray.x)*.159154943+.5,asin(clamp(ray.y,-1.,1.))*.318309886+.5);
 vec3 e=textureLod(roomMap,uv,blur).rgb;
 float panes=smoothstep(.78,.99,min(e.b,e.r))*smoothstep(.04,.42,ray.y);
 return e*(1.+panes*2.4);
}
float glint(vec3 ray){return pow(max(0.,dot(ray,lamp)),94.);}
`
function shader(map, main, extra = {}) {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { roomMap: { value: map }, ...extra },
    vertexShader: vertex,
    fragmentShader:
      lighting +
      main +
      `
 #include <colorspace_fragment>
 }`,
  })
}
export function metal(map) {
  return shader(
    map,
    `
 void main(){
 vec3 n=normalize(normalW),v=normalize(cameraPosition-world);
 vec3 ray=reflect(-v,n);
 float edge=pow(1.-abs(dot(v,n)),4.);
 float lit=max(0.,dot(n,lamp));
 float grain=fract(sin(dot(floor(world.xy*vec2(62.,280.)),vec2(12.9898,78.233)))*43758.54);
 float ripple=sin(90.*length(world.xy-vec2(1.1,2.4))+.61*sin(31.*world.x));
 float blur=2.46+grain*.46+.17*ripple;
 vec3 env=windowLight(ray,blur);
 vec3 shine=mix(base,vec3(1.,.94,.78),.52*edge);
 vec3 light=base*(.095+.24*lit)+shine*(env*.93+glint(ray)*1.1);
 gl_FragColor=vec4(light*(.93+.07*grain),1.);
 `,
  )
}
export function glass(map, hue) {
  return shader(
    map,
    `
 uniform vec3 dye;
 void main(){
 vec3 n=normalize(normalW),v=normalize(cameraPosition-world);
 vec3 reflectRay=reflect(-v,n);
 // Snell at the front, an exact chord in the unit sphere, then
 // Snell at the back. The optical path also sets the absorption.
 vec3 inside=refract(-v,n,1./1.51);
 float chord=-2.*dot(n,inside);
 vec3 back=normalize(n+chord*inside);
 vec3 through=refract(inside,-back,1.51);
 vec3 filterColour=exp(log(.008+dye)*chord*.74);
 float f=.041+.959*pow(1.-clamp(dot(n,v),0.,1.),5.);
 vec3 behind=windowLight(through,1.3);
 vec3 caustic=dye*pow(max(0.,dot(n,normalize(v-lamp))),5.)*1.24;
 vec3 transmitted=filterColour*(behind*vec3(1.06,.9,.72)+.16)+caustic;
 vec3 reflected=windowLight(reflectRay,.49)*2.3+vec3(1.,.97,.9)*glint(reflectRay)*21.;
 gl_FragColor=vec4(mix(transmitted,reflected,f),1.);
 `,
    { dye: { value: new T.Color(hue) } },
  )
}
export function lacquer(map) {
  return shader(
    map,
    `
 void main(){
 vec3 n=normalize(normalW),v=normalize(cameraPosition-world),ray=reflect(-v,n);
 float f=.023+.36*pow(1.-abs(dot(n,v)),5.);
 vec3 l=normalize(vec3(-.55,.83,.32));
 float shade=max(0.,dot(n,l));
 float rim=pow(max(0.,dot(ray,l)),46.);
 vec3 rgb=base*(.42+1.05*shade)+.82*rim+windowLight(ray,.95)*f;
 gl_FragColor=vec4(rgb,1.);
 `,
  )
}

// The shallow inner wall sees a stretched image of the window. Compute the
// turned normal from the profile, so the aperture stays smooth at any scale.
export function bowl(map, dish = false) {
  const mat = metal(map)
  mat.vertexShader =
    `
  varying vec3 lathe;
  #ifndef DISH
  attribute vec3 ball0,ball1,ball2;
  varying vec3 b0,b1,b2;
  #endif
  ` +
    mat.vertexShader.replace(
      'base=color.rgb;',
      `
    base=color.rgb;
    lathe=position;
    #ifndef DISH
      b0=ball0; b1=ball1; b2=ball2;
    #endif
  `,
    )
  if (dish) mat.defines = { DISH: 1 }
  mat.fragmentShader =
    `
    varying vec3 lathe;
    #ifndef DISH
    varying vec3 b0,b1,b2;
    float cover(vec3 ball){
      vec2 d=lathe.xz-ball.xz-vec2(.09,.06);
      return 1.-.84*exp(-dot(d,d)*3.2)*(1.-smoothstep(.25,1.25,ball.y));
    }
    #endif
  ` +
    mat.fragmentShader.replace(
      'gl_FragColor=vec4(light',
      `
    #ifdef DISH
      vec2 q=lathe.xz;
      float ao=.88;
    #else
      vec2 q=lathe.xz/1.245;
      float ao=cover(b0)*cover(b1)*cover(b2);
    #endif
    float r=length(q);
    #ifndef DISH
    if(lathe.y<.048){
    #endif
      vec3 turned=normalize(vec3(-q.x*(.38+.24*r*r),1.,-q.y*(.38+.24*r*r)));
      vec3 dir=reflect(-v,turned);
      vec3 reflection=windowLight(dir,3.);
      vec2 aperture=abs(dir.xy-vec2(-.21,.54));
      float pane=(1.-smoothstep(.23,.42,aperture.x))*(1.-smoothstep(.21,.37,aperture.y));
      pane*=.67+.33*smoothstep(.0,.065,min(aperture.x,aperture.y));
      float spin=.96+.04*sin(190.*r);
      float pocket=1.-.52*smoothstep(.59,.95,r);
      float shineBand=pow(max(.0,.5+.5*sin(6.*q.x+1.9*q.y+1.55*r)),3.);
      vec3 brushed=vec3(.69,.338,.103)*(.34+.22*shineBand+.22*reflection)
                  + vec3(.99,.71,.37)*(.93*pane+.33*glint(dir));
      vec3 inner=brushed*spin*ao*pocket;
      vec3 lip=vec3(.26,.103,.022)+light*vec3(.58,.48,.42);
      lip*=.62+.51*smoothstep(.955,.992,r);
      lip+=vec3(.79,.52,.24)*pow(max(0.,n.y),6.);
      light=mix(inner,lip,smoothstep(.89,.97,r));
    #ifndef DISH
    }
    #endif
    gl_FragColor=vec4(light`,
    )
  return mat
}

// Sample the actual sieve behind each chip. The exit point is the first
// crossing of a face of the unit cube, with dents from the carved normal.
export function frost(map, plate, viewport) {
  const mat = shader(
    map,
    `
 uniform sampler2D plate;
 uniform vec2 viewport;
 varying vec3 local;
 varying float edge;
 varying mat3 frameDir;
 float line(float d,float width){
   return 1.-smoothstep(0.,width+fwidth(d)*.5,abs(d));
 }
 void main(){
   vec3 n=normalize(normalW), v=normalize(cameraPosition-world);
   float cosine=clamp(dot(v,n),.0,1.);
   vec3 incident=refract(-v,n,1./1.31);
   vec3 ray=transpose(frameDir)*incident;
   vec3 depth=(.501-sign(ray)*local)/max(abs(ray),vec3(.0001));
   float travel=max(.0,min(depth.x,min(depth.y,depth.z)));
   vec3 back=local+travel*ray;
   vec3 exitNormal=normalize(sign(back)*pow(abs(back)*2.,vec3(14.)));
   vec3 outRay=refract(incident,-frameDir*exitNormal,1.31);
   bool trapped=dot(outRay,outRay)<.02;
   vec2 uv=gl_FragCoord.xy/viewport;
   vec3 bend=mat3(viewMatrix)*((incident+v)*travel+(outRay+v)*.63);
   vec2 offset=bend.xy*edge*.132;
   vec3 behind=texture2D(plate,uv+offset).rgb;
   vec3 refl=reflect(-v,n);
   vec3 env=windowLight(refl,.7);
   vec3 inner=windowLight(reflect(incident,frameDir*exitNormal),1.6);
   vec3 aqua=vec3(.35,.75,.77);
   vec3 body=behind*exp(-vec3(.38,.12,.09)*travel*edge);
   if(trapped){
    vec3 internal=reflect(incident,frameDir*exitNormal);
    vec2 shift=(mat3(viewMatrix)*internal).xy*edge*.065;
    body=(inner*.4+texture2D(plate,uv+shift).rgb*.52)*vec3(.6,.86,.9)+.04;
   }
   body=mix(body,vec3(.78,.954,1.),.105);
   float fres=.022+.79*pow(1.-cosine,3.);
   vec3 rgb=mix(body,env*.76,fres);
   vec3 u=local+ray*travel*.52;
   vec2 vein=sin(18.*u.xy+2.*sin(u.yx*17.));
   float bubbles=1.-smoothstep(.067,.18,length(vein));
   rgb*=.93+.065*vein.x*vein.y;
   rgb+=.34*bubbles;
   float wav=.013*sin(22.*u.y+sin(63.*u.z))+.007*sin(81.*u.x);
   float cut=line(u.x+.37*u.y-.2*u.z+.14+wav,.006)*(1.-smoothstep(-.25,.18,u.y));
   cut+=line(u.z-.52*u.x+.07+wav,.009)*smoothstep(.19,.4,u.x);
   cut+=line(u.y+.78*u.x-.11+wav,.004)*smoothstep(.05,.38,u.y);
   float glint2=pow(max(.0,dot(refl,normalize(vec3(-.25,.84,.47)))),90.);
   float ridge=pow(max(.0,1.-max(max(abs(n.x),abs(n.y)),abs(n.z))),.65);
   rgb=mix(rgb,aqua,.29*ridge)+.69*cut+glint2*1.46+glint(refl)*1.3;
   gl_FragColor=vec4(rgb,1.);
 `,
    { plate: { value: plate }, viewport: { value: viewport } },
  )
  mat.vertexShader =
    'varying vec3 local; varying float edge; varying mat3 frameDir;\n' +
    mat.vertexShader.replace(
      'base=color.rgb;',
      `
  base=color.rgb;
  local=position;
  edge=length(frame[0].xyz);
  frameDir=mat3(frame)/max(.00001,edge);
 `,
    )
  return mat
}

export function folded(map, color) {
  const m = shader(
    map,
    `
 uniform vec3 stock;
 void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  float light=dot(n,normalize(vec3(-.44,.8,.32)));
  vec3 paper=mix(stock,vec3(1.,.973,.88),base.r);
  float grain=fract(sin(dot(floor(world.xz*460.),vec2(5.18,1.46)))*14742.);
  vec3 tint=paper*(.45+.60*light+.14*abs(n.y))+.021+grain*.011;
  if(stock.b>.85){
    tint=mix(vec3(.19,.34,.46),vec3(1.,.99,.94),smoothstep(-.19,.75,light));
    if(base.r>.5)tint*=vec3(.77,.89,.99);
  }
  tint=mix(tint*.68+vec3(.036,.071,.08),tint,smoothstep(.62,.77,world.y));
  gl_FragColor=vec4(tint,1.);
 `,
    { stock: { value: new T.Color(color) } },
  )
  m.side = T.DoubleSide
  return m
}
export function pressed(map) {
  const m = shader(
    map,
    `
 void main(){
   if(world.y<.19)discard;
   vec3 n=normalize(normalW),v=normalize(cameraPosition-world);
   float f=pow(1.-abs(dot(n,v)),2.);
   vec3 ray=reflect(-v,n);
   float band=smoothstep(.17,.85,abs(ray.y));
   vec3 glass=mix(vec3(.14,.46,.49),vec3(.68,.945,.96),band);
   vec3 sky=windowLight(ray,1.6);
   vec3 glints=sky*.19+.7*glint(ray);
   gl_FragColor=vec4(glass+glints,.47+.43*f);
 `,
  )
  m.transparent = true
  m.depthWrite = false
  m.side = T.DoubleSide
  return m
}
