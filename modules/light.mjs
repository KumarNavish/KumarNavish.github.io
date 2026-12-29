// A flat lay in sunlight. Everything is seen from straight above, so the scene is a landscape of heights:
// first colours, slopes and heights are drawn, then one pass walks from every point towards the sun and looks for what stands in its way.
const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec4 cam; uniform float far;
vec4 place(vec3 p){ return vec4((p.xy - cam.xy) * cam.zw * far / (far - p.z), 0.9 - p.z / 45., 1.); }
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;

const SHEET_V = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec4 m;
centroid out vec3 N, P; out vec2 T; flat out int kind; out vec3 X;
void main(){ N = n; P = p; T = uv; kind = int(m.x + .5); X = m.yzw; gl_Position = place(p); }`;

const PAPER = `
uniform sampler2D grain; uniform sampler2DArray words; uniform float px;
layout(location=0) out vec4 colour; layout(location=1) out vec4 form;
const vec3 BLUE = vec3(.375,.65,.932), YELLOW = vec3(1.,.812,.12), CREAM = vec3(.992,.985,.945), INK = vec3(.105,.095,.09);
float tooth(vec2 p, float size){ return (texture(grain, p / size).r - .5) + (texture(grain, p / size / 9.7).g - .5) * 1.1; }`;

const SHEET_F = COMMON + PAPER + `
centroid in vec3 N, P; in vec2 T; flat in int kind; in vec3 X;
uniform sampler2D left, right, loose, close, slip, dust, card; uniform vec4 closeAt, pen, rows; uniform float closeSide, penOn, dustOn, swept, foldOn; uniform vec4 fold;
// a crease in the blue paper: one side of it looks to the light and the other away
float crease(float d){ float a = abs(d) * px, s = clamp(d * px + .5, 0., 1.); return mix(-.30 * exp(-a / 5.) - .10 * exp(-a / 34.), .20 * exp(-a / 6.) + .07 * exp(-a / 44.), s); }
void main(){
  vec3 c = CREAM, n = normalize(N); float gloss = 0., g = tooth(P.xy, 9.);
  if (kind == 0) { c = BLUE * (1. + (texture(grain, P.xy / 9.).r - .5) * .11 + (texture(grain, P.xy / 87.).g - .5) * .03); if (foldOn > 0.) c *= 1. + foldOn * (crease(P.x - fold.x) + crease(fold.y - P.y) + crease(fold.z - P.y) + crease(fold.w - P.y)); }
  else if (kind == 1 || kind == 8) {
    c = YELLOW * (1. + tooth(T * vec2(21.4, 28.6) + X.y * 3., 9.) * .085);
    if (kind == 8) { float s = T.x * 21.4; c *= 1. - .05 * smoothstep(.52, .48, s) - .12 * smoothstep(.05, .0, abs(s - .5)); if (X.x >= 0.) c = mix(c, INK, texture(words, vec3(T.x, 1. - T.y, X.x)).r * .95); }
  }
  else if (kind == 2 || kind == 4) {                                  // a printed page: X.x 0 left, 1 right
    vec2 q = vec2(T.x, 1. - T.y); c = CREAM * (1. + tooth(T * vec2(21., 28.), 9.) * .032);
    float k = kind == 4 ? texture(loose, vec2(X.x > .5 ? q.x : q.x, q.y)).r : X.x < .5 ? texture(left, q).r : texture(right, q).r;
    if (kind == 2) {
      if (abs(X.x - closeSide) < .5) { vec2 d = (q - closeAt.xy) / closeAt.zw; vec2 e = smoothstep(vec2(0.), vec2(.02), d) * smoothstep(vec2(1.), vec2(.98), d); k = mix(k, texture(close, d).r, e.x * e.y);
        vec2 a = (q - pen.xy) * vec2(21., 28.); float w = pen.z * penOn + .22, y = a.y + .018 * a.x * .5 + .012 * sin(a.x * 3.1);
        float on = smoothstep(-.24, -.19, a.x) * smoothstep(w + .02, w - .03, a.x + y * .25) * smoothstep(.185, .165, abs(y + .008 * sin(a.x * 17.))) * step(.001, penOn);
        c = mix(c, c * vec3(1.02, .90, .06) * (.95 + .05 * sin(a.x * 9.)), on); }
      { vec2 b = vec2(1. - q.x, q.y); c *= 1. - .05 * (X.x < .5 ? texture(left, b, 3.).r : texture(right, b, 3.).r); }
    }
    c = mix(c, INK * vec3(1., 1., 1.25), k * .88);
  }
  else if (kind == 3) { c = vec3(.93,.91,.83) * (.93 + .07 * sin(T.x * 260.)) * (1. - .10 * h1(floor(T.x * 90.))); }
  else if (kind == 5) {                                               // the ruled sheet, X unused; T in centimetres from the top left
    c = CREAM * (1. + tooth(T, 9.) * .05); float y = (T.y - rows.y) / rows.z, r = floor(y), f = fract(y);
    float line = smoothstep(1.2, .2, abs(T.y - rows.y - rows.z * round(y)) * px / max(1., px * .02)); if (y > -.5 && y < 16.5) c = mix(c, vec3(.55,.70,.90), line * .75);
    float x = (T.x - rows.x) / rows.w; if (x >= 0. && x <= 1. && y >= 0. && y < 16.) { float s = texture(dust, vec2(x, (r + .5) / 16.)).r; float on = clamp((s - (1. - f)) * rows.z * px + .5, 0., 1.) * min(1., s * rows.z * px * 1.4); on *= smoothstep(0., .03, dustOn * 1.03 * 16. - (r + x)) * step(5.5, r) * (1. - swept); c = mix(c, YELLOW, on); }
  }
  else if (kind == 6) { vec2 q = vec2(T.x, 1. - T.y); c = CREAM * (1. + tooth(T * vec2(25.6, 4.6), 9.) * .05); c = mix(c, INK, texture(slip, q).r * .95); }
  else if (kind == 7) { c = X; gloss = .6; }
  else if (kind == 9) { c = YELLOW * (1. + tooth(P.xy + X.y * 5., 9.) * .085); if (X.x >= 0.) c = mix(c, INK, texture(words, vec3(T.x, 1. - T.y, X.x)).r * .95); }
  else if (kind == 10) { c = texture(card, vec2(T.x, 1. - T.y)).rgb * (1. + tooth(P.xy + X.y * 5., 9.) * X.x); gloss = X.z; }
  else if (kind == 11) { c = X * (1. + tooth(P.xy + X.yx * 31. + P.z, 9.) * .07); }
  colour = vec4(c, gloss); form = vec4(n.xy, P.z, 1.);
}`;

// the field of books: one box for each, told apart by its number only
const BOOK_V = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform ivec4 span; uniform ivec2 fold; uniform float slips, stories, hide, clear, come, gather; uniform vec2 heart; uniform ivec2 lead; uniform float px;
centroid out vec3 N, P; out vec2 T, L; flat out vec2 rim; flat out float layer; out float seed; out float thin;
void main(){
  int i = gl_InstanceID % span.z, j = gl_InstanceID / span.z; vec2 at = vec2(float(span.x + i), float(span.y + j)); vec2 r = vec2(h2(at), h2(at + 7.7)) - .5; seed = h2(at + 3.1);
  int bx = int(floor(at.x / float(fold.x))), k = int(at.x) - bx * fold.x; int row = int(at.y); int w = row * fold.x + k + bx * fold.y; int n0 = int(stories); w = ((w % n0) + n0) % n0; layer = float(w);
  float d = length(at - heart), wave = exp(slips * 6.4) - 1.; thin = smoothstep(0., 1., clamp((wave - d) / (1. + wave * .3), 0., 1.));
  vec3 size = mix(vec3(21.4, 28.6, 3.6), vec3(21.4, 7.6, .06), thin); float a = r.x * .036, big = 1., up = thin > 0. ? sin(thin * 3.14159) * 3. : 0.;
  vec2 o = at * vec2(23.6, -30.8) + vec2(10.7, 14.3) + (vec2(r.y, seed - .5)) * .5; o.y -= thin * 9.6; o += normalize(at - heart + .001) * vec2(clear, -clear);
  { float g = clamp(gather * 1.6 - .6 * (.88 * min(1., d / 104.) + .12 * seed), 0., 1.); g = g * g * (3. - 2. * g); vec2 mid = heart * vec2(23.6, -30.8) + vec2(10.7, 14.3); o = mix(o, mid, g); big *= 1. - .55 * g * g * g - .45 * pow(g, 14.); up += g * 1.5; }
  float sea = exp(come * 6.4) - 1., here = (int(at.x) >= 0 && int(at.x) < lead.x && int(at.y) >= 0 && int(at.y) < lead.y) ? 1. : clamp((sea - d * (.8 + .4 * seed)) / (1. + sea * .35), 0., 1.); up += 46. * (1. - here) * (1. - here); big *= step(.0001, here) * mix(.86, 1., here);
  if (int(hide) == int(at.x) && int(at.y) == int(heart.y) || gather > 0. && d > 104.) big = 0.;
  // from far away a book is a few points of light wide: its edge is drawn by how much of each point it covers
  vec2 full = size.xy * big * (1. + vec2(.1, .074) * smoothstep(1.1, .25, px) * (1. - thin)), l = (p.xy - .5) * (full + (px <= 1.1 && big > 0. ? 1.4 / px : 0.)); T = l / max(full, vec2(.001)) + .5; L = l * px; rim = full * px * .5;
  vec3 q = vec3(mat2(cos(a), sin(a), -sin(a), cos(a)) * l, p.z * size.z * big + up);
  N = n; P = vec3(o, 0.) + q; gl_Position = place(P); }`;
