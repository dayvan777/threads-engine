// A see-through layer around the globe whose thickness changes with latitude: the belt of sea water that the spin holds up at the Equator, or the air.
// const L = shell(ctx, { col, rim }); L.set({ t, v, a, b, arrows, lon }): v = how visible, a = thickness (parts of the radius), b = 0 all at the Equator, 1 all at the poles.
export function shell(ctx, { col = [.10, .36, .50], rim = [.62, .86, .88], haze = 0 }) {
  const { THREE, scene } = ctx, u = { uV: { value: 0 }, uA: { value: .1 }, uB: { value: 0 }, uT: { value: 0 }, uAr: { value: 0 }, uL0: { value: 0 }, uCol: { value: new THREE.Vector3(...col) }, uRim: { value: new THREE.Vector3(...rim) }, uEye: ctx.U.uEye, uSun: ctx.U.uSun };
  const TH = 'float th(float s) { return uA * mix(1. - s * s, s * s * 1.25, uB); }';
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 220, 150), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: `uniform float uA, uB; varying vec3 vP, vN, vW; varying float vH; ${TH}
      void main() { vec3 p = normalize(position); float s = p.y, c = sqrt(max(1. - s * s, 1e-6)), h = th(s), dh = uA * (2. * s * c) * (uB * 1.25 - (1. - uB)); vec3 n = normalize(vec3(-p.x * s / c, c, -p.z * s / c)); vP = p; vH = h; vN = normalize(p * (1. + h) - n * dh); vW = p * (1.0015 + h); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: `precision highp float; uniform float uV, uA, uT, uAr, uL0; uniform vec3 uCol, uRim, uEye, uSun; varying vec3 vP, vN, vW; varying float vH;
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
      void main() { vec3 P = normalize(vP), N = normalize(vN), V = normalize(uEye - vW); float f = 1. - max(dot(N, V), 0.), k = smoothstep(.002, uA * .55 + .003, vH), la = asin(clamp(P.y, -1., 1.)) * 57.29578, lo = atan(-P.z, P.x) * 57.29578, a = mod(lo - uL0 + 540., 360.) - 180.;
        ${haze ? `float w = ns(vec2(lo * .11 + uT * .5, la * .22)) * .6 + ns(vec2(lo * .31 - uT * .4, la * .55 + 7.)) * .4; float al = k * (.16 + .62 * pow(f, 1.6) + .42 * smoothstep(.35, .85, w)); vec3 c = mix(uCol, uRim, .35 + .65 * w);`
              : `float w = sin(la * 1.3 + sin(lo * .22 + uT * .9) * 1.7 + ns(vec2(lo * .2, la * .2 + uT * .3)) * 4.); float al = k * (.40 + .52 * pow(f, 1.8) + .05 * w); vec3 c = mix(uCol, uRim, clamp(pow(f, 2.2) * 1.1 + .06 * w, 0., 1.));`}
        vec3 Hh = normalize(V + uSun); c += vec3(1., .97, .88) * pow(max(dot(N, Hh), 0.), 70.) * .55 * k;
        float cx = (fract(a / 26. + .5) - .5) * 26., q = fract((abs(la) + abs(cx) * 1.15 - uT * 26.) / 15.), ar = smoothstep(.0, .05, q) * (1. - smoothstep(.36, .41, q)) * (1. - smoothstep(5.2, 6.0, abs(cx))) * smoothstep(5., 12., abs(la)) * (1. - smoothstep(60., 70., abs(la))) * (1. - smoothstep(52., 60., abs(a))) * uAr;
        float q2 = fract(q + .075), ed = smoothstep(.0, .03, q2) * (1. - smoothstep(.52, .56, q2)) * (1. - smoothstep(6.2, 6.9, abs(cx))) * smoothstep(5., 12., abs(la)) * (1. - smoothstep(60., 70., abs(la))) * (1. - smoothstep(52., 60., abs(a))) * uAr; c = mix(c, vec3(.10, .16, .20), ed * .85); al = max(al, ed * .62);
        c = mix(c, vec3(.985, .955, .895), ar); al = max(al, ar * .95); gl_FragColor = vec4(c, al * uV); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  return { set({ t = 0, v = 0, a = .1, b = 0, arrows = 0, lon = 0 }) { m.visible = v > .003; if (!m.visible) return; u.uT.value = t; u.uV.value = v; u.uA.value = a; u.uB.value = b; u.uAr.value = arrows; u.uL0.value = lon; } };
}
