import * as THREE from 'three';
import { createEarthSurfaceTexture } from './scene_utils.js';
import { createStudioLessonScene, vec, surface, ink, part, box, ball, bar, placeBar, label } from './studio_scene.js';

const { degToRad, radToDeg, clamp } = THREE.MathUtils;
const up = vec(0, 1, 0);

function orbit(parent, material, radius, thickness = 0.016) {
  const ring = part(parent, new THREE.TorusGeometry(radius, thickness, 8, 96), material);
  ring.rotation.x = -Math.PI / 2;
  return ring;
}

function globeScene({ scene, lights }, anatomy, seasons) {
  lights.ambient.intensity = 0.12;
  lights.hemi.intensity = 0.13;
  lights.rimLight.intensity = 0;
  lights.keyLight.castShadow = false;
  lights.keyLight.intensity = 2.7;
  scene.add(lights.keyLight.target);
  const radius = seasons ? 0.88 : 1.34;
  const orbitRadius = seasons ? 2.7 : 2.82;
  const sun = ball(scene, ink(0xffd260), seasons ? 0.82 : 0.57, [0, 0, 0]);
  const outerGlow = ball(sun, new THREE.MeshBasicMaterial({
    color: 0xffb53d, transparent: true, opacity: 0.19, depthWrite: false
  }), seasons ? 0.91 : 0.65, [0, 0, 0]);
  outerGlow.castShadow = false;
  label(sun, '太阳', [0, 0.98, 0], 0.62, true);
  const orbitLine = orbit(scene, ink(0x376185), orbitRadius);
  const earth = new THREE.Group();
  const axis = new THREE.Group();
  const spin = new THREE.Group();
  earth.add(axis);
  axis.add(spin);
  scene.add(earth);

  ball(spin, surface(0xffffff, { map: createEarthSurfaceTexture() }), radius, [0, 0, 0]);
  bar(axis, ink(0xbfe6ff), 0.022, vec(0, -radius - 0.29, 0), vec(0, radius + 0.29, 0));
  label(axis, '北极', [0, radius + 0.54, 0], 0.55, true);
  const equator = orbit(axis, ink(0x529bd3), radius + 0.012, 0.013);
  const terminator = orbit(earth, ink(0x81dfff), radius + 0.013, 0.015);
  const terminatorRotation = new THREE.Quaternion();
  const city = ball(spin, ink(0xffbd5b), 0.078, [-radius * 0.69, 0, radius * 0.724]);
  label(city, seasons ? '观测纬度' : '观测城市', [0, 0.28, 0], 0.78, true);
  const sunbeamMaterial = ink(0xffdd7b);
  const sunbeams = [-0.46, 0, 0.46].map((y) => bar(anatomy, sunbeamMaterial, 0.016, vec(-1, y, 0), vec(1, y, 0)));
  const raysLabel = label(anatomy, '平行太阳光', [0, 1.05, 0], 1, true);

  let seasonMarks, gnomonShadow, directPoint;
  if (seasons) {
    seasonMarks = ['春分', '夏至', '秋分', '冬至'].map((name, i) => {
      const a = i * Math.PI / 2;
      const p = [orbitRadius * Math.cos(a), -0.43, -orbitRadius * Math.sin(a)];
      ball(scene, ink(0xa5ddff), 0.07, [p[0], 0, p[2]]);
      return label(scene, name, p, 0.63, true);
    });
    const station = new THREE.Group();
    station.position.set(0.55, -0.9, 2.78);
    scene.add(station);
    box(station, surface(0x405773), [2.35, 0.10, 0.7], [-0.15, -0.06, 0]);
    bar(station, ink(0xfff4d0), 0.032, vec(-1.08, 0, 0), vec(-1.08, 0.35, 0));
    for (let i = 0; i < 9; i++) box(station, ink(0x9fcce9), [0.013, 0.006, 0.15], [-1.08 + i * 0.24, 0, 0]);
    gnomonShadow = bar(station, ink(0x101b35), 0.029, vec(-1.08, 0.03, 0), vec(-0.5, 0.03, 0));
    label(station, '同地正午影长', [0, 0.63, 0], 1.1, true);
    directPoint = ball(earth, ink(0xffed9e), 0.065, [0, 0, 0]);
    label(directPoint, '直射点', [0, 0.26, 0], 0.62, true);
  } else {
    label(anatomy, '晨昏线', [1.05, 1.53, 0], 0.85, true);
  }

  const direction = vec(0, 0, 0);
  const spinAxis = vec(0, 0, 0);
  const between = vec(0, 0, 0);
  const cityWorld = vec(0, 0, 0);
  let phase = 0;
  return {
    point: () => earth.position.clone(),
    close: seasons ? [2.0, 3.05, 3.45] : [1.15, 2.0, 3.9],
    radius: seasons ? 0.91 : 1.32,
    restart() { phase = 0; },
    update(s, dt) {
      if (s.autoRotate) phase += dt * (seasons ? 14 : 25 * s.speed);
      const angle = degToRad(seasons ? s.season + phase : s.hypothesis === 'both' ? phase / 6 : phase);
      const tilted = degToRad(seasons ? s.tilt ?? 23.5 : 0);
      const earthTravels = seasons || ['earth_orbit', 'both'].includes(s.hypothesis);
      const sunTravels = !seasons && s.hypothesis === 'sun_orbit';
      const rotates = seasons || ['spin', 'both'].includes(s.hypothesis);

      earth.position.set(earthTravels ? orbitRadius * Math.cos(angle) : 0, 0, earthTravels ? -orbitRadius * Math.sin(angle) : 0);
      sun.position.set(earthTravels ? 0 : -orbitRadius * Math.cos(sunTravels ? angle * 0.73 : 0),
        0, sunTravels ? orbitRadius * Math.sin(angle * 0.73) : earthTravels ? 0 : -0.6);
      orbitLine.visible = earthTravels || sunTravels;
      direction.copy(sun.position).sub(earth.position).normalize();
      spinAxis.set(0, Math.cos(tilted), Math.sin(tilted));
      if (s.tracksSun) spinAxis.set(direction.x * Math.sin(tilted), Math.cos(tilted), direction.z * Math.sin(tilted));
      axis.quaternion.setFromUnitVectors(up, spinAxis);
      spin.rotation.y = rotates ? seasons ? angle * 9 : degToRad(phase) : 0;
      terminatorRotation.setFromUnitVectors(up, direction);
      terminator.quaternion.copy(terminatorRotation);
      terminator.rotateX(-Math.PI / 2);
      equator.visible = anatomy.visible || seasons;
      lights.keyLight.position.copy(earth.position).addScaledVector(direction, 12);
      lights.keyLight.target.position.copy(earth.position);
      for (const [i, beam] of sunbeams.entries()) {
        const offset = (i - 1) * 0.47;
        const to = earth.position.clone().addScaledVector(direction, radius * 0.92).add(vec(0, offset, 0));
        const from = sun.position.clone().addScaledVector(direction, -0.66).add(vec(0, offset, 0));
        placeBar(beam, from, to);
      }
      raysLabel.position.copy(between.copy(earth.position).lerp(sun.position, 0.48)).y += 0.92;
      if (seasons) {
        const latitude = degToRad(s.latitude);
        city.position.set(radius * Math.cos(latitude), radius * Math.sin(latitude), 0);
        city.visible = anatomy.visible;
        directPoint.position.copy(direction).multiplyScalar(radius + 0.005);
        const direct = radToDeg(Math.asin(clamp(spinAxis.dot(direction), -1, 1)));
        const altitude = 90 - Math.abs(s.latitude - direct);
        const length = 1 / Math.tan(degToRad(altitude));
        const displayLength = Math.min(2.0, 0.35 * length);
        placeBar(gnomonShadow, vec(-1.08, 0.037, 0), vec(-1.08 + displayLength, 0.037, 0));
        const season = ((s.season + phase) % 360 + 360) % 360;
        seasonMarks.forEach((mark, i) => { mark.material.opacity = Math.abs(((season - i * 90 + 540) % 360) - 180) < 8 ? 1 : 0.68; });
        const metric = '直射纬度 ' + direct.toFixed(1) + '° · 影长 ' + length.toFixed(2) + ' m';
        return { metric, condition: '公转 ' + season.toFixed(0) + '° · 观测纬度 ' + s.latitude + '° · 1 m 直杆',
          conclusion: '地轴朝向与公转位置共同影响直射纬度；正午太阳越高，影子越短。',
          seasonAngle: season, directLatitude: direct, sunAltitude: altitude, shadowLength: length, axialTilt: tilted ? 23.5 : 0 };
      }
      spin.updateWorldMatrix(true, false);
      cityWorld.copy(city.position).applyMatrix4(spin.matrixWorld).sub(earth.position).normalize();
      const cosine = cityWorld.dot(direction);
      const zone = Math.abs(cosine) < 0.14 ? '晨昏线附近' : cosine > 0 ? '白昼' : '黑夜';
      const year = s.hypothesis === 'earth_orbit';
      return { metric: '观测城市 · ' + zone, condition: '假说：' + ({ spin: '地球自转', sun_orbit: '太阳绕地',
        earth_orbit: '地球只公转、不自转', both: '地球自转并公转' })[s.hypothesis],
        conclusion: year ? '按这一假说，城市明暗交替一周需要一年。' : '辨别假说还需独立证据，例如实际周期和地球自转证据。',
        zone, rotationDeg: rotates ? phase : 0, revolutionDeg: earthTravels ? radToDeg(angle) : 0 };
    }
  };
}