const BOOK_F = COMMON + PAPER + `
centroid in vec3 N, P; in vec2 T, L; flat in vec2 rim; flat in float layer; in float seed; in float thin;
void main(){
  vec3 c; if (N.z > .5) { float s = T.x * 21.4; vec3 y = YELLOW * (1. + tooth(T * vec2(21.4, 28.6) + seed * 40., 9.) * .085) * (1. + (seed - .5) * (px <= 1.1 ? mix(.16, .05, smoothstep(.2, 1.1, px)) : .05)); y *= 1. - .05 * smoothstep(.52, .48, s) - .12 * smoothstep(.05, .0, abs(s - .5));
    vec3 w = CREAM * (1. + tooth(T * 20. + seed * 40., 9.) * .05); c = mix(y, w, smoothstep(.2, .7, thin)); float v = mix(1. - T.y, 1. - T.y * .2657, thin); c = mix(c, INK, texture(words, vec3(T.x, v, layer)).r * .95); }
  else { c = vec3(.93,.91,.83) * .95; if (N.x < -.5) c = YELLOW * .97; }
  float on = 1.; if (px <= 1.1) { vec2 e = clamp(min(rim, L + .5) - max(-rim, L - .5), 0., 1.); on = e.x * e.y; }
  colour = vec4(c, px <= 1.1 ? on : 0.); form = vec4(N.xy, P.z, on); }`;

