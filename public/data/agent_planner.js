import {
  CORE_CONCEPTS,
  GRADE_BANDS,
  TEXTBOOK_VOLUMES,
  getCoreConceptById,
  getCrossConceptByName,
  getLessonLocationById,
  createCustomLesson,
  getFallbackDirections,
  isLunarLesson
} from './textbook_2022.js';
import { STUDIO_LESSONS, STUDIO_MODES } from './studio_lessons.js';
import { lessonFaults, lessonCases } from './lesson_plan.js';
import { withTimeout } from './request_timeout.js';

export const AGENT_DEMO_PROMPTS = [
  {
    id: 'pendulum',
    chipLabel: '⏱️ 五上《摆的快慢》· 突破“半摆当一摆”计数误区',
    goalText: '五上《摆的快慢》· 突破“半摆当一摆”计数误区',
    lessonId: '5a-u3-l3',
    focusFaultId: 'half_as_one'
  },
  {
    id: 'circuit',
    chipLabel: '💡 四下《简易电路》· 演练电池反接与短路警报',
    goalText: '四下《简易电路》· 演练电池反接与短路警报',
    lessonId: '4b-u2-l2',
    focusFaultId: 'reverse_battery'
  },
  {
    id: 'optics',
    chipLabel: '🔦 五上《光的反射》· 镜面偏斜特写纠偏',
    goalText: '五上《光的反射》· 镜面偏斜特写纠偏',
    lessonId: '5a-u1-l3',
    focusFaultId: 'wrong_mirror_angle'
  },
  {
    id: 'mechanics',
    chipLabel: '⚖️ 六上《斜面》· 排查测力计未归零与拉动不匀速',
    goalText: '六上《斜面》· 排查测力计未归零与拉动不匀速',
    lessonId: '6a-u3-l2',
    focusFaultId: 'unzeroed_gauge'
  }
];

const LESSON_DEFAULT_MODES = {
  '5a-u1-l2': 'straight',
  '5a-u1-l3': 'reflect',
  '3b-u3-l1': 'shadow',
  '6a-u3-l2': 'inclined_plane',
  '6a-u3-l3': 'lever',
  '4a-u3-l1': 'cart',
  '4a-u3-l2': 'inclined_plane',
  '3b-u1-l3': 'cart',
  '4b-u2-l4': 'test'
};

const VOLUME_HINTS = [
  { id: '1b', pattern: /一下|一年级下/ },
  { id: '2a', pattern: /二上|二年级上/ },
  { id: '2b', pattern: /二下|二年级下/ },
  { id: '3a', pattern: /三上|三年级上/ },
  { id: '3b', pattern: /三下|三年级下/ },
  { id: '4a', pattern: /四上|四年级上/ },
  { id: '4b', pattern: /四下|四年级下/ },
  { id: '5a', pattern: /五上|五年级上/ },
  { id: '5b', pattern: /五下|五年级下/ },
  { id: '6a', pattern: /六上|六年级上/ },
  { id: '6b', pattern: /六下|六年级下/ }
];

const KEYWORD_LESSON_RULES = [
  { lessonId: '6a-u4-l1', pattern: /奥斯特|磁针偏转/ },
  { lessonId: '6a-u4-l2', pattern: /电磁铁|铁钉线圈/ },
  { lessonId: '6a-u1-l1', pattern: /放大镜|凸透镜/ },
  { lessonId: '6a-u2-l2', pattern: /昼夜交替|晨昏线/ },
  { lessonId: '6a-u2-l3', pattern: /四季|春分|秋分|夏至|冬至/ },
  { lessonId: '5a-u2-l3', pattern: /火山|岩浆/ },
  { lessonId: '4b-u3-l3', pattern: /土壤/ },
  { lessonId: '6b-u1-l2', pattern: /塔台/ },
  { lessonId: '2a-u1-l3', pattern: /太阳.*位置.*方向/ },
  { lessonId: '1b-u1-l2', pattern: /谁轻谁重|托盘天平/ },
  { lessonId: '3b-u1-l2', pattern: /曲线运动|弯道.*轨|直线.*曲线/ },
  { lessonId: '4a-u3-l3', pattern: /设计.*小车|气球.*小车|橡皮筋.*(?:动力|小车)/ },
  { lessonId: '3a-u1-l1', pattern: /蒸发|水到哪里去|保鲜膜/ },
  { lessonId: '3a-u1-l2', pattern: /水沸腾|酒精灯|陶土网|触底/ },
  { lessonId: '3a-u1-l3', pattern: /水能溶解|溶解.*物质|小苏打.*食盐|食盐.*小苏打|定量食盐/ },
  { lessonId: '3a-u2-l1', pattern: /空气能占据空间|纸团|压杯/ },
  { lessonId: '3a-u2-l2', pattern: /压缩空气|针筒|注射器/ },
  { lessonId: '3a-u2-l3', pattern: /热空气和冷空气|热气球|冷空气/ },
  { lessonId: '3a-u3-l2', pattern: /测量气温|百叶箱|俯视/ },
  { lessonId: '5b-u4-l1', pattern: /热在金属中|热传导|火柴棒|金属圆片/ },
  { lessonId: '5b-u4-l2', pattern: /热在水中|热对流|红墨水|感温粉/ },
  { lessonId: '5b-u4-l3', pattern: /哪个传热快|铜棒|铝棒/ },
  { lessonId: '6b-u4-l2', pattern: /产生气体|小苏打.*白醋|白醋.*小苏打|白醋.*气球/ },
  { lessonId: '6b-u4-l3', pattern: /铁生锈|油封|干燥剂/ },
  { lessonId: '5a-u3-l2', pattern: /机械摆钟|等时性/ },
  { lessonId: '5a-u3-l4', pattern: /制作钟摆|秒摆/ },
  { lessonId: '5a-u3-l3', pattern: /摆的快慢|单摆|摆长|半摆|摆锤|摆绳/ },
  { lessonId: '4b-u2-l4', pattern: /导体.*绝缘体|绝缘体/ },
  { lessonId: '4b-u2-l3', pattern: /电路出故障/ },
  { lessonId: '4b-u2-l1', pattern: /点亮小灯泡/ },
  { lessonId: '4b-u2-l2', pattern: /简易电路|电路|小灯泡|短路|反接|电池装反|灯座|接点|接触不良|虚接|导线松脱/ },
  { lessonId: '5a-u1-l3', pattern: /光的反射|平面镜|镜面偏斜|镜面角度/ },
  { lessonId: '5a-u1-l2', pattern: /光是怎样传播|直线传播|带孔卡纸|卡纸错位/ },
  { lessonId: '3b-u3-l1', pattern: /阳光下物体的影子|日晷/ },
  { lessonId: '6a-u3-l3', pattern: /杠杆|支点/ },
  { lessonId: '6a-u3-l2', pattern: /斜面/ },
  { lessonId: '3b-u1-l3', pattern: /比较相同距离内运动的快慢/ },
  { lessonId: '4a-u3-l1', pattern: /小车|运动(?:的)?快慢/ },
  { lessonId: '4a-u3-l2', pattern: /运动与摩擦力|摩擦力/ },
  { lessonId: '6a-u3-l2', pattern: /测力计|归零|不匀速|匀速拉动/ },
  { lessonId: '4a-u3-l1', pattern: /拉力/ },
  { lessonId: '6a-u2-l1', pattern: /地球模型/ },
  { lessonId: '5a-u2-l2', pattern: /地球的结构|地球结构|地壳|地幔|地核/ },
  { lessonId: '6b-u3-l3', pattern: /日食/ },
  { lessonId: '3b-u3-l2', pattern: /月相/ },
  { lessonId: '6b-u3-l2', pattern: /八颗行星|行星公转/ },
  { lessonId: '6b-u3-l1', pattern: /太阳系/ }
];

