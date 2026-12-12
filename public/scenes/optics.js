import { createOpticsLesson } from './optics_lessons.js';
import * as THREE from 'three';
import { STUDIO_MODES } from '../data/studio_lessons.js';
import { firstObstructedCard, OPTICS_FAULT_SETTINGS } from './fault_physics.js';
import { bindScenePicking, createExperimentStudio, createLabTable, createFaultVisuals, createPrincipleLayer, createGlowTexture, createBadgeSprite } from './scene_utils.js';
export { formatHudMetrics } from './scene_utils.js';

const { degToRad, radToDeg, clamp } = THREE.MathUtils;
const height = 0.98;
const mirrorX = 0.35;
const targetZ = 2.05;

export function createScene(container, callbacks = {}) {
  if (STUDIO_MODES[callbacks.mode]?.engine === 'optics') return createOpticsLesson(container, callbacks);
  const rig = createExperimentStudio(container, {
    cameraPos: callbacks.mysteryLayout ? [2.75, 6.3, 7.95] : [-3.1, 5.7, 8.8], targetPos: [0, 0.36, 0],
    initialView: callbacks.initialView, lighting: 'darklab', maxDistance: 16
  });
  const { scene, camera, renderer, lights, start, captureSnapshot, getCameraView } = rig;
  const state = { engine: 'optics', laserOn: true, mode: 'straight', faultType: 'none', offset: 0, mirrorAngle: 25, laserAngle: 0, secondMirrorAngle: 45, sunAltitude: 50, sunAzimuth: 135 };
  const laserPivot = new THREE.Vector3(-3, height, 0);
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  const metal = new THREE.MeshStandardMaterial({ color: 0x7a91a9, metalness: 0.68, roughness: 0.24 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x29384a, metalness: 0.35, roughness: 0.49 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xe8b45f, roughness: 0.82 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x2a8ea2, roughness: 0.55 });
  const red = new THREE.MeshBasicMaterial({ color: 0xff394f, toneMapped: false });
  const beamHalo = new THREE.MeshBasicMaterial({ color: 0xff1a46, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false });

  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    return item;
  }

  const labTable = createLabTable(scene, { width: 8, height: 0.26, depth: 5.25, top: -0.03, material: slate });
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
  laser.name = 'laser-source';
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

  function makeTarget(group, x, z, faceX, y = height) {
    const target = new THREE.Group();
    const screen = mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.065, 40), metal);
    const ring = mesh(new THREE.TorusGeometry(0.28, 0.024, 12, 40), trim, 0, 0, 0.045);
    screen.rotation.x = Math.PI / 2;
    const indicator = new THREE.MeshBasicMaterial({ color: 0x475569, toneMapped: false });
    const lamp = mesh(new THREE.SphereGeometry(0.09, 16, 12), indicator, 0, 0, 0.057);
    const topLamp = mesh(new THREE.SphereGeometry(0.073, 16, 12), indicator, 0, 0.397);
    target.add(screen, ring, lamp, topLamp);
    target.position.set(x, y, z);
    if (faceX) target.rotation.y = -Math.PI / 2;
    else target.rotation.y = Math.PI;
    group.add(target, mesh(new THREE.CylinderGeometry(0.065, 0.17, y - 0.33, 22), metal, x, (y - 0.33) / 2, z));
    return lamp;
  }
  const directLamp = makeTarget(straight, 3, 0, true);
  const reflectLamp = makeTarget(reflect, mirrorX, targetZ, false);
  const roughPaper = mesh(new THREE.BoxGeometry(0.016, 1.13, 1.65),
    new THREE.MeshStandardMaterial({ color: 0xf8faf2, roughness: 1 }), -0.043);
  roughPaper.name = 'diffuse-white-paper';
  mirror.add(roughPaper);

  const periscope = new THREE.Group();
  periscope.name = 'periscope-optics';
  scene.add(periscope);
  const mirrorHeights = [2.74, 0.76];
  const periscopeMirrors = mirrorHeights.map((y, index) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, y, 0);
    pivot.name = 'periscope-mirror-' + (index + 1);
    pivot.rotation.z = Math.PI / 4;
    pivot.add(mesh(new THREE.BoxGeometry(0.07, 1.03, 1.23), metal, 0.035));
    pivot.add(mesh(new THREE.PlaneGeometry(1.03, 1.23), new THREE.MeshBasicMaterial({
      color: 0xbbe8ff, side: THREE.DoubleSide
    })).rotateY(Math.PI / 2));
    periscope.add(pivot);
    return pivot;
  });
  const wall = mesh(new THREE.BoxGeometry(0.24, 1.85, 2.24), slate, -1.23, 0.925, 0);
  wall.name = 'periscope-obstruction';
  periscope.add(wall, mesh(new THREE.BoxGeometry(0.31, 0.07, 2.30), trim, -1.23, 1.85));
  for (const z of [-0.73, 0.73]) {
    periscope.add(mesh(new THREE.BoxGeometry(0.13, 3.20, 0.11), metal, 0, 1.6, z),
      mesh(new THREE.BoxGeometry(0.79, 0.07, 0.29), metal, 0, 0.035, z));
  }
  const elevatedLaser = laser.clone();
  elevatedLaser.position.set(-3, mirrorHeights[0], 0);
  periscope.add(elevatedLaser, mesh(new THREE.CylinderGeometry(0.13, 0.31, mirrorHeights[0] - 0.15, 24), metal, -3, 1.30));
  const periscopeTargetX = 2.92;
  const periscopeLamp = makeTarget(periscope, periscopeTargetX, 0, true, mirrorHeights[1]);
  periscopeLamp.name = 'periscope-target-lamp';
  const wallBadge = createBadgeSprite('遮挡板', { bg: '#203b50', border: '#77b5d2', scale: 1.2 });
  wallBadge.position.set(-1.23, 1.98, 0.5);
  periscope.add(wallBadge);

  mirror.name = 'reflection-mirror';
  reflectLamp.name = 'reflection-target-lamp';
  const principle = callbacks.anatomy ? {
    straight: createPrincipleLayer(straight, [
      ['三点一线同轴光路', [-0.15, height, 0], [0, 1.92, 0.13], 1.55]
    ], [[[-2.59, height, 0], [2.96, height, 0]]]),
    reflect: createPrincipleLayer(mirror, [
      ['入射角 = 反射角', [-0.045, 0, 0], [0.20, 0.92, -0.07], 1.45]
    ], [[[-1.28, 0, 0], [0.95, 0, 0]]]),
    shadow: createPrincipleLayer(shadow, [
      ['影长从立杆底部量起', [0, 0.07, 0], [-1.25, 1.14, -0.5], 1.6]
    ])
  } : null;
  const spot = mesh(new THREE.SphereGeometry(0.055, 16, 12), red);
  const spotGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255, 40, 74, 0.95)', 'rgba(255, 34, 64, 0)'), transparent: true, depthWrite: false, toneMapped: false
  }));
  spotGlow.scale.setScalar(0.48);
  optics.add(spot, spotGlow);
  const reference = new THREE.Group();
  const dashGeometry = new THREE.CylinderGeometry(0.012, 0.012, 1, 8);
  const dashMaterial = new THREE.MeshBasicMaterial({ color: 0x78ffd3, toneMapped: false });
  for (let i = 0; i < 11; i++) reference.add(new THREE.Mesh(dashGeometry, dashMaterial));
  reference.name = 'calibrated-reflection-reference';
  reflect.add(reference);
  let showReference = false;
  let repairPose;
  const { apply: revealFault, update: updateFaultVisuals, resetCamera, focusFault, dispose: disposeFaultVisuals } = createFaultVisuals(rig, {
    misaligned_card: { point: [-0.196, height, 0.12], view: [-0.94, 0.49, 1.24], radius: 0.29, aim: 0.14, badgeY: 0.53,
      label: '🔴 2 号卡纸错位 2.4cm，光路被挡！' },
    wrong_mirror_angle: { point: [mirrorX - 0.04, height, 0.05], lookAt: [mirrorX - 0.55, height + 0.14, targetZ * 0.54],
      view: [-2.02, 2.65, -2.7], radius: 0.31, badgeY: 0.61,
      label: '📐 镜面偏斜，反射光偏离标靶！' },
    diffuse_paper: { point: [mirrorX - 0.06, height, 0], lookAt: [-0.30, height, 0.55],
      view: [-3.10, 2.3, -1.8], radius: 0.32, badgeY: 0.64,
      label: '粗糙白纸：反射光四处散开' }
  }, callbacks.onFaultViewChange);

  function makeBeam(parent) {
    const piece = new THREE.Group();
    const core = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 12), red);
    const halo = mesh(new THREE.CylinderGeometry(0.063, 0.063, 1, 14), beamHalo);
    core.castShadow = halo.castShadow = false;
    piece.add(core, halo);
    parent.add(piece);
    return piece;
  }
  const beamPieces = [makeBeam(optics), makeBeam(optics)];
  beamPieces.forEach((beam, i) => beam.name = 'laser-ray-' + i);
  const periscopeBeams = Array.from({ length: 3 }, (_, i) => {
    const beam = makeBeam(periscope);
    beam.name = 'periscope-ray-' + (i + 1);
    return beam;
  });
  const scatter = new THREE.Group();
  scatter.name = 'diffuse-reflection-rays';
  reflect.add(scatter);
  const scatterMaterial = new THREE.MeshBasicMaterial({
    color: 0xff6175, transparent: true, opacity: 0.49, depthWrite: false, toneMapped: false
  });
  const scatterGeometry = new THREE.CylinderGeometry(0.008, 0.023, 1, 8);
  for (let i = 0; i < 11; i++) scatter.add(new THREE.Mesh(scatterGeometry, scatterMaterial));

  function drawRay(piece, from, to) {
    const dir = to.clone().sub(from);
    piece.visible = dir.lengthSq() > 0.0001;
    piece.position.copy(from).lerp(to, 0.5);
    piece.scale.y = dir.length();
    piece.quaternion.setFromUnitVectors(vector(0, 1, 0), dir.normalize());
  }

  function updatePeriscope() {
    for (const beam of periscopeBeams) beam.visible = false;
    periscopeMirrors[1].rotation.z = degToRad(state.secondMirrorAngle);
    if (!state.laserOn) return;
    const direction = vector(1, 0, 0);
    let origin = vector(-2.61, mirrorHeights[0], 0);
    state.mirrorBounces = 0;
    for (const [index, mirror] of periscopeMirrors.entries()) {
      const perpendicular = vector(1, 0, 0).applyQuaternion(mirror.quaternion);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(perpendicular, mirror.position);
      const beam = new THREE.Ray(origin, direction);
      const hit = beam.intersectPlane(plane, vector());
      if (!hit || hit.distanceToSquared(mirror.position) > 0.50 ** 2) {
        drawRay(periscopeBeams[index], origin, beam.at(1.2, vector()));
        return;
      }
      drawRay(periscopeBeams[index], origin, hit);
      origin = hit;
      direction.reflect(perpendicular);
      state.mirrorBounces++;
    }
    const outlet = new THREE.Ray(origin.clone(), direction);
    const targetPlane = new THREE.Plane(vector(-1, 0, 0), periscopeTargetX - 0.055);
    const end = outlet.intersectPlane(targetPlane, vector());
    state.hit = Boolean(end && Math.hypot(end.y - mirrorHeights[1], end.z) <= 0.27);
    const tableEdge = outlet.intersectPlane(new THREE.Plane(vector(0, 1, 0), -0.012), vector());
    const visibleDistance = Math.min(3.35, end?.distanceTo(origin) ?? Infinity, tableEdge?.distanceTo(origin) ?? Infinity);
    drawRay(periscopeBeams[2], origin, outlet.at(visibleDistance, vector()));
  }

  const postHeight = 1.15;
  const post = mesh(new THREE.CylinderGeometry(0.075, 0.11, postHeight, 24), metal, 0, postHeight / 2);
  post.name = 'sun-shadow-post';
  const sun = mesh(new THREE.SphereGeometry(0.25, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffc55d, toneMapped: false }));
  sun.castShadow = sun.receiveShadow = false;
  const daylight = new THREE.DirectionalLight(0xfff3db, 2.35);
  daylight.name = 'shadow-sunlight';
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  Object.assign(daylight.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 26 });
  daylight.shadow.normalBias = 0.012;
  daylight.shadow.bias = -0.00015;
  const sky = new THREE.Color(0xc8e8ff);
  const labBackground = scene.background;
  const yard = createLabTable(shadow, { width: 8, height: 0.26, depth: 5.25,
    material: new THREE.MeshStandardMaterial({ color: 0xd9cbbb, roughness: 0.92 }) });
  yard.castShadow = false;
  shadow.add(post, sun, daylight, daylight.target);
  for (const [label, x, z] of [['东', 3.45, 0], ['南', 0, 2.31], ['西', -3.45, 0], ['北', 0, -2.31]]) {
    const marker = mesh(new THREE.PlaneGeometry(1.02, 0.62), labelMaterial(label), x, 0.001, z);
    marker.rotation.x = -Math.PI / 2;
    marker.castShadow = marker.receiveShadow = false;
    shadow.add(marker);
  }

  function update(now = performance.now()) {
    const previousHit = state.hit;
    updateRays(now);
    if (previousHit === false && state.hit) callbacks.onSound?.('success');
  }

  function updateRays(now) {
    optics.visible = state.mode === 'straight' || state.mode === 'reflect';
    periscope.visible = state.mode === 'periscope';
    straight.visible = state.mode === 'straight';
    reflect.visible = state.mode === 'reflect';
    shadow.visible = state.mode === 'shadow';
    scene.background = shadow.visible ? sky : labBackground;
    labTable.visible = grid.visible = lights.keyLight.visible = lights.rimLight.visible = !shadow.visible;
    lights.keyLight.castShadow = !shadow.visible;
    red.color.setHex(state.laserOn ? 0xff394f : 0x475569);
    state.hit = false;
    state.blockedCard = 0;
    state.mirrorBounces = 0;
    state.incidence = state.reflection = null;
    reference.visible = spotGlow.visible = scatter.visible = false;
    roughPaper.visible = state.faultType === 'diffuse_paper';
    if (periscope.visible) {
      updatePeriscope();
      periscopeLamp.material.color.setHex(state.hit ? 0x45ff9a : 0x475569);
      return;
    }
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
      daylight.position.copy(sun.position).multiplyScalar(4);
      return;
    }
    const theta = degToRad(state.laserAngle);
    const dir = vector(Math.cos(theta), 0, -Math.sin(theta));
    laser.rotation.y = theta;
    const from = laserPivot.clone().addScaledVector(dir, 0.39);
    const ray = new THREE.Ray(from, dir);
    const atX = (x) => ray.at((x - from.x) / dir.x, new THREE.Vector3());
    const t = repairPose ? THREE.MathUtils.smoothstep(now - repairPose.started, 0, 450) : 1;
    cards[1].position.z = repairPose ? THREE.MathUtils.lerp(repairPose.offset, state.offset, t) : state.offset;
    beamPieces[1].visible = spot.visible = false;
    spot.scale.setScalar(1);
    mirror.rotation.y = degToRad(repairPose ? THREE.MathUtils.lerp(repairPose.mirrorAngle, state.mirrorAngle, t) : state.mirrorAngle);
    if (t === 1) repairPose = null;
    if (!state.laserOn) {
      beamPieces[0].visible = false;
      directLamp.material.color.setHex(0x475569);
      reflectLamp.material.color.setHex(0x475569);
      return;
    }
    if (straight.visible) {
      let end = atX(3);
      const blocked = firstObstructedCard(cards, atX, holeRadius, cardHalfWidth);
      if (blocked >= 0) {
        end = atX(cards[blocked].position.x - 0.004);
        state.blockedCard = blocked + 1;
        spot.visible = true;
        spot.position.copy(end);
        if (blocked === 1 && (state.faultType === 'misaligned_card' || repairPose)) {
          spot.scale.setScalar(1.65);
          spotGlow.visible = true;
          spotGlow.position.copy(end);
          spotGlow.position.x -= 0.037;
        }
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
    if (roughPaper.visible) {
      scatter.visible = true;
      const side = vector(normal.z, 0, -normal.x);
      scatter.children.forEach((beam, i) => {
        const spread = (i - 5) * 0.24;
        const out = normal.clone().addScaledVector(side, spread)
          .add(vector(0, 0.13 + (i % 4) * 0.14, 0)).normalize();
        drawRay(beam, point, point.clone().addScaledVector(out, 0.75 + (i % 4) * 0.42));
      });
      reflectLamp.material.color.setHex(0x475569);
      return;
    }
    if (showReference && state.faultType === 'wrong_mirror_angle') {
      reference.visible = true;
      const origin = point.clone().add(vector(0, 0.027, 0));
      const normalTarget = vector(mirrorX, height + 0.027, targetZ - 0.05);
      reference.children.forEach((dash, index) => drawRay(dash,
        origin.clone().lerp(normalTarget, index / 11), origin.clone().lerp(normalTarget, (index + 0.64) / 11)));
    }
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
      : state.mode === 'periscope' ? '潜望镜 · 上镜 45° · 下镜 ' + state.secondMirrorAngle + '°'
      : '影子 · 太阳高度 ' + state.sunAltitude + '° · 方位 ' + state.sunAzimuth + '°';
    const observation = !state.laserOn && state.mode !== 'shadow' ? '激光已关闭' : state.mode === 'periscope' ? state.mirrorBounces + ' 次反射 · ' + (state.hit ? '绿灯亮' : '光路偏离标靶')
      : scatter.visible ? '白纸形成漫反射 · 光线发散，标靶未亮'
      : state.mode === 'straight' ? (state.hit ? '靶灯亮绿' : state.blockedCard ? '光斑停在 ' + state.blockedCard + ' 号挡板' : '未命中标靶')
      : state.mode === 'reflect' ? (state.incidence === null ? '未照到镜面' : '入射角 ' + state.incidence.toFixed(1) + '° · 反射角 ' + state.reflection.toFixed(1) + '° · ' + (state.hit ? '命中标靶' : '未命中标靶'))
      : '影长 ' + state.shadowLength.toFixed(2) + ' m · 影子方位 ' + state.shadowAzimuth + '°';
    callbacks.onRecordExperiment?.({ condition, observation, conclusion: '待多组对照后归纳' });
  }

  const getState = () => ({ ...state });
  function applyControl(cmd = {}) {
    const previousFault = state.faultType;
    const previousMode = state.mode;
    const previousOffset = cards[1].position.z;
    const previousAngle = radToDeg(mirror.rotation.y);
    if (cmd.reset) state.laserOn = true;
    if (typeof cmd.laserOn === 'boolean') state.laserOn = cmd.laserOn;
    if (cmd.resetFault || cmd.faultType === 'none') {
      if (state.faultType === 'misaligned_card') Object.assign(state, { offset: 0, laserAngle: 0 });
      if (['wrong_mirror_angle', 'diffuse_paper'].includes(state.faultType)) Object.assign(state, { mirrorAngle: 45, laserAngle: 0 });
      state.faultType = 'none';
    }
    if (['straight', 'reflect', 'shadow', 'periscope'].includes(cmd.mode)) state.mode = cmd.mode;
    if (state.mode === 'periscope' && (cmd.reset || previousMode !== state.mode)) state.secondMirrorAngle = 45;
    for (const [key, min, max] of [['offset', -0.8, 0.8], ['mirrorAngle', -60, 60], ['laserAngle', -12, 12], ['secondMirrorAngle', 25, 65], ['sunAltitude', 30, 80], ['sunAzimuth', 135, 225]]) {
      if (Number.isFinite(cmd[key])) state[key] = clamp(cmd[key], min, max);
    }
    if (Object.hasOwn(OPTICS_FAULT_SETTINGS, cmd.faultType)) {
      Object.assign(state, OPTICS_FAULT_SETTINGS[cmd.faultType], { faultType: cmd.faultType });
    } else {
      const setup = OPTICS_FAULT_SETTINGS[state.faultType];
      if (setup && Object.keys(setup).some((key) => state[key] !== setup[key])) state.faultType = 'none';
    }
    if (previousFault !== state.faultType) {
      repairPose = cmd.revealVisuals && previousFault !== 'none' && state.faultType === 'none' && state.mode !== 'shadow'
        ? { offset: previousOffset, mirrorAngle: previousAngle, started: performance.now() } : null;
    }
    if (typeof cmd.revealVisuals === 'boolean') showReference = cmd.revealVisuals;
    if (state.mode === 'periscope' && (cmd.reset || previousMode !== state.mode)) {
      rig.focusCamera([3.5, 3.9, 8.7], [-0.05, 1.44, 0]);
    } else if (state.mode === 'shadow' && (cmd.reset || previousMode !== state.mode)) {
      rig.focusCamera([0, 6.75, 7.65], [0, 0.42, 0]);
    } else if (cmd.reset || previousMode === 'periscope' && state.mode !== previousMode) resetCamera();
    update();
    revealFault(cmd, previousFault, state.faultType);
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
      : state.mode === 'straight' ? [card, laser] : state.mode === 'reflect' ? [mirror, laser]
        : state.mode === 'periscope' ? [periscopeMirrors[1], elevatedLaser] : [],
    (hit) => {
      if (hit.parent === laser || hit.parent === elevatedLaser) applyControl({ laserOn: !state.laserOn });
      else if (state.mode === 'periscope') applyControl({ secondMirrorAngle: state.secondMirrorAngle === 45 ? 55 : 45 });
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
  start((now) => {
    if (repairPose) {
      const hit = state.hit;
      update(now);
      if (hit !== state.hit || !repairPose) callbacks.onStateChange?.(getState());
    }
    updateFaultVisuals(now);
  });

  return {
    getState, applyControl, recordCurrent, focusFault, resetCamera, captureSnapshot, getCameraView,
    setAnatomyVisible(visible) {
      if (principle) Object.values(principle).forEach((layer) => { layer.visible = visible; });
    },
    focusAnatomy() {
      if (state.mode === 'reflect') return rig.focusCamera([-2.1, 4.75, 5.0], [0, 0.85, 0.75]);
      if (state.mode === 'shadow') return rig.focusCamera([-0.8, 6.25, 3.05], [0, 0.35, 0]);
      return rig.focusCamera([-3.68, 2.76, 4.31], [-0.25, 1.06, 0]);
    },
    focusChallenge: () => rig.focusCamera([0.1, 4.85, 5.65], [0, 0.38, 0]),
    dispose() {
      unbindPicking();
      disposeFaultVisuals();
      rig.dispose();
    }
  };
}
