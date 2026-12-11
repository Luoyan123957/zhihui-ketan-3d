import * as THREE from 'three';
import { createExperimentTone } from './sound_fx.js';
import { ball, bar, box, ink, label, part, placeBar, surface, vec } from './studio_scene.js';

const { lerp, smoothstep } = THREE.MathUtils;
const metal = () => surface(0xaabbd0, { metalness: 0.54, roughness: 0.32 });
const navy = () => surface(0x294a6a);
const wood = () => surface(0xc69664, { roughness: 0.62 });

function textureCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas, ctx: canvas.getContext('2d'), texture };
}

export function flatSign(parent, text, position, width, height, color = '#163653', maxSize = 0.58) {
  const { canvas, ctx, texture } = textureCanvas(512, Math.round(512 * height / width));
  ctx.fillStyle = color;
  ctx.font = '750 ' + Math.round(canvas.height * maxSize) + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, canvas.height / 2, 492);
  const sign = part(parent, new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true, depthWrite: false, alphaTest: 0.05 }), ...position);
  sign.rotation.x = -Math.PI / 2;
  sign.castShadow = sign.receiveShadow = false;
  return sign;
}

function buildFork({ scene }, anatomy, { preview }) {
  const tone = preview ? null : createExperimentTone();
  const steel = metal();
  const base = navy();
  const forkRig = new THREE.Group();
  forkRig.name = 'tuning-fork';
  forkRig.position.x = -1.71;
  scene.add(forkRig);
  box(scene, base, [0.75, 0.12, 0.87], [-2.56, 0.06, 0]);
  bar(scene, steel, 0.096, vec(-2.56, 0.12, 0), vec(-2.56, 0.48, 0));
  const slidingPost = bar(scene, steel, 0.059, vec(-2.56, 0.16, 0), vec(-2.56, 1.15, 0));
  box(forkRig, base, [0.21, 0.20, 0.28], [-0.85, 0, 0]);
  bar(forkRig, steel, 0.076, vec(-1.01, 0, 0), vec(-0.14, 0, 0));
  const baseCurve = new THREE.QuadraticBezierCurve3(vec(0.14, 0, -0.174), vec(-0.53, 0, 0), vec(0.14, 0, 0.174));
  part(forkRig, new THREE.TubeGeometry(baseCurve, 24, 0.06, 10, false), steel);
  const tines = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.name = side < 0 ? 'water-tine' : 'ball-tine';
    pivot.position.set(0.14, 0, side * 0.174);
    forkRig.add(pivot);
    box(pivot, steel, [1.55, 0.10, 0.10], [0.745, 0, 0]);
    return pivot;
  });
  const grips = new THREE.Group();
  forkRig.add(grips);
  box(grips, surface(0xe6a16f), [0.32, 0.14, 0.14], [1.38, 0, -0.294]);
  box(grips, surface(0xe6a16f), [0.32, 0.14, 0.14], [1.38, 0, 0.294]);
  box(grips, surface(0xe6a16f), [0.32, 0.13, 0.64], [1.38, 0.135, 0]);
  const hammer = new THREE.Group();
  hammer.name = 'rubber-mallet';
  scene.add(hammer);
  const rubber = part(hammer, new THREE.CylinderGeometry(0.115, 0.115, 0.3, 24), surface(0x24354a));
  rubber.rotation.z = Math.PI / 2;
  bar(hammer, wood(), 0.040, vec(-0.08, 0, 0), vec(-0.87, -0.07, 0));

  const suspension = new THREE.Group();
  scene.add(suspension);
  suspension.position.x = -0.20;
  box(suspension, base, [0.71, 0.1, 0.56], [0.76, 0.05, 0]);
  bar(suspension, steel, 0.044, vec(0.84, 0.1, 0), vec(0.84, 2.19, 0));
  bar(suspension, steel, 0.039, vec(0.84, 2.19, 0), vec(0, 2.19, 0));
  const pendulum = new THREE.Group();
  pendulum.position.y = 2.19;
  suspension.add(pendulum);
  bar(pendulum, base, 0.012, vec(0, 0, 0), vec(0, -0.89, 0));
  ball(pendulum, surface(0xffba43), 0.148, [0, -1.038, 0]).name = 'ping-pong-ball';

  const tank = new THREE.Group();
  tank.name = 'water-tray';
  tank.position.x = -0.29;
  scene.add(tank);
  const tankWall = surface(0x769bb5);
  const waterWall = surface(0x69c6e5, { transparent: true, opacity: 0.35, depthWrite: false });
  box(tank, tankWall, [1.12, 0.11, 0.77], [0, 0.055, 0]);
  box(tank, surface(0x89cde7), [1.016, 0.314, 0.67], [0, 0.26, 0]);
  for (const x of [-0.535, 0.535]) box(tank, waterWall, [0.05, 0.40, 0.77], [x, 0.31, 0]).castShadow = false;
  for (const z of [-0.36, 0.36]) box(tank, waterWall, [1.02, 0.40, 0.05], [0, 0.31, z]).castShadow = false;
  const waterCenter = [0.19, 0.421, 0.193];
  const ripples = Array.from({ length: 4 }, () => {
    const ring = part(tank, new THREE.RingGeometry(0.90, 1, 36),
      new THREE.MeshBasicMaterial({ color: 0xf2fcff, transparent: true, side: THREE.DoubleSide, depthWrite: false }), ...waterCenter);
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = ring.receiveShadow = false;
    return ring;
  });
  const drops = Array.from({ length: 8 }, () => ball(tank, ink(0x4eaed5), 0.027, waterCenter));
  drops.forEach((drop) => { drop.castShadow = false; });
  label(anatomy, '叉股', [-1.04, 1.63, 0], 0.92);
  label(anatomy, '悬吊乒乓球', [0.95, 2.01, 0.42], 1.45);
  label(anatomy, '水面涟漪', [0.05, 0.72, 1.11], 1.32);

  return {
    point: [-0.63, 0.93, 0.03], close: [0.85, 1.48, 4.26], dispose: () => tone?.stop(),
    shots: { sound_distant_probe: { point: [-0.28, 0.85, 0.3] } },
    update(s) {
      const water = s.evidence === 'water';
      const vibrating = s.running && !s.held && !s.gentle && s.elapsed >= 0.29 && s.elapsed < 2.85;
      const reached = vibrating && !s.distant;
      const time = Math.max(0, s.elapsed - 0.29);
      const envelope = vibrating ? Math.exp(-time * (water && reached ? 0.9 : 0.43)) : 0;
      const oscillation = Math.sin(time * 2 * Math.PI * 7.1) * envelope;
      forkRig.position.y = water ? 0.459 + (s.distant ? 0.26 : 0) : 1.152;
      placeBar(slidingPost, vec(-2.56, 0.16, 0), vec(-2.56, forkRig.position.y, 0));
      tines.forEach((tine, i) => { tine.rotation.y = oscillation * (i ? -0.055 : 0.055); });
      grips.visible = s.held;
      const strike = s.gentle
        ? smoothstep(s.elapsed, 0, 0.43) * (1 - smoothstep(s.elapsed, 0.58, 0.99))
        : Math.sin(Math.PI * smoothstep(s.elapsed, 0, 0.58));
      hammer.position.set(-1.08, lerp(0.116, forkRig.position.y, strike), lerp(-1.24, -0.341, strike));
      suspension.position.z = water ? 0.73 : s.distant ? 0.66 : 0.381;
      pendulum.rotation.x = reached && !water ? -0.64 * envelope * Math.abs(Math.sin(time * 5.25)) : 0;
      tank.position.z = water ? -0.367 + (s.distant ? -0.34 : 0) : 0.99;
      const wet = reached && water;
      ripples.forEach((ring, i) => {
        const phase = (time * 2.6 + i / ripples.length) % 1;
        ring.visible = wet;
        ring.scale.setScalar(0.034 + phase * 0.124);
        ring.material.opacity = 0.90 * (1 - phase) * envelope;
      });
      drops.forEach((drop, i) => {
        const phase = (time * 3.2 + i / drops.length) % 1;
        const angle = i * Math.PI * 0.75;
        drop.visible = wet;
        drop.scale.setScalar(0.5 + envelope * 0.5);
        drop.position.set(waterCenter[0] + Math.cos(angle) * phase * 0.12,
          waterCenter[1] + 0.47 * phase * (1 - phase) * envelope,
          waterCenter[2] + Math.sin(angle) * phase * 0.12);
      });
      tone?.update(440, s.paused ? 0 : 0.086 * envelope);
      return {
        vibrating, toneHz: vibrating ? 440 : 0, wavesVisible: wet, ballDeflection: -pendulum.rotation.x,
        evidenceReached: reached, toneLevel: envelope,
        metric: vibrating ? (wet ? '水面起波 · 发声' : pendulum.rotation.x < -0.01 ? '小球弹开 · 发声' : '音叉正在发声')
          : s.held ? '止振 · 声音停止' : s.elapsed >= 2.85 ? (s.distant ? '曾发声 · 未观察到接触证据' : water ? '观察到涟漪 · 已停声' : '小球曾弹开 · 已停声')
            : s.elapsed >= 0.4 ? '未听到持续的音叉声' : '敲击后观察振动',
        condition: water ? '用水面观察振动' : '用悬吊小球观察振动',
        conclusion: s.gentle || s.distant ? '没有观察到现象时，先检查振动与接触条件。' : '结合发声和停止发声的证据描述音叉的状态。',
        done: s.elapsed >= (s.gentle || s.held ? 1 : 2.85)
      };
    }
  };
}

