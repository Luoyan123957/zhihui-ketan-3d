import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createRendererAndControls(container, options = {}) {
  const {
    cameraPos = [0, 3.2, 6.8],
    targetPos = [0, 1.2, 0],
    bgColor = 0xf1f6fb,
    fov = 44,
    minDistance = 2.4,
    maxDistance = 18,
    maxPolarAngle = Math.PI * 0.49
  } = options;

  const width = Math.max(container.clientWidth || 800, 320);
  const height = Math.max(container.clientHeight || 520, 280);

  const scene = new THREE.Scene();
  if (bgColor !== null) {
    scene.background = new THREE.Color(bgColor);
  }

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.08, 180);
  camera.position.set(...cameraPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...targetPos);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  if (maxPolarAngle) {
    controls.maxPolarAngle = maxPolarAngle;
  }
  controls.update();

  const resize = () => {
    const w = Math.max(container.clientWidth || 800, 320);
    const h = Math.max(container.clientHeight || 520, 280);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
  }
  window.addEventListener('resize', resize);

  const defaultCam = [...cameraPos];
  const defaultTarget = [...targetPos];

  function resetCamera() {
    camera.position.set(...defaultCam);
    controls.target.set(...defaultTarget);
    controls.update();
  }

  function destroyResize() {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', resize);
  }

  return { scene, camera, renderer, controls, resetCamera, destroyResize };
}

export function setupStudioLighting(scene, options = {}) {
  const {
    ambientColor = 0xffffff,
    ambientIntensity = 0.55,
    hemiSky = 0xeaf4ff,
    hemiGround = 0xcbd5e1,
    hemiIntensity = 0.65,
    keyPos = [5.5, 9.5, 6.5],
    keyIntensity = 1.55,
    rimPos = [-5.5, 4.5, -5.0],
    rimIntensity = 0.55
  } = options;

  const ambient = new THREE.AmbientLight(ambientColor, ambientIntensity);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiIntensity);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffcf5, keyIntensity);
  keyLight.position.set(...keyPos);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc7e0ff, rimIntensity);
  rimLight.position.set(...rimPos);
  scene.add(rimLight);

  return { ambient, hemi, keyLight, rimLight };
}

