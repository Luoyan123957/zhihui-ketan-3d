import * as THREE from 'three';
import { createBadgeSprite } from './scene_utils.js';
import { vec, surface, ink, part, box, ball, bar, placeBar } from './studio_scene.js';
import {
  createThermalTable,
  createBeaker,
  createThermometer,
  createAlcoholLamp,
  createRetortStand,
  createSyringe,
  createPartLabel,
  createFlowArrow,
  createParticlePool,
  disableShadows
} from './thermal_props.js';

const { clamp, damp } = THREE.MathUtils;

export const WATER_AIR_VIEWS = {
  evaporation: { cameraPos: [0.45, 2.35, 5.4], targetPos: [0, 0.78, 0] },
  boiling: { cameraPos: [0.55, 2.65, 5.75], targetPos: [-0.3, 1.38, 0] },
  dissolving: { cameraPos: [0.35, 2.4, 5.35], targetPos: [0, 0.78, 0] },
  air_space: { cameraPos: [0.48, 2.55, 5.5], targetPos: [0, 1.12, 0] },
  compress_air: { cameraPos: [0.55, 3.15, 7.1], targetPos: [0, 1.75, 0] },
  hot_cold_air: { cameraPos: [0.6, 3.05, 7.75], targetPos: [0, 1.92, 0] }
};

function makeGlassMat(color = 0xe0f2fe, opacity = 0.24) {
  return new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.12,
    metalness: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

function setBadgeText(sprite, text, { bg = '#ffffff', border = '#1d4ed8', textColor = '#0f172a' } = {}) {
  if (sprite.userData.lastText === text) return;
  sprite.userData.lastText = text;
  const fresh = createBadgeSprite(text, { bg, border, textColor, scale: sprite.scale.x });
  sprite.material.map?.dispose();
  sprite.material.map = fresh.material.map;
  sprite.material.needsUpdate = true;
  fresh.material.dispose();
}

function makeLevelRing(parent, radius, x, z, color = 0x2563eb) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.012, 0.01, 8, 36),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, 0.5, z);
  ring.castShadow = false;
  parent.add(ring);
  return ring;
}

// 1. 3a-u1-l1 水到哪里去了（蒸发对比）
function evaporation({ scene }, anatomy) {
  createThermalTable(scene, 7.4, 4.6);

  const openCup = createBeaker(scene, {
    radius: 0.52, height: 1.25, maxMl: 100, fillRatio: 0.8,
    liquidColor: 0x38bdf8, liquidOpacity: 0.56, x: -1.35, y: 0, z: 0
  });
  const sealedCup = createBeaker(scene, {
    radius: 0.52, height: 1.25, maxMl: 100, fillRatio: 0.8,
    liquidColor: 0x38bdf8, liquidOpacity: 0.56, x: 1.35, y: 0, z: 0
  });

  const openInitRing = makeLevelRing(scene, 0.52, -1.35, 0, 0x0284c7);
  const sealedInitRing = makeLevelRing(scene, 0.52, 1.35, 0, 0x0284c7);

  // Plastic wrap + rubber band + condensation droplets on sealed cup
  const wrapGroup = new THREE.Group();
  wrapGroup.position.set(1.35, 1.25, 0);
  scene.add(wrapGroup);

  const wrapTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.545, 0.545, 0.032, 36),
    makeGlassMat(0xf8fafc, 0.42)
  );
  wrapTop.position.y = 0.012;
  const wrapSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.545, 0.55, 0.14, 36, 1, true),
    makeGlassMat(0xf8fafc, 0.36)
  );
  wrapSkirt.position.y = -0.065;
  const rubberBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.552, 0.018, 10, 36),
    surface(0xe11d48, { roughness: 0.55 })
  );
  rubberBand.rotation.x = Math.PI / 2;
  rubberBand.position.y = -0.075;
  wrapGroup.add(wrapTop, wrapSkirt, rubberBand);

  const droplets = [];
  const dropGeo = new THREE.SphereGeometry(0.022, 10, 8);
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false
  });
  for (let i = 0; i < 18; i++) {
    const angle = i * 2.39996;
    const r = 0.08 + ((i * 19) % 100) / 100 * 0.36;
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.position.set(Math.cos(angle) * r, -0.014, Math.sin(angle) * r);
    drop.castShadow = false;
    wrapGroup.add(drop);
    droplets.push(drop);
  }
  disableShadows(wrapGroup);

  // Environment thermometer on neat pedestal at back center
  box(scene, surface(0x334155), [0.46, 0.06, 0.34], [0, 0.03, -1.0]);
  const envTherm = createThermometer(scene, { minC: 0, maxC: 50, stepC: 10, height: 1.32, x: 0, y: 0.06, z: -1.0 });

  const openVapor = createParticlePool(scene, 18, 0.028, 0xbae6fd, 0.65);
  const unsealedVapor = createParticlePool(scene, 18, 0.028, 0xbae6fd, 0.65);

  createPartLabel(scene, '敞口杯', [-1.35, 1.58, 0], 0.78);
  const sealedLabel = createPartLabel(scene, '封口杯（保鲜膜）', [1.35, 1.58, 0], 0.94);
  sealedLabel.userData.lastText = '封口杯（保鲜膜）';
  createPartLabel(anatomy, '水蒸气（无色气体示意）', [-1.35, 2.25, 0], 1.05);
  createPartLabel(anatomy, '保鲜膜阻挡散失并凝结水珠', [1.35, 2.02, 0], 1.15);

  let animTime = 0;
  return {
    point: [0, 0.72, 0],
    close: [0.45, 1.1, 3.6],
    radius: 1.25,
    shots: {
      evap_unequal_water: { point: [0, 0.65, 0], view: [0.25, 1.0, 3.6], radius: 1.35 },
      evap_no_seal: { point: [1.35, 1.22, 0], view: [0.35, 0.9, 2.25], radius: 0.68 }
    },
    update(s, dt) {
      animTime += dt;
      const equalInitial = !s.unequalWater;
      const sealedCovered = !s.unsealed;
      const openInit = equalInitial ? 80 : 90;
      const sealedInit = equalInitial ? 80 : 45;

      const tempFactor = 0.55 + ((s.temp - 15) / 25) * 0.95;
      const loss = s.hours * 1.15 * tempFactor;
      const openMl = Number(Math.max(5, openInit - loss).toFixed(1));
      const sealedMl = sealedCovered
        ? sealedInit
        : Number(Math.max(5, sealedInit - loss).toFixed(1));

      const openSurfaceY = openCup.setFill(openMl / 100);
      const sealedSurfaceY = sealedCup.setFill(sealedMl / 100);
      openInitRing.position.y = openCup.innerBottomY + (openInit / 100) * (openCup.maxFillY - openCup.innerBottomY);
      sealedInitRing.position.y = sealedCup.innerBottomY + (sealedInit / 100) * (sealedCup.maxFillY - sealedCup.innerBottomY);

      wrapGroup.visible = sealedCovered;
      setBadgeText(sealedLabel, sealedCovered ? '封口杯（保鲜膜）' : '对照杯（未封口）');
      const dropScale = s.hours > 0 ? clamp(0.35 + (s.hours / 24) * 0.75, 0.35, 1.1) : 0;
      droplets.forEach((d) => {
        d.visible = sealedCovered && dropScale > 0;
        d.scale.setScalar(dropScale);
      });

      envTherm.setTemp(s.temp);

      const vaporRate = 0.35 + tempFactor * 0.45;
      const activeCount = s.hours > 0 ? 18 : 8;
      for (let i = 0; i < 18; i++) {
        const phase = ((animTime * vaporRate + i / 18) % 1 + 1) % 1;
        const ang = i * 1.7 + animTime * 1.1;
        const rad = 0.08 + (i % 4) * 0.09 + phase * 0.14;
        const py = openSurfaceY + 0.08 + phase * 1.05;
        const sc = 0.55 + Math.sin(phase * Math.PI) * 0.65;
        openVapor.setAt(i, -1.35 + Math.cos(ang) * rad, py, Math.sin(ang) * rad, sc, i < activeCount);
        unsealedVapor.setAt(
          i,
          1.35 + Math.cos(ang + 1.1) * rad,
          sealedSurfaceY + 0.08 + phase * 1.05,
          Math.sin(ang + 1.1) * rad,
          sc,
          !sealedCovered && i < activeCount
        );
      }

      const metric = `敞口 ${openMl.toFixed(1)} mL · 封口 ${sealedMl.toFixed(1)} mL`;
      const condition = `放置 ${s.hours} 小时 · ${s.temp} ℃`
        + (s.unequalWater ? ' · 初始水量不等' : '')
        + (s.unsealed ? ' · 未盖保鲜膜' : '');
      const conclusion = '水会慢慢变成水蒸气散失到空气中；用保鲜膜封住杯口能阻挡散失，水量几乎不变。';
      return { metric, condition, conclusion, openMl, sealedMl, sealedCovered, equalInitial };
    }
  };
}