function makeWaveScreen(scene, pitch) {
  const { canvas, ctx, texture } = textureCanvas(768, 336);
  const screenZ = -1.07;
  box(scene, navy(), [2.57, 1.20, 0.095], [1.83, 1.00, screenZ]);
  box(scene, navy(), [0.31, 0.44, 0.20], [1.83, 0.22, screenZ]);
  box(scene, navy(), [0.96, 0.083, 0.54], [1.83, 0.0415, screenZ]);
  const display = part(scene, new THREE.PlaneGeometry(2.47, 1.08), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    1.83, 1.0, screenZ + 0.05);
  display.castShadow = false;
  let previous = '';
  return (phase, amplitude, cycles, compare, rattle) => {
    const key = [Math.round(phase * 15), Math.round(amplitude * 100), cycles, compare?.amplitude, rattle].join();
    if (key === previous) return;
    previous = key;
    ctx.fillStyle = '#10253f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#35506a';
    ctx.lineWidth = 2;
    for (let x = 27; x <= 742; x += 55) {
      ctx.beginPath(); ctx.moveTo(x, 78); ctx.lineTo(x, 309); ctx.stroke();
    }
    for (let y = 79; y <= 312; y += 38) {
      ctx.beginPath(); ctx.moveTo(27, y); ctx.lineTo(741, y); ctx.stroke();
    }
    ctx.fillStyle = '#f7fbff';
    ctx.font = 'bold 36px "Microsoft YaHei", sans-serif';
    ctx.fillText(pitch ? '振动快慢 · 同一时间窗' : '振幅对比 · 同一时间窗', 28, 53);
    if (compare) {
      ctx.fillStyle = '#b8cbdf';
      ctx.font = 'bold 27px "Microsoft YaHei", sans-serif';
      ctx.fillText('灰线 · 轻拨 18 cm', 475, 50);
    }
    const draw = (height, n, color, jitter) => {
      ctx.lineWidth = 5;
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (let i = 0; i <= 180; i += 1) {
        const a = i / 180;
        const w = 2 * Math.PI * (a * n - phase * 1.3) + (jitter ? Math.sin(55 * a) * 0.5 : 0);
        ctx.lineTo(27 + a * 714, 194 + height * 100 * Math.sin(w));
      }
      ctx.stroke();
    };
    if (compare) draw(compare.amplitude, compare.cycles, '#b8cbdf', false);
    draw(amplitude, cycles, '#67e8f9', rattle);
    texture.needsUpdate = true;
  };
}

