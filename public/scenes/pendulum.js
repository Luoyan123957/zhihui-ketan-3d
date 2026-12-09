import * as THREE from 'three';
import { FAULTS } from '../data/fault_inquiry.js';
import { advancePendulumCounter, pendulumFaultParameters } from './fault_physics.js';
import {
  createRendererAndControls,
  setupStudioLighting,
  createWoodTexture,
  createRulerTexture,
  createBadgeSprite,
  createPulseRing,
  createFaultVisuals,
  createPrincipleLayer,
  bindScenePicking,
  disposeSceneResources
} from './scene_utils.js';

export const GRAVITY_MAP = {
  earth: { label: '地球 (g = 9.8 m/s²)', g: 9.8 },
  moon: { label: '月球 (g = 1.62 m/s²)', g: 1.62 }
};

export const MASS_MAP = {
  light: { label: '轻摆锤 (20g 塑料球)', radius: 0.145, color: 0x38bdf8, metalness: 0.18, roughness: 0.45 },
  medium: { label: '中摆锤 (50g 铜球)', radius: 0.195, color: 0xf59e0b, metalness: 0.72, roughness: 0.28 },
  heavy: { label: '重摆锤 (100g 铁球)', radius: 0.25, color: 0x475569, metalness: 0.85, roughness: 0.22 }
};

/**
 * 严格依据单摆周期公式 T = 2π√(L/g) 计算周期（秒）
 */
export function computePendulumPeriod(lengthCm, gravityKey = 'earth') {
  const safeCm = Math.max(5, Number(lengthCm) || 30);
  const lengthM = safeCm / 100;
  const g = (Object.hasOwn(GRAVITY_MAP, gravityKey) ? GRAVITY_MAP[gravityKey] : GRAVITY_MAP.earth).g;
  return 2 * Math.PI * Math.sqrt(lengthM / g);
}

