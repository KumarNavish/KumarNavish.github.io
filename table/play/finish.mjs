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
