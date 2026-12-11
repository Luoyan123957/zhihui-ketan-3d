import * as THREE from 'three';
import { createLabTable, createWoodTexture } from './scene_utils.js';
import { createStudioLessonScene, vec, surface, ink, part, box, ball, bar, placeBar, label } from './studio_scene.js';

const { clamp, damp, radToDeg } = THREE.MathUtils;
const materials = () => ({
  dark: surface(0x29435a), steel: surface(0xb3c7d7, { metalness: 0.4 }), orange: surface(0xec8a44)
});

function ground(parent, width = 7.4, depth = 4.75) {
  const lab = createLabTable(parent, { width, depth, material: surface(0xf4f0e5) });
  const grid = new THREE.GridHelper(width - 0.2, 16, 0x83a4bc, 0xb3c2cb);
  grid.position.y = 0.008;
  grid.scale.z = (depth - 0.22) / (width - 0.2);
  parent.add(grid);
  return lab;
}

function makeCart(parent, { dark, steel, orange }) {
  const car = new THREE.Group();
  parent.add(car);
  box(car, surface(0x488eae), [0.98, 0.17, 0.63], [0, 0.29, 0]);
  const wheels = [];
  for (const x of [-0.34, 0.34]) {
    bar(car, steel, 0.047, vec(x, 0.18, -0.41), vec(x, 0.18, 0.41));
    for (const z of [-0.36, 0.36]) {
      const hub = new THREE.Group();
      hub.position.set(x, 0.18, z);
      car.add(hub);
      const tire = part(hub, new THREE.CylinderGeometry(0.18, 0.18, 0.107, 24), dark);
      tire.rotation.x = Math.PI / 2;
      part(hub, new THREE.CylinderGeometry(0.114, 0.114, 0.112, 16), steel).rotation.x = Math.PI / 2;
      box(hub, orange, [0.055, 0.16, 0.118], [0.047, 0, 0]);
      wheels.push({ hub, left: z < 0 });
    }
  }
  return { car, wheels };
}

function clip(parent, steel, x, y, z, big = false) {
  const shape = [
    [-0.12, -0.04], [-0.19, -0.06], [-0.18, 0.06], [0.17, 0.06], [0.20, -0.063],
    [-0.10, -0.06], [-0.12, 0.018], [0.11, 0.018]
  ].map(([a, b]) => vec(a * (big ? 1.5 : 1), 0, b * (big ? 1.5 : 1)));
  const curve = new THREE.CatmullRomCurve3(shape);
  return part(parent, new THREE.TubeGeometry(curve, 32, big ? 0.026 : 0.015, 8, false), steel, x, y, z);
}

