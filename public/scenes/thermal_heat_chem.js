import * as THREE from 'three';
import { createBadgeSprite } from './scene_utils.js';
import { vec, surface, ink, part, box, ball, bar, label } from './studio_scene.js';
import {
  createThermalTable,
  createBeaker,
  createThermometer,
  createAlcoholLamp,
  createRetortStand,
  createTestTubeRack,
  createPartLabel,
  createFlowArrow,
  createParticlePool,
  disableShadows
} from './thermal_props.js';

const { clamp, lerp } = THREE.MathUtils;

export const HEAT_CHEM_VIEWS = {
  measure_temp: { cameraPos: [0.25, 2.75, 6.2], targetPos: [0, 1.25, 0] },
  metal_conduction: { cameraPos: [0.25, 2.45, 5.55], targetPos: [-0.25, 0.92, 0] },
  water_convection: { cameraPos: [1.15, 2.45, 5.35], targetPos: [-0.2, 1.32, 0] },
  heat_conductors: { cameraPos: [0.35, 2.55, 5.8], targetPos: [0, 1.08, 0] },
  gas_reaction: { cameraPos: [0.25, 2.3, 5.45], targetPos: [0, 1.02, 0] },
  iron_rust: { cameraPos: [0.3, 2.35, 5.35], targetPos: [0, 1.05, 0] }
};

function createDynamicBadge(parent, initialText, position, {
  bg = '#ffffff',
  border = '#1d4ed8',
  textColor = '#0f172a',
  scale = 1.08
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, toneMapped: false })
  );
  sprite.scale.set(scale, scale / 4, 1);
  sprite.renderOrder = 999;
  if (Array.isArray(position)) sprite.position.set(...position);
  else sprite.position.copy(position);
  parent.add(sprite);

  let lastKey = '';
  function setText(text, opts = {}) {
    const curBg = opts.bg ?? bg;
    const curBorder = opts.border ?? border;
    const curColor = opts.textColor ?? textColor;
    const key = `${text}|${curBg}|${curBorder}|${curColor}`;
    if (key === lastKey) return;
    lastKey = key;
    sprite.name = text;

    ctx.clearRect(0, 0, 512, 128);
    ctx.shadowColor = curBorder;
    ctx.shadowBlur = 12;
    ctx.fillStyle = curBg;
    ctx.strokeStyle = curBorder;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(13, 17, 486, 94, 22);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = curColor;
    ctx.font = 'bold 35px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (ctx.measureText(text).width <= 450) {
      ctx.fillText(text, 256, 65, 456);
    } else {
      const chars = Array.from(text);
      const at = chars.findIndex((c, i) => i > chars.length / 3 && i < (chars.length * 2) / 3 && /[：:·+]/.test(c));
      const split = at >= 0 ? at + 1 : Math.ceil(chars.length / 2);
      ctx.fillText(chars.slice(0, split).join(''), 256, 45, 456);
      ctx.fillText(chars.slice(split).join(''), 256, 84, 456);
    }
    tex.needsUpdate = true;
  }

  setText(initialText);
  return { sprite, setText };
}

function createDashedLine(parent, color = 0x16a34a) {
  const pts = new Float32Array(6);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.08,
    gapSize: 0.045,
    depthTest: false,
    toneMapped: false
  });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  line.renderOrder = 995;
  parent.add(line);

  function setPoints(from, to, hex) {
    from.toArray(pts, 0);
    to.toArray(pts, 3);
    geo.attributes.position.needsUpdate = true;
    line.computeLineDistances();
    if (hex !== undefined) mat.color.setHex(hex);
  }
  return { line, setPoints };
}

function makeTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeThermochromicColor(t, out) {
  // 0 = cool copper/slate, 0.45 = warm amber, 1 = hot orange-red
  const k = clamp(t, 0, 1);
  if (k < 0.45) {
    const f = k / 0.45;
    out.setRGB(lerp(0.38, 0.92, f), lerp(0.45, 0.62, f), lerp(0.55, 0.16, f));
  } else {
    const f = (k - 0.45) / 0.55;
    out.setRGB(lerp(0.92, 0.96, f), lerp(0.62, 0.22, f), lerp(0.16, 0.12, f));
  }
  return out;
}

