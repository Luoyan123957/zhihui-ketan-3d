import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const easeInOutCubic = (t) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

export function focusCamera(camera, controls, targetPosArr, lookAtArr, durationMs = 700) {
  const from = camera.position.clone();
  const fromTarget = controls.target.clone();
  const to = new THREE.Vector3(...targetPosArr);
  const toTarget = new THREE.Vector3(...lookAtArr);
  const start = performance.now();
  let frame;
  let resolve;
  const finished = new Promise((done) => { resolve = done; });
  const cancel = () => finish(false);
  function finish(arrived) {
    cancelAnimationFrame(frame);
    controls.removeEventListener('start', cancel);
    resolve(arrived);
  }
  function step(now) {
    const progress = durationMs > 0 ? THREE.MathUtils.clamp((now - start) / durationMs, 0, 1) : 1;
    const t = easeInOutCubic(progress);
    camera.position.lerpVectors(from, to, t);
    controls.target.lerpVectors(fromTarget, toTarget, t);
    controls.update();
    if (progress === 1) finish(true);
    else frame = requestAnimationFrame(step);
  }
  controls.addEventListener('start', cancel);
  if (durationMs > 0) frame = requestAnimationFrame(step);
  else step(start);
  return { finished, cancel };
}

// Scene modules keep their controls and measurements, while the studio owns the WebGL lifecycle.
export function createExperimentStudio(container, options = {}) {
  const {
    cameraPos = [0, 3.2, 6.8],
    targetPos = [0, 1.2, 0],
    initialView,
    lighting = 'daylight',
    fov = 44,
    minDistance = 1.1,
    maxDistance = 18,
    maxPolarAngle = lighting === 'space' ? Math.PI : Math.PI * 0.49
  } = options;

  const width = Math.max(container.clientWidth || 800, 320);
  const height = Math.max(container.clientHeight || 520, 280);

  const scene = new THREE.Scene();
  const lights = setupStudioLighting(scene, lighting);

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.08, 180);
  camera.position.set(...(initialView?.position ?? cameraPos));

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...(initialView?.target ?? targetPos));
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.maxPolarAngle = maxPolarAngle;
  if (lighting !== 'space') controls.addEventListener('change', () => {
    const lift = 0.08 - camera.position.y;
    if (lift > 0) {
      camera.position.y += lift;
      controls.target.y += lift;
    }
  });
  controls.update();

  const resize = () => {
    const w = Math.max(container.clientWidth || 800, 320);
    const h = Math.max(container.clientHeight || 520, 280);
    camera.aspect = w / h;
    camera.fov = fov;
    camera.clearViewOffset();
    if (w <= 640 && w < h && container.closest('.whiteboard-mode')) {
      // Keep the full bench in frame and lift it away from the touch controls.
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 1.16 / camera.aspect));
      camera.setViewOffset(w, h, 0, h * 0.08, w, h);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  resize();
  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(container);
  window.addEventListener('resize', resize);

  const defaultCam = [...cameraPos];
  const defaultTarget = [...targetPos];

  let cameraMove;
  function moveCamera(targetPosArr, lookAtArr, durationMs = 700) {
    cameraMove?.cancel();
    cameraMove = focusCamera(camera, controls, targetPosArr, lookAtArr, durationMs);
    return cameraMove.finished;
  }

  function resetCamera(animate = true) {
    return moveCamera(defaultCam, defaultTarget, animate ? 600 : 0);
  }

  function start(update) {
    renderer.setAnimationLoop((now) => {
      controls.update();
      update(now);
      renderer.render(scene, camera);
    });
  }

  function captureSnapshot() {
    if (disposed || renderer.getContext().isContextLost()) return '';
    const { x: width, y: height } = renderer.getSize(new THREE.Vector2());
    const pixelRatio = renderer.getPixelRatio();
    const { aspect, fov: oldFov } = camera;
    const view = camera.view?.enabled ? { ...camera.view } : null;
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(1920, 1080, false);
      camera.clearViewOffset();
      camera.aspect = 16 / 9;
      camera.fov = fov;
      if (aspect > camera.aspect) {
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect / camera.aspect));
      }
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    } finally {
      camera.aspect = aspect;
      camera.fov = oldFov;
      if (view) camera.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(pixelRatio);
      renderer.render(scene, camera);
    }
  }

  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    cameraMove?.cancel();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    controls.dispose();
    disposeSceneResources(scene, renderer);
    renderer.domElement.remove();
  }

  return {
    scene, camera, renderer, controls, lights, start, captureSnapshot, dispose,
    focusCamera: moveCamera, resetCamera, cancelCamera: () => cameraMove?.cancel(),
    getCameraView: () => ({ position: camera.position.toArray(), target: controls.target.toArray() })
  };
}

export function createLabTable(parent, { width = 8, depth = 5, height = 0.24, top = 0, material } = {}) {
  const table = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material ??
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 }));
  table.name = 'lab-table';
  table.position.y = top - height / 2;
  table.castShadow = table.receiveShadow = true;
  parent.add(table);
  return table;
}

