import * as THREE from 'three';
import { createLabTable, createBadgeSprite } from './scene_utils.js';
import { vec, surface, ink, part, box, bar } from './studio_scene.js';

const { clamp } = THREE.MathUtils;

function disableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = false;
    }
  });
  return obj;
}

function makeWireGauzeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBeakerScaleTexture(maxMl, innerBottomFrac, maxFillFrac) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(14, 12, 228, 488, 12);
  ctx.fill();
  ctx.stroke();

  const bottomPx = 512 * (1 - innerBottomFrac);
  const topPx = 512 * (1 - maxFillFrac);
  const spanPx = bottomPx - topPx;

  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const py = bottomPx - frac * spanPx;
    const major = i % 2 === 0;
    ctx.lineWidth = major ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(28, py);
    ctx.lineTo(major ? 88 : 62, py);
    ctx.stroke();
    if (major) {
      const val = Math.round(maxMl * frac);
      const labelText = i === steps ? `${val} mL` : `${val}`;
      ctx.fillText(labelText, 98, py);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeThermometerScaleTexture(minC, maxC, stepC) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 1024);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 1018);

  // Central recessed track behind capillary tube
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(108, 48, 40, 932);

  const bottomPadPx = 70;
  const topPadPx = 70;
  const bottomPx = 1024 - bottomPadPx;
  const topPx = topPadPx;
  const spanPx = bottomPx - topPx;

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('℃', 194, 34);

  const subStep = stepC >= 10 ? stepC / 5 : stepC / 2;
  const totalSub = Math.round((maxC - minC) / subStep);

  ctx.textAlign = 'left';
  ctx.font = 'bold 31px "Microsoft YaHei", sans-serif';

  for (let i = 0; i <= totalSub; i++) {
    const temp = minC + i * subStep;
    const frac = clamp((temp - minC) / (maxC - minC), 0, 1);
    const py = bottomPx - frac * spanPx;
    const isMajor = Math.abs((temp - minC) % stepC) < 1e-4 || Math.abs((temp - minC) % stepC - stepC) < 1e-4;
    const isHalf = !isMajor && stepC >= 10 && Math.abs((temp - minC) % (stepC / 2)) < 1e-4;

    ctx.strokeStyle = isMajor ? '#0f172a' : '#334155';
    ctx.lineWidth = isMajor ? 5 : isHalf ? 3.5 : 2;
    const xStart = isMajor ? 40 : isHalf ? 58 : 74;
    ctx.beginPath();
    ctx.moveTo(xStart, py);
    ctx.lineTo(106, py);
    ctx.stroke();

    if (isMajor) {
      ctx.beginPath();
      ctx.moveTo(150, py);
      ctx.lineTo(166, py);
      ctx.stroke();
      ctx.fillText(`${Math.round(temp)}`, 172, py);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, bottomPadPx, topPadPx };
}

function makeSyringeScaleTexture(maxMl, strokeFrac) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 492, 12);
  ctx.fill();
  ctx.stroke();

  const bottomPx = 512;
  const topPx = 512 * (1 - strokeFrac);
  const spanPx = bottomPx - topPx;

  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const majorStep = maxMl >= 20 ? 5 : 2;
  const minorStep = 1;
  for (let ml = 0; ml <= maxMl; ml += minorStep) {
    const frac = ml / maxMl;
    const py = bottomPx - frac * spanPx;
    const isMajor = ml % majorStep === 0;
    const isTen = ml % 10 === 0 || ml === maxMl;
    ctx.lineWidth = isTen ? 5 : isMajor ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(28, Math.min(498, py));
    ctx.lineTo(isTen ? 92 : isMajor ? 74 : 52, Math.min(498, py));
    ctx.stroke();
    if (isTen) {
      const labelY = ml === 0 ? Math.min(486, py - 10) : py;
      ctx.fillText(ml === maxMl ? `${ml} mL` : `${ml}`, 102, labelY);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createThermalTable(scene, width = 7.6, depth = 4.8) {
  const table = createLabTable(scene, {
    width,
    depth,
    material: surface(0xf3f6fa, { roughness: 0.72 })
  });
  table.castShadow = false;
  table.receiveShadow = true;

  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.56, depth - 0.56),
    surface(0xe8eff6, { roughness: 0.86 })
  );
  mat.name = 'thermal-table-mat';
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = 0.004;
  mat.castShadow = false;
  mat.receiveShadow = true;
  scene.add(mat);
  table.userData.mat = mat;
  return table;
}