const rulerLengths = { 12: 380, 18: 169, 24: 95 };
const barPitches = { 12: 1048, 18: 466, 24: 262 };

function makeRuler(scene) {
  const { ctx, texture } = textureCanvas(1536, 240);
  ctx.fillStyle = '#d9e8ee';
  ctx.fillRect(0, 0, 1536, 240);
  for (let cm = 0; cm <= 30; cm += 1) {
    const x = 1511 - cm * 49.55;
    const long = cm % 3 === 0;
    ctx.strokeStyle = '#172d42';
    ctx.lineWidth = long ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, long ? 106 : 57);
    ctx.stroke();
    if (long) {
      ctx.font = 'bold 49px sans-serif';
      ctx.fillStyle = '#142b3d';
      ctx.textAlign = 'center';
      ctx.fillText(String(cm), x + (cm === 0 ? -11 : cm === 30 ? 19 : 0), 169);
    }
  }
  ctx.fillText('cm', 1490, 227);
  const material = surface(0xa6bccb);
  const geometry = new THREE.BoxGeometry(3.39, 0.048, 0.46, 48);
  const ruler = part(scene, geometry, [material, material, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), material, material, material]);
  ruler.name = 'graduated-steel-ruler';
  const pos = geometry.attributes.position;
  const original = pos.array.slice();
  return { ruler, deform(extension, tip, loose, phase) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = original[i * 3];
      const fraction = Math.max(0, (x - (1.695 - extension)) / extension);
      const bend = tip * fraction ** 2;
      const lift = loose * (0.5 + 0.5 * Math.sin(phase * 11 + x));
      pos.setY(i, original[i * 3 + 1] + bend + lift);
    }
    pos.needsUpdate = true;
  } };
}

