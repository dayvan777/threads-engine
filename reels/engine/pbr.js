// What every physically lit object needs when it is drawn over a relief picture: the tone curve inside its own materials (three.js 0.188 does it in a
// pass of its own that wipes the picture underneath), a small photo studio for the reflections, sRGB output for its own draw call only.
// const P = pbr(ctx, scene); ... P.ready(); P.draw(cam)
export function pbr(ctx, sc, { env = .85, key = 3.3 } = {}) {
  const { THREE, renderer } = ctx, lin = h => new THREE.Color(h).convertSRGBToLinear();
  if (!THREE.ShaderChunk.tonemapping_fragment.includes('MACH')) THREE.ShaderChunk.tonemapping_fragment += `
#ifdef MACH
  { vec3 k = gl_FragColor.rgb * 1.05; float x = min(k.r, min(k.g, k.b)), o = x < .08 ? x - 6.25 * x * x : .04; k -= o; float p = max(k.r, max(k.g, k.b)); if (p >= .76) { float d = 1. - .76, np = 1. - d * d / (p + d - .76); k *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); k = mix(k, vec3(np), g); } gl_FragColor.rgb = k; }
#endif`;
  { const s = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: lin('#4a4640').multiplyScalar(.55), side: THREE.BackSide }))); box(14, 9, -11, 13, 9, '#fff0d6', 7); box(5, 18, 15, 2, 7, '#cfe2f0', 2.6); box(26, 6, 0, -14, 8, '#c98a4a', 1.1); box(9, 3, 3, 9, 16, '#ffffff', 3.2);
    const pm = new THREE.PMREMGenerator(renderer); sc.environment = pm.fromScene(s, .035).texture; sc.environmentIntensity = env; pm.dispose(); }
  const sun = new THREE.DirectionalLight(lin('#ffedd0'), key); sun.position.set(-.44, .70, .92); sc.add(sun, new THREE.HemisphereLight(lin('#b9cbd6'), lin('#4a3522'), .55));
  return { lin, sun, tex: c => { const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 4; return x; },
    ready: () => sc.traverse(o => { if (o.material && !o.material.isShaderMaterial) o.material.defines = { ...o.material.defines, MACH: '' }; }),
    draw: cam => { const o = [renderer.outputColorSpace, renderer.autoClear]; renderer.autoClear = false; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.clearDepth(); renderer.render(sc, cam); [renderer.outputColorSpace, renderer.autoClear] = o; } };
}