function volcanoScene({ scene, lights }, anatomy) {
  lights.keyLight.position.set(1, 5, 8);
  const rock = surface(0x565361);
  const strata = [surface(0x807163), surface(0x695764), surface(0x927466)];
  const lava = surface(0xff6622, { emissive: 0xff3617, emissiveIntensity: 0.72 });
  const fume = new THREE.MeshBasicMaterial({ color: 0xe3b9a2, transparent: true, opacity: 0.55, depthWrite: false });
  const mountain = new THREE.Group();
  scene.add(mountain);
  const face = new THREE.Shape().moveTo(-3, -0.85).lineTo(-3, -0.05).lineTo(-1.55, 0.33).lineTo(-0.4, 1.83)
    .lineTo(-0.16, 1.62).lineTo(0.2, 1.62).lineTo(0.46, 1.83).lineTo(1.49, 0.32).lineTo(3, -0.05).lineTo(3, -0.85).closePath();
  part(mountain, new THREE.ExtrudeGeometry(face, { depth: 1.43, bevelEnabled: false }), rock, 0, 0, -1.21);
  strata.forEach((mat, i) => box(mountain, mat, [6, 0.23, 1.5], [0, -0.18 - i * 0.24, -0.5]));
  const chamber = ball(mountain, lava, 0.68, [0, -0.27, 0.42]);
  chamber.scale.set(1.22, 0.47, 0.21);
  bar(mountain, ink(0x362434), 0.12, vec(0, -0.18, 0.34), vec(0.02, 1.66, 0.34));
  const magma = bar(mountain, lava, 0.097, vec(0, -0.25, 0.44), vec(0.02, 0.01, 0.44));
  const plug = box(mountain, surface(0xa2a0a5), [0.34, 0.19, 0.38], [0.012, 1.18, 0.41]);
  const bubbles = Array.from({ length: 12 }, (_, i) => ball(mountain, ink(0xffc266), 0.027 + i % 3 * 0.009, [0, 0, 0.54]));
  const ejecta = Array.from({ length: 25 }, (_, i) => ball(mountain, i < 15 ? lava : fume, i < 15 ? 0.045 : 0.13, [0, 1.65, 0.39]));
  const flow = bar(mountain, lava, 0.045, vec(0.40, 1.75, 0.46), vec(1.47, 0.34, 0.46));
  label(anatomy, '地壳岩层', [-2.1, 0.68, 0.6], 1.0, true);
  bar(anatomy, ink(0xbce9ff), 0.012, vec(-2.1, 0.52, 0.55), vec(-1.55, -0.06, 0.53));
  label(anatomy, '岩浆房', [1.20, -0.55, 0.63], 0.95, true);
  bar(anatomy, ink(0xbce9ff), 0.012, vec(0.94, -0.56, 0.58), vec(0.5, -0.26, 0.56));
  label(anatomy, '薄弱通道', [0.91, 1.15, 0.64], 0.93, true);
  bar(anatomy, ink(0xbce9ff), 0.012, vec(0.63, 1.05, 0.59), vec(0.15, 0.84, 0.57));
  return {
    point: [0.03, 0.73, 0.45], close: [0.8, 1.1, 4.35], radius: 0.73,
    update(s) {
      const t = s.elapsed;
      const buildup = clamp(t / 1.55, 0, 1);
      const pressure = Math.round(s.gas * buildup * (s.vent === 'sealed' ? 1.24 : 1));
      const erupting = t >= 1.45 && s.gas >= 38 && s.vent === 'weak';
      const head = -0.24 + 2.07 * Math.min(s.vent === 'sealed' ? 0.64 : 0.94, buildup * Math.min(1, s.gas / 55));
      plug.visible = s.vent === 'sealed';
      placeBar(magma, vec(0, -0.23, 0.44), vec(0.016, head, 0.44));
      bubbles.forEach((bubble, i) => {
        bubble.visible = i < Math.floor(pressure / 7);
        bubble.position.set(Math.sin(i * 1.8) * 0.61, -0.42 + ((i * 0.057 + t * 0.32) % 0.3), 0.55 + (i % 2) * 0.017);
      });
      ejecta.forEach((drop, i) => {
        const age = (Math.max(0, t - 1.48) + i * 0.073) % 1.25;
        drop.visible = erupting && t < 4.8;
        const phi = i * 2.39996;
        const reach = age * (0.33 + (i % 4) * 0.13);
        drop.position.set(0.13 + Math.cos(phi) * reach, 1.67 + age * (1.7 + (i % 3) * 0.25) - 1.18 * age * age,
          0.12 + Math.sin(phi) * reach);
        drop.scale.setScalar(i < 15 ? 1 : 0.7 + age);
      });
      flow.visible = erupting;
      const metric = t === 0 ? '准备观察岩浆房' : erupting ? '岩浆喷出 · 地表形成熔岩流'
        : pressure < 30 ? '少量气泡 · 岩浆仍在地下' : '气体积聚 · 岩浆在地下上升';
      return { metric, condition: '气体积聚设置 ' + s.gas + '% · ' + (s.vent === 'sealed' ? '受阻通道' : '薄弱通道'),
        conclusion: '比较气体积聚和通道条件，记录岩浆是否到达地表。', pressureIndex: pressure, erupting, done: t >= 5 };
    }
  };
}

export function createEarthLesson(container, callbacks) {
  const mode = callbacks.mode;
  const volcano = mode === 'volcano';
  return createStudioLessonScene(container, callbacks, mode,
    { lighting: 'space', cameraPos: volcano ? [1.15, 2.33, 7.7] : mode === 'seasons' ? [0.65, 6.20, 8.55] : [-0.3, 3.05, 7.65],
      targetPos: [0, volcano ? 0.92 : 0.1, 0], maxDistance: 20 },
    volcano ? volcanoScene : (rig, anatomy) => globeScene(rig, anatomy, mode === 'seasons'));
}
