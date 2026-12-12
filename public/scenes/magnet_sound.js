import * as THREE from 'three';
import { createLabTable } from './scene_utils.js';
import { bar, box, createStudioLessonScene, ink, label, part, surface, vec } from './studio_scene.js';
import { flatSign, SOUND_BUILDERS, SOUND_VIEWS } from './magnet_sound_props.js';

const { lerp, smoothstep } = THREE.MathUtils;
const red = 0xd62939;
const blue = 0x1853ba;

function magnet(parent, width, depth = 0.64) {
  const group = new THREE.Group();
  group.name = 'bar-magnet';
  parent.add(group);
  for (const [side, pole, color] of [[-1, 'S', blue], [1, 'N', red]]) {
    const x = side * width / 4;
    const half = box(group, surface(color), [width / 2, 0.27, depth], [x, 0, 0]);
    half.name = 'magnet-' + pole;
    flatSign(group, pole, [x, 0.138, 0], Math.min(width / 2 - 0.06, 0.65), depth * 0.77, '#fff', 0.75);
    flatSign(group, pole, [x, 0, depth / 2 + 0.003], 0.35, 0.24, '#fff', 0.73).rotation.x = 0;
  }
  return group;
}

function paperclip(parent, material, x, y, z, scale = 1) {
  const path = new THREE.CatmullRomCurve3([
    [-0.05, -0.08], [-0.065, 0.08], [-0.045, 0.13], [0.044, 0.13], [0.065, 0.08],
    [0.065, -0.10], [0.045, -0.14], [-0.018, -0.14], [-0.034, -0.09], [-0.034, 0.067],
    [-0.016, 0.086], [0.016, 0.065], [0.018, -0.075]
  ].map(([a, b]) => vec(a, 0, b)));
  const clip = part(parent, new THREE.TubeGeometry(path, 24, 0.014, 6, false), material, x, y, z);
  clip.scale.setScalar(scale);
  return clip;
}

function nail(parent, material, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  bar(group, material, 0.035, vec(-0.24, 0, 0), vec(0.19, 0, 0));
  bar(group, material, 0.072, vec(-0.25, 0, 0), vec(-0.21, 0, 0));
  const tip = part(group, new THREE.ConeGeometry(0.035, 0.09, 12), material, 0.235, 0, 0);
  tip.rotation.z = -Math.PI / 2;
  return group;
}

