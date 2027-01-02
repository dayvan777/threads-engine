/* 3D relief reel engine: a real relief globe (ETOPO heights) with a sea whose level can be moved, in the reels' paper style.
 * Same contract as engine.js: deterministic window.renderFrame(t), window.READY, window.SCENE_META.
 * One mesh of rings is centred on whatever the camera looks at, so the globe view and a 500 km close-up use the same code.
 * Scene (stories/<name>/scene.js): camera rows [t, lon, lat, widthKm, pitch, heading, relief, ease|'fly'], level(t) in metres,
 * tex [[t0, 'channel'], ...], routes, labels, pins, tags, cards, update(t, ctx), cues. */
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
THREE.ColorManagement.enabled = false;
const W = 1080, H = 1920, R_KM = 6371, D2R = Math.PI / 180, qs = new URLSearchParams(location.search), story = qs.get('story');
const overlay = document.getElementById('overlay');
const div = (cls, html = '', parent = overlay) => { const n = document.createElement('div'); n.className = cls; n.innerHTML = html; parent.appendChild(n); return n; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, prog = (t, a, b) => clamp((t - a) / (b - a));
const E = { io: k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), sine: k => .5 - .5 * Math.cos(Math.PI * k), out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, lin: k => k,
  back: k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); } };
const vis = (t, w, fin = .3, fout = .25) => (!w ? 1 : Math.min(E.out(prog(t, w[0], w[0] + fin)), 1 - E.in(prog(t, w[1] - fout, w[1]))));
const json = u => fetch(u).then(r => r.json());
const S = (await import(`/stories/${story}/scene.js`)).default, timing = await json(`/stories/${story}/timing.json`);

// ---------- textures ----------
const TEX = `/out/${S.texDir || story}/tex/`, META = await json(TEX + 'tex.json'), T = {};
const img = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
const HAS_ID = !!S.ids, blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
const f16 = h => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : s * (1 + f / 1024) * 2 ** (e - 15); };
for (const n of Object.keys(META)) {
  const m = META[n], buf = new Uint16Array(await (await fetch(TEX + n + '.h16')).arrayBuffer());
  const h = new THREE.DataTexture(buf, m.w, m.h, THREE.RedFormat, THREE.HalfFloatType), l = new THREE.Texture(await img(TEX + n + '.png'));
  for (const x of [h, l]) { x.flipY = false; x.wrapS = n === 'world' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; x.wrapT = THREE.ClampToEdgeWrapping; x.minFilter = THREE.LinearMipmapNearestFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.needsUpdate = true; }
  l.colorSpace = THREE.NoColorSpace; T[n] = { ...m, th: h, tl: l, buf, ti: blank, ta: blank };
  if (m.fake) { const fb = new Uint16Array(await (await fetch(TEX + n + '.fh.h16')).arrayBuffer()), fh = new THREE.DataTexture(fb, m.w, m.h, THREE.RedFormat, THREE.HalfFloatType), fl = new THREE.Texture(await img(TEX + n + '.fl.png'));
    for (const x of [fh, fl]) { x.flipY = false; x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping; x.minFilter = THREE.LinearMipmapNearestFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.colorSpace = THREE.NoColorSpace; x.needsUpdate = true; } T[n].fh = fh; T[n].fl = fl; T[n].fb = fb; }
  if (HAS_ID) for (const [k, ext, near] of [['ti', '.id.png', 1], ['ta', '.ax.png', 0]]) { const x = T[n][k] = new THREE.Texture(await img(TEX + n + ext)); x.format = near ? THREE.RGBAFormat : THREE.RGFormat; x.flipY = false; x.colorSpace = THREE.NoColorSpace; x.wrapS = l.wrapS;
    x.minFilter = near ? THREE.NearestFilter : THREE.LinearMipmapNearestFilter; x.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; x.generateMipmaps = !near; x.needsUpdate = true; }
}
const heightAt = (lon, lat, n) => {   // bilinear, CPU side, for lines and pins
  const r = T[n], x = ((((lon - r.lon0) % 360) + 360) % 360) / r.dlon * r.w - .5, y = (r.lat1 - lat) / r.dlat * r.h - .5;
  if (n !== 'world' && (x < 1 || y < 1 || x > r.w - 2 || y > r.h - 2)) return heightAt(lon, lat, 'world');
  const i = Math.floor(x), j = clamp(Math.floor(y), 0, r.h - 2), u = x - i, v = clamp(y - j), q = (a, b) => f16(r.buf[b * r.w + ((a % r.w) + r.w) % r.w]);
  return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v);
};
const F = h => Math.sign(h) * Math.pow(Math.abs(h), .6);
const vec = (lon, lat) => new THREE.Vector3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lon * D2R));
const lonlat = v => [Math.atan2(-v.z, v.x) / D2R, Math.asin(clamp(v.y, -1, 1)) / D2R];

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
const SS = +(qs.get('ss') || S.ss || 1); renderer.setPixelRatio(SS);   // drawn SS times larger and scaled down: clean edges renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(), top3 = new THREE.Scene(), FOV = S.fov || 30, cam3 = new THREE.PerspectiveCamera(FOV, W / H, .001, 50);
const N_RING = +(qs.get('rings') || 420), N_SEC = +(qs.get('secs') || 640);
const rings = (nr, ns) => { const geo = new THREE.BufferGeometry(), p = new Float32Array((nr + 1) * (ns + 1) * 3), ix = new Uint32Array(nr * ns * 6); let k = 0;
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= ns; j++) { p[k++] = i / nr; p[k++] = j / ns * 2 * Math.PI; p[k++] = 0; }
  k = 0; for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) { const a = i * (ns + 1) + j, b = a + ns + 1; ix.set([a, a + 1, b, a + 1, b + 1, b], k); k += 6; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); return geo; };
const U = { uC: { value: new THREE.Vector3() }, uE: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uA: { value: 1 }, uG: { value: 1.6 }, uX: { value: 1e-4 }, uLevel: { value: 0 }, uEye: { value: new THREE.Vector3() },
  uSun: { value: new THREE.Vector3() }, uT: { value: 0 }, uWh: { value: T.world.th }, uWl: { value: T.world.tl }, uRh: { value: T.world.th }, uRl: { value: T.world.tl }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMix: { value: 0 }, uFade: { value: .05 }, uIso: { value: S.iso ?? 1 }, uGlobe: { value: 1 }, uNew: { value: 1 }, uGlow: { value: 0 }, uAlpha: { value: 1 }, uVort: { value: new THREE.Vector4(1, 0, 0, 0) },
  uSS: { value: SS }, uWi: { value: T.world.ti }, uWa: { value: T.world.ta }, uRi: { value: T.world.ti }, uRa: { value: T.world.ta }, uLut: { value: null }, uLH: { value: 0 }, uSunT: { value: new THREE.Vector3() }, uBord: { value: 1 }, uSat: { value: S.sat || 0 },
  uSee: { value: new THREE.Vector4() }, uSeeA: { value: new THREE.Vector2(0, 1) },   // uSeeA: bearing the sweep starts from, direction (+1 clockwise)
  uSeeP: { value: new THREE.Vector3(1, 0, 0) },
  uFh: { value: blank }, uFl: { value: blank }, uFk: { value: new THREE.Vector4(0, 0, 1, 0) },   // S.fake(t) -> [strength, longitude of the growing end, softness in degrees, western start]
  uBas: { value: new THREE.Vector4(0, 0, 0, 0) }, uBasL: { value: 0 } };   // S.basin = { box: [lon0, lon1, lat0, lat1], level: t => m }: water of its own inside a box