const CONTROL_WHITELISTS = {
  pendulum: {
    keys: ['lengthCm', 'mass', 'gravity', 'speed', 'startTimer', 'stopTimer', 'resetFault', 'reset'],
    defaults: { lengthCm: 30, mass: 'medium', gravity: 'earth', speed: 1 }
  },
  circuit: {
    keys: ['mode', 'switchClosed', 'batteries', 'material', 'showFlow', 'resetFault', 'reset'],
    defaults: { mode: 'closed', switchClosed: true, batteries: 2, showFlow: true }
  },
  mechanics: {
    keys: ['mode', 'angle', 'surface', 'leftSlot', 'rightSlot', 'leftWeights', 'rightWeights', 'pivot', 'pullForce', 'start', 'resetFault', 'reset'],
    defaults: { mode: 'inclined_plane', angle: 30, surface: 'wood' }
  },
  optics: {
    keys: ['mode', 'offset', 'mirrorAngle', 'laserAngle', 'sunAltitude', 'sunAzimuth', 'resetFault', 'reset'],
    defaults: { mode: 'straight', offset: 0, laserAngle: 0 }
  },
  solar_sandbox: {
    keys: ['reset', 'focusPlanet', 'speed', 'moonAngle', 'lunarView', 'record']
  },
  earth: {
    keys: ['cutAngle', 'highlightLayer', 'autoRotate'],
    defaults: { cutAngle: 0, highlightLayer: 'none', autoRotate: true }
  }
};

function sanitizeControl(engine, rawControl = {}, mode = rawControl.mode) {
  const studio = STUDIO_MODES[mode];
  const spec = studio ? { keys: ['mode', 'start', 'reset', 'resetFault', 'record', ...studio.controls.map(([key]) => key)] }
    : CONTROL_WHITELISTS[engine];
  if (!spec) {
    return rawControl && typeof rawControl === 'object' && Object.hasOwn(rawControl, 'reset')
      ? { reset: Boolean(rawControl.reset) }
      : { reset: true };
  }
  const clean = {};
  for (const key of spec.keys) {
    if (Object.hasOwn(rawControl, key) && rawControl[key] !== undefined) {
      clean[key] = rawControl[key];
    }
  }
  return clean;
}

function inferEngineAndMode(lesson, direction) {
  const engine = direction?.engineType || lesson?.presetEngine || 'ai_sandbox';
  let mode = direction?.initialPreset?.mode || STUDIO_LESSONS[lesson?.id]?.mode || LESSON_DEFAULT_MODES[lesson?.id] || null;
  if (!mode && engine === 'optics') {
    const title = String(lesson?.title || '');
    if (/反射|平面镜/.test(title)) mode = 'reflect';
    else if (/影子|日晷/.test(title)) mode = 'shadow';
    else mode = 'straight';
  }
  if (!mode && engine === 'mechanics') {
    const title = String(lesson?.title || '');
    if (/杠杆|支点/.test(title)) mode = 'lever';
    else if (/小车|快慢|运动/.test(title)) mode = 'cart';
    else mode = 'inclined_plane';
  }
  if (!mode && engine === 'circuit') {
    mode = lesson?.id === '4b-u2-l4' ? 'test' : 'closed';
  }
  return { engine, mode };
}

function matchFaultIds(engine, mode, goalText = '', focusFaultId = null) {
  const available = lessonFaults(engine, mode);
  const availableIds = Object.keys(available);
  if (!availableIds.length) return [];
  const text = String(goalText || '');
  const matched = [];
  if (focusFaultId && availableIds.includes(focusFaultId)) {
    matched.push(focusFaultId);
  }
  for (const id of availableIds) {
    if (!matched.includes(id) && available[id]?.match?.test(text)) {
      matched.push(id);
    }
  }
  return matched;
}

function pickTrialAndMysteryFaults(engine, mode, goalText = '', focusFaultId = null) {
  const available = lessonFaults(engine, mode);
  const availableIds = Object.keys(available);
  const cases = lessonCases(engine, mode);
  const caseFaultIds = cases.map((c) => c.fault).filter((id) => availableIds.includes(id));
  const matched = matchFaultIds(engine, mode, goalText, focusFaultId);

  const trialFault = matched.find((id) => !caseFaultIds.includes(id)) || matched[0] || caseFaultIds[0] || availableIds[0] || null;
  const mysteryFault = matched.find((id) => id !== trialFault && caseFaultIds.includes(id))
    || caseFaultIds.find((id) => id !== trialFault)
    || caseFaultIds[0] || trialFault;
  return { trialFault, mysteryFault };
}