function buildMaterials({ scene }, anatomy) {
  const steel = surface(0x899eb6, { metalness: 0.64 });
  const wood = surface(0xc99c62);
  const samples = [
    ['clip', '回形针', 0xa0abbc], ['nail', '铁钉', 0x7e8fac], ['nickel', '镍片', 0xb2bdc8], ['copper', '铜片', 0xb86a40],
    ['aluminum', '铝片', 0xd2dae1], ['wood', '木块', 0xc99c62], ['plastic', '塑料尺', 0x36a77e], ['eraser', '橡皮', 0xecaa9a]
  ];
  const layout = new Map();
  const tray = surface(0xdce8f2);
  const copperMaterial = surface(0xb86a40, { metalness: 0.34 });
  const liftRail = surface(0x577492);
  const cradle = surface(0x315578);
  box(scene, tray, [7.12, 0.11, 1.72], [0, 0.055, 0.22]);
  for (const z of [-0.63, 1.07]) box(scene, liftRail, [7.12, 0.1, 0.05], [0, 0.1, z]);
  samples.forEach(([id, title, color], i) => {
    const x = (i - 3.5) * 0.86;
    const material = id === 'copper' ? copperMaterial : surface(color, { metalness: i < 5 ? 0.46 : 0 });
    const y = id === 'clip' ? 0.13 : id === 'nail' ? 0.183 : 0.152;
    const mesh = id === 'clip' ? paperclip(scene, steel, x, y, 0)
      : id === 'nail' ? nail(scene, steel, x, y, 0)
      : box(scene, material, [0.52, 0.084, id === 'plastic' ? 0.18 : 0.32], [x, y, 0]);
    mesh.name = 'sample-' + id;
    if (id === 'plastic') flatSign(mesh, '┃┆┃┆┃', [0, 0.043, 0], 0.46, 0.16);
    flatSign(scene, title, [x, 0.113, 0.72], 0.78, 0.32);
    layout.set(id, { title, x, y, mesh, height: id === 'clip' ? 0.02 : id === 'nail' ? 0.072 : 0.042 });
  });
  const magneticBar = magnet(scene, 1.06);
  // The copper coupon sits between the lower and upper arms of a steel clip.
  const carryClip = new THREE.Group();
  carryClip.name = 'steel-carrier';
  scene.add(carryClip);
  box(carryClip, steel, [0.42, 0.05, 0.12], [0, 0.092, 0]);
  box(carryClip, steel, [0.42, 0.04, 0.12], [0, -0.063, 0]);
  box(carryClip, steel, [0.05, 0.19, 0.12], [-0.25, 0.013, 0]);
  const board = box(scene, wood, [0.76, 0.47, 0.72], [0, 0.58, 0]);
  board.name = 'distance-board';
  const feet = new THREE.Group();
  scene.add(feet);
  for (const z of [-0.34, 0.34]) box(feet, cradle, [0.14, 0.234, 0.15], [0, 0.227, z]);
  label(anatomy, '同一距离 · 逐件测试', [0, 1.95, -0.25], 1.9);
  return {
    point: [-0.75, 0.65, 0], close: [0.8, 1.9, 4.35],
    shots: { magnet_thick_wood: { point: [-2.15, 0.72, 0] }, magnet_mixed_samples: { point: [-0.43, 0.77, 0] } },
    update(s) {
      const specimen = layout.get(s.sample);
      const approach = smoothstep(s.elapsed, 0, 0.62);
      const lift = smoothstep(s.elapsed, 0.70, 1.65);
      const base = s.mixed ? 0.20 : specimen.y;
      const top = base + (s.mixed ? 0.118 : specimen.height);
      const shift = s.gap === 1 ? 0 : 0.58;
      const attracted = s.gap === 1 && ['clip', 'nail', 'nickel'].includes(s.sample);
      const pickedUp = Boolean((attracted || s.mixed) && lift > 0);
      const carry = s.gap === 1 && (attracted || s.mixed);
      magneticBar.position.set(specimen.x - 0.25, top + 0.135 + shift + 1.04 * (1 - approach) + 0.97 * lift, 0);
      for (const entry of layout.values()) entry.mesh.position.y = entry.y;
      specimen.mesh.position.y = base + (carry ? 0.97 * lift : 0);
      carryClip.visible = Boolean(s.mixed);
      carryClip.position.set(specimen.x, specimen.mesh.position.y, 0);
      board.visible = feet.visible = Boolean(s.barrier);
      board.position.x = feet.position.x = specimen.x;
      return {
        pickedUp, attracted: pickedUp && attracted, steelCarrierLifted: pickedUp && Boolean(s.mixed), magnetHeight: magneticBar.position.y,
        condition: specimen.title + ' · ' + (s.gap === 1 ? '近距离' : '远距离'),
        metric: s.elapsed < 0.85 ? specimen.title + ' · ' + (s.running ? '磁铁正在靠近' : '等待测试') : specimen.title + ' · ' + (pickedUp ? '随磁铁提起' : '留在托盘'),
        conclusion: s.mixed || s.gap !== 1 ? '保持同一近距离、拆开样品再判断。' : '比较每种材料的表现，不能只根据是否为金属判断。',
        done: s.elapsed >= 1.7
      };
    }
  };
}

