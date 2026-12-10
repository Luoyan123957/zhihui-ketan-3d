export const THREE_IMPORTMAP_HTML = `<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
  }
}
</script>`;

export const SOLAR_SYSTEM_SANDBOX_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>太阳系大家庭 3D 公转演示仪</title>
  ${THREE_IMPORTMAP_HTML}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #070b18; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; color: #f1f5f9; }
    #stage { width: 100%; height: 100%; position: relative; }
    .hud-top {
      position: absolute; top: 14px; left: 16px; right: 16px;
      display: flex; justify-content: space-between; align-items: flex-start; pointer-events: none; gap: 12px;
    }
    .badge-title {
      background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(56, 189, 248, 0.35);
      backdrop-filter: blur(8px); padding: 10px 14px; border-radius: 12px; pointer-events: auto;
    }
    .badge-title h2 { font-size: 15px; color: #7dd3fc; margin-bottom: 3px; }
    .badge-title p { font-size: 12px; color: #cbd5e1; }
    .planet-card {
      width: 260px; background: rgba(15, 23, 42, 0.88); border: 1px solid rgba(56, 189, 248, 0.45);
      backdrop-filter: blur(10px); border-radius: 14px; padding: 12px 14px; pointer-events: auto;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    }
    .planet-card .tag { display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 999px; background: rgba(56, 189, 248, 0.2); color: #7dd3fc; margin-bottom: 6px; }
    .planet-card h3 { font-size: 16px; margin-bottom: 6px; color: #fff; }
    .planet-card p { font-size: 12px; line-height: 1.55; color: #cbd5e1; margin-bottom: 8px; }
    .planet-card .meta { font-size: 11px; color: #94a3b8; border-top: 1px solid rgba(148, 163, 184, 0.2); padding-top: 7px; }
    .controls-bar {
      position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%);
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
      background: rgba(15, 23, 42, 0.84); border: 1px solid rgba(148, 163, 184, 0.28);
      backdrop-filter: blur(10px); padding: 10px 16px; border-radius: 14px;
    }
    .controls-bar { width: max-content; max-width: calc(100% - 24px); justify-content: center; }
    [hidden] { display: none !important; }
    #phaseDisk { display: block; margin: 8px auto; width: 76px; height: 76px; }
    .controls-bar label { font-size: 12px; color: #e2e8f0; display: flex; align-items: center; gap: 8px; }
    input[type="range"] { width: 130px; accent-color: #38bdf8; cursor: pointer; }
    button {
      border: 1px solid rgba(56, 189, 248, 0.45); background: rgba(30, 58, 138, 0.65); color: #f8fafc;
      padding: 6px 12px; border-radius: 8px; font-size: 12px; cursor: pointer; transition: 0.15s;
    }
    button:hover { background: rgba(37, 99, 235, 0.85); }
    button.secondary { border-color: rgba(148, 163, 184, 0.4); background: rgba(30, 41, 59, 0.85); }
  </style>
</head>
<body data-model="planets">
  <div id="stage"></div>
  <div class="hud-top">
    <div class="badge-title">
      <h2 id="modelTitle">太阳系大家庭 3D 公转演示仪（教科版六下·宇宙）</h2>
      <p id="modelHint">左键旋转视角 · 滚轮缩放 · 点击太阳或任意行星查看科普卡</p>
    </div>
    <div class="planet-card" id="planetCard">
      <span class="tag" id="cardTag">太阳系中心恒星</span>
      <h3 id="cardName">太阳 (Sun)</h3>
      <p id="cardDesc">太阳是太阳系唯一发光发热的恒星，质量占太阳系总质量的 99.86%，引力牵引着八颗行星沿椭圆轨道公转。</p>
      <canvas id="phaseDisk" width="96" height="96" aria-label="从地球看月球的受光面" hidden></canvas>
      <div class="meta" id="cardMeta">直径约 139 万千米 · 表面温度约 5500°C</div>
    </div>
  </div>
  <div class="controls-bar">
    <label id="moonControl" hidden>月球轨道位置 <input id="moonAngle" type="range" min="0" max="360" value="40" /> <span id="moonVal">40°</span></label>
    <label id="orbitSpeed">公转速度 <input id="speedSlider" type="range" min="0" max="4" step="0.1" value="1" /> <span id="speedVal">1.0x</span></label>
    <button id="togglePauseBtn">⏸ 暂停公转</button>
    <button id="resetViewBtn" class="secondary">🔄 重置全景</button>
    <button id="recordPlanetBtn">📝 记入实验表</button>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

    const stage = document.getElementById('stage');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a17);

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 500);
    camera.position.set(0, 26, 42);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    stage.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.5;
    controls.maxDistance = 120;

    scene.add(new THREE.AmbientLight(0x94a3b8, 0.55));
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.45));
    const sunLight = new THREE.PointLight(0xfff4d6, 3.2, 160, 0.4);
    scene.add(sunLight);

    // 星空粒子
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 90 + Math.random() * 140;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.45, transparent: true, opacity: 0.85 })));

    function makePlanetTexture(baseHex, stripeHex, hasSpots) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = stripeHex;
      for (let y = 8; y < 128; y += 16) {
        ctx.globalAlpha = 0.35;
        ctx.fillRect(0, y, 256, 6 + (y % 5));
      }
      if (hasSpots) {
        ctx.globalAlpha = 0.45;
        for (let i = 0; i < 18; i++) {
          ctx.beginPath();
          ctx.arc((i * 47) % 256, (i * 29) % 128, 4 + (i % 6), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    const PLANET_SPECS = [
      { key: 'sun', name: '太阳 (Sun)', tag: '太阳系中心恒星', radius: 2.9, distance: 0, speed: 0, base: '#fbbf24', stripe: '#f97316', desc: '太阳是太阳系唯一发光发热的恒星，用强大引力把八颗行星聚拢在太阳系大家庭中。', meta: '位置：中心 · 表面温度约 5500°C' },
      { key: 'mercury', name: '水星 (Mercury)', tag: '第 1 颗 · 岩质行星', radius: 0.42, distance: 5.2, speed: 1.9, base: '#94a3b8', stripe: '#64748b', desc: '离太阳最近、体积最小的行星，几乎没有大气层，昼夜温差极大，公转速度最快。', meta: '距日约 0.39 AU · 公转周期 88 天' },
      { key: 'venus', name: '金星 (Venus)', tag: '第 2 颗 · 岩质行星', radius: 0.68, distance: 7.4, speed: 1.35, base: '#fcd34d', stripe: '#d97706', desc: '夜空中除月亮外最亮的行星，被浓密二氧化碳云层包裹，产生强烈温室效应。', meta: '距日约 0.72 AU · 公转周期 225 天' },
      { key: 'earth', name: '地球 (Earth)', tag: '第 3 颗 · 岩质行星', radius: 0.74, distance: 10.2, speed: 1.0, base: '#2563eb', stripe: '#22c55e', desc: '目前已知唯一孕育生命的天体，表面约 71% 被液态海洋覆盖，拥有适宜大气与温度。', meta: '距日约 1.00 AU · 公转周期 365 天' },
      { key: 'mars', name: '火星 (Mars)', tag: '第 4 颗 · 岩质行星', radius: 0.56, distance: 13.0, speed: 0.76, base: '#ef4444', stripe: '#9a3412', desc: '表面富含氧化铁而呈现橘红色，有稀薄大气、极地冰盖和太阳系最高火山奥林匹斯山。', meta: '距日约 1.52 AU · 公转周期 687 天' },
      { key: 'jupiter', name: '木星 (Jupiter)', tag: '第 5 颗 · 气态巨行星', radius: 1.65, distance: 17.5, speed: 0.46, base: '#fdba74', stripe: '#b45309', desc: '太阳系体积和质量最大的行星，表面有明显条纹云带与大红斑风暴，自转非常快。', meta: '距日约 5.20 AU · 公转周期 11.9 年' },
      { key: 'saturn', name: '土星 (Saturn)', tag: '第 6 颗 · 气态巨行星', radius: 1.38, distance: 22.8, speed: 0.34, ring: true, base: '#fde68a', stripe: '#ca8a04', desc: '以绚丽明亮的冰岩碎块光环闻名，密度甚至比水还小。', meta: '距日约 9.58 AU · 公转周期 29.5 年' },
      { key: 'uranus', name: '天王星 (Uranus)', tag: '第 7 颗 · 冰巨星', radius: 1.0, distance: 27.6, speed: 0.24, base: '#67e8f9', stripe: '#0891b2', desc: '呈淡青色，最大特点是“躺着自转”（自转轴倾角接近 98 度）。', meta: '距日约 19.2 AU · 公转周期 84 年' },
      { key: 'neptune', name: '海王星 (Neptune)', tag: '第 8 颗 · 冰巨星', radius: 0.96, distance: 32.0, speed: 0.18, base: '#3b82f6', stripe: '#1d4ed8', desc: '距离太阳最远的行星，呈深邃海蓝色，拥有太阳系最强烈的超音速风暴。', meta: '距日约 30.1 AU · 公转周期 165 年' }
    ];

    const model = document.body.dataset.model;
    const lunar = model !== 'planets';
    const bodies = [];
    const pickables = [];
    let selectedBody = null;

    if (!lunar) PLANET_SPECS.forEach((spec, idx) => {
      if (spec.distance > 0) {
        const orbitGeo = new THREE.RingGeometry(spec.distance - 0.04, spec.distance + 0.04, 128);
        orbitGeo.rotateX(-Math.PI / 2);
        const orbitMesh = new THREE.Mesh(orbitGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
        scene.add(orbitMesh);
      }

      const pivot = new THREE.Group();
      scene.add(pivot);

      const tex = makePlanetTexture(spec.base, spec.stripe, spec.key !== 'sun');
      const mat = spec.key === 'sun'
        ? new THREE.MeshBasicMaterial({ map: tex })
        : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.08 });

      const mesh = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 32, 24), mat);
      mesh.position.x = spec.distance;
      mesh.userData.spec = spec;
      pivot.add(mesh);
      pickables.push(mesh);

      if (spec.ring) {
        const ringGeo = new THREE.RingGeometry(spec.radius * 1.35, spec.radius * 2.15, 64);
        ringGeo.rotateX(-Math.PI * 0.42);
        const ringMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.6 });
        mesh.add(new THREE.Mesh(ringGeo, ringMat));
      }

      const angle = idx * 0.85;
      bodies.push({ spec, pivot, mesh, angle });
    });

    if (!lunar) selectPlanet("sun");

    function selectPlanet(specOrKey) {
      const targetKey = typeof specOrKey === 'string' ? specOrKey : specOrKey?.key;
      const found = bodies.find((b) => b.spec.key === targetKey || b.spec.name.includes(String(specOrKey || '')));
      if (!found) return false;
      selectedBody = found;
      const s = found.spec;
      document.getElementById('cardTag').textContent = s.tag;
      document.getElementById('cardName').textContent = s.name;
      document.getElementById('cardDesc').textContent = s.desc;
      document.getElementById('cardMeta').textContent = s.meta;
      return true;
    }

    const moonSlider = document.getElementById('moonAngle');
    const phaseDisk = document.getElementById('phaseDisk');
    const moonInfo = { angle: 40, phase: '', eclipse: '' };
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.33, 36, 24), new THREE.MeshStandardMaterial({ color: 0xc6c6ce, roughness: 0.94 }));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 36, 24), new THREE.MeshBasicMaterial({ color: 0xffc65f }));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.83, 36, 24), new THREE.MeshStandardMaterial({
      map: makePlanetTexture('#2563eb', '#40a879', true), roughness: 0.76
    }));
    const umbra = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshBasicMaterial({ color: 0x25253c }));
    const orbit = new THREE.Mesh(new THREE.RingGeometry(2.23, 2.25, 80), new THREE.MeshBasicMaterial({ color: 0x5591b7, side: THREE.DoubleSide }));
    orbit.rotation.x = -Math.PI / 2;
    lamp.position.x = -8.7;
    const resetPosition = lunar ? [-2.2, 5.6, 13.8] : [0, 26, 42];
    const resetTarget = lunar ? [-2.55, 0, 0] : [0, 0, 0];

    function updateMoon(angle) {
      if (!lunar) return;
      moonInfo.angle = Math.max(0, Math.min(360, angle));
      moonSlider.value = moonInfo.angle;
      document.getElementById('moonVal').textContent = moonInfo.angle + '°';
      const theta = moonInfo.angle * Math.PI / 180;
      moon.position.set(-2.24 * Math.cos(theta), 0.195 * Math.sin(theta), 2.24 * Math.sin(theta));
      const sunDir = lamp.position.clone().sub(globe.position).normalize();
      const viewDir = moon.position.clone().sub(globe.position).normalize();
      const separation = sunDir.angleTo(viewDir);
      const fromMoon = lamp.position.clone().sub(moon.position).normalize();
      const earthDir = viewDir.clone().negate();
      const illuminated = (1 + earthDir.dot(fromMoon)) / 2;
      const phases = ['新月', '蛾眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'];
      const apparentAngle = Math.acos(THREE.MathUtils.clamp(1 - 2 * illuminated, -1, 1));
      const phaseIndex = Math.round(apparentAngle / (Math.PI / 4));
      moonInfo.phase = phases[theta <= Math.PI ? phaseIndex : (8 - phaseIndex) % 8];
      const moonSize = Math.asin(0.33 / moon.position.length());
      const sunSize = Math.asin(1.2 / lamp.position.length());
      moonInfo.eclipse = separation < moonSize - sunSize ? '模型中心观测点可见日全食'
        : separation < moonSize + sunSize ? '模型中心观测点可见日偏食' : '模型中心观测点未见日食';
      const ray = new THREE.Ray(moon.position, moon.position.clone().sub(lamp.position).normalize());
      const spot = ray.intersectSphere(new THREE.Sphere(globe.position, 0.833), new THREE.Vector3());
      umbra.visible = model === 'eclipse' && spot !== null && separation < moonSize + sunSize;
      if (umbra.visible) umbra.position.copy(spot).multiplyScalar(0.95);
      document.getElementById('cardName').textContent = model === 'eclipse' ? moonInfo.eclipse : moonInfo.phase;
      document.getElementById('cardMeta').textContent = model === 'eclipse'
        ? '日月视方向夹角：' + THREE.MathUtils.radToDeg(separation).toFixed(1) + '°'
        : '从地球看月面受光比例：' + Math.round(100 * illuminated) + '%';
      if (model === 'phase') {
        const ctx = phaseDisk.getContext('2d');
        const disk = ctx.createImageData(96, 96);
        const right = new THREE.Vector3(0, 1, 0).cross(earthDir).normalize();
        const up = earthDir.clone().cross(right);
        const xLight = right.dot(fromMoon);
        const yLight = up.dot(fromMoon);
        const zLight = earthDir.dot(fromMoon);
        for (let y = 0; y < 96; y++) {
          for (let x = 0; x < 96; x++) {
            const nx = (x - 47.5) / 46;
            const ny = (47.5 - y) / 46;
            const r2 = nx * nx + ny * ny;
            if (r2 > 1) continue;
            const lit = xLight * nx + yLight * ny + zLight * Math.sqrt(1 - r2) > 0;
            const shade = lit ? 221 + ((x * 5 + y * 3) % 18) : 39;
            const px = (96 * y + x) * 4;
            disk.data.set([shade, shade, shade + 7, 255], px);
          }
        }
        ctx.putImageData(disk, 0, 0);
      }
    }

    if (lunar) {
      scene.add(lamp, globe, moon, orbit, umbra);
      sunLight.position.copy(lamp.position);
      sunLight.intensity = 7;
      document.getElementById('moonControl').hidden = false;
      document.getElementById('orbitSpeed').hidden = true;
      document.getElementById('togglePauseBtn').hidden = true;
      document.getElementById('modelTitle').textContent = model === 'eclipse' ? '日食 · 日地月 3D 模型' : '月相变化 · 日地月 3D 模型';
      document.getElementById('modelHint').textContent = '转动视角，拖滑块改变月球位置 · 模型尺寸和距离经过简化';
      document.getElementById('cardTag').textContent = '从地球观察';
      document.getElementById('cardDesc').textContent = model === 'eclipse' ? '比较不同位置时，月球会不会遮住太阳。' : '对照月球位置和地球视角下的受光面。';
      phaseDisk.hidden = model !== 'phase';
      moonSlider.addEventListener('input', () => updateMoon(Number(moonSlider.value)));
      updateMoon(Number(moonSlider.value));
    }
    let trackedBody;
    const previousTarget = new THREE.Vector3();
    const focusPoint = new THREE.Vector3();
    function resetView() {
      trackedBody = null;
      if (!lunar) selectPlanet('sun');
      camera.position.set(...resetPosition);
      controls.target.set(...resetTarget);
      controls.update();
    }
    resetView();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    renderer.domElement.addEventListener('pointerdown', (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0 && hits[0].object.userData.spec) {
        selectPlanet(hits[0].object.userData.spec);
      }
    });

    let speedMultiplier = 1.0;
    let paused = false;
    const speedSlider = document.getElementById('speedSlider');
    const speedVal = document.getElementById('speedVal');
    const togglePauseBtn = document.getElementById('togglePauseBtn');

    speedSlider.addEventListener('input', () => {
      speedMultiplier = Number(speedSlider.value);
      speedVal.textContent = speedMultiplier.toFixed(1) + 'x';
    });

    togglePauseBtn.addEventListener('click', () => {
      paused = !paused;
      togglePauseBtn.textContent = paused ? '▶ 继续公转' : '⏸ 暂停公转';
    });

    document.getElementById('resetViewBtn').addEventListener('click', resetView);

    function recordCurrent() {
      const spec = selectedBody?.spec;
      const record = lunar ? {
        condition: '月球轨道位置 ' + moonInfo.angle + '°',
        observation: document.getElementById('cardName').textContent + ' · ' + document.getElementById('cardMeta').textContent,
        conclusion: '待多组对照后归纳'
      } : {
        condition: spec.name + ' (' + spec.tag + ')',
        observation: spec.meta,
        conclusion: '待多组对照后归纳'
      };
      window.parent.postMessage({ type: 'SANDBOX_TELEMETRY', record }, '*');
    }
    document.getElementById('recordPlanetBtn').addEventListener('click', recordCurrent);

    function applyControl(cmd) {
      if (cmd.reset) resetView();
      if (Number.isFinite(cmd.speed)) {
        speedMultiplier = Math.max(0, Math.min(4, cmd.speed));
        speedSlider.value = String(speedMultiplier);
        speedVal.textContent = speedMultiplier.toFixed(1) + 'x';
      }
      if (typeof cmd.paused === 'boolean' || cmd.togglePaused) {
        paused = cmd.togglePaused ? !paused : cmd.paused;
        togglePauseBtn.textContent = paused ? '▶ 继续公转' : '⏸ 暂停公转';
      }
      if (!lunar && cmd.focusPlanet && selectPlanet(cmd.focusPlanet)) {
        trackedBody = selectedBody;
        trackedBody.pivot.rotation.y = trackedBody.angle;
        trackedBody.mesh.getWorldPosition(previousTarget);
        const size = Math.max(2.7, trackedBody.spec.radius * 2);
        controls.target.copy(previousTarget);
        camera.position.copy(previousTarget).add(focusPoint.set(size, size * 0.66, size * 1.86));
      }
      if (Number.isFinite(cmd.moonAngle)) updateMoon(cmd.moonAngle);
      if (lunar && cmd.lunarView === 'near') {
        controls.target.set(-1.25, 0, 0.8);
        camera.position.set(-3.8, 6.1, 6.45);
      } else if (lunar && cmd.lunarView === 'ground') {
        controls.target.set(0.35, 0, 0);
        camera.position.set(3.7, 2.4, 7.7);
      }
      if (cmd.record) recordCurrent();
    }
    window.addEventListener('message', (event) => {
      if (event.source !== window.parent) return;
      if (event.data?.type === 'SANDBOX_CONTROL') {
        applyControl(event.data.command || {});
      } else if (event.data?.type === 'SOLAR_SNAPSHOT' && event.ports[0]) {
        const port = event.ports[0];
        try {
          renderer.render(scene, camera);
          port.postMessage(renderer.domElement.toDataURL('image/png'));
        } catch {
          port.postMessage('');
        } finally {
          port.close();
        }
      }
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const solarData = document.body.dataset;
    window.addEventListener('keydown', (event) => {
      if (!solarData.board || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        event.target.closest?.('input, textarea, select, [contenteditable]') ||
        (event.code === 'Space' && event.target.closest?.('button:focus-visible')) ||
        !['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Space', 'KeyR', 'KeyB'].includes(event.code)) return;
      event.preventDefault();
      window.parent.postMessage({ type: 'SOLAR_BOARD_KEY', buildId: solarData.solarBuild, code: event.code }, '*');
    });
    window.addEventListener('message', (event) => {
      if (event.source === window.parent && event.data?.type === 'SOLAR_BOARD_MODE') {
        solarData.board = event.data.active ? '1' : '';
      }
    });
    if (solarData.preset) applyControl(JSON.parse(decodeURIComponent(solarData.preset)));
    window.parent.postMessage({ type: 'SOLAR_READY', buildId: solarData.solarBuild }, '*');

    let last = performance.now();
    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) {
        for (const b of bodies) {
          b.angle += b.spec.speed * speedMultiplier * dt * 0.55;
          b.pivot.rotation.y = b.angle;
          b.mesh.rotation.y += dt * 0.45;
        }
      }
      if (trackedBody) {
        trackedBody.mesh.getWorldPosition(focusPoint);
        const change = previousTarget.sub(focusPoint);
        camera.position.sub(change);
        controls.target.sub(change);
        previousTarget.copy(focusPoint);
      }
      controls.update();
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  </script>
</body>
</html>`;

let solarImportMap;
function loadSolarImportMap() {
  // The opaque iframe can load data modules without relaxing its sandbox or needing CORS.
  solarImportMap ??= Promise.all([
    ['three', '../vendor/three-r160/three.module.min.js'],
    ['three/addons/controls/OrbitControls.js', '../vendor/three-r160/OrbitControls.js']
  ].map(async ([name, path]) => {
    const response = await fetch(new URL(path, import.meta.url));
    if (!response.ok) throw new Error('无法加载天体模型的 3D 模块');
    return [name, 'data:text/javascript;charset=utf-8,' + encodeURIComponent(await response.text())];
  })).then((entries) => '<script type="importmap">' + JSON.stringify({ imports: Object.fromEntries(entries) }) + '</script>')
    .catch((error) => {
      solarImportMap = undefined;
      throw error;
    });
  return solarImportMap;
}

export function getSolarSandboxHtml(lessonId, preset = {}, buildId = '', importMap = THREE_IMPORTMAP_HTML) {
  const model = lessonId === '6b-u3-l3' ? 'eclipse' : lessonId === '3b-u3-l2' ? 'phase' : 'planets';
  const attributes = 'data-model="' + model + '" data-preset="' + encodeURIComponent(JSON.stringify(preset))
    + '" data-solar-build="' + encodeURIComponent(buildId) + '"';
  return SOLAR_SYSTEM_SANDBOX_HTML.replace('data-model="planets"', attributes).replace(THREE_IMPORTMAP_HTML, () => importMap);
}

export async function getLocalSolarSandboxHtml(lessonId, preset, buildId) {
  return getSolarSandboxHtml(lessonId, preset, buildId, await loadSolarImportMap());
}

export function injectSandboxErrorBridge(rawHtml, buildId = 'build-1') {
  let html = String(rawHtml || '').trim();
  if (!html) return html;

  if (!html.includes('type="importmap"') && !html.includes("type='importmap'")) {
    if (html.includes('<head>')) {
      html = html.replace('<head>', `<head>\n  ${THREE_IMPORTMAP_HTML}`);
    } else if (html.includes('<html')) {
      html = html.replace(/<html[^>]*>/i, (m) => `${m}\n<head>\n  ${THREE_IMPORTMAP_HTML}\n</head>`);
    } else {
      html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8" />${THREE_IMPORTMAP_HTML}</head><body>${html}</body></html>`;
    }
  }

  if (html.includes('data-zhihui-bridge="1"')) {
    return html;
  }

  const safeBuildId = JSON.stringify(String(buildId || 'build-1'));
  const bridgeScript = `<script data-zhihui-bridge="1">
(function () {
  var BUILD_ID = ${safeBuildId};
  var reported = false;
  function send(type, payload) {
    try {
      window.parent.postMessage(Object.assign({ type: type, buildId: BUILD_ID }, payload || {}), '*');
    } catch (e) {}
  }
  window.addEventListener('error', function (event) {
    if (reported) return;
    reported = true;
    send('SANDBOX_ERROR', {
      message: event && event.message ? String(event.message) : '脚本运行时错误',
      lineno: event && event.lineno ? event.lineno : 0,
      colno: event && event.colno ? event.colno : 0
    });
  });
  window.addEventListener('unhandledrejection', function (event) {
    if (reported) return;
    reported = true;
    var reason = event && event.reason;
    send('SANDBOX_ERROR', {
      message: reason && reason.message ? String(reason.message) : String(reason || 'Promise 未捕获异常')
    });
  });
  var origConsoleError = console.error;
  console.error = function () {
    if (!reported && arguments.length > 0) {
      var text = Array.prototype.slice.call(arguments).map(function (item) {
        return item && item.message ? item.message : String(item);
      }).join(' ');
      if (/Uncaught|SyntaxError|ReferenceError|TypeError|WebGL|THREE/i.test(text)) {
        reported = true;
        send('SANDBOX_ERROR', { message: text.slice(0, 320) });
      }
    }
    return origConsoleError.apply(console, arguments);
  };
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (reported) return;
      var hasCanvas = !!document.querySelector('canvas');
      if (!hasCanvas) {
        reported = true;
        send('SANDBOX_ERROR', { message: '页面加载后 2 秒仍未创建 3D WebGL <canvas> 画布' });
      } else {
        send('SANDBOX_READY', { hasCanvas: true });
      }
    }, 1800);
  });
})();
</script>`;

  if (html.includes('<head>')) {
    return html.replace('<head>', `<head>\n${bridgeScript}`);
  }
  return `${bridgeScript}\n${html}`;
}

