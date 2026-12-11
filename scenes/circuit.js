import { createCircuitLesson } from './circuit_lessons.js';
import * as THREE from 'three';
import { STUDIO_MODES } from '../data/studio_lessons.js';
import { FAULTS } from '../data/fault_inquiry.js';
import { circuitSupply } from './fault_physics.js';
import {
  createExperimentStudio,
  createLabTable,
  createWoodTexture,
  createBatteryTexture,
  createBoardPlaqueTexture,
  createGlowTexture,
  createFaultVisuals,
  createPrincipleLayer,
  createPulseRing,
  bindScenePicking
} from './scene_utils.js';

export const CIRCUIT_MODES = {
  closed: { label: '正常通路（闭合发光）', statusText: '通路畅通 · 电流稳定流过灯丝' },
  open: { label: '开关断开（断路熄灭）', statusText: '开关抬起形成断路 · 电流停止' },
  short: { label: '正负极短路（危险警报）', statusText: '⚠️ 严重短路警报！电流绕过灯泡直接回流电池，电池急剧发热！' },
  test: { label: '导体与绝缘体测试', statusText: '闭合开关后更换测试夹中的样品' },
  fault: { label: '连接点故障（两线同接锡点）', statusText: '两根线都接底端锡点，电流绕过灯丝，灯泡不亮' }
};

export const TEST_MATERIALS = {
  copper: { name: '铜钥匙', conducts: true, color: 0xbf7c42 },
  iron: { name: '铁钉', conducts: true, color: 0xb6c3cd },
  eraser: { name: '橡皮', conducts: false, color: 0xef99a7 },
  plastic: { name: '塑料尺', conducts: false, color: 0x2ec5ec },
  graphite: { name: '铅笔芯', conducts: true, color: 0x36363e }
};