for (const [k, v] of Object.entries(S.uniforms || {})) U[k] = { value: v === 'tex' ? blank : typeof v === 'function' ? v(THREE) : new [, , THREE.Vector2, THREE.Vector3, THREE.Vector4][v.length](...v) };   // a scene's own shader inputs, used by its S.gl = { decl, land, sea }
// 256 x 2 look-up table by country id: row 0 = tint (rgb + strength), row 1 = lift
const lut = new Uint8Array(256 * 2 * 4); U.uLut.value = new THREE.DataTexture(lut, 256, 2, THREE.RGBAFormat, THREE.UnsignedByteType); U.uLut.value.needsUpdate = true;
const IDS = HAS_ID ? S.idNames || await json('/calc/ids.json') : [], idOf = n => IDS.findIndex(x => x[1] === n) + 1;
const COMMON = `
  precision highp float; precision highp sampler2D;
  uniform sampler2D uWh, uWl, uRh, uRl; uniform vec4 uBox; uniform float uFade, uMix, uX, uLevel, uT, uIso, uGlobe, uNew, uGlow, uAlpha; uniform vec3 uEye, uSun; uniform vec4 uVort, uSee; uniform float uSS, uLH, uBord, uSat; uniform sampler2D uWi, uWa, uRi, uRa, uLut; uniform vec3 uSunT, uSeeP; uniform vec2 uSeeA; uniform sampler2D uFh, uFl; uniform vec4 uFk, uBas; uniform float uBasL; ${S.gl ? S.gl.decl : ''} ${S.gl && S.gl.wave ? `float wave(vec2 q) { ${S.gl.wave} }` : ''}
  const float PI = 3.14159265;
  // QUAD/QEND: pixels that will be thrown away skip the body; decided for all four pixels of a block together, because slopes are taken across it
  // SwiftShader runs both sides of an if for every pixel; only a loop that starts with no pixel alive is really skipped
  #define WHEN(c) for (int once_ = 0; once_ < ((c) ? 1 : 0); once_++)
  float F(float h) { return sign(h) * pow(abs(h), .6); }
  vec2 ll(vec3 p) { return vec2(atan(-p.z, p.x), asin(clamp(p.y, -1., 1.))) * 180. / PI; }
  vec2 wuv(vec2 q) { return vec2((q.x + 180.) / 360., (90. - q.y) / 180.); }
  vec2 ruv(vec2 q) { return vec2(mod(q.x - uBox.x, 360.) / uBox.z, (uBox.y - q.y) / uBox.w); }
  float inside(vec2 u) { vec2 e = smoothstep(vec2(0.), vec2(uFade), u) * smoothstep(vec2(0.), vec2(uFade), 1. - u); return e.x * e.y * uMix; }
  ${S.fkGL ? `float fkAt(vec2 q) { ${S.fkGL} }` : `float fkAt(vec2 q) { return uFk.x * (1. - smoothstep(uFk.y - uFk.z, uFk.y + uFk.z, q.x)) * smoothstep(uFk.w - 1., uFk.w + 1., q.x); }`}
  ${S.levGL ? `float lev(vec2 q) { ${S.levGL} }` : `float lev(vec2 q) { return ${S.basin ? 'q.x > uBas.x && q.x < uBas.y && q.y > uBas.z && q.y < uBas.w ? uBasL : uLevel' : 'uLevel'}; }`}   // S.levGL: a water level that differs from place to place, GLSL body; S.levU(t) feeds uBas and uBasL
  // smooth reading of a per-country value: four ids, four table look-ups
  ivec2 idq(ivec2 q, ivec2 n) { return ivec2((q.x + n.x) % n.x, clamp(q.y, 0, n.y - 1)); }
  float lutL(float id, float pick) { float L = texelFetch(uLut, ivec2(int(id * 255. + .5), 1), 0).r; return pick < 0. ? L : abs(L - pick) < .003 ? 1. : 0.; }
  vec4 lutT(float id) { vec4 L = texelFetch(uLut, ivec2(int(id * 255. + .5), 0), 0); return vec4(L.rgb * L.a, L.a); }
  vec4 tint4(sampler2D t, vec2 u) { ivec2 n = textureSize(t, 0); vec2 p = u * vec2(n) - .5, f = fract(p); ivec2 i = ivec2(floor(p)); vec4 g = texelFetch(t, idq(ivec2(floor(p + .5)), n), 0), s = lutT(g.r);
    WHEN(g.b > .9) { s = vec4(0.); for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); s += lutT(texelFetch(t, idq(i + o, n), 0).r) * (o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y); } } return s; }
  float lift4(sampler2D t, vec2 u, float pick) { ivec2 n = textureSize(t, 0); vec2 p = u * vec2(n) - .5, f = fract(p); ivec2 i = ivec2(floor(p)); vec4 g = texelFetch(t, idq(ivec2(floor(p + .5)), n), 0); float s = lutL(g.g, pick);
    WHEN(g.b > .9) { s = 0.; for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); s += lutL(texelFetch(t, idq(i + o, n), 0).g, pick) * (o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y); } } return s; }
  float liftAt(vec3 p, float pick) { vec2 q = ll(normalize(p)), u = ruv(q); bool r = inside(u) > .5; float s = 0.; WHEN(r) { s = lift4(uRi, u, pick); } WHEN(!r) { s = lift4(uWi, wuv(q), pick); } return s; }
  float slabShade(vec3 P) { float s = 1.; WHEN(uLH > 0.) { s = 1. - .46 * max(liftAt(P + uSunT * uLH * .55, -1.), liftAt(P + uSunT * uLH * 1.25, -1.)); } return s; }`;
const VERT = (water, lift, flat) => `${COMMON}
  uniform vec3 uC, uE, uN; uniform float uA, uG; ${lift ? 'uniform float uPick;' : ''} varying vec3 vP; varying vec3 vW;
  void main() {
    float a = uA * pow(position.x, uG), z = position.y;
    vec3 p = normalize(uC * cos(a) + (uE * sin(z) + uN * cos(z)) * sin(a)); vP = p;
    ${water ? 'float r = 1. + uX * F(lev(ll(p)));' : `vec2 q = ll(p); vec2 u = ruv(q); float k = inside(u), h = 0.; WHEN(k < 1.) { h = textureLod(uWh, wuv(q), uGlobe).r; } WHEN(k > 0.) { float hr = textureLod(uRh, u, 0.).r; ${S.fake ? 'float fk = fkAt(q); WHEN(fk > 0.) hr += fk * textureLod(uFh, u, 0.).r;' : ''} h = mix(h, hr, k); } ${lift ? 'float r = 1. + uX * F(max(h, 0.)) + uPick * uLH;' : flat ? (S.flatSea === 2 ? 'float r = 1.;' : 'float r = 1. + uX * F(h) * (1. - smoothstep(0., 1., uGlobe));') : 'float r = 1. + uX * F(h);'}`}
    vW = p * r; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  }`;