export function createBeaker(parent, {
  radius = 0.44,
  height = 1.05,
  maxMl = 250,
  fillRatio = 0.6,
  liquidColor = 0x7dd3fc,
  liquidOpacity = 0.52,
  x = 0,
  y = 0,
  z = 0
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.25,
    roughness: 0.12,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.024, 36), glassMat);
  baseDisc.position.y = 0.012;
  baseDisc.castShadow = false;
  baseDisc.renderOrder = 4;
  group.add(baseDisc);

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 36, 1, true), glassMat);
  wall.position.y = height / 2;
  wall.castShadow = false;
  wall.renderOrder = 5;
  group.add(wall);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.55,
    roughness: 0.18,
    depthWrite: false
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.016, 12, 36), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height;
  rim.castShadow = false;
  rim.renderOrder = 6;
  group.add(rim);

  const innerBottomY = 0.05;
  const maxFillY = height * 0.86;
  const scaleTex = makeBeakerScaleTexture(maxMl, innerBottomY / height, maxFillY / height);
  const scaleStrip = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, height, 24, 1, true, -0.26, 0.52),
    new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, side: THREE.DoubleSide, toneMapped: false })
  );
  scaleStrip.position.y = height / 2;
  scaleStrip.castShadow = false;
  scaleStrip.renderOrder = 6;
  group.add(scaleStrip);

  const liquidMat = new THREE.MeshStandardMaterial({
    color: liquidColor,
    transparent: true,
    opacity: liquidOpacity,
    roughness: 0.18,
    depthWrite: false
  });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.93, radius * 0.93, 1, 32), liquidMat);
  liquid.castShadow = false;
  liquid.renderOrder = 2;
  group.add(liquid);

  const meniscusMat = new THREE.MeshStandardMaterial({
    color: liquidColor,
    transparent: true,
    opacity: Math.min(0.86, liquidOpacity + 0.18),
    roughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const meniscus = new THREE.Group();
  const meniscusDisc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.93, 32), meniscusMat);
  meniscusDisc.rotation.x = -Math.PI / 2;
  meniscusDisc.castShadow = false;
  meniscusDisc.renderOrder = 3;
  const meniscusRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.85, radius * 0.93, 32),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  );
  meniscusRing.rotation.x = -Math.PI / 2;
  meniscusRing.position.y = 0.002;
  meniscusRing.castShadow = false;
  meniscusRing.renderOrder = 4;
  meniscus.add(meniscusDisc, meniscusRing);
  group.add(meniscus);

  function setFill(ratio) {
    const r = clamp(ratio, 0, 1.12);
    if (r <= 0.001) {
      liquid.visible = false;
      meniscus.visible = false;
      return group.position.y + innerBottomY;
    }
    const fillH = r * (maxFillY - innerBottomY);
    const localSurfaceY = innerBottomY + fillH;
    liquid.visible = true;
    meniscus.visible = true;
    liquid.scale.y = fillH;
    liquid.position.y = innerBottomY + fillH / 2;
    meniscus.position.y = localSurfaceY;
    return group.position.y + localSurfaceY;
  }

  function setLiquidColor(hex, opacity) {
    liquidMat.color.setHex(hex);
    meniscusMat.color.setHex(hex);
    if (typeof opacity === 'number') {
      liquidMat.opacity = opacity;
      meniscusMat.opacity = Math.min(0.92, opacity + 0.18);
    }
  }

  setFill(fillRatio);
  return { group, radius, height, baseY: y, innerBottomY, maxFillY, liquid, meniscus, setFill, setLiquidColor };
}

