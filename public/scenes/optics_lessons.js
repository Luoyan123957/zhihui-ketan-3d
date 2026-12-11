import * as THREE from 'three';
import { createLabTable } from './scene_utils.js';
import { createStudioLessonScene, vec, surface, ink, part, box, ball, bar, placeBar, label } from './studio_scene.js';

const { degToRad, radToDeg, clamp } = THREE.MathUtils;
const compass = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const directionName = (degree) => compass[Math.round(degree / 45) % 8];

function yard({ scene, lights }, anatomy) {
  // The studio daylight background is normally a texture; its sky is replaced for the yard.
  const studioBackground = scene.background;
  scene.background = new THREE.Color(0xc8e7ff);
  studioBackground.dispose?.();
  lights.rimLight.intensity = 0;
  lights.ambient.intensity = 0.65;
  lights.keyLight.intensity = 2.2;
  scene.add(lights.keyLight.target);
  const shadow = lights.keyLight.shadow;
  Object.assign(shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 41 });
  shadow.camera.updateProjectionMatrix();
  createLabTable(scene, { width: 13.2, depth: 10, material: surface(0xddd0ba) });
  const paint = ink(0xf4f1df);
  const court = new THREE.Group();
  scene.add(court);
  for (const i of [-1, 1]) {
    box(court, paint, [12.5, 0.005, 0.055], [0, 0.006, i * 4.4]).castShadow = false;
    box(court, paint, [0.055, 0.005, 8.8], [i * 6.2, 0.006, 0]).castShadow = false;
  }
  const dial = new THREE.Group();
  scene.add(dial);
  const circle = part(dial, new THREE.RingGeometry(2.32, 2.37, 96), ink(0x758992), 0, 0.011, 0);
  circle.rotation.x = -Math.PI / 2;
  circle.castShadow = false;
  ['北', '东', '南', '西'].forEach((side, index) => {
    const a = index * Math.PI / 2;
    label(dial, side, [Math.sin(a) * 2.59, 0.17, -Math.cos(a) * 2.59], 0.35);
  });
  label(scene, '固定北标', [0, 0.18, -4.15], 0.81);
  const tall = ink(0xffd07b);
  const pole = bar(scene, surface(0x385c7c), 0.074, vec(0, 0, 0), vec(0, 1, 0));
  const cap = ball(scene, surface(0x365572), 0.093, [0, 1, 0]);
  const ruler = box(scene, surface(0xeadccb), [0.14, 1, 0.075], [-0.42, 0.5, 0.20]);
  ruler.castShadow = false;
  for (let i = 1; i <= 10; i++) {
    box(scene, ink(0x24364a), [i % 5 ? 0.075 : 0.15, 0.009, 0.014], [-0.42, i / 10, 0.244]).castShadow = false;
  }
  label(anatomy, '1 m 标杆基准', [-1.05, 1.04, 0.30], 1.22);
  const sun = ball(scene, tall, 0.32, [0, 0, 0]);
  sun.castShadow = false;
  label(sun, '太阳', [0, 0.59, 0], 0.71);
  const guide = bar(anatomy, ink(0x56a7d8), 0.024, vec(0, 0.018, 0), vec(1, 0.018, 0));
  guide.castShadow = false;
  return {
    point: [0, 0.4, -0.55], close: [2.65, 4.25, 4.0], radius: 1.07,
    shots: { sun_reversed_card: { point: [0, 0.24, -2.35], view: [2.65, 4.7, 5.35], radius: 0.96 } },
    update(s) {
      const hourAngle = degToRad((s.hour - 12) * 15);
      const latitude = degToRad(40);
      const direction = vec(-Math.sin(hourAngle), Math.cos(latitude) * Math.cos(hourAngle), Math.sin(latitude) * Math.cos(hourAngle));
      const azimuth = (radToDeg(Math.atan2(direction.x, -direction.z)) + 360) % 360;
      const altitude = Math.asin(direction.y);
      const height = s.poleHeight ?? 1;
      const shadowLength = height / Math.tan(altitude);
      const shadowAzimuth = (azimuth + 180) % 360;
      pole.scale.y = height;
      pole.position.y = height / 2;
      cap.position.y = height;
      dial.rotation.y = s.reversed ? Math.PI : 0;
      lights.keyLight.position.copy(direction).multiplyScalar(15);
      sun.position.copy(direction).multiplyScalar(4.65);
      placeBar(guide, vec(0, 0.018, 0), vec(
        Math.sin(degToRad(shadowAzimuth)) * shadowLength, 0.018, -Math.cos(degToRad(shadowAzimuth)) * shadowLength));
      const offset = s.reversed ? 180 : 0;
      const sunName = directionName((azimuth + offset) % 360);
      const shadowName = directionName((shadowAzimuth + offset) % 360);
      const time = String(Math.floor(s.hour)).padStart(2, '0') + (s.hour % 1 ? ':30' : ':00');
      return { metric: '太阳 ' + sunName + ' · 影子 ' + shadowName + ' · ' + shadowLength.toFixed(2) + ' m',
        condition: '北纬 40° 春秋分 · ' + time + '（当地太阳时）· 标杆 ' + height.toFixed(2) + ' m',
        conclusion: '同一标杆的影子背向太阳，太阳越高影子越短。', sunAzimuth: azimuth, sunAltitude: radToDeg(altitude), shadowAzimuth, shadowLength };
    }
  };
}