function buildFaultTrialControl(engine, mode, faultId) {
  if (STUDIO_MODES[mode]) return { mode, ...STUDIO_MODES[mode].baseline };
  if (engine === 'pendulum') {
    return sanitizeControl(engine, {
      lengthCm: 30,
      mass: 'medium',
      gravity: 'earth',
      speed: 2,
      startTimer: true
    });
  }
  if (engine === 'circuit') {
    if (faultId === 'short') {
      return sanitizeControl(engine, { mode: 'short', switchClosed: true, batteries: 1, showFlow: true });
    }
    return sanitizeControl(engine, {
      mode: faultId === 'fault' ? 'fault' : 'closed',
      switchClosed: true,
      batteries: 2,
      showFlow: true
    });
  }
  if (engine === 'mechanics') {
    if (faultId === 'steep_rough') {
      return sanitizeControl(engine, { mode: 'inclined_plane', angle: 55, surface: 'towel', start: true });
    }
    return sanitizeControl(engine, {
      mode: 'inclined_plane',
      angle: 30,
      surface: 'wood',
      start: faultId === 'jerky_pull'
    });
  }
  if (engine === 'optics') {
    if (mode === 'reflect') {
      return sanitizeControl(engine, { mode: 'reflect', mirrorAngle: faultId === 'diffuse_paper' ? 45 : 27, laserAngle: 0 });
    }
    return sanitizeControl(engine, { mode: 'straight', offset: 0.52, laserAngle: 0 });
  }
  return { reset: true };
}

function buildStandardControl(engine, mode, lesson, isRepair = false) {
  const studio = STUDIO_MODES[mode];
  if (studio) return { mode, ...studio.baseline, start: Boolean(studio.run), resetFault: true };
  if (engine === 'pendulum') {
    return sanitizeControl(engine, {
      lengthCm: lesson?.id === '5a-u3-l4' ? 25 : 30,
      mass: 'medium',
      gravity: 'earth',
      speed: 1,
      resetFault: true,
      startTimer: true,
      ...(isRepair ? {} : { reset: true })
    });
  }
  if (engine === 'circuit') {
    const isTest = mode === 'test';
    return sanitizeControl(engine, {
      mode: isTest ? 'test' : 'closed',
      switchClosed: true,
      batteries: isTest ? 1 : 2,
      ...(isTest ? { material: 'copper' } : {}),
      showFlow: true,
      resetFault: true,
      ...(isRepair ? {} : { reset: true })
    });
  }
  if (engine === 'mechanics') {
    return sanitizeControl(engine, {
      mode: 'inclined_plane',
      angle: 30,
      surface: 'wood',
      start: true,
      resetFault: true,
      ...(isRepair ? {} : { reset: true })
    });
  }
  if (engine === 'optics') {
    if (mode === 'reflect') {
      return sanitizeControl(engine, {
        mode: 'reflect',
        mirrorAngle: 45,
        laserAngle: 0,
        resetFault: true,
        ...(isRepair ? {} : { reset: true })
      });
    }
    return sanitizeControl(engine, {
      mode: 'straight',
      offset: 0,
      laserAngle: 0,
      resetFault: true,
      ...(isRepair ? {} : { reset: true })
    });
  }
  return { resetFault: true, reset: true };
}

function buildFaultEnginePlaybook(lesson, engine, mode, focusFaultId, goalText) {
  const { trialFault, mysteryFault } = pickTrialAndMysteryFaults(engine, mode, goalText, focusFaultId);
  const trialSpec = lessonFaults(engine, mode)[trialFault];
  const cases = lessonCases(engine, mode);
  const mysteryCase = cases.find((c) => c.fault === mysteryFault) || cases[0];
  const mysteryPhenomenon = mysteryCase?.phenomenon || '观察 3D 实验台出现的异常现象，结合证据排查真正原因。';

  const engineLabels = {
    pendulum: {
      stdGoal: '用标准 30 cm 摆长建立 15 秒规范计数基准。',
      stdSay: '我们先看规范操作：30 cm 摆长、中等摆锤，摆锤完成一个完整来回才记 1 次。',
      repairGoal: '复位错误参数并重新计时，对比纠偏前后的数据差异。',
      repairSay: '现在恢复规范操作再测 15 秒，对比刚才的错误结果，归纳影响单摆快慢的关键变量。'
    },
    circuit: {
      stdGoal: '点亮小灯泡并观察电子粒子沿闭合回路稳定流动。',
      stdSay: '我们先观察正常闭合回路：电流从正极出发，经过开关与灯丝回到负极，小灯泡正常发光。',
      repairGoal: '清除故障恢复闭合回路，核对电流路径与安全用电规范。',
      repairSay: '现在修复电路故障，小灯泡重新点亮，请同学们总结闭合回路的必要条件与短路危险。'
    },
    mechanics: {
      stdGoal: '在 30° 光滑木板上匀速拉动木块，测出规范斜面拉力。',
      stdSay: '我们先看规范测量：测力计指针从 0 N 起步，沿斜面方向匀速直线拉动木块读取稳定示数。',
      repairGoal: '消除误差因素并重测拉力，对比不同斜面的省力规律。',
      repairSay: '现在归零并保持匀速重新测量，大家把修复前后的数据对比，总结斜面怎样才更省力。'
    },
    optics: {
      stdGoal: mode === 'reflect'
        ? '将平面镜调至 45° 命中角，让反射光精准击中终点绿灯。'
        : '对齐三块带孔卡纸，实证光在空气中沿直线传播。',
      stdSay: mode === 'reflect'
        ? '我们先看规范光路：调节平面镜使入射角等于反射角，激光束经反射刚好点亮终点标靶。'
        : '我们先看规范光路：三块带孔卡纸的小孔在同一直线上，激光顺利穿过并点亮终点绿灯。',
      repairGoal: '复位光路器材重新照射，验证光的传播与反射规律。',
      repairSay: mode === 'reflect'
        ? '现在重新校准镜面角度，绿灯重新亮起，请说明镜面角度偏转怎样改变反射光方向。'
        : '现在把错位卡纸重新对齐，光斑回到终点靶心，再次实证光沿直线传播。'
    }
  };

  const studio = STUDIO_MODES[mode];
  const copy = studio ? {
    stdGoal: '用规范操作建立可比较的观测基准。',
    stdSay: studio.question,
    repairGoal: '复位并按相同条件重做，对照修复前后的现象。',
    repairSay: lessonFaults(engine, mode)[mysteryFault]?.correction + ' ' + studio.question
  } : engineLabels[engine];
  return [
    {
      id: 'act-1',
      title: `第 1 幕 · 规范基准演示`,
      goal: copy.stdGoal,
      teacherSay: copy.stdSay,
      inquiryMode: 'standard',
      faultType: null,
      control: buildStandardControl(engine, mode, lesson, false),
      stageActionLabel: '▶ 规范基准演示'
    },
    {
      id: 'act-2',
      title: `第 2 幕 · 正向试错：${trialSpec?.label || '常见错因模拟'}`,
      goal: `演示「${trialSpec?.label || '常见错因'}」会导致的现象：${trialSpec?.effect || '实验数据或现象异常'}。`,
      teacherSay: `如果操作出现「${trialSpec?.label || '常见失误'}」会怎样？请盯紧 3D 画面中的变化，${trialSpec?.effect || '观察异常现象'}。`,
      inquiryMode: 'trial',
      faultType: trialFault,
      control: buildFaultTrialControl(engine, mode, trialFault),
      stageActionLabel: '⚠️ 演示此错因'
    },
    {
      id: 'act-3',
      title: '第 3 幕 · 逆向破案：现场诊断异常原因',
      goal: '隐藏错因标签，引导学生观察 3D 现场异常并推理排查根因。',
      teacherSay: `【课堂破案挑战】${mysteryPhenomenon} 请同学们旋转放大 3D 器材，找出真正出问题的环节！`,
      inquiryMode: 'mystery',
      faultType: mysteryFault,
      control: buildFaultTrialControl(engine, mode, mysteryFault),
      stageActionLabel: '🕵️ 进入破案现场'
    },
    {
      id: 'act-4',
      title: '第 4 幕 · 纠偏修复与规律归纳',
      goal: copy.repairGoal,
      teacherSay: copy.repairSay,
      inquiryMode: 'standard',
      faultType: null,
      repairDemo: true,
      control: buildStandardControl(engine, mode, lesson, true),
      stageActionLabel: '✅ 修复并对照归纳'
    }
  ];
}