export function createThermometer(parent, {
  minC = 0,
  maxC = 110,
  stepC = 10,
  height = 1.68,
  x = 0,
  y = 0,
  z = 0
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const bulbR = 0.052;
  const bulbY = 0.06;
  const plateW = 0.24;
  const plateBottomY = 0.115;
  const plateH = Math.max(0.6, height - 0.15);
  const plateCenterY = plateBottomY + plateH / 2;

  const { tex, bottomPadPx, topPadPx } = makeThermometerScaleTexture(minC, maxC, stepC);
  const scaleBottomY = plateBottomY + (bottomPadPx / 1024) * plateH;
  const scaleTopY = plateBottomY + ((1024 - topPadPx) / 1024) * plateH;

  const plateBack = new THREE.Mesh(
    new THREE.BoxGeometry(plateW, plateH, 0.02),
    surface(0xf8fafc, { roughness: 0.65 })
  );
  plateBack.position.set(0, plateCenterY, 0);
  plateBack.castShadow = false;
  group.add(plateBack);

  const scaleFace = new THREE.Mesh(
    new THREE.PlaneGeometry(plateW, plateH),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  scaleFace.position.set(0, plateCenterY, 0.011);
  scaleFace.castShadow = false;
  group.add(scaleFace);

  const stemGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.021, plateH + 0.06, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      roughness: 0.12,
      depthWrite: false
    })
  );
  stemGlass.position.set(0, plateCenterY + 0.01, 0.028);
  stemGlass.castShadow = false;
  stemGlass.renderOrder = 5;
  group.add(stemGlass);

  const topLoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.03, 0.008, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3 })
  );
  topLoop.position.set(0, plateBottomY + plateH + 0.055, 0.028);
  topLoop.castShadow = false;
  group.add(topLoop);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(bulbR, 24, 18), ink(0xdc2626));
  bulb.position.set(0, bulbY, 0.028);
  bulb.castShadow = false;
  group.add(bulb);

  const capillary = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 14), ink(0xdc2626));
  capillary.position.set(0, bulbY, 0.028);
  capillary.castShadow = false;
  group.add(capillary);

  function getTipLocalY(tempC) {
    const frac = clamp((tempC - minC) / (maxC - minC), 0, 1);
    return scaleBottomY + frac * (scaleTopY - scaleBottomY);
  }

  function setTemp(tempC) {
    const tipY = getTipLocalY(tempC);
    const colH = Math.max(0.005, tipY - bulbY);
    capillary.scale.y = colH;
    capillary.position.y = bulbY + colH / 2;
    return tipY;
  }

  setTemp(clamp(25, minC, maxC));
  return { group, bulbY, scaleBottomY, scaleTopY, setTemp, getTipLocalY };
}

export function createFlowArrow(parent, color = 0xf97316, length = 0.45) {
  const group = new THREE.Group();
  const mat = ink(color);
  const headLen = Math.min(length * 0.34, 0.16);
  const shaftLen = Math.max(0.04, length - headLen);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, shaftLen, 12), mat);
  shaft.position.y = shaftLen / 2;
  shaft.castShadow = false;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.055, headLen, 14), mat);
  cone.position.y = shaftLen + headLen / 2;
  cone.castShadow = false;
  group.add(shaft, cone);
  group.setColor = (hex) => { mat.color.setHex(hex); };
  parent.add(group);
  return group;
}

export function createParticlePool(parent, count, radius = 0.032, color = 0x93c5fd, opacity = 0.85) {
  const group = new THREE.Group();
  parent.add(group);
  const geo = new THREE.SphereGeometry(radius, 12, 10);
  const particles = Array.from({ length: count }, () => {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: false,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.visible = false;
    group.add(mesh);
    return mesh;
  });

  function setAt(i, x, y, z, scale = 1, visible = true, colorHex = null) {
    const p = particles[i];
    if (!p) return;
    p.visible = visible;
    if (!visible) return;
    p.position.set(x, y, z);
    p.scale.setScalar(scale);
    if (colorHex !== null) p.material.color.setHex(colorHex);
  }

  function hideAll() {
    for (const p of particles) p.visible = false;
  }

  return { group, particles, setAt, hideAll };
}

