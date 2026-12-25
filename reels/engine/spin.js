// Motion blur for a turning globe without drawing it several times: the finished picture is smeared along the paths its points take.
// Exact for everything that lies on the sphere, which is all of the map except the height of the mountains.
// const B = spinBlur(ctx); in draw3(t, ctx), after the globe has been rendered: B.draw(degreesPerSecond).
export function spinBlur(ctx, { shutter = 1 / 110, taps = 18, radius = 1.004 } = {}) {
  const { THREE, renderer, cam3 } = ctx, w = renderer.domElement.width, h = renderer.domElement.height, tex = new THREE.FramebufferTexture(w, h); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uT: { value: tex }, uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uE: { value: new THREE.Vector3() }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vN; void main() { vN = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uT; uniform mat4 uInv, uVP; uniform vec3 uE; uniform float uA; varying vec2 vN;
      void main() {
        vec4 f = uInv * vec4(vN, 1., 1.); vec3 d = normalize(f.xyz / f.w - uE); float b = dot(uE, d), c = dot(uE, uE) - ${radius.toFixed(4)} * ${radius.toFixed(4)}, D = b * b - c; vec4 one = texture2D(uT, vN * .5 + .5);
        if (D <= 0.) { gl_FragColor = one; return; }
        vec3 p = uE + d * (-b - sqrt(D)); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec4 s = vec4(0.); float n = 0.;
        for (int i = 0; i < ${taps}; i++) { float a = uA * ((float(i) + .25 + .5 * j) / ${taps}. - .5), k = cos(a), q = sin(a); vec3 r = vec3(k * p.x + q * p.z, p.y, k * p.z - q * p.x); if (dot(normalize(r), normalize(uE - r)) < .02) continue; vec4 g = uVP * vec4(r, 1.); s += texture2D(uT, g.xy / g.w * .5 + .5); n += 1.; }
        gl_FragColor = n > 0. ? s / n : one;
      }` });
  const sc = new THREE.Scene(), cam = new THREE.Camera(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; sc.add(m);
  return { draw(speed) { const a = speed * Math.PI / 180 * shutter; if (Math.abs(a) < 2e-4) return false; renderer.copyFramebufferToTexture(tex); const U = mat.uniforms; U.uVP.value.multiplyMatrices(cam3.projectionMatrix, cam3.matrixWorldInverse); U.uInv.value.copy(U.uVP.value).invert(); U.uE.value.setFromMatrixPosition(cam3.matrixWorld); U.uA.value = a; renderer.render(sc, cam); return true; } };
}
