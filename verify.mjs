import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  CORE_CONCEPTS,
  CROSS_CONCEPTS,
  GRADE_BANDS,
  TEXTBOOK_EDITION,
  TEXTBOOK_VOLUMES,
  getCoreConceptById,
  getCrossConceptByName,
  getLessonLocationById,
  createCustomLesson,
  getFallbackDirections
} from './public/data/textbook_2022.js';
import {
  SANDBOX_SYSTEM_PROMPT,
  SOLAR_SYSTEM_SANDBOX_HTML,
  getSolarSandboxHtml,
  buildSandboxUserPrompt,
  injectSandboxErrorBridge,
  extractHtmlFromResponse
} from './public/data/sandbox_presets.js';
import { buildLessonMarkdown } from './public/data/export_md.js';
import { buildLessonHtml, buildStudentWorksheetHtml } from './public/data/export_lesson_html.js';
import { encodeClassroomQr } from './public/data/classroom_qr.js';
import { makeQuiz, quizNotes } from './public/data/family_quiz.js';
import { buildLessonNotes } from './public/data/lesson_plan.js';
import { AGENT_DEMO_PROMPTS, getDefaultPlaybookForLesson, planLessonWithAgent, classifyHomeIntent, decideHomeRoute } from './public/data/agent_planner.js';
import { STUDIO_LESSONS } from './public/data/studio_lessons.js';
import { withTimeout } from './public/data/request_timeout.js';
import { FEATURED_TEMPLATES } from './public/data/template_covers.js';
import { FAULTS, FAULT_CASES, REFLECTION_CASES, findFaultCommand, judgeFaultGuess, faultRepairCommand } from './public/data/fault_inquiry.js';
import {
  advancePendulumCounter, circuitSupply, firstObstructedCard, gaugeIndication,
  inclineSample, OPTICS_FAULT_SETTINGS, pendulumFaultParameters
} from './public/scenes/fault_physics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REMOVED_IDS = `
1a-u1-l1 1a-u1-l2 1a-u1-l3 1a-u2-l1 1a-u2-l2 1a-u2-l3
1b-u1-l1 1b-u1-l3 1b-u2-l1 1b-u2-l2 1b-u2-l3
2a-u1-l1 2a-u1-l2 2a-u2-l1 2a-u2-l2 2a-u2-l3
2b-u2-l1 2b-u2-l2 2b-u2-l3
3a-u3-l1 3a-u3-l3
3b-u2-l1 3b-u2-l2 3b-u2-l3 3b-u3-l3
4a-u2-l2
4b-u1-l1 4b-u1-l2 4b-u1-l3 4b-u3-l1 4b-u3-l2
5a-u1-l1 5a-u2-l1 5a-u3-l1
5b-u1-l1 5b-u1-l2 5b-u1-l3 5b-u3-l1 5b-u3-l2 5b-u3-l3
6a-u1-l3 6a-u3-l1 6a-u4-l3
6b-u1-l1 6b-u2-l1 6b-u2-l2 6b-u2-l3 6b-u4-l1
`.trim().split(/\s+/);

const ENGINE_LESSONS = {
  pendulum: ['5a-u3-l2', '5a-u3-l3', '5a-u3-l4'],
  circuit: ['4b-u2-l1', '4b-u2-l2', '4b-u2-l3', '4b-u2-l4', '6a-u4-l1', '6a-u4-l2'],
  earth: ['5a-u2-l2', '6a-u2-l1', '5a-u2-l3', '6a-u2-l2', '6a-u2-l3'],
  optics: ['5a-u1-l2', '5a-u1-l3', '3b-u3-l1', '2a-u1-l3', '6a-u1-l1'],
  mechanics: ['6a-u3-l2', '6a-u3-l3', '4a-u3-l1', '4a-u3-l2', '3b-u1-l3', '1b-u1-l2', '3b-u1-l1', '3b-u1-l2', '4a-u3-l3'],
  magnet_sound: ['2b-u1-l1', '2b-u1-l2', '2b-u1-l3', '4a-u1-l1', '4a-u1-l2', '4a-u1-l3'],
  thermal_lab: ['3a-u1-l1', '3a-u1-l2', '3a-u1-l3', '3a-u2-l1', '3a-u2-l2', '3a-u2-l3', '3a-u3-l2', '5b-u4-l1', '5b-u4-l2', '5b-u4-l3', '6b-u4-l2', '6b-u4-l3'],
  buoyancy_structure: ['5b-u2-l1', '5b-u2-l2', '5b-u2-l3', '6b-u1-l2', '6b-u1-l3'],
  life_micro: ['4a-u2-l1', '4a-u2-l3', '5a-u4-l1', '5a-u4-l2', '6a-u1-l2', '4b-u3-l3'],
  solar_sandbox: ['6b-u3-l1', '6b-u3-l2', '6b-u3-l3', '3b-u3-l2']
};

const SCENES = Object.keys(ENGINE_LESSONS).filter((engine) => engine !== 'solar_sandbox');
const INQUIRY_PRESETS = {
  '3b-u1-l3': 'cart', '3b-u3-l1': 'shadow', '4a-u3-l1': 'cart', '4a-u3-l2': 'inclined_plane',
  '5a-u1-l2': 'straight', '5a-u1-l3': 'reflect', '6a-u3-l2': 'inclined_plane', '6a-u3-l3': 'lever'
};

async function testCurriculumData() {
  assert.deepEqual(CORE_CONCEPTS.map((concept) => concept.id), Array.from({ length: 13 }, (_, i) => i + 1));
  assert.deepEqual(CROSS_CONCEPTS.map((concept) => concept.name), ['物质与能量', '结构与功能', '系统与模型', '稳定与变化']);
  assert.deepEqual(Object.keys(GRADE_BANDS), ['1-2', '3-4', '5-6']);
  assert.equal(TEXTBOOK_EDITION.shortName, '教科版');
  assert.equal(TEXTBOOK_VOLUMES.length, 11);
  const units = TEXTBOOK_VOLUMES.flatMap((volume) => {
    assert.ok(volume.units.length, volume.id + ' 为空册');
    return volume.units;
  });
  const lessons = units.flatMap((unit) => {
    assert.ok(unit.lessons.length, unit.id + ' 为空单元');
    return unit.lessons;
  });
  assert.equal(units.length, 26);
  assert.equal(new Set(REMOVED_IDS).size, 48);
  assert.equal(lessons.length, 109 - REMOVED_IDS.length);
  assert.equal(new Set(lessons.map(({ id }) => id)).size, lessons.length);
  const curriculumCode = await fs.readFile(path.join(__dirname, 'public/data/textbook_2022.js'), 'utf8');
  for (const id of REMOVED_IDS) {
    assert.equal(getLessonLocationById(id), null, id + ' 必须删除');
    assert.ok(!curriculumCode.includes("'" + id + "'"), id + ' 仍留在课表源码');
  }

  const builtIn = new Map(Object.entries(ENGINE_LESSONS).flatMap(([engine, ids]) => ids.map((id) => [id, engine])));
  for (const lesson of lessons) {
    const location = getLessonLocationById(lesson.id);
    assert.equal(location.lesson, lesson);
    assert.ok(lesson.equipmentList.length && lesson.equipmentList.every((item) => typeof item === 'string' && item.trim()));
    assert.ok(lesson.interactionBlueprint.trim());
    assert.equal(lesson.presetEngine, builtIn.get(lesson.id));
    const coreConcept = getCoreConceptById(lesson.coreConceptId);
    assert.equal(coreConcept.id, lesson.coreConceptId);
    const gradeBand = GRADE_BANDS[location.volume.gradeBand];
    const directions = getFallbackDirections(lesson, coreConcept, gradeBand);
    assert.deepEqual(directions.map((dir) => dir.id), ['A', 'B', 'C']);
    assert.ok(directions.every((dir) => dir.engineType === lesson.presetEngine));
    if (INQUIRY_PRESETS[lesson.id]) {
      assert.ok(directions.every((dir) => dir.initialPreset.mode === INQUIRY_PRESETS[lesson.id]), lesson.id);
    }
    const notes = quizNotes(lesson, directions[0]);
    assert.equal(notes.length, 2, lesson.id);
    const quiz = await makeQuiz({ lesson, coreConcept }, notes, []);
    const retry = await makeQuiz({ lesson, coreConcept }, notes, quiz.batch, async () => ({ questions: [] }));
    assert.notDeepEqual(quiz.batch.map(q => q.kind), retry.batch.map(q => q.kind));
    for (const { batch, source } of [quiz, retry]) {
      assert.equal(source, '教材题库');
      assert.equal(new Set(batch.map(q => q.kind)).size, 5);
      assert.equal(batch.length, 5);
      for (const q of batch) {
        assert.ok(q.question && q.explanation && q.options[q.answer] && q.note <= notes.length, lesson.id);
        assert.equal(q.options.length, 4, lesson.id);
        assert.equal(new Set(q.options).size, 4, lesson.id);
      }
    }
    const prompt = buildSandboxUserPrompt({ lesson, coreConcept, gradeBand, direction: directions[0] });
    assert.ok(prompt.includes(lesson.interactionBlueprint));
    assert.ok(prompt.includes(lesson.equipmentList.join('、')));
  }
  assert.equal(builtIn.size, 61);
  assert.equal(Object.keys(STUDIO_LESSONS).length, 40);
  for (const [id, studio] of Object.entries(STUDIO_LESSONS)) {
    const { lesson } = getLessonLocationById(id);
    assert.equal(studio.engine, lesson.presetEngine);
    const directions = getFallbackDirections(lesson, getCoreConceptById(lesson.coreConceptId));
    assert.ok(directions.every((dir) => dir.initialPreset.mode === studio.mode), id);
    assert.equal(directions[2].initialPreset.inquiryMode, 'mystery', id);
    const plan = await planLessonWithAgent('备课《' + lesson.title + '》');
    assert.equal(plan.playbook.lessonId, id);
    const [baseline, trial, mystery, repair] = plan.playbook.acts;
    assert.deepEqual(plan.playbook.acts.map((act) => act.inquiryMode), ['standard','trial','mystery','standard']);
    assert.ok(baseline.control.mode === studio.mode && repair.control.resetFault && repair.repairDemo);
    assert.notEqual(trial.faultType, mystery.faultType);
    for (const id of [trial.faultType, mystery.faultType]) assert.ok(studio.faults.some(([fault]) => fault === id));
  }
  assert.ok([...builtIn.keys()].every((id) => getLessonLocationById(id)));
  assert.equal(createCustomLesson('探究纸桥承重能力', 13, '5-6').lesson.coreConceptId, 13);
  console.log('✔ 精确删除 48 节，保留 11 册 / 26 单元 / 61 课，且全部 61 课映射到十大内置引擎');
}

async function testJavaScriptSyntax(dir = __dirname) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory() && !['.git', 'node_modules'].includes(entry.name)) {
      await testJavaScriptSyntax(file);
    } else if (entry.isFile() && /\.m?js$/.test(entry.name)) {
      const check = spawnSync(process.execPath, ['--check', file], { cwd: __dirname, encoding: 'utf8' });
      assert.equal(check.status, 0, check.stderr || file);
    }
  }
}

async function testTemplateGallery() {
  const ids = ['5a-u3-l3', '4b-u2-l2', '5a-u1-l3', '6a-u3-l2', '5a-u1-l2', '4b-u2-l4', '4a-u3-l1', '6a-u3-l3', '5a-u2-l2', '6b-u3-l1', '3b-u3-l1', '6b-u3-l3', '6a-u4-l2', '6a-u2-l2', '6a-u1-l1', '3a-u1-l2', '5b-u4-l1', '6b-u4-l2', '2b-u1-l2', '4a-u1-l1', '4a-u1-l3', '5b-u2-l2', '6b-u1-l3', '6a-u1-l2'];
  assert.deepEqual(FEATURED_TEMPLATES.map(({ id }) => id), ids);
  assert.equal(FEATURED_TEMPLATES.filter(({ flagship }) => flagship).length, 17);
  const engines = new Set();
  let coverBytes = 0;
  for (const { id, detail, category, badge } of FEATURED_TEMPLATES) {
    const { lesson } = getLessonLocationById(id);
    assert.ok(detail && badge && ['forces', 'light', 'space', 'thermal', 'magnet-sound', 'engineering-life'].includes(category));
    assert.notEqual(lesson.presetEngine, 'ai_sandbox');
    engines.add(lesson.presetEngine);
    const cover = await fs.readFile(path.join(__dirname, 'public/assets/covers', `${id}.webp`));
    assert.equal(cover.toString('ascii', 0, 4), 'RIFF');
    assert.equal(cover.toString('ascii', 8, 12), 'WEBP');
    assert.equal(cover.readUInt32LE(4) + 8, cover.length);
    coverBytes += cover.length;
  }
  assert.deepEqual([...engines].sort(), Object.keys(ENGINE_LESSONS).sort());
  assert.ok(coverBytes < 640 * 1024, '24 张首页封面应合计小于 640 KB');
  const html = await fs.readFile(path.join(__dirname, 'public/index.html'), 'utf8');
  for (const id of ['appSidebar', 'templateGallery', 'templateFilters', 'templateGrid', 'textbookCatalog', 'agentFloatingBar', 'agentGoalInput', 'agentRunPanel']) {
    assert.ok(html.includes(`id="${id}"`), `工作台缺少 ${id}`);
  }
  assert.match(html, /<textarea id="agentGoalInput"/);
  assert.equal((html.match(/data-agent-demo=/g) || []).length, 5);
  console.log('✔ 实验广场24 张本地封面、十类内置引擎、筛选分类与首页 AI 入口校验通过');
}

async function testThreeScenesContract() {
  const read = (file) => fs.readFile(path.join(__dirname, 'public', file), 'utf8');
  const app = await read('app.js');
  assert.doesNotMatch(app + await read('data/agent_planner.js') + await read('data/family_quiz.js'), /AbortSignal\.(timeout|any)\s*\(/);
  const html = await read('index.html');
  assert.ok(!html.includes('editionSelect') && html.includes('builtInOnly') && html.includes('blueprintCard'));
  assert.deepEqual(Array.from(html.matchAll(/data-inquiry-mode="(.*?)"/g), ([, mode]) => mode), ['standard', 'trial', 'mystery']);
  assert.match(html, /"three": "\.\/vendor\/three-r160\/three\.module\.min\.js"/);
  const sceneUtils = await read('scenes/scene_utils.js');
  assert.ok(sceneUtils.includes('Raycaster'));
  for (const name of ['focusCamera', 'createBadgeSprite', 'createPulseRing', 'createExperimentStudio', 'createLabTable', 'createHighlightMarker', 'formatHudMetrics']) {
    assert.match(sceneUtils, new RegExp('export function ' + name + '\\('));
  }
  assert.ok(Number(sceneUtils.match(/minDistance = ([\d.]+)/)?.[1]) <= 1.2);
  assert.match(sceneUtils, /controls\.addEventListener\('start', cancel\)/);
  assert.match(sceneUtils, /resetCamera\(animate = true\)/);
  assert.match(sceneUtils, /preserveDrawingBuffer: true/);
  assert.match(html, /id="faultCameraBtn"/);
  assert.doesNotMatch(html, /id="backToStep2Btn"/);
  for (const id of ['boardInk', 'boardInkBtn', 'boardKeyHint', 'boardActBanner', 'pinActBannerBtn']) {
    assert.ok(html.includes(`id="${id}"`), `白板缺少 ${id}`);
  }
  assert.doesNotMatch(await read('style.css'), /\.inquiry-modes\s+\[aria-pressed="true"\]\)::after/);
  assert.match(app, /🔍 可双向试错/);
  assert.doesNotMatch(app, /lesson-card-foot/);
  assert.match(html, /<details class="anchor-details">/);
  assert.match(html, /id="directWhiteboardBtn"/);
  for (const id of ['lessonEmbedBtn', 'stageEmbedBtn', 'whiteboardFullscreenBtn', 'toggleDockBtn', 'pptExportModal', 'downloadPptxBtn', 'pptEmbedUrl',
    'toggleTraceBtn', 'traceExpandable', 'traceSummaryText', 'traceVerifiedBadge', 'stageHelpBtn', 'stageHelpPopover', 'changeLesson', 'captureSceneBtn', 'qrDirectOpen']) {
    assert.ok(html.includes(`id="${id}"`), `页面缺少 ${id}`);
  }
  assert.match(html, /style\.css\?v=studio-clean-v2/);
  assert.match(html, /app\.js\?v=studio-clean-v2/);
  assert.doesNotMatch(app, /3D 直接交互提示/);
  assert.match(app, /new URLSearchParams\(location\.search\)/);
  assert.match(app, /navigator\.clipboard\.writeText/);
  assert.match(app, /document\.execCommand\('copy'\)/);
  assert.match(app, /document\.addEventListener\('fullscreenchange'/);
  assert.match(app, /window\.dispatchEvent\(new Event\('resize'\)\)/);
  assert.doesNotMatch(app, /from '\.\/scenes\//, '场景必须在进入实验台后才加载');
  const lightingByScene = { pendulum: 'daylight', mechanics: 'daylight', thermal_lab: 'daylight', magnet_sound: 'daylight', buoyancy_structure: 'daylight', life_micro: 'daylight', circuit: 'darklab', optics: 'darklab', earth: 'space' };
  const studioScene = await read('scenes/studio_scene.js');
  for (const method of ['createExperimentStudio', 'createFaultVisuals', 'getState', 'applyControl', 'resetCamera', 'dispose',
    'recordCurrent', 'setAnatomyVisible', 'focusAnatomy', 'focusChallenge', 'focusFault', 'captureSnapshot']) {
    assert.ok(studioScene.includes(method), 'studio_scene.js 缺少 ' + method);
  }
  for (const name of SCENES) {
    const code = await read('scenes/' + name + '.js');
    assert.ok(app.includes(name + ": () => import('./scenes/" + name + ".js')"), name + ' 未接入路由');
    if (['thermal_lab', 'magnet_sound', 'buoyancy_structure', 'life_micro'].includes(name)) {
      for (const method of ['createScene', 'createStudioLessonScene']) {
        assert.ok(code.includes(method), name + ' 缺少 ' + method);
      }
    } else {
      for (const method of ['createScene', 'getState', 'applyControl', 'resetCamera', 'dispose', 'recordCurrent',
        'setAnatomyVisible', 'focusAnatomy', 'focusChallenge', 'focusFault', 'captureSnapshot', 'bindScenePicking', 'createExperimentStudio']) {
        assert.ok(code.includes(method), name + ' 缺少 ' + method);
      }
      if (name !== 'earth') {
        assert.match(code, /focusFault/);
        assert.match(code, /revealFault\(cmd, \w+, state\.faultType\)/);
        assert.match(code, /cmd\.revealVisuals/);
      }
    }
    assert.ok(code.includes(`lighting: '${lightingByScene[name]}'`), name + ' 未选用统一棚光');
    assert.doesNotMatch(code, /requestAnimationFrame|setAnimationLoop|new THREE\.WebGLRenderer/);
  }
  const pendulum = await read('scenes/pendulum.js');
  assert.match(pendulum, /nextTurnTime = advancePendulumCounter\(state, nextTurnTime\)/);
  assert.match(pendulum, /angleDial\.visible = showReference && state\.faultType === 'push_release'/);
  assert.ok(pendulum.includes("conclusion: '待多组对照后归纳'"));
  assert.doesNotMatch(pendulum, /15\s*\/\s*(?:t|state\.periodSec)\b/);
  const mechanics = await read('scenes/mechanics.js');
  assert.match(mechanics, /gaugeReading = gaugeIndication\([^\n]+state\.faultType\)/);
  assert.match(mechanics, /spring\.scale\.x = needle\.position\.x - spring\.position\.x/);
  assert.match(mechanics, /distance \* pullSample\(\)\.progress/);
  assert.match(mechanics, /cartRig\.add\(axle, pulley, towRope, dropRope, bendRope, hangingPan\)/);
  assert.match(mechanics, /panTop - displacement/);
  assert.match(mechanics, /weightCount = Math\.round\(state\.pullForce \/ cartWeightForce\);\s*cartWeights\.forEach\(\(item, i\) => \{ item\.visible = i < weightCount;/);
  assert.match(mechanics, /斜面拉力[^}]*conclusion: '待多组对照后归纳'/);
  assert.match(mechanics, /observation: s\.leverComparison/);
  assert.doesNotMatch(mechanics, /kg·m/);
  assert.doesNotMatch(app, /kg·m/);
  assert.match(mechanics, /deck\.material = wood;\s*cloth\.dispose\(\);\s*towel\.dispose\(\);\s*rig\.dispose\(\);/);
  const optics = await read('scenes/optics.js');
  assert.match(optics, /firstObstructedCard\(cards, atX, holeRadius, cardHalfWidth\)/);
  assert.match(optics, /function labelMaterial\(label\)[\s\S]+?new THREE\.CanvasTexture\(canvas\)/);
  assert.match(optics, /\['东', [\d.]+, 0\], \['南', 0, [\d.]+\], \['西', -[\d.]+, 0\], \['北', 0, -[\d.]+\]/);
  assert.match(optics, /labelMaterial\(label\), x,[^;]+;[\s\S]+?shadow\.add\(marker\)/);
  assert.match(optics, /lights\.keyLight\.castShadow = !shadow\.visible/);
  assert.doesNotMatch(optics, /shadowLine/);
  const circuit = await read('scenes/circuit.js');
  assert.match(circuit, /cell2\.rotation\.y = secondCellAngle/);
  assert.match(circuit, /const speed = stopped \? 0 : isShort/);
  console.log('✔ 小车滑轮与砝码、斜面和杠杆记录、毛巾资源清理及影子方位标校验通过');
  assert.match(app, /other\.series === row\.series && other\.condition !== row\.condition/);
  assert.match(app, /comparisons\.length < 2/);
  assert.match(app, /async function fetchConfigStatus\(\) \{[\s\S]+?location\.hostname[\s\S]+?return;[\s\S]+?fetch\('\.?\/api\/config-status'/);
  assert.match(app, /await getLocalSolarSandboxHtml\(ctx\.lesson\.id, dir\.initialPreset, buildId\)/);
  assert.ok(app.includes("msg.type === 'SOLAR_READY'"));
  assert.match(getSolarSandboxHtml('6b-u3-l3'), /data-model="eclipse"/);
  assert.match(getSolarSandboxHtml('3b-u3-l2'), /data-model="phase"/);
  assert.match(SOLAR_SYSTEM_SANDBOX_HTML, /function applyControl\(cmd\)/);
  assert.ok(app.includes('./data/templates/manifest.json') && app.includes('./data/templates/'));
  assert.ok(app.includes('✨ 用我的 API 重新生成新版本'));
  assert.match(app, /if \(proposed === approvedReply\) reply = proposed/);
  assert.match(app, /resetFault: true,\s*revealVisuals: false,[\s\S]+?openMystery\(caseIndex, animateCamera = false\)[\s\S]+?activeScene\.resetCamera\(animateCamera\)/);
  assert.match(app, /await scene\.focusFault\(\);[\s\S]+?faultRepairCommand\(engine\)[\s\S]+?applyInquiryControl\(\{ \.\.\.control, revealVisuals: true \}\)/);
  console.log('✔ 语法、十大引擎控制协议、单摆计数、蓝图与静态站点路由校验通过');
}

function testFaultInquiry() {
  assert.equal(Object.values(FAULT_CASES).flat().length, 9);
  assert.deepEqual(Object.values(FAULTS).map((group) => Object.keys(group).length), [5, 4, 3, 3]);
  assert.deepEqual(Object.entries(FAULTS.pendulum).filter(([, entry]) => !entry.omitFromTrialMenu).map(([id]) => id),
    ['mixed_variables', 'push_release', 'half_as_one']);
  for (const [engine, cases] of [...Object.entries(FAULT_CASES), ['optics', REFLECTION_CASES]]) {
    for (const mystery of cases) {
      const fault = FAULTS[engine][mystery.fault];
      assert.equal(mystery.suspects.length, 3);
      assert.ok(fault.correction && !mystery.phenomenon.includes(fault.label));
      mystery.suspects.forEach((suspect, index) => {
        const result = judgeFaultGuess(engine, mystery, index);
        assert.equal(result.studentGuess, suspect);
        assert.equal(result.correct, index === mystery.correct);
        assert.equal(judgeFaultGuess(engine, mystery, '我选 ' + suspect).correct, result.correct);
        if (!result.correct) {
          assert.ok(result.hint.endsWith('？'));
          assert.ok(!result.hint.includes(fault.label) && !result.hint.includes(mystery.suspects[mystery.correct]));
        }
      });
      assert.ok(faultRepairCommand(engine).resetFault);
    }
  }
  assert.deepEqual(findFaultCommand('circuit', '演示一下电池装反会怎样'), { faultType: 'reverse_battery' });
  assert.deepEqual(findFaultCommand('pendulum', '模拟摆锤推一把释放的误差'), { faultType: 'push_release' });
  assert.deepEqual(findFaultCommand('pendulum', '演示同时改摆长和摆重'), { faultType: 'mixed_variables' });
  assert.deepEqual(findFaultCommand('circuit', '模拟开关接触不良'), { faultType: 'loose_switch' });
  assert.deepEqual(findFaultCommand('circuit', '看看灯丝怎么烧断了'), { faultType: 'broken_filament' });
  assert.deepEqual(findFaultCommand('mechanics', '模拟测力计没归零'), { faultType: 'unzeroed_gauge' });
  assert.deepEqual(findFaultCommand('mechanics', '恢复标准'), { resetFault: true });

  const normalSupply = circuitSupply(2, 'none');
  assert.deepEqual(normalSupply, { reversed: false, secondCellAngle: 0, effectiveVoltage: 3 });
  assert.deepEqual(circuitSupply(2, 'reverse_battery'), { reversed: true, secondCellAngle: Math.PI, effectiveVoltage: 0 });

  function measurePendulum(faultType) {
    const setup = pendulumFaultParameters(30, faultType);
    const periodSec = 2 * Math.PI * Math.sqrt(setup.effectiveLengthCm / 100 / 9.8);
    const state = { ...setup, periodSec, swingCount: 0, timerElapsed: 0 };
    let next = periodSec / 2;
    for (let frame = 1; frame <= 900; frame++) {
      state.timerElapsed = frame / 60;
      next = advancePendulumCounter(state, next);
    }
    return state;
  }
  const normal = measurePendulum('none');
  assert.equal(normal.swingCount, 13.5);
  assert.equal(measurePendulum('half_as_one').swingCount, normal.swingCount * 2);
  const mixed = measurePendulum('mixed_variables');
  assert.equal(mixed.effectiveLengthCm, 18);
  assert.ok(mixed.swingCount > normal.swingCount);
  const knot = measurePendulum('shortened_knot');
  assert.equal(knot.effectiveLengthCm, 22);
  assert.equal(knot.swingCount, 15.5);

  assert.equal(gaugeIndication(0, 'unzeroed_gauge'), 0.8);
  assert.ok(Math.abs(gaugeIndication(3.13, 'unzeroed_gauge') - 3.93) < 1e-9);
  const jerky = inclineSample('jerky_pull', 3.13, 1 / 40, 2, 2.7, 0.5);
  const steady = inclineSample('none', 3.13, 1 / 40, 2, 2.7, 0.5);
  assert.ok(jerky.progress < steady.progress && jerky.force - steady.force > 1 && jerky.pullAngle === 36);
  assert.equal(steady.pullAngle, undefined);
  assert.equal(findFaultCommand('mechanics', '模拟测力计斜着向上拉').faultType, 'jerky_pull');
  assert.equal(findFaultCommand('optics', '演示粗糙白纸漫反射').faultType, 'diffuse_paper');

  const cards = [0, OPTICS_FAULT_SETTINGS.misaligned_card.offset, 0].map((z, x) => ({ position: { x, z } }));
  const levelRay = () => ({ z: 0 });
  assert.equal(firstObstructedCard(cards, levelRay, 0.125, 1.11), 1);
  cards[1].position.z = 0;
  assert.equal(firstObstructedCard(cards, levelRay, 0.125, 1.11), -1);
  const missDegrees = 45 - OPTICS_FAULT_SETTINGS.wrong_mirror_angle.mirrorAngle;
  assert.equal(missDegrees, 18);
  assert.ok(Math.tan(missDegrees * 2 * Math.PI / 180) * 2.05 > 0.27);
  const fault = FAULTS.circuit.reverse_battery;
  const report = buildLessonMarkdown({
    inquiryTrials: [fault],
    inquiryCases: [{ fault, phenomenon: FAULT_CASES.circuit[0].phenomenon, cause: FAULT_CASES.circuit[0].suspects[1], fixed: true }]
  });
  assert.ok(report.includes('## 双向错因探究与破案复盘') && report.includes(fault.correction) && report.includes('已重演'));
  console.log('✔ 四个引擎故障计算、九案盲猜与修正指令、实时 AI 防泄题及 Markdown 复盘校验通过');
}

function testSandboxAndMarkdown() {
  assert.match(SANDBOX_SYSTEM_PROMPT, /\(0, 0\.8, 0\) 为模型构建中心[^\n]*浅色实验台面/);
  assert.match(SANDBOX_SYSTEM_PROMPT, /相机默认置于 \(4, 3\.2, 5\.5\)，对准 \(0, 0\.8, 0\)/);
  assert.match(SANDBOX_SYSTEM_PROMPT, /至少 2 个[^\n]+中文交互控件[^\n]+直接改变 3D 物体的运动或形态[^\n]+严禁输出静止不动的纯展示模型/);
  assert.ok(SOLAR_SYSTEM_SANDBOX_HTML.includes('three@0.160.0'), '太阳系兜底代码需包含 Three.js 0.160.0');
  assert.ok(SOLAR_SYSTEM_SANDBOX_HTML.includes('土星') && SOLAR_SYSTEM_SANDBOX_HTML.includes('SANDBOX_CONTROL'));

  const bareHtml = '<!DOCTYPE html><html><head><title>x</title></head><body><script>console.log(1)</script></body></html>';
  const injected = injectSandboxErrorBridge(bareHtml, 'test-build-1');
  assert.ok(injected.includes('type="importmap"'), '应自动补充 importmap');
  assert.ok(injected.includes('data-zhihui-bridge="1"') && injected.includes('SANDBOX_ERROR'), '应注入报错监听');
  const injectedTwice = injectSandboxErrorBridge(injected, 'test-build-1');
  assert.equal(injectedTwice.match(/data-zhihui-bridge="1"/g).length, 1, '注入必须保持幂等');

  const extracted = extractHtmlFromResponse('说明文本\n```html\n<!DOCTYPE html><html></html>\n```');
  assert.equal(extracted, '<!DOCTYPE html><html></html>');

  const md = buildLessonMarkdown({
    lesson: { title: '摆的快慢', lessonType: '器材实验类', crossConcept: '稳定与变化', pedagogyTip: '控制变量' },
    volume: { label: '五年级上' },
    unit: { title: '第三单元 计量时间' },
    edition: { name: '教科版' },
    coreConcept: { id: 3, name: '物质的运动与相互作用' },
    gradeBand: { label: '5-6 年级', goal: '制定完整探究方案与系统建模' },
    direction: { id: 'A', category: '控制变量器材实验台', title: '单摆实测台', engineLabel: '精雕 3D 物理母版', description: '单摆测试', variables: ['摆长'], standardAlignment: '对齐核心概念3' },
    playbook: getDefaultPlaybookForLesson(getLessonLocationById('5a-u3-l3').lesson, null, 'half_as_one'),
    records: [{ condition: '摆长 30cm', observation: '15 秒实测 13.5 次', conclusion: '待多组对照后归纳' }],
    summaryText: '摆长越短摆动越快。'
  });
  assert.ok(md.includes('# 小科智教') && md.includes('## 智能体课堂 3D 演练剧本') && md.includes('摆长 30cm') && md.includes('摆长越短摆动越快'));
  console.log('✔ 沙箱生成规范、报错捕获注入器、太阳系预设及 Markdown 导出校验通过');
}

async function testAgentPlanner() {
  const parent = new AbortController();
  const completed = await withTimeout(1000, signal => signal, parent.signal);
  const pending = withTimeout(1000, signal => new Promise(resolve => {
    signal.addEventListener('abort', () => resolve(signal.aborted));
  }), parent.signal);
  parent.abort();
  assert.equal(await pending, true);
  assert.equal(completed.aborted, false);
  assert.equal(await withTimeout(1000, signal => signal.aborted, parent.signal), true);
  await assert.rejects(withTimeout(5, signal => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  })), { name: 'TimeoutError' });
  const plannerCode = await fs.readFile(path.join(__dirname, 'public/data/agent_planner.js'), 'utf8');
  assert.doesNotMatch(plannerCode, /['"]\.\/scenes\/|from\s+['"]three['"]|import\s*\(\s*['"]three['"]\s*\)/, 'agent_planner.js 严禁导入 ./scenes/ 或 three');

  const rockGoal = '帮我生成岩石与土壤的模型';
  const wireQuestion = '直接告诉我电路怎么连才能亮';
  for (const question of ['为什么冰块会融化', wireQuestion, '讲讲光的反射']) {
    assert.equal(classifyHomeIntent(question), 'question', question);
  }
  for (const prep of [rockGoal, '岩石与土壤', '《光的反射》为什么发生？', '三年级《水沸腾了》', '做个种子发芽演示',
    '备一节五上《摆的快慢》，重点是半摆当一摆', '光是怎样传播的', '探究降落伞下降快慢']) {
    assert.equal(classifyHomeIntent(prep), 'prep', prep);
  }
  const rockRoute = await decideHomeRoute(rockGoal);
  assert.equal(rockRoute.tool, 'prep_builtin');
  assert.equal(rockRoute.lessonId, '4b-u3-l3');
  const rockPlan = await planLessonWithAgent(rockGoal, {}, { route: rockRoute });
  assert.equal(rockPlan.direction.engineType, 'life_micro');
  assert.equal(rockPlan.lesson.id, '4b-u3-l3');
  assert.equal((await decideHomeRoute(wireQuestion)).tool, 'student_inquiry');
  const remote = (reply) => async (request) => {
    assert.equal(request.maxTokens, 180);
    assert.equal(request.responseFormat, 'json');
    assert.ok(request.signal instanceof AbortSignal);
    return { content: JSON.stringify(reply) };
  };
  const soil = '帮我生成土壤的模型';
  assert.equal((await decideHomeRoute(soil)).lessonId, '4b-u3-l3');
  assert.equal((await decideHomeRoute('帮我生成塔台模型')).lessonId, '6b-u1-l2');
  assert.deepEqual(await decideHomeRoute(soil, { callChatApi: remote({
    tool: 'generate_3d', lessonId: '4b-u3-l3', reason: '对比三种土壤的渗水速度'
  }) }), { tool: 'prep_builtin', lessonId: '4b-u3-l3', topic: '', reason: '🧠 对比三种土壤的渗水速度' });
  const volcano = '帮我做火山喷发实验';
  assert.equal((await decideHomeRoute(volcano)).lessonId, '5a-u2-l3');
  assert.equal((await decideHomeRoute(volcano, { callChatApi: remote({
    tool: 'generate_3d', topic: '火山喷发', reason: '自定义喷发模型'
  }) })).tool, 'generate_3d');
  const seedRoute = await decideHomeRoute('种子在不同环境里的变化', { callChatApi: remote({
    tool: 'generate_3d', topic: '种子发芽对照', reason: '适合建模观察发芽变化'
  }) });
  assert.equal(seedRoute.tool, 'generate_3d');
  assert.equal((await planLessonWithAgent('种子在不同环境里的变化', {}, { route: seedRoute })).lesson.title, '种子发芽对照');
  assert.deepEqual(await decideHomeRoute(rockGoal, { callChatApi: remote({
    tool: 'student_inquiry', reason: '错误地识别为提问'
  }) }), rockRoute);
  assert.deepEqual(await decideHomeRoute(rockGoal, { callChatApi: remote({
    tool: 'generate_3d', lessonId: 'unknown', reason: '无效课 ID'
  }) }), rockRoute);
  assert.deepEqual(await decideHomeRoute(rockGoal, { callChatApi: async () => {
    throw new DOMException('route timeout', 'TimeoutError');
  } }), rockRoute);

  assert.equal(AGENT_DEMO_PROMPTS.length, 4);
  assert.deepEqual(AGENT_DEMO_PROMPTS.map((item) => item.id), ['pendulum', 'circuit', 'optics', 'mechanics']);

  const expectedStepIds = ['search_curriculum', 'compose_playbook', 'configure_3d_stage', 'prepare_artifacts'];
  const assertToolSteps = (plan) => {
    assert.deepEqual(plan.toolSteps.map((s) => s.id), expectedStepIds);
    for (const step of plan.toolSteps) {
      assert.ok(step.label.trim() && step.summary.trim(), `toolStep ${step.id} 缺少内容`);
    }
  };
  const assertFaultPlaybook = (playbook, engine, caseList, expectedTrialFault = null) => {
    assert.equal(playbook.acts.length, 4);
    assert.deepEqual(playbook.acts.map((a) => a.inquiryMode), ['standard', 'trial', 'mystery', 'standard']);
    assert.equal(playbook.acts[0].faultType, null);
    assert.ok(Object.hasOwn(FAULTS[engine], playbook.acts[1].faultType), `${engine} Act 2 错因无效`);
    if (expectedTrialFault) assert.equal(playbook.acts[1].faultType, expectedTrialFault);
    assert.ok(caseList.some((c) => c.fault === playbook.acts[2].faultType), `${engine} Act 3 破案错因不在案例表`);
    assert.equal(playbook.acts[3].faultType, null);
    assert.equal(playbook.acts[3].control?.resetFault, true);
  };

  // 1. 4 大错因引擎精确与关键词匹配 + 错因优先级
  const pendulumPlan = await planLessonWithAgent(AGENT_DEMO_PROMPTS[0].goalText);
  assert.equal(pendulumPlan.lesson.id, '5a-u3-l3');
  assert.equal(pendulumPlan.isCustom, false);
  assertToolSteps(pendulumPlan);
  assertFaultPlaybook(pendulumPlan.playbook, 'pendulum', FAULT_CASES.pendulum, 'half_as_one');

  const knotPlan = await planLessonWithAgent('摆长实验时摆绳打结怎么演示');
  assert.equal(knotPlan.lesson.id, '5a-u3-l3');
  assertFaultPlaybook(knotPlan.playbook, 'pendulum', FAULT_CASES.pendulum, 'shortened_knot');

  const circuitPlan = await planLessonWithAgent(AGENT_DEMO_PROMPTS[1].goalText);
  assert.equal(circuitPlan.lesson.id, '4b-u2-l2');
  assertToolSteps(circuitPlan);
  assertFaultPlaybook(circuitPlan.playbook, 'circuit', FAULT_CASES.circuit);
  assert.notEqual(circuitPlan.playbook.acts[1].faultType, circuitPlan.playbook.acts[2].faultType, '双错因需求应优先拆分为 Act 2 试错 + Act 3 破案');
  assert.ok(['reverse_battery', 'short'].includes(circuitPlan.playbook.acts[1].faultType));

  const opticsReflectPlan = await planLessonWithAgent(AGENT_DEMO_PROMPTS[2].goalText);
  assert.equal(opticsReflectPlan.lesson.id, '5a-u1-l3');
  assertToolSteps(opticsReflectPlan);
  assertFaultPlaybook(opticsReflectPlan.playbook, 'optics', REFLECTION_CASES, 'wrong_mirror_angle');

  const opticsStraightPlan = await planLessonWithAgent('光沿直线传播与卡纸错位对照');
  assert.equal(opticsStraightPlan.lesson.id, '5a-u1-l2');
  assertFaultPlaybook(opticsStraightPlan.playbook, 'optics', FAULT_CASES.optics, 'misaligned_card');

  const mechanicsPlan = await planLessonWithAgent(AGENT_DEMO_PROMPTS[3].goalText);
  assert.equal(mechanicsPlan.lesson.id, '6a-u3-l2');
  assertToolSteps(mechanicsPlan);
  assertFaultPlaybook(mechanicsPlan.playbook, 'mechanics', FAULT_CASES.mechanics);
  assert.ok(['unzeroed_gauge', 'jerky_pull'].includes(mechanicsPlan.playbook.acts[1].faultType));

  // 2. 非错因内置引擎（地球结构、太阳系日食、杠杆）与 ai_sandbox、自定义课题
  const earthPlan = await planLessonWithAgent('五上《地球的结构》观察地幔');
  assert.equal(earthPlan.lesson.id, '5a-u2-l2');
  assert.equal(earthPlan.playbook.acts.length, 3);
  assert.deepEqual(earthPlan.playbook.acts.map((a) => a.control.cutAngle), [0, 95, 145]);
  assertToolSteps(earthPlan);

  const solarPlan = await planLessonWithAgent('六下《日食》');
  assert.equal(solarPlan.lesson.id, '6b-u3-l3');
  assert.equal(solarPlan.playbook.acts.length, 3);
  assert.ok(solarPlan.playbook.acts.every((a) => a.inquiryMode === 'standard'));
  assertToolSteps(solarPlan);

  const leverPlan = await planLessonWithAgent('六年级杠杆平衡与支点');
  assert.equal(leverPlan.lesson.id, '6a-u3-l3');
  assert.equal(leverPlan.playbook.acts.length, 3);
  assert.ok(leverPlan.playbook.acts.every((a) => a.inquiryMode === 'standard' && a.control.mode === 'lever'));

  const boilPlan = await planLessonWithAgent('三年级《水沸腾了》');
  assert.equal(boilPlan.isCustom, false);
  assert.equal(boilPlan.lesson.id, '3a-u1-l2');
  assert.equal(boilPlan.lesson.presetEngine, 'thermal_lab');
  assert.equal(boilPlan.playbook.acts.length, 4);
  assert.deepEqual(boilPlan.playbook.acts.map((a) => a.inquiryMode), ['standard', 'trial', 'mystery', 'standard']);
  assert.notEqual(boilPlan.playbook.acts[1].faultType, boilPlan.playbook.acts[2].faultType);
  assertToolSteps(boilPlan);

  const soilPlan = await planLessonWithAgent('四下《比较不同的土壤》');
  assert.equal(soilPlan.isCustom, false);
  assert.equal(soilPlan.lesson.id, '4b-u3-l3');
  assert.equal(soilPlan.lesson.presetEngine, 'life_micro');
  assert.equal(soilPlan.playbook.acts.length, 4);
  assert.deepEqual(soilPlan.playbook.acts.map((act) => act.inquiryMode), ['standard', 'trial', 'mystery', 'standard']);
  assertToolSteps(soilPlan);

  const customPlan = await planLessonWithAgent('探究降落伞下降快慢');
  assert.equal(customPlan.isCustom, true);
  assert.equal(customPlan.lesson.title, '探究降落伞下降快慢');
  assert.equal(customPlan.lesson.presetEngine, 'ai_sandbox');
  assert.equal(customPlan.playbook.acts.length, 3);
  assert.ok(customPlan.playbook.acts.every((a) => a.inquiryMode === 'standard'));
  assertToolSteps(customPlan);

  // 3. 实时 AI 润色兜底与白名单约束校验
  const stressPrompts = [
    ['单摆半摆当一摆', '5a-u3-l3', 'half_as_one'],
    ['摆绳打结怎么演示', '5a-u3-l3', 'shortened_knot'],
    ['释放时推一把摆锤', '5a-u3-l3', 'push_release'],
    ['电路接触不良', '4b-u2-l2', 'fault'],
    ['简易电路导线松脱虚接，灯座没接好', '4b-u2-l2', 'fault'],
    ['电路电池装反', '4b-u2-l2', 'reverse_battery'],
    ['电路正负极短路', '4b-u2-l2', 'short'],
    ['测力计未归零的斜面', '6a-u3-l2', 'unzeroed_gauge'],
    ['斜面拉动不匀速', '6a-u3-l2', 'jerky_pull'],
    ['小车运动快慢和拉力的关系', '4a-u3-l1', null],
    ['摩擦力小车', '4a-u3-l1', null],
    ['运动快慢和拉力', '4a-u3-l1', null],
    ['太阳系行星对比', '6b-u3-l1', null],
    ['观察月相变化', '3b-u3-l2', null]
  ];
  for (const [prompt, lessonId, fault] of stressPrompts) {
    const plan = await planLessonWithAgent(prompt);
    assert.equal(plan.lesson.id, lessonId, prompt);
    const [, trial, mystery, repair] = plan.playbook.acts;
    if (fault) {
      assert.equal(trial.faultType, fault, prompt);
      assert.notEqual(trial.faultType, mystery.faultType, prompt);
      assert.equal(repair.repairDemo, true, prompt);
    }
    if (lessonId === '4a-u3-l1') {
      assert.equal(plan.direction.engineType, 'mechanics');
      assert.ok(plan.playbook.acts.every((act) => act.control.mode === 'cart'));
    }
    if (lessonId === '6b-u3-l1') {
      assert.deepEqual(plan.playbook.acts.map((act) => act.control), [
        { reset: true, speed: 1 }, { focusPlanet: 'earth', speed: 1.5 }, { focusPlanet: 'saturn', speed: 2 }
      ]);
    }
    if (lessonId === '3b-u3-l2') {
      assert.deepEqual(plan.playbook.acts.map((act) => act.control.moonAngle), [0, 90, 180]);
      assert.equal(trial.control.record && mystery.control.record, true);
    }
  }

  const fallbackOnError = await planLessonWithAgent(AGENT_DEMO_PROMPTS[0].goalText, {}, {
    liveMode: true,
    callChatApi: async () => { throw new Error('network error'); }
  });
  assert.equal(fallbackOnError.source, 'local');
  assert.equal(fallbackOnError.playbook.acts.length, 4);

  const refined = await planLessonWithAgent(AGENT_DEMO_PROMPTS[0].goalText, {}, {
    liveMode: true,
    callChatApi: async () => ({
      content: JSON.stringify({
        goalSummary: 'AI 润色后的总目标',
        acts: [
          { id: 'act-1', title: '润色第一幕', goal: '润色目标', teacherSay: '润色话术', inquiryMode: 'mystery', faultType: 'hacked' }
        ]
      })
    })
  });
  assert.equal(refined.source, 'live');
  assert.equal(refined.playbook.acts[0].title, '润色第一幕');
  assert.equal(refined.playbook.acts[0].inquiryMode, 'standard');
  assert.equal(refined.playbook.acts[0].faultType, null);
  console.log('✔ 智能体备课规划器（全课例匹配、四幕/三幕剧本、错因优先级、自定义课题及 AI 白名单兜底）校验通过');
}

function testPrintableLesson() {
  for (const [engine, ids] of Object.entries(ENGINE_LESSONS)) {
    for (const id of ids) {
      const { lesson } = getLessonLocationById(id);
      const coreConcept = getCoreConceptById(lesson.coreConceptId);
      const direction = getFallbackDirections(lesson, coreConcept).find((item) => item.recommended);
      const notes = buildLessonNotes(lesson, direction);
      const count = STUDIO_LESSONS[id]?.faults.length ?? (engine === 'circuit' ? 5 : engine === 'pendulum' ? 4
        : engine === 'mechanics' && direction.initialPreset.mode === 'inclined_plane' ? 3
        : engine === 'optics' && direction.initialPreset.mode === 'straight' ? 1 : 2);
      assert.equal(notes.length, count, lesson.title);
      assert.ok(notes.every((note) => note.question.endsWith('？') && note.correction), lesson.title);
      if (STUDIO_LESSONS[id]?.teacherTip) {
        const ctx = getLessonLocationById(id);
        const html = buildLessonHtml({ ...ctx, direction, coreConcept, gradeBand: GRADE_BANDS[ctx.volume.gradeBand] });
        assert.match(html, /<details class="teacher-background"><summary>💡 教师锦囊（备课拓展）<\/summary>/);
        assert.match(html, /10 大通用 3D 实验引擎 · 驱动 61 节高频实验课/);
        assert.ok(html.includes(STUDIO_LESSONS[id].teacherTip));
      }
    }
  }
  const ctx = getLessonLocationById('5a-u3-l3');
  const defaultHtml = buildLessonHtml({
    ...ctx,
    edition: TEXTBOOK_EDITION,
    coreConcept: getCoreConceptById(ctx.lesson.coreConceptId),
    crossConcept: getCrossConceptByName(ctx.lesson.crossConcept),
    gradeBand: GRADE_BANDS[ctx.volume.gradeBand],
    customNote: '<img src=x onerror=alert(1)>',
    records: [{ condition: '摆长 30 cm', observation: '15 秒实测 13.5 次', conclusion: '待归纳' }],
    whiteboardUrl: 'javascript:alert(1)',
    embedUrl: 'https://example.org/site/?lesson=5a-u3-l3&mode=whiteboard&embed=1'
  });
  assert.match(defaultHtml, /@page \{ size: A4/);
  assert.match(defaultHtml, /lesson=5a-u3-l3&amp;mode=whiteboard&amp;embed=1/);
  assert.ok(defaultHtml.includes('小科智教 · 小学科学备课教案'));
  assert.ok(defaultHtml.includes('🎬 智能体课堂 3D 演练剧本') && defaultHtml.includes('<table class="playbook-table">'));
  for (const fault of Object.values(FAULTS.pendulum)) assert.ok(defaultHtml.includes(fault.label));
  assert.ok(defaultHtml.includes('15 秒实测 13.5 次') && defaultHtml.includes('&lt;img src='));
  assert.doesNotMatch(defaultHtml, /<img|href="javascript:/);

  const xssPlaybookHtml = buildLessonHtml({
    ...ctx,
    edition: TEXTBOOK_EDITION,
    coreConcept: getCoreConceptById(ctx.lesson.coreConceptId),
    crossConcept: getCrossConceptByName(ctx.lesson.crossConcept),
    gradeBand: GRADE_BANDS[ctx.volume.gradeBand],
    playbook: {
      acts: [{
        id: 'act-1',
        title: '<script>alert(1)</script>',
        goal: '<img src=x onerror=alert(2)>',
        teacherSay: '"><svg onload=alert(3)>',
        stageActionLabel: '<b>动作</b>'
      }]
    }
  });
  assert.ok(xssPlaybookHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(xssPlaybookHtml.includes('&lt;img src=x onerror=alert(2)&gt;'));
  assert.doesNotMatch(xssPlaybookHtml, /<script>|<img|<svg|<b>动作<\/b>/);
  const worksheet = buildStudentWorksheetHtml({ ...ctx, whiteboardUrl: 'https://example.org/?mode=whiteboard&embed=1' });
  assert.match(worksheet, /@page \{ size: A4/);
  assert.match(worksheet, /学生实验单[\s\S]*保持不变的条件[\s\S]*观察现象或读数/);
  assert.match(worksheet, /whiteboard&amp;embed=1/);
  console.log('✔ 61 节内置课的备课提示、A4 教案剧本表、XSS 转义与安全分享链接校验通过');
}

async function testClassroomQrAndIcons() {
  const fixtures = [
    ['', 37, '60d1693c6346b77b6915c7837af4079a7d340ffe93282918be24d101f07c3293'],
    ['classroom/'.repeat(10), 57, '238553ab6f8ba8e470146d40001607780c582f87d6b948c3f4225bd3cf458260']
  ];
  for (const [prefix, modules, expected] of fixtures) {
    const matrix = encodeClassroomQr(`https://xiaoke3d.top/${prefix}?lesson=5a-u3-l3&mode=whiteboard&embed=1`);
    assert.equal(matrix.length, modules);
    const pixels = Buffer.concat(matrix.map((row) => Buffer.from(row)));
    assert.equal(createHash('sha256').update(pixels).digest('hex'), expected);
  }
  assert.throws(() => encodeClassroomQr('x'.repeat(272)), RangeError);
  for (const size of [192, 512]) {
    const png = await fs.readFile(path.join(__dirname, 'public', `icon-${size}.png`));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  console.log('✔ 课堂白板二维码矩阵与 192/512 PWA 图标通过');
}