export function createAlcoholLamp(parent, { x = 0, y = 0, z = 0 } = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.34,
    roughness: 0.14,
    depthWrite: false
  });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.26, 28), glassMat);
  tank.position.y = 0.13;
  tank.castShadow = false;
  tank.renderOrder = 3;
  group.add(tank);

  const fuel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.245, 0.15, 24),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.48, roughness: 0.15, depthWrite: false })
  );
  fuel.position.y = 0.085;
  fuel.castShadow = false;
  fuel.renderOrder = 2;
  group.add(fuel);

  const collar = part(group, new THREE.CylinderGeometry(0.075, 0.095, 0.08, 20), surface(0xf8fafc, { roughness: 0.45 }), 0, 0.285, 0);
  collar.receiveShadow = true;

  const wick = part(group, new THREE.CylinderGeometry(0.018, 0.02, 0.09, 12), surface(0xe2d6c3, { roughness: 0.95 }), 0, 0.345, 0);
  wick.castShadow = false;

  const burnerTopY = 0.39;
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, burnerTopY - 0.01, 0);
  group.add(flameGroup);

  const outerFlame = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 18, 16),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false })
  );
  outerFlame.scale.set(1, 2.35, 1);
  outerFlame.position.y = 0.16;
  outerFlame.castShadow = false;
  outerFlame.renderOrder = 7;

  const innerFlame = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false })
  );
  innerFlame.scale.set(1, 2.15, 1);
  innerFlame.position.y = 0.115;
  innerFlame.castShadow = false;
  innerFlame.renderOrder = 8;

  const coreFlame = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })
  );
  coreFlame.scale.set(1, 1.85, 1);
  coreFlame.position.y = 0.068;
  coreFlame.castShadow = false;
  coreFlame.renderOrder = 9;

  flameGroup.add(outerFlame, innerFlame, coreFlame);

  const cap = new THREE.Group();
  const capMat = surface(0xf1f5f9, { roughness: 0.35 });
  const capBody = part(cap, new THREE.CylinderGeometry(0.078, 0.098, 0.16, 20), capMat, 0, 0.08, 0);
  const capKnob = part(cap, new THREE.SphereGeometry(0.032, 16, 12), surface(0x2563eb, { roughness: 0.4 }), 0, 0.175, 0);
  capBody.receiveShadow = capKnob.receiveShadow = true;
  cap.position.set(0.52, 0, 0);
  group.add(cap);

  const windGroup = new THREE.Group();
  const wind1 = createFlowArrow(windGroup, 0xef4444, 0.42);
  wind1.rotation.z = -Math.PI / 2;
  wind1.position.set(-0.62, burnerTopY + 0.14, 0.05);
  const wind2 = createFlowArrow(windGroup, 0xf97316, 0.36);
  wind2.rotation.z = -Math.PI / 2;
  wind2.position.set(-0.56, burnerTopY + 0.05, -0.05);
  windGroup.visible = false;
  group.add(windGroup);

  const alertBadge = createBadgeSprite('⚠️ 严禁用嘴吹灭！请用灯帽盖灭', {
    bg: '#991b1b',
    border: '#f87171',
    textColor: '#ffffff',
    scale: 1.72
  });
  alertBadge.position.set(0, 1.12, 0.15);
  alertBadge.visible = false;
  group.add(alertBadge);

  function setState({ lit = true, capped = false, blownOut = false, time = 0 } = {}) {
    cap.position.set(capped ? 0 : 0.52, capped ? 0.255 : 0, 0);
    if (blownOut) {
      flameGroup.visible = true;
      flameGroup.rotation.z = -1.18 + Math.sin(time * 24) * 0.12;
      const surge = 1.35 + 0.35 * Math.sin(time * 28);
      flameGroup.scale.set(1.15, surge, 1.15);
      windGroup.visible = true;
      alertBadge.visible = true;
    } else {
      windGroup.visible = false;
      alertBadge.visible = false;
      flameGroup.visible = Boolean(lit && !capped);
      flameGroup.rotation.z = 0;
      const pulse = 1 + 0.07 * Math.sin(time * 9) + 0.04 * Math.cos(time * 14);
      flameGroup.scale.set(1, pulse, 1);
    }
  }

  setState({ lit: true, capped: false, blownOut: false, time: 0 });
  return { group, flameGroup, cap, alertBadge, burnerTopY, setState };
}