// 2. 3a-u1-l2 水沸腾了
function boiling({ scene }, anatomy) {
  createThermalTable(scene, 7.4, 4.6);

  const targetX = 0.25;
  const lamp = createAlcoholLamp(scene, { x: targetX, y: 0, z: 0 });
  lamp.alertBadge.position.set(0, 0.94, 0.15);
  const stand = createRetortStand(scene, { x: -1.15, y: 0, z: 0, rodHeight: 2.95, armDir: 1 });
  const ringY = 0.73;
  stand.addRingClamp(ringY, 0.5, targetX);
  const gauze = stand.addWireGauze(ringY, 0.5, targetX);

  const beaker = createBeaker(scene, {
    radius: 0.44, height: 1.08, maxMl: 250, fillRatio: 0.68,
    liquidColor: 0x7dd3fc, liquidOpacity: 0.52, x: targetX, y: gauze.topY, z: 0
  });

  const thermNormalY = 0.98;
  const thermTouchY = gauze.topY + beaker.innerBottomY - 0.008; // rests bulb strictly flush on beaker inner bottom
  const thermometer = createThermometer(scene, {
    minC: 0, maxC: 110, stepC: 10, height: 1.65, x: targetX, y: thermNormalY, z: 0.04
  });
  const clipClamp = stand.addClipClamp(2.26, targetX, 0.04);

  const bubbles = createParticlePool(scene, 28, 0.024, 0xe0f2fe, 0.88);
  const steam = createParticlePool(scene, 18, 0.038, 0xf8fafc, 0.55);

  createPartLabel(scene, '250 mL 烧杯', [targetX + 0.92, 1.35, 0], 0.78);
  createPartLabel(scene, '温度计', [targetX + 0.72, 2.35, 0.04], 0.68);
  createPartLabel(anatomy, '外焰加热', [targetX + 0.65, 0.58, 0], 0.72);
  createPartLabel(anatomy, '陶土网使杯底受热均匀', [-0.72, 0.88, 0.45], 1.02);
  createPartLabel(anatomy, '玻璃泡悬在水中不碰底壁', [targetX + 0.98, 1.02, 0.1], 1.12);

  let animTime = 0;
  return {
    point: [targetX, 1.32, 0],
    close: [0.45, 1.35, 3.25],
    radius: 0.98,
    shots: {
      boil_touch_bottom: { point: [targetX, thermTouchY + 0.06, 0.04], view: [0.28, 0.72, 2.05], radius: 0.44 },
      boil_unsafe_lamp: { point: [targetX, 0.48, 0], view: [0.38, 0.95, 2.55], radius: 0.62, badgeY: 0.98 }
    },
    update(s, dt) {
      animTime += dt;
      const capped = s.flame === 'cap';
      const blownOut = Boolean(s.unsafeLamp);
      const gauzePresent = !s.unsafeLamp;
      const bulbTouchBottom = Boolean(s.touchBottom);
      const lit = !capped && !blownOut;

      gauze.setVisible(gauzePresent);
      lamp.setState({ lit, capped, blownOut, time: animTime + s.elapsed });

      const thermY = bulbTouchBottom ? thermTouchY : thermNormalY;
      thermometer.group.position.set(targetX, thermY, 0.04);
      clipClamp.setPosition(thermY + 1.28, targetX, 0.04);

      const effectiveMin = (s.running || s.elapsed > 0)
        ? s.duration * clamp(s.elapsed / 1.45, 0, 1)
        : s.duration;

      let baseTempC = 25;
      if (lit) {
        baseTempC = effectiveMin >= 5
          ? 100
          : 25 + (effectiveMin / 5) * 75;
      } else if (blownOut) {
        baseTempC = 64;
      } else {
        baseTempC = 25 + Math.min(s.duration, 3) * 4;
      }

      const boiling = lit && effectiveMin >= 5 && baseTempC >= 99.5;
      const tempC = bulbTouchBottom && lit
        ? (effectiveMin >= 5 ? 106.5 : Number((baseTempC + 6.5).toFixed(1)))
        : Number(baseTempC.toFixed(1));
      thermometer.setTemp(tempC);

      const boilLossFrac = boiling ? Math.max(0, effectiveMin - 5) * 0.015 : 0;
      const surfaceY = beaker.setFill(0.68 - boilLossFrac);
      const bottomWaterY = gauze.topY + beaker.innerBottomY + 0.03;
      const waterSpan = Math.max(0.12, surfaceY - bottomWaterY);

      const bubbleActive = lit && effectiveMin >= 2;
      const activeBubbles = boiling ? 28 : bubbleActive ? 10 : 0;
      for (let i = 0; i < 28; i++) {
        if (i >= activeBubbles) {
          bubbles.setAt(i, 0, 0, 0, 1, false);
          continue;
        }
        const speed = boiling ? 1.15 + (i % 4) * 0.18 : 0.35;
        const frac = ((animTime * speed + s.elapsed * 0.9 + i / activeBubbles) % 1 + 1) % 1;
        const ang = i * 2.15;
        const rad = 0.08 + ((i * 13) % 7) * 0.042;
        const py = bottomWaterY + frac * waterSpan;
        const scale = boiling
          ? (0.42 + frac * 1.45) * (frac > 0.94 ? 1.25 : 1)
          : 0.35 + frac * 0.25;
        bubbles.setAt(i, targetX + Math.cos(ang) * rad, py, Math.sin(ang) * rad, scale, true);
      }

      const activeSteam = boiling ? 18 : lit && effectiveMin >= 3 ? 7 : 0;
      for (let i = 0; i < 18; i++) {
        if (i >= activeSteam) {
          steam.setAt(i, 0, 0, 0, 1, false);
          continue;
        }
        const frac = ((animTime * 0.75 + s.elapsed * 0.5 + i / activeSteam) % 1 + 1) % 1;
        const ang = i * 1.9 + animTime * 0.9;
        const rad = 0.06 + frac * 0.24;
        const py = surfaceY + 0.06 + frac * 0.9;
        steam.setAt(i, targetX + Math.cos(ang) * rad, py, Math.sin(ang) * rad, 0.65 + frac * 0.75, true);
      }

      const soundKey = blownOut ? 'boil_unsafe_lamp' : '';
      const soundEffect = blownOut ? 'short' : '';
      const metric = blownOut
        ? '⚠️ 危险：无陶土网且吹灭火焰横窜'
        : capped
          ? `已用灯帽盖灭 · 水温 ${tempC.toFixed(1)} ℃`
          : boiling
            ? `沸腾中 · ${tempC.toFixed(1)} ℃`
            : `加热升温中 · ${tempC.toFixed(1)} ℃`;
      const condition = (capped ? '灯帽盖灭' : blownOut ? '撤陶土网并用嘴吹' : '外焰加热')
        + ` · ${s.duration} 分钟`
        + (bulbTouchBottom ? ' · 玻璃泡碰杯底' : '');
      const conclusion = '水烧开前气泡少而小，沸腾时气泡由小变大上升破裂，温度保持在约 100 ℃；必须垫陶土网并用灯帽盖灭酒精灯。';
      return {
        metric,
        condition,
        conclusion,
        tempC,
        boiling,
        bulbTouchBottom,
        gauzePresent,
        blownOut,
        capped,
        soundKey,
        soundEffect,
        done: s.elapsed >= 3.0
      };
    }
  };
}