function balance({ scene }, anatomy) {
  const { dark, steel } = materials();
  ground(scene, 7.2);
  box(scene, dark, [1.42, 0.14, 0.82], [0, 0.07, 0]);
  bar(scene, steel, 0.12, vec(0, 0.13, 0), vec(0, 1.93, 0));
  const beam = new THREE.Group();
  beam.position.y = 1.92;
  scene.add(beam);
  box(beam, surface(0xffffff, { map: createWoodTexture('#bd8f60', '#a57144') }), [4.52, 0.13, 0.20], [0, 0, 0]);
  const face = part(scene, new THREE.CircleGeometry(0.37, 40), ink(0xfaf9f0), 0, 1.73, 0.15);
  face.castShadow = false;
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.24;
    bar(scene, ink(i === 0 ? 0xe64132 : 0x263b4b), 0.016, vec(Math.sin(a) * 0.24, 1.66 + Math.cos(a) * 0.24, 0.16),
      vec(Math.sin(a) * 0.32, 1.66 + Math.cos(a) * 0.32, 0.16)).castShadow = false;
  }
  const needle = new THREE.Group();
  needle.position.set(0, 1.66, 0.19);
  scene.add(needle);
  bar(needle, ink(0xda4439), 0.022, vec(0, 0, 0), vec(0, 0.287, 0)).castShadow = false;
  const pans = [-2, 2].map((x) => {
    const pan = new THREE.Group();
    scene.add(pan);
    const tray = part(pan, new THREE.CylinderGeometry(0.71, 0.61, 0.105, 36), steel, 0, 0.04, 0);
    part(pan, new THREE.CylinderGeometry(0.63, 0.63, 0.018, 32), surface(0xdfe9f2), 0, 0.10, 0);
    for (const a of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) {
      bar(pan, steel, 0.014, vec(Math.sin(a) * 0.64, 0.102, Math.cos(a) * 0.64), vec(0, 0.77, 0));
    }
    return { pan, tray, x };
  });
  const sampleMat = { wood: surface(0xb88656), rubber: surface(0x477b92), metal: surface(0x98a7bd, { metalness: 0.6 }) };
  const sample = box(pans[0].pan, sampleMat.wood, [0.56, 0.47, 0.54], [0, 0.34, 0]);
  const clips = Array.from({ length: 12 }, (_, i) => clip(pans[1].pan, steel, ((i % 4) - 1.5) * 0.195, i >= 8 ? 0.168 : 0.13,
    ((Math.floor(i / 4) % 2) - 0.5) * 0.33));
  clips.forEach((item) => { item.rotation.y = Math.PI / 2; });
  const bigClip = clip(pans[1].pan, steel, -0.30, 0.137, -0.15, true);
  bigClip.rotation.y = Math.PI / 2;
  label(anatomy, '中央零线', [0, 2.38, 0.24], 0.9);
  label(anatomy, '不同材料 · 相同大小', [-2.0, 2.72, 0], 1.44);
  label(anatomy, '同规格回形针', [2, 2.59, 0], 1.18);
  let angle = 0;
  let first = true;
  return {
    point: [0, 1.5, 0.12], close: [0.8, 1.95, 4.1], radius: 0.63,
    shots: { balance_mixed: { point: [1.9, 1.21, 0.08], view: [0.59, 2.1, 2.65], radius: 0.73 } },
    update(s, dt) {
      const left = ({ wood: 3, rubber: 6, metal: 10, empty: 0 })[s.sample];
      const right = s.clips + (s.mixed && s.clips > 0 ? 2 : 0);
      const imbalance = left - right + (s.bias ?? 0);
      const target = clamp(-imbalance * 0.097, -0.29, 0.29);
      angle = first ? target : damp(angle, target, 10, dt);
      first = false;
      beam.rotation.z = angle;
      needle.rotation.z = angle * 2;
      for (const { pan, x } of pans) pan.position.set(x * Math.cos(angle), 1.15 + x * Math.sin(angle), 0);
      sample.visible = s.sample !== 'empty';
      if (sample.visible) sample.material = sampleMat[s.sample];
      clips.forEach((item, i) => { item.visible = i < s.clips && !(s.mixed && i === 0); });
      bigClip.visible = Boolean(s.mixed && s.clips > 0);
      const metric = imbalance === 0 ? '平衡 · ' + s.clips + ' 枚回形针' : imbalance > 0 ? '左盘下沉' : '右盘下沉';
      return { metric, condition: ({ empty: '左盘空', wood: '左盘木块', rubber: '左盘橡胶块', metal: '左盘金属块' })[s.sample]
        + ' · 右盘 ' + s.clips + ' 枚回形针', conclusion: '空盘调平后，用相同回形针计数，平衡时才可等量比较。', imbalance, beamAngle: radToDeg(angle) };
    }
  };
}