export function createRetortStand(parent, { x = -1.2, y = 0, z = 0, rodHeight = 2.85, armDir = 1 } = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const ironMat = surface(0x1e293b, { roughness: 0.52, metalness: 0.38 });
  const steelMat = surface(0xb6c6d6, { roughness: 0.34, metalness: 0.55 });

  box(group, ironMat, [1.18, 0.1, 0.86], [0.22 * armDir, 0.05, 0]);
  part(group, new THREE.CylinderGeometry(0.068, 0.075, 0.08, 18), ironMat, 0, 0.12, 0);
  part(group, new THREE.CylinderGeometry(0.042, 0.042, rodHeight, 18), steelMat, 0, 0.08 + rodHeight / 2, 0);

  function addRingClamp(clampY, ringRadius = 0.48, targetX = x + 1.2 * armDir) {
    const dx = targetX - x;
    const clampGroup = new THREE.Group();
    group.add(clampGroup);

    box(clampGroup, ironMat, [0.13, 0.12, 0.12], [0, clampY, 0]);
    const dir = dx >= 0 ? 1 : -1;
    const edgeX = dx - dir * ringRadius;
    bar(clampGroup, steelMat, 0.022, vec(0, clampY, 0), vec(edgeX, clampY, 0));

    const ring = part(clampGroup, new THREE.TorusGeometry(ringRadius, 0.022, 12, 36), ironMat, dx, clampY, 0);
    ring.rotation.x = Math.PI / 2;
    return clampGroup;
  }

  function addWireGauze(gauzeY, ringRadius = 0.48, targetX = x + 1.2 * armDir) {
    const dx = targetX - x;
    const gauzeGroup = new THREE.Group();
    group.add(gauzeGroup);

    const gauzeTex = makeWireGauzeTexture();
    const gauzeMesh = part(
      gauzeGroup,
      new THREE.CylinderGeometry(ringRadius * 0.98, ringRadius * 0.98, 0.014, 28),
      surface(0xffffff, { map: gauzeTex, roughness: 0.55, metalness: 0.4 }),
      dx, gauzeY + 0.019, 0
    );
    const ceramic = part(
      gauzeGroup,
      new THREE.CylinderGeometry(ringRadius * 0.56, ringRadius * 0.56, 0.018, 24),
      surface(0xf8fafc, { roughness: 0.9 }),
      dx, gauzeY + 0.021, 0
    );
    ceramic.receiveShadow = true;

    const localTopY = gauzeY + 0.03;
    return {
      group: gauzeGroup,
      gauzeMesh,
      topY: y + localTopY,
      setVisible(visible) {
        gauzeGroup.visible = Boolean(visible);
      }
    };
  }

  function addClipClamp(clipY, targetX = x + 1.2 * armDir, targetZ = z) {
    const clipGroup = new THREE.Group();
    group.add(clipGroup);

    const boss = box(clipGroup, ironMat, [0.12, 0.11, 0.12], [0, clipY, 0]);
    const arm = bar(clipGroup, steelMat, 0.02, vec(0, clipY, 0), vec(targetX - x, clipY, targetZ - z));
    const jawLeft = box(clipGroup, ironMat, [0.028, 0.04, 0.09], [targetX - x - 0.036, clipY, targetZ - z]);
    const jawRight = box(clipGroup, ironMat, [0.028, 0.04, 0.09], [targetX - x + 0.036, clipY, targetZ - z]);

    function setPosition(newY, newX = targetX, newZ = targetZ) {
      const dx = newX - x;
      const dz = newZ - z;
      boss.position.y = newY;
      const delta = vec(dx, 0, dz);
      arm.position.set(dx / 2, newY, dz / 2);
      arm.scale.y = Math.max(delta.length(), 0.0001);
      if (delta.lengthSq() > 0) arm.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize());
      jawLeft.position.set(dx - 0.036, newY, dz);
      jawRight.position.set(dx + 0.036, newY, dz);
    }

    return { group: clipGroup, setPosition };
  }

  return { group, addRingClamp, addWireGauze, addClipClamp };
}

