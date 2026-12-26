// Élethű állókép: amíg a kép áll, sok, kissé eltérő megvilágítású képkocka átlaga készül.
// Ebből jönnek a lágy árnyékok, a sarkok természetes sötétedése és a sima élek.
import * as THREE from 'three';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export function fenykep(rajz, szinter, allas, { kozep = [.5, 1.4, 1.1], terj = 1.9, nyit = [0, 0, 1], ereje = 1 } = {}) {   // kozep: ide néz a környezeti fény, terj: az árnyék fél szélessége, nyit: a szoba nyitott oldala; // allas(): { elo: [a mozgás közbeni fények], lampa: Vector3 | null, ledek: [{ x0, x1, y, z }] }
  const cel = (m = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: m }), egy = cel(), gyujto = cel(), elokep = cel(4), meret = new THREE.Vector2();
  const spot = (c, r) => { const l = new THREE.SpotLight(c, 0, 0, 1.36, .5, 2); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = r; l.shadow.bias = -.0006; l.shadow.normalBias = .004; return l; };
  const eg = new THREE.DirectionalLight('#fff', 0), lampa = spot('#fff1df', .05), led = spot('#ffd2a0', .003); eg.castShadow = true; eg.shadow.mapSize.set(2048, 2048); Object.assign(eg.shadow.camera, { left: -terj, right: terj, top: terj, bottom: -terj, near: .1, far: 9 }); eg.shadow.bias = -.0005; eg.shadow.normalBias = .006; led.angle = 1.42; led.penumbra = .3;
  const F = [eg, lampa, led]; for (const l of F) { l.visible = false; szinter.add(l, l.target); }
  const lapKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), lapSz = new THREE.Scene(); quad.frustumCulled = false; lapSz.add(quad);
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const hozzaad = new THREE.ShaderMaterial({ uniforms: { a: { value: egy.texture } }, vertexShader: vs, fragmentShader: 'uniform sampler2D a; varying vec2 u; void main(){ gl_FragColor = vec4(min(texture2D(a, u).rgb, vec3(6.)), 1.); }', blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false });
  const mutat = new THREE.ShaderMaterial({ uniforms: { a: { value: gyujto.texture }, b: { value: elokep.texture }, n: { value: 1 }, k: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D a, b; uniform float n, k; varying vec2 u; void main(){ gl_FragColor = vec4(mix(texture2D(b, u).rgb, texture2D(a, u).rgb / n, k), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }', depthTest: false, depthWrite: false });
  const lap = (m, t) => { quad.material = m; rajz.setRenderTarget(t); rajz.render(lapSz, lapKam); };
  const v = new THREE.Vector3();
  function minta(kam, sor, N, A) {
    const i = sor * 37 % N;                                                     // a gömböt már az első néhány minta is bejárja; N nem osztható 37-tel
    // környezeti fény: egyenletes irányokból, a nyitott közlekedő felől erősebben, a padló felől melegebben
    const h = 1 - 2 * (i + .5) / N, a = i * 2.399963, s = Math.sqrt(1 - h * h); v.set(Math.cos(a) * s, h, Math.sin(a) * s); eg.target.position.set(...kozep); eg.position.copy(v).multiplyScalar(4.5).add(eg.target.position); eg.color.set(h < -.1 ? '#d9c4b0' : '#fffdfa'); eg.intensity = (h < -.1 ? 3.4 : 6.2) * (1 + .55 * (v.x * nyit[0] + v.y * nyit[1] + v.z * nyit[2])) * ereje * (A.ereje ?? 1);
    lampa.intensity = 0; led.intensity = 0; const j = halton(sor + 1, 3), q = halton(sor + 1, 2);
    if (A.lampa) { const r = Math.sqrt(q) * .13, f = j * 6.283; lampa.position.copy(A.lampa); lampa.position.x += Math.cos(f) * r; lampa.position.z += Math.sin(f) * r; lampa.target.position.copy(lampa.position).setY(0); lampa.intensity = 3.4; }
    if (A.ledek.length) { const L = A.ledek[sor % A.ledek.length]; const t = halton(Math.floor(sor / A.ledek.length) + 1, 2); led.position.set(L.x0 + (L.x1 - L.x0) * t, L.y - .006, L.z + ((L.z1 ?? L.z) - L.z) * t); led.target.position.copy(led.position).setY(0); led.intensity = .3 * A.ledek.length * (A.ledEro ?? 1); }
    rajz.getDrawingBufferSize(meret); kam.setViewOffset(meret.x, meret.y, q - .5, j - .5, meret.x, meret.y); rajz.setRenderTarget(egy); rajz.render(szinter, kam); kam.clearViewOffset();
    const ac = rajz.autoClear; rajz.autoClear = false; if (!sor) { rajz.setRenderTarget(gyujto); rajz.setClearColor(0, 0); rajz.clear(); } lap(hozzaad, gyujto); rajz.autoClear = ac;
  }
  const meretre = () => { rajz.getDrawingBufferSize(meret); for (const t of [egy, gyujto, elokep]) if (t.width !== meret.x || t.height !== meret.y) t.setSize(meret.x, meret.y); };
  const valt = (A, be) => { for (const l of A.elo) l.visible = !be && l.userData.van !== false; for (const l of F) l.visible = be; };
  const elore = (kam, n, db, N) => { meretre(); const A = allas(); if (!n) { rajz.setRenderTarget(elokep); rajz.render(szinter, kam); } valt(A, true); try { for (let i = n; i < n + db; i++) minta(kam, i, N, A); } finally { valt(A, false); } mutat.uniforms.n.value = n + db; mutat.uniforms.k.value = Math.min(1, (n + db) / N * 1.6); lap(mutat, null); rajz.setRenderTarget(null); };
  return { elore };
}
