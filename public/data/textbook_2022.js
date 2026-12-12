import { STUDIO_LESSONS } from './studio_lessons.js';

export const ENGINE_OVERVIEW = '10 大通用 3D 实验引擎 · 驱动 61 节高频实验课';

export const CORE_CONCEPTS = [
  { id: 1, name: '物质的结构与性质', domain: '物质科学', focus: '识别物体的材料、特征、状态变化与基本属性' },
  { id: 2, name: '物质的变化与化学反应', domain: '物质科学', focus: '区分物理变化与化学变化，观察产生新物质的现象' },
  { id: 3, name: '物质的运动与相互作用', domain: '物质科学', focus: '描述运动方式、时间测量、声音、光及力的相互作用' },
  { id: 4, name: '能的转化与能量守恒', domain: '物质科学', focus: '认识电、磁、热、光等能量形式及其相互转化' },
  { id: 5, name: '生命系统的构成层次', domain: '生命科学', focus: '从细胞、器官到动植物个体的结构认识与分类' },
  { id: 6, name: '生物体的稳态与调节', domain: '生命科学', focus: '理解呼吸、消化、循环及人体健康调节机制' },
  { id: 7, name: '生物与环境的相互关系', domain: '生命科学', focus: '探究生物适应环境、食物链与生态平衡' },
  { id: 8, name: '生命的延续与进化', domain: '生命科学', focus: '观察生命周期、繁殖发育、遗传与生物多样性' },
  { id: 9, name: '宇宙中的地球', domain: '地球与宇宙', focus: '理解昼夜四季、太阳系与宇宙天体尺度' },
  { id: 10, name: '地球系统', domain: '地球与宇宙', focus: '认识天气变化、岩石土壤、地球内部圈层与地表演化' },
  { id: 11, name: '人类活动与环境', domain: '地球与宇宙', focus: '关注资源利用、环境保护与可持续发展' },
  { id: 12, name: '技术、工程与社会', domain: '技术与工程', focus: '体会工具革新、制造工艺与社会发展的联系' },
  { id: 13, name: '工程设计与物化', domain: '技术与工程', focus: '经历明确问题、设计方案、制作模型与测试改进流程' }
];

export const CROSS_CONCEPTS = [
  { id: '物质与能量', name: '物质与能量', desc: '追踪物质形态转变与能量传递、转化的线索' },
  { id: '结构与功能', name: '结构与功能', desc: '建立物体内部结构、外形特征与功能之间的因果联系' },
  { id: '系统与模型', name: '系统与模型', desc: '将复杂对象拆解为相互关联的要素并构建可视化模型' },
  { id: '稳定与变化', name: '稳定与变化', desc: '观测现象随时间或条件改变的规律与平衡状态' }
];

export const GRADE_BANDS = {
  '1-2': {
    id: '1-2',
    label: '1–2 年级（第一学段）',
    goal: '初步分辨事实与生活观察',
    detail: '在教师引导下用感官观察并如实描述自然现象，区分“观察到的事实”与“主观猜测”，培养基本探究兴趣。'
  },
  '3-4': {
    id: '3-4',
    label: '3–4 年级（第二学段）',
    goal: '围绕单一变量寻找实证',
    detail: '能提出可探究的科学问题，运用对比实验控制单一变量，借助测量工具记录现象与数据并形成有证据的解释。'
  },
  '5-6': {
    id: '5-6',
    label: '5–6 年级（第三学段）',
    goal: '制定完整探究方案与系统建模',
    detail: '能独立设计多步骤定量实验或工程迭代方案，运用 3D 模型、数据分析与逻辑推理阐释系统运行规律。'
  }
};

export const TEXTBOOK_EDITION = { id: 'jk', name: '教科版 · 2022 新课标实验课精选', shortName: '教科版' };