// one height tap first; 'skip' lets the land pass drop everything under water before the costly part, so no pixel is shaded twice
const FH = u => S.fake ? ` + fk * textureGrad(uFh, ${u}, rx, ry).r` : '';
const SAMPLE = skip => `
  vec3 P = normalize(vP); vec2 q = ll(P), uw = wuv(q), dx = dFdx(uw), dy = dFdy(uw); dx.x -= floor(dx.x + .5); dy.x -= floor(dy.x + .5);
  dx *= .72; dy *= .72; vec2 ur = ruv(q), sc = vec2(360. / uBox.z, 180. / uBox.w), rx = dx * sc, ry = dy * sc; float k = inside(ur), h = 0.; bool wo = k < .999, re = k > 0.; float LV = lev(q); ${S.fake ? 'float fk = fkAt(q);' : ''}
  WHEN(wo) { h = textureGrad(uWh, uw, dx, dy).r; } WHEN(re) h = mix(h, textureGrad(uRh, ur, rx, ry).r${FH('ur')}, k);
  ${skip}
  vec3 lt = vec3(0.); WHEN(wo) { lt = textureGrad(uWl, uw, dx, dy).rgb; } WHEN(re) lt = mix(lt, ${S.fake ? 'mix(textureGrad(uRl, ur, rx, ry).rgb, textureGrad(uFl, ur, rx, ry).rgb, clamp(fk, 0., 1.))' : 'textureGrad(uRl, ur, rx, ry).rgb'}, k);
  // screen-space slope from two extra taps: smooth per pixel, where fwidth() would show 2x2 blocks
  float hx = 0., hy = 0.; WHEN(k > .5) { hx = textureGrad(uRh, ur + rx, rx, ry).r${FH('ur + rx')} - h; hy = textureGrad(uRh, ur + ry, rx, ry).r${FH('ur + ry')} - h; } WHEN(k <= .5) { hx = textureGrad(uWh, uw + dx, dx, dy).r - h; hy = textureGrad(uWh, uw + dy, dx, dy).r - h; }
  float wh = length(vec2(hx, hy)) / .72 * uSS;`;
const QUAD = c => `float al = ${c} ? 1. : 0.; float a1 = al + abs(dFdx(al)) + abs(dFdy(al)); a1 += abs(dFdx(a1)) + abs(dFdy(a1)); WHEN(a1 > 0.) {`, QEND = '} if (al < .5) discard;';
const mat = (frag, water, lift, flat) => new THREE.ShaderMaterial({ uniforms: lift ? { ...U, uPick: { value: 0 } } : U, vertexShader: VERT(water, lift, flat), fragmentShader: `${COMMON} varying vec3 vP; varying vec3 vW; ${lift ? 'uniform float uPick;' : ''} ${frag}`, transparent: !!water, depthWrite: !water, side: THREE.FrontSide });
const GLL = (k, lift) => { const x = S.gl && S.gl[k]; return typeof x === 'function' ? x(lift) : x || ''; };   // S.gl.base repaints the ground (c) before light, shadows and coast; S.gl.land works on the finished colour. Either may be a function of lift: true = the raised slab of a country; S.gl.coast scales the shore line (dry hollows below the sea would get one too)
const CLIP = (lift, end) => S.gl && S.gl.clip && !lift ? end ? '} if (al < .5) discard;' : QUAD(S.gl.clip) : '';   // S.gl.clip: a condition for a pixel to be drawn at all; the variable op is its opacity
const landFrag = lift => `
  vec3 ramp(float d) { // newly dry seabed: gold on the shelf, through ochre and rust, to dark umber in the deep
    vec3 c = mix(vec3(.925, .735, .335), vec3(.862, .612, .225), smoothstep(0., 160., d)); c = mix(c, vec3(.760, .455, .200), smoothstep(160., 1500., d));
    c = mix(c, vec3(.580, .275, .165), smoothstep(1500., 3600., d)); return mix(c, vec3(.300, .170, .140), smoothstep(3600., 6500., d)); }
  void main() { gl_FragColor = vec4(0.); float op = 1.; ${CLIP(lift)} ${lift ? QUAD('liftAt(vP, uPick) >= .5') : ''} ${SAMPLE(lift ? 'h = max(h, 1.);' : (S.flatSea === 2 ? 'if (dot(vW, vW) > 1.000008) h = max(h, 1.); ' : '') + QUAD('h >= LV - 1. - abs(LV) * .012'))}
    vec3 paper = mix(vec3(.965, .938, .872), vec3(.905, .860, .765), smoothstep(150., 1400., h)); paper = mix(paper, vec3(.800, .735, .625), smoothstep(1400., 3600., h));
    paper = mix(paper, mix(vec3(.800, .838, .640), mix(vec3(.945, .858, .640), vec3(.800, .690, .560), smoothstep(700., 2600., h)), smoothstep(40., 800., h)), uSat); paper = mix(paper, vec3(.975, .970, .955), uSat * smoothstep(2500., 4200., h));
    ${S.cut ? 'WHEN(k * fk > .01) { float fd = textureGrad(uFh, ur, rx, ry).r; paper = mix(paper, vec3(.72, .44, .27), fk * smoothstep(-1., -14., fd)); paper = mix(paper, vec3(.80, .60, .42), fk * smoothstep(4., 30., fd) * .8); }' : S.fake ? 'WHEN(fk > 0.) { paper = mix(paper, vec3(.62, .555, .50), fk * smoothstep(700., 1700., h)); paper = mix(paper, vec3(1., 1., 1.), fk * smoothstep(2300., 3000., h)); }' : ''}
    float wl = max(wh, .35), dry = smoothstep(-wl * .5, wl * .5, h);
    vec3 bed = mix(vec3(.80, .77, .69), ramp(max(-h, 0.)${S.basin ? ' * 9.' : ''}), uNew);
    vec3 c = mix(bed, paper, dry); float mk = 0.;
    ${HAS_ID ? `vec4 tn = vec4(0.); vec2 ax = vec2(0.); WHEN(k > .5) { tn = tint4(uRi, ur); ax = textureGrad(uRa, ur, rx, ry).rg; } WHEN(k <= .5) { tn = tint4(uWi, uw); ax = textureGrad(uWa, uw, dx, dy).rg; } mk = ax.g;
    c = mix(c, tn.rgb / max(tn.a, .001) * mix(1., dot(c, vec3(.4, .4, .2)) / .9, .55), tn.a * dry); c = mix(c, vec3(.24, .19, .15), ax.r * .78 * uBord * dry);` : ''}
    ${GLL('base', lift)}
    float f = F(h), g = abs(fract(f / 6. + .5) - .5) * 6. / max(fwidth(f), 1e-5); c = mix(c, c * .80, (1. - smoothstep(.5 * uSS, 1.4 * uSS, g)) * .42 * uIso * (1. - smoothstep(1.2, 3.5, fwidth(f) * uSS)));
    float L = lt.r, sh = lt.b;
    c *= clamp(pow(L / .60, 1.25), .34, 1.13); c *= 1. - .30 * sh; c *= 1. - .42 * max(lt.g * 2. - 1., 0.) + .10 * max(1. - lt.g * 2., 0.);
    c = mix(c, c * vec3(.93, .95, 1.02), sh * .6);
    float wet = (1. - smoothstep(0., 10. + abs(LV) * .07, h - LV)) * step(LV, h) * (1. - dry); c *= 1. - .22 * wet;
    float ln = abs(h + .5) / wl; float coast = (1. - smoothstep(.6, 1.7, ln)) * step(LV, h + .6)${S.gl && S.gl.coast ? ` * (${S.gl.coast})` : ''}; c = mix(c, vec3(.165, .149, .125), coast * .85);
    ${HAS_ID && !lift ? 'c *= slabShade(P);' : ''}
    WHEN(uSee.x > 0.) { vec3 N = normalize(vec3(0., 1., 0.) - uSeeP * uSeeP.y), Ea = cross(N, uSeeP); float an = mod((atan(dot(P, Ea), dot(P, N)) - uSeeA.x) * uSeeA.y + 12.5663706, 6.2831853), d = acos(clamp(dot(P, uSeeP), -1., 1.)), on = step(an, uSee.y), beam = on * exp(-(uSee.y - an) * 5.) * uSee.z * (1. - smoothstep(uSee.w * .9, uSee.w, d));
      c = mix(c, c * vec3(.60, .64, .74), uSee.x * (1. - mk * on)); c = mix(c, vec3(1., .80, .30) * clamp(L / .62, .55, 1.25), uSee.x * mk * on * .80); c += vec3(1., .85, .45) * beam * .30; }
    c = mix(c, vec3(1., .86, .45), uGlow * (1. - dry) * step(LV, h) * .35);
    float sph = dot(P, uSun); c *= mix(1., mix(.56, 1.06, smoothstep(-.35, .75, sph)), uGlobe * .5);
    vec3 V = normalize(uEye - vW); float rim = 1. - max(dot(P, V), 0.); c = mix(c, vec3(.96, .92, .83), pow(rim, 5.) * .5 * uGlobe * .5);
    ${GLL('land', lift)}
    gl_FragColor = vec4(c * op, op); ${QEND} ${CLIP(lift, 1)} }`;