function imageTexture(blur = false) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#edf5fd';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#a4bfd7';
  ctx.lineWidth = 2;
  for (let i = 16; i < 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  ctx.fillStyle = '#e45c3c';
  ctx.beginPath();
  ctx.moveTo(128, 31); ctx.lineTo(192, 116); ctx.lineTo(149, 116);
  ctx.lineTo(149, 215); ctx.lineTo(107, 215); ctx.lineTo(107, 116); ctx.lineTo(64, 116);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#285b83';
  ctx.fillRect(44, 173, 14, 14);
  ctx.fillRect(204, 65, 17, 17);
  let source = cv;
  if (blur) {
    source = document.createElement('canvas');
    source.width = source.height = 256;
    const fog = source.getContext('2d');
    fog.fillStyle = '#dfe8ee';
    fog.fillRect(0, 0, 256, 256);
    fog.filter = 'blur(16px)';
    fog.drawImage(cv, 0, 0);
  }
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function magnifier({ scene }, anatomy) {
  createLabTable(scene, { width: 7.9, depth: 4.9, material: surface(0xd3dee9) });
  const frame = surface(0x237891, { metalness: 0.36 });
  const stand = surface(0x3b526a);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x83c8e6, transparent: true, opacity: 0.43, depthWrite: false, roughness: 0.17, metalness: 0.13 });
  const y = 1.19;
  box(scene, stand, [1.15, 0.095, 0.71], [0, 0.045, 0]);
  bar(scene, frame, 0.067, vec(0, 0.08, 0), vec(0, 1.06, 0));
  const lenses = [0.18, 0.32].map((depth) => {
    const profile = Array.from({ length: 41 }, (_, i) => {
      const angle = i * Math.PI / 40;
      return new THREE.Vector2(0.74 * Math.sin(angle), depth * Math.cos(angle));
    });
    const lens = part(scene, new THREE.LatheGeometry(profile, 56), glass, 0, y, 0);
    lens.rotation.z = Math.PI / 2;
    lens.castShadow = false;
    return lens;
  });
  const rim = part(scene, new THREE.TorusGeometry(0.738, 0.047, 12, 64), frame, 0, y, 0);
  rim.rotation.y = Math.PI / 2;
  const sampleTexture = imageTexture();
  const sample = new THREE.Group();
  scene.add(sample);
  box(sample, stand, [0.17, 0.89, 0.86], [0, y, 0]);
  const front = part(sample, new THREE.PlaneGeometry(0.78, 0.82), new THREE.MeshBasicMaterial({ map: sampleTexture, side: THREE.DoubleSide }), 0.09, y, 0);
  front.rotation.y = Math.PI / 2;
  box(sample, stand, [0.42, 0.09, 0.62], [0, 0.05, 0]);
  bar(sample, stand, 0.044, vec(0, 0.08, 0), vec(0, y - 0.41, 0));
  const screen = new THREE.Group();
  scene.add(screen);
  box(screen, stand, [0.09, 1.42, 1.44], [0, y, 0]);
  const pane = part(screen, new THREE.PlaneGeometry(1.34, 1.34), new THREE.MeshBasicMaterial({ color: 0xf0f6fb, side: THREE.DoubleSide }), 0.05, y, 0);
  pane.rotation.y = Math.PI / 2;
  const image = part(screen, new THREE.PlaneGeometry(1.24, 1.24), new THREE.MeshBasicMaterial({ map: sampleTexture, side: THREE.DoubleSide, transparent: true }), 0.056, y, 0);
  image.rotation.y = Math.PI / 2;
  bar(screen, stand, 0.049, vec(0, 0.03, 0), vec(0, y - 0.69, 0));
  box(screen, stand, [0.46, 0.08, 1.3], [0, 0.045, 0]);
  const eyepiece = label(scene, '透镜观察窗', [2.02, 2.15, 1.07], 1.26);
  const virtual = new THREE.Group();
  virtual.position.set(2.02, 1.29, 1.07);
  scene.add(virtual);
  box(virtual, frame, [1.43, 1.43, 0.12], [0, 0, 0]);
  const viewImage = part(virtual, new THREE.PlaneGeometry(1.31, 1.31), new THREE.MeshBasicMaterial({ map: sampleTexture.clone(), color: 0xffffff }), 0, 0, 0.066);
  const clearImage = viewImage.material.map;
  clearImage.needsUpdate = true;
  const blurredImage = imageTexture(true);
  label(anatomy, '中间厚、边缘薄', [-0.15, 2.12, 0.10], 1.45);
  const grid = new THREE.GridHelper(6.2, 31, 0x819ab2, 0xa1b5c6);
  grid.position.y = 0.008;
  grid.scale.z = 0.37;
  scene.add(grid);
  const mat = ink(0xf78c34);
  const solidRays = [-0.5, 0, 0.5].map(() => [
    bar(scene, mat, 0.014, vec(0,0,0), vec(1,0,0)), bar(scene, mat, 0.014, vec(0,0,0), vec(1,0,0))
  ]);
  solidRays.flat().forEach((ray) => { ray.castShadow = false; });
  const unit = 0.14;
  // Both maps remain attached for disposal across arbitrary focus settings.
  viewImage.material.clearImage = clearImage;
  viewImage.material.blurredImage = blurredImage;
  return {
    point: [0.52, 1.19, 0.31], close: [0.9, 1.68, 4.1], radius: 0.78,
    update(s) {
      const high = s.curvature === 'high';
      const focal = high ? 8 : 12;
      const object = s.distance;
      const x = object * unit;
      const onFocus = Math.abs(object - focal) < 0.001;
      const real = object > focal;
      const imageDistance = onFocus ? Infinity : focal * object / (object - focal);
      const magnification = Math.abs(imageDistance / object);
      const projectsHere = real && imageDistance * unit <= 3.43;
      lenses[0].visible = !high;
      lenses[1].visible = high;
      sample.position.x = -x - 0.09;
      screen.visible = real;
      screen.position.x = real ? Math.min(3.43, imageDistance * unit) : 3.43;
      image.visible = projectsHere;
      image.rotation.z = Math.PI;
      image.scale.setScalar(Math.min(1, magnification * 0.68));
      virtual.visible = eyepiece.visible = !real;
      viewImage.material.map = onFocus ? blurredImage : clearImage;
      const texture = viewImage.material.map;
      const field = onFocus ? 0.15 : clamp(1 / magnification, 0.15, 1);
      texture.repeat.set(field, field);
      texture.offset.set((1 - field) / 2, (1 - field) / 2);
      viewImage.material.color.setHex(onFocus ? 0x8393a0 : 0xffffff);
      [-0.5, 0, 0.5].forEach((offset, i) => {
        const atLens = vec(0, y + offset, 0.075);
        const incoming = vec(-x, y + 0.29, 0.075);
        const end = real ? Math.min(3.40, imageDistance * unit + 0.32) : 3.1;
        const slope = onFocus ? -0.29 / x : (-0.29 * imageDistance / object - offset) / (imageDistance * unit);
        placeBar(solidRays[i][0], incoming, atLens);
        placeBar(solidRays[i][1], atLens, vec(end, y + offset + end * slope, 0.075));
      });
      const metric = onFocus ? '出射光近似平行 · 接不到清晰像'
        : real ? projectsHere ? '接像屏 · 倒立实像' : '观察窗模糊 · 像在量程外'
        : '正立放大 ' + magnification.toFixed(1) + ' 倍 · 可见范围约 ' + Math.round(field * 100) + '%';
      return { metric, condition: '物距 ' + object.toFixed(1) + ' cm · 焦距 ' + focal + ' cm',
        conclusion: '分别改变物距和凸度，比较像的方向、大小和可见范围。',
        magnification: onFocus ? null : magnification, imageKind: onFocus ? 'parallel' : real ? 'real' : 'virtual', imageDistance: onFocus ? null : imageDistance, field };
    }
  };
}

export function createOpticsLesson(container, callbacks) {
  const solar = callbacks.mode === 'sun_position';
  return createStudioLessonScene(container, callbacks, callbacks.mode, solar
    ? { lighting: 'daylight', cameraPos: [3.3, 7.7, 10.4], targetPos: [0, 0.35, 0], maxDistance: 22 }
    : { lighting: 'daylight', cameraPos: [3.05, 3.15, 6.5], targetPos: [0, 0.87, 0], maxDistance: 14 },
    solar ? yard : magnifier);
}