// 1. 3a-u3-l2 测量气温
function measure_temp({ scene }, anatomy) {
  createThermalTable(scene, 7.8, 4.8);

  const whitePaint = surface(0xf8fafc, { roughness: 0.52 });
  const trimPaint = surface(0xdbeafe, { roughness: 0.55 });
  const shelterX = -1.55;
  const sunX = 1.55;

  // Left: White louvered shelter box (百叶箱)
  const shelter = new THREE.Group();
  shelter.position.set(shelterX, 0, 0);
  scene.add(shelter);

  box(shelter, trimPaint, [0.88, 0.08, 0.7], [0, 0.04, 0]);
  box(shelter, whitePaint, [0.16, 0.94, 0.16], [0, 0.55, 0]);
  // Cabinet box interior floor & back wall
  box(shelter, whitePaint, [0.96, 0.06, 0.72], [0, 1.05, 0]);
  box(shelter, surface(0xe2e8f0, { roughness: 0.7 }), [0.96, 1.44, 0.06], [0, 1.77, -0.33]);
  // Louvered side slats (ventilated slats)
  for (const side of [-1, 1]) {
    for (const zCorner of [-0.32, 0.32]) {
      box(shelter, whitePaint, [0.06, 1.44, 0.06], [side * 0.45, 1.77, zCorner]);
    }
    for (let i = 0; i < 8; i++) {
      const slat = box(shelter, whitePaint, [0.04, 0.11, 0.6], [side * 0.45, 1.18 + i * 0.165, 0]);
      slat.rotation.z = side * 0.42;
    }
  }
  // Sloped louvered roof overhanging
  const roof = box(shelter, whitePaint, [1.14, 0.09, 0.88], [0, 2.52, 0]);
  roof.rotation.z = -0.06;
  createPartLabel(scene, '百叶箱（阴凉通风）', [shelterX, 2.86, 0], 1.15);

  // Right: Sunlit warm tile pad + sun sphere & rays
  const sunPad = new THREE.Group();
  sunPad.position.set(sunX, 0, 0);
  scene.add(sunPad);
  box(sunPad, surface(0xffffff, { map: makeTileTexture(), roughness: 0.72 }), [1.58, 0.08, 1.38], [0, 0.04, 0]);
  const sunCradle = box(sunPad, surface(0xe2e8f0, { roughness: 0.55 }), [0.44, 0.34, 0.34], [0, 0.25, 0]);
  sunCradle.castShadow = false;

  const sunGroup = new THREE.Group();
  sunGroup.position.set(sunX + 0.95, 2.65, -0.22);
  scene.add(sunGroup);
  ball(sunGroup, ink(0xfacc15), 0.28, [0, 0, 0]);
  const corona = ball(sunGroup, new THREE.MeshBasicMaterial({
    color: 0xfde047, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false
  }), 0.4, [0, 0, 0]);
  corona.castShadow = false;
  for (let i = 0; i < 6; i++) {
    const rx = -0.35 + (i % 3) * 0.28;
    const rz = i < 3 ? 0.14 : -0.14;
    const ray = bar(sunGroup, ink(0xfbbf24), 0.016, vec(rx * 0.4, -0.34, rz * 0.4), vec(rx - 0.85, -1.75, rz + 0.15));
    ray.castShadow = false;
  }
  disableShadows(sunGroup);
  createPartLabel(scene, '阳光直射地砖', [sunX, 0.18, 0.82], 0.98);

  // 0..50 ℃ Thermometer
  const therm = createThermometer(scene, { minC: 0, maxC: 50, stepC: 10, height: 1.34, x: shelterX, y: 1.09, z: 0.02 });
  const readDot = new THREE.Mesh(
    new THREE.RingGeometry(0.032, 0.052, 24),
    new THREE.MeshBasicMaterial({ color: 0x16a34a, side: THREE.DoubleSide, depthTest: false, toneMapped: false })
  );
  readDot.renderOrder = 997;
  readDot.castShadow = false;
  scene.add(readDot);

  // 3D Eye sphere + iris + pupil
  const eyeGroup = new THREE.Group();
  scene.add(eyeGroup);
  const sclera = ball(eyeGroup, surface(0xffffff, { roughness: 0.25 }), 0.11, [0, 0, 0]);
  sclera.castShadow = false;
  const iris = part(eyeGroup, new THREE.CylinderGeometry(0.058, 0.058, 0.024, 20), surface(0x2563eb, { roughness: 0.3 }), -0.098, 0, 0);
  iris.rotation.z = Math.PI / 2;
  iris.castShadow = false;
  const pupil = part(eyeGroup, new THREE.CylinderGeometry(0.028, 0.028, 0.028, 16), ink(0x0f172a), -0.102, 0, 0);
  pupil.rotation.z = Math.PI / 2;
  pupil.castShadow = false;

  const sightLine = createDashedLine(scene, 0x16a34a);
  const levelGuide = createDashedLine(anatomy, 0x0ea5e9);
  const readBadge = createDynamicBadge(scene, '平视读数：24.0 ℃', [shelterX + 0.92, 2.25, 0.2], { scale: 1.16 });
  label(anatomy, '视线与液柱顶端相平', [shelterX + 0.92, 2.65, 0.2], 1.15);

  const eyePos = new THREE.Vector3();
  const readTarget = new THREE.Vector3();
  const trueTarget = new THREE.Vector3();

  return {
    point: () => vec(therm.group.position.x, therm.group.position.y + 0.72, 0.05),
    close: [0.65, 0.75, 2.7],
    radius: 0.5,
    shots: {
      temp_in_sun: { point: [sunX, 1.15, 0.12], view: [0.7, 0.95, 2.85], radius: 0.62 },
      temp_parallax: { point: () => eyeGroup.position.clone().lerp(readTarget, 0.45), view: [0.6, 0.65, 2.35], radius: 0.56 }
    },
    update(s) {
      const inSun = s.spot === 'sun';
      const trueTempC = inSun ? 34.5 : 24.0;
      const parallaxError = s.eyeLevel === 'high' ? 1.8 : s.eyeLevel === 'low' ? -1.8 : 0;
      const readTempC = Number((trueTempC + parallaxError).toFixed(1));

      const tx = inSun ? sunX : shelterX;
      const ty = inSun ? 0.42 : 1.08;
      const tz = 0.02;
      therm.group.position.set(tx, ty, tz);
      const trueLocalY = therm.setTemp(trueTempC);
      const readLocalY = therm.getTipLocalY(readTempC);

      trueTarget.set(tx, ty + trueLocalY, tz + 0.04);
      readTarget.set(tx, ty + readLocalY, tz + 0.042);

      const eyeOffsetY = s.eyeLevel === 'high' ? 0.45 : s.eyeLevel === 'low' ? -0.42 : 0;
      eyePos.set(tx + 0.95, ty + trueLocalY + eyeOffsetY, tz + 0.16);
      eyeGroup.position.copy(eyePos);
      eyeGroup.lookAt(readTarget);
      eyeGroup.rotateY(Math.PI / 2);

      const lineColor = parallaxError > 0 ? 0xef4444 : parallaxError < 0 ? 0x2563eb : 0x16a34a;
      sightLine.setPoints(eyePos, readTarget, lineColor);
      readDot.position.copy(readTarget);
      readDot.material.color.setHex(lineColor);
      levelGuide.setPoints(vec(tx - 0.18, ty + trueLocalY, tz + 0.04), vec(tx + 0.95, ty + trueLocalY, tz + 0.16), 0x0ea5e9);

      const levelText = parallaxError > 0 ? '俯视偏高' : parallaxError < 0 ? '仰视偏低' : '平视准确';
      readBadge.sprite.position.set(tx + 0.65, ty + 1.56, 0.22);
      readBadge.setText(`${levelText}：${readTempC.toFixed(1)} ℃`, {
        bg: parallaxError === 0 ? '#ecfdf5' : '#fef2f2',
        border: parallaxError === 0 ? '#16a34a' : (parallaxError > 0 ? '#ef4444' : '#2563eb'),
        textColor: '#0f172a'
      });

      const metric = `读数 ${readTempC.toFixed(1)} ℃ · 真实 ${trueTempC.toFixed(1)} ℃${parallaxError ? `（误差 ${parallaxError > 0 ? '+' : ''}${parallaxError.toFixed(1)} ℃）` : '（准确）'}`;
      const condition = `${inSun ? '阳光直射处' : '百叶箱阴凉通风处'} · ${s.eyeLevel === 'level' ? '平视液柱顶端' : s.eyeLevel === 'high' ? '俯视读数' : '仰视读数'}`;
      return {
        metric,
        condition,
        conclusion: '测量气温应把气温计放在阴凉通风的百叶箱内，读数时视线要与液柱顶端相平。',
        trueTempC,
        readTempC,
        inSun,
        parallaxError
      };
    }
  };
}

