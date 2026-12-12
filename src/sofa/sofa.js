// 3D-диван «до / после уборки» для первого экрана.
// Исходник; собирается в src/assets/js/sofa.min.js командой `npm run sofa` (esbuild, three.js внутри).
//
// Модель: «White Modern Sofa», mint.gg/free-3d-models/white-modern-sofa, лицензия CC0 1.0
// (src/assets/models/sofa.glb, текстуры ужаты до 1024 px).
//
// Как устроено: в сцене два экземпляра модели с общей геометрией. «Чистый» — исходный материал,
// «грязный» — тот же материал, к которому шейдером добавлены налёт, пятна, крошки и пыль
// (процедурно, в координатах модели, поэтому не зависит от UV-развёртки).
// Кадр рисуется в два прохода с ножницами: слева от ползунка — грязный, справа — чистый.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector3, Box3,
  MeshPhysicalMaterial, MeshBasicMaterial, PointsMaterial, SpriteMaterial,
  CylinderGeometry, TorusGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute,
  CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, AdditiveBlending,
  HemisphereLight, DirectionalLight, PMREMGenerator, Points, Sprite, MathUtils, TextureLoader, RepeatWrapping,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ---------- мелкие текстуры для сцены ----------
function canvas(size) { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')]; }
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function glowTexture(inner, outer, color) {
  const size = 512; const [c, ctx] = canvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * inner, size / 2, size / 2, size * outer);
  g.addColorStop(0, `rgba(${color},0)`); g.addColorStop(0.45, `rgba(${color},.55)`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(c);
}
function shadowTexture() {
  const size = 256; const [c, ctx] = canvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(40,20,60,.6)'); g.addColorStop(0.55, 'rgba(40,20,60,.25)'); g.addColorStop(1, 'rgba(40,20,60,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(c);
}
function starTexture() {
  const size = 128; const [c, ctx] = canvas(size); const h = size / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.12, 'rgba(240,220,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath(); ctx.moveTo(h, 4); ctx.quadraticCurveTo(h + 6, h - 6, size - 4, h); ctx.quadraticCurveTo(h + 6, h + 6, h, size - 4);
  ctx.quadraticCurveTo(h - 6, h + 6, 4, h); ctx.quadraticCurveTo(h - 6, h - 6, h, 4); ctx.fill();
  return new CanvasTexture(c);
}
function dotTexture() {
  const size = 64; const [c, ctx] = canvas(size); const h = size / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size); return new CanvasTexture(c);
}

// ---------- кожа, стёжка и грязь ----------
// leather.jpg: RG — нормаль зерна кожи, B — шероховатость (Poly Haven «Leather White», CC0).
// grime.jpg: R — пятнистый налёт (SurfaceImperfections008), G — кольца от чашек (005), B — крошки/капли (007); ambientCG, CC0.
// Всё накладывается трипланарно в координатах модели — не зависит от UV-развёртки.
// Стёжка в клетку — рельеф, считаемый в шейдере, только на сиденьях и спинках
// (границы взяты из геометрии модели: сиденья y≈0.03, |x|<0.8; спинки за ними, z<-0.14).
const TEX_GLSL = /* glsl */`
uniform sampler2D uLeather;
uniform sampler2D uGrime;
uniform mat3 normalMatrix;
varying vec3 vDirtPos;
varying vec3 vDirtN;
vec3 triW(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z); }
vec4 tri(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }
// трипланарная нормаль (whiteout) в координатах модели
vec3 triNormal(sampler2D t, vec3 p, vec3 N, vec3 w, float k) {
  vec2 nx = (texture2D(t, p.zy).rg * 2.0 - 1.0) * k;
  vec2 ny = (texture2D(t, p.xz).rg * 2.0 - 1.0) * k;
  vec2 nz = (texture2D(t, p.xy).rg * 2.0 - 1.0) * k;
  vec3 a = vec3(N.x, nx.y + N.y, nx.x + N.z);
  vec3 b = vec3(ny.x + N.x, N.y, ny.y + N.z);
  vec3 c = vec3(nz.x + N.x, nz.y + N.y, N.z);
  return normalize(a * w.x + b * w.y + c * w.z);
}
// стёжка: подушечки-квадраты, между ними утопленные швы. Возвращает (высота, d/du, d/dv)
vec3 tuft(vec2 uv, float cell) {
  vec2 q = uv / cell; vec2 f = fract(q) - 0.5; vec2 a = abs(f) * 2.0;
  vec2 h1 = 1.0 - a * a * a;                    // по каждой оси: 1 в центре клетки, 0 на шве
  vec2 d1 = -3.0 * a * a * sign(f) * 2.0 / cell; // производные
  return vec3(h1.x * h1.y, d1.x * h1.y, h1.x * d1.y);
}
`;

function texturize(base, dirty, tex) {
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLeather = { value: tex.leather };
    sh.uniforms.uGrime = { value: tex.grime };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDirtPos;\nvarying vec3 vDirtN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirtPos = position;\nvDirtN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + TEX_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 tN = normalize(vDirtN), tW = triW(tN), P = vDirtPos;
      vec4 lea = tri(uLeather, P * 4.0, tW);
      // белая кожа: выравниваем цвет исходной ткани
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.93, 0.91), 0.7);
      // где стёжка
      float seatM = smoothstep(0.82, 0.96, tN.y) * smoothstep(-0.08, -0.04, P.y) * (1.0 - smoothstep(0.06, 0.09, P.y)) * (1.0 - smoothstep(0.72, 0.79, abs(P.x))) * smoothstep(-0.16, -0.1, P.z) * (1.0 - smoothstep(0.36, 0.41, P.z));
      float backM = smoothstep(0.5, 0.75, tN.z) * (1.0 - smoothstep(0.35, 0.6, abs(tN.x))) * smoothstep(0.02, 0.08, P.y) * (1.0 - smoothstep(0.3, 0.345, P.y)) * (1.0 - smoothstep(-0.02, 0.04, P.z)) * (1.0 - smoothstep(0.72, 0.79, abs(P.x)));
      vec3 tS = tuft(P.xz + vec2(0.0, 0.035), 0.11);
      vec3 tB = tuft(P.xy + vec2(0.0, 0.035), 0.1);
      float tuftH = mix(1.0, tS.x, seatM) * mix(1.0, tB.x, backM);
      vec3 tuftG = vec3(tS.y, 0.0, tS.z) * seatM + vec3(tB.y, tB.z, 0.0) * backM * 0.7;
      // утопленные швы темнее, сами подушечки чуть светлее
      diffuseColor.rgb *= 0.8 + 0.2 * smoothstep(0.0, 0.5, tuftH);
      ${dirty ? `
      {
        float up = clamp(tN.y, 0.0, 1.0);
        vec4 g1 = tri(uGrime, P * 1.1, tW);
        diffuseColor.rgb *= vec3(0.8, 0.73, 0.62);
        float haze = smoothstep(0.1, 0.9, g1.r);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.84, 0.78, 0.68), haze * 0.5);
        // грязь забивается в швы стёжки
        diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0, 0.35, tuftH)) * 0.35;
        float blot = smoothstep(0.8, 0.9, tri(uGrime, P * 0.9 + 0.53, tW).r) * (0.45 + 0.55 * up);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.46, 0.3), blot * 0.85);
        float rings = smoothstep(0.2, 0.7, tri(uGrime, P * 0.8 + 0.11, tW).g) * smoothstep(0.6, 0.95, up);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.4, 0.25), rings * 0.6);
        float crumbs = smoothstep(0.3, 0.7, tri(uGrime, P * 3.2, tW).b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.2, 0.13), crumbs * (0.3 + 0.6 * up));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.58, 0.54), up * 0.15);
      }` : ''}`)
      // кожа: полуматовый блеск с зерном; грязная — матовая
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = ${dirty ? '0.72 + 0.2 * lea.b' : '0.34 + 0.22 * lea.b'};
      roughnessFactor = mix(roughnessFactor, 0.85, 1.0 - smoothstep(0.0, 0.3, tuftH));`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.0;')
      // рельеф: зерно кожи + стёжка
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 nObj = triNormal(uLeather, P * 4.0, tN, tW, 0.6);
        nObj = normalize(nObj - tuftG * 0.035);
        vec3 nView = normalize(normalMatrix * nObj);
        vec3 baseView = normalize(normalMatrix * tN);
        normal = normalize(normal + (nView - baseView) * (gl_FrontFacing ? 1.0 : -1.0));
      }`);
  };
  m.customProgramCacheKey = () => (dirty ? 'sofa-dirty-l' : 'sofa-clean-l');
  return m;
}

export function initSofa(root, opts = {}) {
  const cv = root.querySelector('canvas');
  const divider = root.querySelector('.sofa3d__divider');
  const handle = root.querySelector('.sofa3d__handle');
  const reduce = !!opts.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modelUrl = root.dataset.model || '/assets/models/sofa.glb';

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { root.classList.add('is-fallback'); return Promise.resolve(); }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();

  scene.add(new HemisphereLight(0xfbf5ff, 0x9d84b8, 0.5));
  const key = new DirectionalLight(0xfff8f0, 2.0); key.position.set(-3.5, 5, 3.5); scene.add(key);
  const fill = new DirectionalLight(0xe8dcff, 0.5); fill.position.set(4, 1.5, 3); scene.add(fill);
  const rim = new DirectionalLight(0xc89cff, 1.6); rim.position.set(3, 2.5, -4); scene.add(rim);

  const camera = new PerspectiveCamera(28, 1, 0.1, 50);
  const target = new Vector3(0, 0.45, 0);

  // подиум с фиолетовой подсветкой
  const F = 0.1; // верх подиума
  const stage = new Group(); scene.add(stage);
  const podium = new Mesh(new CylinderGeometry(1.55, 1.6, 0.2, 128),
    new MeshPhysicalMaterial({ color: 0xf4effa, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 }));
  stage.add(podium);
  const ring = new Mesh(new TorusGeometry(1.59, 0.018, 16, 200), new MeshBasicMaterial({ color: 0xb06cf0, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -0.07; stage.add(ring);
  const halo = new Mesh(new PlaneGeometry(4.6, 4.6), new MeshBasicMaterial({ map: glowTexture(0.28, 0.5, '176,108,240'), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.85 }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -0.095; stage.add(halo);

  const pivot = new Group(); scene.add(pivot);
  const shadow = new Mesh(new PlaneGeometry(2.9, 1.5), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = F + 0.002; pivot.add(shadow);
  const groupClean = new Group(), groupDirty = new Group();
  pivot.add(groupClean, groupDirty);

  // пыль над грязной стороной
  const dustN = 140, dustPos = new Float32Array(dustN * 3), ds = rng(99);
  for (let i = 0; i < dustN; i++) { dustPos[i * 3] = (ds() - 0.5) * 3; dustPos[i * 3 + 1] = 0.2 + ds() * 1.4; dustPos[i * 3 + 2] = (ds() - 0.5) * 1.8; }
  const dustGeo = new BufferGeometry(); dustGeo.setAttribute('position', new Float32BufferAttribute(dustPos, 3));
  const dust = new Points(dustGeo, new PointsMaterial({ color: 0x9a8a74, size: 0.03, map: dotTexture(), transparent: true, opacity: 0.5, depthWrite: false }));
  groupDirty.add(dust);
  const stars = [];

  // ---------- размер и камера ----------
  let W = 1, H = 1, dirtyFrame = true;
  function resize() {
    const r = root.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, W < 600 ? 1.75 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const vf = MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
    const dist = Math.max(1.8 / Math.tan(hf), 0.98 / Math.tan(vf));
    const dir = new Vector3(0, 0.36, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target); camera.updateProjectionMatrix();
    dirtyFrame = true;
  }

  // ---------- взаимодействие ----------
  let split = 0.5, rotY = -0.35, velY = 0, tilt = 0, lastInteract = -1e9, hinted = false;
  const markInteract = () => { lastInteract = performance.now(); if (!hinted) { hinted = true; root.classList.add('is-touched'); } };
  const setSplit = (p, user) => {
    split = MathUtils.clamp(p, 0.03, 0.97);
    divider.style.setProperty('--p', (split * 100).toFixed(2) + '%');
    handle.setAttribute('aria-valuenow', Math.round(split * 100));
    root.classList.toggle('is-before-small', split < 0.18);
    root.classList.toggle('is-after-small', split > 0.82);
    if (user) markInteract();
    dirtyFrame = true;
  };

  let dragSplit = false;
  const splitFrom = (e) => { const r = root.getBoundingClientRect(); setSplit((e.clientX - r.left) / r.width, true); };
  divider.addEventListener('pointerdown', (e) => { dragSplit = true; try { divider.setPointerCapture(e.pointerId); } catch (_) {} splitFrom(e); e.preventDefault(); });
  divider.addEventListener('pointermove', (e) => { if (dragSplit) splitFrom(e); });
  const endSplit = () => { dragSplit = false; };
  divider.addEventListener('pointerup', endSplit); divider.addEventListener('pointercancel', endSplit);
  handle.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.04;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setSplit(split - step, true); e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setSplit(split + step, true); e.preventDefault(); }
    if (e.key === 'Home') { setSplit(0, true); e.preventDefault(); }
    if (e.key === 'End') { setSplit(1, true); e.preventDefault(); }
  });

  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    const now = performance.now();
    drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: now, t: now, id: e.pointerId, touch: e.pointerType !== 'mouse' };
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    root.classList.add('is-grabbing'); markInteract();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(8, now - drag.t);
    const k = 5.2 / W;
    rotY += dx * k; velY = (dx * k) / dt * 16;
    if (!drag.touch) tilt = MathUtils.clamp(tilt + dy * 0.004, -0.22, 0.3);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now; markInteract(); dirtyFrame = true;
  });
  const endDrag = (e) => {
    // короткий тап без движения — переносим ползунок в эту точку
    if (drag && e && e.type === 'pointerup' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6 && performance.now() - drag.t0 < 350) { velY = 0; splitFrom(e); }
    drag = null; root.classList.remove('is-grabbing');
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

  // ---------- цикл отрисовки ----------
  let visible = false, inView = false, raf = 0, introStart = 0, loaded = false;
  const t0 = performance.now();
  function frame(now) {
    raf = 0;
    const t = (now - t0) / 1000, idle = now - lastInteract > 3500;
    if (!drag) {
      if (Math.abs(velY) > 0.0004) { rotY += velY; velY *= 0.93; dirtyFrame = true; } else velY = 0;
      if (idle && !reduce) {
        const full = Math.PI * 2, home = Math.round((rotY + 0.35) / full) * full - 0.35;
        const sway = home + Math.sin(t * 0.45) * 0.32;
        rotY += (sway - rotY) * 0.025; tilt += (0 - tilt) * 0.04; dirtyFrame = true;
      }
    }
    if (introStart && !hinted && !reduce && now > introStart) {
      const k = (now - introStart) / 2400;
      if (k < 1) setSplit(0.5 + Math.sin(k * Math.PI * 2) * 0.2 * (1 - k * 0.3), false);
      else if (k < 1.05) setSplit(0.5, false);
    }
    if (!reduce) {
      for (const s of stars) { const v = 0.5 + 0.5 * Math.sin(t * s.userData.sp + s.userData.ph); s.scale.setScalar(s.userData.base * (0.35 + v)); }
      const a = dust.geometry.attributes.position; for (let i = 0; i < dustN; i++) { let y = a.getY(i) + 0.0016; if (y > 1.7) y = 0.2; a.setY(i, y); } a.needsUpdate = true;
      dirtyFrame = true;
    }
    pivot.rotation.y = rotY; pivot.rotation.x = tilt * 0.6; stage.rotation.x = tilt * 0.6;
    if (dirtyFrame) render();
    if (visible && (!reduce || velY !== 0 || drag)) raf = requestAnimationFrame(frame);
  }
  function render() {
    dirtyFrame = false;
    const x = Math.round(W * split);
    pivot.rotation.y = rotY;
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, W, H);
    groupDirty.visible = true; groupClean.visible = false;
    renderer.setScissor(0, 0, x, H); renderer.render(scene, camera);
    groupDirty.visible = false; groupClean.visible = true;
    renderer.setScissor(x, 0, W - x, H); renderer.render(scene, camera);
    renderer.setScissorTest(false);
  }
  const kick = () => { if (!raf && visible && loaded) raf = requestAnimationFrame(frame); };
  ['pointerdown', 'pointermove', 'keydown'].forEach((ev) => root.addEventListener(ev, kick));
  new ResizeObserver(() => { resize(); if (loaded) render(); }).observe(root);
  new IntersectionObserver((en) => {
    inView = en[0].isIntersecting; visible = inView && !document.hidden;
    if (visible && loaded && !introStart) introStart = performance.now() + 900;
    kick();
  }, { threshold: 0.15 }).observe(root);
  document.addEventListener('visibilitychange', () => { visible = inView && !document.hidden; kick(); });

  // ---------- загрузка модели ----------
  const base = modelUrl.replace(/models\/[^/]+$/, 'img/sofa/');
  const tl = new TextureLoader();
  const loadTex = (n, srgb) => tl.loadAsync(base + n).then((t) => { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = SRGBColorSpace; return t; });
  let tex;
  return Promise.all([new GLTFLoader().loadAsync(modelUrl), loadTex('leather.jpg'), loadTex('grime.jpg')]).then(([gltf, leather, grime]) => {
    tex = { leather, grime };
    const src = gltf.scene;
    // масштаб: ширина дивана 2.45, ставим на подиум по центру
    const box = new Box3().setFromObject(src), size = box.getSize(new Vector3()), c = box.getCenter(new Vector3());
    const s = 2.45 / size.x;
    src.scale.setScalar(s);
    src.position.set(-c.x * s, F - box.min.y * s, -c.z * s);
    const H3 = size.y * s, D3 = size.z * s;
    shadow.scale.set(1, (D3 + 0.5) / 1.5, 1);

    const dirtyModel = src.clone(true);
    const cacheD = new Map(), cacheC = new Map();
    const swap = (model, cache, dirty) => model.traverse((o) => {
      if (!o.isMesh) return;
      if (!cache.has(o.material)) cache.set(o.material, texturize(o.material, dirty, tex));
      o.material = cache.get(o.material);
    });
    swap(dirtyModel, cacheD, true); swap(src, cacheC, false);
    groupClean.add(src); groupDirty.add(dirtyModel);

    // искорки чистоты над чистой стороной
    const starMat = new SpriteMaterial({ map: starTexture(), color: 0xf3e6ff, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    const sr = rng(5), top = F + H3, seat = F + H3 * 0.5;
    const spots = [[-0.8, seat, D3 * 0.5], [0.35, seat, D3 * 0.52], [0.95, top * 0.92, 0], [-0.3, top, -D3 * 0.25], [1.2, F + H3 * 0.75, D3 * 0.5], [-1.22, F + H3 * 0.8, D3 * 0.5], [0.7, seat + 0.05, D3 * 0.5]];
    for (const p of spots) { const sp = new Sprite(starMat); sp.position.fromArray(p); sp.userData = { base: 0.06 + sr() * 0.05, ph: sr() * 6.28, sp: 1.2 + sr() * 1.4 }; sp.scale.setScalar(sp.userData.base * 0.9); groupClean.add(sp); stars.push(sp); }

    loaded = true;
    resize(); setSplit(0.5, false); render();
    root.classList.add('is-ready');
    if (visible && !introStart) introStart = performance.now() + 900;
    kick();
  }).catch((err) => { console.error(err); root.classList.add('is-fallback'); });
}