function buildNonFaultPlaybook(lesson, engine, mode) {
  if (engine === 'solar_sandbox') {
    const eclipse = lesson.id === '6b-u3-l3';
    const scenes = isLunarLesson(lesson.id)
      ? [
          ['日地月初始位置', eclipse ? '观察三者接近一线时，月球在太阳和地球的哪一侧？' : '月球位于 0° 时，从地球看到的是哪一面？', { moonAngle: 0, reset: true }],
          ['90° 对照观察', eclipse ? '把月球移到侧面，看看它还能不能挡住太阳，并记表。' : '把月球移到 90°，观察上弦月亮面的大小并记表。', { moonAngle: 90, lunarView: 'near', record: true }],
          ['180° 位置归纳', eclipse ? '月球在 180° 时还能挡住太阳吗？请用三者位置解释。' : '把满月与刚才的上弦月对照，解释受光面为什么不同。', { moonAngle: 180, lunarView: 'ground', record: true }]
        ]
      : [
          ['公转轨道全景', '找出太阳和八颗行星，观察它们围绕什么公转。', { reset: true, speed: 1 }],
          ['跟随地球公转', '看地球所在轨道，比较地球和它内侧行星离太阳的远近。', { focusPlanet: 'earth', speed: 1.5 }],
          ['土星与外侧轨道', '观察土星环，再比较土星与地球轨道的位置和公转速度。', { focusPlanet: 'saturn', speed: 2 }]
        ];
    return scenes.map(([title, teacherSay, control], index) => ({
      id: 'act-' + (index + 1), title: '第 ' + (index + 1) + ' 幕 · ' + title,
      goal: title, teacherSay, inquiryMode: 'standard', faultType: null,
      control: sanitizeControl(engine, control), stageActionLabel: '▶ ' + title
    }));
  }
  if (engine === 'earth') {
    return [
      {
        id: 'act-1',
        title: '第 1 幕 · 完整地球外观与自转导入',
        goal: '从太空视角观察地球海陆分布与自转状态，提出“地球内部是什么样”的猜想。',
        teacherSay: '我们先观察完整的地球模型：地球表面海洋广阔、陆地分布不均，大家猜一猜切开地球里面有几层？',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('earth', { cutAngle: 0, highlightLayer: 'none', autoRotate: true }),
        stageActionLabel: '🌍 完整地球导入'
      },
      {
        id: 'act-2',
        title: '第 2 幕 · 95° 剖切聚焦地幔与薄地壳对比',
        goal: '剖切至 95° 并高亮地幔层，对比极薄的地壳与厚实的硅酸盐地幔。',
        teacherSay: '现在把地球切开 95°，聚焦中间厚厚的地幔层，再看最外侧薄薄的地壳——地壳其实比鸡蛋壳按比例还要薄得多！',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('earth', { cutAngle: 95, highlightLayer: 'mantle', autoRotate: false }),
        stageActionLabel: '🔪 剖切并高亮地幔'
      },
      {
        id: 'act-3',
        title: '第 3 幕 · 145° 深剖透视内核与圈层归纳',
        goal: '深剖至 145° 并高亮内核，完整梳理地壳、地幔、外核、内核四圈层特征。',
        teacherSay: '继续切到 145° 观察地球最中心的高温高压固态内核，请同学们按从外到内顺序归纳四圈层的厚度与状态。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('earth', { cutAngle: 145, highlightLayer: 'inner_core', autoRotate: false }),
        stageActionLabel: '🔎 透视地球内核'
      }
    ];
  }

  if (engine === 'mechanics' && mode === 'lever') {
    return [
      {
        id: 'act-1',
        title: '第 1 幕 · 等臂平衡基准实验',
        goal: '支点居中、两侧等重钩码，建立杠杆平衡的直观参照。',
        teacherSay: '先看支点在正中间、左右各挂 2 个钩码时，杠杆尺刚好水平平衡。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('mechanics', { mode: 'lever', pivot: 0, leftWeights: 2, rightWeights: 2, reset: true }),
        stageActionLabel: '⚖️ 等臂平衡基准'
      },
      {
        id: 'act-2',
        title: '第 2 幕 · 移动支点探索省力杠杆',
        goal: '改变支点与两侧钩码数，观察力臂变化对杠杆倾斜和平衡的影响。',
        teacherSay: '把支点向左侧移动后，为什么右边只用较少的钩码就能翘起左边？从支点数一数两侧格数。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('mechanics', { mode: 'lever', pivot: -0.6, leftWeights: 3, rightWeights: 2 }),
        stageActionLabel: '↔️ 省力支点对照'
      },
      {
        id: 'act-3',
        title: '第 3 幕 · 反向调换与力臂规律归纳',
        goal: '切换支点位置完成对比记录，归纳“动力×动力臂 = 阻力×阻力臂”的平衡线索。',
        teacherSay: '再把支点移到另一侧并调整钩码，结合三次记录总结省力杠杆与费力杠杆的判断方法。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('mechanics', { mode: 'lever', pivot: 0.6, leftWeights: 2, rightWeights: 3 }),
        stageActionLabel: '📊 对照归纳规律'
      }
    ];
  }

  if (engine === 'mechanics' && mode === 'cart') {
    return [
      {
        id: 'act-1',
        title: '第 1 幕 · 小拉力发车计时基准',
        goal: '在光滑木板赛道使用 1.0 N 牵引力发车，记录 2 米用时基准。',
        teacherSay: '先用 1.0 N 牵引力拉动小车走完 2 米赛道，记住秒表记下的运动时间。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('mechanics', { mode: 'cart', surface: 'wood', pullForce: 1.0, start: true, reset: true }),
        stageActionLabel: '🏎️ 基准拉力发车'
      },
      {
        id: 'act-2',
        title: '第 2 幕 · 增大拉力对比运动快慢',
        goal: '保持赛道表面不变，将牵引力增大到 2.2 N，观察相同距离用时缩短。',
        teacherSay: '赛道和起点都不变，只把牵引力增大到 2.2 N，观察小车到达终点的时间有什么变化。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('mechanics', { mode: 'cart', surface: 'wood', pullForce: 2.2, start: true }),
        stageActionLabel: '⚡ 增大拉力对比'
      },
      {
        id: 'act-3',
        title: '第 3 幕 · 粗糙毛巾阻力对照归纳',
        goal: '保持 2.2 N 牵引力不变换用粗糙毛巾表面，归纳力与运动快慢的关系。',
        teacherSay: '这次保持牵引力 2.2 N 不变，换上粗糙毛巾面再跑一次，比较摩擦阻力如何影响小车速度。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('mechanics', { mode: 'cart', surface: 'towel', pullForce: 2.2, start: true }),
        stageActionLabel: '🧱 粗糙阻力对照'
      }
    ];
  }

  if (engine === 'optics' && mode === 'shadow') {
    return [
      {
        id: 'act-1',
        title: '第 1 幕 · 上午低太阳角长影观察',
        goal: '设置上午太阳高度 35°、方位偏东，观察影子朝向西方且较长。',
        teacherSay: '上午太阳从东方升起、高度较低，注意看立杆影子落在哪个方向、长度是多少？',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('optics', { mode: 'shadow', sunAltitude: 35, sunAzimuth: 135, reset: true }),
        stageActionLabel: '🌅 上午阳光影子'
      },
      {
        id: 'act-2',
        title: '第 2 幕 · 正午高太阳角短影对比',
        goal: '将太阳高度调至 75° 正午方位，实证太阳越高影子越短。',
        teacherSay: '到了正午太阳升到最高处，影子发生了什么变化？对比上午和正午的数据记录。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('optics', { mode: 'shadow', sunAltitude: 75, sunAzimuth: 180 }),
        stageActionLabel: '☀️ 正午影子对照'
      },
      {
        id: 'act-3',
        title: '第 3 幕 · 下午太阳西斜影长规律归纳',
        goal: '切到下午太阳高度 35°、方位偏西，归纳一天中影子“长—短—长”变化规律。',
        teacherSay: '下午太阳偏西落下，影子重新拉长并指向东方；请结合三次观察归纳影子方向与长短规律。',
        inquiryMode: 'standard',
        faultType: null,
        control: sanitizeControl('optics', { mode: 'shadow', sunAltitude: 35, sunAzimuth: 225 }),
        stageActionLabel: '🌇 下午归位总结'
      }
    ];
  }

  const title = lesson?.title || '科学探究实验';
  const blueprint = lesson?.interactionBlueprint || '调节核心变量，观察 3D 现象变化并记录实验数据。';
  return [
    {
      id: 'act-1',
      title: `第 1 幕 · 情境导入与《${title}》初始观察`,
      goal: `认识《${title}》核心实验器材与初始状态，提出可检验的科学猜想。`,
      teacherSay: `今天我们来探究《${title}》。先观察 3D 实验台里的器材布局，猜一猜改变关键条件会出现什么现象？`,
      inquiryMode: 'standard',
      faultType: null,
      control: { reset: true },
      stageActionLabel: '🎬 导入初始场景'
    },
    {
      id: 'act-2',
      title: '第 2 幕 · 单一变量调节与对比实测',
      goal: blueprint,
      teacherSay: `现在保持其他条件不变，只改变一个核心变量：${blueprint} 请把观察到的变化记入实验表。`,
      inquiryMode: 'standard',
      faultType: null,
      control: { reset: true },
      stageActionLabel: '🔬 变量对比演示'
    },
    {
      id: 'act-3',
      title: '第 3 幕 · 证据汇总与规律归纳',
      goal: '对比多组实验现象与数据，用自己的话总结本课科学规律。',
      teacherSay: '对照刚才记录的多组数据，说一说是什么条件改变了实验结果，背后的科学道理是什么？',
      inquiryMode: 'standard',
      faultType: null,
      control: { reset: true },
      stageActionLabel: '📝 归纳实验规律'
    }
  ];
}