export function extractHtmlFromResponse(text) {
  const raw = String(text || '').trim();
  const fenced = /```html\s*([\s\S]*?)```/i.exec(raw) || /```\s*([\s\S]*?)```/.exec(raw);
  const candidate = fenced ? fenced[1].trim() : raw;
  const docStart = candidate.search(/<!DOCTYPE\s+html|<html/i);
  if (docStart >= 0) {
    return candidate.slice(docStart).trim();
  }
  return candidate;
}

export const SANDBOX_SYSTEM_PROMPT = `你是一位精通小学科学教育与 Three.js (r160 ESM) 的 3D 科学教具开发专家。
请根据用户选定的《2022 版义务教育科学课程标准》课文与构建方向，直接输出一个**完整、可独立运行的单文件 HTML5**。

必须严格遵守以下技术规范：
1. 只能输出纯 HTML 代码（可使用 \`\`\`html ... \`\`\` 包裹，不要额外解释废话）。
2. <head> 中必须包含如下 importmap：
${THREE_IMPORTMAP_HTML}
3. 使用 <script type="module"> 并从 'three' 与 'three/addons/controls/OrbitControls.js' 导入，绝不引入任何本地文件、第三方 CDN 图片或不存在的外部资源；纹理请使用 CanvasTexture 程序化绘制。
4. 场景必须配置柔和三点照明（AmbientLight + HemisphereLight + DirectionalLight）和阻尼 OrbitControls，画布填满 100vw × 100vh。
5. 必须以 (0, 0.8, 0) 为模型构建中心，将器材放在浅色实验台面上。相机默认置于 (4, 3.2, 5.5)，对准 (0, 0.8, 0)，并将 OrbitControls.target 设为同一坐标。
6. 页面底部必须提供至少 2 个清晰简洁的中文交互控件，与实验变量一致，每个都必须直接改变 3D 物体的运动或形态。重置视角、记录和只改变文字的控件不计入；严禁输出静止不动的纯展示模型。
7. 在模块脚本中监听 window.addEventListener('message', ...) 响应 { type: 'SANDBOX_CONTROL', command }，并在点击“记录当前现象”按钮时通过 window.parent.postMessage({ type: 'SANDBOX_TELEMETRY', record: { condition, observation, conclusion } }, '*') 回传数据。`;