// the small squares of paper: they fall out of the book onto the lines, and are pushed together
const BIT_V = COMMON + `
layout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec4 b;   // a: x, y on the sheet, side, number; b: x, width when pushed together, delay, seed
uniform vec4 from; uniform float fall, push, lineH, px; uniform vec2 base;
out vec3 P; flat out float seed; flat out float shade;
void main(){
  float t = clamp(fall * 1.45 - b.z * 1.0, 0., .45) / .45, e = 1. - pow(1. - t, 2.6); seed = b.w;
  float s = max(a.z, .9 / px * step(.0001, t)); vec2 to = a.xy + vec2(s * .5, s * .5), st = from.xy + from.zw * vec2(h1(b.w), h1(b.w + 2.)); vec2 c = mix(st, to, e); c += vec2(sin(t * 5. + b.w * 9.), cos(t * 4. + b.w * 5.)) * (1. - t) * t * 5.; float z = .06 + sin(3.14159 * pow(t, .8)) * (a.z * 4.5 + (.12 + .5 * h1(b.w + 5.)) * min(1., a.z * 5.) + .06);
  float turn = (1. - e) * (h1(b.w + 1.) - .5) * 9. + (h1(b.w + 4.) - .5) * .05; vec2 size = vec2(s);
  float v = clamp(push * 1.6 - (1. - b.z) * .6, 0., 1.); v = v * v * (3. - 2. * v); vec2 end = base + vec2(b.x + b.y * .5, lineH * .5); c = mix(c, end, v); size = mix(size, vec2(b.y * 1.01, lineH), v); turn *= 1. - v; z += v * .02;
  if (t <= 0. || t >= 1. && size.x * px < .2 && v < .5) size *= t <= 0. ? 0. : 1.;
  vec2 q = (p - .5) * size * .985; q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q; P = vec3(c + q, z); shade = h1(b.w + 8.); gl_Position = place(P); }`;
