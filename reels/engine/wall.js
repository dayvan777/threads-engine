// a dam as a real 3D body standing in the sea. wall(ctx, { pts: [[lon, lat], ...], km: thickness, top, base: metres (stretched like the relief) })
// .set({ from, to, rise, tint }): the part of its length that is there, how far it has risen (0..1)
const D2R = Math.PI / 180;
export function wall(ctx, { pts, km = 1.2, top = 300, base = -120, color = '#dcc79c', seams = 30 }) {
  const { THREE, U, vec, scene } = ctx, P = []; for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < 12; j++) P.push([0, 1].map(c => pts[i][c] + (pts[i + 1][c] - pts[i][c]) * j / 12)); P.push(pts.at(-1));
  const V = P.map(p => vec(...p)), L = [0]; for (let i = 1; i < V.length; i++) L.push(L[i - 1] + V[i].distanceTo(V[i - 1])); const len = L.at(-1), pos = [], nrm = [], sd = [], ix = [], h = km / 6371 / 2;
  const side = V.map((v, i) => { const d = V[Math.min(i + 1, V.length - 1)].clone().sub(V[Math.max(i - 1, 0)]); return new THREE.Vector3().crossVectors(d, v).normalize(); });
  const quad = (a, b, n1, n2, s1, s2, u1, u2) => { const k = pos.length / 3; for (const [v, n, s, u] of [[a, n1, s1, u1], [b, n2, s1, u2], [a, n1, s2, u1], [b, n2, s2, u2]]) { const p = Array.isArray(v) ? v[s] : v; pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); sd.push(s, u); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
  for (let i = 0; i + 1 < V.length; i++) { const a = V[i], b = V[i + 1], u1 = L[i] / len, u2 = L[i + 1] / len, at = (v, s, m) => v.clone().addScaledVector(s, m).normalize();
    for (const m of [1, -1]) quad([at(a, side[i], m * h * 1.7), at(a, side[i], m * h)], [at(b, side[i + 1], m * h * 1.7), at(b, side[i + 1], m * h)], side[i].clone().multiplyScalar(m), side[i + 1].clone().multiplyScalar(m), 0, 1, u1, u2);
    const k = pos.length / 3; for (const [v, s, m, u] of [[a, side[i], -1, u1], [a, side[i], 1, u1], [b, side[i + 1], -1, u2], [b, side[i + 1], 1, u2]]) { const p = at(v, s, m * h); pos.push(p.x, p.y, p.z); nrm.push(p.x, p.y, p.z); sd.push(2, u); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('nrm', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 2)); g.setIndex(ix);
  const u = { uX: U.uX, uSunT: U.uSunT, uT: { value: new THREE.Vector4(0, 1, 1, 0) }, uCol: { value: new THREE.Color(color) }, uTint: { value: new THREE.Color('#c2432f') }, uN: { value: seams } }, F = ctx.F;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec3 nrm; attribute vec2 sd; uniform float uX; uniform vec4 uT; varying vec3 vN; varying vec2 vS; void main() { vN = nrm; vS = sd; float up = clamp((uT.z * 1.25 - .25 * abs(sin(sd.y * 40.))) , 0., 1.) * uT.z; float r = 1. + uX * mix(${F(base).toFixed(3)}, ${F(top).toFixed(3)}, min(sd.x, 1.) * up); gl_Position = projectionMatrix * viewMatrix * vec4(position * r, 1.); }`,
    fragmentShader: `uniform vec3 uSunT, uCol, uTint; uniform vec4 uT; uniform float uN; varying vec3 vN; varying vec2 vS; void main() { if (vS.y < uT.x || vS.y > uT.y) discard; bool tp = vS.x > 1.5; float l = tp ? 1.12 : .80 + .30 * dot(normalize(vN), uSunT); vec3 c = mix(uCol, uTint, uT.w) * l;
      float a = fract(vS.y * uN), w = fwidth(vS.y * uN), s = 1. - smoothstep(w * .7, w * 1.8, min(a, 1. - a)); if (!tp) { c *= 1. - .30 * s; float e = fwidth(vS.x); c *= 1. - .55 * smoothstep(1. - e * 3., 1. - e * 1.2, vS.x); c *= mix(.80, 1., smoothstep(.2, .9, vS.x)); } gl_FragColor = vec4(c, 1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1.5; o.visible = false; scene.add(o);
  return { o, len: len * 6371, set: ({ from = 0, to = 1, rise = 1, tint = 0 }) => { o.visible = to > from && rise > .01; u.uT.value.set(from, to, rise, tint); } };
}