export function getDefaultPlaybookForLesson(lesson, direction = null, focusFaultId = null, goalText = '') {
  const { engine, mode } = inferEngineAndMode(lesson, direction);
  const isFaultEngine = Object.keys(lessonFaults(engine, mode)).length > 0;

  const acts = isFaultEngine
    ? buildFaultEnginePlaybook(lesson, engine, mode, focusFaultId, goalText)
    : buildNonFaultPlaybook(lesson, engine, mode);

  return {
    lessonId: lesson?.id || 'custom',
    ...(STUDIO_MODES[mode] && { studioMode: mode }),
    title: `《${lesson?.title || '科学探究'}》课堂 3D 演练剧本`,
    goalSummary: goalText
      ? `围绕“${goalText}”编排 ${acts.length} 幕交互式 3D 教学流程。`
      : `为《${lesson?.title || '本课'}》自动编排 ${acts.length} 幕课堂 3D 演练流程。`,
    source: 'local',
    acts
  };
}

function getAllLessonEntries() {
  const entries = [];
  for (const volume of TEXTBOOK_VOLUMES) {
    for (const unit of volume.units) {
      for (const lesson of unit.lessons) {
        entries.push({ volume, unit, lesson });
      }
    }
  }
  return entries;
}

function detectPreferredVolumeIds(goalText) {
  const ids = new Set();
  for (const hint of VOLUME_HINTS) {
    if (hint.pattern.test(goalText)) ids.add(hint.id);
  }
  const gradeOnly = [
    { ids: ['1b'], pattern: /一年级|1年级/ },
    { ids: ['2a', '2b'], pattern: /二年级|2年级/ },
    { ids: ['3a', '3b'], pattern: /三年级|3年级/ },
    { ids: ['4a', '4b'], pattern: /四年级|4年级/ },
    { ids: ['5a', '5b'], pattern: /五年级|5年级/ },
    { ids: ['6a', '6b'], pattern: /六年级|6年级/ }
  ];
  for (const item of gradeOnly) {
    if (item.pattern.test(goalText)) {
      item.ids.forEach((id) => ids.add(id));
    }
  }
  return ids;
}