export function buildSandboxUserPrompt({ lesson, coreConcept, gradeBand, direction, customNote }) {
  return [
    `课题名称：${lesson.title}`,
    `课标核心概念：${coreConcept.id}. ${coreConcept.name}（${coreConcept.focus}）`,
    `跨学科概念：${lesson.crossConcept}`,
    `学段进阶要求：${gradeBand.label} — ${gradeBand.goal}`,
    `选定构建方向（${direction.id} · ${direction.category}）：${direction.title}`,
    lesson.equipmentList?.length ? `必须建模并可操作的 3D 实验器材：${lesson.equipmentList.join('、')}` : '',
    lesson.interactionBlueprint ? `必须实现的交互蓝图（优先于方向和补充要求）：${lesson.interactionBlueprint}` : '',
    `场景设计要求：${direction.description}`,
    `需包含的可调变量控件：${(direction.variables || []).join('、')}`,
    customNote ? `教师补充个性化要求：${customNote}` : '',
    '请生成完整单文件 HTML，确保零语法错误和零运行时报错。'
  ].filter(Boolean).join('\n');
}

export function buildRepairPrompt(brokenHtml, errorInfo) {
  return [
    '你刚生成的 Three.js 3D 实验台 HTML 在沙箱中运行报错，请立即定位并修复后返回完整的单文件 HTML。',
    `报错信息：${errorInfo?.message || '未知错误'}（行 ${errorInfo?.lineno || '?'}）`,
    '常见原因检查：importmap 路径是否为 three@0.160.0、OrbitControls 路径是否为 three/addons/controls/OrbitControls.js、变量未声明、Three.js API 版本差异或空指针。',
    '以下是需要修复的完整 HTML：',
    '```html',
    String(brokenHtml || '').slice(0, 14000),
    '```'
  ].join('\n');
}