function buildRulerLesson({ scene }, anatomy, { preview }, pitch) {
  const tone = preview ? null : createExperimentTone();
  const rig = new THREE.Group();
  rig.name = 'ruler-experiment';
  scene.add(rig);
  const top = 0.69;
  const edge = -0.88;
  const cm = 0.11;
  const clampMaterial = navy();
  box(rig, wood(), [2.61, top, 1.27], [edge - 1.305, top / 2, 0.34]);
  const deck = makeRuler(rig);
  const clip = box(rig, clampMaterial, [0.32, 0.096, 0.81], [edge - 0.16, top + 0.096, 0.34]);
  box(rig, clampMaterial, [0.24, 0.36, 0.15], [edge - 0.16, top - 0.085, -0.04]);
  box(rig, clampMaterial, [0.23, 0.20, 0.15], [edge - 0.16, top + 0.005, 0.72]);
  const finger = box(rig, surface(0xe6a16f), [0.29, 0.20, 0.55], [0, top + 0.148, 0.34]);
  finger.name = 'damping-pad';
  const strips = new THREE.Group();
  strips.name = 'aluminum-bars';
  scene.add(strips);
  const keys = [
    [24, 0.55, 0x377bb9], [18, 0.05, 0x49a18d], [12, -0.45, 0xd47844]
  ].map(([length, z, color]) => {
    const length3d = length * cm;
    const x = -1.81;
    const mat = surface(color, { metalness: 0.43 });
    for (const end of [-1, 1]) box(strips, clampMaterial, [0.26, 0.23, 0.29], [x + end * length3d * 0.275, 0.115, z]);
    const key = box(strips, mat, [length3d, 0.07, 0.36], [x, 0.265, z]);
    const sign = flatSign(key, length + ' cm', [0, 0.036, 0], 0.8, 0.26, '#fff');
    sign.renderOrder = 1;
    return { key, length };
  });
  const mallet = new THREE.Group();
  strips.add(mallet);
  ball(mallet, navy(), 0.077, [0, 0, 0]);
  bar(mallet, wood(), 0.031, vec(0.025, 0, 0), vec(0.62, -0.036, 0));
  const drawWave = makeWaveScreen(scene, pitch);
  label(anatomy, pitch ? '同一时间 · 数波峰' : '只改拨动力度 · 看波形高度', [1.81, 1.91, -0.90], 2.4);

  let lastPeak = 0;
  return {
    point: [0, 0.77, 0], close: [0.66, 2.17, 5.9],
    restart() { lastPeak = 0; },
    dispose: () => tone?.stop(),
    shots: {
      sound_damped_ruler: { point: [0.65, 0.7, 0.22], view: [0.24, 1.45, 3.6] },
      sound_loose_clamp: { point: [-0.87, 0.72, 0.3], view: [0.4, 1.42, 4.2] }
    },
    update(s) {
      const aluminum = s.instrument === 'bars';
      const duration = 2.25;
      const nominal = (aluminum ? barPitches : rulerLengths)[s.length];
      const peak = s.force === 'strong' ? 4.8 : 1.65;
      const time = s.elapsed;
      const vibrating = s.running && time < duration;
      const amplitude = vibrating ? peak * Math.exp(-time * (s.damped ? 15 : aluminum ? 0.85 : 1.23)) : 0;
      if (vibrating) lastPeak = Math.max(lastPeak, amplitude);
      const livePhase = 2 * Math.PI * (nominal / 52) * time;
      const knocking = s.loose && vibrating ? Math.max(0, Math.sin(time * 22)) * Math.exp(-1.25 * time) : 0;
      const actualPitch = s.loose ? nominal * (1 + 0.10 * Math.sin(time * 27)) : nominal;
      const overhang = s.length * cm + 0.055;
      const tip = Math.sin(livePhase) * amplitude * (s.damped ? 0.009 : 0.032);
      rig.visible = !aluminum;
      strips.visible = aluminum;
      clip.position.y = top + 0.096 + (s.loose ? 0.10 : 0);
      deck.ruler.position.set(edge + overhang - 1.695, top + 0.024, 0.34);
      deck.deform(overhang, tip, knocking * 0.076, time);
      finger.visible = Boolean(s.damped);
      finger.position.x = edge + overhang - 0.24;
      for (const { key, length } of keys) {
        const shake = s.length === length ? tip : 0;
        key.position.y = 0.265 + Math.abs(shake) / 2;
        key.rotation.z = shake * 0.08;
      }
      const strike = s.running ? Math.max(0, 1 - time * 4.8) : 0;
      const selected = keys.find(({ length }) => length === s.length).key;
      mallet.position.set(lerp(-0.17, selected.position.x, strike), lerp(0.077, 0.377, strike),
        lerp(0.88, selected.position.z, strike));
      const decay = s.damped ? amplitude / peak * 0.16 : 1;
      const level = (amplitude / 4.8) * 0.12 * decay * (s.loose ? 0.18 + 0.42 * knocking : 1);
      tone?.update(actualPitch, s.paused ? 0 : level, s.loose);
      const compare = s.compareForce || !pitch
        ? { amplitude: 1.65 / 4.8, cycles: rulerLengths[18] / 36 } : null;
      drawWave(time, amplitude / 4.8, nominal / 36, compare, s.loose);
      const shownAmp = vibrating ? amplitude : lastPeak;
      const hz = s.loose ? '音高不稳' : nominal + ' Hz';
      const metric = pitch ? s.length + ' cm · ' + hz
        : '振幅 ' + shownAmp.toFixed(1) + ' mm';
      return {
        vibrating, amplitudeMm: amplitude, peakAmplitudeMm: lastPeak, toneHz: nominal, toneLevel: level,
        ...(!pitch && { waveform: { amplitude: amplitude / 4.8, cycles: nominal / 36, reference: compare } }),
        rattle: Boolean(s.loose), looseMotion: knocking, samePitchReference: compare?.cycles === nominal / 36,
        metric, condition: (aluminum ? '铝片长 ' : '钢尺伸出 ') + s.length + ' cm · ' + (s.force === 'strong' ? '重拨' : '轻拨'),
        conclusion: s.length !== 18 && !pitch ? '伸出长度也变了，需重新做同长度对照。' : s.loose || s.damped
          ? '夹紧固定端，保持另一端自由后再测。' : pitch
            ? '对比同样力度、不同长度的振动快慢。' : '同一长度下比较轻拨和重拨的振幅及声音强弱。',
        done: time >= duration
      };
    }
  };
}

export const SOUND_BUILDERS = {
  sound_fork: buildFork,
  sound_loudness: (rig, anatomy, callbacks) => buildRulerLesson(rig, anatomy, callbacks, false),
  sound_pitch: (rig, anatomy, callbacks) => buildRulerLesson(rig, anatomy, callbacks, true)
};

export const SOUND_VIEWS = {
  sound_fork: { cameraPos: [0.32, 2.77, 5.19], targetPos: [-0.53, 0.96, -0.04] },
  sound_loudness: { cameraPos: [0.33, 3.04, 5.80], targetPos: [0.06, 0.85, 0] },
  sound_pitch: { cameraPos: [0.33, 3.04, 5.80], targetPos: [0.06, 0.85, 0] }
};
