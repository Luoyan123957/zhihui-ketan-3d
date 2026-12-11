import { createMechanicsLesson } from './mechanics_lessons.js';
import * as THREE from 'three';
import { STUDIO_MODES } from '../data/studio_lessons.js';
import { FAULTS } from '../data/fault_inquiry.js';
import { gaugeIndication, inclineSample } from './fault_physics.js';
import { bindScenePicking, createExperimentStudio, createLabTable, createWoodTexture, createFaultVisuals, createPrincipleLayer, createBadgeSprite } from './scene_utils.js';
export { formatHudMetrics } from './scene_utils.js';

const { clamp, degToRad } = THREE.MathUtils;
const g = 9.8;
const mass = 0.5;
const trackLength = 4.1;
const distance = 2;
const travelScale = 1.485;
const armHalf = 2;
const ticksPerUnit = 2;
const inclineGaugeScale = 0.72;
const gaugeReach = 1.97;
const inclineStart = 0.48;
const inclineStop = trackLength - 0.33 - gaugeReach * inclineGaugeScale - 0.16;
const cartWeightForce = 0.1;
const maxPullForce = 3;
const inclineDuration = 2.7;
const comparisonHeight = 0.80;
const comparisonSpeed = 0.90;
export const SURFACES = {
  wood: { label: '光滑木板', friction: 0.16, rolling: 0.045 },
  towel: { label: '粗糙毛巾', friction: 0.48, rolling: 0.18 }
};

export function computePullForce(angle, friction) {
  const theta = degToRad(angle);
  return mass * g * (Math.sin(theta) + friction * Math.cos(theta));
}