function position({ scene }, anatomy) {
  const palette = materials();
  const { steel, orange } = palette;
  ground(scene);
  const lawn = surface(0x528e63);
  const trunk = surface(0x95674a);
  const origins = { tree: vec(-1.75, 0, -0.8), flag: vec(1.7, 0, 0.82) };
  const tree = origins.tree;
  bar(scene, trunk, 0.10, tree, tree.clone().add(vec(0, 0.94, 0)));
  ball(scene, lawn, 0.43, [tree.x, 1.0, tree.z]);
  const flag = origins.flag;
  bar(scene, steel, 0.038, flag, flag.clone().add(vec(0, 1.4, 0)));
  box(scene, orange, [0.54, 0.29, 0.028], [flag.x + 0.27, 1.23, flag.z]);
  label(scene, '树', [tree.x, 1.58, tree.z], 0.51);
  label(scene, '旗杆', [flag.x, 1.60, flag.z], 0.68);
  [['北', 0, -2.05], ['东', 3.34, 0], ['南', 0, 2.12], ['西', -3.34, 0]].forEach(([text, x, z]) => label(scene, text, [x, 0.15, z], 0.46));
  const rings = Array.from({ length: 4 }, (_, i) => {
    const r = (i + 1) * 0.60;
    const mesh = part(scene, new THREE.RingGeometry(r - 0.016, r + 0.016, 72), new THREE.MeshBasicMaterial({
      color: 0x2670a3, opacity: 0.64, transparent: true, side: THREE.DoubleSide, depthWrite: false
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.castShadow = false;
    const tick = label(mesh, String(i + 1) + ' m', [r * 0.70, -r * 0.70, 0.11], 0.52);
    tick.material.depthTest = true;
    return mesh;
  });
  const { car } = makeCart(scene, palette);
  const selected = part(scene, new THREE.TorusGeometry(0.26, 0.025, 8, 28), ink(0x2b80a9));
  selected.rotation.x = -Math.PI / 2;
  const arrow = new THREE.ArrowHelper(vec(1, 0, 0), vec(0, 0.10, 0), 1, 0xd65732, 0.26, 0.15);
  scene.add(arrow);
  label(anatomy, '从参照物量起', [0, 1.73, 0], 1.44);
  return {
    point: [0, 0.2, 0], close: [1.8, 5.2, 4.4], radius: 1.55,
    update(s) {
      const current = origins[s.reference];
      const origin = s.wrongOrigin ? origins.tree : current;
      const x = -2.12 + s.position * 0.54, z = 0.38 + 0.60 * Math.sin(s.position * 0.49);
      car.position.set(x, 0, z);
      selected.position.set(current.x, 0.027, current.z);
      rings.forEach((ring) => ring.position.set(current.x, 0.017, current.z));
      const delta = vec(x - origin.x, 0, z - origin.z);
      const distance = delta.length() / 0.60;
      if (s.backwards) delta.negate();
      arrow.position.set(s.backwards ? x : origin.x, 0.106, s.backwards ? z : origin.z);
      arrow.setLength(delta.length(), 0.22, 0.158);
      arrow.setDirection(delta.normalize());
      const bearing = (radToDeg(Math.atan2(delta.x, -delta.z)) + 360) % 360;
      const name = ['北','东北','东','东南','南','西南','西','西北'][Math.round(bearing / 45) % 8];
      return { metric: name + ' · ' + distance.toFixed(2) + ' m', distance, bearing,
        condition: '以' + (s.reference === 'tree' ? '树' : '旗杆') + '为参照 · 小车位置 ' + (s.position + 1),
        conclusion: '相对于参照物，用方向和距离描述小车的位置。' };
    }
  };
}

function traceLine(parent, material = new THREE.LineBasicMaterial({ color: 0xd44734 }), count = 100) {
  const points = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3));
  const line = new THREE.Line(geometry, material);
  geometry.setDrawRange(0, 0);
  line.frustumCulled = false;
  parent.add(line);
  return (length, pointAt) => {
    geometry.setDrawRange(0, length);
    for (let i = 0; i < length; i++) pointAt(i, length).toArray(points, i * 3);
    geometry.attributes.position.needsUpdate = length > 0;
  };
}

function trajectory({ scene }, anatomy) {
  const { dark } = materials();
  ground(scene, 7.65, 5.45);
  const railMat = surface(0x5593aa);
  const railGapStart = 0.47;
  const radius = 2.85;
  const turn = 1.53;
  const railPoint = (t, curve, spread = 0) => curve
    ? vec(-2.75 + (radius + spread) * Math.sin(t * turn), 0, 1.43 - radius + (radius + spread) * Math.cos(t * turn))
    : vec(-2.75 + t * 5.24, 0, 1.43 + spread);
  const guides = ['straight', 'curve', 'gap'].map((name) => {
    const group = new THREE.Group();
    scene.add(group);
    const total = name === 'gap' ? railGapStart : 1;
    for (const width of [-0.182, 0.182]) {
      const pts = Array.from({ length: 49 }, (_, i) => {
        const p = railPoint(total * i / 48, name !== 'straight', width);
        p.y = 0.13;
        return p;
      });
      part(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, 0.039, 8, false), railMat);
    }
    for (let i = 0; i <= 16 * total; i++) {
      const p = railPoint(i / 16, name !== 'straight');
      const tie = box(group, dark, [0.095, 0.10, 0.48], [p.x, 0.05, p.z]);
      tie.rotation.y = name === 'straight' ? 0 : i / 16 * turn;
    }
    return group;
  });
  const rolling = ball(scene, surface(0xe89241, { metalness: 0.28 }), 0.133, [-2.75, 0.18, 1.43]);
  const tracer = traceLine(scene);
  label(anatomy, '观察各时刻的位置', [-0.82, 0.72, 1.67], 1.31);
  const pointAt = (ratio, s) => {
    if (!s.gap || ratio <= railGapStart) return railPoint(ratio, s.track === 'curve');
    const angle = railGapStart * turn;
    return railPoint(railGapStart, true).addScaledVector(vec(Math.cos(angle), 0, -Math.sin(angle)), (ratio - railGapStart) * radius * turn);
  };
  return {
    point: [-0.64, 0.19, 0.62], close: [1.0, 4.15, 4.15], radius: 1.65,
    update(s) {
      guides.forEach((item, index) => { item.visible = index === (s.gap ? 2 : s.track === 'curve' ? 1 : 0); });
      const length = s.track === 'curve' ? radius * turn : 5.24;
      const progress = Math.min(1, s.elapsed * s.speed * 1.70 / length);
      rolling.position.copy(pointAt(progress, s));
      rolling.position.y = s.gap && progress > railGapStart ? Math.max(0.132, 0.21 - (progress - railGapStart) * 0.48) : 0.21;
      const trailPoints = progress === 0 ? 0 : s.endsOnly ? 2 : Math.max(2, Math.ceil(progress * 77));
      tracer(trailPoints, (i, count) => {
        const p = pointAt(progress * i / (count - 1), s);
        p.y = 0.021;
        return p;
      });
      return { metric: progress ? '已走 ' + (length * progress / 1.7).toFixed(2) + ' m' : '等待释放小球',
        condition: (s.track === 'curve' ? '弯轨' : '直轨') + ' · ' + s.speed.toFixed(2) + ' m/s',
        conclusion: '依据整个过程的位置连线判断运动路径。', traveled: length * progress / 1.7, progress,
        trajectoryKind: s.gap ? 'tangent' : s.track, traceSamples: trailPoints, done: progress >= 1 };
    }
  };
}