export function formatHudMetrics(...metrics) {
  return metrics.map(([value, unit = '', digits = 0]) => value.toFixed(digits) + unit).join(' · ');
}

export function createBadgeSprite(text, { bg = '#731b28', border = '#fb7185', textColor = '#fff', scale = 1.42 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.shadowColor = border;
  ctx.shadowBlur = 14;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(13, 17, 486, 94, 22);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.font = 'bold 37px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (ctx.measureText(text).width <= 640) {
    ctx.fillText(text, 256, 65, 456);
  } else {
    const characters = Array.from(text);
    const at = characters.findIndex((char, i) => i > characters.length / 3 && i < characters.length * 2 / 3 && /[，：+]/.test(char));
    const split = at >= 0 ? at + 1 : Math.ceil(characters.length / 2);
    ctx.fillText(characters.slice(0, split).join(''), 256, 45, 456);
    ctx.fillText(characters.slice(split).join(''), 256, 84, 456);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, toneMapped: false }));
  sprite.scale.set(scale, scale / 4, 1);
  sprite.renderOrder = 999;
  sprite.name = text;
  return sprite;
}

export function createPrincipleLayer(parent, markers = [], guides = []) {
  const group = new THREE.Group();
  group.name = 'principle-annotations';
  const paint = new THREE.LineDashedMaterial({ color: 0x19d9f1, dashSize: 0.105, gapSize: 0.052, depthTest: false, toneMapped: false });
  function line(points) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map((point) => new THREE.Vector3(...point)));
    const guide = new THREE.Line(geometry, paint);
    guide.computeLineDistances();
    guide.renderOrder = 997;
    group.add(guide);
  }
  guides.forEach(line);
  for (const [text, anchor, label, scale = 1.12] of markers) {
    const badge = createBadgeSprite(text, { bg: '#102c48', border: '#22d3ee', scale });
    badge.name = text;
    badge.position.set(...label);
    group.add(badge);
    line([anchor, label]);
  }
  parent.add(group);
  return group;
}

export function createPulseRing(radius, color) {
  const ring = new THREE.Group();
  for (const [inner, outer] of [[0.82, 0.91], [0.98, 1.045]]) {
    const geometry = new THREE.RingGeometry(radius * inner, radius * outer, 48);
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    ring.add(new THREE.Mesh(geometry, material));
  }
  ring.updatePulse = (timeSec) => {
    const wave = 0.5 + 0.5 * Math.sin(timeSec * 6);
    ring.scale.setScalar(1 + wave * 0.16);
    ring.children[0].material.opacity = 0.68 + wave * 0.3;
    ring.children[1].material.opacity = 0.24 + wave * 0.36;
  };
  return ring;
}

export function createHighlightMarker(radius, color) {
  const marker = createPulseRing(radius, color);
  marker.children.forEach((mesh) => {
    mesh.material.depthTest = false;
    mesh.renderOrder = 998;
  });
  return marker;
}

export function createFaultVisuals(rig, shots, onViewChange, successText = '✅ 已修正！') {
  const { scene, camera, controls } = rig;
  const ring = createHighlightMarker(1, 0xfb3c52);
  const success = createBadgeSprite(successText, { bg: '#065536', border: '#4ade80' });
  const badges = new Map();
  const point = new THREE.Vector3();
  const delta = new THREE.Vector3();
  let selected, badge, move, close = false, holdUntil = 0, followAfter = Infinity;
  scene.add(ring, success);
  ring.name = 'fault-focus-ring';
  ring.visible = success.visible = false;

  function select(fault, repaired = false) {
    if (badge) badge.visible = false;
    selected = shots[fault];
    holdUntil = repaired ? performance.now() + 1500 : 0;
    ring.visible = Boolean(selected);
    if (!selected) return;
    if (!repaired && !badges.has(fault)) {
      const sprite = createBadgeSprite(selected.label, { scale: selected.scale });
      badges.set(fault, sprite);
      scene.add(sprite);
    }
    badge = repaired ? success : badges.get(fault);
    badge.visible = true;
    ring.children.forEach((item) => item.material.color.setHex(repaired ? 0x36f29a : 0xfb3c52));
  }

  function updatePoint() {
    if (typeof selected.point === 'function') point.copy(selected.point());
    else point.fromArray(selected.point);
  }

  function focusFault(faultId) {
    if (!selected || (faultId !== undefined && shots[faultId] !== selected)) return Promise.resolve(false);
    if (close && move) return move;
    close = true;
    followAfter = performance.now() + 700;
    updatePoint();
    const { view, aim = 0 } = selected;
    const lookAt = selected.lookAt ?? [point.x, point.y + aim, point.z];
    move = rig.focusCamera(lookAt.map((value, axis) => value + view[axis]), lookAt);
    onViewChange?.(true);
    return move;
  }

  function resetCamera(animate = true) {
    handOff();
    return rig.resetCamera(animate);
  }
  const handOff = () => {
    if (close) onViewChange?.(false);
    close = false;
    move = null;
  };
  controls.addEventListener('start', handOff);

  function apply(cmd, before, after) {
    if (cmd.revealVisuals === false) {
      select();
      rig.cancelCamera();
      handOff();
      return;
    }
    if (cmd.revealVisuals === true && shots[after]) {
      if (selected !== shots[after] || holdUntil) { select(after); handOff(); }
      focusFault();
    } else if (cmd.revealVisuals === true && shots[before]) {
      select(before, true);
    } else if (before !== after) {
      select();
      rig.cancelCamera();
      handOff();
    }
  }

  function update(now) {
    if (!selected) return;
    if (holdUntil && now >= holdUntil) {
      holdUntil = 0;
      ring.visible = badge.visible = false;
      if (close) resetCamera();
      return;
    }
    updatePoint();
    if (close && selected.follow && performance.now() >= followAfter) {
      delta.copy(point);
      delta.y += selected.aim ?? 0;
      delta.sub(controls.target).multiplyScalar(0.28);
      camera.position.add(delta);
      controls.target.add(delta);
    }
    ring.position.copy(point);
    ring.quaternion.copy(camera.quaternion);
    ring.updatePulse(now / 1000);
    ring.scale.multiplyScalar(selected.radius);
    badge.position.copy(point);
    badge.position.y += selected.badgeY ?? 0.46;
  }

  return {
    apply, update, resetCamera, focusFault,
    isFocused: () => close,
    dispose() { controls.removeEventListener('start', handOff); }
  };
}