export const TEXTBOOK_VOLUMES = [
  {
    id: '1b',
    grade: 1,
    semester: '下册',
    label: '一年级下',
    gradeBand: '1-2',
    units: [
      {
        id: '1b-u1',
        title: '第一单元 身边的物体',
        lessons: [
          {
            id: '1b-u1-l2',
            title: '谁轻谁重',
            coreConceptId: 1,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['托盘天平', '同体积不同材质的积木', '砝码'],
            interactionBlueprint: '拖积木到左盘并逐个向右盘加砝码，观察指针偏向和恢复平衡时的读数。',
            summary: '经历“猜一猜—掂一掂—称一称”的过程，体会简易天平测量的客观性。',
            pedagogyTip: '先让学生动手掂一掂，再用 3D 简易天平演示大小相同但材质不同物体的轻重对比。',
            keyVariables: ['左侧物体', '右侧回形针数量']
          }
        ]
      }
    ]
  },
  {
    id: '2a',
    grade: 2,
    semester: '上册',
    label: '二年级上',
    gradeBand: '1-2',
    units: [
      {
        id: '2a-u1',
        title: '第一单元 我们的地球家园',
        lessons: [
          {
            id: '2a-u1-l3',
            title: '太阳的位置和方向',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'optics',
            equipmentList: ['太阳位置灯', '指南针', '立杆', '方位地垫'],
            interactionBlueprint: '拖时间滑块，读指南针并记录太阳方位与立杆影子方位，比较上午、中午和下午。',
            summary: '关联清晨、中午、傍晚太阳在天空中的方位变化与东升西落规律。',
            pedagogyTip: '结合校园操场实测方向，再用 3D 天穹太阳轨迹滑块直观演示全天位置变化。',
            keyVariables: ['时刻滑块(早/中/晚)', '影子方向显示']
          }
        ]
      }
    ]
  },
  {
    id: '2b',
    grade: 2,
    semester: '下册',
    label: '二年级下',
    gradeBand: '1-2',
    units: [
      {
        id: '2b-u1',
        title: '第一单元 磁铁',
        lessons: [
          {
            id: '2b-u1-l1',
            title: '磁铁能吸引什么',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'magnet_sound',
            equipmentList: ['条形磁铁', '钢回形针', '铁钉', '镍片', '铜片', '铝片', '木块', '塑料尺', '橡皮'],
            interactionBlueprint: '将磁铁移到所选样品上方，从同一近距离试吸并提起，记录样品是否离开托盘。',
            summary: '测试磁铁对铁、钴、镍类物体与木头、塑料、铜、铝等物体的吸引情况。',
            pedagogyTip: '先让学生预测再手持磁铁逐个检验，3D 可辅助模拟隔空吸引与非铁磁性对照。',
            keyVariables: ['测试物体切换', '磁铁距离']
          },
          {
            id: '2b-u1-l2',
            title: '磁铁的两极',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'magnet_sound',
            equipmentList: ['红 N 蓝 S 条形磁铁', '悬吊夹架', 'A–E 回形针测试托盘'],
            interactionBlueprint: '同步测试 A–E 五点，记录各位置吸附的数量，并和铁粉/磁感线模型对照。',
            summary: '发现条形磁铁两端磁性最强、中间最弱，识别 N 极与 S 极。',
            pedagogyTip: '用五组回形针比较磁铁各处的磁性，引导学生核对测试距离是否一致。',
            keyVariables: ['磁铁位置', '回形针吸附量']
          },
          {
            id: '2b-u1-l3',
            title: '磁极间的相互作用',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'magnet_sound',
            equipmentList: ['两块红 N 蓝 S 的条形磁铁', '两辆低摩擦小车', '测距刻度'],
            interactionBlueprint: '切换两块磁铁相向的磁极，同时松开两车，比较间距。',
            summary: '探究同极相斥、异极相吸的规律并应用到磁悬浮小车概念中。',
            pedagogyTip: '用两根磁铁体验“推开”和“吸住”。每次只改相向磁极，观察两车间距怎么变。',
            keyVariables: ['左磁极朝向', '右磁极朝向']
          }
        ]
      }
    ]
  },
  {
    id: '3a',
    grade: 3,
    semester: '上册',
    label: '三年级上',
    gradeBand: '3-4',
    units: [
      {
        id: '3a-u1',
        title: '第一单元 水',
        lessons: [
          {
            id: '3a-u1-l1',
            title: '水到哪里去了',
            coreConceptId: 1,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['两只透明水杯', '保鲜膜', '橡皮筋', '温控台'],
            interactionBlueprint: '将等量水倒入两只透明水杯，一杯敞口、一杯用保鲜膜与橡皮筋封口，调节温度与风速推进观察液面高度和保鲜膜内侧水珠变化。',
            summary: '通过敞口杯与保鲜膜封口杯蒸发对照实验，理解水会变成看不见的水蒸气进入空气，以及温度和空气流动对蒸发快慢的影响。',
            pedagogyTip: '重点对照敞口杯液面下降与封口杯保鲜膜内侧凝结小水珠，3D 微观水分子逃逸示意帮助理解看不见的水蒸气（非真实比例）。',
            keyVariables: ['温度高低', '是否加盖/通风']
          },
          {
            id: '3a-u1-l2',
            title: '水沸腾了',
            coreConceptId: 1,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['烧杯', '陶土网', '三脚架', '酒精灯与灯帽', '温度计'],
            interactionBlueprint: '垫上陶土网并用酒精灯外焰加热，连续观察温度计示数攀升至 100℃ 平台期、底部气泡由小变大上升破裂以及灯帽两次盖灭规范。',
            summary: '安全使用酒精灯、陶土网与温度计加热水至 100℃，观察沸腾时大量气泡上升破裂、温度保持不变及白气凝结现象。',
            pedagogyTip: '强调酒精灯外焰加热、用灯帽盖灭（不可嘴吹）及温度计玻璃泡不触底触壁，3D 同步呈现 100℃ 沸腾平台与气泡由小变大破裂。',
            keyVariables: ['加热功率', '温度计读数']
          },
          {
            id: '3a-u1-l3',
            title: '水能溶解多少物质',
            coreConceptId: 1,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['电子秤', '烧杯', '搅拌棒', '定量食盐', '定量小苏打'],
            interactionBlueprint: '在等量等温的水中分别逐份加入定量食盐与小苏打并充分搅拌，记录杯底初次出现未溶固体前各自溶解的份数。',
            summary: '在等量水中分别一份一份加入食盐和小苏打并充分搅拌，实证不同物质在水中的溶解能力不同。',
            pedagogyTip: '引导学生必须等上一份完全溶解后再加下一份并控制等量水，3D 对比展示食盐与小苏打在杯底析出的临界份数差异。',
            keyVariables: ['溶质种类(盐/小苏打)', '加入份数']
          }
        ]
      },
      {
        id: '3a-u2',
        title: '第二单元 空气',
        lessons: [
          {
            id: '3a-u2-l1',
            title: '空气能占据空间吗',
            coreConceptId: 1,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['透明水槽', '底部带纸团的透明杯', '杯底透气孔塞'],
            interactionBlueprint: '将粘有干纸团的透明杯竖直倒扣压入水中观察杯内水面高度，再拔开杯底透气孔塞或倾斜杯口，观察气泡冒出与纸团干湿变化。',
            summary: '倒扣带纸团透明杯压入水中，拔开杯底透气孔塞或倾斜杯口放气后水才涌入，实证看不见的空气确实占据空间。',
            pedagogyTip: '先预测竖直压入杯底后纸团会不会湿，再对比拔塞漏气与倾斜杯口时气泡逃逸、水面上升的动态边界。',
            keyVariables: ['压入深度', '杯底小孔开关']
          },
          {
            id: '3a-u2-l2',
            title: '压缩空气',
            coreConceptId: 1,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['带堵帽的注射器', '活塞', '体积刻度', '水对照管'],
            interactionBlueprint: '堵住注射器管口，分别装入空气或水并推拉活塞，读取体积刻度变化并观察松手后活塞能否回弹。',
            summary: '堵住注射器管口推拉活塞，对比空气容易被压缩和拉伸且松手回弹，而水几乎不可被压缩。',
            pedagogyTip: '3D 注射器刻度与内部空气微粒间距同步联动（非真实比例示意），直观对比气体易压缩有弹性与液体几乎不可压缩的差异。',
            keyVariables: ['介质(空气/水)', '活塞推拉位置']
          },
          {
            id: '3a-u2-l3',
            title: '热空气和冷空气',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['透明热气球罩', '底部热源', '冷热气流示踪粒子', '温度对照框'],
            interactionBlueprint: '开启底部热源加热透明热气球罩内空气，观察罩内热空气上升推动气球升空，并结合冷热气流示踪观察热升冷降循环。',
            summary: '通过透明热气球罩底部加热升空与冷热气流示踪实验，认识空气受热上升、周围冷空气补充的冷热对流原理。',
            pedagogyTip: '注意用火安全，结合 3D 冷热气流示踪箭头与微粒流动（非真实比例示意）直观呈现热升冷降的对流环路。',
            keyVariables: ['热源温度', '气流粒子显示']
          }
        ]
      },
      {
        id: '3a-u3',
        title: '第三单元 天气',
        lessons: [
          {
            id: '3a-u3-l2',
            title: '测量气温',
            coreConceptId: 10,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['百叶箱', '气温计', '太阳直晒对照区', '视角校准标尺'],
            interactionBlueprint: '将气温计放在阴凉通风的百叶箱内等待示数稳定，对比太阳直晒处误差，并切换平视、俯视、仰视检查液柱读数。',
            summary: '学习百叶箱阴凉通风处规范测温，掌握气温计零上零下刻度辨认及“平视液柱顶端”的精确读数法。',
            pedagogyTip: '3D 气温计可放大零上零下刻度并交互检查平视、俯视、仰视产生的读数误差与阳光直晒偏差。',
            keyVariables: ['环境气温', '观测视角校验']
          }
        ]
      }
    ]
  },
  {
    id: '3b',
    grade: 3,
    semester: '下册',
    label: '三年级下',
    gradeBand: '3-4',
    units: [
      {
        id: '3b-u1',
        title: '第一单元 物体的运动',
        lessons: [
          {
            id: '3b-u1-l1',
            title: '运动和位置',
            coreConceptId: 3,
            crossConcept: '系统与模型',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['方格场地', '坐标标尺', '参照标志', '小车'],
            interactionBlueprint: '拖小车并切换参照标志，读小车相对两处参照物的方向和距离。',
            summary: '用方向和距离两个要素准确描述物体相对于参照物的位置变化。',
            pedagogyTip: '通过 3D 校园坐标系拖动参照物与运动小车，理解“运动是相对的”。',
            keyVariables: ['参照物选择', '方向与距离显示']
          },
          {
            id: '3b-u1-l2',
            title: '直线运动和曲线运动',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['直轨', '弧形轨道', '滚珠', '轨迹显示板'],
            interactionBlueprint: '依次释放同一颗滚珠并打开轨迹记录，转动视角比较直线与曲线轨迹。',
            summary: '用直线轨道与弯曲轨道对比小球滚动轨迹，并观察小球冲出桌面后的曲线轨迹。',
            pedagogyTip: '结合桌面击球实验，3D 轨迹拖尾线帮助学生完整追踪抛物线落点。',
            keyVariables: ['轨道类型', '推球初速度']
          },
          {
            id: '3b-u1-l3',
            title: '比较相同距离内运动的快慢',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['小车', '等长赛道', '起终线', '秒表'],
            interactionBlueprint: '在同一赛道给小车设置不同牵引力，点开始计时并比较到达同一终点的时间。',
            summary: '在等长轨道上释放不同坡度或材质的小球，用秒表测量耗时比较速度大小。',
            pedagogyTip: '落实单一变量控制：相同轨道长度下对比时间越短运动越快。',
            keyVariables: ['斜面坡度', '赛跑秒表计时']
          }
        ]
      },
      {
        id: '3b-u3',
        title: '第三单元 太阳、地球和月球',
        lessons: [
          {
            id: '3b-u3-l1',
            title: '阳光下物体的影子',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'optics',
            equipmentList: ['模拟太阳', '大号立杆', '方位网格', '刻度尺'],
            interactionBlueprint: '调节太阳高度角和方位角，观察影子的方向与长度，记录两组数据。',
            summary: '制作简易日晷并记录一天中阳光下小棒影子长短与方向的变化规律。',
            pedagogyTip: '先在晴天操场完成实测记录，再用 3D 日晷模型验证一天中影长“长—短—长”变化。',
            keyVariables: ['太阳高度角/时刻', '日晷阴影轨迹']
          },
          {
            id: '3b-u3-l2',
            title: '月相变化的规律',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'solar_sandbox',
            equipmentList: ['太阳光源', '地球模型', '可调位置的月球球体'],
            interactionBlueprint: '转动月球的轨道位置，查看地面观察窗中的受光月面并记录形状。',
            summary: '模拟月球绕地球公转时被太阳照亮部分的变化，理解农历一个月内月相盈亏。',
            pedagogyTip: '学生在教室“黑屋手电筒”模拟基础上，利用 3D 地球视角切换直观解开月相成因。',
            keyVariables: ['农历日期(初一-三十)', '太空/地球双视角']
          }
        ]
      }
    ]
  },
  {
    id: '4a',
    grade: 4,
    semester: '上册',
    label: '四年级上',
    gradeBand: '3-4',
    units: [
      {
        id: '4a-u1',
        title: '第一单元 声音',
        lessons: [
          {
            id: '4a-u1-l1',
            title: '声音是怎样产生的',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'magnet_sound',
            equipmentList: ['音叉', '橡胶锤', '悬吊乒乓球', '浅水槽'],
            interactionBlueprint: '敲击音叉，观察小球被弹开或水面起涟漪；再按住叉股比较声音和振动变化。',
            summary: '通过拨动钢尺、橡皮筋和敲击音叉碰乒乓球，实证声音是由物体振动产生的。',
            pedagogyTip: '亲手触摸喉咙与音叉振动后，用 3D 慢动作放大微小振动与空气声波疏密传递。',
            keyVariables: ['接触小球或水面', '叉股是否被按住']
          },
          {
            id: '4a-u1-l2',
            title: '声音的强与弱',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'magnet_sound',
            equipmentList: ['钢尺', '桌沿夹具', '振幅显示窗'],
            interactionBlueprint: '保持钢尺伸出长度不变，分别轻拨和重拨，比较声音强弱和波形高度。',
            summary: '用同一把钢尺对比不同拨动力度，观察振动幅度越大时声音是否更强。',
            pedagogyTip: '始终让夹口对齐同一刻度，从相同距离听，再对比波形的高低。',
            keyVariables: ['拨动力度(轻/中/重)', '振幅可视化']
          },
          {
            id: '4a-u1-l3',
            title: '声音的高与低',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'magnet_sound',
            equipmentList: ['厘米刻度钢尺', '桌边夹具', '三音铝片琴', '频率波形显示窗'],
            interactionBlueprint: '移动夹具改变钢尺伸出长度，拨动同一钢尺并比较振动频率和音高。',
            summary: '改变钢尺伸出桌面的长度或铝片琴长短，探究音高与物体振动快慢的关系。',
            pedagogyTip: '重点区分“声音强弱(振幅)”与“声音高低(频率)”两个极易混淆的概念。',
            keyVariables: ['钢尺伸出长度', '振动频率波形']
          }
        ]
      },
      {
        id: '4a-u2',
        title: '第二单元 呼吸与消化',
        lessons: [
          {
            id: '4a-u2-l1',
            title: '感受我们的呼吸',
            coreConceptId: 6,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'life_micro',
            equipmentList: ['透明胸腔模型', '气管', '双气囊', '膈膜拉柄'],
            interactionBlueprint: '上下拖动膈膜拉柄，跟踪胸腔体积和双肺气囊的同步变化。',
            summary: '观察吸气和呼气时胸廓、膈肌与肺的协同运动，制作模拟肺呼吸装置。',
            pedagogyTip: '先让学生按住肋骨深呼吸体验，再用 3D 胸腔剖面联动下拉膈肌演示气压变化。',
            keyVariables: ['呼吸状态(吸气/呼气)', '膈肌位移幅度']
          },
          {
            id: '4a-u2-l3',
            title: '食物在身体里的旅行',
            coreConceptId: 6,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'life_micro',
            equipmentList: ['消化道剖面模型', '食团', '路径指示器'],
            interactionBlueprint: '拖食团经过口腔、食管、胃和小肠，点击各处观察食团在该段发生的变化。',
            summary: '认识口腔、食道、胃、小肠、大肠各消化器官的位置及食物在体内的消化路径。',
            pedagogyTip: '3D 人体消化系统透视可让食物颗粒沿器官逐段行进并弹出蠕动与吸收原理。',
            keyVariables: ['食物追踪进度', '消化器官高亮']
          }
        ]
      },
      {
        id: '4a-u3',
        title: '第三单元 运动和力',
        lessons: [
          {
            id: '4a-u3-l1',
            title: '让小车运动起来',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['小车', '牵引装置', '刻度赛道', '秒表'],
            interactionBlueprint: '给同一辆小车施加不同牵引力，按下发车并比较走完同样距离的时间。',
            summary: '用垫圈重力拉动小车，探究拉力大小与小车运动快慢之间的关系。',
            pedagogyTip: '控制小车自重与桌面不变，逐个增加垫圈实测到达终点的时间。',
            keyVariables: ['垫圈数量(拉力)', '终点计时']
          },
          {
            id: '4a-u3-l2',
            title: '运动与摩擦力',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['木块', '光滑木板', '粗糙毛巾', '弹簧测力计'],
            interactionBlueprint: '保持斜面倾角不变，在光滑木板与粗糙毛巾上匀速拉动同一木块，对比测力计读数。',
            summary: '使用弹簧测力计拉动木块，比较滑动摩擦与滚动摩擦以及不同接触面粗糙度。',
            pedagogyTip: '确保水平匀速拉动测力计，3D 场景可切出滚木与砂纸接触面对比测力计读数。',
            keyVariables: ['接触面(光滑/砂纸/滚轮)', '载重质量']
          },
          {
            id: '4a-u3-l3',
            title: '设计制作小车',
            coreConceptId: 13,
            crossConcept: '工程设计与物化',
            lessonType: '工程设计类',
            presetEngine: 'mechanics',
            equipmentList: ['车架', '轮轴', '车轮', '气球动力件', '试车轨道'],
            interactionBlueprint: '拖装零件并试跑，更换一种轮径或动力件后比较行驶距离和方向稳定性。',
            summary: '经历明确任务、画设计图、选动力方案、测试与改进动力小车的工程实践。',
            pedagogyTip: '支持先在 3D 装配气球反冲或橡皮筋动力，再对照图纸实体制作并赛道实测。',
            keyVariables: ['动力类型(气球/橡皮筋)', '车身轻量化']
          }
        ]
      }
    ]
  },
  {
    id: '4b',
    grade: 4,
    semester: '下册',
    label: '四年级下',
    gradeBand: '3-4',
    units: [
      {
        id: '4b-u2',
        title: '第二单元 电路',
        lessons: [
          {
            id: '4b-u2-l1',
            title: '点亮小灯泡',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'circuit',
            equipmentList: ['干电池', '小灯泡', '导线', '单刀开关'],
            interactionBlueprint: '点击单刀开关并查看灯泡两端和电池的连接，观察灯是否点亮。',
            summary: '观察小灯泡两个连接点与玻璃泡内部灯丝，探究电流形成闭合回路才发光以及短路的危害。',
            pedagogyTip: '严禁课堂用真实电池故意长时间短路，利用 3D 精雕电路安全演示短路红光警报与断开/通路对比。',
            keyVariables: ['电路模式(通路/断开/短路)', '电池节数']
          },
          {
            id: '4b-u2-l2',
            title: '简易电路',
            coreConceptId: 4,
            crossConcept: '系统与模型',
            lessonType: '器材实验类',
            presetEngine: 'circuit',
            equipmentList: ['电池盒', '开关', '灯座', '导线'],
            interactionBlueprint: '分别切换单刀开关和电池节数，观察闭合状态、电子流和灯泡亮度。',
            summary: '组装包含电池盒、开关、灯座和小灯泡的规范电路，用开关控制电流通断。',
            pedagogyTip: '直接操控 3D 单刀开关的抬起与闭合，观察流动电子粒子如何随开关瞬时启动与停止。',
            keyVariables: ['3D开关通断', '电池节数(1节/2节)', '电子流显示']
          },
          {
            id: '4b-u2-l3',
            title: '电路出故障了',
            coreConceptId: 4,
            crossConcept: '系统与模型',
            lessonType: '器材实验类',
            presetEngine: 'circuit',
            equipmentList: ['干电池', '单刀开关', '导线', '可切换故障的灯座'],
            interactionBlueprint: '在灯不亮时逐步点击开关与灯座检查接点，修复后对比前后现象。',
            summary: '排查灯丝断、接触不良、电池没电等故障原因，学会使用电路检测器有序排故。',
            pedagogyTip: '切换到 3D 电路“连接点故障”或“短路”状态，让学生观察故障现象并提出排故策略。',
            keyVariables: ['故障模式切换', '接点检查']
          },
          {
            id: '4b-u2-l4',
            title: '导体和绝缘体',
            coreConceptId: 1,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'circuit',
            equipmentList: ['干电池', '小灯泡', '测试夹', '铜钥匙', '铁钉', '橡皮', '塑料尺', '铅笔芯'],
            interactionBlueprint: '把五种样品依次接到测试夹，保持电源与开关不变，记录灯泡和电子流状态。',
            summary: '检测铜钥匙、塑料尺、橡皮、石墨铅笔芯等物体是否容易导电。',
            pedagogyTip: '严格强调绝不用家用 220V 插座测试，仅使用 1.5V 干电池与 3D 虚拟检测台对比。',
            keyVariables: ['待测材料切换', '检测电路导通状态']
          }
        ]
      },
      {
        id: '4b-u3',
        title: '第三单元 岩石与土壤',
        lessons: [
          {
            id: '4b-u3-l3',
            title: '比较不同的土壤',
            coreConceptId: 10,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'life_micro',
            equipmentList: ['砂质土', '黏质土', '壤土', '透明漏斗', '量筒'],
            interactionBlueprint: '向装等量土样的漏斗倒等量水，读取相同时间内各量筒的滤出水量。',
            summary: '对比沙质土、黏质土和壤土的颗粒粗细、搓条成型及渗水性差异。',
            pedagogyTip: '分组实测倒水渗漏速度后，3D 放大三种土壤颗粒孔隙大小解释保水透水差别。',
            keyVariables: ['土壤类型(沙/黏/壤)', '注水渗透对比']
          }
        ]
      }
    ]
  },
  {
    id: '5a',
    grade: 5,
    semester: '上册',
    label: '五年级上',
    gradeBand: '5-6',
    units: [
      {
        id: '5a-u1',
        title: '第一单元 光',
        lessons: [
          {
            id: '5a-u1-l2',
            title: '光是怎样传播的',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'optics',
            equipmentList: ['激光笔', '三块打孔挡光卡', '终点靶'],
            interactionBlueprint: '拖中间挡光卡改变孔位，比较光束穿过三孔与被挡时光斑出现的位置。',
            summary: '通过三张带孔卡纸对齐与错位实验，实证光在空气中沿直线传播。',
            pedagogyTip: '调节 3D 卡纸横向偏移滑块，实时观察激光束穿过或被中间卡纸挡住的光斑位置。',
            keyVariables: ['中间卡纸偏移量', '激光束开关']
          },
          {
            id: '5a-u1-l3',
            title: '光的反射现象',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'optics',
            equipmentList: ['激光笔', '平面镜', '法线刻度盘', '发光标靶'],
            interactionBlueprint: '旋转平面镜改变法线方向，比较入射角和反射角，并尝试让光束击中靶心。',
            summary: '测量入射角与反射角规律，理解潜望镜中两块平面镜的 45° 摆放原理。',
            pedagogyTip: '转动 3D 激光笔入射角度，实时读取反射角同步变化并透视潜望镜内双反射光路。',
            keyVariables: ['入射角(15°-75°)', '潜望镜透视']
          }
        ]
      },
      {
        id: '5a-u2',
        title: '第二单元 地球表面的变化',
        lessons: [
          {
            id: '5a-u2-l2',
            title: '地球的结构',
            coreConceptId: 10,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'earth',
            equipmentList: ['地球剖切模型', '四圈层', '角度滑块'],
            interactionBlueprint: '拖动剖切角度滑块并逐层点选剖面，比较厚度、温度和物质状态。',
            summary: '认识地球由地壳、地幔、地核（外核与内核）组成，了解各圈层厚度、温度与物质状态。',
            pedagogyTip: '核心 3D 建模课：支持 0°–180° 平滑立体剖切与四圈层逐层高亮科普，建立立体圈层结构图景。',
            keyVariables: ['剖切角度(0°-180°)', '圈层高亮(地壳/地幔/外核/内核)', '地球自转']
          },
          {
            id: '5a-u2-l3',
            title: '火山喷发的成因及作用',
            coreConceptId: 10,
            crossConcept: '物质与能量',
            lessonType: '3D模型类',
            presetEngine: 'earth',
            equipmentList: ['分层火山模型', '岩浆通道', '气泡示意', '通道对照'],
            interactionBlueprint: '改变气体积聚程度和通道状态，观察岩浆上升与地表熔岩。',
            summary: '观察气体积聚如何推动岩浆沿薄弱处上升并喷出，认识熔岩对地形的影响。',
            pedagogyTip: '结合土豆泥番茄酱模拟实验，利用 3D 火山断面演示岩浆房受压上升喷发过程。',
            keyVariables: ['气体积聚程度', '通道状态']
          }
        ]
      },
      {
        id: '5a-u3',
        title: '第三单元 计量时间',
        lessons: [
          {
            id: '5a-u3-l2',
            title: '机械摆钟',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'pendulum',
            equipmentList: ['铁架台', '摆绳', '金属摆锤', '15 秒秒表'],
            interactionBlueprint: '点击摆锤从一侧释放，观察返回原侧的完整来回，比较不同摆长的计数。',
            summary: '观察同一单摆在连续 15 秒内摆动次数保持不变，发现单摆的“等时性”规律。',
            pedagogyTip: '开启 15 秒标准计时连续测量三次，验证单摆等时性，为下一节探究摆长变量打基础。',
            keyVariables: ['摆长(cm)', '15秒标准计时', '重力环境']
          },
          {
            id: '5a-u3-l3',
            title: '摆的快慢',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'pendulum',
            equipmentList: ['铁架台', '动态摆绳', '轻中重摆锤', '15 秒秒表'],
            interactionBlueprint: '每次只调摆长或更换摆锤，点击摆锤开始计时，对照 15 秒内统计到的次数。',
            summary: '运用控制变量法探究摆绳长度、摆锤质量对单摆快慢的影响，发现摆长越短摆得越快，与摆重无关。',
            pedagogyTip: '严格对照 2022 课标“控制单一变量”：先固定摆长仅改摆重测三次，再固定摆重改摆长(15–60cm)测 15 秒摆动次数，自动记录并归纳规律。',
            keyVariables: ['摆长(15-60cm)', '摆重(轻/中/重)', '重力(地球/月球)', '15秒标准计时']
          },
          {
            id: '5a-u3-l4',
            title: '制作钟摆',
            coreConceptId: 13,
            crossConcept: '工程设计与物化',
            lessonType: '工程设计类',
            presetEngine: 'pendulum',
            equipmentList: ['铁架台', '可调摆绳', '摆锤', '标尺', '15 秒秒表'],
            interactionBlueprint: '调整摆绳长度并多次计时，比较各次计数，尝试让单程接近一秒。',
            summary: '工程应用挑战：反复调试摆绳长度，制作一个每分钟精确摆动 60 次（15秒15次）的“秒摆”。',
            pedagogyTip: '从约 25 cm 开始微调摆长，每次用 15 秒实测约 15 次，再检查是否接近每秒一个来回。',
            keyVariables: ['目标摆长微调', '15秒校准计时']
          }
        ]
      },
      {
        id: '5a-u4',
        title: '第四单元 健康生活',
        lessons: [
          {
            id: '5a-u4-l1',
            title: '身体的运动',
            coreConceptId: 6,
            crossConcept: '结构与功能',
            lessonType: '3D模型类',
            presetEngine: 'life_micro',
            equipmentList: ['手臂骨骼', '铰链关节', '屈肌和伸肌模型'],
            interactionBlueprint: '拖动前臂改变肘关节角度，观察两侧肌肉交替收缩和舒张。',
            summary: '认识骨、关节和肌肉协同配合完成屈臂、伸臂等动作的杠杆原理。',
            pedagogyTip: '学生用木棍、橡皮筋制作手臂模型后，3D 联动屈伸直观展现肱二头肌收缩与肱三头肌舒张。',
            keyVariables: ['手臂屈伸角度', '肌肉收缩状态高亮']
          },
          {
            id: '5a-u4-l2',
            title: '心脏和血液',
            coreConceptId: 6,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'life_micro',
            equipmentList: ['心脏剖面', '瓣膜', '动静脉', '示踪血滴'],
            interactionBlueprint: '点击单步心动，观察瓣膜开闭，再追踪示踪血滴通过肺和全身的路径。',
            summary: '用洗耳球模拟心脏跳动泵血，认识心率、动脉与静脉体循环路径。',
            pedagogyTip: '先掐手腕测自己一分钟心跳，再用 3D 心脏泵血粒子流展示血液循环动力来源。',
            keyVariables: ['心率(bpm)', '血液循环血流方向']
          }
        ]
      }
    ]
  },
  {
    id: '5b',
    grade: 5,
    semester: '下册',
    label: '五年级下',
    gradeBand: '5-6',
    units: [
      {
        id: '5b-u2',
        title: '第二单元 船的研究',
        lessons: [
          {
            id: '5b-u2-l1',
            title: '用浮的材料造船',
            coreConceptId: 12,
            crossConcept: '结构与功能',
            lessonType: '工程设计类',
            presetEngine: 'buoyancy_structure',
            equipmentList: ['水槽', '木筏模块', '同重钩码', '吃水刻度'],
            interactionBlueprint: '拖木条拼成船身并逐个加载钩码，记录不同船身在进水前的载重。',
            summary: '比较独木舟与竹筏的载重量和稳定性，体会船体形状与结构改良对运力的提升。',
            pedagogyTip: '在 3D 水槽对比独木舟与宽底竹筏的吃水线和倾覆角，再进行水槽实船测试。',
            keyVariables: ['船型(独木舟/竹筏)', '货物装载量']
          },
          {
            id: '5b-u2-l2',
            title: '用沉的材料造船',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'buoyancy_structure',
            equipmentList: ['水槽', '等质量橡皮泥', '成形工具', '配重'],
            interactionBlueprint: '用等量橡皮泥捏成实心团或空心船并放入水中，观察吃水线和能承载的钩码数。',
            summary: '用橡皮泥和铝箔捏出中空船型，探究排开水量（体积）增大如何带来更大的浮力。',
            pedagogyTip: '对比实心铁球与同质量空心船壳在 3D 水槽中的排水体积与浮力矢量箭头变化。',
            keyVariables: ['船舷高度/底面积', '载重垫圈数']
          },
          {
            id: '5b-u2-l3',
            title: '设计我们的小船',
            coreConceptId: 13,
            crossConcept: '工程设计与物化',
            lessonType: '工程设计类',
            presetEngine: 'buoyancy_structure',
            equipmentList: ['船体', '动力部件', '水槽', '配重', '计时器'],
            interactionBlueprint: '组装小船后在相同水槽航行，调整配重位置，比较稳定性和到达时间。',
            summary: '综合考虑成本、载重量、动力与舵向稳定性，绘制并迭代小船工程方案。',
            pedagogyTip: '可作为实体造船前的 3D 方案预演与预算核验工具，聚焦工程权衡思维。',
            keyVariables: ['船体尺寸参数', '动力与船舵角度']
          }
        ]
      },
      {
        id: '5b-u4',
        title: '第四单元 热',
        lessons: [
          {
            id: '5b-u4-l1',
            title: '热在金属中的传递',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['金属棒', '金属圆片', '感温油墨', '凡士林火柴棒', '酒精灯'],
            interactionBlueprint: '选择金属棒端头/中段加热或金属圆片中心/边缘加热，观察感温油墨变色推移与凡士林火柴棒由近及远依次掉落的时间。',
            summary: '观察金属棒与金属圆片上感温油墨变色和凡士林火柴棒依次掉落，理解热传导总是由高温部分传向低温部分。',
            pedagogyTip: '同步对照金属棒单端/中段加热与金属圆片中心/边缘加热，3D 感温油墨渐变清晰演示热由高温向低温各方向传导的动态波前。',
            keyVariables: ['加热点位置(中心/边缘)', '热传导时间']
          },
          {
            id: '5b-u4-l2',
            title: '热在水中的传递',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['透明烧杯', '底部热源', '红墨水/感温粉示踪', '温度对照探头'],
            interactionBlueprint: '在透明烧杯底部加热，追踪红墨水与感温粉示踪微粒随热水上升、顶部遇冷回落的下沉闭合对流环路。',
            summary: '通过红墨水或感温粉在加热烧杯中的循环上升与回落轨迹，认识液体的热对流现象。',
            pedagogyTip: '3D 透明烧杯呈现热水上升、冷水下降的闭合对流环路（示踪微粒为非真实比例示意），避免真实染色剂模糊观测。',
            keyVariables: ['底部加热功率', '对流示踪粒子']
          },
          {
            id: '5b-u4-l3',
            title: '哪个传热快',
            coreConceptId: 4,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['同规格铜棒、铝棒、铁棒、木塑棒', '热水槽', '感温色带'],
            interactionBlueprint: '将粗细长度相同的铜棒、铝棒、铁棒与木塑棒同时浸入热水槽，对比各棒感温色带变色推进的先后快慢。',
            summary: '在同规格与同起始温度下对比铜、铝、铁与木塑棒的导热快慢，区分热的良导体与不良导体。',
            pedagogyTip: '控制金属棒和木塑棒粗细、长度及浸入深度完全相同，3D 感温色带同步变色排定铜、铝、铁、木塑的传热快慢顺序。',
            keyVariables: ['材料对比(铜/铝/铁/木塑)', '加热时间']
          }
        ]
      }
    ]
  },
  {
    id: '6a',
    grade: 6,
    semester: '上册',
    label: '六年级上',
    gradeBand: '5-6',
    units: [
      {
        id: '6a-u1',
        title: '第一单元 微小世界',
        lessons: [
          {
            id: '6a-u1-l1',
            title: '放大镜',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'optics',
            equipmentList: ['凸透镜', '样品', '刻度尺', '成像观察窗'],
            interactionBlueprint: '前后拖动凸透镜改变镜物距离，读刻度并观察可见图像的大小和清晰度。',
            summary: '观察凸透镜中间厚边缘薄的结构特点，比较不同凸度放大镜的放大倍数。',
            pedagogyTip: '实测比较凸度与视野的关系后，3D 折射光线与焦点模型解释“凸度越大放大倍数越大、视野越小”。',
            keyVariables: ['镜片凸度', '物距调节']
          },
          {
            id: '6a-u1-l2',
            title: '观察洋葱表皮细胞',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'life_micro',
            equipmentList: ['显微镜', '洋葱表皮玻片', '载物台', '低倍和高倍物镜'],
            interactionBlueprint: '拖玻片到载物台，切换物镜并调焦，在视野中定位相邻细胞和细胞核。',
            summary: '学习使用光学显微镜观察洋葱内表皮细胞，识别细胞壁、细胞核与液泡结构。',
            pedagogyTip: '课堂重在规范练习玻片制作与显微镜对光调焦，3D 细胞立体剥离模型辅助区分平面切片与立体结构。',
            keyVariables: ['显微镜放大倍率', '细胞器剖面高亮']
          }
        ]
      },
      {
        id: '6a-u2',
        title: '第二单元 地球的运动',
        lessons: [
          {
            id: '6a-u2-l1',
            title: '我们的地球模型',
            coreConceptId: 9,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'earth',
            equipmentList: ['地球模型', '四圈层', '剖切滑块'],
            interactionBlueprint: '旋转地球外观后拖开剖面，点击各圈层查看标签并记录看到的结构。',
            summary: '制作并剖析地球内部结构与海陆分布、自转地轴模型，认识科学建模方法。',
            pedagogyTip: '切分地球模型并开启自转，把地球内部圈层结构与地表海陆分布统一到一个立体模型中。',
            keyVariables: ['剖切角度(0°-180°)', '自转开关', '圈层高亮']
          },
          {
            id: '6a-u2-l2',
            title: '昼夜交替现象',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'earth',
            equipmentList: ['带城市标记的地球仪', '固定灯', '转轴'],
            interactionBlueprint: '转动地球仪，观察同一城市进入照亮和背光区的先后顺序。',
            summary: '提出昼夜交替的不同假说（日心说/地心说对比）并用地球自转模型检验排除。',
            pedagogyTip: '配合手电筒照地球仪，3D 晨昏线与城市标记点直观演示地球自转一周产生一次昼夜交替。',
            keyVariables: ['自转速度', '地轴倾斜/昼夜线']
          },
          {
            id: '6a-u2-l3',
            title: '四季变化',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'earth',
            equipmentList: ['倾斜地轴地球仪', '太阳灯', '公转轨道', '光照刻度'],
            interactionBlueprint: '保持地轴朝向不变，拖地球到四个轨道位置，比较同一纬度的昼长与受光角度。',
            summary: '探究地球地轴倾斜 23.5° 且方向不变绕太阳公转如何造成太阳直射点与四季更替。',
            pedagogyTip: '旋转 3D 公转轨道到春夏秋冬四个二分二至点，观察南北半球昼长与太阳高度角变化。',
            keyVariables: ['公转节气(春分/夏至/秋分/冬至)', '太阳光线直射角']
          }
        ]
      },
      {
        id: '6a-u3',
        title: '第三单元 工具与技术',
        lessons: [
          {
            id: '6a-u3-l2',
            title: '斜面',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['木质斜面', '木块', '弹簧测力计', '粗糙毛巾', '角度尺'],
            interactionBlueprint: '选定角度和表面材质，点击拉动测力，记录同一木块的竖直提力与匀速斜拉力。',
            summary: '用弹簧测力计对比直接垂直提升与沿不同坡度斜面拉升同一物体的拉力大小。',
            pedagogyTip: '精确控制物重不变，调整 3D 斜面倾角（15°–45°）实时显示省力但费距离的量化关系。',
            keyVariables: ['斜面倾角', '物体质量']
          },
          {
            id: '6a-u3-l3',
            title: '不简单的杠杆',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'mechanics',
            equipmentList: ['带刻度的杠杆尺', '三角支点', '金属钩码'],
            interactionBlueprint: '移动支点与挂点，增减两侧钩码，比较格数与钩码个数的乘积，观察杠杆是否平衡。',
            summary: '移动支点位置撬动大石头或钩码，认识省力杠杆、费力杠杆与等臂杠杆。',
            pedagogyTip: '先用杠杆尺数一数支点到挂点有几格，再用 3D 对照两侧「格数 × 钩码个数」相等时的现象。',
            keyVariables: ['支点位置', '动力臂/阻力臂']
          }
        ]
      },
      {
        id: '6a-u4',
        title: '第四单元 能量',
        lessons: [
          {
            id: '6a-u4-l1',
            title: '电和磁',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'circuit',
            equipmentList: ['电池', '通电导线', '开关', '指南针'],
            interactionBlueprint: '把导线拖到指南针上方，开合开关并调换电源极性，观察指针偏转方向。',
            summary: '重现奥斯特实验：通电直导线靠近指南针使磁针偏转，增大电流或绕成线圈效应增强。',
            pedagogyTip: '先对准导线与静止磁针，再比较通断与换接。短路只在 3D 中观察；实物课堂应使用限流教具。',
            keyVariables: ['开关通断', '导线方向与电流方向']
          },
          {
            id: '6a-u4-l2',
            title: '电磁铁',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'circuit',
            equipmentList: ['铁芯', '可调匝数线圈', '低压电源', '开关', '大头针'],
            interactionBlueprint: '改变线圈匝数并保持电源不变，闭合开关后记录吸起的大头针数。',
            summary: '制作铁钉电磁铁，用控制变量法探究电磁铁磁力大小与线圈匝数、电池节数的关系。',
            pedagogyTip: '保持单一变量：先固定电池节数改匝数(20/40/60圈)，再固定匝数改节数测吸起大头针数量。',
            keyVariables: ['线圈匝数', '电池节数', '电流方向']
          }
        ]
      }
    ]
  },
  {
    id: '6b',
    grade: 6,
    semester: '下册',
    label: '六年级下',
    gradeBand: '5-6',
    units: [
      {
        id: '6b-u1',
        title: '第一单元 小小工程师',
        lessons: [
          {
            id: '6b-u1-l2',
            title: '制作塔台模型',
            coreConceptId: 13,
            crossConcept: '结构与功能',
            lessonType: '工程设计类',
            presetEngine: 'buoyancy_structure',
            equipmentList: ['杆件', '连接节点', '底座', '荷载模块'],
            interactionBlueprint: '把杆件拖到节点拼塔，添加顶部载荷并观察位移与薄弱连接。',
            summary: '运用三角形稳定性与上小下大结构设计吸管塔台，进行抗风、抗震与承重测试。',
            pedagogyTip: '实操搭吸管前先在 3D 塔台结构台对比四边形与三角形斜撑在水平风力和地震晃动下的形变。',
            keyVariables: ['三角形斜撑开关', '风力/抗震测试档位']
          },
          {
            id: '6b-u1-l3',
            title: '评估改进塔台模型',
            coreConceptId: 13,
            crossConcept: '工程设计与物化',
            lessonType: '工程设计类',
            presetEngine: 'buoyancy_structure',
            equipmentList: ['塔台模型', '可调风扇', '砝码', '位移刻度'],
            interactionBlueprint: '替换一种加固件后重做同载荷或同风速测试，比较塔顶位移。',
            summary: '依据高度、承重、抗风抗震和成本评分标准对初版模型进行诊断与工程迭代。',
            pedagogyTip: '引导对照评分量规定位薄弱节点，体验“测试—发现问题—优化迭代”的真实工程闭环。',
            keyVariables: ['底座配重', '斜撑加固方案']
          }
        ]
      },
      {
        id: '6b-u3',
        title: '第三单元 宇宙',
        lessons: [
          {
            id: '6b-u3-l1',
            title: '太阳系大家庭',
            coreConceptId: 9,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'solar_sandbox',
            equipmentList: ['发光太阳', '八颗行星', '轨道模型'],
            interactionBlueprint: '旋转并调速观察整体，点击八颗行星查看名称和轨道信息。',
            summary: '认识太阳及围绕它运行的八颗行星、矮行星和小天体构成的太阳系系统。',
            pedagogyTip: '使用内置高颜值《太阳系大家庭 3D 公转演示仪》，可 360° 观测轨道秩序与点击行星弹窗科普。',
            keyVariables: ['公转速度滑块', '行星聚焦点击', '暂停/播放']
          },
          {
            id: '6b-u3-l2',
            title: '八颗行星',
            coreConceptId: 9,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'solar_sandbox',
            equipmentList: ['八颗行星模型', '轨道', '行星信息卡'],
            interactionBlueprint: '逐一点击天体，通过行星卡对照相对大小、距日次序与公转周期。',
            summary: '比较水金地火木土天海八颗行星的距日顺序、体积差异与公转周期规律。',
            pedagogyTip: '借助 3D 公转演示仪观察内侧岩质行星与外侧气态巨行星的轨道半径及角速度差异。',
            keyVariables: ['公转速度', '行星信息弹窗']
          },
          {
            id: '6b-u3-l3',
            title: '日食',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'solar_sandbox',
            equipmentList: ['太阳光源', '月球', '地球', '影区观察窗'],
            interactionBlueprint: '拖动月球位置，观察其影区是否扫到地球以及三者位置关系。',
            summary: '模拟月球运行至太阳与地球之间形成阴影区，区分日全食、日偏食和日环食成因。',
            pedagogyTip: '在 3D 场景拖动日地月距离与相对夹角，切换太空视角和地球观测窗同时对照。',
            keyVariables: ['地月距离(日全食/环食)', '月球公转角度']
          }
        ]
      },
      {
        id: '6b-u4',
        title: '第四单元 物质的变化',
        lessons: [
          {
            id: '6b-u4-l2',
            title: '产生气体的变化',
            coreConceptId: 2,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['锥形瓶', '气球', '小苏打', '白醋', '清水白糖对照组'],
            interactionBlueprint: '将套在锥形瓶口的气球内小苏打倒入白醋中，观察大量气泡冒出、气球迅速鼓起及瓶身吸热降温，并与清水白糖对照组对比。',
            summary: '将小苏打与白醋混合产生气体使气球鼓起并伴随瓶身变凉，对比清水白糖对照组无气体生成，认识产生新物质的化学变化。',
            pedagogyTip: '引导对比“小苏打+白醋”与“清水+白糖”两组锥形瓶：前者持续冒气泡鼓球且瓶壁降温，实证产生新气体且伴随能量变化。',
            keyVariables: ['小苏打/白醋配比与对照组', '气球鼓起与温度变化']
          },
          {
            id: '6b-u4-l3',
            title: '铁生锈了',
            coreConceptId: 2,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'thermal_lab',
            equipmentList: ['铁钉', '透明试管', '水', '油封', '干燥剂'],
            interactionBlueprint: '同时观察干燥空气（干燥剂）、隔绝空气（冷开水+植物油油封）与水+空气共存三支试管中的铁钉，推进放置天数比较铁锈变化。',
            summary: '对比干燥空气、油封纯水与水+空气共存环境下的铁钉变化，实证铁生锈需要水和空气共同作用。',
            pedagogyTip: '结合为期数天的真实铁钉对照实验，用 3D 加速推演两周内三支试管铁钉的红褐色铁锈变化，归纳涂油、喷漆、保持干燥等防锈原理。',
            keyVariables: ['试管环境(干燥空气/油封纯水/水+空气)', '放置天数']
          }
        ]
      }
    ]
  }
];

