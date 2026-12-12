import * as THREE from 'three';
import { createLabTable } from './scene_utils.js';
import { ball, bar, box, createStudioLessonScene, ink, label as studioLabel, part, placeBar, surface, vec } from './studio_scene.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const label = (parent, text, at, scale) => studioLabel(parent, text, at, scale, false, 58);
const navy = surface(0x375777);
const chrome = surface(0x7e98b0, { metalness: 0.4, roughness: 0.39 });
const pink = surface(0xef8292);
const red = surface(0xc74656);
const transparent = (color, opacity) => surface(color, { transparent: true, opacity, depthWrite: false });
const clear = transparent(0x9cd8e7, 0.23);
const flow = ink(0x53b8e3);

function group(parent, name, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Group();
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function seeThrough(mesh) {
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

function cylinder(parent, material, top, bottom, height, at, hollow = false) {
  return part(parent, new THREE.CylinderGeometry(top, bottom, height, 48, 1, hollow), material, ...at);
}

function pipe(parent, material, points, radius, hasShadow = true) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => vec(...p)));
  const mesh = part(parent, new THREE.TubeGeometry(curve, Math.max(18, points.length * 9), radius, 10), material);
  return { mesh: hasShadow ? mesh : seeThrough(mesh), curve };
}

function leader(parent, title, spot, at, size = 1.34) {
  const joint = [at[0] + Math.sign(spot[0] - at[0]) * size * 0.42, at[1], at[2]];
  bar(parent, navy, 0.012, vec(...spot), vec(...joint));
  ball(parent, navy, 0.027, spot);
  return label(parent, title, at, size);
}

function buildBreathing({ scene }, anatomy) {
  const model = group(scene, 'respiration-model', 0, 0, -0.12);
  box(model, navy, [4.35, 0.15, 2.72], [0, 0.075, 0]);
  const cover = seeThrough(cylinder(model, clear, 0.91, 1.32, 1.8, [0, 1.75, 0], true));
  cover.name = 'bell-jar';
  const shoulder = seeThrough(cylinder(model, clear, 0.213, 0.91, 0.37, [0, 2.835, 0], true));
  shoulder.name = 'bell-shoulder';
  seeThrough(cylinder(model, clear, 0.213, 0.213, 0.26, [0, 3.15, 0], true));
  cylinder(model, navy, 1.34, 1.34, 0.056, [0, 0.853, 0], true);
  for (const x of [-1.20, 1.20]) {
    for (const z of [-0.52, 0.52]) bar(model, chrome, 0.044, vec(x, 0.15, z), vec(x, 0.853, z));
  }
  const stopper = cylinder(model, navy, 0.205, 0.195, 0.10, [0, 3.23, 0]);
  stopper.name = 'seal-plug';
  bar(model, chrome, 0.075, vec(0, 3.50, 0), vec(0, 2.45, 0));
  const lungCenters = [-0.53, 0.53];
  const lungs = lungCenters.map((x) => {
    pipe(model, chrome, [[0, 2.63, 0], [x * 0.58, 2.57, 0], [x, 2.36, 0]], 0.066);
    const lung = ball(model, pink.clone(), 1, [x, 1.67, 0]);
    lung.name = x < 0 ? 'left-balloon-lung' : 'right-balloon-lung';
    return lung;
  });
  // Concentric rings keep the bell rim stationary while the rubber bends.
  const membraneShape = new THREE.RingGeometry(0, 1.318, 64, 14);
  membraneShape.rotateX(-Math.PI / 2);
  const vertices = membraneShape.attributes.position;
  const diaphragm = part(model, membraneShape, surface(0xd78d66, { side: THREE.DoubleSide }), 0, 0.851, 0);
  diaphragm.name = 'diaphragm-membrane';
  diaphragm.frustumCulled = false;
  const handle = group(model, 'membrane-handle');
  bar(handle, navy, 0.055, vec(0, 0, 0), vec(0, -0.145, 0));
  ball(handle, navy, 0.078, [0,-0.15,0]);
  const air = Array.from({length:8}, () => ball(model, flow, 0.042, [0,0,0]));
  leader(scene, '气球肺', [0.74, 1.85, 0.17], [2.08, 1.96, 0.24], 1.21);
  leader(scene, '橡皮膜模拟膈肌', [0.91, 0.88, 0.32], [2.12, 0.91, 0.32], 1.58);
  leader(anatomy, '罩口密封件', [-0.12, 3.22, 0], [-1.48, 3.11, 0.04], 1.35);
  let previous = Infinity;
  return {
    point: [0, 1.73, 0], close: [0.41, 1.17, 5.42],
    shots: { breath_air_leak: { point: [0, 2.62, 0], view: [0.48, 1.1, 4.60] } },
    update(s) {
      const inhale = (s.breath === 'in') !== Boolean(s.reversed);
      const p = s.elapsed === 0 ? 0 : smoothstep(s.elapsed, 0, 1.36);
      const di = (inhale ? -0.43 : 0.36) * p;
      const lungFactor = 1 + (inhale ? 0.26 : -0.25) * (s.leaky ? 0.02 : 1) * p;
      if (di !== previous) {
        previous = di;
        for (let i = 0; i < vertices.count; i++) {
          const radius = Math.hypot(vertices.getX(i), vertices.getZ(i)) / 1.318;
          vertices.setY(i, Math.max(0, 1 - radius ** 2) * di);
        }
        vertices.needsUpdate = true;
        membraneShape.computeVertexNormals();
      }
      handle.position.y = diaphragm.position.y + di;
      lungs.forEach((lung) => {
        lung.scale.set(0.37 * lungFactor, 0.49 * lungFactor, 0.38 * lungFactor);
        lung.position.y = 2.31 - lung.scale.y;
      });
      stopper.position.set(s.leaky ? 0.30 : 0, s.leaky ? 3.30 : 3.23, 0);
      stopper.rotation.z = s.leaky ? 0.44 : 0;
      air.forEach((bit, i) => {
        bit.visible = s.elapsed > 0.12 && s.elapsed < 1.48 && (s.leaky || i < 5);
        const f = (i / air.length + s.elapsed * 0.97) % 1;
        bit.position.set(s.leaky ? -0.19 - f * 0.63 : 0, s.leaky ? 3.21 + f * 0.29 : 2.76 + (inhale ? 1 - f : f) * 0.78, s.leaky ? f * 0.29 : 0.065);
      });
      return { diaphragmOffset: di, lungScale: lungFactor, sealed: !s.leaky,
        metric: s.elapsed === 0 ? '等待操作 · 观察膈肌与气球' : (inhale ? '膈肌下拉' : '膈肌上顶') + ' · ' + (s.leaky ? '气球大小几乎不变' : inhale ? '气球肺膨胀' : '气球肺缩小'),
        condition: s.breath === 'in' ? '吸气操作' : '呼气操作', conclusion: '橡皮膜改变罩内空间，与气球的变化对照观察。', done: s.elapsed >= 1.65 };
    }
  };
}