// 3. 3a-u1-l3 水能溶解多少物质
function dissolving({ scene }, anatomy) {
  createThermalTable(scene, 7.4, 4.6);

  const saltBeaker = createBeaker(scene, {
    radius: 0.48, height: 1.15, maxMl: 100, fillRatio: 0.5,
    liquidColor: 0x7dd3fc, liquidOpacity: 0.46, x: -1.3, y: 0, z: 0
  });
  const sodaBeaker = createBeaker(scene, {
    radius: 0.48, height: 1.15, maxMl: 100, fillRatio: 0.5,
    liquidColor: 0x7dd3fc, liquidOpacity: 0.46, x: 1.3, y: 0, z: 0
  });

  // Glass stirring rods (transparent, castShadow = false)
  const rodMat = makeGlassMat(0xe0f2fe, 0.58);
  const makeRod = (cx) => {
    const rod = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.48, 14), rodMat);
    shaft.position.y = 0.74;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), rodMat);
    tip.position.y = 0.01;
    rod.add(shaft, tip);
    rod.position.set(cx, 0.14, 0);
    rod.rotation.z = 0.11;
    disableShadows(rod);
    scene.add(rod);
    return rod;
  };
  const saltRod = makeRod(-1.3);
  const sodaRod = makeRod(1.3);

  // Undissolved white mounds resting flush on beaker innerBottomY (0.05)
  const moundMat = surface(0xf8fafc, { roughness: 0.88 });
  const makeMound = (cx) => {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      moundMat
    );
    mound.position.set(cx, 0.05, 0);
    mound.castShadow = false;
    mound.receiveShadow = true;
    scene.add(mound);
    return mound;
  };
  const saltMound = makeMound(-1.3);
  const sodaMound = makeMound(1.3);

  const swirlPool = createParticlePool(scene, 24, 0.016, 0xffffff, 0.82);

  const saltLabel = createPartLabel(scene, '食盐（50 mL 水）', [-1.3, 1.5, 0], 0.88);
  saltLabel.userData.lastText = '食盐（50 mL 水）';
  const sodaLabel = createPartLabel(scene, '小苏打（50 mL 水）', [1.3, 1.5, 0], 0.92);
  sodaLabel.userData.lastText = '小苏打（50 mL 水）';
  createPartLabel(anatomy, '等量同温水 · 逐份搅拌对比', [0, 1.85, 0], 1.15);
  createPartLabel(anatomy, '杯底剩余固体 = 超过溶解能力', [1.3, 0.35, 0.56], 1.05);

  let animTime = 0;
  return {
    point: [0, 0.65, 0],
    close: [0.35, 1.15, 3.5],
    radius: 1.35,
    shots: {
      dissolve_dump_all: { point: [0, 0.28, 0], view: [0.3, 1.18, 3.4], radius: 1.35 },
      dissolve_unequal_water: { point: [0, 0.68, 0], view: [0.25, 1.1, 3.5], radius: 1.4 }
    },
    update(s, dt) {
      animTime += dt;
      const dumpedAll = Boolean(s.dumpAll);
      const saltWaterMl = s.unequalWater ? 80 : 50;
      const sodaWaterMl = s.unequalWater ? 30 : 50;

      saltBeaker.setFill(saltWaterMl / 100);
      sodaBeaker.setFill(sodaWaterMl / 100);

      setBadgeText(saltLabel, `食盐（${saltWaterMl} mL 水）`);
      setBadgeText(sodaLabel, `小苏打（${sodaWaterMl} mL 水）`);

      const saltCap = (saltWaterMl / 50) * (s.stir ? 9 : 3);
      const sodaCap = (sodaWaterMl / 50) * (s.stir ? 2.5 : 1);

      const saltUndissolved = dumpedAll
        ? (s.scoops > 0 ? Math.max(3.2, Number((s.scoops * 0.85).toFixed(1))) : 0)
        : Number(Math.max(0, s.scoops - saltCap).toFixed(1));
      const sodaUndissolved = dumpedAll
        ? (s.scoops > 0 ? Math.max(3.6, Number((s.scoops * 0.92).toFixed(1))) : 0)
        : Number(Math.max(0, s.scoops - sodaCap).toFixed(1));

      // Stirring rods orbit safely inside inner radius (0.14 < 0.44)
      saltRod.visible = sodaRod.visible = !dumpedAll;
      if (!dumpedAll) {
        const orbit = s.stir ? animTime * 4.4 : 0;
        const r = s.stir ? 0.14 : 0.02;
        saltRod.position.set(-1.3 + Math.cos(orbit) * r, 0.14, Math.sin(orbit) * r);
        sodaRod.position.set(1.3 + Math.cos(orbit + 1.2) * r, 0.14, Math.sin(orbit + 1.2) * r);
      }

      const updateMound = (mesh, amount) => {
        mesh.visible = amount > 0.05;
        if (!mesh.visible) return;
        const f = clamp(amount / 6, 0.15, 1.25);
        mesh.scale.set(0.42 + f * 0.72, 0.25 + f * 0.85, 0.42 + f * 0.72);
      };
      updateMound(saltMound, saltUndissolved);
      updateMound(sodaMound, sodaUndissolved);

      const showSwirl = s.stir && !dumpedAll && s.scoops > 0;
      for (let i = 0; i < 24; i++) {
        if (!showSwirl) {
          swirlPool.setAt(i, 0, 0, 0, 1, false);
          continue;
        }
        const isRight = i >= 12;
        const cx = isRight ? 1.3 : -1.3;
        const waterH = (isRight ? sodaWaterMl : saltWaterMl) / 100 * 0.85;
        const ang = animTime * 4.5 + i * 0.9;
        const rad = 0.08 + (i % 4) * 0.06;
        const py = 0.08 + ((i % 6) / 6) * waterH * 0.75;
        swirlPool.setAt(i, cx + Math.cos(ang) * rad, py, Math.sin(ang) * rad, 0.85, true);
      }

      const metric = `食盐未溶 ${saltUndissolved.toFixed(1)} 份 · 小苏打未溶 ${sodaUndissolved.toFixed(1)} 份`;
      const condition = `加入 ${s.scoops} 份 · `
        + (dumpedAll ? '一次全部倒入且未搅拌' : s.stir ? '轻柔搅拌' : '静置未搅拌')
        + (s.unequalWater ? ' · 水量不等' : ' · 等量水 50 mL');
      const conclusion = '相同水量和温度下，食盐比小苏打能溶解得更多；对比时必须保证水量相同并逐份加入搅拌。';
      return { metric, condition, conclusion, saltUndissolved, sodaUndissolved, saltWaterMl, sodaWaterMl, dumpedAll };
    }
  };
}

