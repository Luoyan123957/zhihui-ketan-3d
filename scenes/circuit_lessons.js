import * as THREE from 'three';
import { createLabTable, createBatteryTexture, createWoodTexture } from './scene_utils.js';
import { createStudioLessonScene, vec, surface, ink, part, box, ball, bar, placeBar, label } from './studio_scene.js';

const { clamp, degToRad, radToDeg } = THREE.MathUtils;

function cable(parent, material, points, radius = 0.037) {
  const curve = new THREE.CurvePath();
  for (let i = 1; i < points.length; i++) curve.add(new THREE.LineCurve3(points[i - 1], points[i]));
  return { mesh: part(parent, new THREE.TubeGeometry(curve, 60, radius, 8, false), material), curve };
}

function buildCircuit({ scene }, anatomy, magnet) {
  const copper = surface(0xe9a25c, { metalness: 0.48 });
  const steel = surface(0xb7c8d6, { metalness: 0.56 });
  const slate = surface(0x29405a);
  const red = surface(0xe64e46);
  const blue = surface(0x417ac0);
  createLabTable(scene, { width: 6.5, depth: 4.4, material: surface(0xffffff, { map: createWoodTexture('#b0bfd0', '#8295a8') }) });
  box(scene, slate, [1.55, 0.13, 1.58], [-1.7, 0.065, -0.48]);
  const batterySurface = surface(0xffffff, { map: createBatteryTexture('1.5 V 教学电池'), metalness: 0.18, emissive: 0xff241a, emissiveIntensity: 0 });
  const batteries = Array.from({ length: magnet ? 3 : 1 }, (_, i) => {
    const cell = new THREE.Group();
    cell.position.set(-1.7, 0.34, -1.0 + i * 0.45);
    scene.add(cell);
    bar(cell, batterySurface, 0.19, vec(-0.55, 0, 0), vec(0.55, 0, 0));
    bar(cell, copper, 0.11, vec(0.55, 0, 0), vec(0.68, 0, 0));
    bar(cell, steel, 0.14, vec(-0.64, 0, 0), vec(-0.55, 0, 0));
    return cell;
  });
  const pos = vec(-1.02, 0.34, -1);
  const neg = vec(-2.38, 0.34, -1);
  const posTerminal = bar(scene, red, 0.072, pos.clone().add(vec(0, -0.19, 0)), pos);
  const negTerminal = bar(scene, blue, 0.072, neg.clone().add(vec(0, -0.19, 0)), neg);
  const intercell = batteries.slice(1).map((_, i) => {
    const z = -1 + i * 0.45;
    return cable(scene, steel, [vec(-1.02, 0.34, z + 0.45), vec(-0.85, 0.19, z + 0.45),
      vec(-0.85, 0.18, z + 0.23), vec(-2.52, 0.18, z + 0.23), vec(-2.52, 0.34, z), vec(-2.38, 0.34, z)]).mesh;
  });
  const returns = batteries.map((_, i) => {
    const z = -1 + i * 0.45;
    return cable(scene, blue, [vec(-2.38, 0.34, z), vec(-2.63, 0.15, z), vec(-2.56, 0.14, 1.39), vec(-1.03, 0.19, 1.39)]);
  });
  box(scene, slate, [1.17, 0.12, 0.58], [-0.57, 0.06, 1.39]);
  const switchLeft = vec(-1.03, 0.19, 1.39), switchRight = vec(-0.12, 0.19, 1.39);
  box(scene, copper, [0.13, 0.08, 0.24], [-1.03, 0.15, 1.39]);
  box(scene, copper, [0.13, 0.08, 0.24], [-0.12, 0.15, 1.39]);
  const switchArm = bar(scene, copper, 0.06, switchLeft, switchRight);
  const bypass = cable(scene, red, [pos, vec(-0.66, 0.33, -1.2), vec(-0.63, 0.20, -1.66), vec(-2.54, 0.20, -1.67),
    vec(-2.65, 0.36, -1.23), neg], 0.064);
  const severed = [
    cable(scene, red, [pos, vec(-0.66, 0.33, -1.2), vec(-0.63, 0.20, -1.66), vec(-1.48, 0.2, -1.66)], 0.064).mesh,
    cable(scene, red, [vec(-1.78, 0.2, -1.66), vec(-2.54, 0.20, -1.67), vec(-2.65, 0.36, -1.23), neg], 0.064).mesh
  ];
  const bypassDots = Array.from({ length: 16 }, () => ball(scene, ink(0xff9674), 0.043, [0, 0, 0]));
  const protection = box(scene, surface(0xefc48e), [0.36, 0.18, 0.22], [-0.47, 0.17, -1.0]);
  label(anatomy, '限流元件', [-0.33, 0.45, -1.14], 0.91);
  label(anatomy, '开关', [-0.55, 0.59, 1.48], 0.62);
  const startWire = cable(scene, red, [pos, vec(-0.65, 0.17, -1.0), vec(-0.46, 0.17, -1.0)]);
  const lead = bar(scene, red, 0.037, vec(-0.29, 0.17, -1), vec(0.2, 0.32, -1));
  const endLead = bar(scene, blue, 0.037, vec(1, 0.3, 1.28), switchRight);
  let pulseTime = 0;
  let shortTime = 0;

  let apparatus;
  if (magnet) {
    box(scene, slate, [2.73, 0.13, 0.64], [1.16, 0.065, -0.26]);
    box(scene, steel, [0.12, 0.51, 0.20], [0.18, 0.365, -0.26]);
    box(scene, steel, [0.12, 0.51, 0.20], [2.03, 0.365, -0.26]);
    const coilY = 0.69, coilZ = -0.26;
    const core = bar(scene, steel, 0.126, vec(-0.05, coilY, coilZ), vec(2.4, coilY, coilZ));
    const wood = surface(0xa56b40);
    bar(scene, steel, 0.172, vec(-0.13, coilY, coilZ), vec(-0.05, coilY, coilZ));
    const tapA = vec(0.19, 0.38, -0.69), tapB = vec(2.215, 0.39, 0.18);
    ball(scene, copper, 0.077, tapA.toArray());
    ball(scene, copper, 0.077, tapB.toArray());
    const coils = new Map([20, 40, 60].map((turns) => {
      const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
        const a = i * 2 * Math.PI / 10 + Math.PI / 2;
        return vec(0.23 + 1.76 * i / (turns * 10), coilY + 0.171 * Math.sin(a), coilZ + 0.171 * Math.cos(a));
      });
      const shape = new THREE.CatmullRomCurve3(points);
      const mesh = part(scene, new THREE.TubeGeometry(shape, turns * 12, 0.013, 6, false), copper);
      return [turns, mesh];
    }));
    const coilStart = vec(0.23, coilY + 0.171, coilZ);
    const coilEnd = vec(1.99, coilY + 0.171, coilZ);
    cable(scene, copper, [coilStart, vec(0.20, 0.85, -0.66), tapA]);
    const coilReturn = bar(scene, copper, 0.032, coilEnd, tapB);
    cable(scene, blue, [tapB, vec(2.18, 0.21, 1.45), vec(0.35, 0.21, 1.45)]);
    box(scene, surface(0x97bac5), [1.22, 0.08, 1.33], [2.13, 0.045, 0.38]);
    const pins = Array.from({ length: 12 }, (_, i) => {
      const pin = new THREE.Group();
      const x = 1.69 + 0.25 * (i % 4), z = 0.02 + Math.floor(i / 4) * 0.29;
      pin.position.set(x, 0.127, z);
      scene.add(pin);
      bar(pin, steel, 0.015, vec(-0.11, 0, 0), vec(0.10, 0, 0));
      ball(pin, i % 2 ? ink(0xf7d890) : steel, 0.038, [-0.12, 0, 0]);
      return { pin, x, z };
    });
    const north = label(scene, 'N 北', [2.47, 1.04, -0.29], 0.57);
    const south = label(scene, 'S 南', [-0.1, 1.04, -0.29], 0.57);
    label(anatomy, '绕铁钉的绝缘线圈', [1.22, 1.36, -0.26], 1.46);
    apparatus = (s, active, dt) => {
      const lifted = active && s.core !== 'wood' ? clamp(Math.round((s.turns / 20 + 1) * (0.88 + 0.48 * s.batteries)), 1, 12) : 0;
      core.material = s.core === 'wood' ? wood : steel;
      const loose = tapB.clone().add(vec(0.02, 0.27, -0.05));
      placeBar(coilReturn, coilEnd, s.disconnected ? loose : tapB);
      for (const [turns, mesh] of coils) mesh.visible = turns === s.turns;
      north.visible = south.visible = active && s.core !== 'wood';
      north.position.x = s.polarity > 0 ? 2.47 : -0.13;
      south.position.x = s.polarity > 0 ? -0.13 : 2.47;
      placeBar(lead, vec(-0.29, 0.17, -1), tapA);
      placeBar(endLead, vec(0.35, 0.21, 1.45), switchRight);
      pins.forEach(({ pin, x, z }, i) => {
        const raise = i < lifted;
        pin.position.x = THREE.MathUtils.damp(pin.position.x, raise ? 2.145 + (i % 4) * 0.038 : x, 7, dt);
        pin.position.z = THREE.MathUtils.damp(pin.position.z, raise ? -0.205 + (i % 3) * 0.065 : z, 7, dt);
        pin.position.y = THREE.MathUtils.damp(pin.position.y, raise ? 0.51 - Math.floor(i / 3) * 0.045 : 0.127, 9, dt);
        pin.rotation.z = THREE.MathUtils.damp(pin.rotation.z, raise ? 1.23 : 0, 8, dt);
      });
      return { metric: '吸起大头针 ' + lifted + ' 枚', pinCount: lifted, northAt: active && s.core !== 'wood' ? s.polarity > 0 ? 'tip' : 'head' : 'none',
        condition: s.batteries + ' 节 · ' + s.turns + ' 匝 · 开关' + (s.switchClosed ? '接通' : '断开'),
        conclusion: '同一器材条件下逐次比较。针数为示意读数；断电后观察大头针落下。' };
    };
  } else {
    const center = vec(1.09, 0.1, -0.33);
    const compass = part(scene, new THREE.CylinderGeometry(0.82, 0.82, 0.17, 48), slate, center.x, 0.095, center.z);
    part(scene, new THREE.CylinderGeometry(0.74, 0.74, 0.017, 48), surface(0xd8e8ef), center.x, 0.184, center.z);
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      box(compass, ink(0x24364a), [0.017, 0.006, i % 6 ? 0.045 : 0.085], [0.66 * Math.sin(a), 0.103, 0.66 * Math.cos(a)]).rotation.y = a;
    }
    const needle = new THREE.Group();
    needle.position.set(center.x, 0.228, center.z);
    scene.add(needle);
    const northNeedle = part(needle, new THREE.ConeGeometry(0.107, 0.61, 4), red, 0, 0, -0.297);
    northNeedle.rotation.x = -Math.PI / 2;
    const southNeedle = part(needle, new THREE.ConeGeometry(0.107, 0.61, 4), blue, 0, 0, 0.297);
    southNeedle.rotation.x = Math.PI / 2;
    ball(needle, steel, 0.05, [0, 0, 0]);
    label(scene, '北', [1.10, 0.39, -1.22], 0.52);
    label(anatomy, '直导线在磁针上方', [1.22, 1.18, -0.28], 1.4);
    const straight = bar(scene, copper, 0.042, vec(1.1, 0.68, -1.58), vec(1.1, 0.68, 0.91));
    const mountA = bar(scene, slate, 0.061, vec(0,0,0), vec(0,1,0));
    const mountB = bar(scene, slate, 0.061, vec(0,0,0), vec(0,1,0));
    const returnRest = bar(scene, blue, 0.038, vec(0,0,0), vec(0,1,0));
    const dots = Array.from({ length: 11 }, () => ball(scene, ink(0xfee084), 0.045, [0, 0, 0]));
    apparatus = (s, active, dt) => {
      const alpha = degToRad(s.wireAngle);
      // The wire field competes with the north-pointing field of Earth.
      const field = s.polarity * 0.83;
      const target = active ? Math.atan2(field * Math.cos(alpha), 1 - field * Math.sin(alpha)) : 0;
      needle.rotation.y = THREE.MathUtils.damp(needle.rotation.y, target, 10, dt);
      const a = vec(center.x - 1.24 * Math.sin(alpha), 0.59, center.z - 1.24 * Math.cos(alpha));
      const b = vec(center.x + 1.24 * Math.sin(alpha), 0.59, center.z + 1.24 * Math.cos(alpha));
      const baseA = vec(a.x, 0.1, a.z), baseB = vec(b.x, 0.1, b.z);
      placeBar(straight, a, b);
      placeBar(mountA, baseA, a);
      placeBar(mountB, baseB, b);
      if (s.bypass) {
        placeBar(lead, vec(-0.29, 0.17, -1), vec(-0.20, 0.17, -1));
        placeBar(endLead, switchRight, vec(0.11, 0.19, 1.39));
      } else {
        placeBar(lead, vec(-0.29, 0.17, -1), a);
        placeBar(endLead, vec(b.x, 0.20, 1.39), switchRight);
      }
      placeBar(returnRest, b, vec(b.x, 0.20, 1.39));
      returnRest.visible = !s.bypass;
      dots.forEach((dot, i) => {
        dot.visible = active;
        dot.position.copy(a).lerp(b, ((i / dots.length + pulseTime * 0.8 * s.polarity) % 1 + 1) % 1);
      });
      const deflection = radToDeg(needle.rotation.y);
      return { metric: '磁针偏转 ' + (Math.abs(deflection) < 0.05 ? '0.0' : deflection.toFixed(1)) + '°',
        deflection, targetDeflection: radToDeg(target), condition: '导线 ' + s.wireAngle + '° · 开关' + (s.switchClosed ? '接通' : '断开'),
        conclusion: '观察磁针随通断和电流方向发生的变化。' };
    };
  }
  return {
    point: magnet ? [1.64, 0.60, 0] : [1.0, 0.36, -0.28],
    close: [0.5, 2.92, 3.1], radius: magnet ? 0.83 : 0.92,
    shots: {
      oersted_short: { point: [-1.64, 0.29, -1.07], view: [-0.33, 2.82, 2.8], radius: 0.79 },
      magnet_open_turn: { point: [2.18, 0.53, 0.18], view: [0.52, 1.94, 2.57], radius: 0.49 }
    },
    restart() { shortTime = 0; },
    update(s, dt) {
      pulseTime += dt;
      shortTime = s.bypass ? shortTime + dt : 0;
      const protectedCutoff = shortTime >= 3.2;
      const simulatedCelsius = s.bypass ? Math.round(25 + Math.min(1, shortTime / 3.2) * 43) : 25;
      batteries.forEach((cell, i) => {
        cell.visible = i < (s.batteries || 1);
        cell.rotation.y = s.polarity < 0 ? Math.PI : 0;
      });
      intercell.forEach((mesh, i) => { mesh.visible = i + 1 < s.batteries; });
      returns.forEach(({ mesh }, i) => { mesh.visible = !s.bypass && i === (s.batteries || 1) - 1; });
      posTerminal.material = s.polarity > 0 ? red : blue;
      negTerminal.material = s.polarity > 0 ? blue : red;
      batterySurface.emissiveIntensity = s.bypass ? (simulatedCelsius - 25) / 34 : 0;
      placeBar(switchArm, switchLeft, s.switchClosed ? switchRight : switchRight.clone().add(vec(-0.14, 0.48, 0)));
      bypass.mesh.visible = Boolean(s.bypass && !protectedCutoff);
      severed.forEach((piece) => { piece.visible = Boolean(s.bypass && protectedCutoff); });
      protection.visible = startWire.mesh.visible = !s.bypass;
      bypassDots.forEach((dot, index) => {
        dot.visible = Boolean(s.bypass && !protectedCutoff);
        if (dot.visible) bypass.curve.getPointAt((pulseTime * 1.7 + index / bypassDots.length) % 1, dot.position);
      });
      const energized = Boolean(s.switchClosed && !s.bypass && !s.disconnected);
      const result = apparatus(s, energized, dt);
      if (s.bypass) result.metric = '模拟 ' + simulatedCelsius + ' °C · ' + (protectedCutoff ? '烧损断开（模拟）' : '电池升温');
      return { ...result, energized, simulatedCelsius, protectedCutoff };
    }
  };
}

export function createCircuitLesson(container, callbacks) {
  return createStudioLessonScene(container, callbacks, callbacks.mode,
    { lighting: 'darklab', cameraPos: [0.30, 4.6, 6.45], targetPos: [0, 0.31, 0], maxDistance: 13 },
    (rig, anatomy) => buildCircuit(rig, anatomy, callbacks.mode === 'electromagnet'));
}