// 2. 5b-u4-l1 热在金属中的传递
function metal_conduction({ scene }, anatomy) {
  createThermalTable(scene, 7.6, 4.8);

  // Metal catch tray on table (left edge -1.65, clear of stand base right edge -1.74)
  const tray = box(scene, surface(0xcbd5e1, { metalness: 0.45, roughness: 0.4 }), [3.42, 0.04, 1.05], [0.06, 0.02, 0]);
  tray.castShadow = false;
  tray.receiveShadow = true;

  const stand = createRetortStand(scene, { x: -2.55, y: 0, z: -0.18, rodHeight: 2.25, armDir: 1 });
  const rodY = 1.08;
  const clipClamp = stand.addClipClamp(rodY, -0.08, 0);

  // Horizontal copper rod with vertex colors for smooth thermochromic gradient
  const rodLen = 3.1;
  const rodGeo = new THREE.CylinderGeometry(0.062, 0.062, rodLen, 20, 48);
  rodGeo.rotateZ(Math.PI / 2);
  const rodPosAttr = rodGeo.attributes.position;
  const rodColors = new Float32Array(rodPosAttr.count * 3);
  rodGeo.setAttribute('color', new THREE.BufferAttribute(rodColors, 3));
  const rodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.42 });
  const rodMesh = part(scene, rodGeo, rodMat, 0, rodY, 0);

  // Circular metal disc with vertex colors (polar rings)
  const discRadius = 1.04;
  const discGeo = new THREE.CylinderGeometry(discRadius, discRadius, 0.042, 48, 1);
  // Build subdivided top-cap ring vertices via PlaneGeometry? Actually CylinderGeometry only has 1 radial ring!
  // Use Ring/Disc buffer or custom polar grid cylinder so concentric color waves render smoothly:
  discGeo.dispose();
  const radialSegs = 22;
  const thetaSegs = 48;
  const discCircleGeo = new THREE.BufferGeometry();
  const dVerts = [];
  const dIndices = [];
  for (let r = 0; r <= radialSegs; r++) {
    const rad = (r / radialSegs) * discRadius;
    for (let t = 0; t <= thetaSegs; t++) {
      const ang = (t / thetaSegs) * Math.PI * 2;
      dVerts.push(Math.cos(ang) * rad, 0.022, Math.sin(ang) * rad);
    }
  }
  for (let r = 0; r < radialSegs; r++) {
    for (let t = 0; t < thetaSegs; t++) {
      const a = r * (thetaSegs + 1) + t;
      const b = a + thetaSegs + 1;
      dIndices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  discCircleGeo.setAttribute('position', new THREE.Float32BufferAttribute(dVerts, 3));
  discCircleGeo.setIndex(dIndices);
  discCircleGeo.computeVertexNormals();
  const discColors = new Float32Array((dVerts.length / 3) * 3);
  discCircleGeo.setAttribute('color', new THREE.BufferAttribute(discColors, 3));
  const discMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.42, side: THREE.DoubleSide });

  const discGroup = new THREE.Group();
  discGroup.position.set(0, rodY, 0);
  scene.add(discGroup);
  const discTop = new THREE.Mesh(discCircleGeo, discMat);
  discTop.castShadow = false;
  discTop.receiveShadow = true;
  const discRim = part(discGroup, new THREE.CylinderGeometry(discRadius, discRadius, 0.042, 48, 1, true), surface(0x64748b, { metalness: 0.5, roughness: 0.4 }), 0, 0, 0);
  discRim.castShadow = false;
  discGroup.add(discTop);

  // 3-layer Alcohol Lamp on tray
  const lamp = createAlcoholLamp(scene, { x: -1.32, y: 0.04, z: 0 });

  // 5 vaseline wax dots + matchsticks
  const evenLeftX = [-0.82, -0.34, 0.14, 0.62, 1.1];
  const unevenLeftX = [-0.96, -0.8, -0.64, 0.32, 1.24];
  const evenCenterX = [-1.22, -0.64, 0.54, 0.94, 1.34];
  const unevenCenterX = [-1.26, -1.08, -0.9, 0.56, 1.32];

  const waxMat = surface(0xfef08a, { roughness: 0.25 });
  const woodMat = surface(0xd6a66e, { roughness: 0.78 });
  const headMat = surface(0xdc2626, { roughness: 0.55 });

  const matches = Array.from({ length: 5 }, (_, i) => {
    const wax = ball(scene, waxMat.clone(), 0.036, [evenLeftX[i], rodY - 0.064, 0]);
    wax.castShadow = false;
    const pivot = new THREE.Group();
    pivot.position.set(evenLeftX[i], rodY - 0.075, 0);
    scene.add(pivot);
    const stick = box(pivot, woodMat, [0.02, 0.22, 0.02], [0, -0.11, 0]);
    stick.castShadow = false;
    const tip = ball(pivot, headMat, 0.026, [0, -0.225, 0]);
    tip.castShadow = false;
    return { wax, pivot };
  });

  // Misconception reversed red arrow (cool -> hot) & badge
  const reversedGroup = new THREE.Group();
  scene.add(reversedGroup);
  const revArrow = createFlowArrow(reversedGroup, 0xef4444, 1.45);
  revArrow.rotation.z = Math.PI / 2;
  revArrow.position.set(0.75, rodY + 0.36, 0.08);
  const revBadge = createBadgeSprite('❌ 误判：热从冷端传向热端', {
    bg: '#991b1b',
    border: '#f87171',
    textColor: '#ffffff',
    scale: 1.52
  });
  revBadge.position.set(0.15, rodY + 0.76, 0.12);
  reversedGroup.add(revBadge);
  reversedGroup.visible = false;

  // Anatomy real heat flow arrow
  const realArrow = createFlowArrow(anatomy, 0x16a34a, 1.35);
  realArrow.rotation.z = -Math.PI / 2;
  realArrow.position.set(-0.7, rodY + 0.34, 0.06);
  const realLabel = label(anatomy, '热从高温端传向低温端', [0, rodY + 0.72, 0.06], 1.3);

  const tmpColor = new THREE.Color();
  let animTime = 0;

  return {
    point: [0, rodY, 0],
    close: [0.4, 1.1, 2.9],
    radius: 0.7,
    shots: {
      cond_reverse_judge: { point: [0.15, rodY + 0.45, 0.08], view: [0.3, 0.9, 2.85], radius: 0.72 },
      cond_uneven_matches: { point: [-0.25, rodY - 0.16, 0.05], view: [0.3, 0.7, 2.95], radius: 0.78 }
    },
    restart() {
      animTime = 0;
    },
    update(s, dt) {
      animTime += dt;
      const isDisc = s.shape === 'disc';
      const isCenter = s.heatPos === 'center';
      const lampX = isCenter ? 0 : (isDisc ? -0.78 : -1.32);
      lamp.group.position.set(lampX, 0.04, 0);

      const simSec = (s.running || s.elapsed > 0)
        ? (s.timeSec <= 0 ? 0 : Math.min(s.timeSec, (s.elapsed / 3.0) * s.timeSec))
        : s.timeSec;

      lamp.setState({ lit: s.timeSec > 0 || s.running, capped: false, blownOut: false, time: animTime });

      rodMesh.visible = !isDisc;
      discGroup.visible = isDisc;
      clipClamp.setPosition(rodY, isDisc ? -0.95 : (isCenter ? -0.95 : -0.08), 0);

      // Update heat wave propagation
      const waveDist = simSec * 0.138;
      if (!isDisc) {
        const pos = rodGeo.attributes.position;
        const col = rodGeo.attributes.color;
        for (let i = 0; i < pos.count; i++) {
          const d = Math.abs(pos.getX(i) - lampX);
          const heat = simSec <= 0 ? 0 : clamp(1 - d / Math.max(0.18, waveDist + 0.35), 0, 1);
          makeThermochromicColor(heat, tmpColor);
          col.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
        }
        col.needsUpdate = true;
      } else {
        const pos = discCircleGeo.attributes.position;
        const col = discCircleGeo.attributes.color;
        for (let i = 0; i < pos.count; i++) {
          const d = Math.hypot(pos.getX(i) - lampX, pos.getZ(i));
          const heat = simSec <= 0 ? 0 : clamp(1 - d / Math.max(0.16, waveDist * 0.85 + 0.25), 0, 1);
          makeThermochromicColor(heat, tmpColor);
          col.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
        }
        col.needsUpdate = true;
      }

      // Position & drop 5 matches sequentially from heated end toward cool end
      const xs = isCenter
        ? (s.unevenMatches ? unevenCenterX : evenCenterX)
        : (s.unevenMatches ? unevenLeftX : evenLeftX);

      let droppedCount = 0;
      matches.forEach((m, i) => {
        const mx = isDisc ? (isCenter ? (i - 2) * 0.34 : -0.52 + i * 0.34) : xs[i];
        const mz = isDisc && isCenter && Math.abs(mx) < 0.2 ? 0.36 : 0;
        const dist = Math.hypot(mx - lampX, mz);
        const dropFrac = simSec <= 0 ? 0 : clamp((waveDist - dist) / 0.18, 0, 1);
        const fallen = waveDist >= dist && simSec > 0;
        if (fallen) droppedCount++;

        const startY = rodY - (isDisc ? 0.032 : 0.064);
        m.wax.position.set(mx, startY, mz);
        m.wax.scale.setScalar(fallen ? 0.45 : 1);
        m.wax.material.color.setHex(fallen ? 0xf59e0b : 0xfef08a);

        const dropY = lerp(startY - 0.01, 0.065, dropFrac);
        m.pivot.position.set(mx, dropY, mz);
        m.pivot.rotation.z = dropFrac * (Math.PI / 2 - 0.08);
      });

      const reversedArrow = Boolean(s.reversedArrow);
      reversedGroup.visible = reversedArrow;
      if (reversedArrow) {
        revArrow.rotation.z = isCenter ? Math.PI / 2 : Math.PI / 2;
        revArrow.position.set(isCenter ? 0.95 : 0.72, rodY + 0.36, 0.08);
      }

      realArrow.rotation.z = -Math.PI / 2;
      realArrow.position.set(lampX - (isCenter ? 0.0 : 0.1), rodY + 0.34, 0.06);
      realLabel.position.set(0, rodY + 0.72, 0.06);

      const hotEndTempC = Number((24 + clamp(simSec * 8.2, 0, 185)).toFixed(1));
      const coolEndTempC = Number((24 + clamp(Math.max(0, simSec - 6) * 2.2, 0, 52)).toFixed(1));
      const done = s.timeSec <= 0 ? true : simSec >= s.timeSec;

      const metric = `已掉落 ${droppedCount}/5 根火柴 · 热端 ${hotEndTempC.toFixed(0)} ℃ → 冷端 ${coolEndTempC.toFixed(0)} ℃`;
      const condition = `${isDisc ? '金属圆片' : '金属棒'} · ${isCenter ? '中央加热' : '左端加热'} · ${simSec.toFixed(0)} 秒`;
      return {
        metric,
        condition,
        conclusion: '无论从一端还是中央加热，热总是从温度高的一端传向温度低的一端。',
        droppedCount,
        hotEndTempC,
        coolEndTempC,
        unevenMatches: Boolean(s.unevenMatches),
        reversedArrow,
        done
      };
    }
  };
}

