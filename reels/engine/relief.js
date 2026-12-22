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
const f16 = h => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : s * (1 + f / 1024) * 2 ** (e - 15); };
for (const n of Object.keys(META)) {
  const m = META[n], buf = new Uint16Array(await (await fetch(TEX + n + '.h16')).arrayBuffer());
  const h = new THREE.DataTexture(buf, m.w, m.h, THREE.RedFormat, THREE.HalfFloatType), l = new THREE.Texture(await img(TEX + n + '.png'));
  for (const x of [h, l]) { x.flipY = false; x.wrapS = n === 'world' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; x.wrapT = THREE.ClampToEdgeWrapping; x.minFilter = THREE.LinearMipmapNearestFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.needsUpdate = true; }
  l.colorSpace = THREE.NoColorSpace; T[n] = { ...m, th: h, tl: l, buf };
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
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: qs.has('aa'), alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(), top3 = new THREE.Scene(), FOV = S.fov || 30, cam3 = new THREE.PerspectiveCamera(FOV, W / H, .001, 50);
const N_RING = +(qs.get('rings') || 420), N_SEC = +(qs.get('secs') || 640);
const rings = (nr, ns) => { const geo = new THREE.BufferGeometry(), p = new Float32Array((nr + 1) * (ns + 1) * 3), ix = new Uint32Array(nr * ns * 6); let k = 0;
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= ns; j++) { p[k++] = i / nr; p[k++] = j / ns * 2 * Math.PI; p[k++] = 0; }
  k = 0; for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) { const a = i * (ns + 1) + j, b = a + ns + 1; ix.set([a, a + 1, b, a + 1, b + 1, b], k); k += 6; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); return geo; };
const U = { uC: { value: new THREE.Vector3() }, uE: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uA: { value: 1 }, uG: { value: 1.6 }, uX: { value: 1e-4 }, uLevel: { value: 0 }, uEye: { value: new THREE.Vector3() },
  uSun: { value: new THREE.Vector3() }, uT: { value: 0 }, uWh: { value: T.world.th }, uWl: { value: T.world.tl }, uRh: { value: T.world.th }, uRl: { value: T.world.tl }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMix: { value: 0 }, uIso: { value: 1 }, uGlobe: { value: 1 }, uNew: { value: 1 }, uGlow: { value: 0 }, uAlpha: { value: 1 }, uVort: { value: new THREE.Vector4(1, 0, 0, 0) } };
const COMMON = `
  precision highp float; precision highp sampler2D;
  uniform sampler2D uWh, uWl, uRh, uRl; uniform vec4 uBox; uniform float uMix, uX, uLevel, uT, uIso, uGlobe, uNew, uGlow, uAlpha; uniform vec3 uEye, uSun; uniform vec4 uVort;
  const float PI = 3.14159265;
  float F(float h) { return sign(h) * pow(abs(h), .6); }
  vec2 ll(vec3 p) { return vec2(atan(-p.z, p.x), asin(clamp(p.y, -1., 1.))) * 180. / PI; }
  vec2 wuv(vec2 q) { return vec2((q.x + 180.) / 360., (90. - q.y) / 180.); }
  vec2 ruv(vec2 q) { return vec2(mod(q.x - uBox.x + 720., 360.) / uBox.z, (uBox.y - q.y) / uBox.w); }
  float inside(vec2 u) { vec2 e = smoothstep(vec2(0.), vec2(.05), u) * smoothstep(vec2(0.), vec2(.05), 1. - u); return e.x * e.y * uMix; }`;
const VERT = water => `${COMMON}
  uniform vec3 uC, uE, uN; uniform float uA, uG; varying vec3 vP; varying vec3 vW;
  void main() {
    float a = uA * pow(position.x, uG), z = position.y;
    vec3 p = normalize(uC * cos(a) + (uE * sin(z) + uN * cos(z)) * sin(a)); vP = p;
    ${water ? 'float r = 1. + uX * F(uLevel);' : `vec2 q = ll(p); vec2 u = ruv(q); float k = inside(u), h = textureLod(uWh, wuv(q), uGlobe).r; if (k > 0.) h = mix(h, textureLod(uRh, u, 0.).r, k); float r = 1. + uX * F(h);`}
    vW = p * r; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  }`;