const land = mat(landFrag(false));
const sea = mat(`
  void main() { gl_FragColor = vec4(0.); float op = 1.; ${CLIP(false)} ${SAMPLE(`float d = LV - h; ${QUAD('d > 0. || dot(P, normalize(uEye - vW)) <= .22')} d = max(d, 0.);`)}
    ${S.cut ? 'float fw = 0.; WHEN(k * fk > .01) { fw = fk * smoothstep(-2., -12., textureGrad(uFh, ur, rx, ry).r); }' : ''}
    float s = sqrt(d${S.basin ? ' * (q.x > uBas.x && q.x < uBas.y && q.y > uBas.z && q.y < uBas.w ? 7. : 1.)' : S.cut ? ' * (1. + 22. * fw)' : ''}); vec3 c = mix(vec3(.575, .735, .720), vec3(.225, .455, .560), smoothstep(0., 14., s)); c = mix(c, vec3(.105, .270, .390), smoothstep(12., 48., s)); c = mix(c, vec3(.060, .165, .265), smoothstep(48., 82., s));
    c *= clamp(pow(lt.r / .60, .55), .78, 1.10);
    float fs = F(d), g = abs(fract(fs / 7.) - .5) * 7. / max(fwidth(fs), 1e-5); c = mix(c, c * 1.22 + .02, (1. - smoothstep(.4 * uSS, 1.3 * uSS, g)) * .30 * (1. - smoothstep(1.4, 4., fwidth(fs) * uSS)));
    float wv = sin(q.y * 900. / uAlpha + sin(q.x * 160. / uAlpha + uT * 1.7) * 1.4 + uT * 2.2) ; c += wv * .012;
    WHEN(uVort.w > 0.) { // the plug hole: spiral streaks turning into a dark centre
      vec3 A = normalize(cross(uVort.xyz, vec3(0., 1., 0.))), B = cross(uVort.xyz, A); float r = acos(clamp(dot(P, uVort.xyz), -1., 1.)), an = atan(dot(P, B), dot(P, A)), g2 = exp(-r * r / .012) * uVort.w;
      float sw = sin(an * 3. + log(r + .004) * 7. + uT * 10.) * .5 + .5, s2 = sin(an * 7. + log(r + .004) * 13. + uT * 13.) * .5 + .5;
      c = mix(c, vec3(.90, .95, .92), g2 * (pow(sw, 5.) * .75 + pow(s2, 7.) * .35)); c = mix(c, vec3(.02, .06, .10), uVort.w * (1. - smoothstep(.006, .030, r))); }
    float e = d / max(wh, .02); float foam = (1. - smoothstep(.8, 2.6, e)) * (1. - smoothstep(6. + 90. * uGlobe, 40. + 260. * uGlobe, d)); c = mix(c, vec3(.97, .96, .90), foam * .9);
    ${HAS_ID ? 'c *= slabShade(P);' : ''} if (uSee.x > 0.) c *= mix(1., .72, uSee.x);
    vec3 V = normalize(uEye - vW), Hh = normalize(V + uSun); float sp = pow(max(dot(P, Hh), 0.), 60.) ; c += vec3(1., .96, .86) * sp * .22;
    float sph = dot(P, uSun); c *= mix(1., mix(.46, 1.08, smoothstep(-.35, .85, sph)), uGlobe * .5);
    float rim = 1. - max(dot(P, V), 0.); c = mix(c, vec3(.80, .86, .84), pow(rim, 4.) * .55 * uGlobe * .5);
    vec3 bed = vec3(.80, .77, .69) * clamp(pow(lt.r / .60, 1.25), .4, 1.1);  // the seabed showing through the shallows
    c = mix(bed, c, max(mix(.62, 1., smoothstep(0., 26., s)), foam)); ${GLL('sea')} gl_FragColor = vec4(c, op); ${QEND} ${CLIP(false, 1)} }`, false, false, S.flatSea);   // the sea is drawn on the relief of its floor; S.flatSea: from far away it is a smooth ball, so the edge of the globe is clean; 2 = flat at any distance, for things that lie on the water