// 3. 5b-u4-l2 热在水中的传递
function water_convection({ scene }, anatomy) {
  createThermalTable(scene, 7.6, 4.8);

  const stand = createRetortStand(scene, { x: -1.48, y: 0, z: 0, rodHeight: 2.85, armDir: 1 });
  stand.addRingClamp(0.86, 0.62, 0);
  const gauze = stand.addWireGauze(0.86, 0.62, 0);

  const beaker = createBeaker(scene, {
    radius: 0.58,
    height: 1.48,
    maxMl: 400,
    fillRatio: 0.78,
    liquidColor: 0xbae6fd,
    liquidOpacity: 0.34,
    x: 0,
    y: gauze.topY,
    z: 0
  });
  const waterBottomY = beaker.baseY + beaker.innerBottomY;
  const waterTopY = beaker.baseY + beaker.innerBottomY + 0.78 * (beaker.maxFillY - beaker.innerBottomY);

  // Side support platform for top-heat fault (so lifted lamp never floats)
  const sideStand = new THREE.Group();
  scene.add(sideStand);
  const sideMat = surface(0x334155, { metalness: 0.4, roughness: 0.48 });
  box(sideStand, sideMat, [0.48, 0.06, 0.48], [0.95, 0.03, 0]);
  part(sideStand, new THREE.CylinderGeometry(0.035, 0.035, 1.38, 14), surface(0xb6c6d6, { metalness: 0.5 }), 0.95, 0.72, 0);
  box(sideStand, sideMat, [0.58, 0.05, 0.56], [0.88, 1.38, 0]);
  sideStand.visible = false;

  const lamp = createAlcoholLamp(scene, { x: -0.35, y: 0, z: 0 });

  // Tracer particle pool (44 particles)
  const pool = createParticlePool(scene, 44, 0.031, 0xef4444, 0.9);

  // Curved / directional 3D loop indicator arrows (castShadow = false)
  const loopArrowsGroup = new THREE.Group();
  scene.add(loopArrowsGroup);
  const upArrow = createFlowArrow(loopArrowsGroup, 0xef4444, 0.52);
  const topArrow = createFlowArrow(loopArrowsGroup, 0xf97316, 0.48);
  const downArrow = createFlowArrow(loopArrowsGroup, 0x2563eb, 0.52);
  const bottomArrow = createFlowArrow(loopArrowsGroup, 0x3b82f6, 0.48);

  // Temperature probe stems + live badges
  const probeMat = surface(0x94a3b8, { metalness: 0.65, roughness: 0.3 });
  const topProbe = bar(scene, probeMat, 0.015, vec(0.38, waterTopY - 0.14, 0.14), vec(0.38, beaker.baseY + beaker.height + 0.25, 0.14));
  topProbe.castShadow = false;
  const botProbe = bar(scene, probeMat, 0.015, vec(0.46, waterBottomY + 0.08, -0.14), vec(0.46, beaker.baseY + beaker.height + 0.25, -0.14));
  botProbe.castShadow = false;

  const topBadge = createDynamicBadge(scene, '上层 25.0 ℃', [1.08, 2.55, 0.2], { scale: 1.0, border: '#ef4444' });
  const botBadge = createDynamicBadge(scene, '下层 25.0 ℃', [1.58, 0.68, 0.2], { scale: 1.0, border: '#2563eb' });

  label(anatomy, '热水上升 · 冷水下降循环', [-0.25, 2.95, 0], 1.25);

  let idlePhase = 0;

  return {
    point: [0, 1.38, 0],
    close: [0.95, 0.9, 2.85],
    radius: 0.72,
    shots: {
      conv_top_heat: { point: [0.78, 1.72, 0], view: [0.9, 0.85, 2.9], radius: 0.75 },
      conv_too_much_dye: { point: [0, 1.38, 0.2], view: [0.95, 0.85, 2.85], radius: 0.68 }
    },
    restart() {
      idlePhase = 0;
    },
    update(s, dt) {
      idlePhase += dt;
      const runTime = (s.running || s.elapsed > 0) ? s.elapsed : idlePhase;
      const topHeated = Boolean(s.topHeat);
      const muddyWater = Boolean(s.muddyDye);
      const convectionActive = !topHeated;

      // Lamp position & side stand
      sideStand.visible = topHeated;
      if (topHeated) {
        lamp.group.position.set(0.86, 1.41, 0);
      } else {
        const lx = s.heatSide === 'bottom_center' ? 0 : -0.34;
        lamp.group.position.set(lx, 0, 0);
      }
      lamp.setState({ lit: true, capped: false, blownOut: false, time: runTime });

      // Beaker liquid color
      if (muddyWater) {
        beaker.setLiquidColor(0x7f1d1d, 0.96);
      } else if (s.dyeLevel === 'trace') {
        beaker.setLiquidColor(0xbae6fd, 0.30);
      } else {
        beaker.setLiquidColor(0xbae6fd, 0.38);
      }

      // Convection loop particles
      const activeCount = s.dyeLevel === 'trace' ? 24 : 44;
      const yMin = waterBottomY + 0.06;
      const yMax = waterTopY - 0.06;
      const rSpan = 0.38;

      if (muddyWater) {
        pool.hideAll();
      } else if (topHeated) {
        // Stalled top convection: particles hover near upper layer only
        for (let i = 0; i < 44; i++) {
          if (i >= activeCount) { pool.setAt(i, 0, 0, 0, 1, false); continue; }
          const ang = (i / activeCount) * Math.PI * 2 + runTime * 0.25;
          const rad = 0.1 + (i % 4) * 0.09;
          const py = i < activeCount * 0.65
            ? lerp(yMax - 0.14, yMax, (i % 5) / 5) + Math.sin(runTime * 2 + i) * 0.015
            : lerp(yMin, yMin + 0.28, (i % 5) / 5);
          const isTop = py > (yMin + yMax) * 0.5;
          pool.setAt(i, Math.cos(ang) * rad, py, Math.sin(ang) * rad * 0.55, 1, true, isTop ? 0xef4444 : 0x3b82f6);
        }
      } else {
        const isCenter = s.heatSide === 'bottom_center';
        for (let i = 0; i < 44; i++) {
          if (i >= activeCount) { pool.setAt(i, 0, 0, 0, 1, false); continue; }
          const p = ((i / activeCount) + runTime * 0.28) % 1;
          let px = 0, py = yMin, pz = ((i % 5) - 2) * 0.06, colHex = 0xef4444;
          if (!isCenter) {
            // Single big closed loop: up left (-0.34) -> top right (+0.36) -> down right (+0.36) -> bottom left (-0.34)
            if (p < 0.28) {
              const t = p / 0.28;
              px = -0.34 + Math.sin(t * Math.PI) * 0.04;
              py = lerp(yMin, yMax, t);
              colHex = 0xef4444;
            } else if (p < 0.50) {
              const t = (p - 0.28) / 0.22;
              px = lerp(-0.34, 0.36, t);
              py = yMax;
              colHex = t < 0.5 ? 0xf97316 : 0x60a5fa;
            } else if (p < 0.78) {
              const t = (p - 0.50) / 0.28;
              px = 0.36 - Math.sin(t * Math.PI) * 0.03;
              py = lerp(yMax, yMin, t);
              colHex = 0x2563eb;
            } else {
              const t = (p - 0.78) / 0.22;
              px = lerp(0.36, -0.34, t);
              py = yMin;
              colHex = t < 0.5 ? 0x3b82f6 : 0xf43f5e;
            }
          } else {
            // Double symmetric plume: up center -> split outward -> down sides -> return center
            const side = i % 2 === 0 ? 1 : -1;
            if (p < 0.30) {
              const t = p / 0.30;
              px = side * 0.04;
              py = lerp(yMin, yMax, t);
              colHex = 0xef4444;
            } else if (p < 0.50) {
              const t = (p - 0.30) / 0.20;
              px = side * lerp(0.04, rSpan, t);
              py = yMax;
              colHex = t < 0.5 ? 0xf97316 : 0x60a5fa;
            } else if (p < 0.80) {
              const t = (p - 0.50) / 0.30;
              px = side * rSpan;
              py = lerp(yMax, yMin, t);
              colHex = 0x2563eb;
            } else {
              const t = (p - 0.80) / 0.20;
              px = side * lerp(rSpan, 0.04, t);
              py = yMin;
              colHex = t < 0.5 ? 0x3b82f6 : 0xf43f5e;
            }
          }
          pool.setAt(i, px, py, pz, 1, true, colHex);
        }
      }

      // Loop arrows visibility & alignment
      loopArrowsGroup.visible = convectionActive && !muddyWater;
      if (loopArrowsGroup.visible) {
        const midY = (yMin + yMax) * 0.5;
        if (s.heatSide === 'bottom_center') {
          upArrow.position.set(0, midY - 0.26, 0.24);
          upArrow.rotation.set(0, 0, 0);
          topArrow.position.set(0.05, yMax + 0.02, 0.24);
          topArrow.rotation.set(0, 0, -Math.PI / 2);
          downArrow.position.set(0.36, midY + 0.26, 0.24);
          downArrow.rotation.set(0, 0, Math.PI);
          bottomArrow.position.set(0.32, yMin - 0.02, 0.24);
          bottomArrow.rotation.set(0, 0, Math.PI / 2);
        } else {
          upArrow.position.set(-0.34, midY - 0.26, 0.24);
          upArrow.rotation.set(0, 0, 0);
          topArrow.position.set(-0.22, yMax + 0.02, 0.24);
          topArrow.rotation.set(0, 0, -Math.PI / 2);
          downArrow.position.set(0.36, midY + 0.26, 0.24);
          downArrow.rotation.set(0, 0, Math.PI);
          bottomArrow.position.set(0.24, yMin - 0.02, 0.24);
          bottomArrow.rotation.set(0, 0, Math.PI / 2);
        }
      }

      const heatProgress = clamp((s.running || s.elapsed > 0 ? s.elapsed : 2.2) / 3.5, 0, 1);
      const topTempC = topHeated
        ? Number(lerp(26, 68.4, heatProgress).toFixed(1))
        : Number(lerp(25, 64.5, heatProgress).toFixed(1));
      const bottomTempC = topHeated
        ? 25.0
        : Number(lerp(24.5, 61.2, heatProgress).toFixed(1));

      topBadge.setText(`上层 ${topTempC.toFixed(1)} ℃`);
      botBadge.setText(`下层 ${bottomTempC.toFixed(1)} ℃`);

      const done = (s.running || s.elapsed > 0) ? s.elapsed >= 3.5 : true;
      const metric = topHeated
        ? `对流受阻 · 上层 ${topTempC.toFixed(1)} ℃ / 下层 ${bottomTempC.toFixed(1)} ℃`
        : muddyWater
          ? '水体过浑 · 对流路径被遮挡'
          : `闭合对流 · 上层 ${topTempC.toFixed(1)} ℃ / 下层 ${bottomTempC.toFixed(1)} ℃`;
      const condition = `${topHeated ? '水面顶部加热' : (s.heatSide === 'bottom_center' ? '杯底中央加热' : '杯底左侧加热')} · ${muddyWater ? '过量红墨水' : (s.dyeLevel === 'trace' ? '少量精追踪' : '适量清晰示踪')}`;

      return {
        metric,
        condition,
        conclusion: '在烧杯底部加热时，受热变轻的水上升、较冷的水下降补充，形成热对流循环。',
        convectionActive,
        topTempC,
        bottomTempC,
        topHeated,
        muddyWater,
        done
      };
    }
  };
}