function waitForServerReady(proc, port) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 server.mjs 启动超时')), 6000);
    proc.stdout.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      if (text.includes(`:${port}`)) {
        clearTimeout(timer);
        resolve();
      }
    });
    proc.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      if (text.trim()) {
        clearTimeout(timer);
        reject(new Error(`server.mjs stderr: ${text}`));
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server.mjs 提前退出，退出码 ${code}`));
    });
  });
}

async function testServerHttpAndSecurity() {
  const testPort = 3099;
  const fakeSecret = 'AIzaSyFakeTestSecretKeyDoNotLeak12345';
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: __dirname,
    env: { ...process.env, PORT: String(testPort), GEMINI_API_KEY: fakeSecret },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    await waitForServerReady(child, testPort);
    const base = `http://127.0.0.1:${testPort}`;

    // 1. /api/config-status 绝不泄露明文 key
    const cfgRes = await fetch(`${base}/api/config-status`);
    assert.equal(cfgRes.status, 200);
    const cfgText = await cfgRes.text();
    assert.ok(!cfgText.includes(fakeSecret) && !cfgText.includes('AIzaSy'), '安全失败：/api/config-status 泄露了密钥！');
    const cfgJson = JSON.parse(cfgText);
    assert.deepEqual(cfgJson, { hasEnvGeminiKey: true });

    // 2. 静态资源与 PWA manifest 可达性
    const manifestRes = await fetch(`${base}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200, `manifest.webmanifest 返回非 200: ${manifestRes.status}`);
    assert.match(manifestRes.headers.get('content-type') || '', /manifest\+json/i);
    const manifestData = await manifestRes.json();
    assert.equal(manifestData.name, '小科智教');
    assert.equal(manifestData.display, 'standalone');
    assert.equal(manifestData.theme_color, '#2563eb');

    const paths = [
      '/',
      '/style.css',
      '/app.js',
      '/manifest.webmanifest',
      '/icon.svg',
      '/icon-192.png',
      '/icon-512.png',
      '/data/textbook_2022.js',
      '/data/agent_planner.js',
      '/data/sandbox_presets.js',
      '/data/export_md.js',
      '/data/export_pptx.js',
      '/data/classroom_qr.js',
      '/data/export_lesson_html.js',
      '/data/lesson_plan.js',
      '/data/fault_inquiry.js',
      '/data/studio_lessons.js',
      '/scenes/fault_physics.js',
      '/scenes/sound_fx.js',
      '/vendor/three-r160/three.module.min.js',
      '/vendor/three-r160/OrbitControls.js',
      '/scenes/scene_utils.js',
      '/scenes/studio_scene.js',
      '/scenes/pendulum.js',
      '/scenes/circuit.js',
      '/scenes/earth.js',
      '/scenes/optics.js',
      '/scenes/mechanics.js',
      '/scenes/magnet_sound.js',
      '/scenes/magnet_sound_props.js',
      '/data/studio_final_lessons.js',
      '/scenes/buoyancy_structure.js',
      '/scenes/life_micro.js',
      '/scenes/thermal_lab.js',
      '/scenes/thermal_props.js',
      '/scenes/thermal_water_air.js',
      '/scenes/thermal_heat_chem.js'
    ];
    for (const p of paths) {
      const res = await fetch(`${base}${p}`);
      assert.equal(res.status, 200, `静态资源 ${p} 返回非 200: ${res.status}`);
    }

    // 3. /api/chat 缺必填字段校验
    const badCompatRes = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'openai_compat', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', messages: [{ role: 'user', content: 'hi' }] })
    });
    assert.equal(badCompatRes.status, 400);

    // 4. 审核台页面与待审/发布模板接口校验
    const reviewHtmlRes = await fetch(`${base}/review_templates.html`);
    assert.equal(reviewHtmlRes.status, 200);
    const reviewHtml = await reviewHtmlRes.text();
    assert.ok(
      reviewHtml.includes('sandbox="allow-scripts"')
      && reviewHtml.includes('/api/staging-templates')
      && reviewHtml.includes('/api/promote-templates')
      && reviewHtml.includes('injectSandboxErrorBridge'),
      'review_templates.html 缺少审核台核心要素'
    );

    const manifestPath = path.join(__dirname, 'public', 'data', 'templates', 'manifest.json');
    const stagingDir = path.join(__dirname, 'public', 'data', 'templates_staging');
    const publishedDir = path.join(__dirname, 'public', 'data', 'templates');
    const tmpId = '__verify_tmp_lesson';
    const tmpStagingPath = path.join(stagingDir, `${tmpId}.html`);
    const tmpPublishedPath = path.join(publishedDir, `${tmpId}.html`);

    const origManifest = await fs.readFile(manifestPath, 'utf8');
    assert.ok(Array.isArray(JSON.parse(origManifest)), 'manifest.json 必须是 JSON 数组');

    const manifestHttpRes = await fetch(`${base}/data/templates/manifest.json`);
    assert.equal(manifestHttpRes.status, 200);
    assert.ok(Array.isArray(await manifestHttpRes.json()));

    try {
      await fs.mkdir(stagingDir, { recursive: true });
      await fs.writeFile(
        tmpStagingPath,
        '<!DOCTYPE html><html><head><title>verify</title></head><body><canvas></canvas><script>console.log("ok")</script></body></html>',
        'utf8'
      );

      const listRes = await fetch(`${base}/api/staging-templates`);
      assert.equal(listRes.status, 200);
      const listJson = await listRes.json();
      assert.ok(Array.isArray(listJson.stagingIds) && listJson.stagingIds.includes(tmpId));

      const badPromoteType = await fetch(`${base}/api/promote-templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvedIds: 'not-array' })
      });
      assert.equal(badPromoteType.status, 400);

      const badPromoteTraversal = await fetch(`${base}/api/promote-templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvedIds: ['../evil'] })
      });
      assert.equal(badPromoteTraversal.status, 400);

      const promoteRes = await fetch(`${base}/api/promote-templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvedIds: [tmpId] })
      });
      assert.equal(promoteRes.status, 200);
      const promoteJson = await promoteRes.json();
      assert.equal(promoteJson.ok, true);
      assert.deepEqual(promoteJson.approvedIds, [tmpId]);

      const pubFileRes = await fetch(`${base}/data/templates/${tmpId}.html`);
      assert.equal(pubFileRes.status, 200);
      const updatedManifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
      assert.deepEqual(updatedManifest, [tmpId]);
    } finally {
      await fs.rm(tmpStagingPath, { force: true });
      await fs.rm(tmpPublishedPath, { force: true });
      await fs.writeFile(manifestPath, origManifest, 'utf8');
    }

    console.log('✔ server.mjs 启动、静态路由、/api/config-status 零明文密钥泄露、/api/chat 与模板审核发布接口校验通过');
    // Browser checks are optional so the core suite still needs only Node.js.
    for (const [flag, args] of [['--browser', []], ['--offline-browser', ['--offline-local']]]) {
      if (!process.argv.includes(flag)) continue;
      const result = spawnSync(process.env.ZHIHUI_VERIFY_PYTHON || 'python',
        ['tests/verify_inquiry_browser.py', base + '/', ...args], {
          cwd: __dirname,
          env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
          stdio: 'inherit'
        });
      assert.equal(result.status, 0, result.error?.message || 'Chrome 回归失败 ' + flag);
    }
  } finally {
    child.kill();
  }
}