function extractBookTitle(goalText) {
  const match = /《([^》]+)》/.exec(goalText);
  return match ? match[1].trim() : '';
}

function matchTextbookLesson(goalText, includeKeywords = true) {
  const text = String(goalText || '').trim();
  if (!text) return null;

  const demoMatch = AGENT_DEMO_PROMPTS.find((item) => item.goalText === text || item.chipLabel === text);
  if (demoMatch) {
    const loc = getLessonLocationById(demoMatch.lessonId);
    if (loc) return { location: loc, focusFaultId: demoMatch.focusFaultId };
  }

  const entries = getAllLessonEntries();
  const preferredVolumes = detectPreferredVolumeIds(text);
  const bookTitle = extractBookTitle(text);

  if (bookTitle) {
    const candidates = entries.filter(({ lesson }) => {
      const title = lesson.title;
      return title === bookTitle
        || title.includes(bookTitle)
        || (bookTitle.length >= 2 && bookTitle.includes(title));
    });
    if (candidates.length) {
      candidates.sort((a, b) => {
        const aExact = a.lesson.title === bookTitle ? 1 : 0;
        const bExact = b.lesson.title === bookTitle ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
        const aVol = preferredVolumes.has(a.volume.id) ? 1 : 0;
        const bVol = preferredVolumes.has(b.volume.id) ? 1 : 0;
        if (aVol !== bVol) return bVol - aVol;
        return b.lesson.title.length - a.lesson.title.length;
      });
      return { location: candidates[0], focusFaultId: null };
    }
  }

  const titleMatches = entries.filter(({ lesson }) => text.includes(lesson.title));
  if (titleMatches.length) {
    titleMatches.sort((a, b) => {
      const aVol = preferredVolumes.has(a.volume.id) ? 1 : 0;
      const bVol = preferredVolumes.has(b.volume.id) ? 1 : 0;
      if (aVol !== bVol) return bVol - aVol;
      return b.lesson.title.length - a.lesson.title.length;
    });
    return { location: titleMatches[0], focusFaultId: null };
  }

  const unitMatches = entries.filter(({ unit }) => {
    const name = unit.title.replace(/^第[^\s]+单元\s*/, '');
    // Short names such as 水 and 电路 also occur in ordinary science questions.
    return text === name || bookTitle === name || text.includes(unit.title)
      || text.includes(`${name}单元`) || (name.length > 2 && text.includes(name));
  });
  if (unitMatches.length) {
    unitMatches.sort((a, b) => Number(preferredVolumes.has(b.volume.id)) - Number(preferredVolumes.has(a.volume.id))
      || b.unit.title.length - a.unit.title.length);
    return { location: unitMatches[0], focusFaultId: null };
  }
  if (!includeKeywords) return null;

  for (const rule of KEYWORD_LESSON_RULES) {
    if (rule.pattern.test(text)) {
      const loc = getLessonLocationById(rule.lessonId);
      if (loc) return { location: loc, focusFaultId: null };
    }
  }

  return null;
}

export function isScienceQuestion(text) {
  return /为什么|为何|怎么|怎样|如何|什么|多少|哪[个些里]|会不会|是不是|能不能|[吗呢么][？?。！!\s]*$|[？?]|请问|说说|讲讲|解释|(?:直接)?告诉我|标准答案|正确答案|给我.{0,14}(?:答案|结论)/.test(text);
}

export function classifyHomeIntent(text) {
  return hasExplicitPrepIntent(text) || !isScienceQuestion(text) ? 'prep' : 'question';
}

const HOME_TOOLS = {
  prep_builtin: '备课与内置实验',
  generate_3d: '生成 3D 模型',
  student_inquiry: '科学探究对话'
};
const HOME_BUILD_WORDS = /生成|做个|做一个|建一个|制作|演示|模型|3d|实验台/i;

