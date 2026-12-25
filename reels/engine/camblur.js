// Motion blur for any move of the camera over the globe, in one pass: the finished picture is smeared along the paths its points take while the shutter is open.
// Exact for the surface of the sphere; mountains and raised slabs are off by a pixel or two. disc = uniform value [x, y, r] in canvas pixels: a round window
// whose edge stays sharp (nothing is mixed across it). const M = camBlur(ctx, { disc }); in draw3(t, ctx), after the scene has been rendered: M.draw(t).
export function camBlur(ctx, { shutter = 1 / 105, taps = 18, disc = null } = {}) {
  const { THREE, renderer, cam3 } = ctx, w = renderer.domElement.width, h = renderer.domElement.height, tex = new THREE.FramebufferTexture(w, h); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uT: { value: tex }, uInv: { value: new THREE.Matrix4() }, uM0: { value: new THREE.Matrix4() }, uM1: { value: new THREE.Matrix4() }, uE: { value: new THREE.Vector3() }, uDisc: { value: disc || new THREE.Vector3(0, 0, 1e6) }, uRes: { value: new THREE.Vector2(w, h) } },
    vertexShader: 'varying vec2 vN; void main() { vN = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uT; uniform mat4 uInv, uM0, uM1; uniform vec3 uE, uDisc; uniform vec2 uRes; varying vec2 vN;
      void main() {
        vec4 f = uInv * vec4(vN, 1., 1.); vec3 d = normalize(f.xyz / f.w - uE); float b = dot(uE, d), c = dot(uE, uE) - 1., D = b * b - c; vec4 one = texture2D(uT, vN * .5 + .5);
        if (D <= 0.) { gl_FragColor = one; return; }
        vec4 p = vec4(uE + d * (-b - sqrt(D)), 1.), g0 = uM0 * p, g1 = uM1 * p; vec2 a = g0.xy / g0.w - vN, e = g1.xy / g1.w - vN, u = (e - a) * .5, v = (e + a) * .5;
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), in0 = step(length(gl_FragCoord.xy - uDisc.xy), uDisc.z), n = 0.; vec4 s = vec4(0.);
        for (int i = 0; i < ${taps}; i++) { float x = (float(i) + .25 + .5 * j) / ${taps}. * 2. - 1.; vec2 q = (vN + x * u + x * x * v) * .5 + .5; if (step(length(q * uRes - uDisc.xy), uDisc.z) != in0) continue; s += texture2D(uT, q); n += 1.; }
        gl_FragColor = n > 0. ? s / n : one;
      }` });
  const sc = new THREE.Scene(), cam = new THREE.Camera(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; sc.add(m);
  const vp = M => M.multiplyMatrices(cam3.projectionMatrix, cam3.matrixWorldInverse), U = mat.uniforms;
  return { draw(t) { ctx.aim(t - shutter / 2); vp(U.uM0.value); ctx.aim(t + shutter / 2); vp(U.uM1.value); ctx.aim(t); vp(U.uInv.value).invert(); U.uE.value.setFromMatrixPosition(cam3.matrixWorld); renderer.copyFramebufferToTexture(tex); renderer.render(sc, cam); return true; } };
}