// one height tap first; 'skip' lets the land pass drop everything under water before the costly part, so no pixel is shaded twice
const SAMPLE = skip => `
  vec3 P = normalize(vP); vec2 q = ll(P), uw = wuv(q), dx = dFdx(uw), dy = dFdy(uw); dx.x -= floor(dx.x + .5); dy.x -= floor(dy.x + .5);
  vec2 ur = ruv(q), sc = vec2(360. / uBox.z, 180. / uBox.w), rx = dx * sc, ry = dy * sc; float k = inside(ur), h = 0.; bool wo = k < .999, re = k > 0.;
  if (wo) h = textureGrad(uWh, uw, dx, dy).r; if (re) h = mix(h, textureGrad(uRh, ur, rx, ry).r, k);
  ${skip}
  vec3 lt = vec3(0.); if (wo) lt = textureGrad(uWl, uw, dx, dy).rgb; if (re) lt = mix(lt, textureGrad(uRl, ur, rx, ry).rgb, k);
  // screen-space slope from two extra taps: smooth per pixel, where fwidth() would show 2x2 blocks
  float hx, hy; if (k > .5) { hx = textureGrad(uRh, ur + rx, rx, ry).r - h; hy = textureGrad(uRh, ur + ry, rx, ry).r - h; } else { hx = textureGrad(uWh, uw + dx, dx, dy).r - h; hy = textureGrad(uWh, uw + dy, dx, dy).r - h; }
  float wh = length(vec2(hx, hy));`;
const mat = (frag, water) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT(water), fragmentShader: `${COMMON} varying vec3 vP; varying vec3 vW; ${frag}`, transparent: !!water, depthWrite: !water, side: THREE.FrontSide });
const land = mat(`
  vec3 ramp(float d) { // newly dry seabed: gold on the shelf, through ochre and rust, to dark umber in the deep
    vec3 c = mix(vec3(.925, .735, .335), vec3(.862, .612, .225), smoothstep(0., 160., d)); c = mix(c, vec3(.760, .455, .200), smoothstep(160., 1500., d));
    c = mix(c, vec3(.580, .275, .165), smoothstep(1500., 3600., d)); return mix(c, vec3(.300, .170, .140), smoothstep(3600., 6500., d)); }
  void main() { ${SAMPLE('if (h < uLevel - 1. - abs(uLevel) * .012) discard;')}
    vec3 paper = mix(vec3(.965, .938, .872), vec3(.905, .860, .765), smoothstep(150., 1400., h)); paper = mix(paper, vec3(.800, .735, .625), smoothstep(1400., 3600., h));
    float wl = max(wh, .35), dry = smoothstep(-wl * .5, wl * .5, h);
    vec3 bed = mix(vec3(.80, .77, .69), ramp(max(-h, 0.)), uNew);
    vec3 c = mix(bed, paper, dry);
    float f = F(h), g = abs(fract(f / 6. + .5) - .5) * 6. / max(fwidth(f), 1e-5); c = mix(c, c * .80, (1. - smoothstep(.5, 1.4, g)) * .42 * uIso * (1. - smoothstep(1.2, 3.5, fwidth(f))));
    float L = lt.r, sh = lt.b;
    c *= clamp(pow(L / .60, 1.25), .34, 1.13); c *= 1. - .30 * sh; c *= 1. - .42 * max(lt.g * 2. - 1., 0.) + .10 * max(1. - lt.g * 2., 0.);
    c = mix(c, c * vec3(.93, .95, 1.02), sh * .6);
    float wet = (1. - smoothstep(0., 10. + abs(uLevel) * .07, h - uLevel)) * step(uLevel, h) * (1. - dry); c *= 1. - .22 * wet;
    float ln = abs(h + .5) / wl; float coast = (1. - smoothstep(.6, 1.7, ln)) * step(uLevel, h + .6); c = mix(c, vec3(.165, .149, .125), coast * .85);
    c = mix(c, vec3(1., .86, .45), uGlow * (1. - dry) * step(uLevel, h) * .35);
    float sph = dot(P, uSun); c *= mix(1., mix(.56, 1.06, smoothstep(-.35, .75, sph)), uGlobe * .5);
    vec3 V = normalize(uEye - vW); float rim = 1. - max(dot(P, V), 0.); c = mix(c, vec3(.96, .92, .83), pow(rim, 5.) * .5 * uGlobe * .5);
    gl_FragColor = vec4(c, 1.); }`);