export function createWoodTexture(baseHex = '#d6a66e', grainHex = '#b37e45') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 95; i++) {
    const y = (i / 95) * 512;
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.14 + (i % 5) * 0.03;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + ((i % 7) - 3) * 3, 340, y - ((i % 5) - 2) * 3, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRulerTexture(maxCm = 65) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fefce8';
  ctx.fillRect(0, 0, 256, 1024);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 1020);

  const topPad = 36;
  const bottomPad = 36;
  const span = 1024 - topPad - bottomPad;

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let cm = 0; cm <= maxCm; cm++) {
    const y = topPad + (cm / maxCm) * span;
    const isTen = cm % 10 === 0;
    const isFive = cm % 5 === 0;
    const tickLen = isTen ? 72 : isFive ? 48 : 26;

    ctx.strokeStyle = isTen ? '#0f172a' : '#475569';
    ctx.lineWidth = isTen ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(tickLen, y);
    ctx.stroke();

    if (isTen || cm === maxCm) {
      ctx.fillText(`${cm} cm`, 234, y);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBatteryTexture(label = '1.5V 科学专用干电池') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.28, '#1e293b');
  grad.addColorStop(0.28, '#f59e0b');
  grad.addColorStop(0.88, '#fbbf24');
  grad.addColorStop(0.88, '#e2e8f0');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('+', 46, 140);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
  ctx.fillText(label, 165, 118);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#78350f';
  ctx.fillText('NO.1 BATTERY · SAFE DC', 165, 165);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBoardPlaqueTexture(title = '简易电路实验板', sub = '2022课标·电与能量') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 36px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 76);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '24px "Microsoft YaHei", sans-serif';
  ctx.fillText(sub, 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEarthSurfaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const seaGrad = ctx.createLinearGradient(0, 0, 0, 512);
  seaGrad.addColorStop(0, '#0ea5e9');
  seaGrad.addColorStop(0.5, '#0369a1');
  seaGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // 绘制几块高辨识度的大陆轮廓（绿色植被 + 棕黄山脉高原）
  const continents = [
    [[140, 130], [240, 110], [295, 165], [260, 235], [190, 230], [150, 185]],
    [[235, 255], [295, 275], [320, 345], [275, 425], [240, 390], [220, 315]],
    [[450, 115], [560, 105], [645, 140], [630, 195], [530, 200], [465, 175]],
    [[465, 210], [565, 215], [600, 290], [555, 385], [495, 370], [460, 285]],
    [[610, 125], [820, 110], [885, 185], [840, 270], [745, 285], [645, 235]],
    [[780, 315], [875, 310], [900, 375], [835, 405], [775, 370]]
  ];

  continents.forEach((poly, idx) => {
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = idx % 2 === 0 ? '#22c55e' : '#16a34a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#a3e635';
    ctx.stroke();

    // 内部高原斑块
    ctx.beginPath();
    poly.forEach(([x, y], i) => {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
      const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      const nx = cx + (x - cx) * 0.45;
      const ny = cy + (y - cy) * 0.45;
      if (i === 0) ctx.moveTo(nx, ny);
      else ctx.lineTo(nx, ny);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(202, 138, 4, 0.52)';
    ctx.fill();
  });

  // 南北极冰盖
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillRect(0, 476, 1024, 36);

  // 轻柔经纬线与云带
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMantleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(0.45, '#f97316');
  grad.addColorStop(0.85, '#dc2626');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc((i * 83) % 512, (i * 131) % 512, 10 + (i % 18), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowTexture(innerColor = 'rgba(254, 240, 138, 1)', outerColor = 'rgba(251, 191, 36, 0)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, innerColor.replace('1)', '0.45)'));
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeSceneResources(scene, renderer) {
  scene.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        if (m.emissiveMap) m.emissiveMap.dispose();
        m.dispose();
      }
    }
  });
  renderer.dispose();
}

// Keep orbit drags separate from clicks, and ignore meshes in hidden groups.
export function bindScenePicking(canvas, camera, getTargets, onClick, dragTarget, onDrag) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down;
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(getTargets(), true).find(({ object }) => {
      for (let node = object; node; node = node.parent) {
        if (!node.visible) return false;
      }
      return true;
    })?.object;
  }
  function start(event) {
    if (event.button !== 0) return;
    const hit = pick(event);
    down = { id: event.pointerId, x: event.clientX, y: event.clientY, hit, moved: false };
    if (hit && hit === dragTarget) {
      down.startRay = raycaster.ray.clone();
      canvas.setPointerCapture(event.pointerId);
      event.stopImmediatePropagation();
    }
  }
  function move(event) {
    if (down?.id === event.pointerId && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) {
      down.moved = true;
    }
    if (down?.hit && down.hit === dragTarget && down.moved) {
      canvas.style.cursor = 'grabbing';
      pick(event);
      onDrag(raycaster.ray, down.startRay);
      return;
    }
    const hit = pick(event);
    canvas.style.cursor = hit ? (hit === dragTarget ? 'grab' : 'pointer') : '';
  }
  function end(event) {
    if (down?.id === event.pointerId && down.hit && !down.moved && event.type === 'pointerup') {
      onClick(down.hit, event);
    }
    down = undefined;
    move(event);
  }
  function leave() { canvas.style.cursor = ''; }
  canvas.addEventListener('pointerdown', start, true);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', leave);
  return () => {
    canvas.removeEventListener('pointerdown', start, true);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', end);
    canvas.removeEventListener('pointercancel', end);
    canvas.removeEventListener('pointerleave', leave);
  };
}