function buildPoles({ scene }, anatomy) {
  const support = surface(0x657991);
  const steel = surface(0x8899af, { metalness: 0.6 });
  const magnetBar = magnet(scene, 4.63, 0.73);
  magnetBar.name = 'pole-test-magnet';
  const position = [-2.03, -1.015, 0, 1.015, 2.03];
  const sliders = position.map((x, i) => {
    const station = new THREE.Group();
    station.position.x = x;
    scene.add(station);
    box(station, surface(i % 2 === 0 ? 0xe1eaf4 : 0xcdddec), [0.91, 0.14, 1.03], [0, 0.07, 0.14]);
    flatSign(station, 'ABCDE'[i], [0, 0.142, 0.51], 0.53, 0.29);
    const clips = Array.from({ length: 4 }, (_, j) => paperclip(station, steel,
      (j < 2 ? -0.22 : 0.22) + (j % 2 ? 0.08 : -0.08), 0.158, j % 2 ? 0.13 : -0.16, 0.9));
    return { station, clips };
  });
  const oneNail = nail(sliders[0].station, steel, 0, 0.212, 0);
  const stringMaterial = surface(0x334155);
  const ties = [-1.76, 1.76].map((x) => {
    box(scene, support, [0.14, 0.15, 0.62], [x, 0.075, -1.28]);
    bar(scene, support, 0.04, vec(x, 0.15, -1.28), vec(x, 1.86, -1.28));
    bar(scene, support, 0.04, vec(x, 1.86, -1.28), vec(x, 1.86, 0));
    return bar(scene, stringMaterial, 0.015, vec(x, 1.86, 0), vec(x, 1.06, 0));
  });
  const field = new THREE.Group();
  scene.add(field);
  label(field, '※ 磁感线为科学模型示意', [0, 2.14, -0.69], 2.45);
  const filings = [];
  for (const dir of [-1, 1]) {
    for (const reach of [0.48, 0.75, 1.02]) {
      const curve = new THREE.CatmullRomCurve3([[2.3, 0, 0], [2.64, 0, dir * reach * 0.6], [1.4, 0, dir * reach],
        [0, 0, dir * reach * 1.1], [-1.4, 0, dir * reach], [-2.64, 0, dir * reach * 0.6], [-2.3, 0, 0]]
        .map((p) => vec(...p)));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
        new THREE.LineDashedMaterial({ color: 0x1d5b8a, dashSize: 0.08, gapSize: 0.042 }));
      line.computeLineDistances();
      field.add(line);
      for (let i = 1; i < 61; i += 1) {
        const t = i / 62;
        const a = curve.getPointAt(t);
        const b = curve.getPointAt(t + 0.007);
        const jitter = 0.05 * Math.sin(i * 6.2 + reach);
        filings.push(a.x, 0.019, a.z + jitter, b.x, 0.02, b.z + jitter);
      }
      const middle = curve.getPointAt(0.50);
      const arrow = new THREE.ArrowHelper(vec(-1, 0, 0), middle.add(vec(0.2, 0, 0)), 0.2, 0x1d5b8a, 0.14, 0.085);
      field.add(arrow);
    }
  }
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position', new THREE.Float32BufferAttribute(filings, 3));
  field.add(new THREE.LineSegments(dots, new THREE.LineBasicMaterial({ color: 0x597083 })));
  label(anatomy, 'A / E 在两端 · C 在正中', [0, 1.63, 0], 2.0);
  const normal = [4, 2, 0, 2, 4];
  return {
    point: [0, 0.74, 0], close: [0.05, 2.65, 6.8],
    shots: { magnet_one_end: { point: [-1.30, 0.67, 0], view: [0.50, 1.7, 5.0] } },
    update(s) {
      const pull = smoothstep(s.elapsed, 0.34, 1.18);
      const count = s.onlyEnd ? [1, null, null, null, null] : s.tilted ? [4, 2, 0, 1, 1] : normal;
      const angle = s.tilted ? 0.12 : 0;
      magnetBar.position.y = 1.03;
      magnetBar.rotation.z = angle;
      field.position.y = 1.185;
      field.visible = s.display === 'field';
      oneNail.visible = Boolean(s.onlyEnd);
      oneNail.position.y = lerp(0.212, 0.82, pull);
      ties.forEach((tie, i) => {
        const x = i ? 1.76 : -1.76;
        const a = vec(x, 1.86, 0);
        const b = vec(x * Math.cos(angle) - 0.133 * Math.sin(angle), 1.03 + x * Math.sin(angle) + 0.133 * Math.cos(angle), 0);
        tie.position.copy(a).lerp(b, 0.5);
        tie.scale.y = a.distanceTo(b);
        tie.quaternion.setFromUnitVectors(vec(0, 1, 0), a.sub(b).normalize());
      });
      sliders.forEach(({ station, clips }, i) => {
        station.position.z = s.onlyEnd && i > 0 ? 0.88 : 0;
        clips.forEach((clip, j) => {
          clip.visible = !s.onlyEnd || i > 0;
          const contact = 1.03 + (position[i] + clip.position.x) * Math.tan(angle) - 0.135 / Math.cos(angle) - 0.016;
          const held = j < count[i] && !s.onlyEnd ? pull : 0;
          const hang = smoothstep(held, 0.48, 1);
          clip.position.y = lerp(0.158, contact, held) - 0.117 * hang;
          clip.rotation.set(-1.45 * hang, 0, angle * held);
        });
      });
      const measured = pull >= 0.97;
      const counts = measured ? count : [null, null, null, null, null];
      return {
        counts, testedStations: s.onlyEnd ? 1 : 5, tiltDegrees: THREE.MathUtils.radToDeg(angle), fieldVisible: field.visible,
        metric: !measured ? (s.running ? '正在测试' : 'A–E · 等待测试')
          : counts.map((n, i) => 'ABCDE'[i] + (n ?? '—')).join(' · '),
        condition: s.display === 'field' ? '铁粉 / 磁感线模型' : '记录各位置吸起的数量',
        conclusion: s.onlyEnd || s.tilted ? '先补齐五点、调平后再比较。' : '同样的距离下，两端吸起的多，中央最少。', done: pull >= 1
      };
    }
  };
}