// 4. 3a-u2-l1 空气能占据空间吗
function air_space({ scene }, anatomy) {
  createThermalTable(scene, 7.4, 4.6);

  // Transparent rectangular tank resting at y = 0
  const tankW = 2.9;
  const tankH = 1.95;
  const tankD = 1.7;
  const wallT = 0.04;
  const waterSurfaceY = 1.42;

  const tankGroup = new THREE.Group();
  scene.add(tankGroup);
  const tankGlass = makeGlassMat(0xe0f2fe, 0.22);
  box(tankGroup, tankGlass, [tankW, wallT, tankD], [0, wallT / 2, 0]);
  box(tankGroup, tankGlass, [wallT, tankH, tankD], [-tankW / 2 + wallT / 2, tankH / 2, 0]);
  box(tankGroup, tankGlass, [wallT, tankH, tankD], [tankW / 2 - wallT / 2, tankH / 2, 0]);
  box(tankGroup, tankGlass, [tankW - wallT * 2, tankH, wallT], [0, tankH / 2, -tankD / 2 + wallT / 2]);
  box(tankGroup, tankGlass, [tankW - wallT * 2, tankH, wallT], [0, tankH / 2, tankD / 2 - wallT / 2]);

  const waterFillH = waterSurfaceY - wallT;
  const tankWater = box(tankGroup, makeGlassMat(0x38bdf8, 0.42), [tankW - wallT * 2.2, waterFillH, tankD - wallT * 2.2], [0, wallT + waterFillH / 2, 0]);
  tankWater.material.depthWrite = false;
  const tankMeniscus = new THREE.Mesh(
    new THREE.PlaneGeometry(tankW - wallT * 2.2, tankD - wallT * 2.2),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  );
  tankMeniscus.rotation.x = -Math.PI / 2;
  tankMeniscus.position.y = waterSurfaceY;
  tankGroup.add(tankMeniscus);
  disableShadows(tankGroup);

  // Inverted transparent cup: local y = 0 is rim (open mouth), local y = 0.95 is closed top (inner cup bottom)
  const cupHeight = 0.95;
  const cupRadius = 0.42;
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0, 0.34, 0);
  scene.add(cupGroup);

  const cupGlass = makeGlassMat(0xf0f9ff, 0.3);
  const cupWall = new THREE.Mesh(new THREE.CylinderGeometry(cupRadius - 0.02, cupRadius, cupHeight, 36, 1, true), cupGlass);
  cupWall.position.y = cupHeight / 2;
  const cupTop = new THREE.Mesh(new THREE.CylinderGeometry(cupRadius - 0.02, cupRadius - 0.02, 0.03, 36), cupGlass);
  cupTop.position.y = cupHeight;
  const cupRim = new THREE.Mesh(
    new THREE.TorusGeometry(cupRadius, 0.015, 10, 36),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.6, depthWrite: false })
  );
  cupRim.rotation.x = Math.PI / 2;

  const cupAirGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(cupRadius - 0.04, cupRadius - 0.03, cupHeight - 0.05, 28),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false })
  );
  cupAirGlow.position.y = cupHeight / 2;

  const cupWater = new THREE.Mesh(
    new THREE.CylinderGeometry(cupRadius - 0.035, cupRadius - 0.025, 1, 28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.56, roughness: 0.15, depthWrite: false })
  );
  cupGroup.add(cupWall, cupTop, cupRim, cupAirGlow, cupWater);
  disableShadows(cupGroup);

  // Paper ball (dry beige vs wet dark blue-brown)
  const paperGroup = new THREE.Group();
  const paperMat = surface(0xf3e5ab, { roughness: 0.92 });
  const puffs = [
    [0, 0, 0, 0.11],
    [0.06, 0.03, 0.04, 0.08],
    [-0.06, 0.02, -0.03, 0.08],
    [0.02, -0.04, 0.06, 0.075],
    [-0.03, -0.03, -0.05, 0.075]
  ];
  for (const [px, py, pz, r] of puffs) {
    const m = ball(paperGroup, paperMat, r, [px, py, pz]);
    m.castShadow = false;
  }
  cupGroup.add(paperGroup);

  const escapeBubbles = createParticlePool(scene, 20, 0.03, 0xe0f2fe, 0.88);

  createPartLabel(scene, '透明水槽', [-1.05, 2.08, 0], 0.78);
  createPartLabel(scene, '杯底纸团', [0, 1.56, 0.52], 0.72);
  createPartLabel(anatomy, '空气占据杯内空间', [0, 0.95, 0.52], 1.05);

  let animTime = 0;
  return {
    point: [0, 1.02, 0],
    close: [0.55, 1.3, 3.3],
    radius: 1.02,
    shots: {
      air_tilted_cup: { point: [0, 0.82, 0], view: [0.5, 0.9, 2.35], radius: 0.72 },
      air_loose_paper: { point: [0.25, 1.22, 0], view: [0.45, 0.92, 2.35], radius: 0.74 }
    },
    update(s, dt) {
      animTime += dt;
      const cupTiltDeg = s.tilt;
      const paperDropped = Boolean(s.loosePaper);
      const rimY = 1.5 - (s.depth / 100) * 1.16; // 1.50 down to 0.34 (safe above floor 0.04 even at 35° tilt)

      cupGroup.position.set(0, rimY, 0);
      cupGroup.rotation.z = -THREE.MathUtils.degToRad(cupTiltDeg);

      const submerged = rimY < waterSurfaceY - 0.04;
      const bubblesEscaping = submerged && cupTiltDeg > 0;
      const paperWet = (bubblesEscaping && cupTiltDeg >= 10) || paperDropped;

      // Internal water height inside cup
      const baseWaterFrac = submerged ? 0.08 : 0;
      const floodFrac = bubblesEscaping ? clamp(cupTiltDeg / 30, 0, 1) * 0.78 : 0;
      const innerWaterFrac = clamp(baseWaterFrac + floodFrac, 0, 0.88);
      if (innerWaterFrac <= 0.005) {
        cupWater.visible = false;
      } else {
        const h = innerWaterFrac * cupHeight;
        cupWater.visible = true;
        cupWater.scale.y = h;
        cupWater.position.y = h / 2;
      }
      cupAirGlow.visible = !bubblesEscaping || innerWaterFrac < 0.7;

      // Paper position & wetness appearance
      if (paperDropped) {
        if (paperGroup.parent !== scene) scene.add(paperGroup);
        paperGroup.position.set(0.56, waterSurfaceY - 0.04 + Math.sin(animTime * 2.5) * 0.015, 0.14);
        paperGroup.rotation.set(0.3, animTime * 0.4, 0.2);
      } else {
        if (paperGroup.parent !== cupGroup) cupGroup.add(paperGroup);
        paperGroup.position.set(0, cupHeight - 0.16, 0);
        paperGroup.rotation.set(0, 0, 0);
      }
      paperMat.color.setHex(paperWet ? 0x3b4d5e : 0xf3e5ab);
      paperMat.roughness = paperWet ? 0.55 : 0.92;
      paperGroup.scale.setScalar(paperWet ? 0.86 : 1.0);

      // Rising bubbles from lower tilted rim
      const tiltRad = THREE.MathUtils.degToRad(cupTiltDeg);
      const lowerRimX = Math.cos(tiltRad) * cupRadius;
      const lowerRimY = rimY - Math.sin(tiltRad) * cupRadius;
      for (let i = 0; i < 20; i++) {
        if (!bubblesEscaping || lowerRimY >= waterSurfaceY - 0.05) {
          escapeBubbles.setAt(i, 0, 0, 0, 1, false);
          continue;
        }
        const frac = ((animTime * 0.95 + i / 20) % 1 + 1) % 1;
        const span = Math.max(0.1, waterSurfaceY - lowerRimY);
        const bx = lowerRimX + 0.04 + Math.sin(frac * 6 + i) * 0.06;
        const by = lowerRimY + frac * span;
        const bz = Math.cos(i * 1.7) * 0.07;
        escapeBubbles.setAt(i, bx, by, bz, 0.75 + frac * 0.55, true);
      }

      const metric = paperWet
        ? (paperDropped ? '纸团脱落并浸水变湿' : '气泡跑出进水 · 纸团变湿')
        : (submerged ? '空气占据杯内 · 纸团干燥' : '准备压入水中 · 纸团干燥');
      const condition = `压入 ${s.depth}% · 倾斜 ${cupTiltDeg}°` + (paperDropped ? ' · 纸团未塞紧' : '');
      const conclusion = '空气能占据杯内的空间，所以竖直压入水中纸团不会湿；一旦杯子倾斜漏出空气，水就会涌入把纸团弄湿。';
      return { metric, condition, conclusion, paperWet, bubblesEscaping, paperDropped, cupTiltDeg };
    }
  };
}