// S.ground = 'grid': the land is a quadtree of lon/lat tiles nailed to the globe. The ring mesh above travels with the camera, so sharp
// peaks change shape from frame to frame; here a vertex never moves, and detail fades between levels (each odd vertex slides to the coarse surface).
const GRID = (qs.get('ground') || S.ground) === 'grid', TN = 32, TK = +(qs.get('tk') || S.gridK || 30), TMAX = 6000; let gridGeo = null, gridVert = null, tiles = 0;
if (GRID) {
  gridGeo = new THREE.InstancedBufferGeometry(); const p = [], ix = []; for (let j = 0; j <= TN; j++) for (let i = 0; i <= TN; i++) p.push(i, j, 0);
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const a = j * (TN + 1) + i, b = a + 1, c = a + TN + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gridGeo.setIndex(ix); gridGeo.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(TMAX * 3), 3).setUsage(THREE.DynamicDrawUsage));
  gridVert = lift => `${COMMON}
  attribute vec3 aT; varying vec3 vP; varying vec3 vW; ${lift ? 'uniform float uPick;' : ''}
  float hF(vec2 q) { vec2 u = ruv(q); float k = inside(u), h = 0.; WHEN(k < 1.) { h = textureLod(uWh, wuv(q), uGlobe).r; } WHEN(k > 0.) { float hr = textureLod(uRh, u, 0.).r; ${S.fake ? 'float fk = fkAt(q); WHEN(fk > 0.) hr += fk * textureLod(uFh, u, 0.).r;' : ''} h = mix(h, hr, k); } return F(${lift ? 'max(h, 0.)' : 'h'}); }
  vec3 pt(vec2 q) { vec2 r = q * PI / 180.; return normalize(vec3(cos(r.y) * cos(r.x), sin(r.y), -cos(r.y) * sin(r.x))); }   // normalize: SwiftShader's sin and cos are 1e-4 off, which would lift the ground a kilometre above the sea
  void main() {
    float c = aT.z / ${TN}.; vec2 q = aT.xy + position.xy * c, o = mod(position.xy, 2.); vec3 p = pt(q); vP = p;
    float Rp = ${TK}. * aT.z * 2. * PI / 180., k = smoothstep(.70, .97, distance(p, uEye) / Rp), f = hF(q);
    WHEN(k > 0. && o.x + o.y > 0.) { vec2 e = vec2(o.x, -o.y) * c; f = mix(f, .5 * (hF(q + e) + hF(q - e)), k); }
    vW = p * (1. + uX * f${lift ? ' + uPick * uLH' : ''}); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  }`;
  land.vertexShader = gridVert(false);
}
const fru = new THREE.Frustum(), frM = new THREE.Matrix4(), sph3 = new THREE.Sphere();
// S.wet: ground tiles that are under water as a whole are left out (they would be shaded only to be thrown away). true = the level is the same everywhere;
// a function (lon, lat, size) -> the lowest water level in that tile, m. Heights: the greatest one in blocks of 8 x 8 pixels, then of 2 x 2 blocks, and so on.
const PYR = {}; function pyr(n) {
  if (PYR[n]) return PYR[n]; const r = T[n]; let w = Math.ceil(r.w / 8), h = Math.ceil(r.h / 8), a = new Int16Array(w * h).fill(-32768);   // half floats sort like whole numbers once the sign is dealt with
  for (let y = 0; y < r.h; y++) for (let x = 0, o = (y >> 3) * w, q = y * r.w; x < r.w; x++) { const b = r.buf[q + x], k = b & 0x8000 ? -(b & 0x7fff) : b, i = o + (x >> 3); if (k > a[i]) a[i] = k; }
  const L = [{ a, w, h, px: 8 }]; while (w > 4 || h > 4) { const p = L.at(-1), W2 = Math.ceil(w / 2), H2 = Math.ceil(h / 2), b = new Int16Array(W2 * H2).fill(-32768); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y >> 1) * W2 + (x >> 1); if (p.a[y * w + x] > b[i]) b[i] = p.a[y * w + x]; } w = W2; h = H2; L.push({ a: b, w, h, px: p.px * 2 }); }
  return PYR[n] = L; }
function topOf(n, lon, lat, s) {   // greatest height in the box, m; -1e9 where the picture has nothing
  const r = T[n], ppd = r.w / r.dlon; let x0 = ((((lon - r.lon0) % 360) + 360) % 360) * ppd; if (n !== 'world' && x0 >= r.w) x0 -= 360 * ppd; const x1 = x0 + s * ppd, y0 = (r.lat1 - lat - s) * r.h / r.dlat, y1 = (r.lat1 - lat) * r.h / r.dlat; if (n !== 'world' && (x1 < 0 || y1 < 0 || x0 > r.w || y0 > r.h)) return -1e9;
  const P = pyr(n), l = P.find(q => s * ppd / q.px <= 4) || P.at(-1); let m = -32768; for (let y = Math.max(0, Math.floor(y0 / l.px) - 1); y <= Math.min(l.h - 1, Math.floor(y1 / l.px) + 1); y++) for (let x = Math.floor(x0 / l.px) - 1; x <= Math.floor(x1 / l.px) + 1; x++) { const xx = n === 'world' ? ((x % l.w) + l.w) % l.w : x; if (xx < 0 || xx >= l.w) continue; const v = l.a[y * l.w + xx]; if (v > m) m = v; }
  return m === -32768 ? -1e9 : f16(m < 0 ? -m | 0x8000 : m); }
const drowned = (lon, lat, s) => { if (s > 23 || window.NOWET) return false; const lv = typeof S.wet === 'function' ? S.wet(lon, lat, s) : U.uLevel.value; let h = topOf('world', lon, lat, s); if (h > lv) return false; if (texNow !== 'world') h = Math.max(h, topOf(texNow, lon, lat, s)); return h < lv - 6 - Math.abs(lv) * .016; };
function layTiles() {
  frM.multiplyMatrices(cam3.projectionMatrix, cam3.matrixWorldInverse); fru.setFromProjectionMatrix(frM); const A = gridGeo.attributes.aT, up = U.uX.value * F(7000), D = eye.length(), dir = eye.clone().normalize(), hor = Math.acos(clamp(1 / D, 0, 1)) + Math.acos(1 / (1 + up)); tiles = 0; const out = [];
  const walk = (lon, lat, s) => {
    const c = vec(lon + s / 2, lat + s / 2), la = Math.min(Math.abs(lat), Math.abs(lat + s)) * (lat < 0 && lat + s > 0 ? 0 : 1), r = 2 * Math.sin(Math.min(s * .5 * D2R * Math.hypot(1, Math.cos(la * D2R)), Math.PI) / 2);   // no point of the tile is further than r from c
    if (dir.angleTo(c) - 2 * Math.asin(Math.min(1, r / 2)) > hor) return; sph3.center.copy(c); sph3.radius = r + up; if (!fru.intersectsSphere(sph3)) return; if (S.wet && drowned(lon, lat, s)) return;
    if (s > (S.tileMin || .1) && eye.distanceTo(c) - r < TK * s * D2R) { const h = s / 2; for (const [a, b] of [[0, 0], [h, 0], [0, h], [h, h]]) walk(lon + a, lat + b, h); return; }
    out.push([lon, lat, s, eye.distanceToSquared(c)]); };
  for (let a = -180; a < 180; a += 45) for (let b = -90; b < 90; b += 45) walk(a, b, 45);
  out.sort((a, b) => a[3] - b[3]); if (out.length > TMAX) console.error('too many ground tiles', out.length); for (const o of out.slice(0, TMAX)) A.setXYZ(tiles++, o[0], o[1], o[2]);   // nearest first: hidden slopes are not shaded
  A.needsUpdate = true; gridGeo.instanceCount = tiles; window.TILES = tiles;
}
// S.gl.wave: GLSL body of a function wave(vec2 q) (longitude, latitude -> height of the sea in earth radii). The sea is then a grid nailed to the globe like the land, so its waves have real shape.
const WAVE = GRID && S.gl && S.gl.wave; if (WAVE) sea.vertexShader = `${COMMON}
  attribute vec3 aT; varying vec3 vP; varying vec3 vW;
  vec3 pt(vec2 q) { vec2 r = q * PI / 180.; return normalize(vec3(cos(r.y) * cos(r.x), sin(r.y), -cos(r.y) * sin(r.x))); }
  void main() {
    float c = aT.z / ${TN}.; vec2 q = aT.xy + position.xy * c, o = mod(position.xy, 2.); vec3 p = pt(q); vP = p;
    float Rp = ${TK}. * aT.z * 2. * PI / 180., k = smoothstep(.70, .97, distance(p, uEye) / Rp), f = wave(q);
    WHEN(k > 0. && o.x + o.y > 0.) { vec2 e = vec2(o.x, -o.y) * c; f = mix(f, .5 * (wave(q + e) + wave(q - e)), k); }
    vW = p * (1. + f); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  }`;