export function createScene(container, callbacks = {}) {
  if (STUDIO_MODES[callbacks.mode]?.engine === 'mechanics') return createMechanicsLesson(container, callbacks);
  const rig = createExperimentStudio(container, {
    cameraPos: callbacks.mysteryLayout ? [-3.25, 4.6, 8.6] : [2.8, 4.2, 8.7], targetPos: [0, 0.85, 0],
    initialView: callbacks.initialView, lighting: 'daylight', maxDistance: 15
  });
  const { scene, camera, renderer, start, captureSnapshot, getCameraView } = rig;
  const state = {
    engine: 'mechanics', mode: 'inclined_plane', faultType: 'none', angle: 30, surface: 'wood', pullForce: 1.4,
    pivot: 0, leftSlot: 4, rightSlot: 4, leftWeights: 2, rightWeights: 2, running: false, paused: false, elapsed: 0, canRecord: false
  };

  const slate = new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.6 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xc2ced7, metalness: 0.72, roughness: 0.3 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.38, metalness: 0.2 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xef822f, roughness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ map: createWoodTexture('#c09260', '#a26b41'), roughness: 0.66 });
  const weightMat = new THREE.MeshStandardMaterial({ color: 0xe1b76e, roughness: 0.27, metalness: 0.65 });
  const towelMap = document.createElement('canvas');
  towelMap.width = towelMap.height = 128;
  const ctx = towelMap.getContext('2d');
  ctx.fillStyle = '#235354';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 2; y < 128; y += 4) {
    for (let x = 2; x < 128; x += 4) {
      ctx.fillStyle = (x + y) % 12 ? '#4a8c89' : '#6aa09a';
      ctx.fillRect(x + (y % 8), y, 2, 3);
    }
  }
  const cloth = new THREE.CanvasTexture(towelMap);
  cloth.colorSpace = THREE.SRGBColorSpace;
  const towel = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.97 });

  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    return part;
  }

  function box(x, y, z, mat, px = 0, py = 0, pz = 0) {
    return mesh(new THREE.BoxGeometry(x, y, z), mat, px, py, pz);
  }

  const platform = [
    createLabTable(scene, { width: 7.3, height: 0.28, depth: 3.6, material: slate }),
    createLabTable(scene, { width: 7.34, height: 0.034, depth: 3.64, top: 0.017, material: metal })
  ];
  const track = new THREE.Group();
  track.position.set(-2.1, 0.19, 0);
  scene.add(track);
  const deck = box(trackLength, 0.17, 1.48, wood, trackLength / 2, -0.09);
  track.add(deck);
  for (const x of [0.48, 3.45]) {
    track.add(box(0.04, 0.026, 1.45, orange, x, 0.012));
  }
  for (let i = 0; i <= 20; i++) {
    track.add(box(0.018, 0.009, i % 5 ? 0.09 : 0.19, metal, 0.48 + i * 0.1485, 0.005, 0.62));
  }
  const block = box(0.57, 0.38, 0.58, wood, 0.48, 0.2);
  block.add(box(0.08, 0.095, 0.12, metal, 0.32, 0.04));
  track.add(block);

  const support = box(0.14, 1, 0.25, metal);
  scene.add(support);
  const gauge = new THREE.Group();
  gauge.name = 'spring-dynamometer';
  gauge.scale.setScalar(inclineGaugeScale);
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x5dabbf, roughness: 0.25, transparent: true, opacity: 0.28, depthWrite: false });
  const gaugeBody = mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.25, 28, 1, true), sleeve, 1.12, 0, 0);
  gaugeBody.castShadow = false;
  gaugeBody.name = 'gauge-transparent-sleeve';
  gaugeBody.rotation.z = Math.PI / 2;
  const gaugeStart = 0.51;
  const gaugeWidth = 1.24;
  const zeroX = 1.585;
  const newtonStep = -0.187;
  const gaugeCanvas = document.createElement('canvas');
  gaugeCanvas.width = 1024;
  gaugeCanvas.height = 256;
  const dial = gaugeCanvas.getContext('2d');
  dial.fillStyle = '#10283b';
  dial.fillRect(0, 0, 1024, 256);
  dial.fillStyle = '#f7fafc';
  dial.fillRect(14, 13, 996, 230);
  dial.textAlign = 'center';
  dial.font = 'bold 44px sans-serif';
  for (let tick = 0; tick <= 25; tick++) {
    const major = tick % 5 === 0;
    const x = (zeroX + tick * newtonStep / 5 - gaugeStart) / gaugeWidth * 1024;
    dial.fillStyle = tick ? '#123148' : '#c51230';
    const width = tick ? (major ? 7 : 3) : 14;
    dial.fillRect(x - width / 2, 103, width, major ? 88 : 52);
    if (major) dial.fillText(`${tick / 5} N`, x, 79);
  }
  const gaugeMap = new THREE.CanvasTexture(gaugeCanvas);
  gaugeMap.colorSpace = THREE.SRGBColorSpace;
  const gaugeWindow = mesh(new THREE.PlaneGeometry(gaugeWidth, 0.37),
    new THREE.MeshBasicMaterial({ map: gaugeMap, toneMapped: false }), gaugeStart + gaugeWidth / 2, 0.02, 0.172);
  const casingGlow = new THREE.Mesh(new THREE.PlaneGeometry(gaugeWidth + 0.10, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xff2948, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  casingGlow.position.copy(gaugeWindow.position);
  casingGlow.position.z -= 0.008;
  const errorWidth = -newtonStep * 0.8;
  const errorBand = mesh(new THREE.PlaneGeometry(errorWidth, 0.146),
    new THREE.MeshBasicMaterial({ color: 0xff2648, transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false }),
    zeroX - errorWidth / 2, -0.041, 0.18);
  errorBand.name = 'gauge-zero-offset-band';
  const needle = box(0.018, 0.165, 0.016, new THREE.MeshBasicMaterial({ color: 0xe60032, toneMapped: false }), zeroX, -0.046, 0.194);
  needle.name = 'gauge-needle';
  gauge.add(gaugeBody, casingGlow, gaugeWindow, errorBand);
  const springPoints = [];
  for (let i = 0; i <= 96; i++) {
    const t = i / 96;
    springPoints.push(new THREE.Vector3(t, Math.cos(t * 16 * Math.PI) * 0.064, Math.sin(t * 16 * Math.PI) * 0.064));
  }
  const spring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPoints), 120, 0.013, 8, false), metal, 1.68);
  spring.name = 'gauge-enclosed-spring';
  const pullRing = mesh(new THREE.TorusGeometry(0.09, 0.018, 10, 28), metal, 1.86);
  pullRing.name = 'gauge-hand-pull-ring';
  const loadHook = mesh(new THREE.TorusGeometry(0.085, 0.017, 10, 26, Math.PI * 1.65), metal, 0.09);
  loadHook.rotation.z = 0.4;
  loadHook.name = 'gauge-load-hook';
  gauge.add(spring, needle, pullRing, loadHook, box(0.35, 0.025, 0.025, metal, 0.31), box(0.08, 0.028, 0.028, metal, 1.77));
  const settleAtStop = (progress) => {
    const brake = Math.max(0, (progress - 0.82) / 0.18);
    return progress + 0.18 * brake * brake * (1 - brake);
  };
  track.add(gauge);

  const comparison = new THREE.Group();
  comparison.name = 'slope-comparison';
  scene.add(comparison);
  const ramps = [15, 45].map((angle, index) => {
    const length = comparisonHeight / Math.sin(degToRad(angle));
    const worldLength = length * travelScale;
    const run = worldLength * Math.cos(degToRad(angle));
    const z = index === 0 ? -0.91 : 0.91;
    const ramp = new THREE.Group();
    ramp.name = 'slope-ramp-' + angle;
    ramp.position.set(2.0 - run, 0.19, z);
    ramp.rotation.z = degToRad(angle);
    const board = box(worldLength, 0.15, 1.13, wood, worldLength / 2, -0.08);
    const sample = block.clone();
    const color = index === 0 ? cyan : orange;
    sample.material = color;
    sample.name = 'slope-block-' + angle;
    const scale = gauge.clone();
    scale.scale.setScalar(index === 0 ? 0.52 : 0.35);
    const pointer = scale.getObjectByName('gauge-needle');
    const coil = scale.getObjectByName('gauge-enclosed-spring');
    scale.getObjectByName('gauge-zero-offset-band').visible = false;
    ramp.add(board, sample, scale);
    const ruler = box(worldLength, 0.019, 0.032, color, worldLength / 2, 0.013, 0.52);
    ramp.add(ruler);
    const rise = comparisonHeight * travelScale;
    const badge = createBadgeSprite(angle === 15 ? '15° 缓坡' : '45° 陡坡', {
      bg: index === 0 ? '#155e75' : '#9a4519', border: index === 0 ? '#94dae8' : '#fed7aa', scale: 1.30
    });
    badge.position.set(1.68, rise + 0.65, z);
    comparison.add(ramp, badge, box(0.12, rise, 0.24, metal, 1.94, rise / 2 + 0.19, z));
    return { angle, length, board, sample, scale, pointer, coil };
  });

  const gaugePoint = (x) => gauge.localToWorld(new THREE.Vector3(x, 0.04, 0.18));
  const { apply: revealFault, update: updateFaultVisuals, resetCamera, focusFault, dispose: disposeFaultVisuals } = createFaultVisuals(rig, {
    unzeroed_gauge: { point: () => gaugePoint(0.97), view: [-0.12, 0.33, 1.55], radius: 0.31, aim: 0.06, badgeY: 0.43,
      label: '⚠️ 静止未归零：已偏高 +0.80 N！' },
    jerky_pull: { point: () => gaugePoint(0.46), view: [-0.23, 0.58, 2.72], radius: 0.48, aim: 0.12, badgeY: 0.64, follow: true,
      label: '⚠️ 斜拉或猛拽：对比沿斜面匀速拉动！' },
    steep_rough: { point: [-0.68, 1.72, 0.18], view: [-1.18, 1.08, 5.25], radius: 0.61, aim: 0.24, badgeY: 1.13, scale: 2.65,
      label: '⚠️ 倾角过陡 + 摩擦过大：反而比直接提更费力！' }
  }, callbacks.onFaultViewChange);

  const car = new THREE.Group();
  car.add(box(0.68, 0.18, 0.6, cyan, 0, 0.19), box(0.38, 0.12, 0.5, orange, -0.08, 0.34));
  const wheels = [];
  for (const x of [-0.22, 0.22]) {
    for (const z of [-0.33, 0.33]) {
      const wheel = mesh(new THREE.CylinderGeometry(0.109, 0.109, 0.08, 16), slate, x, 0.12, z);
      wheel.rotation.x = Math.PI / 2;
      wheel.add(mesh(new THREE.SphereGeometry(0.05, 12, 10), metal, 0, z < 0 ? 0.05 : -0.05));
      wheels.push(wheel);
      car.add(wheel);
    }
  }
  track.add(car);

  const cartRig = new THREE.Group();
  const pulleyX = trackLength + 0.16;
  const pulleyY = 0.22;
  const pulleyRadius = 0.21;
  const ropeY = pulleyY + pulleyRadius;
  const ropeEndX = pulleyX + pulleyRadius;
  const towPoint = 0.38;
  car.add(box(0.1, 0.21, 0.085, metal, 0.33, ropeY - 0.095));
  for (const z of [-0.43, 0.43]) {
    cartRig.add(box(0.42, 0.065, 0.105, cyan, trackLength - 0.17, 0.012, z),
      box(0.11, 0.27, 0.09, cyan, trackLength - 0.09, 0.15, z),
      box(0.36, 0.095, 0.09, cyan, trackLength + 0.035, pulleyY, z));
  }
  const axle = mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.98, 16), metal, pulleyX, pulleyY);
  axle.rotation.x = Math.PI / 2;
  const pulley = new THREE.Group();
  pulley.position.set(pulleyX, pulleyY, 0);
  for (const z of [-0.065, 0, 0.065]) {
    const radius = z === 0 ? pulleyRadius - 0.019 : pulleyRadius + 0.026;
    const disc = mesh(new THREE.CylinderGeometry(radius, radius, 0.056, 32), z === 0 ? slate : metal, 0, 0, z);
    disc.rotation.x = Math.PI / 2;
    pulley.add(disc);
  }
  pulley.add(box(0.035, 0.13, 0.01, cyan, 0, 0.116, 0.095));

  const ropeSegment = new THREE.CylinderGeometry(0.014, 0.014, 1, 10);
  const towRope = mesh(ropeSegment, orange, 0, ropeY);
  towRope.rotation.z = -Math.PI / 2;
  const dropRope = mesh(ropeSegment, orange, ropeEndX);
  const bendRope = mesh(new THREE.TorusGeometry(pulleyRadius, 0.014, 8, 20, Math.PI / 2), orange, pulleyX, pulleyY);
  const hangingPan = new THREE.Group();
  const panTop = -0.4;
  const hook = mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16, 1.7 * Math.PI), metal, 0, 0.13);
  hook.rotation.z = Math.PI / 4;
  hangingPan.add(hook, mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.135, 12), metal, 0, 0.06),
    mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.053, 32), cyan));
  const smallWeight = new THREE.CylinderGeometry(0.048, 0.055, 0.031, 20);
  const cartWeights = Array.from({ length: Math.round(maxPullForce / cartWeightForce) }, (_, i) => {
    const angle = (i % 3) * Math.PI * 2 / 3 + Math.PI / 2;
    return mesh(smallWeight, weightMat, 0.121 * Math.cos(angle), 0.043 + Math.floor(i / 3) * 0.037, 0.121 * Math.sin(angle));
  });
  hangingPan.add(...cartWeights);
  cartRig.add(axle, pulley, towRope, dropRope, bendRope, hangingPan);
  track.add(cartRig);

  const lever = new THREE.Group();
  const fulcrum = mesh(new THREE.CylinderGeometry(0, 0.51, 1.23, 3), cyan, 0, 0.63);
  fulcrum.rotation.y = Math.PI / 6;
  lever.add(fulcrum);
  const arm = new THREE.Group();
  arm.position.y = 1.27;
  const ruler = new THREE.Group();
  arm.add(ruler);
  lever.add(arm);
  scene.add(lever);
  ruler.add(box(4.45, 0.29, 0.28, wood));
  const numbers = document.createElement('canvas');
  numbers.width = 1024;
  numbers.height = 64;
  const ink = numbers.getContext('2d');
  ink.textAlign = 'center';
  ink.font = 'bold 38px sans-serif';
  for (let i = -4; i <= 4; i++) {
    const x = (i / ticksPerUnit / 4.45 + 0.5) * numbers.width;
    ink.fillStyle = i ? '#111827' : '#a43617';
    ink.fillRect(x - 2, 3, 4, 14);
    ink.fillText(Math.abs(i), x, 55);
  }
  const slotMap = new THREE.CanvasTexture(numbers);
  slotMap.colorSpace = THREE.SRGBColorSpace;
  const slotLabels = mesh(new THREE.PlaneGeometry(4.45, 0.29),
    new THREE.MeshBasicMaterial({ map: slotMap, transparent: true, toneMapped: false }), 0, 0, 0.142);
  slotLabels.castShadow = false;
  slotLabels.name = 'lever-slot-numbers';
  ruler.add(slotLabels);
  const pans = [-armHalf, armHalf].map((x) => {
    const pan = new THREE.Group();
    pan.position.set(x, -0.14, 0);
    const tray = mesh(new THREE.CylinderGeometry(0.29, 0.24, 0.1, 32), cyan, 0, -0.55);
    pan.add(tray, mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.5, 12), metal, 0, -0.28));
    const weights = Array.from({ length: 5 }, (_, i) => mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.075, 20), weightMat, 0, -0.457 + i * 0.078));
    pan.add(...weights);
    ruler.add(pan);
    return { group: pan, weights, tray };
  });

  const angleGuide = callbacks.anatomy ? createPrincipleLayer(track, [
    ['坡度角 30° 基准', [0.12, 0.02, 0.71], [0.3, 0.26, 1.06], 1.37]
  ]) : null;
  const principle = callbacks.anatomy ? {
    inclined_plane: createPrincipleLayer(block, [
      ['拉力方向 →', [0.56, 0.11, 0.23], [1.28, 0.52, 0.28], 1.22],
      ['← 摩擦力方向', [-0.35, 0.05, 0.28], [-0.25, 0.63, 0.36], 1.28]
    ], [
      [[0.15, 0.13, 0.23], [0.84, 0.13, 0.23], [0.68, 0.22, 0.23]],
      [[-0.08, 0.04, 0.31], [-0.68, 0.04, 0.31], [-0.54, 0.13, 0.31]]
    ]),
    lever: createPrincipleLayer(arm, [
      ['支点', [0, 0, 0.14], [0, -0.44, 0.48], 0.86],
      ['阻力臂', [-1.11, 0, 0.16], [-1.25, 0.45, 0.1], 1.1],
      ['动力臂', [1.11, 0, 0.16], [1.25, 0.45, 0.1], 1.1]
    ], [[[-2, 0.17, 0.18], [0, 0.17, 0.18]], [[0, 0.24, 0.18], [2, 0.24, 0.18]]]),
    cart: createPrincipleLayer(car, [
      ['拉力方向 →', [0.43, 0.25, 0], [0.65, 0.66, 0.16]],
      ['← 滚动摩擦', [0, 0.04, 0.28], [-0.48, 0.4, 0.46], 1.2]
    ], [[[0.35, 0.29, 0.06], [0.92, 0.29, 0.06]]])
  } : null;
  let anatomyVisible = Boolean(principle);
  function setAnatomyVisible(visible) {
    anatomyVisible = visible;
    if (principle) {
      angleGuide.visible = visible && state.mode === 'inclined_plane' && state.angle === 30;
      for (const [mode, layer] of Object.entries(principle)) layer.visible = visible && state.mode === mode;
    }
  }

  const leftTicks = () => state.leftSlot + state.pivot * ticksPerUnit;
  const rightTicks = () => state.rightSlot - state.pivot * ticksPerUnit;
  const product = (ticks, count) => `${Number(ticks.toFixed(1))} 格 × ${count} 个 = ${Number((ticks * count).toFixed(1))}`;
  const leverComparison = () => `左：${product(leftTicks(), state.leftWeights)} · 右：${product(rightTicks(), state.rightWeights)}`;
  const getState = () => ({
    ...state,
    directForce: mass * g,
    inclinedForce: computePullForce(state.angle, SURFACES[state.surface].friction),
    gaugeReading,
    peakReading,
    pullAngle: THREE.MathUtils.radToDeg(gauge.rotation.z),
    slopes: state.mode === 'slope_compare' ? ramps.map(({ angle, length }) => ({
      angle, length, height: comparisonHeight,
      force: computePullForce(angle, SURFACES[state.surface].friction),
      traveled: Math.min(length, state.elapsed * comparisonSpeed)
    })) : null,
    leftMoment: state.leftWeights * leftTicks(),
    rightMoment: state.rightWeights * rightTicks(),
    leverComparison: leverComparison()
  });
  const emit = () => callbacks.onStateChange?.(getState());
  let traveled = 0;
  let movementStart = 0;
  let gaugeReading = 0;
  let peakReading = 0;
  let showOffsetBand = false;
  let repairPose;

  const pullSample = () => {
    const friction = SURFACES[state.surface].friction;
    const sample = inclineSample(state.faultType,
      computePullForce(state.angle, friction), state.elapsed / inclineDuration, distance, inclineDuration, mass);
    if (sample.pullAngle) {
      const angle = degToRad(sample.pullAngle);
      sample.force /= Math.cos(angle) + friction * Math.sin(angle);
    }
    return sample;
  };

  function resetView(animate = true) {
    if (state.mode === 'slope_compare') return rig.focusCamera([2.0, 5.2, 8.0], [-0.1, 0.47, 0], animate ? 600 : 0);
    if (state.mode === 'lever') return rig.focusCamera([0.15, 2.20, 4.55], [0, 0.95, 0], animate ? 600 : 0);
    if (state.mode !== 'cart') {
      return resetCamera(animate);
    }
    return rig.focusCamera([2.8, 3, 8.7], [0, -0.5, 0], animate ? 600 : 0);
  }

  function sync(now = performance.now()) {
    const incline = state.mode === 'inclined_plane';
    const cart = state.mode === 'cart';
    const repairProgress = repairPose ? THREE.MathUtils.smoothstep(now - repairPose.started, 0, 460) : 1;
    track.visible = incline || cart;
    comparison.visible = state.mode === 'slope_compare';
    if (comparison.visible) {
      ramps.forEach(({ length, angle, board, sample, scale, pointer, coil }) => {
        board.material = state.surface === 'wood' ? wood : towel;
        const walked = Math.min(length, state.elapsed * comparisonSpeed);
        const end = board.geometry.parameters.width - gaugeReach * scale.scale.x - 0.36;
        sample.position.x = THREE.MathUtils.lerp(0.29, end, settleAtStop(walked / length));
        scale.position.set(sample.position.x + 0.28, 0.235, 0);
        const force = state.running || state.canRecord ? computePullForce(angle, SURFACES[state.surface].friction) : 0;
        pointer.position.x = zeroX + Math.min(force, 5) * newtonStep;
        coil.scale.x = pointer.position.x - coil.position.x;
      });
    }
    setAnatomyVisible(anatomyVisible);
    lever.visible = state.mode === 'lever';
    deck.material = state.surface === 'wood' ? wood : towel;
    const angle = repairPose ? THREE.MathUtils.lerp(repairPose.angle, state.angle, repairProgress) : state.angle;
    track.rotation.z = incline ? degToRad(angle) : 0;
    support.visible = block.visible = gauge.visible = incline;
    car.visible = cartRig.visible = cart;
    for (const part of platform) {
      part.scale.x = cart ? 0.78 : 1;
      part.position.x = cart ? -0.8 : 0;
    }
    const contact = trackLength - 0.28;
    support.position.set(-2.1 + contact * Math.cos(track.rotation.z), 0.09 + contact * Math.sin(track.rotation.z) / 2, 0);
    support.scale.y = contact * Math.sin(track.rotation.z) + 0.12;
    const displacement = traveled * travelScale;
    block.position.x = inclineStart + displacement;
    if (incline) block.position.x = THREE.MathUtils.lerp(inclineStart, inclineStop, settleAtStop(traveled / distance));
    const sample = pullSample();
    gaugeReading = gaugeIndication(incline && (state.running || state.canRecord) ? sample.force : 0, state.faultType);
    gauge.rotation.z = repairPose ? THREE.MathUtils.lerp(repairPose.pullAngle, 0, repairProgress) : degToRad(sample.pullAngle ?? 0);
    peakReading = Math.max(peakReading, gaugeReading);
    const needleReading = repairPose ? THREE.MathUtils.lerp(repairPose.reading, gaugeReading, repairProgress) : gaugeReading;
    needle.position.x = zeroX + clamp(needleReading, 0, 5) * newtonStep;
    spring.scale.x = needle.position.x - spring.position.x;
    errorBand.visible = showOffsetBand && state.faultType === 'unzeroed_gauge' && !state.running && !state.canRecord;
    gaugeBody.material.emissive.setHex(0xff243c);
    const pullPulse = state.running && state.faultType === 'jerky_pull'
      ? clamp((gaugeReading - computePullForce(state.angle, SURFACES[state.surface].friction)) * 0.95, 0, 1) : 0;
    gaugeBody.material.emissiveIntensity = pullPulse * 2;
    casingGlow.material.opacity = pullPulse * 0.89;
    gauge.position.set(block.position.x + 0.33, 0.24, 0);
    car.position.x = block.position.x;
    if (cart) {
      const ropeStart = car.position.x + towPoint;
      const panY = panTop - displacement;
      const hookY = panY + 0.175;
      towRope.position.x = (ropeStart + pulleyX) / 2;
      towRope.scale.y = pulleyX - ropeStart;
      dropRope.position.y = (pulleyY + hookY) / 2;
      dropRope.scale.y = pulleyY - hookY;
      pulley.rotation.z = -displacement / pulleyRadius;
      hangingPan.position.set(ropeEndX, panY, 0);
      const weightCount = Math.round(state.pullForce / cartWeightForce);
      cartWeights.forEach((item, i) => { item.visible = i < weightCount; });
    }
    for (const wheel of wheels) wheel.rotation.y = -traveled * 14;
    fulcrum.position.x = arm.position.x = state.pivot;
    ruler.position.x = -state.pivot;
    pans[0].group.position.x = -state.leftSlot / ticksPerUnit;
    pans[1].group.position.x = state.rightSlot / ticksPerUnit;
    pans.forEach(({ weights }, i) => {
      weights.forEach((item, n) => { item.visible = n < (i === 0 ? state.leftWeights : state.rightWeights); });
    });
  }

  function recordCurrent() {
    const idleGauge = state.faultType === 'unzeroed_gauge' && !state.running && !state.canRecord;
    if (state.mode !== 'lever' && !state.canRecord && !idleGauge) return false;
    const s = getState();
    let row;
    if (state.mode === 'slope_compare') {
      row = { condition: '等高 0.80 m · 15° 缓坡 vs 45° 陡坡 · ' + SURFACES[s.surface].label,
        observation: s.slopes.map(({ angle, force, length }) => angle + '°：' + force.toFixed(2) + ' N，拉 ' + length.toFixed(2) + ' m').join(' · '),
        conclusion: '同样升高，缓坡拉力较小，拉动距离较长。' };
    } else if (state.mode === 'inclined_plane') {
      const reading = s.faultType === 'jerky_pull' ? s.peakReading : s.gaugeReading;
      row = { condition: '倾角 ' + s.angle + '° · ' + SURFACES[s.surface].label,
        observation: idleGauge ? '空载读数 ' + s.gaugeReading.toFixed(2) + ' N'
          : '竖直物重 ' + s.directForce.toFixed(2) + ' N · ' + (s.faultType === 'jerky_pull' ? '非匀速拉力峰值 ' : '斜面拉力 ') +
            reading.toFixed(2) + ' N' + (reading > 5 ? '（超量程，模型值）' : ''),
        conclusion: '待多组对照后归纳' };
    } else if (state.mode === 'lever') {
      row = { condition: '左 ' + s.leftWeights + ' 个 · 右 ' + s.rightWeights + ' 个 · 支点 ' + s.pivot.toFixed(1),
        observation: s.leverComparison,
        conclusion: '待多组对照后归纳' };
    } else {
      row = { condition: '牵引力 ' + s.pullForce.toFixed(1) + ' N · ' + SURFACES[s.surface].label,
        observation: traveled >= distance ? '行驶 2 m 用时 ' + s.elapsed.toFixed(2) + ' s' : '牵引力未克服模型设定的阻力，小车未起动',
        conclusion: '待多组对照后归纳' };
    }
    callbacks.onRecordExperiment?.(row);
    return true;
  }

  function applyControl(cmd = {}) {
    const previousFault = state.faultType;
    const previousAngle = state.angle;
    const condition = [state.mode, state.angle, state.surface, state.pullForce, state.faultType].join();
    const previousMode = state.mode;
    const selectedFault = Object.hasOwn(FAULTS.mechanics, cmd.faultType);
    if (cmd.resetFault || cmd.faultType === 'none') {
      if (state.faultType === 'steep_rough') { state.angle = 30; state.surface = 'wood'; }
      state.faultType = 'none';
    }
    if (['inclined_plane', 'lever', 'cart', 'slope_compare'].includes(cmd.mode)) {
      state.mode = cmd.mode;
      if (state.mode !== 'inclined_plane') state.faultType = 'none';
    }
    if (Object.hasOwn(SURFACES, cmd.surface)) state.surface = cmd.surface;
    for (const [key, min, max, precision] of [['angle', 15, 60, 1], ['pivot', -1.4, 1.4, 10], ['leftSlot', 1, 4, 1], ['rightSlot', 1, 4, 1],
      ['leftWeights', 0, 5, 1], ['rightWeights', 0, 5, 1], ['pullForce', 0.2, maxPullForce, 10]]) {
      if (Number.isFinite(cmd[key])) state[key] = Math.round(clamp(cmd[key], min, max) * precision) / precision;
    }
    state.pivot = clamp(state.pivot, -state.leftSlot / ticksPerUnit + 0.1, state.rightSlot / ticksPerUnit - 0.1);
    if (state.faultType === 'steep_rough' && (state.angle !== 55 || state.surface !== 'towel')) state.faultType = 'none';
    if (selectedFault) {
      state.faultType = cmd.faultType;
      state.mode = 'inclined_plane';
      state.angle = cmd.faultType === 'steep_rough' ? 55 : 30;
      state.surface = cmd.faultType === 'steep_rough' ? 'towel' : 'wood';
    }
    if (condition !== [state.mode, state.angle, state.surface, state.pullForce, state.faultType].join() || selectedFault || cmd.restart || (cmd.start && state.mode !== 'lever')) {
      repairPose = cmd.revealVisuals && previousFault !== 'none' && state.faultType === 'none' && state.mode === 'inclined_plane'
        ? { angle: previousAngle, reading: gaugeReading, pullAngle: gauge.rotation.z, started: performance.now(), start: cmd.start } : null;
      state.running = Boolean(cmd.start && state.mode !== 'lever' && !repairPose);
      state.paused = false;
      state.canRecord = false;
      peakReading = traveled = state.elapsed = 0;
      movementStart = performance.now();
    }
    if (state.running && typeof cmd.paused === 'boolean' && cmd.paused !== state.paused) {
      state.paused = cmd.paused;
      if (!state.paused) movementStart = performance.now() - state.elapsed * 1000;
    }
    if (typeof cmd.revealVisuals === 'boolean') showOffsetBand = cmd.revealVisuals;
    if (cmd.reset || previousMode !== state.mode) resetView();
    sync();
    revealFault(cmd, previousFault, state.faultType);
    if (cmd.record) recordCurrent();
    emit();
    return getState();
  }

  const unbindPicking = bindScenePicking(renderer.domElement, camera,
    () => state.mode === 'lever' ? pans.map(({ group }) => group) : state.mode === 'cart' ? [car] : comparison.visible ? ramps.map(({ sample }) => sample) : [block, gaugeBody],
    (hit, event) => {
      if (state.mode !== 'lever') {
        applyControl({ start: true });
        return;
      }
      const field = pans[0].group.getObjectById(hit.id) ? 'leftWeights' : 'rightWeights';
      const count = state[field];
      applyControl({ [field]: event.shiftKey ? count - 1 : (count + 1) % 6 });
    }
  );

  sync();
  start((now) => {
    if (repairPose) {
      sync(now);
      if (now - repairPose.started >= 780) {
        const { start } = repairPose;
        repairPose = null;
        if (start) applyControl({ start: true });
      }
    }
    if (state.running && !state.paused) {
      const cart = state.mode === 'cart';
      const acceleration = (state.pullForce - SURFACES[state.surface].rolling * mass * g) / mass;
      const duration = cart ? (acceleration <= 0 ? 1.2 : Math.sqrt(2 * distance / acceleration))
        : comparison.visible ? ramps[0].length / comparisonSpeed : inclineDuration;
      state.elapsed = clamp((now - movementStart) / 1000, 0, duration);
      traveled = cart ? Math.max(0, acceleration) * state.elapsed ** 2 / 2 : distance * pullSample().progress;
      const finished = state.elapsed === duration;
      if (finished) {
        if (!cart || acceleration > 0) traveled = distance;
        state.running = false;
        state.canRecord = true;
      }
      sync();
      if (finished) recordCurrent();
      emit();
    }
    if (lever.visible) {
      const s = getState();
      const delta = s.leftMoment - s.rightMoment;
      // Keep the visible arm within its physical end stops.
      arm.rotation.z += (clamp(delta * 0.08, -0.25, 0.25) - arm.rotation.z) * 0.12;
      for (const { group } of pans) group.rotation.z = -arm.rotation.z;
    }
    updateFaultVisuals(now);
  });
  return {
    getState, applyControl, recordCurrent, focusFault, resetCamera: resetView, captureSnapshot, getCameraView,
    setAnatomyVisible,
    focusAnatomy() {
      if (state.mode === 'lever') return rig.focusCamera([-2.4, 2.65, 4.65], [0, 1.25, 0]);
      if (state.mode === 'cart') return rig.focusCamera([1.2, 2.35, 4.56], [-0.78, 0.49, 0]);
      return rig.focusCamera([1.05, 3.25, 4.5], [-0.78, 1.05, 0]);
    },
    focusChallenge: () => rig.focusCamera([0, 2.75, 5.75], [0, 0.77, 0]),
    dispose() {
      unbindPicking();
      disposeFaultVisuals();
      // Detach the switchable material so traversal cannot dispose it twice.
      deck.material = wood;
      cloth.dispose();
      towel.dispose();
      rig.dispose();
    }
  };
}
