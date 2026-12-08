import * as THREE from 'three';
import { firstObstructedCard, OPTICS_FAULT_SETTINGS } from './fault_physics.js';
import { bindScenePicking, createRendererAndControls, disposeSceneResources, setupStudioLighting } from './scene_utils.js';

const { degToRad, radToDeg, clamp } = THREE.MathUtils;
const height = 0.98;
const mirrorX = 0.35;
const targetZ = 2.05;

export function createScene(container, callbacks = {}) {
  const { scene, camera, renderer, controls, resetCamera, destroyResize } = createRendererAndControls(container, {
    cameraPos: [-3.1, 5.7, 8.8], targetPos: [0, 0.36, 0], bgColor: 0x121c2b, maxDistance: 16
  });
  setupStudioLighting(scene, { keyIntensity: 2.1 });
  const state = { engine: 'optics', mode: 'straight', faultType: 'none', offset: 0, mirrorAngle: 25, laserAngle: 0, sunAltitude: 50, sunAzimuth: 35 };
  const laserPivot = new THREE.Vector3(-3, height, 0);
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  const metal = new THREE.MeshStandardMaterial({ color: 0x7a91a9, metalness: 0.68, roughness: 0.24 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x29384a, metalness: 0.35, roughness: 0.49 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xe8b45f, roughness: 0.82 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x2a8ea2, roughness: 0.55 });
  const red = new THREE.MeshBasicMaterial({ color: 0xff394f, toneMapped: false });
  const beamHalo = new THREE.MeshBasicMaterial({ color: 0xff1a46, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false });
  const box = (x, y, z, mat) => mesh(new THREE.BoxGeometry(x, y, z), mat);

  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    return item;
  }

  const table = box(8, 0.26, 5.25, slate);
  table.position.y = -0.16;
  scene.add(table);
  const grid = new THREE.GridHelper(7.8, 24, 0x577b92, 0x374c63);
  grid.position.y = -0.021;
  grid.scale.z = 0.66;
  scene.add(grid);

  const optics = new THREE.Group();
  const straight = new THREE.Group();
  const reflect = new THREE.Group();
  const shadow = new THREE.Group();
  scene.add(optics, straight, reflect, shadow);

  const laser = new THREE.Group();
  laser.position.copy(laserPivot);
  const barrel = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.73, 28), trim);
  barrel.rotation.z = -Math.PI / 2;
  const lens = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.028, 24), red, 0.38);
  lens.rotation.z = Math.PI / 2;
  laser.add(barrel, lens);
  optics.add(laser, mesh(new THREE.CylinderGeometry(0.12, 0.32, 0.85, 24), metal, -3, 0.42));

  const holeRadius = 0.125;
  const cardHalfWidth = 1.11;
  const cards = [-1.55, -0.15, 1.25].map((x, i) => {
    const shape = new THREE.Shape()
      .moveTo(-cardHalfWidth, -0.7).lineTo(cardHalfWidth, -0.7)
      .lineTo(cardHalfWidth, 0.61).lineTo(-cardHalfWidth, 0.61).closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const card = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.055, bevelEnabled: false, curveSegments: 24 }), paper, x, height);
    card.rotation.y = Math.PI / 2;
    const foot = mesh(new THREE.BoxGeometry(0.27, 0.16, 1.29), metal, 0, -0.85);
    card.add(foot);
    const label = mesh(new THREE.PlaneGeometry(0.26, 0.19), labelMaterial(String(i + 1)), 0, 0.4, 0.058);
    card.add(label);
    straight.add(card);
    return card;
  });

  function labelMaterial(label) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 90;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#233449';
    ctx.fillRect(0, 0, 128, 90);
    ctx.fillStyle = '#fff1d1';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 64, 65);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map, toneMapped: false });
  }

  const dial = document.createElement('canvas');
  dial.width = dial.height = 512;
  const ink = dial.getContext('2d');
  ink.translate(256, 256);
  ink.fillStyle = '#26384b';
  ink.beginPath();
  ink.arc(0, 0, 250, 0, Math.PI * 2);
  ink.fill();
  ink.fillStyle = ink.strokeStyle = '#c0d5e7';
  ink.font = '22px sans-serif';
  ink.textAlign = 'center';
  for (let i = -180; i < 180; i += 5) {
    const theta = degToRad(i);
    const major = i % 15 === 0;
    ink.beginPath();
    ink.moveTo(Math.cos(theta) * (major ? 203 : 221), Math.sin(theta) * (major ? 203 : 221));
    ink.lineTo(Math.cos(theta) * 237, Math.sin(theta) * 237);
    ink.stroke();
    if (major && Math.abs(i) <= 90) ink.fillText(String(i) + '°', Math.cos(theta) * 176, Math.sin(theta) * 176 + 7);
  }
  const dialMap = new THREE.CanvasTexture(dial);
  dialMap.colorSpace = THREE.SRGBColorSpace;
  const dialMesh = mesh(new THREE.CircleGeometry(1.12, 80), new THREE.MeshBasicMaterial({ map: dialMap }), mirrorX, 0.012);
  dialMesh.rotation.x = -Math.PI / 2;
  reflect.add(dialMesh);
  const mirror = mesh(new THREE.BoxGeometry(0.075, 1.35, 1.64), new THREE.MeshStandardMaterial({
    color: 0xd7e5f1, metalness: 0.48, roughness: 0.12, emissive: 0x5b798b, emissiveIntensity: 0.42
  }), mirrorX, height);
  mirror.add(mesh(new THREE.BoxGeometry(0.13, 0.12, 1.75), metal, 0, -0.655));
  reflect.add(mirror, mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.48, 24), metal, mirrorX, 0.24));

  function makeTarget(group, x, z, faceX) {
    const target = new THREE.Group();
    const screen = mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.065, 40), metal);
    const ring = mesh(new THREE.TorusGeometry(0.28, 0.024, 12, 40), trim, 0, 0, 0.045);
    screen.rotation.x = Math.PI / 2;
    const indicator = new THREE.MeshBasicMaterial({ color: 0x475569, toneMapped: false });
    const lamp = mesh(new THREE.SphereGeometry(0.09, 16, 12), indicator, 0, 0, 0.057);
    const topLamp = mesh(new THREE.SphereGeometry(0.073, 16, 12), indicator, 0, 0.397);
    target.add(screen, ring, lamp, topLamp);
    target.position.set(x, height, z);
    if (faceX) target.rotation.y = -Math.PI / 2;
    else target.rotation.y = Math.PI;
    group.add(target, mesh(new THREE.CylinderGeometry(0.065, 0.17, 0.65, 22), metal, x, 0.3, z));
    return lamp;
  }
  const directLamp = makeTarget(straight, 3, 0, true);
  const reflectLamp = makeTarget(reflect, mirrorX, targetZ, false);
  const spot = mesh(new THREE.SphereGeometry(0.055, 16, 12), red);
  optics.add(spot);

  const beamPieces = [0, 1].map(() => {
    const piece = new THREE.Group();
    const core = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 12), red);
    const halo = mesh(new THREE.CylinderGeometry(0.063, 0.063, 1, 14), beamHalo);
    core.castShadow = halo.castShadow = false;
    piece.add(core, halo);
    optics.add(piece);
    return piece;
  });

  function drawRay(piece, from, to) {
    const dir = to.clone().sub(from);
    piece.visible = dir.lengthSq() > 0.0001;
    piece.position.copy(from).lerp(to, 0.5);
    piece.scale.y = dir.length();
    piece.quaternion.setFromUnitVectors(vector(0, 1, 0), dir.normalize());
  }

  const postHeight = 1.15;
  const post = mesh(new THREE.CylinderGeometry(0.075, 0.11, postHeight, 24), metal, 0, postHeight / 2);
  const sun = mesh(new THREE.SphereGeometry(0.25, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffc55d, toneMapped: false }));
  const shadowLine = mesh(new THREE.BoxGeometry(1, 0.015, 0.17), new THREE.MeshBasicMaterial({ color: 0x0c1628 }));
  shadow.add(post, sun, shadowLine);
  for (const [label, x, z] of [['东', 3.45, 0], ['南', 0, 2.31], ['西', -3.45, 0], ['北', 0, -2.31]]) {
    const marker = mesh(new THREE.PlaneGeometry(1.02, 0.62), labelMaterial(label), x, 0.001, z);
    marker.rotation.x = -Math.PI / 2;
    marker.castShadow = marker.receiveShadow = false;
    shadow.add(marker);
  }

  function update() {
    optics.visible = state.mode !== 'shadow';
    straight.visible = state.mode === 'straight';
    reflect.visible = state.mode === 'reflect';
    shadow.visible = state.mode === 'shadow';
    state.hit = false;
    state.blockedCard = 0;
    state.incidence = state.reflection = null;
    if (shadow.visible) {
      const az = degToRad(state.sunAzimuth);
      const alt = degToRad(state.sunAltitude);
      const length = postHeight / Math.tan(alt);
      // Compass azimuth is clockwise from north (-Z) toward east (+X).
      const east = Math.sin(az);
      const north = Math.cos(az);
      state.shadowLength = length;
      state.shadowAzimuth = (state.sunAzimuth + 180) % 360;
      sun.position.set(2.8 * Math.cos(alt) * east, 2.8 * Math.sin(alt), -2.8 * Math.cos(alt) * north);
      shadowLine.position.set(-east * length / 2, 0.008, north * length / 2);
      shadowLine.rotation.y = Math.PI / 2 - az;
      shadowLine.scale.x = length;
      return;
    }
    const theta = degToRad(state.laserAngle);
    const dir = vector(Math.cos(theta), 0, -Math.sin(theta));
    laser.rotation.y = theta;
    const from = laserPivot.clone().addScaledVector(dir, 0.39);
    const ray = new THREE.Ray(from, dir);
    const atX = (x) => ray.at((x - from.x) / dir.x, new THREE.Vector3());
    cards[1].position.z = state.offset;
    beamPieces[1].visible = spot.visible = false;
    mirror.rotation.y = degToRad(state.mirrorAngle);

    if (straight.visible) {
      let end = atX(3);
      const blocked = firstObstructedCard(cards, atX, holeRadius, cardHalfWidth);
      if (blocked >= 0) {
        end = atX(cards[blocked].position.x - 0.004);
        state.blockedCard = blocked + 1;
        spot.visible = true;
        spot.position.copy(end);
      }
      state.hit = !state.blockedCard && Math.abs(end.z) <= 0.27;
      directLamp.material.color.setHex(state.hit ? 0x45ff9a : 0x475569);
      drawRay(beamPieces[0], from, end);
      return;
    }

    const normal = vector(-Math.cos(mirror.rotation.y), 0, Math.sin(mirror.rotation.y));
    const center = vector(mirrorX, height, 0).addScaledVector(normal, 0.039);
    const point = ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(normal, center), new THREE.Vector3());
    if (!point || point.distanceTo(center) > 0.81) {
      drawRay(beamPieces[0], from, atX(3.72));
      reflectLamp.material.color.setHex(0x475569);
      return;
    }
    drawRay(beamPieces[0], from, point);
    spot.visible = true;
    spot.position.copy(point);
    const out = dir.clone().reflect(normal);
    const reflectedRay = new THREE.Ray(point, out);
    const targetPoint = reflectedRay.intersectPlane(new THREE.Plane(vector(0, 0, -1), targetZ - 0.053), new THREE.Vector3());
    state.hit = Boolean(targetPoint && Math.abs(targetPoint.x - mirrorX) <= 0.27);
    state.incidence = radToDeg(dir.angleTo(normal.clone().negate()));
    state.reflection = radToDeg(out.angleTo(normal));
    const wallX = out.x < 0 ? -3.85 : 3.85;
    const wallZ = out.z < 0 ? -2.5 : 2.5;
    const distance = Math.min((wallX - point.x) / out.x, (wallZ - point.z) / out.z);
    drawRay(beamPieces[1], point, state.hit ? targetPoint : reflectedRay.at(distance, new THREE.Vector3()));
    reflectLamp.material.color.setHex(state.hit ? 0x45ff9a : 0x475569);
  }

  function recordCurrent() {
    const cent = (state.offset * 10).toFixed(1);
    const aim = ' · 激光角 ' + state.laserAngle + '°';
    const condition = state.mode === 'straight' ? '直线传播 · 2 号挡板偏移 ' + cent + ' cm' + aim
      : state.mode === 'reflect' ? '光的反射 · 镜面旋转 ' + state.mirrorAngle + '°' + aim
      : '影子 · 太阳高度 ' + state.sunAltitude + '° · 方位 ' + state.sunAzimuth + '°';
    const observation = state.mode === 'straight' ? (state.hit ? '靶灯亮绿' : state.blockedCard ? '光斑停在 ' + state.blockedCard + ' 号挡板' : '未命中标靶')
      : state.mode === 'reflect' ? (state.incidence === null ? '未照到镜面' : '入射角 ' + state.incidence.toFixed(1) + '° · 反射角 ' + state.reflection.toFixed(1) + '° · ' + (state.hit ? '命中标靶' : '未命中标靶'))
      : '影长 ' + state.shadowLength.toFixed(2) + ' m · 影子方位 ' + state.shadowAzimuth + '°';
    callbacks.onRecordExperiment?.({ condition, observation, conclusion: '待多组对照后归纳' });
  }

  const getState = () => ({ ...state });
  function applyControl(cmd = {}) {
    if (cmd.resetFault || cmd.faultType === 'none') {
      if (state.faultType === 'misaligned_card') Object.assign(state, { offset: 0, laserAngle: 0 });
      if (state.faultType === 'wrong_mirror_angle') Object.assign(state, { mirrorAngle: 45, laserAngle: 0 });
      state.faultType = 'none';
    }
    if (['straight', 'reflect', 'shadow'].includes(cmd.mode)) state.mode = cmd.mode;
    for (const [key, min, max] of [['offset', -0.8, 0.8], ['mirrorAngle', -60, 60], ['laserAngle', -12, 12], ['sunAltitude', 30, 80], ['sunAzimuth', 0, 359]]) {
      if (Number.isFinite(cmd[key])) state[key] = clamp(cmd[key], min, max);
    }
    if (Object.hasOwn(OPTICS_FAULT_SETTINGS, cmd.faultType)) {
      Object.assign(state, OPTICS_FAULT_SETTINGS[cmd.faultType], { faultType: cmd.faultType });
    } else {
      const setup = OPTICS_FAULT_SETTINGS[state.faultType];
      if (setup && Object.keys(setup).some((key) => state[key] !== setup[key])) state.faultType = 'none';
    }
    if (cmd.reset) resetCamera();
    update();
    if (cmd.record) recordCurrent();
    callbacks.onStateChange?.(getState());
    return getState();
  }

  const card = cards[1];
  const dragPoint = new THREE.Vector3();
  const startPoint = new THREE.Vector3();
  let previousStart, startOffset;
  const dragPlane = new THREE.Plane(vector(1, 0, 0), -card.position.x);
  const unbindPicking = bindScenePicking(renderer.domElement, camera,
    () => callbacks.canManipulate?.() === false ? []
      : state.mode === 'straight' ? [card, barrel] : state.mode === 'reflect' ? [mirror, barrel] : [],
    (hit) => {
      if (hit === barrel) applyControl({ laserAngle: state.laserAngle >= 6 ? 0 : state.laserAngle + 3 });
      else if (state.mode === 'reflect') applyControl({ mirrorAngle: state.mirrorAngle >= 60 ? -60 : state.mirrorAngle + 5 });
      else applyControl({ offset: state.offset === 0 ? 0.48 : 0 });
    },
    card,
    (ray, startRay) => {
      if (previousStart !== startRay) {
        if (!startRay.intersectPlane(dragPlane, startPoint)) return;
        previousStart = startRay;
        startOffset = state.offset;
      }
      if (ray.intersectPlane(dragPlane, dragPoint)) {
        applyControl({ offset: Math.round((startOffset + dragPoint.z - startPoint.z) * 100) / 100 });
      }
    }
  );

  update();
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    getState, applyControl, recordCurrent, resetCamera,
    dispose() {
      renderer.setAnimationLoop(null);
      unbindPicking();
      controls.dispose();
      destroyResize();
      disposeSceneResources(scene, renderer);
      container.replaceChildren();
    }
  };
}