const ORGANS = ['口腔', '食道', '胃', '小肠', '大肠'];
function buildDigestion({ scene }, anatomy) {
  const body = group(scene, 'digestive-model', 0, 0, -0.1);
  const torso = seeThrough(ball(body, transparent(0xa9cfdf, 0.17), 1, [0.25, 1.42, -0.28]));
  torso.scale.set(1.75, 1.41, 0.63);
  const head = seeThrough(ball(body, transparent(0xa9cfdf, 0.17), 0.53, [-0.48, 3.19, -0.22]));
  head.scale.set(0.93, 1.11, 0.88);
  box(body, navy, [3.86, 0.16, 1.66], [0.04, 0.08, -0.16]);
  for (const x of [-1.18, 1.28]) bar(body, chrome, 0.045, vec(x, 0.16, -0.58), vec(x, 2.09, -0.58));
  const mounts = [[-0.57,3.16,0.27], [-0.33,2.64,0.28], [0.22,2.11,0.37], [0.18,1.23,0.48], [1.15,1.08,0.22]];
  const mouthPath = [[-0.83,3.16,0.40], [-0.57,3.16,0.27], [-0.34,3.03,0.28]];
  const esophagus = [[-0.34,3.03,0.28], [-0.34,2.80,0.28], [-0.33,2.48,0.28]];
  const stomach = [[-0.33,2.48,0.28], [0.02,2.34,0.31], [0.36,2.14,0.38], [0.20,1.88,0.41]];
  const small = [[0.20,1.88,0.41], [-0.53,1.72,0.44], [-0.66,1.47,0.48], [0.68,1.44,0.55], [0.66,1.21,0.54],
    [-0.63,1.18,0.55], [-0.63,0.91,0.51], [0.66,0.89,0.49], [0.68,0.66,0.44], [-0.58,0.60,0.42], [-0.91,0.53,0.22]];
  const large = [[-0.91,0.53,0.22], [-1.04,0.91,0.21], [-1.02,1.75,0.18], [-0.71,1.96,0.12], [0.78,1.93,0.14],
    [1.11,1.63,0.17], [1.14,0.78,0.20], [0.90,0.46,0.20], [0.38,0.43,0.23], [0.21,0.24,0.26]];
  const wrongEsophagus = [...esophagus.slice(0,2), [-0.72,2.38,0.69], [-0.47,1.99,0.72], small[0]];
  const smallToStomach = [small.at(-1), [-1.24,0.72,0.73], [-1.25,1.72,0.79], [-0.95,2.33,0.75], stomach[0]];
  const stomachToLarge = [stomach.at(-1), [-0.47,1.83,0.84], [-1.22,1.32,0.78], large[0]];
  const segmentMaterials = [0xa04962, 0xe391a0, 0xde6677, 0xf39c69, 0x9e637d]
    .map(color => transparent(color,0.52));
  const normalPaths = [mouthPath, esophagus, stomach, small, large];
  const radii = [0.115, 0.105, 0.27, 0.098, 0.138];
  const ordinary = normalPaths.map((points, i) => pipe(body, segmentMaterials[i], points, radii[i], false));
  const diverted = [wrongEsophagus, smallToStomach, stomachToLarge].map((points) =>
    pipe(body, segmentMaterials[1], points, 0.09, false));
  const particle = ball(body, ink(0xffdb46), 0.083, mouthPath[0]);
  particle.name = 'food-bolus';
  const vessels = [mounts[2], mounts[3]].map((start, i) => {
    const x = i ? 1.83 : 1.89;
    return pipe(body, transparent(0x5dc3a3, 0.50), [start, [x-0.24,start[1],0.75], [x,start[1]+0.15,0.76]], 0.045, false);
  });
  const nutrients = Array.from({length:7}, () => ball(body, ink(0x28a975), 0.036,[0,0,0]));
  leader(scene, '口腔', mounts[0], [-1.88,3.25,0.41], 0.87);
  leader(scene, '食道', mounts[1], [-1.85,2.61,0.37], 0.85);
  leader(scene, '胃', mounts[2], [1.23,2.42,0.66], 0.65);
  leader(scene, '小肠', mounts[3], [-1.76,1.29,0.76], 0.88);
  leader(scene, '大肠', mounts[4], [2.03,0.82,0.39], 0.86);
  label(anatomy, '绿粒表示养分离开消化道', [0.39,3.23,0.12], 1.88);
  return {
    point: [0,1.82,0.25], close: [0.20,1.1,5.55],
    update(s) {
      const elapsed = s.elapsed * s.speed;
      const time = elapsed / 1.21;
      const stage = clamp(Math.floor(time), 0, 4);
      const q = clamp(time - stage, 0, 1);
      const order = s.wrongRoute ? [0,1,3,2,4] : [0,1,2,3,4];
      const track = s.wrongRoute ? [ordinary[0], diverted[0], ordinary[3], ordinary[2], ordinary[4]] : ordinary;
      const active = order[stage];
      const via = s.wrongRoute && stage >= 3;
      ordinary[1].mesh.visible = !s.wrongRoute;
      diverted.forEach((part) => { part.mesh.visible = Boolean(s.wrongRoute); });
      const travel = via && q < 0.23 ? (stage === 3 ? diverted[1] : diverted[2]) : track[stage];
      const progress = via ? q < 0.23 ? q / 0.23 : (q - 0.23) / 0.77 : q;
      travel.curve.getPointAt(progress, particle.position);
      particle.visible = elapsed < 6.2;
      ordinary.forEach(({ mesh }, i) => { mesh.material.opacity = active === i ? 0.78 + Math.sin(elapsed * 9) * 0.08 : 0.50; });
      const absorptionOrgan = s.stomachAbsorb ? 2 : 3;
      const absorbing = active === absorptionOrgan && q > 0.15 && q < 0.95;
      const outlet = s.stomachAbsorb ? 0 : 1;
      vessels.forEach(({mesh}, i) => { mesh.visible = outlet === i; });
      nutrients.forEach((bead, i) => {
        bead.visible = absorbing;
        vessels[outlet].curve.getPointAt((elapsed * 0.58 + i / nutrients.length) % 1, bead.position);
      });
      return { activeOrgan: ORGANS[active], foodOrder: order.map(i=>ORGANS[i]), absorptionOrgan: ORGANS[absorptionOrgan], absorbing,
        metric: '食物团 · ' + ORGANS[active] + (absorbing ? ' · 养分流向收集管' : elapsed >= 6.205 ? ' · 演示完成' : ''),
        condition: '消化道模型 · ' + s.speed + '×', conclusion: '追踪真实经过顺序，再比较养分流出的位置。', done: elapsed >= 6.21 };
    }
  };
}