export function createScene(container, callbacks = {}) {
  if (STUDIO_MODES[callbacks.mode]?.engine === 'circuit') return createCircuitLesson(container, callbacks);
  const rig = createExperimentStudio(
    container,
    {
      cameraPos: callbacks.mysteryLayout ? [1.85, 5.25, 6.35] : [0, 4.6, 5.2],
      targetPos: [0, 0.35, 0],
      initialView: callbacks.initialView,
      lighting: 'darklab',
      maxDistance: 13
    }
  );
  const { scene, camera, renderer, start, captureSnapshot, getCameraView } = rig;
  const { apply: revealFault, update: updateFaultVisuals, resetCamera, focusFault, dispose: disposeFaultVisuals } = createFaultVisuals(rig, {
    reverse_battery: { point: [-1.75, 0.59, -0.15], view: [0.14, 1.63, 1.15], radius: 0.27, aim: 0.13, badgeY: 0.58,
      label: '⚡ + ⚔ + 正极相对，电压抵消！' },
    fault: { point: [1.78, 0.23, -0.15], view: [1.16, 0.79, 1.85], radius: 0.19, aim: 0.03, badgeY: 0.69,
      label: '❌ 两线同接锡点，电流绕过灯丝！' },
    short: { point: [-1.36, 0.47, -0.21], lookAt: [-1.36, 0.38, 0.37], view: [-0.26, 2.55, 2.58], radius: 0.65, badgeY: 0.96,
      label: '🚨 短路危险！电池急剧发烫！' },
    broken_filament: { point: [1.78, 0.70, -0.13], view: [0.51, 0.42, 1.36], radius: 0.13, aim: 0.03, badgeY: 0.43,
      label: '灯丝断开，电流无法通过' },
    loose_switch: { point: [0.57, 0.28, 0.92], view: [0.39, 0.77, 1.42], radius: 0.18, aim: 0.04, badgeY: 0.46,
      label: '闸刀未贴稳，触点时合时离' }
  }, callbacks.onFaultViewChange, '✅ 已修正：形成完整闭合回路！');

  const state = {
    mode: 'closed', // closed | open | short | fault
    faultType: 'none',
    batteries: 1,   // 1 | 2
    switchClosed: true,
    showFlow: true,
    material: 'none',
    temperatureC: 25,
    switchContact: false
  };
  let shortStarted = 0;
  let looseStarted = 0;
  let showCutaway = false;

  createLabTable(scene, { width: 6.2, depth: 4.2, material: new THREE.MeshStandardMaterial({
    map: createWoodTexture('#435771', '#22324a'),
    roughness: 0.72,
    metalness: 0.04
  }) });

  // 实验板铭牌
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.52),
    new THREE.MeshBasicMaterial({ map: createBoardPlaqueTexture('小学科学 · 简易电路台', '点击 3D 开关闸刀控制通断') })
  );
  plaque.rotation.x = -Math.PI / 2;
  plaque.position.set(0, 0.005, 1.68);
  scene.add(plaque);

  // 电池盒（左侧）
  const holderGroup = new THREE.Group();
  holderGroup.position.set(-1.75, 0, -0.15);
  scene.add(holderGroup);

  const holderBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.22, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
  );
  holderBase.position.y = 0.11;
  holderBase.castShadow = true;
  holderGroup.add(holderBase);

  const batteryTex = createBatteryTexture('1.5V 教学干电池');
  function createBatteryCell(zOffset) {
    const g = new THREE.Group();
    g.position.set(0, 0.38, zOffset);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 1.08, 24),
      new THREE.MeshStandardMaterial({ map: batteryTex, roughness: 0.38, metalness: 0.25 })
    );
    body.name = 'battery-jacket';
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    g.add(body);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xdb9754, metalness: 0.64, roughness: 0.3 })
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.x = 0.56;
    g.add(cap);
    const positiveBand = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 24),
      new THREE.MeshStandardMaterial({ color: 0xc62239, roughness: 0.42 }));
    positiveBand.rotation.z = Math.PI / 2;
    positiveBand.position.x = 0.539;
    g.add(positiveBand);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.024, 20),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.36 })
    );
    base.rotation.z = Math.PI / 2;
    base.position.x = -0.54;
    g.add(base);
    return g;
  }

  const cell1 = createBatteryCell(-0.28);
  const cell2 = createBatteryCell(0.28);
  holderGroup.add(cell1, cell2);

  // 短路红光警示灯与地面脉冲环
  const shortLight = new THREE.PointLight(0xef4444, 0, 4.5);
  shortLight.position.set(-1.75, 0.85, -0.15);
  scene.add(shortLight);

  const shortRingMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const shortRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 48), shortRingMat);
  shortRing.rotation.x = -Math.PI / 2;
  shortRing.position.set(-1.75, 0.02, -0.15);
  scene.add(shortRing);
  const heatRings = [0, 1].map(() => {
    const ring = createPulseRing(0.57, 0xff4a35);
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    ring.visible = false;
    return ring;
  });
  const heatHaze = new THREE.Group();
  heatHaze.name = 'short-heat-haze';
  heatHaze.visible = false;
  scene.add(heatHaze);
  const hazeTexture = createGlowTexture();
  for (let i = 0; i < 9; i++) {
    heatHaze.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTexture, color: 0xff9864,
      opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })));
  }
  const thermometerFace = document.createElement('canvas');
  thermometerFace.width = 512;
  thermometerFace.height = 128;
  const thermometerInk = thermometerFace.getContext('2d');
  const thermometerTexture = new THREE.CanvasTexture(thermometerFace);
  thermometerTexture.colorSpace = THREE.SRGBColorSpace;
  const thermometer = new THREE.Sprite(new THREE.SpriteMaterial({ map: thermometerTexture, depthTest: false, depthWrite: false, toneMapped: false }));
  thermometer.name = 'short-temperature-reading';
  thermometer.position.set(-2.66, 1.21, 0.04);
  thermometer.scale.set(1.44, 0.36, 1);
  thermometer.renderOrder = 998;
  thermometer.visible = false;
  scene.add(thermometer);

  function paintThermometer() {
    thermometerInk.clearRect(0, 0, 512, 128);
    thermometerInk.fillStyle = '#731b28';
    thermometerInk.strokeStyle = '#fb7185';
    thermometerInk.lineWidth = 5;
    thermometerInk.beginPath();
    thermometerInk.roundRect(5, 7, 502, 114, 25);
    thermometerInk.fill();
    thermometerInk.stroke();
    thermometerInk.fillStyle = '#fff';
    thermometerInk.textAlign = 'center';
    thermometerInk.font = 'bold 57px sans-serif';
    thermometerInk.fillText(`${state.temperatureC} °C`, 256, 65);
    thermometerInk.font = '27px "Microsoft YaHei", sans-serif';
    thermometerInk.fillText('电池发热预警 · 模拟', 256, 101);
    thermometerTexture.needsUpdate = true;
  }
  paintThermometer();

  // 3D 单刀开关（前景中间，支持鼠标直接点击切换）
  const switchGroup = new THREE.Group();
  switchGroup.position.set(0.15, 0, 0.92);
  scene.add(switchGroup);

  const switchBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.14, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  switchBase.position.y = 0.07;
  switchBase.castShadow = true;
  switchGroup.add(switchBase);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 16), brassMat);
  postL.position.set(-0.42, 0.2, 0);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 16), brassMat);
  postR.position.set(0.42, 0.2, 0);
  postR.name = 'switch-fixed-contact';
  switchGroup.add(postL, postR);

  const bladePivot = new THREE.Group();
  bladePivot.name = 'switch-moving-contact';
  bladePivot.position.set(-0.42, 0.26, 0);
  switchGroup.add(bladePivot);

  const bladeBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.09), brassMat);
  bladeBar.position.set(0.43, 0, 0);
  bladeBar.castShadow = true;
  const handleKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  handleKnob.rotation.z = Math.PI / 2;
  handleKnob.position.set(0.92, 0.03, 0);
  bladePivot.add(bladeBar, handleKnob);
  const contactFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: createGlowTexture(), color: 0xffbc66,
    opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  contactFlash.position.set(0.42, 0.28, 0.027);
  contactFlash.scale.setScalar(0.19);
  contactFlash.name = 'switch-contact-flash';
  contactFlash.visible = false;
  switchGroup.add(contactFlash);

  // 开关点击热区（不可见包围盒便于 Raycaster 命中）
  const switchHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.9, 0.95),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  switchHitbox.position.set(0, 0.45, 0);
  switchGroup.add(switchHitbox);

  // 灯座与透明玻璃罩 + 钨丝灯泡（右侧）
  const bulbGroup = new THREE.Group();
  bulbGroup.position.set(1.78, 0, -0.15);
  scene.add(bulbGroup);

  const socketBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.53, 0.59, 0.14, 28),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
  );
  socketBase.name = 'bulb-socket';
  socketBase.position.y = 0.07;
  socketBase.castShadow = true;
  bulbGroup.add(socketBase);

  const screwCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.206, 0.206, 0.18, 32),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.28 })
  );
  screwCollar.name = 'bulb-metal-collar';
  screwCollar.position.y = 0.357;
  bulbGroup.add(screwCollar);
  const bottomContact = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.27 }));
  bottomContact.scale.y = 0.36;
  bottomContact.name = 'bulb-bottom-tin-contact';
  bottomContact.position.y = 0.215;
  bulbGroup.add(bottomContact);
  const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.115, 0.045, 24),
    new THREE.MeshStandardMaterial({ color: 0x151c28, roughness: 0.8 }));
  insulator.position.y = 0.25;
  bulbGroup.add(insulator);
  for (let i = 0; i < 4; i++) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(0.209, 0.012, 8, 36), screwCollar.material);
    thread.rotation.x = Math.PI / 2;
    thread.position.y = 0.296 + i * 0.033;
    bulbGroup.add(thread);
  }

  const filamentMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xffb703,
    emissiveIntensity: 0,
    roughness: 0.3
  });
  const filamentCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 0.42, 0),
    new THREE.Vector3(-0.07, 0.66, 0),
    new THREE.Vector3(0, 0.74, 0.03),
    new THREE.Vector3(0.07, 0.66, 0),
    new THREE.Vector3(0.07, 0.42, 0)
  ]);
  const filament = new THREE.Mesh(new THREE.TubeGeometry(filamentCurve, 24, 0.016, 8, false), filamentMat);
  filament.name = 'intact-filament';
  const brokenFilament = new THREE.Group();
  brokenFilament.name = 'broken-filament';
  for (const [from, to] of [[0, 0.29], [0.71, 1]]) {
    const points = Array.from({ length: 9 }, (_, i) => filamentCurve.getPoint(THREE.MathUtils.lerp(from, to, i / 8)));
    const brokenWire = new THREE.CatmullRomCurve3(points);
    brokenFilament.add(new THREE.Mesh(new THREE.TubeGeometry(brokenWire, 16, 0.016, 8, false), filamentMat));
  }
  bulbGroup.add(filament, brokenFilament);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.5,
    depthWrite: false
  });
  const glassDome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 24), glassMat);
  glassDome.position.y = 0.66;
  bulbGroup.add(glassDome);

  const bulbLight = new THREE.PointLight(0xffdd75, 0, 7.5);
  bulbLight.position.set(1.78, 0.72, -0.15);
  scene.add(bulbLight);

  const glowSpriteMat = new THREE.SpriteMaterial({
    map: createGlowTexture(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glowSprite = new THREE.Sprite(glowSpriteMat);
  glowSprite.position.set(1.78, 0.68, -0.15);
  glowSprite.scale.set(1.8, 1.8, 1);
  scene.add(glowSprite);

  const point = (x, y, z) => new THREE.Vector3(x, y, z);
  function makeWire(points, colorHex, radius = 0.029) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, radius, 10, false),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 })
    );
    mesh.castShadow = true;
    scene.add(mesh);
    return { curve, mesh };
  }

  const switchEntry = point(-0.27, 0.20, 0.92);
  const switchExit = point(0.57, 0.20, 0.92);
  const clipRight = point(0.72, 0.29, -1.23);
  const clipLeft = point(-0.42, 0.29, -1.23);
  const sideJunction = point(1.78, 0.307, 0.068);
  const tinJunction = bulbGroup.position.clone().add(bottomContact.position);
  const rearBend = point(1.78, 0.215, -0.77);
  const wireBluePoints = [switchExit, point(1.1, 0.16, 0.79), point(1.67, 0.20, 0.48), sideJunction];
  const wireBlue = makeWire(wireBluePoints, 0x3b82f6);
  wireBlue.mesh.name = 'wire-to-bulb-thread';
  const wireAtBottom = makeWire([switchExit, point(2.45, 0.18, 0.77), point(2.44, 0.21, -0.165), tinJunction], 0x3b82f6);
  wireAtBottom.mesh.name = 'wire-to-bulb-tin-bypass';
  const testReturnRight = makeWire([tinJunction, rearBend, point(1.38, 0.17, -1.02), clipRight], 0x10b981);

  const sideContact = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), brassMat);
  sideContact.name = 'bulb-thread-contact';
  sideContact.position.copy(sideJunction);
  scene.add(sideContact);
  const looseTip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), brassMat);
  looseTip.position.copy(tinJunction);
  scene.add(looseTip);
  const repairWire = new THREE.Mesh(new THREE.BufferGeometry(), wireAtBottom.mesh.material);
  repairWire.visible = false;
  scene.add(repairWire);
  let repair = null;

  const packWiring = [false, true].map((twoCells) => {
    const positive = point(twoCells ? -0.598 : -1.15, 0.38, -0.15);
    const negative = point(twoCells ? -2.902 : -2.302, 0.38, -0.15);
    const springOuter = negative.clone().add(point(-0.135, 0, 0));
    const springPoints = Array.from({ length: 61 }, (_, i) => {
      const t = i / 60;
      const r = i === 0 || i === 60 ? 0 : 0.082 * Math.sin(Math.PI * t) ** 0.35;
      return negative.clone().lerp(springOuter, t).add(point(0, r * Math.cos(t * 10 * Math.PI), r * Math.sin(t * 10 * Math.PI)));
    });
    const spring = makeWire(springPoints, 0xcdd6e1, 0.012);
    spring.mesh.name = 'negative-battery-spring';
    const supply = makeWire([positive, positive.clone().add(point(0.12, 0, 0.07)),
      point(twoCells ? -0.36 : -0.92, 0.19, 0.56), switchEntry], 0xf24743);
    supply.mesh.name = 'wire-from-positive-cap';
    const rearRoute = [point(-1.55, 0.14, -1.01), point(springOuter.x, 0.26, -0.75), springOuter];
    const returns = makeWire([tinJunction, rearBend, point(0.47, 0.14, -1.10), ...rearRoute], 0x10b981);
    returns.mesh.name = 'wire-from-tin-to-negative-spring';
    const testReturnLeft = makeWire([clipLeft, ...rearRoute], 0x10b981);
    const jumper = makeWire([positive, positive.clone().add(point(0.14, 0.10, 0)),
      point(positive.x + 0.28, 0.60, 0.74), point((positive.x + negative.x) / 2, 0.64, 1.14),
      point(springOuter.x - 0.08, 0.53, 0.64), springOuter], 0xfb222d, 0.043);
    jumper.mesh.name = 'battery-short-jumper';
    jumper.mesh.material.emissive.setHex(0xef2029);
    jumper.mesh.material.emissiveIntensity = 0.48;
    return { positive, negative, spring, supply, returns, testReturnLeft, jumper };
  });

  const bypassLayer = new THREE.Group();
  bypassLayer.name = 'tin-point-bypass';
  scene.add(bypassLayer);
  const bypassMat = new THREE.MeshBasicMaterial({ color: 0xffcd63, depthTest: false, depthWrite: false, toneMapped: false });
  function markWire(curve, from, to) {
    const points = Array.from({ length: 21 }, (_, i) => curve.getPointAt(THREE.MathUtils.lerp(from, to, i / 20)));
    const path = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, 0.034, 8, false), bypassMat);
    path.renderOrder = 997;
    bypassLayer.add(path);
    return path;
  }
  markWire(wireAtBottom.curve, 0.77, 1);
  const returnMarks = packWiring.map(({ returns }) => markWire(returns.curve, 0, 0.13));

  const testSlot = new THREE.Group();
  testSlot.position.set(0.15, 0.14, -1.23);
  scene.add(testSlot);
  const slotBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, 0.62), holderBase.material);
  testSlot.add(slotBase);
  const clipL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.27), brassMat);
  const clipR = clipL.clone();
  clipL.position.set(-0.57, 0.15, 0);
  clipR.position.set(0.57, 0.15, 0);
  testSlot.add(clipL, clipR);
  const specimens = {};
  for (const [key, spec] of Object.entries(TEST_MATERIALS)) {
    const rod = key === 'iron' || key === 'graphite';
    const geometry = rod ? new THREE.CylinderGeometry(0.045, 0.045, 1.1, 14)
      : new THREE.BoxGeometry(1.12, 0.1, key === 'eraser' ? 0.31 : 0.17);
    const material = new THREE.MeshStandardMaterial({ color: spec.color, metalness: spec.conducts ? 0.48 : 0, roughness: 0.45 });
    const sample = new THREE.Mesh(geometry, material);
    if (rod) sample.rotation.z = Math.PI / 2;
    sample.position.y = 0.15;
    if (key === 'copper') {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 24), material);
      handle.rotation.x = Math.PI / 2;
      handle.position.x = -0.42;
      sample.add(handle);
    }
    sample.castShadow = true;
    specimens[key] = sample;
    testSlot.add(sample);
  }
  // Use the actual cable centerlines and the conductive parts to trace each loop.
  const line = (from, to) => new THREE.LineCurve3(from, to);
  const switchPath = new THREE.CatmullRomCurve3([switchEntry,
    point(-0.27, 0.27, 0.92), point(0.57, 0.27, 0.92), switchExit]);
  const bulbPath = new THREE.CurvePath();
  const bottomLead = point(1.85, 0.42, -0.15);
  const sideLead = point(1.71, 0.42, -0.15);
  const sideStem = new THREE.CatmullRomCurve3([sideJunction, point(1.71, 0.307, -0.15), sideLead]);
  bulbPath.add(sideStem);
  bulbPath.add(new THREE.CatmullRomCurve3(filamentCurve.points.map((p) => p.clone().add(bulbGroup.position))));
  const bottomStem = new THREE.CatmullRomCurve3([bottomLead, point(1.80, 0.29, -0.15), tinJunction]);
  bulbPath.add(bottomStem);
  const stemMaterial = new THREE.MeshStandardMaterial({ color: 0xaab3c2, metalness: 0.65, roughness: 0.35 });
  for (const stem of [sideStem, bottomStem]) {
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 16, 0.013, 8, false), stemMaterial));
  }

  function runPath(...parts) {
    const path = new THREE.CurvePath();
    for (const part of parts) path.add(part);
    return path;
  }

  const paths = packWiring.map(({ positive, negative, spring, supply, returns, testReturnLeft, jumper }) => {
    const battery = line(negative, positive);
    const tail = [new THREE.CatmullRomCurve3([...spring.curve.points].reverse()), battery];
    return {
      closed: runPath(supply.curve, switchPath, wireBlue.curve, bulbPath, returns.curve, ...tail),
      test: runPath(supply.curve, switchPath, wireBlue.curve, bulbPath, testReturnRight.curve,
        line(clipRight, clipLeft), testReturnLeft.curve, ...tail),
      fault: runPath(supply.curve, switchPath, wireAtBottom.curve, returns.curve, ...tail),
      short: runPath(jumper.curve, ...tail)
    };
  });

  const normalParticleCount = 27;
  const particleCount = 52;
  const principle = callbacks.anatomy ? createPrincipleLayer(bulbGroup, [
    ['钨丝发光点', [0, 0.72, 0.03], [-0.65, 1.11, 0.02], 0.95],
    ['侧壁金属点', [0, 0.307, 0.218], [-0.82, 0.53, 0.28], 0.95],
    ['底端锡点', [0, 0.215, 0], [0.68, 0.22, 0.58], 0.9]
  ]) : null;
  const pathLines = principle ? paths.map((pack) => Object.fromEntries(['closed', 'test'].map((mode) => [mode,
    createPrincipleLayer(scene, [], [pack[mode].getSpacedPoints(96).map((p) => p.toArray())])
  ]))) : [];

  const electronGroup = new THREE.Group();
  electronGroup.name = 'circuit-current-particles';
  scene.add(electronGroup);
  const electronMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const electronGeo = new THREE.SphereGeometry(0.041, 12, 10);
  const electrons = [];
  for (let i = 0; i < particleCount; i++) {
    const p = new THREE.Mesh(electronGeo, electronMat);
    electronGroup.add(p);
    electrons.push({ mesh: p, normalPhase: i / normalParticleCount, shortPhase: i / particleCount });
  }

  let flowPhase = 0;

  function isLampLit() {
    return circuitSupply(state.batteries, state.faultType).effectiveVoltage > 0 && state.switchClosed
      && state.faultType !== 'broken_filament' && (state.faultType !== 'loose_switch' || state.switchContact)
      && (state.mode === 'closed' || (state.mode === 'test' && Boolean(TEST_MATERIALS[state.material]?.conducts)));
  }

  function syncBulbMaterials() {
    const wrongContact = state.faultType === 'fault' && showCutaway;
    bypassLayer.visible = wrongContact;
    for (const [material, opacity] of [[socketBase.material, wrongContact || principle?.visible ? 0.24 : 1],
      [screwCollar.material, wrongContact ? 0.30 : 1]]) {
      const transparent = opacity < 1;
      if (transparent !== material.transparent) material.needsUpdate = true;
      material.transparent = transparent;
      material.opacity = opacity;
      material.depthWrite = !transparent;
    }
  }

  function syncCircuitState() {
    const testing = state.mode === 'test';
    const shorting = state.mode === 'short';
    const index = state.batteries - 1;
    pathLines.forEach((layers, i) => {
      for (const [mode, layer] of Object.entries(layers)) {
        layer.visible = principle.visible && isLampLit() && i === index && mode === state.mode;
      }
    });
    testSlot.visible = testReturnRight.mesh.visible = testing;
    packWiring.forEach(({ spring, supply, returns, testReturnLeft, jumper }, i) => {
      const active = i === index;
      spring.mesh.visible = active;
      supply.mesh.visible = active && !shorting;
      returns.mesh.visible = active && !testing && !shorting;
      testReturnLeft.mesh.visible = active && testing;
      jumper.mesh.visible = active && shorting;
      jumper.mesh.position.y = 0;
      returnMarks[i].visible = active;
    });
    for (const [name, sample] of Object.entries(specimens)) sample.visible = name === state.material;
    const twoCells = state.batteries === 2;
    const { reversed, secondCellAngle } = circuitSupply(state.batteries, state.faultType);
    cell2.visible = twoCells;
    holderBase.scale.x = twoCells ? 1.58 : 1;
    cell1.position.set(twoCells ? -0.6 : 0, 0.38, 0);
    cell2.position.set(twoCells && !reversed ? 0.552 : 0.6, 0.38, 0);
    cell2.rotation.y = secondCellAngle;
    wireAtBottom.mesh.visible = state.faultType === 'fault';
    looseTip.visible = wireAtBottom.mesh.visible;
    looseTip.position.copy(tinJunction);
    repairWire.visible = false;
    wireBlue.mesh.visible = !shorting && !wireAtBottom.mesh.visible;
    filament.visible = state.faultType !== 'broken_filament';
    brokenFilament.visible = !filament.visible;
    syncBulbMaterials();

    if (state.mode === 'open') {
      state.switchClosed = false;
    } else if (state.mode === 'closed') {
      state.switchClosed = true;
    }

    updateLamp();
    callbacks.onStateChange?.(getState());
  }

  function updateLamp() {
    const isLit = isLampLit() && !repair;
    const brightness = isLit ? (state.faultType === 'loose_switch' ? 0.22 : state.batteries === 2 ? 1.0 : 0.56) : 0;

    const closeStudy = Boolean(principle?.visible);
    filamentMat.emissiveIntensity = brightness * (closeStudy ? 1.85 : 4.5);
    filamentMat.color.setHex(isLit ? 0xfef08a : 0x64748b);
    bulbLight.intensity = brightness * (closeStudy ? 1.4 : 4.6);
    glowSpriteMat.opacity = brightness * (closeStudy ? 0.16 : 0.85);
    glowSprite.scale.setScalar(closeStudy ? 0.78 : 1.3 + brightness * 1.1);

  }

  function recordCurrent(tag = '记录电路实验') {
    const { modeLabel, statusText, effectiveVoltage } = getState();
    const isLit = isLampLit();
    if (state.mode === 'test' && (!TEST_MATERIALS[state.material] || !state.switchClosed)) return false;
    const lightDesc = isLit
      ? (state.batteries === 2 ? '小灯泡强烈明亮（3.0V）' : '小灯泡正常发亮（1.5V）')
      : '小灯泡熄灭';
    if (typeof callbacks.onRecordExperiment === 'function') {
      callbacks.onRecordExperiment({
        condition: `${state.batteries} 节电池 · ${modeLabel}${state.mode === 'test' ? ' · ' + TEST_MATERIALS[state.material].name : ''}`,
        observation: state.mode === 'test' ? `${lightDesc}；${isLit ? '有电子流' : '无电子流'}`
          : state.mode === 'short' ? `${lightDesc}；电池模拟温度 ${state.temperatureC} °C` : `${lightDesc}；${statusText}`,
        conclusion: state.mode === 'test' ? '待多组对照后归纳' : state.mode === 'short'
          ? '短路会瞬间产生大电流危害电池，严禁连接正负极！'
          : (effectiveVoltage === 0 ? '同规格电池反向串联，电动势抵消' : isLit ? '闭合回路且电源充足时电流通过灯丝发光' : '灯丝两端未形成有效通路')
      });
    }
    return tag;
  }

  function applyControl(cmd = {}) {
    const previousFault = state.faultType;
    const wasClosed = state.switchClosed;
    const wasShort = state.mode === 'short';
    if ((cmd.resetFault || cmd.faultType === 'none') && state.faultType !== 'none') {
      state.faultType = 'none';
      state.mode = 'closed';
      state.switchClosed = true;
    }
    if (Object.hasOwn(CIRCUIT_MODES, cmd.mode)) {
      state.faultType = cmd.mode === 'fault' ? 'fault' : 'none';
      state.mode = cmd.mode;
      if (cmd.mode === 'open') state.switchClosed = false;
      if (cmd.mode === 'closed' || cmd.mode === 'test') state.switchClosed = true;
    }
    if (typeof cmd.switchClosed === 'boolean') {
      state.switchClosed = cmd.switchClosed;
      if (state.mode === 'closed' || state.mode === 'open') {
        state.mode = cmd.switchClosed ? 'closed' : 'open';
      }
    }
    if (typeof cmd.batteries === 'number') {
      state.batteries = cmd.batteries >= 2 ? 2 : 1;
      if (state.batteries === 1 && state.faultType === 'reverse_battery') state.faultType = 'none';
    }
    if (cmd.material === 'none' || Object.hasOwn(TEST_MATERIALS, cmd.material)) {
      state.faultType = 'none';
      state.material = cmd.material;
      state.mode = 'test';
    }
    if (typeof cmd.showFlow === 'boolean') {
      state.showFlow = cmd.showFlow;
    }
    if (Object.hasOwn(FAULTS.circuit, cmd.faultType)) {
      state.faultType = cmd.faultType;
      state.mode = ['short', 'fault'].includes(cmd.faultType) ? cmd.faultType : 'closed';
      state.switchClosed = true;
      if (cmd.faultType === 'reverse_battery' || cmd.faultType === 'fault') state.batteries = 2;
      state.showFlow = true;
    }
    if (previousFault !== state.faultType) {
      looseStarted = performance.now();
      state.switchContact = false;
      showCutaway = false;
      repair = cmd.revealVisuals && previousFault !== 'none' && isLampLit()
        ? { fault: previousFault, started: performance.now() } : null;
    }
    if (typeof cmd.revealVisuals === 'boolean') showCutaway = cmd.revealVisuals;
    if (state.mode === 'short' ? !wasShort || cmd.faultType === 'short' || cmd.mode === 'short' : wasShort) {
      shortStarted = performance.now();
      state.temperatureC = 25;
      paintThermometer();
    }
    syncCircuitState();
    if (state.switchClosed !== wasClosed) callbacks.onSound?.('switch');
    revealFault(cmd, previousFault, state.faultType);
    if (cmd.record) {
      recordCurrent('AI记录');
    }
    if (cmd.reset) {
      resetCamera();
    }
    return getState();
  }

  function getState() {
    const modeInfo = CIRCUIT_MODES[state.mode] || CIRCUIT_MODES.closed;
    const fault = FAULTS.circuit[state.faultType];
    return {
      engine: 'circuit',
      ...state,
      modeLabel: fault?.label || modeInfo.label,
      statusText: fault?.effect || modeInfo.statusText,
      effectiveVoltage: circuitSupply(state.batteries, state.faultType).effectiveVoltage,
      isLit: isLampLit(),
      isShortAlarm: state.mode === 'short'
    };
  }

  const unbindPicking = bindScenePicking(renderer.domElement, camera,
    () => callbacks.canManipulate?.() === false ? [] : [switchHitbox, holderGroup, socketBase, testSlot],
    (object) => {
      if (object === switchHitbox) applyControl({ switchClosed: !state.switchClosed });
      else if (object === socketBase) applyControl({ mode: state.mode === 'fault' ? 'closed' : 'fault' });
      else if (holderGroup.getObjectById(object.id)) applyControl({ batteries: state.batteries === 1 ? 2 : 1 });
      else {
        const choices = ['none', ...Object.keys(TEST_MATERIALS)];
        applyControl({ material: choices[(choices.indexOf(state.material) + 1) % choices.length] });
      }
    }
  );

  syncCircuitState();

  let lastNow = performance.now();

  function animate(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    const loose = state.faultType === 'loose_switch' && state.switchClosed;
    const flickerAge = (now - looseStarted) % 1780;
    const touches = loose && (flickerAge >= 950 && flickerAge < 1080 || flickerAge >= 1180 && flickerAge < 1350);
    const targetBladeRot = !state.switchClosed ? 0.58 : loose && !touches ? 0.13 : 0;
    bladePivot.rotation.z += (targetBladeRot - bladePivot.rotation.z) * Math.min(1, dt * 14);
    const conducting = touches && bladePivot.rotation.z < 0.046;
    contactFlash.visible = conducting;
    if (conducting !== state.switchContact) {
      state.switchContact = conducting;
      updateLamp();
      callbacks.onStateChange?.(getState());
    }

    if (repair) {
      const t = THREE.MathUtils.smoothstep(now - repair.started, 0, 480);
      if (repair.fault === 'reverse_battery' && cell2.visible) {
        cell2.rotation.y = Math.PI * (1 - t);
        cell2.position.x = THREE.MathUtils.lerp(0.60, 0.552, t) + Math.sin(Math.PI * t) * 0.26;
      } else if (repair.fault === 'fault') {
        const points = wireAtBottom.curve.points.map((p, i) => p.clone().lerp(wireBluePoints[i], t));
        repairWire.geometry.dispose();
        repairWire.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.036, 8, false);
        repairWire.visible = looseTip.visible = t < 1;
        looseTip.position.copy(points.at(-1));
        wireBlue.mesh.visible = t === 1;
      } else if (repair.fault === 'short') {
        const { jumper, supply, returns } = packWiring[state.batteries - 1];
        jumper.mesh.visible = t < 1;
        jumper.mesh.position.y = t * 0.9;
        supply.mesh.visible = returns.mesh.visible = wireBlue.mesh.visible = t === 1;
      } else if (repair.fault === 'loose_switch') {
        bladePivot.rotation.z = 0.13 * (1 - t);
      }
      if (t === 1) { repair = null; syncCircuitState(); }
    }
    const activeLoop = isLampLit() && !repair;
    const isShort = state.mode === 'short';
    const bypassing = state.faultType === 'fault' && state.switchClosed && showCutaway;

    const stopped = state.faultType === 'reverse_battery';
    if (state.showFlow && (activeLoop || isShort || stopped || bypassing)) {
      electronGroup.visible = true;
      const pack = paths[state.batteries - 1];
      const curve = isShort ? pack.short : bypassing ? pack.fault : state.mode === 'test' ? pack.test : pack.closed;
      const speed = stopped ? 0 : isShort ? 0.85 : (state.batteries === 2 ? 0.42 : 0.24);
      flowPhase = (flowPhase + dt * speed) % 1;
      electronMat.color.setHex(isShort ? 0xff3541 : bypassing || state.batteries === 2 ? 0xfacc15 : 0x38bdf8);
      electrons.forEach((electron, i) => {
        electron.mesh.visible = isShort || i < normalParticleCount;
        if (!electron.mesh.visible) return;
        const phase = isShort ? electron.shortPhase : electron.normalPhase;
        curve.getPoint((phase - flowPhase + 1) % 1, electron.mesh.position);
      });
    } else {
      electronGroup.visible = false;
    }
    for (const [index, ring] of heatRings.entries()) {
      ring.visible = isShort;
      if (!isShort) continue;
      const rise = (now / 1100 + index * 0.5) % 1;
      ring.position.set(-1.65, 0.56 + rise * 0.75, -0.15);
      ring.updatePulse(now / 1000 + index);
      ring.scale.multiplyScalar(0.8 + rise * 0.6);
      ring.children.forEach((mesh) => { mesh.material.opacity *= 1 - rise; });
    }

    thermometer.visible = heatHaze.visible = isShort;
    let heat = 0;
    if (isShort) {
      // A bounded classroom illustration, not a prediction of a real battery's temperature.
      const seconds = Math.max(0, now - shortStarted) / 1000;
      heat = 1 - Math.exp(-seconds / 2.3);
      const temperatureC = Math.round(25 + 43 * heat);
      if (state.temperatureC < 38 && temperatureC >= 38) callbacks.onSound?.('short');
      if (state.temperatureC !== temperatureC) {
        state.temperatureC = temperatureC;
        paintThermometer();
        callbacks.onStateChange?.(getState());
      }
      heatHaze.children.forEach((wisp, i) => {
        const rise = (seconds / 1.75 + i / heatHaze.children.length) % 1;
        wisp.position.set(-1.75 + (i % 3 - 1) * 0.32 + Math.sin(rise * 10 + i) * 0.13,
          0.6 + rise * 1.07, -0.15 + (Math.floor(i / 3) - 1) * 0.18);
        wisp.scale.set(0.19 + rise * 0.26, 0.36 + rise * 0.42, 1);
        wisp.material.opacity = (0.06 + heat * 0.19) * Math.sin(rise * Math.PI);
      });
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.012);
      shortLight.intensity = 1.6 + pulse * 3.8;
      shortRingMat.opacity = 0.35 + pulse * 0.6;
      shortRing.scale.setScalar(1 + pulse * 0.16);
    } else {
      shortLight.intensity = 0;
      shortRingMat.opacity = 0;
    }
    for (const cell of [cell1, cell2]) {
      const jacket = cell.children[0].material;
      jacket.color.setRGB(1, 1 - heat * 0.61, 1 - heat * 0.68);
      jacket.emissive.setHex(0xff301c);
      jacket.emissiveIntensity = isShort ? 0.12 + heat * 0.47 : 0;
    }

    updateFaultVisuals(now);
  }

  start(animate);

  return {
    getState,
    applyControl,
    recordCurrent,
    setAnatomyVisible(visible) {
      if (!principle) return;
      principle.visible = visible;
      syncCircuitState();
      updateLamp();
    },
    focusAnatomy: () => rig.focusCamera([3.28, 1.93, 2.68], [1.31, 0.6, -0.03]),
    focusChallenge: () => rig.focusCamera([1.85, 5.25, 6.35], [0, 0.35, 0]),
    resetCamera, captureSnapshot, getCameraView,
    focusFault,
    dispose() {
      unbindPicking();
      disposeFaultVisuals();
      rig.dispose();
    }
  };
}