const landGeo = rings(N_RING, N_SEC); for (const m of [land, sea]) { const o = new THREE.Mesh(m === sea ? WAVE ? gridGeo : rings(140, 360) : GRID ? gridGeo : landGeo, m); o.frustumCulled = false; o.renderOrder = m === sea ? 2 : 1; scene.add(o); }
// countries that rise out of the map: the same relief drawn again, raised, for the ids whose lift matches, plus walls along their outlines
const slabs = [], walls = {};
if (S.outlines) {
  for (let i = 0; i < 6; i++) { const m = mat(landFrag(true), false, true); if (GRID) m.vertexShader = gridVert(true); const o = new THREE.Mesh(GRID ? gridGeo : landGeo, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 0; scene.add(o); slabs.push(o); }
  const G = await json(S.outlines), wm = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uX: U.uX, uSunT: U.uSunT, uH: { value: 0 }, uCol: { value: new THREE.Color() } },
    vertexShader: 'attribute vec3 nrm; attribute float hh, sd; uniform float uX, uH; varying vec3 vN; varying float vS; void main() { vN = nrm; vS = sd; float r = 1. + uX * pow(max(hh, 0.), .6) + sd * uH; gl_Position = projectionMatrix * viewMatrix * vec4(position * r, 1.); }',
    fragmentShader: 'uniform vec3 uSunT, uCol; varying vec3 vN; varying float vS; void main() { float l = .50 + .34 * dot(normalize(vN), uSunT); gl_FragColor = vec4(uCol * l * mix(.72, 1.06, vS), 1.); }' });
  for (const [name, rs] of Object.entries(G)) { const P = [], N = [], H_ = [], D = [], I = [];
    for (const r of rs) for (let i = 0; i + 1 < r.length; i++) { const a = vec(...r[i]), b = vec(...r[i + 1]), n = new THREE.Vector3().crossVectors(b, a).normalize().multiplyScalar(r.out || 1), k = P.length / 3; for (const [v, q] of [[a, r[i]], [b, r[i + 1]]]) { const h = heightAt(q[0], q[1], (S.wallTex && S.wallTex(q)) || 'world'); for (const s of [0, 1]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); H_.push(h); D.push(s); } } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('nrm', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('hh', new THREE.Float32BufferAttribute(H_, 1)); g.setAttribute('sd', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
    const o = walls[name] = new THREE.Mesh(g, wm()); o.frustumCulled = false; o.visible = false; o.renderOrder = 1; scene.add(o); }
}
const col3 = new THREE.Color();
function paint(t, c) {   // S.paint(t, set): set(name, '#rrggbb', strength, lift, '#colour of the wall')
  lut.fill(0); const lifts = new Set(); U.uLH.value = 0; for (const w of Object.values(walls)) w.visible = false;
  S.paint(t, (name, hex, a, lift = 0, wall = null) => { const i = idOf(name); if (!i) throw new Error('no country ' + name); col3.set(hex); const L = Math.round(clamp(lift) * 60) / 60, q = Math.round(L * 255); lut.set([col3.r * 255, col3.g * 255, col3.b * 255, clamp(a) * 255], i * 4); lut[1024 + i * 4] = q; if (q) lifts.add(q);
    const w = walls[name]; if (w && q) { w.visible = true; w.material.uniforms.uH.value = q / 255; w.material.uniforms.uCol.value.copy(wall ? new THREE.Color(wall) : col3); } });
  U.uLH.value = lifts.size ? (S.liftKm ? S.liftKm(t, c) : c.w * .018) / R_KM : 0; for (const w of Object.values(walls)) w.material.uniforms.uH.value *= U.uLH.value;
  const g = [...lifts].sort((a, b) => b - a); slabs.forEach((o, i) => { o.visible = i < g.length; if (o.visible) o.material.uniforms.uPick.value = g[i] / 255; }); if (g.length > slabs.length) console.error('too many lift levels', t, g.length); U.uLut.value.needsUpdate = true;
}

// ---------- routes: ribbons laid over the relief ----------
const EPS = 6e-4;
const routes = (S.routes || []).map(r => {
  const mk = (color, width, depthTest, opacity, dash) => { const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthTest, depthWrite: false, dashed: !!dash }); if (dash) { m.dashSize = dash[0]; m.gapSize = dash[1]; } m.resolution.set(W, H);
    const l = new Line2(new LineGeometry(), m); l.frustumCulled = false; l.renderOrder = 5; scene.add(l); return l; };
  const P = r.pts.map(p => vec(...p)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); const tot = L[L.length - 1];
  return { ...r, P, L: L.map(x => x / tot), hs: {}, plan: mk('#2a2620', 4.5, true, .75, [.006, .005]), under: mk('#f6efe2', (r.width || 11) + 8, true, .95), line: mk(r.color || '#b23b2b', r.width || 11, true, 1), ghost: mk(r.color || '#b23b2b', 5, false, .22) };
});
const routeAt = (r, k) => { let i = 1; while (i < r.L.length - 1 && r.L[i] < k) i++; const u = clamp((k - r.L[i - 1]) / (r.L[i] - r.L[i - 1] || 1)); return lerpLL(r.pts[i - 1], r.pts[i], u); };
const lerpLL = (a, b, u) => { let d = b[0] - a[0]; if (d > 180) d -= 360; if (d < -180) d += 360; return [a[0] + d * u, lerp(a[1], b[1], u)]; };

// ---------- camera ----------
const zoomPath = (w0, w1, d) => { const rho = 1.3, r2 = rho * rho, r4 = r2 * r2;
  if (d < 1e-6) { const s = Math.log(w1 / w0); return k => [k, w0 * Math.exp(k * s)]; }
  const b0 = (w1 * w1 - w0 * w0 + r4 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r4 * d * d) / (2 * w1 * r2 * d), z0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), z1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), s = (z1 - z0) / rho;
  return k => { const c0 = Math.cosh(z0), q = rho * k * s + z0; return [w0 / (r2 * d) * (c0 * Math.tanh(q) - Math.sinh(z0)), w0 * c0 / Math.cosh(q)]; }; };