// 4. 5b-u4-l3 哪个传热快
function heat_conductors({ scene }, anatomy) {
  createThermalTable(scene, 7.6, 4.8);

  // Wide steaming hot-water trough resting cleanly on y = 0
  const troughW = 3.55;
  const troughH = 0.92;
  const troughD = 1.08;
  const basePlate = box(scene, surface(0x334155, { roughness: 0.5 }), [troughW + 0.08, 0.05, troughD + 0.08], [0, 0.025, 0]);
  basePlate.castShadow = false;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.25,
    roughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const wallFront = box(scene, glassMat, [troughW, troughH, 0.03], [0, 0.05 + troughH / 2, troughD / 2]);
  const wallBack = box(scene, glassMat, [troughW, troughH, 0.03], [0, 0.05 + troughH / 2, -troughD / 2]);
  const wallLeft = box(scene, glassMat, [0.03, troughH, troughD], [-troughW / 2, 0.05 + troughH / 2, 0]);
  const wallRight = box(scene, glassMat, [0.03, troughH, troughD], [troughW / 2, 0.05 + troughH / 2, 0]);
  [wallFront, wallBack, wallLeft, wallRight].forEach((w) => { w.castShadow = false; w.renderOrder = 5; });

  const waterSurfaceY = 0.68;
  const waterH = waterSurfaceY - 0.055;
  const waterMesh = box(scene, new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.44,
    roughness: 0.16,
    depthWrite: false
  }), [troughW - 0.06, waterH, troughD - 0.06], [0, 0.055 + waterH / 2, 0]);
  waterMesh.castShadow = false;
  waterMesh.renderOrder = 2;

  const steamPool = createParticlePool(scene, 18, 0.045, 0xffffff, 0.35);

  // Top alignment support bar (sits at y = 1.70 so all rods pass through cleanly without floating)
  const frameMat = surface(0x334155, { metalness: 0.4, roughness: 0.48 });
  const barY = 1.7;
  box(scene, frameMat, [0.1, barY + 0.08, 0.14], [-1.92, (barY + 0.08) / 2, 0]);
  box(scene, frameMat, [0.1, barY + 0.08, 0.14], [1.92, (barY + 0.08) / 2, 0]);
  box(scene, frameMat, [3.96, 0.075, 0.16], [0, barY, 0]);

  const bathBadge = createDynamicBadge(scene, '85 ℃ 热水槽', [0, 0.36, troughD / 2 + 0.14], { scale: 1.0, border: '#f97316' });
  label(anatomy, '控制长度、粗细、浸入深度相同', [0, 2.86, 0], 1.35);

  const specs = [
    { key: 'copper', name: '铜棒', x: -1.14, color: 0xd97745, metalness: 0.62, roughness: 0.28, rate: 1.0 },
    { key: 'aluminum', name: '铝棒', x: -0.38, color: 0xdbeafe, metalness: 0.72, roughness: 0.25, rate: 0.72 },
    { key: 'iron', name: '铁棒', x: 0.38, color: 0x64748b, metalness: 0.58, roughness: 0.42, rate: 0.42 },
    { key: 'wood', name: '木/塑料棒', x: 1.14, color: 0xc89b62, metalness: 0.04, roughness: 0.85, rate: 0.08 }
  ];

  const collarMat = surface(0x475569, { metalness: 0.5, roughness: 0.38 });
  const rods = specs.map((spec) => {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, 0);
    scene.add(group);

    const mesh = part(group, new THREE.CylinderGeometry(0.068, 0.068, 1, 22), surface(spec.color, {
      metalness: spec.metalness,
      roughness: spec.roughness
    }), 0, 1.15, 0);
    mesh.castShadow = false;

    const collar = part(group, new THREE.CylinderGeometry(0.105, 0.105, 0.09, 18), collarMat, 0, barY, 0);
    collar.castShadow = false;

    const stripGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.88, 20, 24, true, -0.55, 1.1);
    const posAttr = stripGeo.attributes.position;
    const cols = new Float32Array(posAttr.count * 3);
    stripGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const strip = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      toneMapped: false
    }));
    strip.castShadow = false;
    group.add(strip);

    const waxDots = [0, 1, 2].map((w) => {
      const dot = ball(group, surface(0xfef08a, { roughness: 0.25 }), 0.032, [0, 1.15 + w * 0.26, 0.078]);
      dot.castShadow = false;
      return dot;
    });

    createPartLabel(group, spec.name, [0, 2.52, 0], 0.88);
    return { spec, group, mesh, strip, stripGeo, waxDots };
  });

  const tmpColor = new THREE.Color();
  let animTime = 0;

  return {
    point: [0, 1.25, 0],
    close: [0.4, 1.05, 3.1],
    radius: 0.78,
    shots: {
      cond_uneven_depth: { point: [-0.4, 0.68, 0.1], view: [0.35, 0.75, 3.0], radius: 0.82 },
      cond_uneven_size: { point: [-0.2, 1.38, 0.1], view: [0.35, 0.9, 3.0], radius: 0.82 }
    },
    restart() {
      animTime = 0;
    },
    update(s, dt) {
      animTime += dt;
      const fairDepth = !s.unevenDepth;
      const fairSize = !s.unevenSize;

      bathBadge.setText(`${s.bathTemp} ℃ 热水槽`);

      // Subtle steam puffs above trough
      for (let i = 0; i < 18; i++) {
        const p = ((i / 18) + animTime * 0.32) % 1;
        const sx = -1.4 + (i / 17) * 2.8 + Math.sin(animTime * 2 + i) * 0.06;
        const sy = waterSurfaceY + 0.04 + p * 0.45;
        const sz = ((i % 3) - 1) * 0.22;
        steamPool.setAt(i, sx, sy, sz, 0.7 + p * 0.7, true);
      }

      const simSec = (s.running || s.elapsed > 0)
        ? (s.timeSec <= 0 ? 0 : Math.min(s.timeSec, (s.elapsed / 3.0) * s.timeSec))
        : s.timeSec;

      const tempFactor = clamp((s.bathTemp - 24) / (85 - 24), 0.45, 1.25);
      const progressMap = {};

      rods.forEach(({ spec, mesh, strip, stripGeo, waxDots }) => {
        let rodLen = 1.62;
        let rodRadius = 0.068;
        let bottomY = 0.36;

        if (!fairDepth) {
          if (spec.key === 'copper') bottomY = 0.65; // barely touching surface
          else if (spec.key === 'iron' || spec.key === 'aluminum') bottomY = 0.14; // deep in bath
        }
        if (!fairSize) {
          if (spec.key === 'iron') { rodLen = 1.40; rodRadius = 0.125; bottomY = 0.36; }
          else if (spec.key === 'copper') { rodLen = 2.08; rodRadius = 0.028; bottomY = 0.36; }
        }

        mesh.scale.set(rodRadius / 0.068, rodLen, rodRadius / 0.068);
        mesh.position.y = bottomY + rodLen / 2;

        const stripCenterY = bottomY + rodLen * 0.56;
        const stripScaleY = (rodLen * 0.46) / 0.88;
        strip.position.y = stripCenterY;
        strip.scale.set(rodRadius / 0.068, stripScaleY, rodRadius / 0.068);

        let effectiveRate = spec.rate;
        if (!fairDepth) {
          if (spec.key === 'copper') effectiveRate *= 0.42;
          else if (spec.key === 'aluminum' || spec.key === 'iron') effectiveRate *= 1.25;
        }
        if (!fairSize) {
          if (spec.key === 'iron') effectiveRate *= 1.75;
          else if (spec.key === 'copper') effectiveRate *= 0.52;
        }
        const rawProgress = simSec <= 0 ? 0 : clamp((simSec / 16) * effectiveRate * tempFactor, 0, 1);
        progressMap[spec.key] = Number(rawProgress.toFixed(3));

        // Update vertex colors along thermochromic strip (bottom=hot -> top=cool)
        const pos = stripGeo.attributes.position;
        const col = stripGeo.attributes.color;
        for (let i = 0; i < pos.count; i++) {
          const vNorm = clamp((pos.getY(i) + 0.44) / 0.88, 0, 1);
          const localHeat = clamp((rawProgress * 1.15 - vNorm) * 2.2 + 0.15 * rawProgress, 0, 1);
          if (localHeat > 0.02) {
            makeThermochromicColor(localHeat, tmpColor);
          } else {
            tmpColor.setHex(0x3b82f6);
          }
          col.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
        }
        col.needsUpdate = true;

        waxDots.forEach((dot, w) => {
          const threshold = 0.28 + w * 0.3;
          const melted = rawProgress >= threshold;
          dot.position.y = melted
            ? waterSurfaceY + 0.03 + w * 0.02
            : bottomY + rodLen * (0.44 + w * 0.16);
          dot.position.z = rodRadius + 0.012;
          dot.scale.setScalar(melted ? 0.45 : 1);
          dot.material.color.setHex(melted ? 0xf59e0b : 0xfef08a);
        });
      });

      const done = s.timeSec <= 0 ? true : simSec >= s.timeSec;
      const metric = `铜 ${(progressMap.copper * 100).toFixed(0)}% > 铝 ${(progressMap.aluminum * 100).toFixed(0)}% > 铁 ${(progressMap.iron * 100).toFixed(0)}% > 木 ${(progressMap.wood * 100).toFixed(0)}%`;
      const condition = `${s.bathTemp} ℃ 热水 · ${simSec.toFixed(0)} 秒${!fairDepth ? ' · 浸入深浅不一' : ''}${!fairSize ? ' · 规格粗细长短不一' : ''}`;

      return {
        metric,
        condition,
        conclusion: '相同规格与浸入深度下，铜、铝、铁等金属传热快（良导体），木头和塑料传热慢（不良导体）。',
        copperProgress: progressMap.copper,
        aluminumProgress: progressMap.aluminum,
        ironProgress: progressMap.iron,
        woodProgress: progressMap.wood,
        fairDepth,
        fairSize,
        done
      };
    }
  };
}