function buildArm({ scene }, anatomy) {
  const rig = group(scene, 'arm-model', 0, 0, -0.15);
  const bone = surface(0xe9dab2);
  const muscle = [surface(0xc7425f), surface(0xe28863)];
  const center = vec(-0.24, 1.28, 0);
  box(rig, navy, [5,0.16,2.15],[0,0.08,0]);
  bar(rig, chrome, 0.08, vec(-1.75,0.16,-0.31),vec(-1.75,2.66,-0.31));
  bar(rig, chrome, 0.08, vec(-1.75,2.66,-0.31),vec(-1.20,2.62,0));
  bar(rig, bone, 0.18, vec(-1.32,2.81,0), center);
  ball(rig, bone, 0.23, [-1.32,2.81,0]);
  const joint = ball(rig, navy, 0.23, center.toArray());
  joint.name = 'elbow-joint';
  const fore = group(rig, 'forearm', ...center.toArray());
  for (const z of [-0.13,0.13]) {
    bar(fore, bone, 0.103, vec(0,0,z),vec(1.49,0,z));
    ball(fore, bone, 0.124, [1.49,0,z]);
  }
  box(fore, bone, [0.37,0.16,0.43], [1.72,0,0]);
  const muscles = muscle.map((mat, i) => {
    const z = i ? -0.28 : 0.28;
    const a = vec(-1.35, 2.79, z);
    const belly = ball(rig, mat, 1, [0,0,0]);
    belly.name = i ? 'outer-muscle' : 'inner-muscle';
    const start = bar(rig,bone,0.049,a,center);
    const end = bar(rig,bone,0.049,center,center);
    return { a, belly, start, end, z };
  });
  leader(scene,'上臂内侧肌',[-0.74,2.37,0.29], [0.46,2.88,0.38], 1.32);
  leader(scene,'上臂外侧肌',[-0.9,2.04,-0.31], [-2.20,2.23,0.15], 1.34);
  leader(anatomy,'肘关节',center.toArray(), [-1.20,0.90,0.54], 1.04);
  const direction = vec(0,1,0);
  return {
    point: [-0.31,1.84,0.08], close: [0.8,1.21,5.85],
    update(s) {
      const actualAngle = s.both ? 8 : s.detached ? 0 : s.angle;
      fore.rotation.z = THREE.MathUtils.degToRad(actualAngle - 54);
      fore.updateMatrix();
      const bend = actualAngle / 110;
      const strengths = s.both ? [1, 1] : [s.detached ? 0.91 : bend, 1-bend];
      muscles.forEach(({a, belly, start, end, z}, i) => {
        const anchor = vec(0.48, 0.09, Math.sign(z)*0.15).applyMatrix4(fore.matrix);
        const join = (s.detached && i === 0) ? vec(-0.41,1.76,z) : anchor;
        const stem = i ? vec(-0.40,1.62,z) : vec(-0.18,1.79,z);
        const hi = a.clone().lerp(stem, 0.11 + strengths[i] * 0.10);
        const lo = stem.clone().lerp(a, 0.03 + strengths[i] * 0.14);
        const axis = lo.clone().sub(hi);
        belly.position.copy(hi).lerp(lo,0.5);
        belly.quaternion.setFromUnitVectors(direction, axis.clone().normalize());
        const thick = 0.111 + strengths[i] * 0.10;
        belly.scale.set(thick, axis.length() * 0.55, thick);
        placeBar(start,a,hi);
        placeBar(end,lo,join);
      });
      return { actualAngle, innerContraction: strengths[0], outerContraction: strengths[1], tendonConnected: !s.detached,
        metric: '前臂 ' + actualAngle + '° · ' + (s.detached ? '内侧缩短 · 肌腱断开' : s.both ? '双侧拉紧 · 关节僵住' : actualAngle >= 55 ? '内侧缩紧 · 外侧较松' : '外侧较紧 · 内侧较松'),
        condition: '目标屈角 ' + s.angle + '°', conclusion: '看两条肌肉怎样轮流牵引，并检查肌腱连接。', done: true };
    }
  };
}

