import * as THREE from 'three';
import {
  createRendererAndControls,
  setupStudioLighting,
  createEarthSurfaceTexture,
  createPrincipleLayer,
  createMantleTexture,
  bindScenePicking,
  disposeSceneResources
} from './scene_utils.js';

export const EARTH_LAYERS_INFO = {
  none: {
    key: 'none',
    name: '地球整体圈层结构',
    thickness: '平均半径约 6371 千米',
    temp: '地表平均约 15°C → 地心约 6000°C',
    stateDesc: '由外到内依次为地壳、地幔、外核、内核四个同心圈层',
    tip: '拖动“剖切角度”滑块即可像切西瓜一样观察地球内部结构，完全零破面。'
  },
  crust: {
    key: 'crust',
    name: '地壳（最外薄层）',
    thickness: '平均约 17 千米（海洋薄 5–10km，陆地厚 35–70km）',
    temp: '地表温度至约 400°C',
    stateDesc: '坚硬固态岩石圈表层，仅占地球半径不到 0.3%',
    tip: '常被比作“煮鸡蛋的蛋壳”，但实际比例比鸡蛋壳还要薄得多！'
  },
  mantle: {
    key: 'mantle',
    name: '地幔（中间厚层）',
    thickness: '约 2865 千米（占地球体积 82% 以上）',
    temp: '约 1000°C – 3700°C',
    stateDesc: '高温硅酸盐岩石，上部存在软流层（岩浆主要发源地）',
    tip: '地幔物质缓慢的对流运动推动地表板块漂移、地震与火山喷发。'
  },
  outer_core: {
    key: 'outer_core',
    name: '外核（液态金属层）',
    thickness: '约 2200 千米',
    temp: '约 4000°C – 5000°C',
    stateDesc: '高温熔融态铁、镍液态金属流',
    tip: '液态外核金属对流产生了保护地球生命的强大地球磁场！'
  },
  inner_core: {
    key: 'inner_core',
    name: '内核（固态金属心）',
    thickness: '半径约 1220 千米',
    temp: '约 5500°C – 6000°C（接近太阳表面温度）',
    stateDesc: '虽然温度极高，但因承受巨大压力而被压成致密固态铁镍球',
    tip: '地球最核心的高温高压金属球，体现极深处物理状态的奇妙规律。'
  }
};