// 5. 6b-u4-l2 产生气体的变化
function createConicalFlask(parent, x, liquidColor = 0xfef3c7, liquidOpacity = 0.45) {
  const group = new THREE.Group();
  group.position.set(x, 0, 0);
  parent.add(group);

  const profile = [
    new THREE.Vector2(0.01, 0.01),
    new THREE.Vector2(0.56, 0.01),
    new THREE.Vector2(0.56, 0.14),
    new THREE.Vector2(0.165, 1.08),
    new THREE.Vector2(0.165, 1.38),
    new THREE.Vector2(0.205, 1.42)
  ];
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.27,
    roughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), glassMat);
  glass.castShadow = false;
  glass.renderOrder = 5;
  group.add(glass);

  const liqMat = new THREE.MeshStandardMaterial({
    color: liquidColor,
    transparent: true,
    opacity: liquidOpacity,
    roughness: 0.18,
    depthWrite: false
  });
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.52, 0.5, 28), liqMat);
  liq.position.y = 0.28;
  liq.castShadow = false;
  liq.renderOrder = 2;
  group.add(liq);

  return { group, liqMat };
}

function gas_reaction({ scene }, anatomy) {
  createThermalTable(scene, 7.6, 4.8);

  const leftX = -1.25;
  const rightX = 1.25;

  const leftFlask = createConicalFlask(scene, leftX, 0xfef3c7, 0.46);
  const rightFlask = createConicalFlask(scene, rightX, 0xbae6fd, 0.42);

  // Powder piles at base of flasks
  const powderMat = surface(0xf8fafc, { roughness: 0.85 });
  const sodaPile = part(leftFlask.group, new THREE.ConeGeometry(0.22, 0.12, 18), powderMat, 0, 0.08, 0);
  sodaPile.castShadow = false;
  const sugarPile = part(rightFlask.group, new THREE.ConeGeometry(0.18, 0.09, 18), surface(0xffffff, { roughness: 0.6 }), 0, 0.065, 0);
  sugarPile.castShadow = false;

  // Thermochromic temperature strip on left flask
  const stripMat = surface(0x64748b, { roughness: 0.45 });
  const tempStrip = box(leftFlask.group, stripMat, [0.1, 0.36, 0.02], [0, 0.48, 0.42]);
  tempStrip.rotation.x = -0.38;
  tempStrip.castShadow = false;

  // Blue balloon on left flask neck
  const blueBalloonPivot = new THREE.Group();
  blueBalloonPivot.position.set(0, 1.4, 0);
  leftFlask.group.add(blueBalloonPivot);
  const blueMat = new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.32, clearcoat: 0.25 });
  const blueCollar = part(blueBalloonPivot, new THREE.CylinderGeometry(0.175, 0.175, 0.12, 22), blueMat, 0, 0.02, 0);
  blueCollar.castShadow = false;
  const blueBody = ball(blueBalloonPivot, blueMat, 0.36, [0, 0.38, 0]);
  blueBody.castShadow = false;

  // Yellow limp balloon on right control flask
  const yellowBalloonPivot = new THREE.Group();
  yellowBalloonPivot.position.set(0, 1.4, 0);
  rightFlask.group.add(yellowBalloonPivot);
  const yellowMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.38 });
  const yellowCollar = part(yellowBalloonPivot, new THREE.CylinderGeometry(0.17, 0.17, 0.11, 20), yellowMat, 0, 0.02, 0);
  yellowCollar.castShadow = false;
  const yellowBody = ball(yellowBalloonPivot, yellowMat, 0.26, [0.14, 0.1, 0]);
  yellowBody.scale.set(1.15, 0.42, 0.78);
  yellowBody.rotation.z = -0.75;
  yellowBody.castShadow = false;

  // Fizz bubbles inside left flask + escaping white gas wisps when unsealed
  const bubblePool = createParticlePool(leftFlask.group, 36, 0.026, 0xffffff, 0.85);
  const wispPool = createParticlePool(leftFlask.group, 18, 0.048, 0xf1f5f9, 0.55);

  const leftBadge = createDynamicBadge(scene, '小苏打 + 白醋', [leftX, 2.55, 0], { scale: 1.1 });
  createPartLabel(scene, '对照组：清水 + 白糖', [rightX, 2.15, 0], 1.1);
  const chillBadge = createBadgeSprite('❄️ 瓶身微凉', {
    bg: '#ecfeff',
    border: '#06b6d4',
    textColor: '#0e7490',
    scale: 1.02
  });
  chillBadge.position.set(leftX - 0.85, 0.82, 0.35);
  chillBadge.visible = false;
  scene.add(chillBadge);

  label(anatomy, '产生新气体 · 反应吸热微凉', [leftX, 2.95, 0], 1.3);

  let animTime = 0;

  return {
    point: [leftX, 1.15, 0],
    close: [0.45, 0.9, 2.9],
    radius: 0.72,
    shots: {
      gas_unsealed_neck: { point: [leftX, 1.48, 0.05], view: [0.55, 0.75, 2.45], radius: 0.52 },
      gas_wrong_liquid: { point: [leftX, 0.45, 0.1], view: [0.55, 0.7, 2.6], radius: 0.6 }
    },
    restart() {
      animTime = 0;
    },
    update(s, dt) {
      animTime += dt;
      const isVinegar = s.reagent === 'vinegar' && !s.wrongLiquid;
      const neckSealed = !s.unsealedNeck;
      const hasSoda = s.bakingSoda > 0;
      const activeRun = s.running || s.elapsed > 0;
      const progress = activeRun ? clamp(s.elapsed / 3.0, 0, 1) : 0;

      leftFlask.liqMat.color.setHex(isVinegar ? 0xfef3c7 : 0xbae6fd);
      leftBadge.setText(isVinegar ? `小苏打(${s.bakingSoda}匙) + 白醋` : `小苏打(${s.bakingSoda}匙) + 清水`);

      const bubbleActive = Boolean(isVinegar && hasSoda && activeRun);
      sodaPile.visible = hasSoda;
      const sodaRem = bubbleActive ? Math.max(0.2, 1 - progress * 0.75) : 1;
      sodaPile.scale.setScalar((0.5 + s.bakingSoda * 0.25) * sodaRem);

      if (bubbleActive) {
        for (let i = 0; i < 36; i++) {
          const p = ((i / 36) + (s.elapsed + animTime * 0.2) * 0.85) % 1;
          const ang = i * 1.7;
          const rad = (0.08 + (i % 5) * 0.06) * (1 - p * 0.45);
          bubblePool.setAt(i, Math.cos(ang) * rad, 0.08 + p * 0.56, Math.sin(ang) * rad, 0.7 + p * 0.5, true);
        }
      } else {
        bubblePool.hideAll();
      }

      // Balloon inflation & neck sealing
      let balloonScale = 1.0;
      if (neckSealed) {
        blueBalloonPivot.position.set(0, 1.4, 0);
        blueBalloonPivot.rotation.set(0, 0, 0);
        wispPool.hideAll();
        if (bubbleActive) {
          const inflate = progress * (0.42 + s.bakingSoda * 0.36);
          balloonScale = Number((1.0 + inflate).toFixed(2));
          blueBody.position.set(0, 0.24 + inflate * 0.24, 0);
          blueBody.scale.set(0.62 + inflate * 0.58, 0.35 + inflate * 0.76, 0.62 + inflate * 0.58);
          blueBody.rotation.z = 0;
        } else {
          blueBody.position.set(0.14, 0.1, 0);
          blueBody.scale.set(0.72, 0.32, 0.58);
          blueBody.rotation.z = -0.68;
        }
      } else {
        // Physically unsealed & tilted off flask lip with escaping gas wisps
        blueBalloonPivot.position.set(0.16, 1.38, 0.04);
        blueBalloonPivot.rotation.set(0, 0, -0.72);
        blueBody.position.set(0.16, 0.1, 0);
        blueBody.scale.set(0.7, 0.3, 0.56);
        blueBody.rotation.z = -0.5;
        if (bubbleActive) {
          for (let i = 0; i < 18; i++) {
            const p = ((i / 18) + (s.elapsed + animTime * 0.2) * 0.7) % 1;
            const wx = -0.05 + Math.sin(p * 6 + i) * 0.14 - p * 0.22;
            const wy = 1.44 + p * 0.92;
            const wz = Math.cos(p * 5 + i) * 0.08;
            wispPool.setAt(i, wx, wy, wz, 0.6 + p * 0.9, true);
          }
        } else {
          wispPool.hideAll();
        }
      }

      // Endothermic temperature dip & cyan thermochromic strip
      const dropMax = isVinegar && hasSoda ? (1.8 + s.bakingSoda * 1.35) : 0;
      const flaskTempC = Number((24.0 - dropMax * progress).toFixed(1));
      const cooled = flaskTempC <= 22.5;
      chillBadge.visible = cooled;
      stripMat.color.setHex(cooled ? 0x06b6d4 : 0x64748b);

      const done = activeRun ? s.elapsed >= 3.0 : true;
      const metric = !isVinegar
        ? '清水不产气 · 气球未鼓起 · 24.0 ℃'
        : !neckSealed
          ? `瓶口漏气 · 气泡产生但气球未鼓 · ${flaskTempC.toFixed(1)} ℃`
          : activeRun
            ? `产气鼓球 ${balloonScale.toFixed(2)}× · 瓶身降温至 ${flaskTempC.toFixed(1)} ℃`
            : '待混合 · 点击开始观察产气';

      const condition = `${isVinegar ? '白醋' : '清水'} · 小苏打 ${s.bakingSoda} 匙${!neckSealed ? ' · 瓶口未扎紧' : ''}`;

      return {
        metric,
        condition,
        conclusion: '小苏打与白醋混合会产生新气体并伴随瓶身微凉，需扎紧瓶口才能收集气体。',
        balloonScale,
        bubbleActive,
        flaskTempC,
        neckSealed,
        isVinegar,
        done
      };
    }
  };
}