const sea = mat(`
  void main() { ${SAMPLE('float d = uLevel - h; if (d <= 0. && dot(P, normalize(uEye - vW)) > .22) discard; d = max(d, 0.);')}
    float s = sqrt(d); vec3 c = mix(vec3(.575, .735, .720), vec3(.225, .455, .560), smoothstep(0., 14., s)); c = mix(c, vec3(.105, .270, .390), smoothstep(12., 48., s)); c = mix(c, vec3(.060, .165, .265), smoothstep(48., 82., s));
    c *= clamp(pow(lt.r / .60, .55), .78, 1.10);
    float fs = F(d), g = abs(fract(fs / 7.) - .5) * 7. / max(fwidth(fs), 1e-5); c = mix(c, c * 1.22 + .02, (1. - smoothstep(.4, 1.3, g)) * .30 * (1. - smoothstep(1.4, 4., fwidth(fs))));
    float wv = sin(q.y * 900. / uAlpha + sin(q.x * 160. / uAlpha + uT * 1.7) * 1.4 + uT * 2.2) ; c += wv * .012;
    if (uVort.w > 0.) { // the plug hole: spiral streaks turning into a dark centre
      vec3 A = normalize(cross(uVort.xyz, vec3(0., 1., 0.))), B = cross(uVort.xyz, A); float r = acos(clamp(dot(P, uVort.xyz), -1., 1.)), an = atan(dot(P, B), dot(P, A)), g2 = exp(-r * r / .012) * uVort.w;
      float sw = sin(an * 3. + log(r + .004) * 7. + uT * 10.) * .5 + .5, s2 = sin(an * 7. + log(r + .004) * 13. + uT * 13.) * .5 + .5;
      c = mix(c, vec3(.90, .95, .92), g2 * (pow(sw, 5.) * .75 + pow(s2, 7.) * .35)); c = mix(c, vec3(.02, .06, .10), uVort.w * (1. - smoothstep(.006, .030, r))); }
    float e = d / max(wh, .02); float foam = (1. - smoothstep(.8, 2.6, e)) * (1. - smoothstep(6. + 90. * uGlobe, 40. + 260. * uGlobe, d)); c = mix(c, vec3(.97, .96, .90), foam * .9);
    vec3 V = normalize(uEye - vW), Hh = normalize(V + uSun); float sp = pow(max(dot(P, Hh), 0.), 60.) ; c += vec3(1., .96, .86) * sp * .22;
    float sph = dot(P, uSun); c *= mix(1., mix(.46, 1.08, smoothstep(-.35, .85, sph)), uGlobe * .5);
    float rim = 1. - max(dot(P, V), 0.); c = mix(c, vec3(.80, .86, .84), pow(rim, 4.) * .55 * uGlobe * .5);
    vec3 bed = vec3(.80, .77, .69) * clamp(pow(lt.r / .60, 1.25), .4, 1.1);  // the seabed showing through the shallows
    c = mix(bed, c, max(mix(.62, 1., smoothstep(0., 26., s)), foam)); gl_FragColor = vec4(c, 1.); }`);
for (const m of [land, sea]) { const o = new THREE.Mesh(m === sea ? rings(140, 360) : rings(N_RING, N_SEC), m); o.frustumCulled = false; o.renderOrder = m === sea ? 2 : 1; scene.add(o); }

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
  const right = new THREE.Vector3().crossVectors(fwd, C); U.uSun.value.copy(C.clone().multiplyScalar(.62).add(right.multiplyScalar(-.55)).add(fwd.clone().multiplyScalar(.52)).normalize());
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
  let cur = []; const len = a => a.reduce((s, x) => s + x.w.length + 1, 0);
  ws.forEach((x, i) => { cur.push(x); if (cur.length >= 4 || (i + 1 < ws.length && len(cur) + ws[i + 1].w.length > 24) || /[.:?!]$/.test(x.w) || (/,$/.test(x.w) && cur.length >= 2) || i === ws.length - 1) { chunks.push(cur); cur = []; } });
}
chunks.forEach((c, i) => { c.start = c[0].s; const nx = chunks[i + 1]; c.end = nx && nx[0].s - c.at(-1).e < .5 ? nx[0].s : c.at(-1).e + .25; });