const BIT_F = COMMON + PAPER + `
in vec3 P; flat in float seed; flat in float shade;
void main(){ colour = vec4(YELLOW * (.965 + .06 * shade) * (1. + tooth(P.xy + seed * 9., 9.) * .07), 0.); form = vec4(0., 0., P.z, 1.); }`;

// the measured points: discs out of a hole punch. a: what is said before, what is said now, what was measured, a number of its own
const DOT_V = COMMON + `
layout(location=0) in vec2 p; layout(location=1) in vec4 a;
uniform vec4 axes; uniform vec4 tol; uniform float turn, shift, sig, size, fall, under, px;   // axes: where 0,0 lies and how long 1 is; tol: how far to the right of the line, and how far from it, is still right; the smallest and the largest value
out vec3 P; flat out float seed; flat out float bad;
void main(){
  float s = h1(a.w), t = clamp(turn * 1.5 - s * .5, 0., 1.); t = t * t * (3. - 2. * t); seed = a.w; float x = sig > .5 ? 1. / (1. + exp(-(a.x + shift))) : mix(a.x, a.y, t);
  float e = clamp(fall * 1.7 - h1(a.w + 2.) * .7, 0., 1.), d = clamp(e * 1.35 - .35, 0., 1.); d = d * d * (3. - 2. * d); bad = max(step(a.z + tol.x, x), step(tol.y, abs(x - a.z))) * step(.98, d);   // it lies at the lower edge, where the equation puts it, and rises to what was measured
  vec2 v = vec2(clamp(x, tol.z, tol.w), mix(tol.z, a.z, d)), c = axes.xy + v * axes.zw; float z = under + .06 + h1(a.w + 4.) * .3 + 1.4 * sin(3.14159 * d) + (sig > .5 ? 0. : sin(t * 3.14159) * abs(a.y - a.x) * axes.z * .12);
  P = vec3(c + p * max(size, 1.1 / px) * min(1., e * 5.), z); gl_Position = place(P); }`;
const DOT_F = COMMON + PAPER + `
in vec3 P; flat in float seed; flat in float bad;
void main(){ colour = vec4(mix(YELLOW, vec3(.886,.322,.184), bad) * (.95 + .1 * h1(seed + 6.)) * (1. + tooth(P.xy + seed * 9., 9.) * .07), 0.); form = vec4(0., 0., P.z, 1.); }`;