async function testCloudAdapters() {
  const { GET: getConfigStatus } = await import('./api/config-status.js');
  const { POST: postChat } = await import('./api/chat.js');

  const fakeSecret = 'AIzaSyFakeCloudAdapterTestKey98765';
  const hadPrevKey = Object.prototype.hasOwnProperty.call(process.env, 'GEMINI_API_KEY');
  const prevKey = process.env.GEMINI_API_KEY;

  try {
    process.env.GEMINI_API_KEY = fakeSecret;
    const cfgRes = getConfigStatus();
    assert.equal(cfgRes.status, 200);
    const cfgText = await cfgRes.text();
    assert.ok(!cfgText.includes(fakeSecret) && !cfgText.includes('AIzaSy'), '安全失败：api/config-status.js 泄露了密钥！');
    assert.deepEqual(JSON.parse(cfgText), { hasEnvGeminiKey: true });
  } finally {
    if (hadPrevKey) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  }

  const badJsonRes = await postChat(new Request('http://localhost/api/chat', {
    method: 'POST',
    body: '{bad json'
  }));
  assert.equal(badJsonRes.status, 400, 'api/chat.js 对非法 JSON 应返回 400');

  const missingKeyRes = await postChat(new Request('http://localhost/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      provider: 'openai_compat',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: 'hi' }]
    })
  }));
  assert.equal(missingKeyRes.status, 400, 'api/chat.js 对缺密钥的兼容模式请求应返回 400');

  const vercelJson = JSON.parse(await fs.readFile(path.join(__dirname, 'vercel.json'), 'utf8'));
  assert.equal(vercelJson.outputDirectory, 'public', 'vercel.json 必须配置 outputDirectory 为 public');

  await fs.access(path.join(__dirname, 'public', '.nojekyll'));

  console.log('✔ Vercel 函数适配器、vercel.json 与 GitHub Pages (.nojekyll) 配置校验通过');
}