const slerp = (a, b, k) => { const w = Math.acos(clamp(a.dot(b), -1, 1)); if (w < 1e-7) return a.clone(); return a.clone().multiplyScalar(Math.sin((1 - k) * w) / Math.sin(w)).add(b.clone().multiplyScalar(Math.sin(k * w) / Math.sin(w))); };
function camAt(t) {
  const K = S.camera; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], mode = b[7] || 'io', k = (E[mode === 'fly' ? 'sine' : mode])(prog(t, a[0], b[0])); let lon, lat, w, hd = null;
  if (mode === 'fly') { const p = vec(a[1], a[2]), q = vec(b[1], b[2]), d = p.angleTo(q) * R_KM, [u, ww] = zoomPath(a[3], b[3], d)(k); [lon, lat] = lonlat(slerp(p, q, d < 1 ? k : clamp(u))); w = Math.min(ww, 17500);
    // the heading is kept relative to the flight path, so a hop close to a pole does not spin the picture
    if (d > 300) { const M = vec(lon, lat), ax = new THREE.Vector3().crossVectors(p, q).normalize(), brg = v => { const [lo] = lonlat(v), T = new THREE.Vector3().crossVectors(ax, v), e3 = new THREE.Vector3(-Math.sin(lo * D2R), 0, -Math.cos(lo * D2R)), n3 = new THREE.Vector3().crossVectors(v, e3).normalize(); return Math.atan2(T.dot(e3), T.dot(n3)) / D2R; };
      const f0 = a[5] - brg(p); let df = b[5] - brg(q) - f0; df -= 360 * Math.round(df / 360); hd = brg(M) + f0 + df * k; } }
  else { lon = lerp(a[1], b[1], k); lat = lerp(a[2], b[2], k); w = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), k)); }
  let c = { lon, lat, w, pitch: lerp(a[4], b[4], k), head: hd ?? lerp(a[5], b[5], k), rel: lerp(a[6], b[6], k) };
  if (S.cameraFn) c = { ...c, ...(S.cameraFn(t, c, { routeAt, routes }) || {}) };
  for (const s of S.shakes || []) { const p = prog(t, s[0], s[0] + .4); if (p > 0 && p < 1) c.shake = (c.shake || 0) + Math.sin(p * 42) * (1 - p) * s[1]; }
  return c;
}
const eye = new THREE.Vector3(), focusY = S.focusY || 880;
function setCam(c, t) {
  const C = vec(c.lon, c.lat), E3 = new THREE.Vector3(-Math.sin(c.lon * D2R), 0, -Math.cos(c.lon * D2R)), N3 = new THREE.Vector3().crossVectors(C, E3).normalize();
  const hd = c.head * D2R, fwd = N3.clone().multiplyScalar(Math.cos(hd)).add(E3.clone().multiplyScalar(Math.sin(hd))), pt = c.pitch * D2R;
  const w = c.w / R_KM, d = w / 2 / (Math.tan(FOV / 2 * D2R) * W / H), ctr = C.clone();
  eye.copy(ctr).add(C.clone().multiplyScalar(d * Math.cos(pt))).add(fwd.clone().multiplyScalar(-d * Math.sin(pt)));
  cam3.position.copy(eye); cam3.up.copy(fwd.clone().multiplyScalar(Math.cos(pt)).add(C.clone().multiplyScalar(Math.sin(pt)))); cam3.lookAt(ctr);
  const D = eye.length(); cam3.near = Math.max(d * .12, 1e-4); cam3.far = D + 1.2; cam3.setViewOffset(W, H, (c.shake || 0), H / 2 - (S.focus ? S.focus(t) : focusY), W, H); cam3.updateProjectionMatrix(); cam3.updateMatrixWorld(true);
  const horizon = Math.acos(clamp(1 / D, 0, 1)), off = eye.clone().normalize().angleTo(C);
  U.uC.value.copy(C); U.uE.value.copy(E3); U.uN.value.copy(N3); U.uA.value = Math.min(horizon * 1.12 + off + .06, Math.max(w * 9, .05), Math.PI * .98); U.uG.value = lerp(2.1, 1.15, clamp((w - .1) / 1.6));
  U.uX.value = c.rel * 1e-4; U.uEye.value.copy(eye); U.uGlobe.value = 2 * clamp((c.w - 3500) / 7000); U.uT.value = t; U.uAlpha.value = clamp(c.w / 1200, .4, 8);
  const right = new THREE.Vector3().crossVectors(fwd, C); U.uSunT.value.copy(right.clone().multiplyScalar(-.73).add(fwd.clone().multiplyScalar(.69))).normalize(); U.uSun.value.copy(C.clone().multiplyScalar(.62).add(right.multiplyScalar(-.55)).add(fwd.clone().multiplyScalar(.52)).normalize());
  c.C = C; return c;
}
let texNow = 'world';
const surf = (lon, lat, level, over = 0) => vec(lon, lat).multiplyScalar(1 + U.uX.value * F(Math.max(heightAt(lon, lat, texNow), level)) + over);
const project = v => { const p = v.clone().project(cam3); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
const facing = v => { const n = v.clone().normalize(), e = eye.clone().sub(v).normalize(); return clamp((n.dot(e) - .06) / .16); };

// ---------- overlay objects ----------
const labels = (S.labels || []).map(l => ({ ...l, n: div('lb ' + (l.cls || ''), l.text) })); labels.forEach(l => { if (l.size) l.n.style.fontSize = l.size + 'px'; });
const pins = (S.pins || []).map(p => { const n = div('pin ' + (p.cls || ''), `<i></i><b></b><u></u>`); return { ...p, n, st: n.querySelector('i'), b: n.querySelector('b') }; });
const tags = (S.tags || []).map(g => ({ ...g, n: div('tag ' + (g.cls || ''), typeof g.text === 'string' ? g.text : '') }));
const cards = (S.cards || []).map(c => { const n = div('card', `<div class="fig">${c.fig}</div><div class="main">${c.text}</div>${c.sub ? `<div class="sub">${c.sub}</div>` : ''}`); return { ...c, n }; });
const capEl = div('cap'), chunks = [];
for (const line of timing.lines) {
  const words = (line.cap || line.text).split(/\s+/), weight = w => w.replace(/[^\w]/g, '').length + 2 + (/[.,:?!]$/.test(w) ? 3 : 0), total = words.reduce((s, w) => s + weight(w), 0);
  let acc = 0; const ws = words.map(w => { const a = acc; acc += weight(w); return { w, s: line.start + (line.end - line.start) * a / total, e: line.start + (line.end - line.start) * acc / total }; });
  if (line.words) ws.forEach((x, i) => Object.assign(x, line.words[i] || {}));
  let cur = []; const len = a => a.reduce((s, x) => s + x.w.length + 1, 0);
  ws.forEach((x, i) => { cur.push(x); if (cur.length >= 4 || (i + 1 < ws.length && len(cur) + ws[i + 1].w.length > 24) || /[.:?!]$/.test(x.w) || (/,$/.test(x.w) && cur.length >= 2) || i === ws.length - 1) { chunks.push(cur); cur = []; } });
}
chunks.forEach((c, i) => { c.start = c[0].s; const nx = chunks[i + 1]; c.end = nx && nx[0].s - c.at(-1).e < .5 ? nx[0].s : c.at(-1).e + .25; });

const ctx = { renderer, cam3, overlay, div, E, prog, clamp, lerp, vis, project, surf, facing, vec, heightAt, routeAt, routes, U, F, THREE, scene, W, H, Line2, LineGeometry, LineMaterial, lonlat, aim: t => (ctx.cam = setCam(camAt(t), t)) };   // aim(t): point the camera for another moment, for motion blur
if (S.init3) await S.init3(ctx);
ctx.land = land; ctx.sea = sea; window.DBG = { scene, renderer, U, slabs, walls, routes, cam3 }; window.CAMAT = camAt;   // for smoothness checks without drawing
window.renderFrame = t => {
  const level = S.level(t); texNow = 'world'; for (const [a, n] of S.tex || []) if (t >= a) texNow = n;
  const c = setCam(camAt(t), t); ctx.cam = c; ctx.level = level;
  const r = T[texNow]; U.uFade.value = (S.fades || {})[texNow] || .05; U.uLevel.value = level;   // S.fades = { name: .4 }: how softly a detailed patch blends into the world map, as a part of its width
  U.uRh.value = r.th; U.uRl.value = r.tl; U.uRi.value = r.ti; U.uRa.value = r.ta; if (S.fake) { const f = S.fake(t); U.uFh.value = r.fh || blank; U.uFl.value = r.fl || blank; U.uFk.value.set(r.fh ? f[0] : 0, f[1], f[2], f[3]); } if (S.basin) { U.uBas.value.set(...S.basin.box); U.uBasL.value = S.basin.level(t); } if (S.levU) { const u = S.levU(t); U.uBas.value.set(u[0], u[1], u[2], u[3]); U.uBasL.value = u[4]; } if (S.paint) paint(t, c); U.uBox.value.set(r.lon0, r.lat1, r.dlon, r.dlat); U.uMix.value = texNow === 'world' ? 0 : 1 - .999 * clamp((c.w - 9000) / 4000); U.uNew.value = S.newLand ? S.newLand(t) : 1; U.uGlow.value = S.glow ? S.glow(t) : 0;
  for (const q of routes) {
    const v = vis(t, q.show, .4, .4), k = q.k(t), ls = [q.plan, q.under, q.line, q.ghost]; for (const l of ls) l.visible = v > 0; if (!v) continue;
    const pos = (a, b, over) => { const out = []; for (let i = 0; i < q.P.length; i++) if (q.L[i] >= a && q.L[i] <= b) { const hk = q.hs[texNow] || (q.hs[texNow] = []), h = q.hh ? q.hh[i] : hk[i] ?? (hk[i] = heightAt(...q.pts[i], texNow)); const s = 1 + U.uX.value * F(Math.max(h, level)) + over; out.push(q.P[i].x * s, q.P[i].y * s, q.P[i].z * s); } return out; };
    const over = EPS * clamp(c.w / 5000, .15, 3) + (q.raised ? U.uLH.value * 1.04 : 0), done = pos(0, k, over), all = pos(0, q.planTo ? q.planTo(t) : 1, over), hd = q.hh ? vec(...routeAt(q, k)).multiplyScalar(1 + U.uX.value * F(Math.max(q.hh[Math.min(q.P.length - 1, Math.round(k * (q.P.length - 1)))], level)) + over) : surf(...routeAt(q, k), level, over); done.push(hd.x, hd.y, hd.z);
    const put = (l, p) => { l.visible = p.length >= 6; if (!l.visible) return; l.geometry.dispose(); l.geometry = new LineGeometry(); l.geometry.setPositions(p); if (l.material.dashed) { l.computeLineDistances(); l.material.dashSize = .006 * clamp(c.w / 3000, .08, 3); l.material.gapSize = .005 * clamp(c.w / 3000, .08, 3); } };
    if (k <= 0) { q.under.visible = q.line.visible = q.ghost.visible = false; } else { put(q.under, done); put(q.line, done); put(q.ghost, done); }
    put(q.plan, all); q.plan.material.opacity = .8 * v; q.under.material.opacity = .95 * v; q.line.material.opacity = v; q.ghost.material.opacity = .25 * v; if (q.noGhost) q.ghost.visible = false; q.head = hd;
  }
  if (S.pre) S.pre(t, ctx);   // anything that feeds the shaders has to be set before the draw
  if (GRID) layTiles();
  if (!(S.draw3 && S.draw3(t, ctx))) { renderer.clear(); renderer.render(scene, cam3); }   // S.draw3(t, ctx) -> true: the scene has drawn this frame itself
  if (S.after3) S.after3(t, ctx);   // something of the scene's own over the globe
  for (const l of labels) { const v0 = vis(t, l.show, .5, .4), p3 = v0 && surf(l.at[0], l.at[1], level), v = v0 && v0 * facing(p3); l.n.style.display = v > .01 ? '' : 'none'; if (v <= .01) continue; const p = project(p3); l.n.style.opacity = v * (l.opacity || 1); l.n.style.left = p[0] + 'px'; l.n.style.top = p[1] + 'px'; l.n.style.transform = `translate(-50%,-50%) rotate(${l.rot || 0}deg)`; }
  for (const p of pins) {
    const at = typeof p.at === 'function' ? p.at(t, ctx) : p.at, v0 = vis(t, p.show, .15, .2), q3 = v0 && (p.h != null ? vec(at[0], at[1]).multiplyScalar(1 + U.uX.value * F(p.h) + (p.raised ? U.uLH.value * 1.04 : 0)) : surf(at[0], at[1], level, p.raised ? U.uLH.value : 0)), v = v0 && v0 * facing(q3); p.n.style.display = v > .01 ? '' : 'none'; if (v <= .01) continue;
    const q = project(q3), k = E.back(prog(t, p.show[0], p.show[0] + .4)), len = (p.len ?? 110) * k; p.n.style.opacity = v; p.n.style.left = q[0] + 'px'; p.n.style.top = q[1] + 'px';
    p.st.style.height = len + 'px'; const txt = typeof p.text === 'function' ? p.text(t) : p.text; if (p.last !== txt) p.b.innerHTML = p.last = txt; p.b.style.display = txt ? '' : 'none';
    p.b.style.bottom = len + 'px'; p.b.style.transform = `translateX(${p.shift ?? -20}%) rotate(${p.rot ?? -2}deg) scale(${.3 + .7 * k})`;
  }
  for (const g of tags) { const v = vis(t, g.show, .2); g.n.style.display = v ? '' : 'none'; if (!v) continue; if (typeof g.text === 'function') g.n.innerHTML = g.text(t); const k = E.back(prog(t, g.show[0], g.show[0] + .3));
    g.n.style.opacity = v; g.n.style.left = g.screen[0] + 'px'; g.n.style.top = g.screen[1] + 'px'; g.n.style.transform = `translateY(-50%) rotate(${g.rot || -2}deg) scale(${.5 + .5 * k})`; }
  for (const d of cards) { const v = vis(t, d.show, .28, .22); d.n.style.display = v ? '' : 'none'; d.n.style.opacity = v; const k = E.out(prog(t, d.show[0], d.show[0] + .35)); d.n.style.transform = `translateY(${(1 - k) * -40}px) rotate(${-1.2 + (1 - k) * -3}deg)`; }
  const ch = chunks.find(q => t >= q.start && t < q.end);
  if (!ch) capEl.innerHTML = ''; else { const ke = E.out(prog(t, ch.start, ch.start + .18)); capEl.style.transform = `translateY(${(1 - ke) * 26}px)`; capEl.style.opacity = ke;
    capEl.innerHTML = ch.map(w => { const k = prog(t, w.s - .06, w.s + .16), on = t >= w.s - .06; return `<span class="k ${on ? 'on' : ''}" style="transform:scale(${(on ? .86 + .14 * E.back(k) : .94).toFixed(3)}) rotate(${on ? (1 - k) * -3 : 0}deg)">${w.w}</span>`; }).join(' '); }
  if (S.update) S.update(t, ctx);
  return true;
};
window.SCENE_META = { duration: S.duration, cues: S.cues || [], fps: S.fps || 60 };
await document.fonts.ready; window.renderFrame(+(qs.get('t') || 0)); await document.fonts.ready; window.READY = true;
