import * as THREE from 'three';
import { FAULTS } from '../data/fault_inquiry.js';
import { gaugeIndication, inclineSample } from './fault_physics.js';
import { bindScenePicking, createRendererAndControls, createWoodTexture, disposeSceneResources, setupStudioLighting } from './scene_utils.js';

const { clamp, degToRad } = THREE.MathUtils;
const g = 9.8;
const mass = 0.5;
const trackLength = 4.1;
const distance = 2;
const travelScale = 1.485;
const armHalf = 2;
const ticksPerUnit = 5;
const cartWeightForce = 0.1;
const maxPullForce = 3;
const inclineDuration = 2.7;
export const SURFACES = {
  wood: { label: '光滑木板', friction: 0.16, rolling: 0.045 },
  towel: { label: '粗糙毛巾', friction: 0.48, rolling: 0.18 }
};

export function computePullForce(angle, friction) {
  const theta = degToRad(angle);
  return mass * g * (Math.sin(theta) + friction * Math.cos(theta));
}

export function createScene(container, callbacks = {}) {
  const { scene, camera, renderer, controls, resetCamera, destroyResize } = createRendererAndControls(container, {
    cameraPos: [2.8, 4.2, 8.7], targetPos: [0, 0.85, 0], bgColor: 0xe9f0f6, minDistance: 3.4, maxDistance: 15
  });
  setupStudioLighting(scene, { keyIntensity: 2.05 });
  const state = {
    engine: 'mechanics', mode: 'inclined_plane', faultType: 'none', angle: 30, surface: 'wood', pullForce: 1.4,
    pivot: 0, leftWeights: 2, rightWeights: 2, running: false, elapsed: 0, canRecord: false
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

  const platform = [box(7.3, 0.28, 3.6, slate, 0, -0.14), box(7.34, 0.034, 3.64, metal)];
  scene.add(...platform);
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
  const gaugeBody = mesh(new THREE.CylinderGeometry(0.125, 0.125, 1, 24), cyan, 1.06, 0, 0);
  gaugeBody.rotation.z = Math.PI / 2;
  const gaugeWindow = box(0.84, 0.15, 0.045, slate, 1.06, 0.008, 0.112);
  gauge.add(gaugeBody, gaugeWindow);
  for (let i = 0; i <= 8; i++) {
    gauge.add(box(i ? 0.012 : 0.024, i % 2 ? 0.04 : 0.075, 0.008, i ? metal : cyan, 0.68 + i * 0.093, 0.045, 0.139));
  }
  const needle = box(0.028, 0.13, 0.014, orange, 0.66, 0, 0.145);
  const springPoints = [];
  for (let i = 0; i <= 96; i++) {
    const t = i / 96;
    springPoints.push(new THREE.Vector3(t, Math.cos(t * 16 * Math.PI) * 0.064, Math.sin(t * 16 * Math.PI) * 0.064));
  }
  const spring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPoints), 120, 0.013, 8, false), metal);
  gauge.add(spring, needle);
  track.add(gauge);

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
  ruler.add(box(4.45, 0.13, 0.28, wood));
  for (let i = -10; i <= 10; i++) {
    ruler.add(box(0.019, i % 5 ? 0.038 : 0.095, 0.011, i === 0 ? orange : slate, i / ticksPerUnit, 0.003, 0.146));
  }
  const pans = [-armHalf, armHalf].map((x) => {
    const pan = new THREE.Group();
    pan.position.set(x, -0.085, 0);
    const tray = mesh(new THREE.CylinderGeometry(0.29, 0.24, 0.1, 32), cyan, 0, -0.55);
    pan.add(tray, mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.5, 12), metal, 0, -0.28));
    const weights = Array.from({ length: 5 }, (_, i) => mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.075, 20), weightMat, 0, -0.457 + i * 0.078));
    pan.add(...weights);
    ruler.add(pan);
    return { group: pan, weights, tray };
  });

  const getState = () => ({
    ...state,
    directForce: mass * g,
    inclinedForce: computePullForce(state.angle, SURFACES[state.surface].friction),
    gaugeReading,
    peakReading,
    leftMoment: state.leftWeights * 0.1 * (armHalf + state.pivot),
    rightMoment: state.rightWeights * 0.1 * (armHalf - state.pivot)
  });
  const emit = () => callbacks.onStateChange?.(getState());
  let traveled = 0;
  let movementStart = 0;
  let gaugeReading = 0;
  let peakReading = 0;

  const pullSample = () => inclineSample(state.faultType,
    computePullForce(state.angle, SURFACES[state.surface].friction), state.elapsed / inclineDuration, distance, inclineDuration, mass);

  function resetView() {
    if (state.mode !== 'cart') {
      resetCamera();
      return;
    }
    camera.position.set(2.8, 3, 8.7);
    controls.target.set(0, -0.5, 0);
    controls.update();
  }

  function sync() {
    const incline = state.mode === 'inclined_plane';
    const cart = state.mode === 'cart';
    track.visible = incline || cart;
    lever.visible = state.mode === 'lever';
    deck.material = state.surface === 'wood' ? wood : towel;
    track.rotation.z = incline ? degToRad(state.angle) : 0;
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
    block.position.x = 0.48 + displacement;
    gaugeReading = gaugeIndication(incline && (state.running || state.canRecord) ? pullSample().force : 0, state.faultType);
    peakReading = Math.max(peakReading, gaugeReading);
    spring.scale.x = 0.22 + gaugeReading * 0.075;
    needle.position.x = 0.68 + gaugeReading * 0.11;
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
    pans.forEach(({ weights }, i) => {
      weights.forEach((item, n) => { item.visible = n < (i === 0 ? state.leftWeights : state.rightWeights); });
    });
  }

  function recordCurrent() {
    const idleGauge = state.faultType === 'unzeroed_gauge' && !state.running && !state.canRecord;
    if (state.mode !== 'lever' && !state.canRecord && !idleGauge) return false;
    const s = getState();
    let row;
    if (state.mode === 'inclined_plane') {
      row = { condition: '倾角 ' + s.angle + '° · ' + SURFACES[s.surface].label,
        observation: idleGauge ? '空载读数 ' + s.gaugeReading.toFixed(2) + ' N'
          : '直接提力 ' + s.directForce.toFixed(2) + ' N · ' + (s.faultType === 'jerky_pull'
            ? '非匀速拉力峰值 ' + s.peakReading.toFixed(2) + ' N' : '斜面拉力 ' + s.gaugeReading.toFixed(2) + ' N'),
        conclusion: '待多组对照后归纳' };
    } else if (state.mode === 'lever') {
      const leftTicks = Number(((armHalf + s.pivot) * ticksPerUnit).toFixed(1));
      const rightTicks = Number(((armHalf - s.pivot) * ticksPerUnit).toFixed(1));
      row = { condition: '左 ' + s.leftWeights + ' 个 · 右 ' + s.rightWeights + ' 个 · 支点 ' + s.pivot.toFixed(1),
        observation: `左 ${s.leftWeights} 个钩码 × ${leftTicks} 格 · 右 ${s.rightWeights} 个钩码 × ${rightTicks} 格`,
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
    const condition = [state.mode, state.angle, state.surface, state.pullForce, state.faultType].join();
    const wasCart = state.mode === 'cart';
    const selectedFault = Object.hasOwn(FAULTS.mechanics, cmd.faultType);
    if (cmd.resetFault || cmd.faultType === 'none') {
      if (state.faultType === 'steep_rough') { state.angle = 30; state.surface = 'wood'; }
      state.faultType = 'none';
    }
    if (['inclined_plane', 'lever', 'cart'].includes(cmd.mode)) {
      state.mode = cmd.mode;
      if (state.mode !== 'inclined_plane') state.faultType = 'none';
    }
    if (Object.hasOwn(SURFACES, cmd.surface)) state.surface = cmd.surface;
    for (const [key, min, max, precision] of [['angle', 15, 60, 1], ['pivot', -1.4, 1.4, 10], ['leftWeights', 0, 5, 1], ['rightWeights', 0, 5, 1], ['pullForce', 0.2, maxPullForce, 10]]) {
      if (Number.isFinite(cmd[key])) state[key] = Math.round(clamp(cmd[key], min, max) * precision) / precision;
    }
    if (state.faultType === 'steep_rough' && (state.angle !== 55 || state.surface !== 'towel')) state.faultType = 'none';
    if (selectedFault) {
      state.faultType = cmd.faultType;
      state.mode = 'inclined_plane';
      state.angle = cmd.faultType === 'steep_rough' ? 55 : 30;
      state.surface = cmd.faultType === 'steep_rough' ? 'towel' : 'wood';
    }
    if (condition !== [state.mode, state.angle, state.surface, state.pullForce, state.faultType].join() || selectedFault || (cmd.start && state.mode !== 'lever')) {
      state.running = Boolean(cmd.start && state.mode !== 'lever');
      state.canRecord = false;
      peakReading = traveled = state.elapsed = 0;
      movementStart = performance.now();
    }
    if (cmd.reset || wasCart !== (state.mode === 'cart')) resetView();
    sync();
    if (cmd.record) recordCurrent();
    emit();
    return getState();
  }

  const unbindPicking = bindScenePicking(renderer.domElement, camera,
    () => state.mode === 'lever' ? pans.map(({ group }) => group) : state.mode === 'cart' ? [car] : [block, gaugeBody],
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
  renderer.setAnimationLoop((now) => {
    if (state.running) {
      const cart = state.mode === 'cart';
      const acceleration = (state.pullForce - SURFACES[state.surface].rolling * mass * g) / mass;
      const duration = cart ? (acceleration <= 0 ? 1.2 : Math.sqrt(2 * distance / acceleration)) : inclineDuration;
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
      arm.rotation.z += (clamp(delta * 0.78, -0.25, 0.25) - arm.rotation.z) * 0.12;
      for (const { group } of pans) group.rotation.z = -arm.rotation.z;
    }
    controls.update();
    renderer.render(scene, camera);
  });
  return {
    getState, applyControl, recordCurrent, resetCamera: resetView,
    dispose() {
      renderer.setAnimationLoop(null);
      unbindPicking();
      controls.dispose();
      destroyResize();
      // Detach the switchable material so traversal cannot dispose it twice.
      deck.material = wood;
      cloth.dispose();
      towel.dispose();
      disposeSceneResources(scene, renderer);
      container.replaceChildren();
    }
  };
}
