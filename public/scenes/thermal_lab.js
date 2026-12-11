import { createStudioLessonScene } from './studio_scene.js';
import { WATER_AIR_BUILDERS, WATER_AIR_VIEWS } from './thermal_water_air.js';
import { HEAT_CHEM_BUILDERS, HEAT_CHEM_VIEWS } from './thermal_heat_chem.js';

const BUILDERS = { ...WATER_AIR_BUILDERS, ...HEAT_CHEM_BUILDERS };
const VIEWS = { ...WATER_AIR_VIEWS, ...HEAT_CHEM_VIEWS };

export function createScene(container, callbacks = {}) {
  const mode = BUILDERS[callbacks.mode] ? callbacks.mode : 'boiling';
  const view = VIEWS[mode] || { cameraPos: [2.6, 3.2, 6.8], targetPos: [0, 0.9, 0] };
  return createStudioLessonScene(
    container,
    callbacks,
    mode,
    { lighting: 'daylight', ...view, maxDistance: 15 },
    BUILDERS[mode]
  );
}