// 6. 6b-u4-l3 铁生锈了
function createIronNail(parent, x, baseY) {
  const group = new THREE.Group();
  group.position.set(x, baseY, 0);
  group.rotation.z = -0.06;
  parent.add(group);

  const silverMat = surface(0xcbd5e1, { metalness: 0.72, roughness: 0.28 });
  const shaft = part(group, new THREE.CylinderGeometry(0.026, 0.022, 0.92, 16), silverMat, 0, 0.52, 0);
  const head = part(group, new THREE.CylinderGeometry(0.052, 0.052, 0.032, 16), silverMat, 0, 0.99, 0);
  const tip = part(group, new THREE.ConeGeometry(0.022, 0.09, 14), silverMat, 0, 0.02, 0);
  tip.rotation.x = Math.PI;
  [shaft, head, tip].forEach((m) => { m.castShadow = false; });

  // Rust patches along nail & waterline
  const rustMat = surface(0x9a3412, { roughness: 0.94, metalness: 0.05, transparent: true, opacity: 0 });
  const rustCollar = part(group, new THREE.CylinderGeometry(0.036, 0.034, 0.44, 16), rustMat, 0, 0.52, 0);
  const rustLower = part(group, new THREE.CylinderGeometry(0.031, 0.028, 0.3, 14), rustMat, 0, 0.22, 0);
  const rustSpot = ball(group, rustMat, 0.045, [0.012, 0.54, 0.01]);
  [rustCollar, rustLower, rustSpot].forEach((m) => { m.castShadow = false; m.visible = false; });

  function setRust(amount) {
    const r = clamp(amount, 0, 1);
    const show = r > 0.04;
    rustMat.opacity = clamp(r * 1.15, 0, 0.96);
    rustMat.color.setHex(r > 0.55 ? 0x7c2d12 : 0xb45309);
    [rustCollar, rustLower, rustSpot].forEach((m) => { m.visible = show; });
    rustCollar.scale.set(0.85 + r * 0.45, 0.4 + r * 0.7, 0.85 + r * 0.45);
    rustSpot.scale.setScalar(0.5 + r * 0.85);
  }

  return { group, setRust };
}