function buildCirculation({ scene }, anatomy) {
  const model = group(scene,'circulatory-pump');
  box(model,navy,[6.10,0.17,2.62],[0,0.085,0]);
  const reservoir = seeThrough(cylinder(model,clear,0.68,0.59,1.06, [1.85,0.70,0], true));
  reservoir.name = 'blood-model-reservoir';
  cylinder(model,navy,0.61,0.62,0.075,[1.85,0.205,0]);
  const fluid = seeThrough(cylinder(model,transparent(0xbb354e,0.55),0.63,0.60,0.56,[1.85,0.52,0]));
  const bulb = ball(model, red,1,[-1.66,0.94,0]);
  bulb.name = 'rubber-heart-bulb';
  box(model,chrome,[1.20,0.19,1.04],[-1.66,0.265,0]);
  const outgoing = pipe(model, clear, [[-1.28,1.03,0.27],[-0.77,1.37,0.54],[0.38,1.41,0.58],[1.79,1.44,0.28],[1.89,0.83,0.27]],0.085,false);
  const incoming = pipe(model, clear, [[1.62,0.54,-0.30],[1.79,1.47,-0.31],[0.66,1.61,-0.38],[-0.64,1.57,-0.42],[-1.54,1.25,-0.27]],0.085,false);
  const pinched = incoming.mesh.clone();
  pinched.name = 'pinched-return-hose';
  pinched.geometry = incoming.mesh.geometry.clone();
  const hoseVertices = pinched.geometry.attributes.position;
  for (let i = 0; i < hoseVertices.count; i++) {
    const at = hoseVertices.getX(i);
    const blend = Math.max(0, 1 - Math.abs(at - 0.57) / 0.19);
    hoseVertices.setY(i, lerp(hoseVertices.getY(i), 1.61, blend * 0.91));
  }
  pinched.geometry.computeVertexNormals();
  model.add(pinched);
  const strips = [outgoing,incoming].map(()=>Array.from({length:12},()=>ball(model, ink(0xd53a52),0.062,[0,0,0])));
  const pinch = group(model,'return-clamp', 0.57,1.63,-0.38);
  for (const y of [-0.08,0.08]) box(pinch,navy,[0.19,0.088,0.47],[0,y,0]);
  const clampStand = box(model,chrome,[0.095,1.38,0.12],[0.52,0.86,-0.62]);
  label(scene,'洗耳球',[-1.67,2.04,0.06],1.26);
  label(scene,'回流软管',[0.27,1.97,-0.55],1.26);
  label(scene,'储液槽',[1.90,1.64,0.59],1.12);
  label(anatomy,'松手回充 → 再次压出',[-0.02,1.09,0.82],1.85);
  return {
    point:[0,1.18,0.04],close:[0.34,1.88,5.25],
    update(s) {
      const t = s.elapsed;
      const bpm = s.activity === 'active' ? 110 : 66;
      const phase = t * bpm / 60;
      const f = phase % 1;
      const oneStroke = s.clamped || s.held;
      const squeezed = oneStroke ? smoothstep(phase,0,0.42) : Math.sin(f * Math.PI) ** 2;
      const returning = t > 0 && !oneStroke && f >= 0.50;
      const pumping = t > 0 && (oneStroke ? phase < 0.47 : f < 0.50);
      bulb.scale.set(0.51 + squeezed * 0.133,0.565 - squeezed * 0.25,0.46 + squeezed * 0.055);
      bulb.position.y = 0.36 + bulb.scale.y;
      pinch.visible = clampStand.visible = pinched.visible = Boolean(s.clamped);
      incoming.mesh.visible = !s.clamped;
      fluid.position.y = 0.52 + (oneStroke ? squeezed*0.058 : squeezed*0.028);
      strips.forEach((row,k) => row.forEach((p,i) => {
        const moving = k ? returning : pumping;
        const last = k && s.clamped ? 0.51 : 1;
        const begin = i / row.length;
        p.visible = moving || (k && s.clamped && begin < last);
        (k ? incoming : outgoing).curve.getPointAt(moving ? (begin + phase * 0.63) % last : begin, p.position);
      }));
      const beats = oneStroke ? Number(phase >= 0.5) : Math.floor(phase);
      return { bpm, beats, returning, pumping, bulbCompression:squeezed, clamped:Boolean(s.clamped),
        metric: t === 0 ? '等待按压 · 比较不同节奏' : oneStroke ? '只完成一次泵出 · 未回充' : bpm + ' 次/分 · ' + (returning ? '松手回充' : '挤压泵出'),
        condition: (s.activity === 'active' ? '运动后' : '平静') + ' · 洗耳球模型',
        conclusion: '松手回充后才能再次输出，比较相同时间内的次数。', done: t >= 3.85 };
    }
  };
}