export function getCoreConceptById(id) {
  return CORE_CONCEPTS.find((c) => c.id === Number(id)) || CORE_CONCEPTS[0];
}

export function getCrossConceptByName(name) {
  return CROSS_CONCEPTS.find((c) => c.name === name) || CROSS_CONCEPTS[0];
}

export function getVolumeById(volumeId) {
  return TEXTBOOK_VOLUMES.find((v) => v.id === volumeId) || TEXTBOOK_VOLUMES[0];
}

export function getLessonLocationById(lessonId) {
  for (const volume of TEXTBOOK_VOLUMES) {
    for (const unit of volume.units) {
      for (const lesson of unit.lessons) {
        if (lesson.id === lessonId) {
          return { volume, unit, lesson };
        }
      }
    }
  }
  return null;
}

export function createCustomLesson(topicText, coreConceptId = 3, gradeBandId = '3-4') {
  const cleanTitle = String(topicText || '').trim() || '自定义科学探究实验';
  const concept = getCoreConceptById(coreConceptId);
  const lower = cleanTitle.toLowerCase();
  let presetEngine = 'ai_sandbox';
  if (/单摆|摆的快慢|摆长|钟摆/.test(lower)) presetEngine = 'pendulum';
  else if (/电路|小灯泡|短路|开关/.test(lower)) presetEngine = 'circuit';
  else if (/地球结构|地壳|地幔|地核/.test(lower)) presetEngine = 'earth';
  else if (/太阳系|八大行星|行星公转/.test(lower)) presetEngine = 'solar_sandbox';

  return {
    isCustom: true,
    volume: {
      id: 'custom',
      grade: gradeBandId === '1-2' ? 2 : gradeBandId === '5-6' ? 5 : 4,
      semester: '自主探究',
      label: `${GRADE_BANDS[gradeBandId]?.label || '小学科学'} · 自定义`,
      gradeBand: gradeBandId
    },
    unit: { id: 'custom-u', title: '自主拓展探究单元' },
    lesson: {
      id: `custom-${gradeBandId}-${concept.id}-${cleanTitle}`,
      title: cleanTitle,
      coreConceptId: concept.id,
      crossConcept: '系统与模型',
      lessonType: presetEngine === 'earth' || presetEngine === 'solar_sandbox' ? '3D模型类' : '器材实验类',
      presetEngine,
      summary: `围绕“${cleanTitle}”开展 2022 版新课标交互式 3D 探究教学与变量实证。`,
      pedagogyTip: '建议教师先引导学生提出猜想，再通过 3D 交互台调节核心变量、采集数据并总结规律。',
      equipmentList: [],
      interactionBlueprint: '搭建本课器材，允许学生改变一个变量，观察读数并记录对照现象。',
      keyVariables: ['核心变量控制', '现象对比观测']
    }
  };
}