function poweredCart({ scene }, anatomy) {
  ground(scene);
  const palette = materials();
  const { steel, orange } = palette;
  const { car, wheels } = makeCart(scene, palette);
  const balloon = ball(car, new THREE.MeshPhysicalMaterial({ color: 0xf0ab6b, roughness: 0.24, clearcoat: 0.4 }), 0.41, [-0.15, 0.71, 0]);
  const nozzle = bar(car, steel, 0.039, vec(-0.70, 0.62, 0), vec(-0.29, 0.62, 0));
  bar(car, steel, 0.046, vec(-0.23, 0.30, 0), vec(-0.23, 0.60, 0));
  const rubber = new THREE.Group();
  car.add(rubber);
  bar(rubber, orange, 0.04, vec(-0.34,0.19,0), vec(0.39,0.418,0));
  bar(rubber, steel, 0.045, vec(0.39,0.33,0), vec(0.39,0.47,0));
  const load = Array.from({ length: 3 }, (_, i) => box(car, steel, [0.112, 0.09, 0.22], [0.12 + i * 0.126, 0.419, 0.15]));
  box(scene, ink(0xc36845), [0.04, 0.008, 3.01], [-2.73, 0.017, 0]);
  label(scene, '共同起点', [-2.73, 0.24, 1.53], 0.95);
  label(anatomy, '动力件与轮轴', [-2.05, 1.54, 0.1], 1.18);
  for (let i = 0; i <= 5; i++) {
    label(scene, (i * 0.5).toFixed(1) + ' m', [-2.73 + i * 1.10, 0.18, 1.31], 0.58);
  }
  const tracer = traceLine(scene);
  return {
    point: () => car.position.clone().add(vec(0, 0.4, 0)), close: [1.61, 2.48, 4.10], radius: 0.60,
    shots: { cart_stuck_axle: { follow: true }, cart_weak_drive: { follow: true } },
    update(s) {
      const nominal = 0.22 + s.charge * (s.power === 'balloon' ? 0.22 : 0.195);
      const acceleration = nominal * (s.weak ? 0.42 : 1) / (1 + 0.25 * s.load);
      const duration = (s.power === 'balloon' ? 0.95 : 0.85) + s.charge * 0.058;
      const initialCoast = acceleration * duration;
      const drag = s.jam ? 1.32 : 0.94;
      const travelAt = (time) => {
        const push = Math.min(duration, time);
        const coast = clamp(time - duration, 0, initialCoast / drag);
        return Math.min(2.58, 0.5 * acceleration * push * push + initialCoast * coast - 0.5 * drag * coast * coast);
      };
      const feet = travelAt(s.elapsed);
      const pathPoint = (length) => {
        const arc = s.jam ? length * 0.78 : 0;
        return vec(-2.73 + (s.jam ? Math.sin(arc) / 0.78 : length) * 2.2, 0.021,
          s.jam ? -(1 - Math.cos(arc)) / 0.78 * 2.2 : 0);
      };
      car.position.copy(pathPoint(feet));
      car.position.y = 0.0;
      car.rotation.y = s.jam ? feet * 0.78 : 0;
      wheels.forEach(({ hub, left }) => { hub.rotation.z = -feet * 2.2 / 0.18 * (s.jam && left ? 0.09 : 1); });
      balloon.visible = nozzle.visible = s.power === 'balloon';
      rubber.visible = s.power === 'rubber';
      const expansion = Math.max(0.14, (0.52 + 0.13 * s.charge) * (s.weak ? 0.65 : 1) * (1 - Math.min(s.elapsed / duration, 1) * 0.68));
      balloon.scale.set(1.18 * expansion, expansion, expansion);
      load.forEach((item, i) => { item.visible = i < s.load; });
      tracer(feet > 0 ? 30 : 0, (i, n) => pathPoint(feet * i / (n - 1)));
      const forward = (car.position.x + 2.73) / 2.2;
      return { metric: '前进 ' + forward.toFixed(2) + ' m · 侧移 ' + (Math.abs(car.position.z) / 2.2).toFixed(2) + ' m',
        condition: (s.power === 'balloon' ? '气球反冲' : '橡皮筋回弹') + ' · ' + s.charge + ' 档 · 配重 ' + s.load + ' 块',
        conclusion: '每次从同一点起步，只改一项后再比较行驶距离。读数为模型估计。',
        forward, traveled: feet, lateral: Math.abs(car.position.z) / 2.2, done: feet >= 2.58 || s.elapsed >= duration + initialCoast / drag };
    }
  };
}

const builders = { balance, position, trajectory, powered_cart: poweredCart };

export function createMechanicsLesson(container, callbacks) {
  const overhead = ['position', 'trajectory'].includes(callbacks.mode);
  return createStudioLessonScene(container, callbacks, callbacks.mode,
    { lighting: 'daylight', cameraPos: overhead ? [0.75, 6.7, 6.8] : [0.8, 4.1, 6.55],
      targetPos: [0, callbacks.mode === 'balance' ? 1.05 : 0.26, 0], maxDistance: 15 },
    builders[callbacks.mode]);
}