function buildMicroscope({ scene }, anatomy) {
  const model = group(scene,'optical-microscope',-1.87,0,-0.18);
  box(model,navy,[1.91,0.22,1.7],[0,0.11,0]);
  pipe(model,chrome,[[0.74,0.21,-0.03],[0.95,0.80,-0.04],[0.92,1.75,-0.15],[0.61,2.31,-0.13],[0.26,2.55,-0.10]],0.15);
  const optical = group(model,'microscope-optical-head', 0.08,2.49,-0.10);
  cylinder(optical,navy,0.145,0.195,0.84,[0,0.05,0]);
  cylinder(optical,chrome,0.187,0.187,0.17,[0,0.54,0]);
  cylinder(optical,navy,0.083,0.125,0.31,[0,-0.435,0]);
  cylinder(optical,ink(0x446e9e),0.123,0.123,0.013,[0,0.633,0]);
  const platform = group(model,'microscope-stage',0,1.40,-0.10);
  box(platform,navy,[1.29,0.10,1.01],[0.10,0,0]);
  bar(platform,chrome,0.07,vec(0.70,0,0),vec(0.93,0,0));
  seeThrough(box(platform,transparent(0x9ad4e8,0.51),[0.64,0.04,0.39],[0.07,0.07,0]));
  const specimen=box(platform,pink,[0.31,0.035,0.22],[0.07,0.1,0]);
  box(platform,chrome,[0.16,0.04,0.09],[-0.24,0.083,0.125]);
  box(platform,chrome,[0.16,0.04,0.09],[0.34,0.083,0.125]);
  const knob = cylinder(model,navy,0.20,0.20,0.21,[1.02,1.43,0.17]);
  knob.name = 'focus-knob';
  knob.rotation.z = Math.PI/2;
  box(knob,chrome,[0.045,0.011,0.19],[0.12,0.11,0]);
  const mirror = cylinder(model,chrome,0.29,0.29,0.069,[0.10,0.77,-0.05]);
  mirror.rotation.x = 0.55;
  bar(model,chrome,0.07,vec(0.10,0.22,-0.05),vec(0.10,0.72,-0.05));
  leader(scene,'目镜',[-1.82,3.12,-0.23],[-2.64,3.13,0.1],0.74);
  leader(scene,'物镜',[-1.83,1.94,0],[-2.64,1.97,0.11],0.74);
  leader(scene,'准焦螺旋',[-0.87,1.45,0],[-0.48,0.90,0.76],1.17);
  leader(scene,'反光镜',[-1.77,0.77,0],[-2.65,0.73,0.27],0.90);
  leader(scene,'载物台',[-1.97,1.4,0.16],[-2.60,1.34,0.62],0.87);
  const panel = group(scene,'cell-view-monitor',1.49,1.91,0.12);
  box(scene,navy,[2.0,0.13,0.83],[1.49,0.065,-0.14]);
  box(scene,chrome,[0.25,1.5,0.21],[1.49,0.87,-0.28]);
  box(scene,chrome,[0.27,0.22,0.32],[1.49,1.44,-0.117]);
  box(panel,navy,[3.18,2.34,0.15],[0,0,0]);
  const canvas=document.createElement('canvas');
  const image=document.createElement('canvas');
  canvas.width=image.width=960;
  canvas.height=image.height=680;
  const ctx=canvas.getContext('2d');
  const draw=image.getContext('2d');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  const screen=seeThrough(part(panel,new THREE.PlaneGeometry(3.00,2.125),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),0,0,0.078));
  screen.name = 'onion-cell-image';
  label(scene,'洋葱内表皮 · 显微视野',[1.44,3.24,0.37],1.89);

  function drawCells(stained) {
    for (let row=0;row<5;row++) {
      for (let column=-1;column<5;column++) {
        const x=column*214+((row%2)*63)+24;
        const y=100+row*100;
        draw.beginPath();
        draw.moveTo(x,y+3);
        draw.lineTo(x+201,y);
        draw.lineTo(x+208,y+94);
        draw.lineTo(x+4,y+98);
        draw.closePath();
        draw.fillStyle=stained?'#ecd0ba':'#e5decf';
        draw.strokeStyle=stained?'#844d6e':'#8e857b';
        draw.lineWidth=5;
        draw.fill();
        draw.stroke();
        draw.beginPath();
        draw.ellipse(x+115,y+48,78,37,-0.04,0,Math.PI*2);
        draw.fillStyle=stained?'#fff1e2':'#f5efe5';
        draw.fill();
        draw.beginPath();
        draw.ellipse(x+33,y+51,15,12,-0.11,0,Math.PI*2);
        draw.fillStyle=stained?'#743452':'#a19081';
        draw.fill();
      }
    }
  }

  function redraw(s, blur) {
    draw.fillStyle='#f9e5d5';
    draw.fillRect(0,0,960,680);
    drawCells(s.stained);
    if (s.thick) {
      draw.save();
      draw.globalAlpha=0.63;
      draw.translate(245,-140);
      draw.rotate(0.34);
      drawCells(s.stained);
      draw.globalAlpha=0.44;
      draw.translate(-420,155);
      draw.rotate(-0.56);
      drawCells(s.stained);
      draw.fillStyle='#513147';
      draw.fillRect(604,120,42,530);
      draw.restore();
    }
    ctx.fillStyle='#f1d8cb';
    ctx.fillRect(0,0,960,680);
    ctx.filter='blur(' + blur + 'px)';
    ctx.drawImage(image,0,0);
    ctx.filter='none';
    ctx.fillStyle='#173251';
    ctx.fillRect(0,0,960,78);
    ctx.fillRect(0,607,960,73);
    if (!s.thick && blur < 4) {
      ctx.strokeStyle='#244467';
      ctx.lineWidth=4;
      const callouts=[['细胞壁',126,50,165,201],['细胞核',354,50,271,151],['液泡',599,651,630,448],['细胞质',790,651,686,506]];
      for (const [,x,y,a,b] of callouts) {
        ctx.beginPath();
        ctx.moveTo(x,y<100?79:605);
        ctx.lineTo(a,b);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(a,b,6,0,Math.PI*2);
        ctx.fill();
      }
      ctx.fillStyle='#eaf5ff';
      ctx.font='bold 40px Microsoft YaHei, sans-serif';
      ctx.textAlign='center';
      for(const [name,x,y] of callouts) ctx.fillText(name,x,y);
    }
    texture.needsUpdate=true;
  }

  let lastKey='';
  return {
    point:[0.77,1.83,0.19],close:[0.29,0.79,5.64],
    update(s) {
      const blur=Math.abs(s.focus-50)*0.37;
      const clearImage=blur<4&&!s.thick;
      platform.position.y=1.40+(s.focus-50)*0.0048;
      knob.rotation.x=s.focus*0.07;
      specimen.scale.y=s.thick?3.2:1;
      const key=[s.focus,s.stained,s.thick].join('/');
      if (lastKey!==key) {
        redraw(s,blur);
        lastKey=key;
      }
      return { blur, cellLayers:s.thick?3:1, visibleFeatures:clearImage?['细胞壁','细胞核','液泡','细胞质']:[],
        metric:clearImage?'视野清晰 · 细胞排列成砖墙状':'视野中的边界无法清楚分辨',
        condition:'洋葱内表皮 · 准焦 '+s.focus+'%',conclusion:'先做单层平铺装片，再逐步调出清晰视野。',done:true };
    }
  };
}