export function isLunarLesson(lessonId) {
  return lessonId === '6b-u3-l3' || lessonId === '3b-u3-l2';
}

function lessonDefaultMode(lesson) {
  if (lesson.presetEngine === 'circuit') return lesson.id === '4b-u2-l4' ? 'test' : 'closed';
  if (lesson.presetEngine === 'optics') {
    if (/反射|平面镜/.test(lesson.title)) return 'reflect';
    return /影子|日晷/.test(lesson.title) ? 'shadow' : 'straight';
  }
  if (lesson.presetEngine === 'mechanics') {
    if (/杠杆|支点/.test(lesson.title)) return 'lever';
    return ['3b-u1-l3', '4a-u3-l1'].includes(lesson.id) || /小车/.test(lesson.title) ? 'cart' : 'inclined_plane';
  }
}

export function getFallbackDirections(lesson, coreConcept, gradeBand) {
  const engine = lesson.presetEngine || 'ai_sandbox';
  const bandGoal = gradeBand?.goal || '围绕单一变量寻找实证';
  const conceptLabel = `${coreConcept.id}. ${coreConcept.name}`;

  const mode = lessonDefaultMode(lesson);
  const alignment = `对应「${conceptLabel}」与学段目标（${bandGoal}）。`;
  const label = engine === 'solar_sandbox' ? '内置 3D 天体模型' : '内置精雕 3D 实验台';
  const title = lesson.title;
  const build = (specs) => specs.map(([name, description, initialPreset, challengePrompt], index) => ({
    id: ['A', 'B', 'C'][index],
    templateType: ['standard', 'anatomy', 'challenge'][index],
    templatePreview: ['全景实测', engine === 'solar_sandbox' ? '聚焦观察' : '特写剖析 + 3D 结构标注',
      initialPreset.inquiryMode === 'mystery' ? '翻车现场 · 逆向破案' : '情境挑战'][index],
    category: ['控制变量实验台', '结构原理观察台', '情境挑战台'][index],
    title: name, description, initialPreset, challengePrompt,
    variables: lesson.keyVariables, standardAlignment: alignment, engineType: engine, engineLabel: label,
    recommended: index === 0
  }));
  const mystery = { inquiryMode: 'mystery' };

  const studio = STUDIO_LESSONS[lesson.id];
  if (studio) {
    const preset = { mode: studio.mode, ...studio.baseline };
    return build([
      [title + ' · 标准实测', studio.question, preset],
      [title + ' · 结构与读数', '从标注特写观察关键器材或原理，再改变一个条件核对。', { ...preset, ...studio.anatomy }],
      [title + ' · 现场找错', '进入异常现场，从光影、器材或读数中寻找证据。', { ...preset, ...mystery }]
    ]);
  }

  if (engine === 'circuit') {
    const sample = mode === 'test' ? { material: 'copper' } : {};
    return build([
      ['闭合电路全景实测', '在全景木板上操作开关，比较通断状态和灯泡亮度。', { mode, batteries: 1, showFlow: true }],
      ['透明灯泡与导电触点', '双节电池供电，近看透明灯泡的钨丝、两个接点与电流路径。', { mode, batteries: 2, showFlow: true, ...sample }],
      ['闭合开关后为何不亮？', '直接进入第 1 案。自由旋转观察异常电路，根据证据选择嫌疑步骤。', { mode, ...mystery }]
    ]);
  }

  if (engine === 'pendulum') {
    const lunar = ['5a-u3-l3', '5a-u3-l4'].includes(lesson.id) || /月球|重力|秒摆/.test(title);
    return build([
      ['单摆控制变量实测', '从全景观察铁架台，用 30 cm 摆长和中等摆锤建立 15 秒基准。', { lengthCm: 30, mass: 'medium', gravity: 'earth', speed: 1 }],
      ['悬点、有效摆长与重心', '用 45 cm 摆长和重摆锤，在标尺特写中追踪悬点至摆锤重心的距离。', { lengthCm: 45, mass: 'heavy', gravity: 'earth', speed: 1 }],
      lunar
        ? ['月球上的 25 cm 摆', '先在月球计时，再切回地球校准，挑战 15 秒摆动约 15 次。', { lengthCm: 25, mass: 'medium', gravity: 'moon', speed: 1 }, '🌙 月球校准挑战 · 先给 25 cm 的摆计时 15 秒，再切回地球比较。']
        : ['同样摆长，为何计数不同？', '直接进入第 1 案。观察摆锤往返和计时器，判断哪一步出了问题。', { ...mystery }]
    ]);
  }

  if (engine === 'optics') {
    if (mode === 'reflect') return build([
      ['镜面角度与标靶实测', '从全景旋转镜面，观察反射光斑如何移动并尝试命中标靶。', { mode, mirrorAngle: 25 }],
      ['镜面法线与两侧光路', '45° 镜面点亮标靶。在特写里沿虚线法线比较入射角、反射角。', { mode, mirrorAngle: 45 }],
      ['绿灯不亮，反射光去哪了？', '直接进入第 1 案。沿实验台上的光束追踪反射光斑，选出嫌疑步骤。', { mode, ...mystery }]
    ]);
    if (mode === 'shadow') return build([
      ['太阳高度与影长实测', '从东南方的上午太阳开始，测量影长。', { mode, sunAltitude: 50, sunAzimuth: 135 }],
      ['俯看方向与影子', '从高处观察正南方太阳与正北方影子。', { mode, sunAltitude: 65, sunAzimuth: 180 }],
      ['下午长影挑战', '从西南方较低的太阳开始，预测太阳升高后影子如何变化。', { mode, sunAltitude: 30, sunAzimuth: 225 }, '🌇 先记下下午的影长和方位，再把太阳升高对照。']
    ]);
    return build([
      ['带孔卡纸全景实测', '调节卡纸与激光笔，测出怎样排列才能点亮标靶。', { mode, offset: 0 }],
      ['三孔同轴原理特写', '沿三张卡纸的小孔看过去，用辅助线核对三个孔心是否共线。', { mode, offset: 0, laserAngle: 0 }],
      ['三张卡纸中，光停在哪？', '直接进入第 1 案。旋转观察红色光斑落点，选择异常发生在哪一步。', { mode, ...mystery }]
    ]);
  }

  if (engine === 'mechanics') {
    if (mode === 'lever') return build([
      ['等臂杠杆实测', '从全景操作左右钩码，观察杠杆平衡。', { mode, pivot: 0, leftWeights: 2, rightWeights: 2 }],
      ['支点与两条力臂', '近看支点和两侧力臂，边移动支点边数格。', { mode, pivot: -0.4, leftWeights: 3, rightWeights: 2 }],
      ['把失衡杠杆调平', '从左重右轻的杠杆开始，只移动支点让杠杆重新水平。', { mode, pivot: 0, leftWeights: 4, rightWeights: 2 }, '⚖️ 平衡挑战 · 钩码数固定，只移动支点让杠杆重新水平。']
    ]);
    if (mode === 'cart') return build([
      ['小车拉力计时台', '在全景记录木板上小车的行驶时间，对照不同拉力。', { mode, surface: 'wood', pullForce: 1.0 }],
      ['牵引装置与轮轴特写', '从侧上方看牵引线、滑轮与轮胎接触处，两条标注指认拉力和滚动摩擦。', { mode, surface: 'wood', pullForce: 1.6 }],
      ['同一拉力，粗糙赛道计时', '换成毛巾面发车；与木板读数对比时保持牵引力相同。', { mode, surface: 'towel', pullForce: 1.0 }, '🏁 赛道挑战 · 在毛巾和木板上用相同拉力各跑一次，对比 2 米用时。']
    ]);
    return build([
      ['斜面拉力与竖直提力实测', '用全景测量台调倾角与表面，比较斜面拉力与直接提力。', { mode, angle: 30, surface: 'wood' }],
      ['30° 斜面的受力方向', '近看木块与测力计，沿辅助线辨认上坡拉力和下坡摩擦力。', { mode, angle: 30, surface: 'wood' }],
      ['测力计读数为何异常？', '直接进入第 1 案。先观察静止的指针，再检查拉动读数。', { mode, ...mystery }]
    ]);
  }

  if (engine === 'earth') return build([
    ['地球全景剖切实验台', '从全景手动调节剖切角，记录四圈层厚度和物质状态。', { cutAngle: 90, highlightLayer: 'none', autoRotate: false }],
    ['地幔特写与四圈层图解', '105° 剖切面突出地幔，逐条引线指向地壳、地幔、外核、内核。', { cutAngle: 105, highlightLayer: 'mantle', autoRotate: false }],
    ['鸡蛋壳能代表地壳厚度吗？', '160° 剖切后定格地球，推近看不足地球半径 1% 的薄边。', { cutAngle: 160, highlightLayer: 'crust', autoRotate: false }, '🥚 模型辨析 · 地壳厚度不到地球半径的 1%，观察薄边，想想鸡蛋壳比喻的局限。']
  ]);

  if (engine === 'solar_sandbox') {
    if (isLunarLesson(lesson.id)) {
      const eclipse = lesson.id === '6b-u3-l3';
      return build([
        ['日地月位置全景', '从 0° 全景观察日地月的位置，拖动滑块记录变化。', { moonAngle: 0 }],
        ['直角位置的日地月结构', '90° 近看地球和月球，比较受光面与地球观察方向。', { moonAngle: 90, lunarView: 'near' }],
        [eclipse ? '180° 还能挡住太阳吗？' : '满月位置挑战', eclipse ? '从 180° 的近侧视角判断为什么这时看不到日食。' : '用贴近地球的视角观察 180° 满月，再比较 90° 的半月。', { moonAngle: 180, lunarView: 'ground' }]
      ]);
    }
    return build([
      ['八颗行星公转全景', '在完整轨道图中观察八颗行星，调节公转倍率并点选记录。', { reset: true, speed: 1 }],
      ['土星与环带近观', '镜头跟随土星，近看环带和慢速外轨道，公转倍率开至 1.5 倍。', { focusPlanet: 'saturn', speed: 1.5 }],
      ['地球宜居条件对比', '镜头跟随地球，以半速观察地球与太阳的位置，点选内外行星比较。', { focusPlanet: 'earth', speed: 0.5 }]
    ]);
  }

  const isObservation = lesson.lessonType === '观察记录类';
  const vars = Array.isArray(lesson.keyVariables) && lesson.keyVariables.length > 0
    ? lesson.keyVariables
    : ['关键变量控制', '状态开关切换', '实时数值读数'];

  return [
    {
      id: 'A',
      templateType: 'standard',
      templatePreview: '全景实测设计',
      initialPreset: {},
      category: '控制变量器材实验台',
      title: `《${lesson.title}》单一变量控制 3D 实验台`,
      description: isObservation
        ? `保留真实课堂观察主线，额外搭建《${lesson.title}》环境条件对比台（如温度、光照或结构切换），辅助学生记录现象变化。`
        : `依据《${lesson.title}》核心探究问题，在 3D 实验室中还原关键器材并独立调节单个变量，观察对应实验结果并记录入表。`,
      variables: vars,
      standardAlignment: `精准对齐「${conceptLabel}」及学段目标（${bandGoal}）。`,
      engineType: 'ai_sandbox',
      engineLabel: 'AI 实时 3D 沙箱',
      recommended: !isObservation
    },
    {
      id: 'B',
      templateType: 'anatomy',
      templatePreview: '结构特写设计',
      initialPreset: {},
      category: '3D 结构剖切与原理可视化模型',
      title: `《${lesson.title}》微观/剖面结构 3D 可视化模型`,
      description: isObservation
        ? `作为实体自然观察的立体补充，构建《${lesson.title}》360° 细节放大与生命周期/内部结构分层模型，不替代真样本观察。`
        : `将《${lesson.title}》中肉眼难以直接看清的内部构造、微粒变化或能量流向转化为可旋转、可剖切的 3D 直观原理模型。`,
      variables: ['360° 全景旋转观察', '内部剖面/微粒透视开关', '重点结构标注卡'],
      standardAlignment: `突出跨学科概念「${lesson.crossConcept}」，降低小学生空间与微观想象门槛。`,
      engineType: 'ai_sandbox',
      engineLabel: 'AI 实时 3D 沙箱',
      recommended: isObservation
    },
    {
      id: 'C',
      templateType: 'challenge',
      templatePreview: '情境挑战设计',
      initialPreset: {},
      category: '故障排查 / 生活情境互动探究',
      title: `《${lesson.title}》反直觉情境与误区辨析沙箱`,
      description: `围绕学生学习《${lesson.title}》时最容易混淆的前概念或安全/操作误区，设置“错误操作 vs 规范操作”对照互动触发器。`,
      variables: ['对照组/异常组一键切换', '错误预警提示', '课堂猜想验证'],
      standardAlignment: `促进概念转变与科学论证表达，满足 2022 课标探究实践要求。`,
      engineType: 'ai_sandbox',
      engineLabel: 'AI 实时 3D 沙箱',
      recommended: false
    }
  ];
}