export function createScene(container, callbacks = {}) {
  const rig = createRendererAndControls(
    container,
    {
      cameraPos: callbacks.mysteryLayout ? [-2.05, 3.55, 6.3] : [0.3, 2.75, 5.9],
      targetPos: [0, 1.85, 0],
      bgColor: 0xeef5fc,
      maxDistance: 13
    }
  );
  const { scene, camera, renderer, controls, destroyResize } = rig;
  setupStudioLighting(scene);

  const state = {
    lengthCm: 30,
    mass: 'medium',
    gravity: 'earth',
    faultType: 'none',
    speed: 1,
    paused: false,
    timerRunning: false,
    timerElapsed: 0,
    timerDuration: 15,
    swingCount: 0,
    canRecord: false,
    periodSec: computePendulumPeriod(30, 'earth')
  };

  // 实验桌与木质底座
  const deskGeo = new THREE.BoxGeometry(8.5, 0.3, 4.8);
  const deskMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#dcb483', '#ba854d'),
    roughness: 0.68,
    metalness: 0.04
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.set(0, -0.15, 0);
  desk.receiveShadow = true;
  scene.add(desk);

  // 铸铁底座
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.15), baseMat);
  basePlate.position.set(-0.85, 0.07, 0);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  scene.add(basePlate);

  // 镀铬立杆与横梁
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 });
  const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 3.85, 24), chromeMat);
  standPole.position.set(-1.18, 1.98, 0);
  standPole.castShadow = true;
  scene.add(standPole);

  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.85, 20), chromeMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(-0.38, 3.68, 0);
  crossBar.castShadow = true;
  scene.add(crossBar);

  // 十字夹头与悬点旋钮
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), baseMat);
  clamp.position.set(-1.18, 3.68, 0);
  clamp.castShadow = true;
  scene.add(clamp);

  const pivotNode = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.4 })
  );
  pivotNode.rotation.x = Math.PI / 2;
  pivotNode.position.set(0.18, 3.68, 0);
  scene.add(pivotNode);

  // 竖直标尺（刻度对应悬点向下 0-65cm）
  const rulerHeight = 2.95;
  const rulerBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, rulerHeight, 0.04),
    new THREE.MeshStandardMaterial({ map: createRulerTexture(65), roughness: 0.5, metalness: 0.05 })
  );
  rulerBoard.position.set(1.08, 3.68 - rulerHeight * 0.5 + 0.1, -0.18);
  rulerBoard.castShadow = true;
  scene.add(rulerBoard);

  // 摆长红色游标指示箭头
  const pointerMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  pointerMesh.rotation.z = Math.PI / 2;
  pointerMesh.position.set(0.84, 2.3, -0.16);
  scene.add(pointerMesh);

  // 虚线辅助平衡中心线
  const guideMat = new THREE.LineDashedMaterial({ color: 0x94a3b8, dashSize: 0.08, gapSize: 0.06 });
  const guideGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.18, 3.68, -0.02),
    new THREE.Vector3(0.18, 0.2, -0.02)
  ]);
  const guideLine = new THREE.Line(guideGeo, guideMat);
  guideLine.computeLineDistances();
  scene.add(guideLine);

  // 摆Pivot分组（悬点坐标: x=0.18, y=3.68, z=0）
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0.18, 3.68, 0);
  scene.add(pendulumPivot);

  const stringMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const stringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 10), stringMat);
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.065, 0.023, 64, 12, 2, 3),
    new THREE.MeshStandardMaterial({ color: 0x805b32, roughness: 0.96 }));
  const knotThreads = new THREE.Mesh(new THREE.TorusKnotGeometry(0.068, 0.008, 64, 8, 2, 3),
    new THREE.MeshStandardMaterial({ color: 0xf6cd85, roughness: 0.84 }));
  knotThreads.rotation.z = 0.19;
  knot.add(knotThreads);
  pendulumPivot.add(stringMesh, knot);

  const bobMat = new THREE.MeshStandardMaterial({
    color: MASS_MAP.medium.color,
    metalness: MASS_MAP.medium.metalness,
    roughness: MASS_MAP.medium.roughness
  });
  const bobMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 22), bobMat);
  bobMesh.castShadow = true;
  pendulumPivot.add(bobMesh);

  const principle = callbacks.anatomy ? createPrincipleLayer(pendulumPivot, [
    ['悬点（摆长起点）', [0, 0, 0], [0.88, 0.18, 0.15], 1.3]
  ]) : null;
  const lengthGuide = principle && createPrincipleLayer(principle, [], [[[0.25, 0, 0.09], [0.25, -1, 0.09]]]);
  const centerGuide = principle && createPrincipleLayer(principle, [
    ['摆锤重心（终点）', [0, 0, 0], [0.91, -0.15, 0.17], 1.3]
  ], [[[0, 0, 0.05], [0.25, 0, 0.09]]]);

  const originalHeight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.47, 0, 0.06), new THREE.Vector3(0.83, 0, 0.06)
  ]), new THREE.LineDashedMaterial({ color: 0x8c4d23, dashSize: 0.075, gapSize: 0.045 }));
  originalHeight.computeLineDistances();
  originalHeight.name = 'original-bob-height';
  scene.add(originalHeight);

  const angleDial = new THREE.Group();
  angleDial.position.copy(pendulumPivot.position);
  angleDial.position.z = -0.24;
  angleDial.name = 'swing-angle-sectors';
  const sectorRanges = [[-42, -15, 0xff4564], [-15, 15, 0x24c483], [15, 42, 0xff4564]];
  for (const [start, end, color] of sectorRanges) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1.14, 48, THREE.MathUtils.degToRad(start - 90), THREE.MathUtils.degToRad(end - start)),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }));
    angleDial.add(mesh);
  }
  const tickPoints = [];
  for (let degrees = -40; degrees <= 40; degrees += 5) {
    const angle = THREE.MathUtils.degToRad(degrees);
    const inner = degrees % 15 === 0 ? 1.03 : 1.10;
    for (const r of [inner, 1.15]) tickPoints.push(new THREE.Vector3(Math.sin(angle) * r, -Math.cos(angle) * r, 0.008));
  }
  angleDial.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tickPoints), new THREE.LineBasicMaterial({ color: 0x283c53 })));
  for (const [angle, label] of [[-15, '−15°'], [15, '+15°']]) {
    const tick = createBadgeSprite(label, { bg: '#225542', border: '#5fd5aa', scale: 0.31 });
    const r = THREE.MathUtils.degToRad(angle);
    tick.position.set(Math.sin(r) * 1.26, -Math.cos(r) * 1.26, 0.01);
    angleDial.add(tick);
  }
  scene.add(angleDial);

  const flashes = [0, 1, 2].map((i) => {
    const good = i === 2;
    const ring = createPulseRing(0.24, good ? 0x00c978 : 0xff284c);
    const badge = createBadgeSprite('+1', { bg: good ? '#065536' : '#9f1239', border: good ? '#4ade80' : '#ff7294', scale: 0.46 });
    const group = new THREE.Group();
    group.name = ['wrong-left-count', 'wrong-right-count', 'right-count'][i];
    group.add(ring, badge);
    group.visible = false;
    scene.add(group);
    return { group, ring, badge, started: -Infinity };
  });

  const { apply: revealFault, update: updateFaultVisuals, resetCamera, focusFault, dispose: disposeFaultVisuals } = createFaultVisuals(rig, {
    half_as_one: { point: () => new THREE.Vector3(0.18, 3.68 - cmToWorldLength(state.effectiveLengthCm), 0.02),
      view: [0.03, 0.16, 2.38], radius: 0.56, aim: 0.13, badgeY: 0.57, label: '🔢 左右端都 +1，计数翻倍！' },
    shortened_knot: { point: () => knot.getWorldPosition(new THREE.Vector3()), view: [0.38, 0.29, 2.28], radius: 0.2,
      aim: -0.49, badgeY: 0.14, label: '🪢 摆绳打结：实际摆长缩短 8cm！' },
    push_release: { point: () => new THREE.Vector3(0.18, 3.68 - cmToWorldLength(state.effectiveLengthCm) * 0.55, 0),
      view: [0.04, 0.24, 3.12], radius: 0.72, aim: 0.1, badgeY: 0.79, label: '⚠️ 摆角过大超限，周期失真！' }
  }, callbacks.onFaultViewChange);

  function cmToWorldLength(cm) {
    // 15cm -> 0.85 world units, 60cm -> 2.75 world units
    return 0.25 + (cm / 65) * 2.65;
  }

  function syncGeometry() {
    const { effectiveLengthCm, amplitude, periodScale, countPerHalfSwing } = pendulumFaultParameters(state.lengthCm, state.faultType);
    state.periodSec = computePendulumPeriod(effectiveLengthCm, state.gravity) * periodScale;
    state.effectiveLengthCm = effectiveLengthCm;
    state.amplitude = amplitude;
    state.countPerHalfSwing = countPerHalfSwing;
    const len = cmToWorldLength(effectiveLengthCm);
    const massSpec = MASS_MAP[state.mass] || MASS_MAP.medium;

    setRopeLength(len);
    if (principle) {
      lengthGuide.scale.y = len;
      centerGuide.position.y = -len;
    }

    bobMesh.scale.setScalar(massSpec.radius);
    bobMat.color.setHex(massSpec.color);
    bobMat.metalness = massSpec.metalness;
    bobMat.roughness = massSpec.roughness;

    knot.visible = state.faultType === 'shortened_knot';
    knot.position.y = -len * 0.22;
    pointerMesh.position.y = 3.68 - cmToWorldLength(state.lengthCm);
    originalHeight.position.y = pointerMesh.position.y;
    angleDial.scale.setScalar(len);
  }

  function setRopeLength(len) {
    stringMesh.scale.set(1, len, 1);
    stringMesh.position.y = -len * 0.5;
    bobMesh.position.y = -len;
  }

  syncGeometry();

  let animTime = 0;
  let nextTurnTime = 0;
  let lastNow = performance.now();
  let rafId = 0;
  let disposed = false;
  let showReference = false;
  let repairPose;

  function emitHud() {
    if (typeof callbacks.onHudUpdate === 'function') {
      callbacks.onHudUpdate({
        ...state,
        gravityLabel: (GRAVITY_MAP[state.gravity] || GRAVITY_MAP.earth).label,
        massLabel: (MASS_MAP[state.mass] || MASS_MAP.medium).label
      });
    }
  }

  function start15sTimer() {
    lastNow = performance.now();
    state.paused = false;
    state.timerRunning = true;
    state.timerElapsed = 0;
    state.swingCount = 0;
    state.canRecord = false;
    nextTurnTime = state.periodSec / 2;
    animTime = 0; // 从最大振幅端释放，便于计数一个完整来回
    flashes.forEach((flash) => { flash.started = -Infinity; });
    emitHud();
  }

  function recordCurrent() {
    if (!state.canRecord) return false;
    const gLabel = state.gravity === 'moon' ? '月球 (1.62 m/s²)' : '地球 (9.8 m/s²)';
    const massLabel = MASS_MAP[state.mass].label;
    callbacks.onRecordExperiment?.({
      condition: `摆长 ${state.lengthCm} cm · ${massLabel} · ${gLabel}`,
      observation: `15 秒实测 ${state.swingCount} 次`,
      conclusion: '待多组对照后归纳'
    });
    return true;
  }

  function applyControl(cmd = {}) {
    const { lengthCm, mass, gravity, faultType } = state;
    const previousLength = -bobMesh.position.y;
    const previousAmplitude = state.amplitude;
    if (cmd.resetFault || cmd.faultType === 'none') state.faultType = 'none';
    if (Object.hasOwn(FAULTS.pendulum, cmd.faultType)) state.faultType = cmd.faultType;
    if (typeof cmd.lengthCm === 'number' && !Number.isNaN(cmd.lengthCm)) {
      state.lengthCm = Math.max(15, Math.min(60, Math.round(cmd.lengthCm)));
    }
    if (Object.hasOwn(MASS_MAP, cmd.mass)) {
      state.mass = cmd.mass;
    }
    if (Object.hasOwn(GRAVITY_MAP, cmd.gravity)) {
      state.gravity = cmd.gravity;
    }
    if (typeof cmd.speed === 'number' && !Number.isNaN(cmd.speed)) {
      state.speed = cmd.speed >= 2 ? 2 : 1;
    }
    syncGeometry();
    if (faultType !== state.faultType) {
      repairPose = cmd.revealVisuals && state.faultType === 'none'
        ? { previousLength, previousAmplitude, knot: faultType === 'shortened_knot', started: performance.now() } : null;
      showReference = false;
    }
    if (typeof cmd.revealVisuals === 'boolean') showReference = cmd.revealVisuals;
    revealFault(cmd, faultType, state.faultType);
    if (state.lengthCm !== lengthCm || state.mass !== mass || state.gravity !== gravity || state.faultType !== faultType) {
      state.timerRunning = false;
      state.timerElapsed = 0;
      state.swingCount = 0;
      state.canRecord = false;
      if (state.faultType !== faultType) animTime = 0;
    }
    if (cmd.restart) {
      animTime = 0;
      state.timerRunning = false;
      state.timerElapsed = state.swingCount = 0;
      state.canRecord = false;
      state.paused = false;
      flashes.forEach((flash) => { flash.started = -Infinity; });
    }
    if (typeof cmd.paused === 'boolean') state.paused = cmd.paused;
    if (cmd.startTimer) {
      start15sTimer();
    } else if (cmd.stopTimer) {
      state.timerRunning = false;
    }
    if (cmd.record) {
      recordCurrent();
    }
    if (cmd.reset) {
      resetCamera();
    }
    emitHud();
    return getState();
  }

  function getState() {
    return {
      engine: 'pendulum',
      ...state,
      gravityLabel: (GRAVITY_MAP[state.gravity] || GRAVITY_MAP.earth).label,
      massLabel: (MASS_MAP[state.mass] || MASS_MAP.medium).label
    };
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const simDt = state.paused ? 0 : Math.max(0, (now - lastNow) / 1000) * state.speed;
    lastNow = now;
    animTime += simDt;
    if (state.timerRunning && !state.paused) {
      const count = state.swingCount;
      state.timerElapsed = Math.min(state.timerDuration, state.timerElapsed + simDt);
      // A turn at the opposite end counts as half a swing.
      nextTurnTime = advancePendulumCounter(state, nextTurnTime);
      for (let swing = count + state.countPerHalfSwing; swing <= state.swingCount; swing += state.countPerHalfSwing) {
        const wrong = state.faultType === 'half_as_one';
        if (wrong ? !showReference : !Number.isInteger(swing)) continue;
        const right = !wrong || swing % 2 === 0;
        const flash = flashes[wrong ? Number(right) : 2];
        const len = cmToWorldLength(state.effectiveLengthCm);
        flash.group.position.set(0.18 + (right ? 1 : -1) * Math.sin(state.amplitude) * len,
          3.68 - Math.cos(state.amplitude) * len, 0.16);
        flash.started = now;
      }
      if (state.timerElapsed === state.timerDuration) {
        animTime = state.timerElapsed;
        state.timerRunning = false;
        state.canRecord = true;
        recordCurrent();
        callbacks.onTimerComplete?.(getState());
      }
      emitHud();
    }

    let amplitude = state.amplitude;
    if (repairPose) {
      const t = THREE.MathUtils.smoothstep(now - repairPose.started, 0, 470);
      setRopeLength(THREE.MathUtils.lerp(repairPose.previousLength, cmToWorldLength(state.effectiveLengthCm), t));
      amplitude = THREE.MathUtils.lerp(repairPose.previousAmplitude, state.amplitude, t);
      knot.visible = repairPose.knot && t < 1;
      knot.scale.setScalar(1 - t * 0.98);
      if (t === 1) { knot.scale.setScalar(1); repairPose = null; }
    }
    const phase = animTime * 2 * Math.PI / state.periodSec;
    pendulumPivot.rotation.z = amplitude * Math.cos(phase);
    originalHeight.visible = showReference && (state.faultType === 'shortened_knot' || Boolean(repairPose?.knot));
    angleDial.visible = showReference && state.faultType === 'push_release';

    for (const { group, ring, badge, started } of flashes) {
      const t = (now - started) / 520;
      group.visible = t < 1 && (showReference || group === flashes[2].group);
      if (!group.visible) continue;
      ring.quaternion.copy(camera.quaternion);
      ring.updatePulse(now / 1000);
      ring.scale.multiplyScalar(0.72 + t * 1.56);
      ring.children.forEach((mesh) => { mesh.material.opacity *= 1 - t; });
      badge.position.y = 0.22 + t * 0.46;
      badge.material.opacity = 1 - t;
    }

    controls.update();
    updateFaultVisuals(now);
    renderer.render(scene, camera);
  }

  const unbindPicking = bindScenePicking(renderer.domElement, camera, () => [bobMesh], start15sTimer);
  emitHud();
  rafId = requestAnimationFrame(animate);

  return {
    getState,
    applyControl,
    start15sTimer,
    recordCurrent,
    setAnatomyVisible(visible) {
      if (principle) principle.visible = visible;
    },
    focusAnatomy: () => rig.focusCamera([0.1, 2.97, 4.35], [0.55, 2.58, 0]),
    focusChallenge: () => rig.focusCamera([-2.15, 2.9, 4.8], [0, 1.95, 0]),
    resetCamera,
    focusFault,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      unbindPicking();
      disposeFaultVisuals();
      controls.dispose();
      destroyResize();
      disposeSceneResources(scene, renderer);
      container.innerHTML = '';
    }
  };
}