const SOILS = ['沙质土','壤土','黏质土'];
const rates=[0.94,0.61,0.36];
const delays=[0.49,0.80,1.18];
export function soilReading(i,water,t,noFilter=false) {
  const collection = 1 - Math.exp(-Math.max(0,t-delays[i])*(noFilter ? rates[i]*1.16 : rates[i])*0.24);
  return Math.round(water*collection*(noFilter?1.11:1)*10)/10;
}

function buildSoils({ scene }, anatomy) {
  const dirtColors=[0xbd9357,0x856049,0x9c634d];
  const seepInk = ink(0x54bcec);
  const dirtyInk = ink(0x876449);
  const filterMaterial = surface(0xeff0d9);
  const cleanReading = transparent(0x2ea9d9,0.49);
  const dirtyReading = transparent(0x92663d,0.72);
  const stores = SOILS.map((name,i) => {
    const x=(i-1)*2.24;
    const station=group(scene,'soil-station-'+i,x,0,0);
    const soilMaterial=surface(dirtColors[i]);
    box(station,navy,[1.61,0.14,1.64],[0,0.07,0.02]);
    bar(station,chrome,0.045,vec(-0.55,0.14,-0.37),vec(-0.55,2.94,-0.37));
    bar(station,chrome,0.045,vec(-0.55,2.10,-0.37),vec(-0.28,2.10,0));
    const ring=part(station,new THREE.TorusGeometry(0.32,0.026,10,32),navy,0,2.10,0);
    ring.rotation.x=Math.PI/2;
    seeThrough(cylinder(station,clear,0.51,0.063,0.65,[0,2.10,0],true));
    seeThrough(cylinder(station,clear,0.063,0.055,0.31,[0,1.627,0],true));
    const filter=cylinder(station,filterMaterial,0.363,0.083,0.33,[0,2.031,0],true);
    filter.name='paper-filter';
    filter.material.side=THREE.DoubleSide;
    const soil=cylinder(station,soilMaterial,0.39,0.17,0.29,[0,2.153,0]);
    const inlet=seeThrough(cylinder(station,clear,0.37,0.37,0.60,[0,2.97,0],true));
    inlet.name='water-dose';
    for(const side of [-1,1]) bar(station,chrome,0.018,vec(side*0.315,2.90,-0.18),vec(side*0.315,2.75,-0.18));
    bar(station,chrome,0.036,vec(-0.53,2.94,-0.37),vec(-0.285,2.91,-0.18));
    const input=seeThrough(cylinder(station,cleanReading,0.345,0.345,1,[0,2.85,0]));
    const liquid=seeThrough(cylinder(station,cleanReading,0.259,0.259,1,[0,0.34,0]));
    const sediment=cylinder(station,soilMaterial,0.252,0.252,0.06,[0,0.213,0]);
    seeThrough(cylinder(station,clear,0.280,0.265,1.13,[0,0.745,0],true));
    cylinder(station,navy,0.36,0.36,0.048,[0,0.165,0]);
    for(let j=0;j<=8;j++) box(station,navy,[j%2===0?0.177:0.103,0.012,0.018],[-0.083,0.215+j*0.123,0.266]);
    label(station,name,[0,3.43,0.1],1.09);
    const drops=Array.from({length:6},()=>ball(station,seepInk,0.033,[0,0,0]));
    return {soil,filter,input,liquid,sediment,drops};
  });
  label(anatomy,'同量水 · 同量土 · 同时读数',[0,1.23,0.79],2.44);
  return {
    point:[0,1.73,0.04],close:[0.22,1.43,6.16],
    update(s) {
      const t=s.elapsed;
      const supply = s.unfair ? [s.water*0.29,s.water*1.23,s.water] : [s.water,s.water,s.water];
      const progress=smoothstep(t,0.10,0.95);
      const readings=stores.map(({soil,filter,input,liquid,sediment,drops},i) => {
        const reading=soilReading(i,supply[i],t,s.noFilter);
        soil.scale.y=s.unfair&&i===0?1.23:1;
        filter.visible=!s.noFilter;
        liquid.material=s.noFilter?dirtyReading:cleanReading;
        liquid.visible=reading>0;
        liquid.scale.y=Math.max(0.001,reading*0.0116);
        liquid.position.y=0.19+liquid.scale.y/2;
        sediment.visible=Boolean(s.noFilter&&reading>1.0);
        const waterLeft = (1-progress)*supply[i]*0.0059;
        input.visible=waterLeft>0.004;
        input.scale.y=Math.max(0.001,waterLeft);
        input.position.y=2.69+waterLeft/2;
        drops.forEach((drop,j) => {
          const f=(Math.max(0,t-delays[i])*rates[i]*1.8+j*0.33)%1;
          const upper=t<0.95&&j<3;
          drop.visible=s.running&&t>0.1&&(upper||t>delays[i]&&j<5);
          drop.material=s.noFilter&&!upper&&j%2===0?dirtyInk:seepInk;
          drop.position.set(s.noFilter && !upper ? Math.sin(j*3)*0.04 : 0,upper ? lerp(2.65,2.34,(t*4+j*0.34)%1) : lerp(1.46,0.23+liquid.scale.y,f),0);
        });
        return reading;
      });
      return { readings, sampleVolumes:supply, sediment:Boolean(s.noFilter&&t>1.65), elapsedComparison:t,
        metric:(t===0?'等待浇水':readings.map((n,i)=>SOILS[i][0]+' '+n.toFixed(1)).join(' · ')+' mL') + (s.noFilter&&t>1.65?' · 泥沙混入':''),
        condition:'土壤三组 · '+s.seconds+' 秒'+(s.unfair?' · 加水量不等':' · 等量 '+s.water+' mL'),
        conclusion:s.unfair||s.noFilter?'读数不可用于公平对比，复核用量和滤纸。':'同条件下，沙质土先滴落且同一时刻收集量最多。',
        done:t>=s.seconds };
    }
  };
}

