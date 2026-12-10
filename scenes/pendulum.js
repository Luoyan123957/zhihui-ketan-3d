import * as THREE from 'three';
import { FAULTS } from '../data/fault_inquiry.js';
import { advancePendulumCounter, pendulumFaultParameters } from './fault_physics.js';
import {
  createExperimentStudio,
  createLabTable,
  createWoodTexture,
  createRulerTexture,
  createBadgeSprite,
  createPulseRing,
  createFaultVisuals,
  createPrincipleLayer,
  bindScenePicking
} from './scene_utils.js';

export const GRAVITY_MAP = {
  earth: { label: '地球 (g = 9.8 m/s²)', g: 9.8 },
  moon: { label: '月球 (g = 1.62 m/s²)', g: 1.62 }
};

const worldPerCm = 0.041;
export const MASS_MAP = {
  light: { label: '轻摆锤 (20g 塑料球)', radius: 1.5 * worldPerCm, color: 0x38bdf8, metalness: 0.18, roughness: 0.45 },
  medium: { label: '中摆锤 (50g 铜球)', radius: 1.2 * worldPerCm, color: 0xf59e0b, metalness: 0.72, roughness: 0.28 },
  heavy: { label: '重摆锤 (100g 铁球)', radius: 1.45 * worldPerCm, color: 0x475569, metalness: 0.85, roughness: 0.22 }
};