const LIGHT_V = `#version 300 es
out vec2 uv; void main(){ uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
const SHADE_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D colour, form, grain, shade; uniform vec2 size; uniform vec4 cam; uniform float ppc, top, time, leaves;
const vec2 S = vec2(-.777, .629); const float RISE = .7536;
float H(vec2 p, float l){ return textureLod(form, p, l).z; }
void main(){
  float z = texture(form, uv).z, reach = (top - z) / RISE, dark = 0.; vec2 unit = S * ppc / size;
  ivec2 b = ivec2(gl_FragCoord.xy) & 3; int m = b.x ^ b.y; float j = (float((m & 1) * 8 + (b.y & 1) * 4 + (m >> 1) * 2 + (b.y >> 1)) + .5) / 16., first = 1.2 / ppc;
  if (reach > first) { float grow = pow(max(reach / first, 1.0001), 1. / 26.), d = first * mix(1., grow, j);
    for (int i = 0; i < 27; i++) { if (d > reach) break;
      float l = max(0., log2(d * ppc * .035)), h = H(uv + unit * d, l), over = h - z - RISE * d; dark = max(dark, smoothstep(0., 1., over / (.012 + d * .07)));
      float e = (h - z) / RISE; if (e > d && h - z > .02) { float w = max(0., log2(e * ppc * .05)); dark = max(dark, smoothstep(.3, .7, (H(uv + unit * e, w) - z) / (h - z)) * smoothstep(.02, .05, h - z)); }
      d *= grow; } }
  float sky = 0.; for (int i = 1; i < 6; i++) { float l = float(i) + max(0., log2(ppc / 22.)), r = exp2(l) / ppc; sky += clamp((H(uv, l) - z) / r, 0., 1.4); }
  float relief = smoothstep(.3, 1.8, 3.6 * ppc); o = vec4(1. - dark * relief, 1. - relief * .7 * (1. - exp(-.62 * sky)), 0., 1.);   // too far away to see how thick a book is

}`;
const LIGHT_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D colour, form, grain, shade, tree; uniform vec2 size; uniform vec4 cam, pool; uniform float ppc, top, time, leaves;
vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 out_(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){
  vec4 a = texture(colour, uv), f = texture(form, uv); float z = f.z, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 g = vec3(0.);
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 p = uv + (vec2(x, y) + .5) / size; float w = .02 + exp(-abs(texture(form, p).z - z) * 9.); g += vec3(texture(shade, p).rg, 1.) * w; }
  float sun = g.x / g.z, sky = g.y / g.z;
  vec3 n = vec3(f.xy, sqrt(max(0., 1. - dot(f.xy, f.xy)))); float facing = max(0., dot(n, vec3(-.6206, .5025, .6018))) / .6018;
  // the sun comes through a window: a patch of light with a soft edge, and in it the shadow of a tree that moves in the wind. Outside it only the blue of the sky is left
  float wide = size.x / size.y; vec2 q = (uv - .5) * vec2(wide, 1.), a0 = vec2(pool.x * wide, pool.y), b0 = vec2(pool.z * wide, pool.w), at = vec2(uv.x * wide, 1. - uv.y);
  vec2 e = min(at - a0, b0 - at); float edge = min(e.x, e.y), patch_ = smoothstep(-.030, .034, e.x) * smoothstep(-.026, .030, e.y);
  vec2 wind = vec2(sin(time * .43) + .6 * sin(time * 1.07 + 1.), sin(time * .37 + 2.) + .5 * sin(time * .91)) * .011;
  float near = textureLod(tree, q * vec2(.62, .62) + vec2(.11, .3) + wind, 3.1).r, high = textureLod(tree, q.yx * vec2(.47, -.47) + vec2(.6, .2) + wind.yx * 1.7, 4.4).r;
  float leaf = 1. - (1. - smoothstep(.3, .72, near) * .8) * (1. - smoothstep(.25, .8, high) * .62); leaf *= mix(1., .34, smoothstep(.02, .30, edge)) * leaves; sun *= patch_ * (1. - leaf);
  // in the shade the blue table goes deep, white paper turns pale blue, and yellow and red keep their warmth
  vec3 own = a.rgb, shady = mix(vec3(.28, .385, .53), vec3(.40, .53, .74), smoothstep(.45, .8, min(own.r, min(own.g, own.b)))); shady = mix(shady, vec3(.50, .385, .40), smoothstep(.1, .6, (own.r - own.b) / max(own.r, .001)) * step(own.b, own.r));
  vec3 light = (1. - shady) * sun * min(facing, 1.28) + shady * sky * (.75 + .25 * n.z) + vec3(.02, .035, .05) * (1. - facing);
  vec3 c = lin(a.rgb) * light; if (a.a > 0.) { vec3 b = normalize(vec3(-.6206, .5025, 1.6018)); c += a.a * pow(max(0., dot(n, b)), 60.) * .5 * sun; }
  o = vec4(out_(clamp(c, 0., 1.)) + (j - .5) / 255., 1.);
}`;

export function light(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  gl.getExtension('OES_texture_float_linear');
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P = { sheet: make(SHEET_V, SHEET_F), book: make(BOOK_V, BOOK_F), bit: make(BIT_V, BIT_F), dot: make(DOT_V, DOT_F), shade: make(LIGHT_V, SHADE_F), light: make(LIGHT_V, LIGHT_F) };
  const names = ['grain', 'words', 'left', 'right', 'loose', 'close', 'slip', 'dust', 'colour', 'form', 'shade', 'card', 'tree'], unit = Object.fromEntries(names.map((n, i) => [n, i])), tex = {};
  const bind = (n, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit[n]); gl.bindTexture(kind, tex[n] ??= gl.createTexture()); };
  const wrap = (k, w, min = gl.LINEAR_MIPMAP_LINEAR) => { gl.texParameteri(k, gl.TEXTURE_WRAP_S, w); gl.texParameteri(k, gl.TEXTURE_WRAP_T, w); gl.texParameteri(k, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(k, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  // the tooth of the paper
  { const n = 512, r = new Float32Array(n * n), s = new Float32Array(n * n); let a = 7; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n * n; i++) { r[i] = rnd() - .5; s[i] = rnd() - .5; }
    const blur = (x, k) => { const y = new Float32Array(n * n); for (let pass = 0; pass < 2; pass++) { for (let j = 0; j < n; j++) { let t = 0; for (let i = -k; i <= k; i++) t += x[j * n + ((i + n) % n)]; for (let i = 0; i < n; i++) { y[i * n + j] = t; t += x[j * n + ((i + k + 1) % n)] - x[j * n + ((i - k + n) % n)]; } } x.set(y); } return x; };
    for (let i = 0; i < 2; i++) blur(r, 1); for (let i = 0; i < 3; i++) blur(s, 9); const norm = (x) => { let v = 0; for (const q of x) v += q * q; v = Math.sqrt(v / x.length); for (let i = 0; i < x.length; i++) x[i] = Math.max(0, Math.min(255, 128 + x[i] / v * 42)); }; norm(r); norm(s);
    const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = r[i]; d[i * 4 + 1] = s[i]; d[i * 4 + 3] = 255; } bind('grain'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); wrap(gl.TEXTURE_2D, gl.REPEAT); }
  // the tree at the window: twigs with leaves, drawn once and blurred by being read small
  { const n = 512, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = n; x.fillRect(0, 0, n, n); x.fillStyle = x.strokeStyle = '#fff'; let a = 41; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
    const leaf = (l) => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, l * .36, l, 0); x.quadraticCurveTo(l * .45, -l * .36, 0, 0); x.fill(); };
    for (let k = 0; k < 9; k++) { const X = rnd() * n, Y = rnd() * n, turn = -.9 + rnd() * 1.1, bend = (rnd() - .5) * .16, size = 44 + rnd() * 34; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.save(); x.translate(X + dx, Y + dy); x.rotate(turn); for (let i = 0; i < 11; i++) { x.lineWidth = 5 - i * .36; x.beginPath(); x.moveTo(0, 0); x.lineTo(24, 0); x.stroke(); x.translate(24, 0); x.rotate(bend); x.save(); x.rotate((i % 2 ? 1 : -1) * (.75 + (i * 7 % 5) * .07)); leaf(size * (1 - i * .045)); x.restore(); } leaf(size * .6); x.restore(); } }
    bind('tree'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); wrap(gl.TEXTURE_2D, gl.REPEAT); }
  const dyn = gl.createVertexArray(), dynB = gl.createBuffer(); gl.bindVertexArray(dyn); gl.bindBuffer(gl.ARRAY_BUFFER, dynB); [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 48, o); });
  const box = gl.createVertexArray(); { const v = []; const face = (o, a, b, n) => { const q = (s, t) => v.push(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, ...n); q(0, 0); q(1, 0); q(0, 1); q(0, 1); q(1, 0); q(1, 1); };
    face([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]); face([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); face([0, 1, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]); face([0, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0]); face([1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]);
    gl.bindVertexArray(box); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); }
  const bits = gl.createVertexArray(); let bitN = 0;
  const G = { w: 0, h: 0 }, cards = {}, heaps = {}, ROUND = 10, round = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, round); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: ROUND - 2 }, (_, i) => [0, i + 1, i + 2].flatMap((k) => [Math.cos(k / ROUND * 6.28319), Math.sin(k / ROUND * 6.28319)])).flat()), gl.STATIC_DRAW);
  function room(w, h) {
    if (G.w === w && G.h === h) return; Object.assign(G, { w, h }); const levels = 1 + Math.floor(Math.log2(Math.max(w, h)));
    for (const n of ['colour', 'form', 'shade']) { if (tex[n]) gl.deleteTexture(tex[n]); delete tex[n]; bind(n); gl.texStorage2D(gl.TEXTURE_2D, n === 'form' ? levels : 1, n === 'form' ? gl.RGBA16F : gl.RGBA8, w, h); wrap(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, n === 'form' ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); }
    G.out ??= gl.createFramebuffer(); G.dim ??= gl.createFramebuffer(); G.in ??= gl.createFramebuffer(); for (const r of ['c', 'f', 'd']) { if (G[r]) gl.deleteRenderbuffer(G[r]); G[r] = gl.createRenderbuffer(); }
    const many = Math.min(w * h < 3.2e6 ? 4 : w * h < 6e6 ? 2 : 0, ...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES).slice(0, 1)); G.many = many;
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.in); [['c', gl.RGBA8, gl.COLOR_ATTACHMENT0], ['f', gl.RGBA16F, gl.COLOR_ATTACHMENT1], ['d', gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([r, k, at]) => { gl.bindRenderbuffer(gl.RENDERBUFFER, G[r]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, k, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, G[r]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.colour, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex.form, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.dim); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.shade, 0);
  }
  const base = (p, s) => { gl.useProgram(p.p); for (const n of names) if (p.u[n]) gl.uniform1i(p.u[n], unit[n]); gl.uniform4f(p.u.cam, ...s.cam); if (p.u.far) gl.uniform1f(p.u.far, s.far); if (p.u.px) gl.uniform1f(p.u.px, s.ppc); };
  return {
    gl,
    ink(name, source) { bind(name); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); wrap(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); },
    card(name, source) { const k = gl.TEXTURE_2D; tex.card = cards[name] ??= gl.createTexture(); bind('card'); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(k, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(k); wrap(k, gl.CLAMP_TO_EDGE); if (sharp) gl.texParameterf(k, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); },
    dust(w, h, data) { bind('dust'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data); wrap(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); },
    covers(w, h, n) { bind('words', gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(Math.max(w, h))), gl.R8, w, h, n); wrap(gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE); },
    cover(i, source, done = true) { bind('words', gl.TEXTURE_2D_ARRAY); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, source.width, source.height, 1, gl.RED, gl.UNSIGNED_BYTE, source); if (done) gl.generateMipmap(gl.TEXTURE_2D_ARRAY); },
    bits(data) { bitN = data.length / 8; gl.bindVertexArray(bits); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } },
    // a heap of points: four numbers for each, see DOT_V
    heap(name, data) { const k = heaps[name] ??= { v: gl.createVertexArray(), b: gl.createBuffer() }; k.n = data.length / 4; gl.bindVertexArray(k.v); gl.bindBuffer(gl.ARRAY_BUFFER, round); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, k.b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null); },
    // s: pool [left, top, right, bottom] of the patch of sunlight in parts of the window, cam [x, y, half-widths turned over], far, ppc (pixels in a centimetre), mesh (Float32Array), uniforms, field, bits, top, time
    draw(s) {
      const { width: w, height: h } = canvas; room(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, G.in); gl.viewport(0, 0, w, h); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearBufferfv(gl.COLOR, 0, [.375, .65, .932, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 1]); gl.clearBufferfv(gl.DEPTH, 0, [1]);
      for (const n of names) if (!['colour', 'form', 'shade'].includes(n) && tex[n]) bind(n, n === 'words' ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D);
      for (const n of ['colour', 'form', 'shade']) { gl.activeTexture(gl.TEXTURE0 + unit[n]); gl.bindTexture(gl.TEXTURE_2D, null); }
      base(P.sheet, s); gl.uniform1f(P.sheet.u.foldOn, 0); for (const [k, v] of Object.entries(s.set ?? {})) if (P.sheet.u[k]) (Array.isArray(v) ? gl.uniform4f(P.sheet.u[k], ...v) : gl.uniform1f(P.sheet.u[k], v));
      gl.bindVertexArray(dyn); gl.bindBuffer(gl.ARRAY_BUFFER, dynB); gl.bufferData(gl.ARRAY_BUFFER, s.mesh, gl.DYNAMIC_DRAW); if (s.runs) for (const [name, from, to] of s.runs) { if (name) { tex.card = cards[name]; bind('card'); } gl.drawArrays(gl.TRIANGLES, from, to - from); } else gl.drawArrays(gl.TRIANGLES, 0, s.mesh.length / 12);
      if (s.field && s.field.span[2] > 0 && s.field.span[3] > 0) { const f = s.field, u = P.book.u; base(P.book, s); gl.uniform4i(u.span, ...f.span); gl.uniform2i(u.fold, ...f.fold); gl.uniform1f(u.slips, f.slips); gl.uniform1f(u.stories, f.stories); gl.uniform1f(u.hide, f.hide); gl.uniform1f(u.clear, f.clear); gl.uniform1f(u.come, f.come); gl.uniform1f(u.gather, f.gather); gl.uniform2i(u.lead, ...f.lead); gl.uniform2f(u.heart, ...f.heart); const near = s.ppc > 1.1; gl.bindVertexArray(box); if (!near) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); }
        gl.drawArraysInstanced(gl.TRIANGLES, 0, near ? 30 : 6, f.span[2] * f.span[3]); gl.disable(gl.BLEND); gl.depthMask(true); }
      if (s.bits) { const b = s.bits, u = P.bit.u; base(P.bit, s); gl.uniform4f(u.from, ...b.from); gl.uniform1f(u.fall, b.fall); gl.uniform1f(u.push, b.push); gl.uniform1f(u.lineH, b.line); gl.uniform2f(u.base, ...b.base); gl.bindVertexArray(bits); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, bitN); }
      for (const d of s.heaps ?? []) { const k = heaps[d.name], u = P.dot.u; if (!k) continue; base(P.dot, s); gl.uniform4f(u.axes, ...d.axes); gl.uniform4f(u.tol, ...d.tol); for (const n of ['turn', 'shift', 'sig', 'size', 'fall', 'under']) gl.uniform1f(u[n], d[n] ?? 0); gl.bindVertexArray(k.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, (ROUND - 2) * 3, k.n); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, G.in); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, G.out);
      for (const i of [0, 1]) { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.drawBuffers(i ? [gl.NONE, gl.COLOR_ATTACHMENT1] : [gl.COLOR_ATTACHMENT0, gl.NONE]); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.disable(gl.DEPTH_TEST); bind('colour'); bind('form'); gl.generateMipmap(gl.TEXTURE_2D);
      const last = (p) => { base(p, s); const u = p.u; gl.uniform2f(u.size, w, h); gl.uniform1f(u.ppc, s.ppc); gl.uniform1f(u.top, s.top); gl.uniform1f(u.time, s.time); gl.uniform1f(u.leaves, s.leaves ?? 1); gl.uniform4f(u.pool, ...s.pool ?? [-1, -1, 2, 2]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, G.dim); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); last(P.shade); gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind('shade'); last(P.light);
    },
  };
}