const builders={
  breathing:buildBreathing,digestion:buildDigestion,arm_motion:buildArm,
  circulation:buildCirculation,onion_cells:buildMicroscope,soil_drainage:buildSoils
};
const views={
  breathing:{cameraPos:[0.76,3.66,7.07],targetPos:[0.23,1.75,0]},
  digestion:{cameraPos:[0.46,3.62,7.12],targetPos:[0,1.77,0.13]},
  arm_motion:{cameraPos:[0.68,3.75,6.60],targetPos:[0,1.52,0]},
  circulation:{cameraPos:[0.46,3.84,6.44],targetPos:[0,1.08,0.12]},
  onion_cells:{cameraPos:[0.56,3.31,7.45],targetPos:[0,1.69,0]},
  soil_drainage:{cameraPos:[0.55,3.98,7.65],targetPos:[0,1.72,0]}
};

export function createScene(container,callbacks={}) {
  const mode=Object.hasOwn(builders,callbacks.mode)?callbacks.mode:'breathing';
  return createStudioLessonScene(container,callbacks,mode,{ lighting: 'daylight', ...views[mode] },(rig,anatomy)=>{
    createLabTable(rig.scene,{width:7.62,depth:3.98,material:surface(0xeaedf0)});
    return builders[mode](rig,anatomy);
  });
}