async function testPagesDeepSeek() {
  const { onRequestGet, onRequestPost } = await import('./functions/api/chat.js');
  const secret = 'server-only-deepseek-test-key';
  const url = 'https://example.test/api/chat';
  const messages = [{ role: 'system', content: '输出 JSON' }, { role: 'user', content: '为什么冰会融化？' }];
  const quotas = new Map();
  const env = {
    DEEPSEEK_API_KEY: secret,
    AI_QUOTA: {
      prepare: (sql) => ({
        bind: (key, day, limit) => ({
          first: async () => {
            const used = quotas.get(key) ?? 0;
            if (sql.startsWith('SELECT')) return used ? { used } : null;
            assert.match(sql, /ON CONFLICT\(bucket\) DO UPDATE SET used = used \+ 1 WHERE used < \?\s*RETURNING used/);
            assert.equal(key.length, 64);
            assert.ok(day >= 20000);
            if (used >= limit) return null;
            quotas.set(key, used + 1);
            return { used: used + 1 };
          }
        })
      })
    }
  };
  const makeRequest = (raw, ip = '203.0.113.1', extra = {}) => new Request(url, {
    ...(raw === undefined ? {} : { method: 'POST', body: raw }),
    headers: { 'CF-Connecting-IP': ip, 'Content-Type': 'application/json', ...extra }
  });
  const post = (body, ip, headers) => onRequestPost({ env, request: makeRequest(body, ip, headers) });
  const refresh = () => onRequestGet({ env, request: makeRequest() });
  const data = { messages, temperature: 0.5, max_tokens: 320, response_format: { type: 'json_object' } };
  const body = JSON.stringify({ ...data, apiKey: 'ignored', model: 'ignored', baseUrl: 'https://ignored.test/' });
  const origFetch = globalThis.fetch;
  const origTimeout = AbortSignal.timeout;
  const origNow = Date.now;
  try {
    let upstreamCalls = 0;
    globalThis.fetch = async (endpoint, init) => {
      upstreamCalls++;
      assert.equal(endpoint, 'https://api.deepseek.com/v1/chat/completions');
      assert.equal(init.headers.Authorization, 'Bearer ' + secret);
      assert.equal(init.redirect, 'manual');
      assert.deepEqual(JSON.parse(init.body), { model: 'deepseek-chat', ...data });
      return Response.json({ choices: [{ message: { content: '哪一组融化得更快？', reasoning_content: 'private' } }] });
    };
    assert.deepEqual(await (await onRequestGet({ env: {}, request: makeRequest() })).json(),
      { available: false, provider: 'deepseek', dailyLimit: 30 });
    const pending = await onRequestGet({ env: { DEEPSEEK_API_KEY: secret }, request: makeRequest() });
    assert.equal((await pending.json()).available, true);
    assert.equal(pending.headers.get('X-AI-Quota-Ready'), '0');
    const readiness = await refresh();
    assert.deepEqual(await readiness.json(), { available: true, provider: 'deepseek', dailyLimit: 30 });
    assert.equal(readiness.headers.get('X-RateLimit-Remaining'), '30');
    assert.equal((await onRequestPost({ env: {}, request: makeRequest(body) })).status, 503);
    assert.equal((await onRequestPost({ env: { DEEPSEEK_API_KEY: secret }, request: makeRequest(body) })).status, 503);
    assert.equal((await post(body, '')).status, 403);
    assert.equal((await post(body, undefined, { Origin: 'https://other.test' })).status, 403);
    assert.equal((await post(body, undefined, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await post('ill-formed JSON')).status, 400);
    assert.equal((await post('{"messages":[{"role":"tool","content":""}]}')).status, 400);
    assert.equal((await post(JSON.stringify({ messages, max_tokens: 99999 }))).status, 400);
    assert.equal((await post('中'.repeat(33000))).status, 413);
    assert.equal(upstreamCalls, 0);

    const requests = await Promise.all(Array.from({ length: 35 }, () => post(body)));
    assert.equal(requests.filter(({ status }) => status === 200).length, 30);
    assert.equal(requests.filter(({ status }) => status === 429).length, 5);
    const served = await requests[0].text();
    assert.ok(served.includes('哪一组融化得更快？') && !served.includes(secret) && !served.includes('private'));
    const rejected = requests.find(({ status }) => status === 429);
    assert.ok(Number(rejected.headers.get('Retry-After')) > 0);
    assert.equal((await rejected.json()).remaining, 0);
    assert.equal((await refresh()).headers.get('X-RateLimit-Remaining'), '0');
    assert.equal((await post(body, '203.0.113.2')).headers.get('X-RateLimit-Remaining'), '29');
    assert.equal(upstreamCalls, 31);
    const resetAt = Number(rejected.headers.get('X-RateLimit-Reset'));
    Date.now = () => resetAt * 1000;
    const renewed = await refresh();
    assert.equal(renewed.headers.get('X-RateLimit-Remaining'), '30');
    assert.equal(Number(renewed.headers.get('X-RateLimit-Reset')), resetAt + 86400);
    Date.now = origNow;

    globalThis.fetch = async () => Response.json({ upstreamSecret: secret }, { status: 500 });
    const unavailable = await post(body, '203.0.113.3');
    assert.equal(unavailable.status, 502);
    assert.ok(!(await unavailable.text()).includes(secret));
    AbortSignal.timeout = () => AbortSignal.abort();
    globalThis.fetch = async () => { throw new Error(secret); };
    const timedOut = await post(body, '203.0.113.3');
    assert.equal(timedOut.status, 504);
    assert.ok(!(await timedOut.text()).includes(secret));

    // 1. 清洗含首尾空白与换行的环境变量
    AbortSignal.timeout = origTimeout;
    globalThis.fetch = async (endpoint, init) => {
      assert.equal(endpoint, 'https://api.deepseek.com/v1/chat/completions');
      assert.equal(init.headers.Authorization, 'Bearer ' + secret);
      assert.equal(JSON.parse(init.body).model, 'deepseek-chat');
      return Response.json({ choices: [{ message: { content: '已自动清洗配置' } }] });
    };
    const dirtyEnv = {
      ...env,
      DEEPSEEK_API_KEY: `  \r\n${secret}\n `,
      DEEPSEEK_MODEL: '  deepseek-chat \r\n',
      DEEPSEEK_BASE_URL: ' https://api.deepseek.com/v1 \n'
    };
    const trimmedRes = await onRequestPost({ env: dirtyEnv, request: makeRequest(body, '203.0.113.4') });
    assert.equal(trimmedRes.status, 200);

    // 2. AbortSignal.timeout 缺失时走 AbortController 兜底
    AbortSignal.timeout = undefined;
    const fallbackTimeoutRes = await onRequestPost({ env, request: makeRequest(body, '203.0.113.5') });
    assert.equal(fallbackTimeoutRes.status, 200);
    AbortSignal.timeout = origTimeout;

    // 3. D1 首次报 no such table 时自动建表并重试成功
    let autoTableCreated = false;
    const lazyTableEnv = {
      DEEPSEEK_API_KEY: secret,
      AI_QUOTA: {
        prepare: (sql) => ({
          run: async () => {
            if (sql.startsWith('CREATE TABLE IF NOT EXISTS ai_daily_quota')) autoTableCreated = true;
            return { success: true };
          },
          bind: () => ({
            first: async () => {
              if (!autoTableCreated) throw new Error('no such table: ai_daily_quota');
              return { used: 1 };
            }
          })
        })
      }
    };
    const autoCreatedRes = await onRequestPost({ env: lazyTableEnv, request: makeRequest(body, '203.0.113.6') });
    assert.equal(autoTableCreated, true);
    assert.equal(autoCreatedRes.status, 200);

    // 4. D1 持续故障时自动降级到内存限流
    const brokenD1Env = {
      DEEPSEEK_API_KEY: secret,
      AI_QUOTA: {
        prepare: () => ({
          run: async () => { throw new Error('D1 read-only or unavailable'); },
          bind: () => ({
            first: async () => { throw new Error('D1 network error'); }
          })
        })
      }
    };
    const memFallbackRes = await onRequestPost({ env: brokenD1Env, request: makeRequest(body, '203.0.113.7') });
    assert.equal(memFallbackRes.status, 200);
    assert.equal(memFallbackRes.headers.get('X-AI-Quota-Mode'), 'memory-fallback');

    // 5. 上游返回 402 返回结构化脱敏诊断 JSON
    globalThis.fetch = async () => Response.json(
      { error: { code: 'insufficient_balance', message: `Balance low for ${secret}` } },
      { status: 402 }
    );
    const err402Res = await post(body, '203.0.113.8');
    assert.equal(err402Res.status, 502);
    const err402Text = await err402Res.text();
    assert.ok(!err402Text.includes(secret));
    const err402Json = JSON.parse(err402Text);
    assert.equal(err402Json.stage, 'upstream');
    assert.equal(err402Json.upstreamStatus, 402);
    assert.equal(err402Json.upstreamCode, 'insufficient_balance');
    assert.ok(err402Json.error.includes('402') && err402Json.error.includes('余额不足'));

    // 6. 上游返回 302 重定向时拦截并返回 502 JSON
    globalThis.fetch = async () => new Response(null, { status: 302, headers: { Location: 'https://evil.example/' } });
    const redirectRes = await post(body, '203.0.113.9');
    assert.equal(redirectRes.status, 502);
    const redirectJson = await redirectRes.json();
    assert.equal(redirectJson.stage, 'upstream');
    assert.equal(redirectJson.upstreamStatus, 302);

    const routes = JSON.parse(await fs.readFile(path.join(__dirname, 'public/_routes.json'), 'utf8'));
    assert.deepEqual(routes.include, ['/api/chat']);
    const staticStatus = JSON.parse(await fs.readFile(path.join(__dirname, 'public/api/chat'), 'utf8'));
    assert.equal(staticStatus.available, false);
  } finally {
    globalThis.fetch = origFetch;
    AbortSignal.timeout = origTimeout;
    Date.now = origNow;
  }
  console.log('✔ Pages DeepSeek 状态探测、限量转发、同 IP 并发额度、错误脱敏及首页意图分流通过');
}

async function main() {
  await testJavaScriptSyntax();
  await testCurriculumData();
  await testTemplateGallery();
  await testThreeScenesContract();
  testFaultInquiry();
  testSandboxAndMarkdown();
  await testAgentPlanner();
  testPrintableLesson();
  await testClassroomQrAndIcons();
  await testServerHttpAndSecurity();
  await testCloudAdapters();
  await testPagesDeepSeek();
  console.log('\n🎉 全部自动化自检通过！');
}

main().catch((err) => {
  console.error('❌ 自检失败:', err);
  process.exit(1);
});