// 5. 3a-u2-l2 压缩空气
function compress_air({ scene }, anatomy) {
  createThermalTable(scene, 7.4, 4.6);

  const airSyringe = createSyringe(scene, { maxMl: 30, barrelLen: 2.1, radius: 0.34, x: -1.15, y: 0, z: 0 });
  const waterSyringe = createSyringe(scene, { maxMl: 30, barrelLen: 2.1, radius: 0.34, x: 1.15, y: 0, z: 0 });

  // Support stands behind syringes so barrels sit securely upright
  const standMat = surface(0x334155, { roughness: 0.5 });
  for (const cx of [-1.15, 1.15]) {
    box(scene, standMat, [0.56, 0.07, 0.52], [cx, 0.035, -0.34]);
    bar(scene, surface(0x94a3b8, { metalness: 0.5 }), 0.035, vec(cx, 0.06, -0.52), vec(cx, 1.65, -0.52));
    bar(scene, standMat, 0.024, vec(cx, 1.25, -0.52), vec(cx, 1.25, -0.34));
    const ring = part(scene, new THREE.TorusGeometry(0.355, 0.02, 10, 32), standMat, cx, 1.25, 0);
    ring.rotation.x = Math.PI / 2;
  }

  // Cyan liquid inside water syringe (always 20 mL rigid column)
  const waterBottomY = waterSyringe.chamberBottomY;
  const waterH = waterSyringe.chamberTopY(20) - waterBottomY;
  const waterColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.305, 0.305, waterH, 28),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56, roughness: 0.16, depthWrite: false })
  );
  waterColumn.position.set(1.15, waterBottomY + waterH / 2, 0);
  waterColumn.castShadow = false;
  waterColumn.renderOrder = 2;
  scene.add(waterColumn);

  // Air particle dots inside air syringe
  const airDots = createParticlePool(scene, 24, 0.032, 0x2563eb, 0.9);
  const leakPuffs = createParticlePool(scene, 10, 0.025, 0xbae6fd, 0.72);

  // Push downward arrow & elastic rebound upward arrow
  const pushArrow = createFlowArrow(scene, 0xf97316, 0.52);
  pushArrow.rotation.z = Math.PI;
  const reboundArrow = createFlowArrow(scene, 0x10b981, 0.54);

  const lockBadge = createBadgeSprite('⚠️ 水几乎不能被压缩 · 推不动', {
    bg: '#991b1b', border: '#f87171', textColor: '#ffffff', scale: 1.56
  });
  lockBadge.position.set(1.15, 3.85, 0.12);
  lockBadge.visible = false;
  scene.add(lockBadge);

  createPartLabel(scene, '空气针筒（30 mL）', [-1.15, 2.7, 0.48], 0.9);
  createPartLabel(scene, '水针筒（30 mL）', [1.15, 2.7, 0.48], 0.86);
  createPartLabel(anatomy, '空气微粒间距缩小（示意）', [-1.15, 1.15, 0.58], 1.12);
  createPartLabel(anatomy, '水微粒紧贴 · 很难再挤近', [1.15, 1.15, 0.58], 1.12);

  let currentAirMl = 20;
  let first = true;
  let animTime = 0;

  return {
    point: [0, 1.5, 0],
    close: [0.45, 1.45, 3.8],
    radius: 1.35,
    shots: {
      syringe_uncapped: { point: [-1.15, 0.2, 0], view: [0.35, 0.85, 2.05], radius: 0.62 },
      syringe_force_water: { point: [1.15, 2.15, 0], view: [0.4, 0.95, 2.45], radius: 0.9 }
    },
    restart() { first = true; },
    update(s, dt) {
      animTime += dt;
      const capped = !s.uncapped;
      const waterForced = Boolean(s.forceWater);

      airSyringe.setCapped(capped);
      waterSyringe.setCapped(true);

      let targetAirMl = 20;
      if (!capped) {
        targetAirMl = Math.max(0, Number((20 - s.push * 0.25).toFixed(1)));
      } else if (!waterForced && s.medium === 'air') {
        targetAirMl = Number((20 - (s.push / 100) * 12).toFixed(1));
      }
      const waterMl = 20;

      currentAirMl = (first || dt === 0) ? targetAirMl : damp(currentAirMl, targetAirMl, 10, dt);
      first = false;

      const airPlungerY = airSyringe.setVolume(currentAirMl);
      const waterPlungerY = waterSyringe.setVolume(waterMl);
      const airMl = Number(currentAirMl.toFixed(1));

      // Distribute 24 air particles uniformly along current compressed air column
      const chamberBot = airSyringe.chamberBottomY + 0.04;
      const chamberTop = airSyringe.chamberTopY(currentAirMl) - 0.04;
      const span = Math.max(0.06, chamberTop - chamberBot);
      const showDots = currentAirMl > 0.6;
      for (let i = 0; i < 24; i++) {
        const layer = Math.floor(i / 4);
        const slot = i % 4;
        const py = chamberBot + ((layer + 0.5) / 6) * span;
        const ang = slot * (Math.PI / 2) + layer * 0.55;
        const rad = 0.14;
        airDots.setAt(i, -1.15 + Math.cos(ang) * rad, py, Math.sin(ang) * rad, 1, showDots);
      }

      // Leak puffs at open nozzle if uncapped & pushing
      const leaking = !capped && s.push > 0;
      for (let i = 0; i < 10; i++) {
        if (!leaking) {
          leakPuffs.setAt(i, 0, 0, 0, 1, false);
          continue;
        }
        const frac = ((animTime * 1.4 + i / 10) % 1 + 1) % 1;
        const ang = i * 1.3;
        leakPuffs.setAt(i, -1.15 + Math.cos(ang) * frac * 0.25, 0.08 - frac * 0.04, Math.sin(ang) * frac * 0.25, 0.7 + frac * 0.6, true);
      }

      const pushingWater = waterForced || s.medium === 'water';
      const activeTopY = pushingWater ? waterPlungerY + 2.18 : airPlungerY + 2.18;
      const activeX = pushingWater ? 1.15 : -1.15;
      pushArrow.visible = s.push > 0;
      const shake = waterForced ? Math.sin(animTime * 28) * 0.02 : 0;
      pushArrow.position.set(activeX + shake, activeTopY + 0.58, 0);

      const reboundForce = capped && !waterForced && s.medium === 'air' && s.push > 0
        ? Number((s.push / 10).toFixed(1))
        : 0;
      reboundArrow.visible = reboundForce > 0;
      reboundArrow.position.set(-1.15 + 0.45, airPlungerY + 1.55 + Math.sin(animTime * 5) * 0.04, 0);

      lockBadge.visible = waterForced || (s.medium === 'water' && s.push >= 60);

      const metric = `空气 ${airMl.toFixed(1)} mL · 水 ${waterMl.toFixed(1)} mL`
        + (reboundForce > 0 ? ' · 有回弹力' : '');
      const condition = (capped ? '已堵紧出口' : '空气针筒未堵帽')
        + ` · ${pushingWater ? '推压水针筒' : '推压空气针筒'} ${s.push}%`;
      const conclusion = '堵住针筒口时，空气容易被压缩并且松手会弹回；水几乎不能被压缩，一定要做好两组对比。';
      return { metric, condition, conclusion, airMl, waterMl, capped, reboundForce, waterForced };
    }
  };
}