function setupStudioLighting(scene, lighting) {
  if (lighting === 'space') {
    scene.background = new THREE.Color(0x060b18);
    const starPos = new Float32Array(1200 * 3);
    for (let i = 0; i < starPos.length; i += 3) {
      const radius = 24 + Math.random() * 45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i] = radius * Math.sin(phi) * Math.cos(theta);
      starPos[i + 1] = radius * Math.cos(phi);
      starPos[i + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const stars = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.14, transparent: true, opacity: 0.88 })));
  } else {
    const backdrop = document.createElement('canvas');
    backdrop.width = 32;
    backdrop.height = 256;
    const context = backdrop.getContext('2d');
    const gradient = context.createLinearGradient(0, 0, 0, backdrop.height);
    const dark = lighting === 'darklab';
    gradient.addColorStop(0, dark ? '#0d1728' : '#f8fbff');
    gradient.addColorStop(1, dark ? '#26384d' : '#cfdeed');
    context.fillStyle = gradient;
    context.fillRect(0, 0, backdrop.width, backdrop.height);
    scene.background = new THREE.CanvasTexture(backdrop);
    scene.background.colorSpace = THREE.SRGBColorSpace;
    if (!dark) {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.32;
      floor.receiveShadow = true;
      scene.add(floor);
    }
  }

  const {
    ambientIntensity = 0.55,
    hemiSky = 0xeaf4ff,
    hemiGround = 0xcbd5e1,
    hemiIntensity = 0.65,
    keyPos = [5.5, 9.5, 6.5],
    keyIntensity = 1.55,
    rimPos = [-5.5, 4.5, -5.0],
    rimIntensity = 0.55
  } = {
    daylight: { keyIntensity: 1.9 },
    darklab: { ambientIntensity: 0.38, hemiIntensity: 0.48, keyIntensity: 1.95, rimIntensity: 0.85 },
    space: { ambientIntensity: 0.65, hemiSky: 0xbae6fd, hemiGround: 0x1e293b, hemiIntensity: 0.55, keyPos: [6, 5, 7], keyIntensity: 1.7 }
  }[lighting] ?? {};

  const ambient = new THREE.AmbientLight(0xffffff, ambientIntensity);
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
  grad.addColorStop(0, '#f59e0b');
  grad.addColorStop(0.55, '#fff1af');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#124eae';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#b91c2f';
  ctx.fillRect(0, 192, 512, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 65px sans-serif';
  ctx.textAlign = 'center';
  for (const x of [64, 192, 320, 448]) {
    ctx.fillText('−', x, 54);
    ctx.fillText('+', x, 247);
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 29px "Microsoft YaHei", sans-serif';
  ctx.fillText(label, 128, 140, 230);
  ctx.fillText(label, 384, 140, 230);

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
  const resources = new Set();
  if (scene.background?.isTexture) resources.add(scene.background);
  scene.traverse((obj) => {
    if (obj.geometry) resources.add(obj.geometry);
    if (obj.shadow) resources.add(obj.shadow);
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (resources.has(m)) continue;
        resources.add(m);
        for (const value of Object.values(m)) {
          if (value?.isTexture) resources.add(value);
        }
      }
    }
  });
  for (const resource of resources) resource.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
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
