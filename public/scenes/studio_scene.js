import * as THREE from 'three';
import { STUDIO_MODES, SCALE_NOTICE } from '../data/studio_lessons.js';
import { createExperimentStudio, createFaultVisuals, createBadgeSprite } from './scene_utils.js';

const up = new THREE.Vector3(0, 1, 0);
const { clamp } = THREE.MathUtils;
export const vec = (x, y, z) => new THREE.Vector3(x, y, z);
export const surface = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.64, ...extra });
export const ink = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

export function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function box(parent, material, size, position) {
  return part(parent, new THREE.BoxGeometry(...size), material, ...position);
}

export function ball(parent, material, radius, position) {
  return part(parent, new THREE.SphereGeometry(radius, 32, 20), material, ...position);
}

export function bar(parent, material, radius, from, to) {
  const mesh = part(parent, new THREE.CylinderGeometry(radius, radius, 1, 12), material);
  placeBar(mesh, from, to);
  return mesh;
}

export function placeBar(mesh, from, to) {
  const delta = to.clone().sub(from);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.scale.y = Math.max(delta.length(), 0.0001);
  if (delta.lengthSq() > 0) mesh.quaternion.setFromUnitVectors(up, delta.normalize());
}

export function label(parent, text, position, scale = 0.95, dark = false, fontSize) {
  const badge = createBadgeSprite(text, { scale, fontSize, bg: dark ? '#172438' : '#f2f8ff', border: '#5695bf', textColor: dark ? '#f8fafc' : '#163452' });
  badge.position.set(...position);
  parent.add(badge);
  return badge;
}

export function createStudioLessonScene(container, callbacks, mode, view, build) {
  const lesson = STUDIO_MODES[mode];
  const rig = createExperimentStudio(container, { ...view, initialView: callbacks.initialView });
  const { scene } = rig;
  const anatomy = new THREE.Group();
  anatomy.visible = Boolean(callbacks.anatomy);
  scene.add(anatomy);
  const model = build(rig, anatomy);
  const shots = Object.fromEntries(lesson.faults.map(([id, label]) => [id, {
    point: model.point, view: model.close, radius: model.radius ?? 0.34, label,
    ...model.shots?.[id]
  }]));
  const visuals = createFaultVisuals(rig, shots, callbacks.onFaultViewChange);
  const state = { ...lesson.baseline, engine: lesson.engine, mode, faultType: 'none',
    elapsed: 0, running: false, paused: false,
    scaleNotice: typeof lesson.scaleNotice === 'string' ? lesson.scaleNotice : (lesson.scaleNotice ? SCALE_NOTICE : '') };
  let settings = { ...lesson.baseline };
  let outcome;
  let previousTime;
  let emission = 0;
  let pendingRecord = false;
  let lastSoundKey = '';

  function getState() { return { ...state, ...outcome }; }
  function recordCurrent() {
    const { condition, metric, conclusion } = outcome;
    const row = { condition, observation: metric, conclusion };
    callbacks.onRecordExperiment?.(row);
    return row;
  }
  function update(dt) {
    const active = state.running && !state.paused;
    if (active) state.elapsed += dt;
    outcome = model.update(state, state.paused ? 0 : dt);
    if (outcome?.soundKey && outcome.soundKey !== lastSoundKey) {
      lastSoundKey = outcome.soundKey;
      callbacks.onSound?.(outcome.soundEffect || 'short');
    } else if (!outcome?.soundKey) {
      lastSoundKey = '';
    }
    if (active && outcome.done) {
      state.running = false;
      if (pendingRecord && callbacks.canManipulate?.() !== false) recordCurrent();
      pendingRecord = false;
    }
  }
  function emit() { callbacks.onStateChange?.(getState()); }
  function applyControl(cmd = {}) {
    const before = state.faultType;
    const next = lesson.faults.find(([id]) => id === cmd.faultType);
    const cleared = cmd.reset || cmd.resetFault;
    const activeFault = next || (!cleared && lesson.faults.find(([id]) => id === before));
    const faultSettings = activeFault?.[3] || {};
    let restartOnSetting = false;
    if (cmd.reset) settings = { ...lesson.baseline };
    for (const [key, , low, high, step] of lesson.controls) {
      if (!Object.hasOwn(cmd, key)) continue;
      const value = cmd[key];
      if (typeof low === 'object') {
        if (!['boolean', 'number', 'string'].includes(typeof value) || !Object.hasOwn(low, value)) continue;
        settings[key] = typeof lesson.baseline[key] === 'boolean' ? String(value) === 'true'
          : typeof lesson.baseline[key] === 'number' ? Number(value) : String(value);
      } else if (typeof value === 'number' && Number.isFinite(value)) {
        settings[key] = low + Math.round((clamp(value, low, high) - low) / step) * step;
      } else continue;
      restartOnSetting ||= Boolean(lesson.run || key === 'season' || key === 'hypothesis');
    }
    const repair = Boolean(before !== 'none' && cleared && cmd.revealVisuals);
    if (next || cleared) {
      for (const [, , , patch] of lesson.faults) {
        for (const key of Object.keys(patch)) if (!(key in settings)) delete state[key];
      }
    }
    Object.assign(state, settings, faultSettings, { faultType: activeFault?.[0] || 'none' });
    if (cmd.restart || cmd.reset || cmd.resetFault || next || restartOnSetting || cmd.start) {
      model.restart?.();
      const run = Boolean(lesson.run && (cmd.start || next?.[3].start || repair));
      Object.assign(state, { elapsed: callbacks.preview && run ? 1.65 : 0, running: run, paused: false });
      pendingRecord = run && cmd.record !== false && !repair;
    }
    if (typeof cmd.paused === 'boolean') state.paused = cmd.paused;
    update(0);
    if (cmd.record) recordCurrent();
    visuals.apply(cmd, before, state.faultType);
    emit();
    return getState();
  }

  update(0);
  rig.start((now) => {
    const dt = previousTime === undefined ? 0 : clamp((now - previousTime) / 1000, 0, 0.065);
    previousTime = now;
    update(dt);
    visuals.update(now);
    if (now - emission > 115) {
      emission = now;
      emit();
    }
  });

  const focusAnatomy = () => {
    const point = typeof model.point === 'function' ? model.point().toArray() : model.point;
    return rig.focusCamera(point.map((n, axis) => n + model.close[axis]), point);
  };

  return {
    getState, applyControl, recordCurrent, captureSnapshot: () => rig.captureSnapshot(state.scaleNotice), getCameraView: rig.getCameraView,
    focusFault: visuals.focusFault, resetCamera: visuals.resetCamera, focusAnatomy, focusChallenge: focusAnatomy,
    setAnatomyVisible(visible) { anatomy.visible = visible; },
    dispose() { model.dispose?.(); visuals.dispose(); rig.dispose(); }
  };
}