function hasExplicitPrepIntent(text) {
  return HOME_BUILD_WORDS.test(text) || /备课|备.{0,5}节|教案|课件|剧本|PPT|教学设计|实验单/i.test(text)
    || Boolean(matchTextbookLesson(text, false));
}

export async function decideHomeRoute(goal, { callChatApi, previousQuestion, forceBuild, signal } = {}) {
  const localMatch = matchTextbookLesson(goal);
  const lesson = localMatch?.location.lesson;
  const explicitPrep = hasExplicitPrepIntent(goal);
  const needsSandbox = lesson ? lesson.presetEngine === 'ai_sandbox' : forceBuild || HOME_BUILD_WORDS.test(goal);
  const tool = !forceBuild && !explicitPrep && isScienceQuestion(goal) ? 'student_inquiry'
    : needsSandbox ? 'generate_3d' : 'prep_builtin';
  const local = { tool, lessonId: lesson?.id, reason: `本地识别为「${HOME_TOOLS[tool]}」` };
  if (forceBuild || !callChatApi) return local;

  const catalog = getAllLessonEntries().map(({ lesson, unit }) =>
    `${lesson.id} ${lesson.title} [${unit.title}]`).join('\n');
  try {
    const { content } = await withTimeout(3500, requestSignal => callChatApi({
      systemPrompt: `你是小科智教首页意图路由器。只选工具，不回答用户的问题，不生成 HTML 或剧本。\n` +
        `prep_builtin：教材目录的 61 节课均为内置精修 3D 实验。备课、教案、剧本、PPT 或生成 3D 模型，只要命中教材课就选此工具并返回对应 lessonId。\n` +
        `generate_3d：仅用于教材目录外全新主题的建模或实验生成，返回简短 topic，lessonId 为 null。\n` +
        `student_inquiry：科学原理、追问或索要答案，且没有备课或生成需求。仅提到电路等学科词也可以是问题。\n` +
        `返回 JSON：{"tool":"工具名","lessonId":null,"topic":null,"reason":"一句中文判断理由"}。课 ID 只能从以下目录选取：\n${catalog}`,
      messages: [{ role: 'user', content: JSON.stringify({ goal, previousQuestion }) }],
      responseFormat: 'json', temperature: 0, maxTokens: 180,
      signal: requestSignal
    }), signal);
    const route = extractJsonObject(content);
    if (typeof route?.tool !== 'string' || !Object.hasOwn(HOME_TOOLS, route.tool)
      || typeof route.reason !== 'string' || !route.reason.trim()) return local;
    if (route.tool === 'student_inquiry' && explicitPrep) return local;
    const target = route.lessonId ? getLessonLocationById(route.lessonId)?.lesson : null;
    const topic = typeof route.topic === 'string' ? route.topic.trim().slice(0, 80) : '';
    if (route.lessonId && !target) return local;
    if (route.tool === 'generate_3d' && target && target.presetEngine !== 'ai_sandbox') route.tool = 'prep_builtin';
    if (route.tool === 'generate_3d' && !target && !topic) return local;
    if (route.tool === 'prep_builtin' && ((target || lesson)?.presetEngine === 'ai_sandbox')) return local;
    return { tool: route.tool, lessonId: target?.id, topic, reason: `🧠 ${route.reason.trim().slice(0, 140)}` };
  } catch {
    return local;
  }
}

function inferCustomMeta(topicText, context = {}) {
  const text = String(topicText || '');
  let gradeBandId = context.gradeBandId || '3-4';
  if (/一年级|二年级|一上|一下|二上|二下|第一学段/.test(text)) gradeBandId = '1-2';
  else if (/五年级|六年级|五上|五下|六上|六下|第三学段/.test(text)) gradeBandId = '5-6';
  else if (/三年级|四年级|三上|三下|四上|四下|第二学段/.test(text)) gradeBandId = '3-4';

  let coreConceptId = Number(context.coreConceptId) || 3;
  if (/工程|设计|制作|搭建|降落伞|纸桥|塔台|小船/.test(text)) coreConceptId = 13;
  else if (/电|磁|热|能量|光/.test(text)) coreConceptId = 4;
  else if (/宇宙|太阳|月亮|月球|行星|日食|月食/.test(text)) coreConceptId = 9;
  else if (/地球|火山|地震|岩石|土壤|天气|气温/.test(text)) coreConceptId = 10;
  else if (/生物|植物|动物|细胞|呼吸|消化|心脏/.test(text)) coreConceptId = 5;
  else if (/反应|生锈|小苏打|醋|溶解|沸腾|蒸发|水|空气/.test(text)) coreConceptId = 2;
  else if (/力|运动|速度|滑轮|杠杆|斜面|单摆|摩擦/.test(text)) coreConceptId = 3;

  if (!CORE_CONCEPTS.some((c) => c.id === coreConceptId)) coreConceptId = 3;
  return { coreConceptId, gradeBandId };
}

function buildCustomLessonLocation(goalText, context = {}) {
  const bookTitle = extractBookTitle(goalText);
  const cleanTopic = (bookTitle && /(?:备一节|备课|设计|生成)/.test(goalText))
    ? bookTitle
    : String(goalText || '').trim() || '自定义科学探究实验';
  const { coreConceptId, gradeBandId } = inferCustomMeta(goalText, context);
  const customLocation = createCustomLesson(cleanTopic, coreConceptId, gradeBandId);

  if (customLocation.lesson.presetEngine === 'ai_sandbox') {
    if (/光学|平面镜|反射|小孔|激光|影子|日晷/.test(cleanTopic)) {
      customLocation.lesson.presetEngine = 'optics';
    } else if (/力学|测力计|杠杆|斜面|摩擦力/.test(cleanTopic)) {
      customLocation.lesson.presetEngine = 'mechanics';
    }
  }
  return customLocation;
}

function extractJsonObject(raw) {
  const str = String(raw || '').trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(str);
  const candidate = fenced ? fenced[1].trim() : str;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  return JSON.parse(candidate.slice(start, end + 1));
}

