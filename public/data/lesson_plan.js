import { STUDIO_MODES, studioFaults, studioCases } from './studio_lessons.js';
import { FAULTS, FAULT_CASES, REFLECTION_CASES } from './fault_inquiry.js';

export const CLASSROOM_FLOW = ['情境引入', '标准实验操作', '易错对比 / 翻车辨析', '实证归纳规律'];

export function lessonFaults(engine, mode) {
  if (STUDIO_MODES[mode]?.engine === engine) return studioFaults(mode);
  if (engine === 'mechanics' && mode !== 'inclined_plane') return {};
  if (engine === 'optics') {
    if (mode === 'straight') return { misaligned_card: FAULTS.optics.misaligned_card };
    if (mode === 'reflect') return { wrong_mirror_angle: FAULTS.optics.wrong_mirror_angle, diffuse_paper: FAULTS.optics.diffuse_paper };
    return {};
  }
  return FAULTS[engine] || {};
}

export function lessonCases(engine, mode) {
  if (STUDIO_MODES[mode]?.engine === engine) return studioCases(mode);
  return engine === 'optics' && mode === 'reflect' ? REFLECTION_CASES : FAULT_CASES[engine] || [];
}

const trialQuestions = {
  short: '沿着跨接导线找一圈，电流有没有经过灯丝？',
  reverse_battery: '对照电池上的加减号，两节电池在中间分别是哪一极相接？',
  mixed_variables: '看到两组次数不同，怎样安排下一组实验，才能判断摆重是否影响快慢？',
  push_release: '被推过的摆锤是怎样碰到立柱的？这轮数据还能和正常松手的那组比吗？',
  jerky_pull: '从侧面看，测力计和斜面平行吗？要怎样拉，指针才稳定？',
  diffuse_paper: '保持光源和标靶不动，换回平面镜后，原先散开的光有什么变化？',
  steep_rough: '如果只改变斜面的倾角，木块和表面应该怎样设置才能公平比较？'
};

const observationNotes = {
  '3b-u1-l3': [
    ['只看谁先到终点', '两辆小车的起点、终点和出发时刻都一样吗？', '固定距离，分别计时，比较谁用时更短。'],
    ['把一次计时当作定论', '重复走同一段路时，三次读数都一样吗？', '用相同计时规则重复测量，再比较多组读数。']
  ],
  '3b-u3-l1': [
    ['影子总朝向太阳', '把光源移到物体另一边，桌上的影子移向哪里？', '沿光源和物体连线观察，影子落在背光一侧。'],
    ['同一物体的影子一样长', '光源位置变高后，影子的末端更靠近物体还是更远？', '固定物体，只改变光源高度，对照影长。']
  ],
  '3b-u3-l2': [
    ['月相由地球挡光造成', '从地球位置看过去，月球的哪一部分仍然被太阳照亮？', '一般月相源于观察角度不同，月食才涉及地球的影子。'],
    ['月相只看亮面大小', '上弦月和下弦月都亮一半，亮面方向一样吗？', '保持从地球观察的视角，记录亮面大小和朝向。']
  ],
  '4a-u3-l1': [
    ['挂更多砝码却同时更换小车', '如果只想知道拉力的作用，哪几项条件必须保持不变？', '固定小车、道路和起点，只改变悬挂砝码。'],
    ['把路程变长当成小车跑得更快', '两次都在同一位置停止计时，哪次用时更短？', '比较相同距离内的用时，或相同时间内的距离。']
  ],
  '5a-u2-l2': [
    ['地壳和地幔一样厚', '转动剖面，贴着地表的薄层和里面的厚层各在哪里？', '从外到内定位地壳、地幔和地核，再比较各层的相对厚度。'],
    ['模型的颜色就是地球内部的真实颜色', '把模型的颜色换掉，各层的位置和厚度会变吗？', '用颜色标识结构，说明剖面是依据证据建立的示意模型。']
  ],
  '6a-u2-l1': [
    ['把地球模型当成等比例实物', '模型上的陆地凸起若按比例缩小，还会这么明显吗？', '用地球模型解释地表特征，区分示意形状与真实尺度。'],
    ['只从一个视角判断海陆分布', '转到另一半球后，海洋与陆地分布看起来还一样吗？', '转动球体观察不同半球，并在同一尺度下比较海陆分布。']
  ],
  '6a-u3-l3': [
    ['两边钩码一样多就能平衡', '两边各挂一个钩码，把其中一个远离支点，会发生什么？', '从支点分别数格，同时比较钩码数量和离支点的距离。'],
    ['把离杆端的距离当成力臂', '手指点住杠杆转动的位置，格数应该从哪儿开始数？', '每次从支点数到挂点，并用相同格距记录。']
  ],
  '6b-u3-l1': [
    ['太阳是最大的行星', '沿八颗行星的轨道看，它们共同绕着哪一颗天体？', '太阳是恒星，八颗行星围绕太阳公转。'],
    ['把屏幕里的行星大小和间距当成真实比例', '如果照真实间距画在同一张图里，还能看清每颗行星吗？', '用模型认识太阳系成员的位置关系，用资料比较真实尺度。']
  ],
  '6b-u3-l2': [
    ['离太阳近的行星一定更大', '比较水星和木星，哪颗离太阳更近，哪颗直径更大？', '把离太阳的距离和行星直径分列，用数据分别排序。'],
    ['所有行星都有相同公转周期', '同时开始观察一颗内行星和一颗外行星，谁先绕完一圈？', '标出共同起点，比较走完一周的时间，并注明模型速度为演示设置。']
  ],
  '6b-u3-l3': [
    ['日食时地球挡在太阳和月球之间', '从地球上看，哪一个天体挡住了太阳？', '用太阳—月球—地球的位置关系解释日食。'],
    ['每逢新月都会发生日食', '如果月球从日地连线上方经过，影子还能落到地球上吗？', '只有月球、太阳和地球足够对齐，月影才可能落在地球上。']
  ]
};

export function buildLessonNotes(lesson, direction) {
  const engine = direction?.engineType || lesson.presetEngine;
  const mode = direction?.initialPreset?.mode;
  const cases = lessonCases(engine, mode);
  const faults = Object.entries(lessonFaults(engine, mode));
  if (faults.length) {
    return faults.map(([id, fault]) => ({
      id,
      ...fault,
      question: fault.question || trialQuestions[id] || cases.find((entry) => entry.fault === id)?.hints.find(Boolean)
    }));
  }
  return (observationNotes[lesson.id] || []).map(([label, question, correction]) => ({ label, question, correction }));
}