const ctx = { overlay, div, E, prog, clamp, lerp, vis, project, surf, facing, vec, heightAt, routeAt, routes, U, F };
window.CAMAT = camAt;   // for smoothness checks without drawing
window.renderFrame = t => {
  const level = S.level(t); texNow = 'world'; for (const [a, n] of S.tex || []) if (t >= a) texNow = n;
  const c = setCam(camAt(t), t); ctx.cam = c; ctx.level = level;
  const r = T[texNow]; U.uLevel.value = level; U.uRh.value = r.th; U.uRl.value = r.tl; U.uBox.value.set(r.lon0, r.lat1, r.dlon, r.dlat); U.uMix.value = texNow === 'world' ? 0 : 1 - .999 * clamp((c.w - 9000) / 4000); U.uNew.value = S.newLand ? S.newLand(t) : 1; U.uGlow.value = S.glow ? S.glow(t) : 0;
  for (const q of routes) {
    const v = vis(t, q.show, .4, .4), k = q.k(t), ls = [q.plan, q.under, q.line, q.ghost]; for (const l of ls) l.visible = v > 0; if (!v) continue;
    const pos = (a, b, over) => { const out = []; for (let i = 0; i < q.P.length; i++) if (q.L[i] >= a && q.L[i] <= b) { const hk = q.hs[texNow] || (q.hs[texNow] = []), h = hk[i] ?? (hk[i] = heightAt(...q.pts[i], texNow)); const s = 1 + U.uX.value * F(Math.max(h, level)) + over; out.push(q.P[i].x * s, q.P[i].y * s, q.P[i].z * s); } return out; };
    const over = EPS * clamp(c.w / 5000, .15, 3), done = pos(0, k, over), all = pos(0, q.planTo ? q.planTo(t) : 1, over), hd = surf(...routeAt(q, k), level, over); done.push(hd.x, hd.y, hd.z);
    const put = (l, p) => { l.visible = p.length >= 6; if (!l.visible) return; l.geometry.dispose(); l.geometry = new LineGeometry(); l.geometry.setPositions(p); if (l.material.dashed) { l.computeLineDistances(); l.material.dashSize = .006 * clamp(c.w / 3000, .08, 3); l.material.gapSize = .005 * clamp(c.w / 3000, .08, 3); } };
    if (k <= 0) { q.under.visible = q.line.visible = q.ghost.visible = false; } else { put(q.under, done); put(q.line, done); put(q.ghost, done); }
    put(q.plan, all); q.plan.material.opacity = .8 * v; q.under.material.opacity = .95 * v; q.line.material.opacity = v; q.ghost.material.opacity = .25 * v; q.head = hd;
  }
  if (S.pre) S.pre(t, ctx);   // anything that feeds the shaders has to be set before the draw
  renderer.clear(); renderer.render(scene, cam3);
  for (const l of labels) { const v0 = vis(t, l.show, .5, .4), p3 = v0 && surf(l.at[0], l.at[1], level), v = v0 && v0 * facing(p3); l.n.style.display = v > .01 ? '' : 'none'; if (v <= .01) continue; const p = project(p3); l.n.style.opacity = v * (l.opacity || 1); l.n.style.left = p[0] + 'px'; l.n.style.top = p[1] + 'px'; l.n.style.transform = `translate(-50%,-50%) rotate(${l.rot || 0}deg)`; }
  for (const p of pins) {
    const at = typeof p.at === 'function' ? p.at(t, ctx) : p.at, v0 = vis(t, p.show, .15, .2), q3 = v0 && surf(at[0], at[1], level), v = v0 && v0 * facing(q3); p.n.style.display = v > .01 ? '' : 'none'; if (v <= .01) continue;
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