async function tryRefinePlaybookWithLiveAi(playbook, { goalText, lesson, coreConcept, callChatApi }) {
  try {
    const res = await withTimeout(8000, signal => callChatApi({
      systemPrompt: '你是小学科学教研智能体。请基于给定的分幕剧本 JSON，只润色每幕的 title、goal、teacherSay 和总 goalSummary，使其更贴合教师输入的备课需求；严禁修改 id、inquiryMode、faultType、control 或增删幕数。必须返回合法 JSON 对象：{"goalSummary":"...","acts":[{"id":"act-1","title":"...","goal":"...","teacherSay":"..."}]}。',
      messages: [{
        role: 'user',
        content: JSON.stringify({
          goalText,
          lessonTitle: lesson.title,
          coreConcept: `${coreConcept.id}. ${coreConcept.name}`,
          acts: playbook.acts.map(({ id, title, goal, teacherSay, inquiryMode, faultType }) => ({
            id, title, goal, teacherSay, inquiryMode, faultType
          }))
        })
      }],
      responseFormat: 'json',
      temperature: 0.35,
      signal
    }));

    const content = typeof res === 'string' ? res : res?.content;
    const parsed = extractJsonObject(content);
    if (!parsed || !Array.isArray(parsed.acts) || parsed.acts.length === 0) {
      return { playbook, source: 'local' };
    }

    let refinedAny = false;
    const nextActs = playbook.acts.map((baseAct, idx) => {
      const candidate = parsed.acts.find((item) => item && item.id === baseAct.id) || parsed.acts[idx];
      if (!candidate || typeof candidate !== 'object') return baseAct;
      const next = { ...baseAct };
      for (const field of ['title', 'goal', 'teacherSay']) {
        if (typeof candidate[field] === 'string' && candidate[field].trim()) {
          next[field] = candidate[field].trim().slice(0, 220);
          refinedAny = true;
        }
      }
      return next;
    });

    if (!refinedAny) return { playbook, source: 'local' };

    const nextGoalSummary = typeof parsed.goalSummary === 'string' && parsed.goalSummary.trim()
      ? parsed.goalSummary.trim().slice(0, 140)
      : playbook.goalSummary;

    return {
      source: 'live',
      playbook: {
        ...playbook,
        goalSummary: nextGoalSummary,
        source: 'live',
        acts: nextActs
      }
    };
  } catch {
    return { playbook, source: 'local' };
  }
}

export async function planLessonWithAgent(goalText, context = {}, options = {}) {
  const cleanGoal = String(goalText || '').trim();
  const matched = matchTextbookLesson(cleanGoal);
  const route = options.route;
  const routedLocation = getLessonLocationById(route?.lessonId);
  const customSandbox = route?.tool === 'generate_3d' && !routedLocation;
  const location = routedLocation || (!customSandbox && matched?.location);
  const isCustom = !location;
  const lessonLocation = location || buildCustomLessonLocation(customSandbox && route.topic ? route.topic : cleanGoal, context);
  const lesson = lessonLocation.lesson;
  if (customSandbox) lesson.presetEngine = 'ai_sandbox';
  const coreConcept = getCoreConceptById(lesson.coreConceptId);
  const crossConcept = getCrossConceptByName(lesson.crossConcept);
  const gradeBand = GRADE_BANDS[lessonLocation.volume.gradeBand] || GRADE_BANDS['3-4'];

  const directions = getFallbackDirections(lesson, coreConcept, gradeBand);
  const direction = directions.find((d) => d.recommended) || directions[0];
  const { engine, mode } = inferEngineAndMode(lesson, direction);

  const matchedFaults = matchFaultIds(engine, mode, cleanGoal, matched?.focusFaultId || null);
  const matchedFaultId = matchedFaults[0] || null;

  let playbook = getDefaultPlaybookForLesson(lesson, direction, matchedFaultId, cleanGoal);
  let source = 'local';

  if (options?.liveMode && typeof options.callChatApi === 'function') {
    const refined = await tryRefinePlaybookWithLiveAi(playbook, {
      goalText: cleanGoal || lesson.title,
      lesson,
      coreConcept,
      callChatApi: options.callChatApi
    });
    playbook = refined.playbook;
    source = refined.source;
  }

  const verifiedIds = Array.isArray(options?.verifiedTemplateIds) ? options.verifiedTemplateIds : [];
  const hasVerifiedTemplate = lesson.presetEngine === 'ai_sandbox' && verifiedIds.includes(lesson.id);
  const faultLabel = matchedFaultId ? lessonFaults(engine, mode)[matchedFaultId]?.label : null;

  const toolSteps = [
    {
      id: 'search_curriculum',
      label: '检索 2022 课标与教材知识库',
      summary: isCustom
        ? `保留自定义课题「${lesson.title}」（${gradeBand.label} · ${coreConcept.id}. ${coreConcept.name}）`
        : `命中${lessonLocation.volume.label}《${lesson.title}》（${coreConcept.id}. ${coreConcept.name}${faultLabel ? ` · 重点错因：${faultLabel}` : ''}）`
    },
    {
      id: 'compose_playbook',
      label: '编排智能体课堂 3D 演练剧本',
      summary: `生成 ${playbook.acts.length} 幕剧本（${playbook.acts.map((a) => (
        a.inquiryMode === 'trial' ? '正向试错' : a.inquiryMode === 'mystery' ? '逆向破案' : '规范探究'
      )).join(' → ')}）${source === 'live' ? ' · 已由实时 AI 润色话术' : ''}`
    },
    {
      id: 'configure_3d_stage',
      label: '装配 3D 实验台与预设参数',
      summary: `已选择「${direction.engineLabel}」· ${direction.title}${hasVerifiedTemplate ? '（命中已审核 3D 模板）' : ''}`
    },
    {
      id: 'prepare_artifacts',
      label: '就绪备课教案、白板与 PPT 导出',
      summary: `已同步 ${playbook.acts.length} 幕白板翻页控制、A4 打印教案表与单页互动 PPT`
    }
  ];

  return {
    goalText: cleanGoal || lesson.title,
    lessonLocation,
    lesson,
    isCustom,
    direction,
    coreConcept,
    crossConcept,
    gradeBand,
    matchedFaultId,
    toolSteps,
    playbook,
    source
  };
}