function iron_rust({ scene }, anatomy) {
  createThermalTable(scene, 7.6, 4.8);

  const rack = createTestTubeRack(scene, { count: 3, spacing: 1.28, x: 0, y: 0, z: 0 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.26,
    roughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const tubes = rack.slots.map((slot) => {
    const g = new THREE.Group();
    g.position.set(slot.x, slot.bottomY, 0);
    scene.add(g);

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.56, 28, 1, true), glassMat);
    wall.position.y = 0.94;
    wall.castShadow = false;
    wall.renderOrder = 5;
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glassMat);
    base.position.y = 0.16;
    base.castShadow = false;
    base.renderOrder = 5;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 28), glassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.72;
    rim.castShadow = false;
    rim.renderOrder = 5;
    g.add(wall, base, rim);
    return g;
  });

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.44,
    roughness: 0.16,
    depthWrite: false
  });

  // Tube 1: Dry air + desiccant beads + rubber stopper (or broken wet control)
  const stopper = part(tubes[0], new THREE.CylinderGeometry(0.168, 0.145, 0.22, 22), surface(0x334155, { roughness: 0.72 }), 0, 1.72, 0);
  stopper.castShadow = false;
  const desiccantGroup = new THREE.Group();
  tubes[0].add(desiccantGroup);
  const beadMat = surface(0xf8fafc, { roughness: 0.4 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = i === 0 ? 0 : 0.085;
    const bead = ball(desiccantGroup, beadMat, 0.036, [Math.cos(a) * r, 0.1 + (i % 2) * 0.03, Math.sin(a) * r]);
    bead.castShadow = false;
  }
  const tube1Water = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.55, 24), waterMat);
  tube1Water.position.y = 0.42;
  tube1Water.castShadow = false;
  tube1Water.visible = false;
  tubes[0].add(tube1Water);
  const nail1 = createIronNail(tubes[0], 0, 0.18);

  // Tube 2: Boiled cooled water + golden oil seal
  const tube2Water = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 1.12, 24), waterMat);
  tube2Water.position.y = 0.71;
  tube2Water.castShadow = false;
  tube2Water.renderOrder = 2;
  tubes[1].add(tube2Water);

  const oilBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.146, 0.146, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88, roughness: 0.18, depthWrite: false })
  );
  oilBand.position.y = 1.33;
  oilBand.castShadow = false;
  oilBand.renderOrder = 3;
  tubes[1].add(oilBand);
  const nail2 = createIronNail(tubes[1], 0, 0.18);

  // Tube 3: Half water + half air
  const tube3Water = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.56, 24), waterMat);
  tube3Water.position.y = 0.43;
  tube3Water.castShadow = false;
  tube3Water.renderOrder = 2;
  tubes[2].add(tube3Water);
  const nail3 = createIronNail(tubes[2], 0, 0.18);

  const label1 = createDynamicBadge(scene, '① 干燥空气+干燥剂', [rack.slots[0].x, 2.22, 0], { scale: 1.05 });
  const label2 = createDynamicBadge(scene, '② 冷开水+油封', [rack.slots[1].x, 2.22, 0], { scale: 1.02 });
  createPartLabel(scene, '③ 半水半空气', [rack.slots[2].x, 2.22, 0], 1.02);

  label(anatomy, '水与空气共同作用生锈最快', [0, 2.66, 0], 1.32);

  return {
    point: [0, 1.05, 0],
    close: [0.45, 0.9, 2.95],
    radius: 0.78,
    shots: {
      rust_no_oil_seal: { point: [rack.slots[1].x, 1.38, 0.08], view: [0.45, 0.65, 2.45], radius: 0.48 },
      rust_no_dry_control: { point: [rack.slots[0].x, 1.55, 0.08], view: [0.45, 0.7, 2.55], radius: 0.55 }
    },
    update(s) {
      const oilSealed = !s.noOilSeal;
      const dryControlValid = !s.noDryControl;
      const dayFrac = clamp(s.days / 14, 0, 1);

      stopper.visible = dryControlValid;
      desiccantGroup.visible = dryControlValid;
      tube1Water.visible = !dryControlValid;
      oilBand.visible = oilSealed;

      const rustDry = dryControlValid ? 0 : Number((dayFrac * 0.75).toFixed(2));
      const rustOil = oilSealed ? 0 : Number((dayFrac * 0.68).toFixed(2));
      const rustHalf = Number((dayFrac * 0.95).toFixed(2));

      nail1.setRust(rustDry);
      nail2.setRust(rustOil);
      nail3.setRust(rustHalf);

      label1.setText(dryControlValid ? '① 干燥空气+干燥剂' : '① 缺塞进潮气（失控）', {
        border: dryControlValid ? '#1d4ed8' : '#ef4444'
      });
      label2.setText(oilSealed ? '② 冷开水+油封' : '② 缺油封（溶入空气）', {
        border: oilSealed ? '#1d4ed8' : '#ef4444'
      });

      const metric = `第 ${s.days} 天 · ①锈蚀 ${(rustDry * 100).toFixed(0)}% · ②锈蚀 ${(rustOil * 100).toFixed(0)}% · ③锈蚀 ${(rustHalf * 100).toFixed(0)}%`;
      const condition = `放置 ${s.days} 天${!oilSealed ? ' · 缺少植物油封' : ''}${!dryControlValid ? ' · 缺少干燥对照' : ''}`;

      return {
        metric,
        condition,
        conclusion: '对比三支试管可知，铁生锈需要水和空气同时存在，隔绝水或空气能有效防锈。',
        rustDry,
        rustOil,
        rustHalf,
        oilSealed,
        dryControlValid
      };
    }
  };
}

export const HEAT_CHEM_BUILDERS = {
  measure_temp,
  metal_conduction,
  water_convection,
  heat_conductors,
  gas_reaction,
  iron_rust
};