export const PENDULUM_COMPARISONS = {
  mass: { label: '质量对照', sides: ['左摆 · 1 个钩码', '右摆 · 3 个钩码'], lengths: [30, 30] },
  center: { label: '重心对照', sides: ['左摆 · 重物固定在底端', '右摆 · 重物固定在中部'], lengths: [30, 15] }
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
  const rig = createExperimentStudio(
    container,
    {
      cameraPos: callbacks.mysteryLayout ? [-2.05, 3.55, 6.65] : [0.3, 2.75, 6.25],
      targetPos: [0, 1.99, 0],
      initialView: callbacks.initialView,
      lighting: 'daylight',
      maxDistance: 13
    }
  );
  const { scene, camera, renderer, start, captureSnapshot, getCameraView } = rig;

  const state = {
    lengthCm: 30,
    mass: 'medium',
    compareMode: 'none',
    gravity: 'earth',
    faultType: 'none',
    speed: 1,
    paused: false,
    timerRunning: false,
    timerElapsed: 0,
    timerDuration: 15,
    swingCount: 0,
    canRecord: false,
    periodSec: computePendulumPeriod(30, 'earth'),
    collisionCount: 0,
    stopped: false
  };

  // 实验桌与木质底座
  createLabTable(scene, { width: 8.5, height: 0.3, depth: 4.8, material: new THREE.MeshStandardMaterial({
    map: createWoodTexture('#ebcda6', '#bc905c'),
    roughness: 0.68,
    metalness: 0.04
  }) });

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
  const rulerMap = createRulerTexture(65);
  const rulerHeight = 65 * worldPerCm / rulerMap.userData.tickSpan;
  const rulerBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, rulerHeight, 0.04),
    new THREE.MeshBasicMaterial({ map: rulerMap, toneMapped: false })
  );
  rulerBoard.name = 'pendulum-ruler';
  rulerBoard.position.set(1.08, pivotNode.position.y - 65 * worldPerCm / 2, -0.02);
  scene.add(rulerBoard);

  // 摆长红色游标指示箭头
  const pointerMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  pointerMesh.name = 'pendulum-length-pointer';
  pointerMesh.rotation.z = -Math.PI / 2;
  pointerMesh.position.set(1.08 - 0.43 / 2 - 0.08, 2.3, 0.016);
  scene.add(pointerMesh);

  // 虚线辅助平衡中心线
  const guideMat = new THREE.LineDashedMaterial({ color: 0x6988a9, dashSize: 0.048, gapSize: 0.027, toneMapped: false });
  const guideGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0.62, -1, 0)
  ]);
  const guideLine = new THREE.Line(guideGeo, guideMat);
  guideLine.name = 'pivot-to-center-guide';
  guideLine.position.copy(pivotNode.position);
  guideLine.computeLineDistances();
  scene.add(guideLine);
  let lengthBadge;

  // 摆Pivot分组（悬点坐标: x=0.18, y=3.68, z=0）
  const pendulumPivot = new THREE.Group();
  pendulumPivot.name = 'single-experiment-pendulum';
  pendulumPivot.position.set(0.18, 3.68, 0);
  scene.add(pendulumPivot);

  const stringMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const stringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 10), stringMat);
  stringMesh.name = 'pendulum-cord';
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
  bobMesh.name = 'pendulum-bob';
  bobMesh.castShadow = true;
  pendulumPivot.add(bobMesh);

  const singleApparatus = [basePlate, standPole, crossBar, clamp, pivotNode, rulerBoard, pointerMesh, guideLine, pendulumPivot];
  const pairedApparatus = new THREE.Group();
  pairedApparatus.name = 'pendulum-comparison';
  scene.add(pairedApparatus);
  const weightGeometry = new THREE.CylinderGeometry(0.14, 0.14, 0.092, 20);
  const weightMaterial = new THREE.MeshStandardMaterial({ color: 0xbb8137, metalness: 0.64, roughness: 0.28 });
  const pair = [-1, 1].map((side) => {
    const stand = new THREE.Group();
    stand.position.x = side * 1.08;
    const wing = 0.84 * side;
    for (const [source, x] of [[basePlate, wing], [standPole, wing], [crossBar, wing * 0.5], [clamp, wing], [pivotNode, 0]]) {
      const part = source.clone();
      part.position.x = x;
      if (source === basePlate) part.scale.x = 0.78;
      if (source === crossBar) part.scale.y = 0.57;
      stand.add(part);
    }
    const pivot = new THREE.Group();
    pivot.name = side < 0 ? 'left-comparison-pendulum' : 'right-comparison-pendulum';
    pivot.position.y = pendulumPivot.position.y;
    const cord = stringMesh.clone();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.057, 1, 0.065), chromeMat);
    const weights = new THREE.Group();
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 16), chromeMat);
    weights.add(hook);
    const discs = Array.from({ length: side < 0 ? 1 : 3 }, () => {
      const disc = new THREE.Mesh(weightGeometry, weightMaterial);
      disc.castShadow = true;
      weights.add(disc);
      return disc;
    });
    pivot.add(cord, rod, weights);
    stand.add(pivot);
    pairedApparatus.add(stand);
    return { pivot, cord, rod, weights, hook, discs, clock: { countPerHalfSwing: 0.5, swingCount: 0 } };
  });

  const referencePivot = new THREE.Group();
  referencePivot.name = 'standard-pendulum-reference';
  referencePivot.position.copy(pendulumPivot.position);
  referencePivot.position.z = -0.07;
  const referenceMaterial = new THREE.MeshBasicMaterial({ color: 0x007daa, transparent: true, opacity: 0.38, depthWrite: false });
  const referenceRope = new THREE.Mesh(stringMesh.geometry, referenceMaterial);
  const referenceBob = new THREE.Mesh(bobMesh.geometry, referenceMaterial);
  referencePivot.add(referenceRope, referenceBob);
  scene.add(referencePivot);

  const impactPulse = createPulseRing(0.32, 0xff672d);
  impactPulse.name = 'pendulum-stand-impact';
  impactPulse.visible = false;
  scene.add(impactPulse);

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

  const flashes = ['wrong-left-count', 'wrong-right-count', 'right-count', 'return-half-count', 'outbound-half-count'].map((id, i) => {
    const good = i >= 2;
    const ring = createPulseRing(0.24, good ? 0x00c978 : 0xff284c);
    const text = i === 3 ? '回程 +1' : i === 4 ? '去程 0.5' : '+1';
    const badge = createBadgeSprite(text, { bg: good ? '#065536' : '#9f1239', border: good ? '#4ade80' : '#ff7294', scale: i >= 3 ? 0.79 : 0.46 });
    const group = new THREE.Group();
    group.name = id;
    group.add(ring, badge);
    group.visible = false;
    scene.add(group);
    return { group, ring, badge, started: -Infinity };
  });

  const { apply: revealFault, update: updateFaultVisuals, resetCamera, focusFault, dispose: disposeFaultVisuals } = createFaultVisuals(rig, {
    half_as_one: { point: () => new THREE.Vector3(0.18, 3.68 - cmToWorldLength(state.effectiveLengthCm), 0.02),
      view: [0.03, 0.16, 2.65], radius: 0.56, aim: 0.13, badgeY: 0.70, label: '🔢 左右端都 +1，计数翻倍！' },
    mixed_variables: { point: () => new THREE.Vector3(0.18, 3.68 - cmToWorldLength(state.effectiveLengthCm), 0),
      view: [0.15, 0.25, 3.45], radius: 0.68, aim: 0.13, badgeY: 0.70, scale: 2.45, label: '控制变量失效：同时改变两个条件，结论作废' },
    shortened_knot: { point: () => knot.getWorldPosition(new THREE.Vector3()), view: [0.38, 0.29, 2.28], radius: 0.2,
      aim: -0.49, badgeY: 0.14, label: '🪢 摆绳打结：实际摆长缩短 8cm！' },
    push_release: { point: () => new THREE.Vector3(standPole.position.x, 3.68 - cmToWorldLength(state.effectiveLengthCm) * 0.73, 0),
      view: [0.78, 0.6, 3.65], radius: 0.32, aim: 0.26, badgeY: 0.78, label: '⚠️ 推着放：偏摆撞架，本轮测量无效' }
  }, callbacks.onFaultViewChange);

  function cmToWorldLength(cm) {
    return cm * worldPerCm;
  }

  function syncGeometry() {
    const { effectiveLengthCm, amplitude, countPerHalfSwing } = pendulumFaultParameters(state.lengthCm, state.faultType);
    state.periodSec = computePendulumPeriod(effectiveLengthCm, state.gravity);
    state.effectiveLengthCm = effectiveLengthCm;
    state.amplitude = amplitude;
    state.countPerHalfSwing = countPerHalfSwing;
    const len = cmToWorldLength(effectiveLengthCm);
    state.effectiveMass = state.faultType === 'mixed_variables' ? (state.mass === 'heavy' ? 'light' : 'heavy') : state.mass;
    const massSpec = MASS_MAP[state.effectiveMass];

    bobMesh.scale.setScalar(massSpec.radius);
    setRopeLength(len);
    if (principle) {
      lengthGuide.scale.y = len;
      centerGuide.position.y = -len;
    }

    bobMat.color.setHex(massSpec.color);
    bobMat.metalness = massSpec.metalness;
    bobMat.roughness = massSpec.roughness;

    knot.visible = state.faultType === 'shortened_knot';
    knot.position.y = -len * 0.22;
    const nominalLength = cmToWorldLength(state.lengthCm);
    pointerMesh.position.y = pivotNode.position.y - nominalLength;
    guideGeo.attributes.position.setY(1, -nominalLength).setY(2, -nominalLength);
    guideGeo.attributes.position.needsUpdate = true;
    guideLine.computeLineDistances();
    originalHeight.position.y = pointerMesh.position.y;
    angleDial.scale.setScalar(len);

    // Keep the real stand within reach even for a short cord in the impact demonstration.
    standPole.position.x = state.faultType === 'push_release' ? Math.max(-1.18, 0.18 - len * 0.76) : -1.18;
    basePlate.position.x = standPole.position.x + 0.33;
    clamp.position.x = standPole.position.x;
    crossBar.position.x = (standPole.position.x + 0.42) * 0.5;
    crossBar.scale.y = (0.65 - standPole.position.x) / 1.85;

    const comparison = PENDULUM_COMPARISONS[state.compareMode];
    const badgeText = `摆长 ${state.lengthCm} cm（悬点→球心）`;
    if (lengthBadge?.name !== badgeText) {
      if (lengthBadge) {
        lengthBadge.removeFromParent();
        lengthBadge.material.map.dispose();
        lengthBadge.material.dispose();
      }
      lengthBadge = createBadgeSprite(badgeText, { bg: '#f5faff', border: '#a7c2da', textColor: '#173655', scale: 1.76 });
      scene.add(lengthBadge);
    }
    lengthBadge.position.set(-0.68, pivotNode.position.y - nominalLength * 0.54, 0.02);
    lengthBadge.visible = !comparison;
    pairedApparatus.visible = Boolean(comparison);
    singleApparatus.forEach((part) => { part.visible = !comparison; });
    if (comparison) pair.forEach(({ cord, rod, weights, hook, discs, clock }, index) => {
      const rodLength = cmToWorldLength(30);
      const length = rodLength * comparison.lengths[index] / 30;
      const isRod = state.compareMode === 'center';
      cord.visible = hook.visible = !isRod;
      rod.visible = isRod;
      cord.scale.y = length;
      cord.position.y = -length / 2;
      rod.scale.y = rodLength;
      rod.position.y = -rod.scale.y / 2;
      weights.position.y = -length;
      hook.position.y = discs.length * 0.05 + 0.028;
      discs.forEach((disc, i) => {
        disc.visible = !isRod || i === 0;
        disc.position.y = isRod ? 0 : (i - (discs.length - 1) / 2) * 0.095;
      });
      clock.periodSec = computePendulumPeriod(comparison.lengths[index], state.gravity);
    });
    const standardLength = cmToWorldLength(state.lengthCm);
    const referenceCord = standardLength - MASS_MAP[state.mass].radius;
    referenceRope.position.y = -referenceCord / 2;
    referenceRope.scale.y = referenceCord;
    referenceBob.position.y = -standardLength;
    referenceBob.scale.setScalar(MASS_MAP[state.mass].radius);
  }

  function setRopeLength(len) {
    const cord = len - bobMesh.scale.x;
    stringMesh.scale.set(1, cord, 1);
    stringMesh.position.y = -cord / 2;
    bobMesh.position.y = -len;
  }

  syncGeometry();

  let animTime = 0;
  let nextTurnTime = 0;
  let lastNow = performance.now();
  let showReference = false;
  let repairPose;
  const pushDirection = new THREE.Vector3();
  const pushVelocity = new THREE.Vector3();
  const pushForce = new THREE.Vector3();
  const bottom = new THREE.Vector3(0, -1, 0);
  const contactNormal = new THREE.Vector3();
  let impactAt = -Infinity;

  function resetMotion() {
    animTime = 0;
    pushDirection.set(Math.sin(state.amplitude), -Math.cos(state.amplitude), 0);
    const kick = Math.PI * 2 / state.periodSec;
    pushVelocity.set(-Math.cos(state.amplitude) * kick, -Math.sin(state.amplitude) * kick, kick * 0.08);
    state.collisionCount = 0;
    state.stopped = false;
    impactAt = -Infinity;
    flashes.forEach((flash) => { flash.started = -Infinity; });
    for (const side of pair) {
      side.clock.swingCount = 0;
      side.nextTurn = side.clock.periodSec / 2;
    }
  }
  resetMotion();

  function advancePushedBob(dt, now) {
    if (state.stopped || dt === 0) return;
    const length = cmToWorldLength(state.effectiveLengthCm);
    const poleX = standPole.position.x - pendulumPivot.position.x;
    const contactDistance = 0.052 + MASS_MAP[state.mass].radius;
    const omega = Math.PI * 2 / state.periodSec;
    const steps = Math.ceil(dt * 240);
    const step = dt / steps;
    for (let i = 0; i < steps; i++) {
      pushForce.copy(bottom).addScaledVector(pushDirection, pushDirection.y);
      pushVelocity.addScaledVector(pushForce, omega ** 2 * step);
      pushVelocity.multiplyScalar(Math.exp(-(state.collisionCount ? 1.08 : 0.22) * step));
      pushDirection.addScaledVector(pushVelocity, step).normalize();
      pushVelocity.addScaledVector(pushDirection, -pushDirection.dot(pushVelocity));

      const x = pushDirection.x * length - poleX;
      const z = pushDirection.z * length;
      const distance = Math.hypot(x, z);
      if (distance >= contactDistance) continue;
      contactNormal.set(x / distance, 0, z / distance);
      pushDirection.x = (poleX + contactNormal.x * contactDistance) / length;
      pushDirection.z = contactNormal.z * contactDistance / length;
      pushDirection.y = -Math.sqrt(Math.max(0, 1 - pushDirection.x ** 2 - pushDirection.z ** 2));
      impactPulse.position.set(standPole.position.x + contactNormal.x * 0.052,
        pendulumPivot.position.y + length * pushDirection.y, contactNormal.z * 0.052);
      // Reflect the incoming velocity in the rope's tangent plane, with energy lost at impact.
      contactNormal.addScaledVector(pushDirection, -pushDirection.dot(contactNormal)).normalize();
      const incoming = pushVelocity.dot(contactNormal);
      if (incoming < 0) {
        pushVelocity.addScaledVector(contactNormal, -1.58 * incoming);
        state.collisionCount++;
        callbacks.onSound?.('impact');
        impactAt = now;
      }
      pushVelocity.addScaledVector(pushDirection, -pushDirection.dot(pushVelocity));
    }
    if (Math.hypot(pushDirection.x, pushDirection.z, pushVelocity.length() / omega) < 0.018) {
      pushDirection.copy(bottom);
      state.stopped = true;
    }
  }

  function emitHud() {
    callbacks.onHudUpdate?.(getState());
  }

  function start15sTimer() {
    lastNow = performance.now();
    state.paused = false;
    state.timerRunning = true;
    state.timerElapsed = 0;
    state.swingCount = 0;
    state.canRecord = false;
    nextTurnTime = state.periodSec / 2;
    resetMotion();
    emitHud();
  }

  function recordCurrent() {
    if (!state.canRecord) return false;
    const gLabel = state.gravity === 'moon' ? '月球 (1.62 m/s²)' : '地球 (9.8 m/s²)';
    const massLabel = MASS_MAP[state.mass].label;
    const comparison = PENDULUM_COMPARISONS[state.compareMode];
    if (comparison) {
      callbacks.onRecordExperiment?.({
        condition: `${comparison.label} · ${comparison.sides.join(' / ')} · ${gLabel}`,
        observation: `15 秒实测：左摆 ${pair[0].clock.swingCount} 次 · 右摆 ${pair[1].clock.swingCount} 次`,
        conclusion: '待多组对照后归纳'
      });
      return true;
    }
    const mixed = state.faultType === 'mixed_variables';
    const pushed = state.faultType === 'push_release';
    callbacks.onRecordExperiment?.({
      condition: `摆长 ${state.lengthCm} cm · ${massLabel} · ${gLabel}${mixed ? ` → ${state.effectiveLengthCm} cm · ${MASS_MAP[state.effectiveMass].label}` : ''}`,
      observation: pushed ? `15 秒内撞架 ${state.collisionCount} 次${state.stopped ? '，已停摆' : ''}` : `15 秒实测 ${state.swingCount} 次`,
      conclusion: pushed ? '撞架改变了摆动过程，本轮计时无效' : mixed ? '同时改变两个条件，结论作废' : '待多组对照后归纳'
    });
    return true;
  }

  function applyControl(cmd = {}) {
    const { lengthCm, mass, gravity, faultType, compareMode } = state;
    const previousLength = -bobMesh.position.y;
    const previousAmplitude = state.amplitude;
    if (cmd.resetFault || cmd.faultType === 'none') state.faultType = 'none';
    if (Object.hasOwn(FAULTS.pendulum, cmd.faultType)) state.faultType = cmd.faultType;
    if (cmd.compareMode === 'none' || Object.hasOwn(PENDULUM_COMPARISONS, cmd.compareMode)) state.compareMode = cmd.compareMode;
    if (state.faultType !== 'none') state.compareMode = 'none';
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
    const changed = state.lengthCm !== lengthCm || state.mass !== mass || state.gravity !== gravity || state.faultType !== faultType || state.compareMode !== compareMode;
    if (changed || cmd.restart) {
      state.timerRunning = false;
      state.timerElapsed = state.swingCount = 0;
      state.canRecord = false;
      resetMotion();
      if (cmd.restart || compareMode !== state.compareMode || state.faultType === 'push_release') state.paused = false;
    }
    if (compareMode !== state.compareMode && state.faultType === 'none' && !cmd.revealVisuals) {
      if (state.compareMode === 'none') resetCamera();
      else rig.focusCamera([0.1, 2.82, 6.65], [0, 1.97, 0]);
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
      massLabel: MASS_MAP[state.effectiveMass].label,
      comparisonCounts: state.compareMode === 'none' ? null : pair.map(({ clock }) => clock.swingCount)
    };
  }

  function animate(now) {
    const pushed = state.faultType === 'push_release';
    const elapsed = Math.max(0, (now - lastNow) / 1000) * state.speed;
    const simDt = state.paused ? 0 : pushed ? Math.min(0.12, elapsed) : elapsed;
    lastNow = now;
    if (state.compareMode === 'none' || state.timerRunning) animTime += simDt;
    if (pushed) advancePushedBob(simDt, now);
    if (state.timerRunning && !state.paused) {
      const count = state.swingCount;
      state.timerElapsed = Math.min(state.timerDuration, state.timerElapsed + simDt);
      // A turn at the opposite end counts as half a swing.
      if (state.compareMode !== 'none') {
        for (const side of pair) {
          side.clock.timerElapsed = state.timerElapsed;
          side.nextTurn = advancePendulumCounter(side.clock, side.nextTurn);
        }
      } else if (!pushed) nextTurnTime = advancePendulumCounter(state, nextTurnTime);
      for (let swing = count + state.countPerHalfSwing; swing <= state.swingCount; swing += state.countPerHalfSwing) {
        const wrong = state.faultType === 'half_as_one';
        if (wrong ? !showReference : !Number.isInteger(swing)) continue;
        const right = !wrong || swing % 2 === 0;
        const flash = flashes[wrong ? Number(right) : 2];
        const len = cmToWorldLength(state.effectiveLengthCm);
        flash.group.position.set(0.18 + (right ? 1 : -1) * Math.sin(state.amplitude) * len,
          3.68 - Math.cos(state.amplitude) * len, 0.16);
        flash.started = now;
        if (wrong) {
          const stepFlash = flashes[right ? 3 : 4];
          stepFlash.group.position.copy(flash.group.position);
          stepFlash.group.position.x += right ? 0.52 : -0.52;
          stepFlash.started = now;
        }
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
    if (pushed) pendulumPivot.quaternion.setFromUnitVectors(bottom, pushDirection);
    else pendulumPivot.rotation.set(0, 0, amplitude * Math.cos(phase));
    if (state.compareMode !== 'none') {
      for (const { pivot, clock } of pair) {
        pivot.rotation.z = state.amplitude * Math.cos(animTime * 2 * Math.PI / clock.periodSec);
      }
    }
    referencePivot.visible = showReference && state.faultType === 'mixed_variables';
    if (referencePivot.visible) {
      const refPeriod = computePendulumPeriod(state.lengthCm, state.gravity);
      referencePivot.rotation.z = state.amplitude * Math.cos(animTime * 2 * Math.PI / refPeriod);
    }
    const impactAge = (now - impactAt) / 560;
    impactPulse.visible = pushed && impactAge < 1;
    if (impactPulse.visible) {
      impactPulse.quaternion.copy(camera.quaternion);
      impactPulse.updatePulse(now / 1000);
      impactPulse.scale.setScalar(0.6 + impactAge * 1.35);
      impactPulse.children.forEach((mesh) => { mesh.material.opacity *= 1 - impactAge; });
    }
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

    updateFaultVisuals(now);
  }

  const unbindPicking = bindScenePicking(renderer.domElement, camera,
    () => state.compareMode === 'none' ? [bobMesh] : pair.flatMap(({ discs }) => discs.filter((disc) => disc.visible)), start15sTimer);
  emitHud();
  start(animate);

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
    resetCamera, captureSnapshot, getCameraView,
    focusFault,
    dispose() {
      unbindPicking();
      disposeFaultVisuals();
      rig.dispose();
    }
  };
}