export function createScene(container, callbacks = {}) {
  const { scene, camera, renderer, controls, resetCamera, focusCamera, destroyResize } = createRendererAndControls(
    container,
    {
      cameraPos: [-2.3, 1.8, 7.4],
      targetPos: [0, 0, 0],
      bgColor: 0x060b18,
      minDistance: 3.4,
      maxDistance: 14,
      maxPolarAngle: Math.PI
    }
  );
  const { keyLight } = setupStudioLighting(scene, {
    ambientIntensity: 0.65,
    hemiSky: 0xbae6fd,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.55,
    keyPos: [6, 5, 7],
    keyIntensity: 1.7
  });

  keyLight.shadow.normalBias = 0.025;

  const state = {
    cutAngle: 95, // 0°–180°
    highlightLayer: 'none',
    autoRotate: true
  };

  // 深空星空粒子背景
  const starCount = 1200;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 24 + Math.random() * 45;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.14, transparent: true, opacity: 0.88 })));

  // 地球主体旋转容器
  const earthGroup = new THREE.Group();
  earthGroup.rotation.z = THREE.MathUtils.degToRad(10);
  scene.add(earthGroup);

  const RADII = {
    crust: 2.45,
    mantle: 2.4435,
    outer_core: 1.32,
    inner_core: 0.68
  };

  const earthTex = createEarthSurfaceTexture();
  const mantleTex = createMantleTexture();

  const materials = {
    crust: new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.58,
      metalness: 0.06,
      side: THREE.DoubleSide
    }),
    mantle: new THREE.MeshStandardMaterial({
      map: mantleTex,
      color: 0xf97316,
      emissive: 0x9a3412,
      emissiveIntensity: 0.28,
      roughness: 0.52,
      side: THREE.DoubleSide
    }),
    outer_core: new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      side: THREE.DoubleSide
    }),
    inner_core: new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      side: THREE.DoubleSide
    })
  };

  const shellMeshes = {
    crust: new THREE.Mesh(new THREE.SphereGeometry(RADII.crust, 48, 36), materials.crust),
    mantle: new THREE.Mesh(new THREE.SphereGeometry(RADII.mantle, 44, 32), materials.mantle),
    outer_core: new THREE.Mesh(new THREE.SphereGeometry(RADII.outer_core, 36, 26), materials.outer_core),
    inner_core: new THREE.Mesh(new THREE.SphereGeometry(RADII.inner_core, 32, 24), materials.inner_core)
  };
  for (const [key, mesh] of Object.entries(shellMeshes)) {
    mesh.userData.layerKey = key;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    earthGroup.add(mesh);
  }

  // 剖切截面实心封口盘（两块半圆分层切面，彻底防止剖切破面）
  function buildCapFace() {
    const face = new THREE.Group();
    const layers = [
      { key: 'crust', rIn: RADII.mantle, rOut: RADII.crust, mat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, side: THREE.DoubleSide }) },
      { key: 'mantle', rIn: RADII.outer_core, rOut: RADII.mantle, mat: new THREE.MeshStandardMaterial({ map: mantleTex, roughness: 0.5, emissive: 0x7c2d12, emissiveIntensity: 0.25, side: THREE.DoubleSide }) },
      { key: 'outer_core', rIn: RADII.inner_core, rOut: RADII.outer_core, mat: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, roughness: 0.35, side: THREE.DoubleSide }) },
      { key: 'inner_core', rIn: 0, rOut: RADII.inner_core, mat: new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.85, roughness: 0.25, side: THREE.DoubleSide }) }
    ];

    const layerMeshes = {};
    for (const item of layers) {
      const geo = item.rIn > 0
        ? new THREE.RingGeometry(item.rIn, item.rOut, 48, 1, -Math.PI / 2, Math.PI)
        : new THREE.CircleGeometry(item.rOut, 36, -Math.PI / 2, Math.PI);
      const mesh = new THREE.Mesh(geo, item.mat);
      mesh.userData.layerKey = item.key;
      mesh.receiveShadow = true;
      face.add(mesh);
      layerMeshes[item.key] = mesh;
    }
    return { group: face, layerMeshes };
  }

  const capFixed = buildCapFace();
  capFixed.group.rotation.y = Math.PI;
  const capMoving = buildCapFace();
  capMoving.group.rotation.y = Math.PI;
  earthGroup.add(capFixed.group, capMoving.group);
  const principle = callbacks.anatomy ? createPrincipleLayer(capMoving.group, [
    ['地壳', [2.42, 0.37, 0.01], [2.91, 0.96, 0.05], 0.68],
    ['地幔', [1.65, 0.65, 0.01], [1.93, 1.48, 0.05], 0.68],
    ['外核', [0.9, 0.35, 0.01], [1.04, 1.25, 0.05], 0.68],
    ['内核', [0.3, 0.1, 0.01], [0.18, 0.85, 0.05], 0.68]
  ]) : null;

  // 微弱大气光晕圈
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(RADII.crust + 0.08, 40, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.08, side: THREE.BackSide })
  );
  earthGroup.add(atmo);

  function rebuildCutGeometry(deg) {
    const clamped = Math.max(0, Math.min(180, Number(deg) || 0));
    state.cutAngle = clamped;
    const cutRad = THREE.MathUtils.degToRad(clamped);
    const showCaps = clamped > 1;
    capFixed.group.visible = showCaps;
    capMoving.group.visible = showCaps;
    atmo.visible = !showCaps;

    const phiStart = showCaps ? cutRad : 0;
    const phiLength = showCaps ? Math.PI * 2 - cutRad : Math.PI * 2;

    for (const [key, mesh] of Object.entries(shellMeshes)) {
      const oldGeo = mesh.geometry;
      mesh.geometry = new THREE.SphereGeometry(RADII[key], 44, 32, phiStart, phiLength);
      if (oldGeo) oldGeo.dispose();
    }

    capFixed.group.rotation.y = Math.PI;
    capMoving.group.rotation.y = Math.PI + cutRad;
  }

  function applyHighlightVisual(nowMs = 0) {
    const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.008);
    const hl = state.highlightLayer;

    const baseEmissive = {
      crust: 0.0,
      mantle: 0.25,
      outer_core: 0.48,
      inner_core: 0.85
    };

    for (const key of ['crust', 'mantle', 'outer_core', 'inner_core']) {
      const isSelected = hl === key;
      const eInt = isSelected ? baseEmissive[key] + 0.55 + pulse * 0.45 : baseEmissive[key];
      materials[key].emissiveIntensity = eInt;
      if (key === 'crust') {
        materials.crust.emissive.setHex(isSelected ? 0x0284c7 : 0x000000);
      }
      capFixed.layerMeshes[key].material.emissiveIntensity = eInt;
      capMoving.layerMeshes[key].material.emissiveIntensity = eInt;
      if (key === 'crust') {
        capFixed.layerMeshes[key].material.emissive.setHex(isSelected ? 0x38bdf8 : 0x000000);
        capMoving.layerMeshes[key].material.emissive.setHex(isSelected ? 0x38bdf8 : 0x000000);
      }
    }
  }

  function emitState() {
    if (typeof callbacks.onStateChange === 'function') {
      callbacks.onStateChange(getState());
    }
  }

  function recordCurrent(tag = '地球结构记表') {
    const info = EARTH_LAYERS_INFO[state.highlightLayer] || EARTH_LAYERS_INFO.none;
    if (typeof callbacks.onRecordExperiment === 'function') {
      callbacks.onRecordExperiment({
        condition: `剖切角 ${state.cutAngle}° · 聚焦「${info.name}」`,
        observation: `${info.thickness}；温度 ${info.temp}`,
        conclusion: `${info.stateDesc}`
      });
    }
    return tag;
  }

  function applyControl(cmd = {}) {
    if (typeof cmd.cutAngle === 'number' && !Number.isNaN(cmd.cutAngle)) {
      rebuildCutGeometry(cmd.cutAngle);
    }
    if (Object.hasOwn(EARTH_LAYERS_INFO, cmd.highlightLayer)) {
      state.highlightLayer = cmd.highlightLayer;
      if (cmd.highlightLayer !== 'none' && cmd.highlightLayer !== 'crust' && state.cutAngle < 30 && typeof cmd.cutAngle !== 'number') {
        rebuildCutGeometry(95);
      }
    }
    if (typeof cmd.autoRotate === 'boolean') {
      state.autoRotate = cmd.autoRotate;
    }
    if (cmd.record) {
      recordCurrent('AI记录');
    }
    if (cmd.reset) {
      resetCamera();
    }
    emitState();
    return getState();
  }

  function getState() {
    return {
      engine: 'earth',
      ...state,
      layerInfo: EARTH_LAYERS_INFO[state.highlightLayer] || EARTH_LAYERS_INFO.none
    };
  }

  const unbindPicking = bindScenePicking(renderer.domElement, camera,
    () => [earthGroup],
    (mesh) => {
      if (mesh.userData.layerKey) applyControl({ highlightLayer: mesh.userData.layerKey, autoRotate: false });
    }
  );
  atmo.raycast = () => {};
  rebuildCutGeometry(state.cutAngle);
  emitState();

  let rafId = 0;
  let lastNow = performance.now();
  let disposed = false;

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (state.autoRotate) {
      earthGroup.rotation.y += dt * 0.28;
    }
    applyHighlightVisual(now);
    controls.update();
    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    getState,
    applyControl,
    recordCurrent,
    setAnatomyVisible(visible) {
      if (principle) principle.visible = visible;
    },
    focusAnatomy: () => focusCamera([-1.32, 0.95, 6.35], [0.65, 0.15, 0]),
    focusChallenge: () => focusCamera([1.15, 1.15, 3.65], [1.65, 0.3, 0]),
    resetCamera,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      unbindPicking();
      controls.dispose();
      destroyResize();
      disposeSceneResources(scene, renderer);
      container.innerHTML = '';
    }
  };
}