// 6. 3a-u2-l3 热气球（热空气与冷空气）
function hot_cold_air({ scene }, anatomy) {
  createThermalTable(scene, 7.6, 5.0);

  const lamp = createAlcoholLamp(scene, { x: 0, y: 0, z: 0 });

  // Protective 3-legged stand with upper support ring & heat-shield cylinder
  const standGroup = new THREE.Group();
  scene.add(standGroup);
  const ironMat = surface(0x334155, { roughness: 0.48, metalness: 0.42 });
  const ringY = 0.94;
  const ringRadius = 0.54;
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + Math.PI / 6;
    const fx = Math.cos(a) * 0.62;
    const fz = Math.sin(a) * 0.62;
    const tx = Math.cos(a) * ringRadius;
    const tz = Math.sin(a) * ringRadius;
    bar(standGroup, ironMat, 0.026, vec(fx, 0, fz), vec(tx, ringY, tz));
    part(standGroup, new THREE.CylinderGeometry(0.055, 0.06, 0.04, 14), ironMat, fx, 0.02, fz);
  }
  const supportRing = part(standGroup, new THREE.TorusGeometry(ringRadius, 0.025, 10, 36), ironMat, 0, ringY, 0);
  supportRing.rotation.x = Math.PI / 2;

  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.46, 28, 1, true),
    makeGlassMat(0xcbd5e1, 0.25)
  );
  shield.position.y = 0.48;
  shield.castShadow = false;
  standGroup.add(shield);

  // Translucent hot-air balloon canopy (Lathe profile)
  const balloonGroup = new THREE.Group();
  balloonGroup.position.set(0, ringY + 0.02, 0);
  scene.add(balloonGroup);

  const profile = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.58, 0.28),
    new THREE.Vector2(0.76, 0.68),
    new THREE.Vector2(0.79, 1.08),
    new THREE.Vector2(0.62, 1.42),
    new THREE.Vector2(0.3, 1.62),
    new THREE.Vector2(0.17, 1.66)
  ];
  const bagMat = new THREE.MeshPhysicalMaterial({
    color: 0xfed7aa,
    emissive: 0xf97316,
    emissiveIntensity: 0.08,
    transparent: true,
    opacity: 0.48,
    roughness: 0.35,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const canopy = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), bagMat);
  canopy.castShadow = false;
  canopy.renderOrder = 4;
  const mouthRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.02, 10, 36),
    surface(0x2563eb, { roughness: 0.45 })
  );
  mouthRing.rotation.x = Math.PI / 2;
  mouthRing.castShadow = false;

  const topCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    bagMat
  );
  topCap.position.y = 1.63;
  topCap.scale.y = 0.4;
  topCap.castShadow = false;

  const ventRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.022, 10, 28),
    ink(0x991b1b)
  );
  ventRing.rotation.x = Math.PI / 2;
  ventRing.position.y = 1.66;
  ventRing.castShadow = false;
  const ventHoleDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.17, 24),
    ink(0x0f172a)
  );
  ventHoleDisc.rotation.x = -Math.PI / 2;
  ventHoleDisc.position.y = 1.655;
  ventHoleDisc.castShadow = false;

  balloonGroup.add(canopy, mouthRing, topCap, ventRing, ventHoleDisc);

  const warmArrows = Array.from({ length: 4 }, () => createFlowArrow(scene, 0xf97316, 0.44));
  const coldArrows = Array.from({ length: 4 }, () => {
    const a = createFlowArrow(scene, 0x38bdf8, 0.38);
    a.rotation.z = Math.PI;
    return a;
  });

  const bagLabel = createPartLabel(scene, '热气球袋', [0, 3.05, 0], 0.8);
  createPartLabel(scene, '防护架与热源', [1.18, 0.56, 0], 0.88);
  createPartLabel(anatomy, '热空气上升', [0.85, 1.85, 0.2], 0.85);
  createPartLabel(anatomy, '周围冷空气补充', [-1.05, 1.05, 0.2], 0.92);

  let currentAlt = 0;
  let first = true;
  let animTime = 0;

  return {
    point: [0, 1.65, 0],
    close: [0.55, 1.65, 4.35],
    radius: 1.32,
    shots: {
      balloon_top_hole: {
        point: () => vec(0, balloonGroup.position.y + 1.52, 0),
        view: [0.4, 0.95, 2.3],
        radius: 0.65
      },
      balloon_no_heat: {
        point: [0, 0.55, 0],
        view: [0.45, 0.95, 2.35],
        radius: 0.72
      }
    },
    restart() { first = true; },
    update(s, dt) {
      animTime += dt;
      const topHole = Boolean(s.topHole);
      const heated = Boolean(!s.noHeat && s.heat > 0);

      lamp.setState({ lit: heated, capped: false, blownOut: false, time: animTime });

      const bagTempC = Number((24 + (heated ? (s.heat / 100) * (topHole ? 16 : 42) : 0)).toFixed(1));
      const targetAlt = (s.release && heated && s.heat > 30 && !topHole)
        ? Number((0.25 + ((s.heat - 30) / 70) * 1.4).toFixed(2))
        : 0;

      currentAlt = (first || dt === 0) ? targetAlt : damp(currentAlt, targetAlt, 6, dt);
      first = false;
      const altitude = Number(currentAlt.toFixed(2));

      balloonGroup.position.y = ringY + 0.02 + currentAlt + (altitude > 0.05 ? Math.sin(animTime * 2.2) * 0.035 : 0);

      const inflate = heated ? (topHole ? 0.36 : clamp(s.heat / 80, 0.25, 1.08)) : 0;
      const scaleXZ = heated ? 0.84 + inflate * 0.2 : 0.86;
      const scaleY = heated ? 0.76 + inflate * 0.26 : 0.38;
      balloonGroup.scale.set(scaleXZ, scaleY, scaleXZ);
      bagMat.emissiveIntensity = heated ? (topHole ? 0.06 : 0.14 * inflate) : 0.01;
      bagMat.color.setHex(heated ? 0xfed7aa : 0xe2e8f0);

      topCap.visible = !topHole;
      ventRing.visible = ventHoleDisc.visible = topHole;

      // Rising warm orange arrows inside (or escaping straight out top when topHole)
      const baseBalY = balloonGroup.position.y;
      const bagTopY = baseBalY + 1.66 * scaleY;
      warmArrows.forEach((arrow, i) => {
        arrow.visible = heated;
        if (!heated) return;
        const frac = ((animTime * 0.85 + i / 4) % 1 + 1) % 1;
        const ang = i * (Math.PI / 2) + 0.4;
        if (topHole && i < 2) {
          arrow.position.set(Math.cos(ang) * 0.06, bagTopY - 0.15 + frac * 0.9, Math.sin(ang) * 0.06);
        } else {
          const rad = (topHole ? 0.1 : 0.22) * (1 - frac * 0.4);
          arrow.position.set(Math.cos(ang) * rad, baseBalY + 0.1 + frac * (1.25 * scaleY), Math.sin(ang) * rad);
        }
      });

      coldArrows.forEach((arrow, i) => {
        arrow.visible = heated && !topHole;
        if (!arrow.visible) return;
        const frac = ((animTime * 0.75 + i / 4) % 1 + 1) % 1;
        const ang = i * (Math.PI / 2) + 0.8;
        const rad = 0.72 - frac * 0.14;
        arrow.position.set(Math.cos(ang) * rad, ringY + 0.65 - frac * 0.48, Math.sin(ang) * rad);
      });

      bagLabel.position.set(0, bagTopY + 0.28, 0);

      const metric = altitude > 0
        ? `升空高度 ${altitude.toFixed(2)} m · 袋内 ${bagTempC.toFixed(1)} ℃`
        : topHole
          ? `顶部开孔漏气 · 无法升空`
          : !heated
            ? `未加热 · 袋体瘪落`
            : `扶住加热中 · 袋内 ${bagTempC.toFixed(1)} ℃`;
      const condition = (heated ? `热源强度 ${s.heat}%` : '未点燃热源')
        + ` · ${s.release ? '松手放飞' : '扶住加热'}`
        + (topHole ? ' · 袋顶开孔' : '');
      const conclusion = '底部加热使袋内空气变热变轻向上升，托起气球升空；顶部开孔或没加热都升不起来。';
      return { metric, condition, conclusion, altitude, bagTempC, topHole, heated };
    }
  };
}

export const WATER_AIR_BUILDERS = {
  evaporation,
  boiling,
  dissolving,
  air_space,
  compress_air,
  hot_cold_air
};