function buildCarts({ scene }, anatomy) {
  const deck = surface(0x507aa3);
  const secondDeck = surface(0x619681);
  const wheel = surface(0x253746);
  const bareMetal = surface(0x9eacb9);
  const cart = (body, material) => {
    const group = new THREE.Group();
    scene.add(group);
    box(group, material, [1.13, 0.15, 0.69], [0, 0.29, 0]);
    box(group, surface(0xe4c083), [1.01, 0.10, 0.61], [0, 0.414, 0]);
    const magnetBar = magnet(group, 1.13, 0.56);
    magnetBar.position.y = 0.599;
    const tires = [];
    for (const x of [-0.38, 0.38]) {
      bar(group, bareMetal, 0.028, vec(x, 0.155, -0.41), vec(x, 0.155, 0.41));
      for (const z of [-0.415, 0.415]) {
        const hub = new THREE.Group();
        hub.position.set(x, 0.155, z);
        group.add(hub);
        const tire = part(hub, new THREE.CylinderGeometry(0.155, 0.155, 0.13, 24), wheel);
        tire.rotation.x = Math.PI / 2;
        box(hub, bareMetal, [0.16, 0.033, 0.14], [0, 0, 0]);
        tires.push(hub);
      }
    }
    group.name = body;
    return { group, magnetBar, tires };
  };
  const left = cart('left-cart', deck);
  const right = cart('right-cart', secondDeck);
  const stops = new THREE.Group();
  scene.add(stops);
  for (const x of [-1.42, 1.42]) {
    box(stops, surface(0xf2bf78), [0.47, 0.08, 0.39], [x, 0.406, 0.52]);
    box(stops, surface(0xf2bf78), [0.27, 0.4, 0.24], [x, 0.20, 0.701]);
  }
  for (let i = -6; i <= 6; i += 1) {
    box(scene, ink(0x819caf), [0.018, 0.005, i % 2 ? 0.115 : 0.20], [i * 0.47, 0.003, 1.06]);
  }
  flatSign(scene, '测量两磁极端面的距离', [0, 0.008, 1.47], 2.72, 0.27);
  label(anatomy, '相向磁极 · 保持等高对齐', [0, 1.3, 0], 2.24);
  return {
    point: [0, 0.42, 0], close: [0.35, 2.1, 5.0],
    update(s) {
      const repel = s.facing[0] === s.facing[1];
      const phase = s.held ? 0 : smoothstep(s.elapsed, 0, 1.95);
      const halfSeparation = s.side ? lerp(0.73, 0.53, phase) : lerp(1.42, repel ? 2.73 : 0.566, phase);
      left.group.position.set(-halfSeparation, 0, s.side ? -0.59 : 0);
      right.group.position.set(halfSeparation, 0, s.side ? 0.59 : 0);
      left.group.rotation.y = s.side ? -0.22 * phase : 0;
      right.group.rotation.y = s.side ? -0.22 * phase : 0;
      left.magnetBar.rotation.y = s.facing[0] === 'N' ? 0 : Math.PI;
      right.magnetBar.rotation.y = s.facing[1] === 'N' ? Math.PI : 0;
      stops.visible = Boolean(s.held);
      for (const [item, dir] of [[left, -1], [right, 1]]) {
        for (const tire of item.tires) tire.rotation.z = -dir * phase * 8 * (repel ? 1 : -1);
      }
      const gapCm = Math.round((2 * halfSeparation - 1.13) * 10);
      return {
        gapCm: s.side ? null : gapCm, separation: halfSeparation * 2, aligned: !s.side, repel, orientation: s.facing,
        metric: s.side ? '端面未对齐 · 无有效间距' : '磁极间距 ' + gapCm + ' cm',
        condition: s.facing.split('').join(' ↔ ') + ' · 相向端面',
        conclusion: s.held || s.side ? '先检查小车能自由运动、两车的磁极端面相向。' : '比较松开前后间距，找出哪种组合相吸、哪种相斥。',
        done: s.elapsed >= 1.98
      };
    }
  };
}

const MAGNET_BUILDERS = { magnet_materials: buildMaterials, magnet_poles: buildPoles, magnet_carts: buildCarts };
const BUILDERS = { ...MAGNET_BUILDERS, ...SOUND_BUILDERS };
const VIEWS = {
  magnet_materials: { cameraPos: [0.32, 3.26, 6.28], targetPos: [0, 0.64, 0.23] },
  magnet_poles: { cameraPos: [0.65, 2.97, 5.79], targetPos: [0, 0.88, 0] },
  magnet_carts: { cameraPos: [0.36, 3.26, 6.32], targetPos: [0, 0.43, 0] },
  ...SOUND_VIEWS
};

export function createScene(container, callbacks = {}) {
  const mode = Object.hasOwn(BUILDERS, callbacks.mode) ? callbacks.mode : 'magnet_materials';
  return createStudioLessonScene(container, callbacks, mode, { lighting: 'daylight', ...VIEWS[mode] }, (rig, anatomy) => {
    createLabTable(rig.scene, { width: 7.75, depth: 3.86, material: surface(0xe6edf3) });
    return BUILDERS[mode](rig, anatomy, callbacks);
  });
}