export function createSyringe(parent, {
  maxMl = 30,
  barrelLen = 2.1,
  radius = 0.34,
  x = 0,
  y = 0,
  z = 0
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const localChamberBottomY = 0.22;
  const strokeLen = barrelLen * 0.84;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.26,
    roughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.16, 18), glassMat);
  nozzle.position.y = 0.13;
  nozzle.castShadow = false;
  nozzle.renderOrder = 4;
  group.add(nozzle);

  const barrelBase = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.022, 32), glassMat);
  barrelBase.position.y = localChamberBottomY;
  barrelBase.castShadow = false;
  barrelBase.renderOrder = 4;
  group.add(barrelBase);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, barrelLen, 32, 1, true), glassMat);
  barrel.position.y = localChamberBottomY + barrelLen / 2;
  barrel.castShadow = false;
  barrel.renderOrder = 5;
  group.add(barrel);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.28, radius * 1.28, 0.036, 32), glassMat);
  flange.position.y = localChamberBottomY + barrelLen;
  flange.castShadow = false;
  flange.renderOrder = 5;
  group.add(flange);

  const scaleTex = makeSyringeScaleTexture(maxMl, strokeLen / barrelLen);
  const scaleStrip = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, barrelLen, 24, 1, true, -0.28, 0.56),
    new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, side: THREE.DoubleSide, toneMapped: false })
  );
  scaleStrip.position.y = localChamberBottomY + barrelLen / 2;
  scaleStrip.castShadow = false;
  scaleStrip.renderOrder = 6;
  group.add(scaleStrip);

  const cap = new THREE.Group();
  const capMat = surface(0xef4444, { roughness: 0.35 });
  part(cap, new THREE.CylinderGeometry(0.072, 0.088, 0.14, 20), capMat, 0, 0.09, 0);
  part(cap, new THREE.CylinderGeometry(0.088, 0.088, 0.02, 20), capMat, 0, 0.01, 0);
  group.add(cap);

  const plunger = new THREE.Group();
  const sealH = 0.11;
  const seal = part(plunger, new THREE.CylinderGeometry(radius * 0.91, radius * 0.91, sealH, 28), surface(0x1e293b, { roughness: 0.72 }), 0, sealH / 2, 0);
  seal.castShadow = false;
  const rodLen = barrelLen * 0.96;
  const rod = part(plunger, new THREE.CylinderGeometry(0.048, 0.048, rodLen, 14), surface(0xe2e8f0, { roughness: 0.45 }), 0, sealH + rodLen / 2, 0);
  rod.castShadow = false;
  const thumbCap = part(plunger, new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 0.048, 28), surface(0xcbd5e1, { roughness: 0.35 }), 0, sealH + rodLen + 0.024, 0);
  thumbCap.receiveShadow = true;
  group.add(plunger);

  const chamberBottomY = y + localChamberBottomY;

  function chamberTopY(ml) {
    const frac = clamp(ml / maxMl, 0, 1.06);
    return chamberBottomY + frac * strokeLen;
  }

  function setVolume(ml) {
    const frac = clamp(ml / maxMl, 0, 1.06);
    plunger.position.y = localChamberBottomY + frac * strokeLen;
    return y + plunger.position.y;
  }

  function setCapped(capped) {
    if (capped) {
      cap.position.set(0, 0, 0);
      cap.rotation.set(0, 0, 0);
    } else {
      cap.position.set(radius + 0.26, 0.088, 0.1);
      cap.rotation.set(0, 0, Math.PI / 2);
    }
  }

  setVolume(Math.min(maxMl, 20));
  setCapped(true);
  return { group, cap, plunger, setVolume, setCapped, chamberBottomY, chamberTopY };
}

export function createTestTubeRack(parent, { count = 3, spacing = 1.05, x = 0, y = 0, z = 0 } = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const woodMat = surface(0xc8955c, { roughness: 0.68 });
  const width = (count - 1) * spacing + 1.24;
  const baseH = 0.1;
  const railY = 1.18;

  box(group, woodMat, [width, baseH, 0.72], [0, baseH / 2, 0]);
  for (const side of [-1, 1]) {
    box(group, woodMat, [0.1, railY - baseH, 0.56], [side * (width / 2 - 0.14), baseH + (railY - baseH) / 2, 0]);
  }
  box(group, woodMat, [width, 0.07, 0.52], [0, railY, 0]);

  const slots = [];
  const collarMat = surface(0x9a6b3b, { roughness: 0.6 });
  for (let i = 0; i < count; i++) {
    const localX = (i - (count - 1) / 2) * spacing;
    const collar = part(group, new THREE.TorusGeometry(0.185, 0.02, 10, 24), collarMat, localX, railY + 0.036, 0);
    collar.rotation.x = Math.PI / 2;
    slots.push({
      x: x + localX,
      localX,
      bottomY: y + baseH + 0.005,
      tubeHeight: 1.75,
      tubeRadius: 0.165
    });
  }

  return { group, slots };
}

export function createPartLabel(parent, text, position, scale = 0.82) {
  const sprite = createBadgeSprite(text, {
    scale,
    bg: '#ffffff',
    border: '#1d4ed8',
    textColor: '#0f172a'
  });
  if (Array.isArray(position)) sprite.position.set(...position);
  else sprite.position.copy(position);
  parent.add(sprite);
  return sprite;
}

export { disableShadows };
