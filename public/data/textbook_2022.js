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

export const TEXTBOOK_EDITIONS = [
  { id: 'jk', name: '教科版（默认·2022新课标）', shortName: '教科版', note: '完整映射 1–6 年级上下 12 册 35 单元课文' },
  { id: 'sj', name: '苏教版小学科学（课标对照）', shortName: '苏教版', note: '按 2022 课标主题自动映射同课题实验模块' },
  { id: 'rjej', name: '人教鄂教版小学科学（课标对照）', shortName: '人教鄂教版', note: '按 2022 课标概念对齐同主题教具与探究目标' },
  { id: 'std2022', name: '通用 2022 版新课标主题目录', shortName: '通用2022课标', note: '以 13 个学科核心概念为主线的通用教研视图' }
];

export const TEXTBOOK_VOLUMES = [
  {
    id: '1a',
    grade: 1,
    semester: '上册',
    label: '一年级上',
    gradeBand: '1-2',
    units: [
      {
        id: '1a-u1',
        title: '第一单元 周围的植物',
        lessons: [
          {
            id: '1a-u1-l1',
            title: '我们知道的植物',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '初步识别常见植物的根、茎、叶等外部特征，分辨真植物与塑料假花。',
            pedagogyTip: '低学段观察课应先带学生触摸、闻气味观察真实盆栽，3D 模型仅作局部结构放大对照。',
            keyVariables: ['植物部位放大', '叶片形状对比']
          },
          {
            id: '1a-u1-l2',
            title: '观察一棵植物',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '有序观察并绘制一棵完整植物的结构，建立初步的整体与局部概念。',
            pedagogyTip: '建议课堂保留实物观察记录单，3D 模型用于旋转展示根系和茎叶连接方式。',
            keyVariables: ['视角旋转', '根茎叶高亮']
          },
          {
            id: '1a-u1-l3',
            title: '这是谁的叶',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '比较不同植物叶片的形状、边缘和叶脉特征并进行匹配。',
            pedagogyTip: '先让学生分组摸真树叶再对照 3D 叶片模型辨识叶脉与叶缘差异。',
            keyVariables: ['叶片切换', '叶脉特征标注']
          }
        ]
      },
      {
        id: '1a-u2',
        title: '第二单元 我们自己',
        lessons: [
          {
            id: '1a-u2-l1',
            title: '观察我们的身体',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '认识人体头、颈、躯干、四肢的外部结构与左右对称特点。',
            pedagogyTip: '结合学生自身指认和互助观察，3D 仅用于展示对称轴与身体基本分区。',
            keyVariables: ['对称轴显示', '身体分区高亮']
          },
          {
            id: '1a-u2-l2',
            title: '通过感官来发现',
            coreConceptId: 6,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '体验眼、耳、鼻、舌、皮肤等感觉器官收集周围信息的作用。',
            pedagogyTip: '优先组织盲盒摸物、闻气味等真实感官活动，3D 模型辅助说明五官协同工作。',
            keyVariables: ['感官切换', '刺激信号路径']
          },
          {
            id: '1a-u2-l3',
            title: '气味告诉我们',
            coreConceptId: 6,
            crossConcept: '稳定与变化',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '用扇闻法分辨常见安全物体的气味，养成安全实验习惯。',
            pedagogyTip: '课堂重在示范规范“扇闻”动作与安全意识，避免直接用屏幕替代嗅觉体验。',
            keyVariables: ['扇闻动作示范', '气味粒子扩散']
          }
        ]
      }
    ]
  },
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
            id: '1b-u1-l1',
            title: '发现物体的特征',
            coreConceptId: 1,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '从颜色、形状、轻重、粗糙程度等维度描述身边常见物体。',
            pedagogyTip: '结合积木、乒乓球、橡皮等实物分组观察，利用 3D 展示各向视角与轻重比对。',
            keyVariables: ['物体切换', '属性标签']
          },
          {
            id: '1b-u1-l2',
            title: '谁轻谁重',
            coreConceptId: 1,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '经历“猜一猜—掂一掂—称一称”的过程，体会简易天平测量的客观性。',
            pedagogyTip: '先让学生动手掂一掂，再用 3D 简易天平演示大小相同但材质不同物体的轻重对比。',
            keyVariables: ['左侧物体', '右侧回形针数量']
          },
          {
            id: '1b-u1-l3',
            title: '认识物体的形状',
            coreConceptId: 1,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '比较正方体、球体、圆柱体在盒子里的平铺方式与空间利用差异。',
            pedagogyTip: '可用 3D 立体装箱模型让学生直观看到为何正方体比球体更易紧密排满。',
            keyVariables: ['几何体切换', '装箱排列动画']
          }
        ]
      },
      {
        id: '1b-u2',
        title: '第二单元 常见的动物',
        lessons: [
          {
            id: '1b-u2-l1',
            title: '我们周围的动物',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '在校园或周边寻找并记录常见动物名称与栖息环境。',
            pedagogyTip: '本课重在户外真实寻访和爱护小生命，3D 仅用于课堂复盘动物外部轮廓。',
            keyVariables: ['动物标本切换', '外形特征标签']
          },
          {
            id: '1b-u2-l2',
            title: '观察一种动物',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '有序观察蜗牛的壳、触角、腹足及其对外界刺激的反应。',
            pedagogyTip: '真蜗牛观察最关键，3D 可辅助放大无法用肉眼看清的腹足波浪运动。',
            keyVariables: ['部位放大', '运动速度']
          },
          {
            id: '1b-u2-l3',
            title: '给动物建个“家”',
            coreConceptId: 7,
            crossConcept: '系统与模型',
            lessonType: '工程设计类',
            presetEngine: 'ai_sandbox',
            summary: '根据蜗牛或小鱼的生活习性设计包含空气、食物、湿度的栖息环境。',
            pedagogyTip: '先在 3D 生态缸搭建要素并检查是否缺失，再到班级饲养角动手布置。',
            keyVariables: ['湿度/水体', '食物与遮蔽物']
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
            id: '2a-u1-l1',
            title: '地球家园中有什么',
            coreConceptId: 10,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '梳理地球家园上的土壤、岩石、水、植物、动物与人类活动要素。',
            pedagogyTip: '通过 3D 微缩家园沙盘建立“自然界是一个相互联系的家园”的整体印象。',
            keyVariables: ['要素图层开关', '全景旋转']
          },
          {
            id: '2a-u1-l2',
            title: '土壤——动植物的乐园',
            coreConceptId: 7,
            crossConcept: '系统与模型',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '观察校园土壤表面与内部的小动物、落叶及植物根系。',
            pedagogyTip: '实地挖取观察务必提醒不伤害小动物并放回原处，3D 剖面辅助展示地下分层。',
            keyVariables: ['土壤剖面深度', '生物标注']
          },
          {
            id: '2a-u1-l3',
            title: '太阳的位置和方向',
            coreConceptId: 9,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '关联清晨、中午、傍晚太阳在天空中的方位变化与东升西落规律。',
            pedagogyTip: '结合校园操场实测方向，再用 3D 天穹太阳轨迹滑块直观演示全天位置变化。',
            keyVariables: ['时刻滑块(早/中/晚)', '影子方向显示']
          }
        ]
      },
      {
        id: '2a-u2',
        title: '第二单元 材料',
        lessons: [
          {
            id: '2a-u2-l1',
            title: '我们生活的世界',
            coreConceptId: 1,
            crossConcept: '物质与能量',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '区分自然世界与人工世界，并按木头、金属、塑料、陶瓷等材料给物品分类。',
            pedagogyTip: '课堂结合实物分类篮，3D 教具用于高光放大展示不同材质的表面纹理与反光特性。',
            keyVariables: ['材质分类切换', '表面纹理放大']
          },
          {
            id: '2a-u2-l2',
            title: '不同材料的餐具',
            coreConceptId: 1,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '对比金属、木头、塑料、陶瓷四种材质餐具的导热性、反光性、硬度和易碎性。',
            pedagogyTip: '实物安全触碰后，在 3D 展示厅切换同款勺碗的不同材料参数对比。',
            keyVariables: ['餐具材质切换', '抗摔/导热对比']
          },
          {
            id: '2a-u2-l3',
            title: '神奇的纸',
            coreConceptId: 12,
            crossConcept: '结构与功能',
            lessonType: '工程设计类',
            presetEngine: 'ai_sandbox',
            summary: '将普通白纸折叠成瓦楞状，体验结构改变带来的承重和隔热能力提升。',
            pedagogyTip: '学生亲手折瓦楞纸承重，3D 受力形变演示直观揭示波浪结构分散压力的原因。',
            keyVariables: ['纸张形态(平板/瓦楞)', '重物荷载']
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '发现条形磁铁两端磁性最强、中间最弱，识别 N 极与 S 极。',
            pedagogyTip: '结合回形针排队实验，用 3D 磁感线与吸力柱状图把看不见的磁力强弱可视化。',
            keyVariables: ['磁铁位置', '回形针吸附量']
          },
          {
            id: '2b-u1-l3',
            title: '磁极间的相互作用',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '探究同极相斥、异极相吸的规律并应用到磁悬浮小车概念中。',
            pedagogyTip: '用两根真实磁铁体验“推开”和“吸住”的手感，再用 3D 演示悬停力场方向。',
            keyVariables: ['左磁极朝向', '右磁极朝向']
          }
        ]
      },
      {
        id: '2b-u2',
        title: '第二单元 我们自己',
        lessons: [
          {
            id: '2b-u2-l1',
            title: '观察我们的身体',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '进一步感知皮肤下的骨骼、关节、肌肉以及胸腔呼吸起伏。',
            pedagogyTip: '摸一摸自己的肋骨和关节后，借助 3D 半透明透视层定位内部主要骨骼与肌肉。',
            keyVariables: ['透视层级(皮肤/骨骼)', '关节活动']
          },
          {
            id: '2b-u2-l2',
            title: '测试反应快慢',
            coreConceptId: 6,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '通过抓尺子游戏体会眼、脑、手协同配合与反复练习对反应速度的影响。',
            pedagogyTip: '双人抓尺子实操为主，3D 演示神经信号从视觉传到手指的毫秒级路径。',
            keyVariables: ['抓尺测试次数', '信号传导路径']
          },
          {
            id: '2b-u2-l3',
            title: '身体的“时间胶囊”',
            coreConceptId: 8,
            crossConcept: '稳定与变化',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '对比婴儿到成年阶段身高、体重变化，感受生命的持续成长。',
            pedagogyTip: '结合学生成长照片制作时间胶囊，3D 身高成长轴辅助对比不同年龄比例变化。',
            keyVariables: ['年龄滑块', '生长曲线展示']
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
            presetEngine: 'ai_sandbox',
            summary: '通过加盖与不加盖烧杯对比实验，理解水蒸发的现象及影响蒸发快慢的因素。',
            pedagogyTip: '控制风速、温度或表面积单一变量实测，3D 微观水分子逃逸动画解释看不见的水蒸气。',
            keyVariables: ['温度高低', '是否加盖/通风']
          },
          {
            id: '3a-u1-l2',
            title: '水沸腾了',
            coreConceptId: 1,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '安全使用酒精灯与温度计加热水至 100°C，观察气泡变化与白气现象。',
            pedagogyTip: '强调酒精灯熄灭规范，3D 可模拟不同加热时间的水温曲线与气泡由下而上变大的过程。',
            keyVariables: ['加热功率', '温度计读数']
          },
          {
            id: '3a-u1-l3',
            title: '水能溶解多少物质',
            coreConceptId: 1,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '在等量水中分别一份一份加入食盐和小苏打，对比不同物质的溶解度。',
            pedagogyTip: '引导学生严控水量和每份加药匙数，3D 展示饱和状态下溶质微粒不再分散的画面。',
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
            presetEngine: 'ai_sandbox',
            summary: '倒扣带纸团塑料杯入水并扎孔，实证看不见的空气确实占据空间。',
            pedagogyTip: '学生亲手压杯入水感受浮力后，3D 剖面清晰呈现杯底空气柱把水面压住的动态边界。',
            keyVariables: ['压入深度', '杯底小孔开关']
          },
          {
            id: '3a-u2-l2',
            title: '压缩空气',
            coreConceptId: 1,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '堵住注射器管口推拉活塞，对比空气与水在被压缩与拉伸时的明显差异。',
            pedagogyTip: '3D 注射器同步联动内部空气微粒间距变化，解释空气容易被压缩而水几乎不可压缩。',
            keyVariables: ['介质(空气/水)', '活塞推拉位置']
          },
          {
            id: '3a-u2-l3',
            title: '热空气和冷空气',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '观察“热气球”塑料袋上升及纸蛇旋转实验，认识热空气上升、冷空气补充的对流原理。',
            pedagogyTip: '注意用火安全，3D 对流热力粒子箭头可直观呈现海陆风和室内冷暖气流循环。',
            keyVariables: ['热源温度', '气流粒子显示']
          }
        ]
      },
      {
        id: '3a-u3',
        title: '第三单元 天气',
        lessons: [
          {
            id: '3a-u3-l1',
            title: '我们关心天气',
            coreConceptId: 10,
            crossConcept: '系统与模型',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '识别气温、降水量、风向、风速与云量等构成天气的核心气象要素。',
            pedagogyTip: '配合连续一周的校园气象台记录，3D 用于直观演示各气象要素如何共同构成天气系统。',
            keyVariables: ['天气类型切换', '云量与风速']
          },
          {
            id: '3a-u3-l2',
            title: '测量气温',
            coreConceptId: 10,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '学习百叶箱阴凉通风处读数规范与气温计“平视液柱顶端”的精确读数法。',
            pedagogyTip: '3D 气温计可放大零上零下刻度并交互检查平视、俯视、仰视产生的读数误差。',
            keyVariables: ['环境气温', '观测视角校验']
          },
          {
            id: '3a-u3-l3',
            title: '观测风',
            coreConceptId: 10,
            crossConcept: '结构与功能',
            lessonType: '工程设计类',
            presetEngine: 'ai_sandbox',
            summary: '自制简易风向标与风旗，理解风向是指“风吹来的方向”。',
            pedagogyTip: '户外测风向后，在 3D 场景中转动来风方向，检验风向标箭头为何总是指向来风处。',
            keyVariables: ['来风方位角', '风力等级(0-12)']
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '在等长轨道上释放不同坡度或材质的小球，用秒表测量耗时比较速度大小。',
            pedagogyTip: '落实单一变量控制：相同轨道长度下对比时间越短运动越快。',
            keyVariables: ['斜面坡度', '赛跑秒表计时']
          }
        ]
      },
      {
        id: '3b-u2',
        title: '第二单元 动物的一生',
        lessons: [
          {
            id: '3b-u2-l1',
            title: '迎接蚕宝宝的到来',
            coreConceptId: 8,
            crossConcept: '稳定与变化',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '观察蚕卵的大小、颜色变化及孵化条件，开始长期饲养与观察日记。',
            pedagogyTip: '本课以真实自然观察为主，建议仅做生命周期 3D 辅助模型，绝不以虚拟动画替代学生亲手养蚕观察。',
            keyVariables: ['温度湿度条件', '蚕卵发育阶段']
          },
          {
            id: '3b-u2-l2',
            title: '蚕长大了',
            coreConceptId: 8,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '观察蚕幼虫期蜕皮、进食桑叶及胸足腹足与气门等精细结构。',
            pedagogyTip: '本课以真实自然观察为主，建议仅做生命周期 3D 辅助模型，3D 局部放大帮助辨认气门与假足。',
            keyVariables: ['龄期切换(1-5龄)', '气门/足部高亮']
          },
          {
            id: '3b-u2-l3',
            title: '蚕的一生',
            coreConceptId: 8,
            crossConcept: '稳定与变化',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '梳理蚕“卵—幼虫—蛹—成虫”四个完全变态发育阶段与生命周期规律。',
            pedagogyTip: '本课以真实自然观察为主，建议仅做生命周期 3D 辅助模型，串联学生数周记录的养蚕日记。',
            keyVariables: ['生命周期时间轴', '四阶段对比']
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '模拟月球绕地球公转时被太阳照亮部分的变化，理解农历一个月内月相盈亏。',
            pedagogyTip: '学生在教室“黑屋手电筒”模拟基础上，利用 3D 地球视角切换直观解开月相成因。',
            keyVariables: ['农历日期(初一-三十)', '太空/地球双视角']
          },
          {
            id: '3b-u3-l3',
            title: '地球——水的星球',
            coreConceptId: 10,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '通过数方格对比地球表面约 71% 为海洋、29% 为陆地，增强珍惜淡水意识。',
            pedagogyTip: '旋转 3D 地球模型配合水陆面积网格统计，让学生直观建立“蓝色水球”印象。',
            keyVariables: ['经纬网格叠加', '海陆占比统计']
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
            presetEngine: 'ai_sandbox',
            summary: '通过拨动钢尺、橡皮筋和敲击音叉碰乒乓球，实证声音是由物体振动产生的。',
            pedagogyTip: '亲手触摸喉咙与音叉振动后，用 3D 慢动作放大微小振动与空气声波疏密传递。',
            keyVariables: ['物体类型(音叉/钢尺)', '振动频率放慢倍数']
          },
          {
            id: '4a-u1-l2',
            title: '声音的强与弱',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '改变拨动钢尺或敲击鼓面的力度，探究音量大小与振动幅度的正比关系。',
            pedagogyTip: '控制拨动伸出长度不变，仅改变用力大小，3D 同步显示振幅高度与分贝波形。',
            keyVariables: ['拨动力度(轻/中/重)', '振幅可视化']
          },
          {
            id: '4a-u1-l3',
            title: '声音的高与低',
            coreConceptId: 3,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '观察吸气和呼气时胸廓、膈肌与肺的协同运动，制作模拟肺呼吸装置。',
            pedagogyTip: '先让学生按住肋骨深呼吸体验，再用 3D 胸腔剖面联动下拉膈肌演示气压变化。',
            keyVariables: ['呼吸状态(吸气/呼气)', '膈肌位移幅度']
          },
          {
            id: '4a-u2-l2',
            title: '呼吸与健康生活',
            coreConceptId: 6,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '测定安静与跳动一分钟后的呼吸次数变化，理解运动增加氧气需求量。',
            pedagogyTip: '组织课堂原地高抬腿实测脉搏和呼吸次数，3D 模型辅助显示肺泡气体交换速度变化。',
            keyVariables: ['运动状态(安静/快跑)', '每分钟呼吸频率']
          },
          {
            id: '4a-u2-l3',
            title: '食物在身体里的旅行',
            coreConceptId: 6,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
        id: '4b-u1',
        title: '第一单元 植物的生长变化',
        lessons: [
          {
            id: '4b-u1-l1',
            title: '种子里孕育着新生命',
            coreConceptId: 8,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '解剖浸泡后的蚕豆种子，观察种皮、子叶、胚芽和胚根的内部结构。',
            pedagogyTip: '实物解剖蚕豆后，3D 爆炸拆解结构图可清晰对照胚芽如何长成茎叶、胚根长成根。',
            keyVariables: ['结构爆炸拆解', '胚器官高亮']
          },
          {
            id: '4b-u1-l2',
            title: '茎和叶',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '通过红墨水浸泡凤仙花茎及套塑料袋实验，实证茎的运输作用和叶的蒸腾作用。',
            pedagogyTip: '结合切开红茎实物观察，3D 剖面导管粒子流直观展现水分自下而上输运过程。',
            keyVariables: ['光照强度', '水分导管流向']
          },
          {
            id: '4b-u1-l3',
            title: '凤仙花开花了',
            coreConceptId: 8,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '解剖完全花结构（萼片、花瓣、雄蕊、雌蕊），认识传粉与果实形成。',
            pedagogyTip: '实体花朵解剖搭配 3D 授粉动态路径演示，清晰呈现花粉如何到达胚珠。',
            keyVariables: ['花器官剥离层级', '传粉路径动画']
          }
        ]
      },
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
            presetEngine: 'ai_sandbox',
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
            id: '4b-u3-l1',
            title: '岩石与土壤的故事',
            coreConceptId: 10,
            crossConcept: '稳定与变化',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '了解岩石记录地球演化历史，土壤经历漫长风化形成的过程。',
            pedagogyTip: '实物标本观察结合 3D 地层时间剖面展示岩石风化演变为土壤的漫长历程。',
            keyVariables: ['风化时间轴', '地层剖面']
          },
          {
            id: '4b-u3-l2',
            title: '认识几种常见的岩石',
            coreConceptId: 10,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '用放大镜、小刀和铜钥匙刻划比较花岗岩、砂岩、大理岩的纹理、颗粒与硬度。',
            pedagogyTip: '真标本敲击刻划搭配 3D 岩石矿物晶体颗粒高亮，分辨石英、长石和云母。',
            keyVariables: ['岩石品种切换', '矿物成分高亮']
          },
          {
            id: '4b-u3-l3',
            title: '比较不同的土壤',
            coreConceptId: 10,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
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
            id: '5a-u1-l1',
            title: '有关光的思考',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '区分自身发光的光源与反射光的物体，认识人眼看清物体的条件。',
            pedagogyTip: '暗箱看苹果实验后，利用 3D 光线追踪切换“开灯/闭灯”与“镜面/月亮反射”。',
            keyVariables: ['光源开关', '光路反射显示']
          },
          {
            id: '5a-u1-l2',
            title: '光是怎样传播的',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
            id: '5a-u2-l1',
            title: '地球的表面',
            coreConceptId: 10,
            crossConcept: '结构与功能',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '识别高原、山地、平原、丘陵、盆地等五大典型地形地貌特征。',
            pedagogyTip: '通过 3D 等高线地形沙盘旋转与剖面对比，快速区分海拔高度与起伏程度。',
            keyVariables: ['地形地貌切换', '等高线叠加']
          },
          {
            id: '5a-u2-l2',
            title: '地球的结构',
            coreConceptId: 10,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'earth',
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
            presetEngine: 'ai_sandbox',
            summary: '理解地壳运动与地幔岩浆沿薄弱处喷出地表的过程及其对地表形态的塑造。',
            pedagogyTip: '结合土豆泥番茄酱模拟实验，利用 3D 火山断面演示岩浆房受压上升喷发过程。',
            keyVariables: ['地壳压力值', '火山剖面视角']
          }
        ]
      },
      {
        id: '5a-u3',
        title: '第三单元 计量时间',
        lessons: [
          {
            id: '5a-u3-l1',
            title: '时间在流逝',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '了解日晷、燃香等古代计时方法，寻找具有“等时性”的自然规律。',
            pedagogyTip: '实测一柱香燃烧刻度的同时，用 3D 燃香计时对比风力干扰引起的计时误差。',
            keyVariables: ['风力扰动', '计时精度比较']
          },
          {
            id: '5a-u3-l2',
            title: '机械摆钟',
            coreConceptId: 3,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'pendulum',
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
            summary: '工程应用挑战：反复调试摆绳长度，制作一个每分钟精确摆动 60 次（15秒15次）的“秒摆”。',
            pedagogyTip: '结合单摆周期公式 T=2π√(L/g)，引导学生逐步逼近 L≈25cm 实测 15 秒正好 15 次左右。',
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
        id: '5b-u1',
        title: '第一单元 生物与环境',
        lessons: [
          {
            id: '5b-u1-l1',
            title: '种子发芽实验',
            coreConceptId: 7,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '设计绿豆种子发芽对比实验，严格控制水分、温度和空气等单一变量。',
            pedagogyTip: '学生真实培植绿豆对比盒，3D 控制变量对照台用于推演缺水、低温或无空气组的对比结果。',
            keyVariables: ['水分/温度/空气开关', '生长天数']
          },
          {
            id: '5b-u1-l2',
            title: '食物链和食物网',
            coreConceptId: 7,
            crossConcept: '物质与能量',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '构建草—兔—狐等食物链与草原食物网，推演某一物种数量锐减对生态平衡的连锁影响。',
            pedagogyTip: '在 3D 生态金字塔中动态增减某种生物数量，观察其余营养级数量波形的连锁震荡。',
            keyVariables: ['生物种群数量调节', '能量流动箭头']
          },
          {
            id: '5b-u1-l3',
            title: '设计制作生态瓶',
            coreConceptId: 13,
            crossConcept: '系统与模型',
            lessonType: '工程设计类',
            presetEngine: 'ai_sandbox',
            summary: '合理配比水生植物、小鱼、螺蛳和光照，建立自给自足的微型生态系统。',
            pedagogyTip: '先在 3D 生态瓶沙盘测试生产者与消费者比例是否失衡（如鱼过多缺氧），再动手装瓶。',
            keyVariables: ['水草数量', '小鱼数量', '光照条件']
          }
        ]
      },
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '综合考虑成本、载重量、动力与舵向稳定性，绘制并迭代小船工程方案。',
            pedagogyTip: '可作为实体造船前的 3D 方案预演与预算核验工具，聚焦工程权衡思维。',
            keyVariables: ['船体尺寸参数', '动力与船舵角度']
          }
        ]
      },
      {
        id: '5b-u3',
        title: '第三单元 环境与我们',
        lessons: [
          {
            id: '5b-u3-l1',
            title: '地球——宇宙的奇迹',
            coreConceptId: 11,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '分析地球适宜生命存在的大气、液态水与日地距离条件，认识唯一家园的珍贵。',
            pedagogyTip: '在 3D 星球条件对比模型中调整大气层或日地距离，观察液态水存在区间的变化。',
            keyVariables: ['日地距离', '大气层保护']
          },
          {
            id: '5b-u3-l2',
            title: '解决垃圾问题',
            coreConceptId: 11,
            crossConcept: '稳定与变化',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '理解减量化、再利用、再循环理念，区分不同垃圾处理方式对土地和水源的影响。',
            pedagogyTip: '结合校园垃圾分类实调数据，3D 模拟填埋场渗滤液与资源回收闭环差异。',
            keyVariables: ['分类回收比例', '处理方式对比']
          },
          {
            id: '5b-u3-l3',
            title: '合理利用能源',
            coreConceptId: 11,
            crossConcept: '物质与能量',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '模拟温室效应成因，比较化石能源与风能、太阳能等可再生能源的环境代价。',
            pedagogyTip: '通过 3D 温室气体浓度滑块观察地表辐射热量滞留情况，直观理解碳中和意义。',
            keyVariables: ['温室气体浓度', '清洁能源占比']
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
            presetEngine: 'ai_sandbox',
            summary: '观察金属条和金属圆片上蜡油依次融化，理解热传导总是由高温部分传向低温部分。',
            pedagogyTip: '真实感温变色片实验后，3D 红外热像色彩渐变清晰演示中心加热与边缘加热的热流方向。',
            keyVariables: ['加热点位置(中心/边缘)', '热传导时间']
          },
          {
            id: '5b-u4-l2',
            title: '热在水中的传递',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '通过高锰酸钾或感温粉在加热烧杯中的循环轨迹，认识液体的热对流现象。',
            pedagogyTip: '3D 透明烧杯呈现热水上升、冷水下降的闭合对流环路，避免真实染色剂模糊观测。',
            keyVariables: ['底部加热功率', '对流示踪粒子']
          },
          {
            id: '5b-u4-l3',
            title: '哪个传热快',
            coreConceptId: 4,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '比较铜、铝、铁与木头、塑料的导热快慢，区分热的良导体与不良导体。',
            pedagogyTip: '控制金属棒粗细、长度和蜡环距离完全相同，3D 同步计录各材质熔化时间排行榜。',
            keyVariables: ['材料对比(铜/铁/铝/木)', '加热时间']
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '学习使用光学显微镜观察洋葱内表皮细胞，识别细胞壁、细胞核与液泡结构。',
            pedagogyTip: '课堂重在规范练习玻片制作与显微镜对光调焦，3D 细胞立体剥离模型辅助区分平面切片与立体结构。',
            keyVariables: ['显微镜放大倍率', '细胞器剖面高亮']
          },
          {
            id: '6a-u1-l3',
            title: '微小世界和我们',
            coreConceptId: 12,
            crossConcept: '系统与模型',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '梳理从肉眼、放大镜、光学显微镜到电子显微镜观测尺度的演进。',
            pedagogyTip: '使用 3D 尺度缩放条（米→毫米→微米→纳米）帮助学生建立空间数量级概念。',
            keyVariables: ['观察尺度滑块', '代表性样本切换']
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
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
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
            id: '6a-u3-l1',
            title: '紧密联系的工具和技术',
            coreConceptId: 12,
            crossConcept: '结构与功能',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '通过取核桃仁等活动体验专用工具与技术手段如何显著提高效率。',
            pedagogyTip: '课堂重在分组实操对比徒手与核桃夹等工具差异，3D 可辅助拆解夹具杠杆支点。',
            keyVariables: ['工具切换', '施力点位置']
          },
          {
            id: '6a-u3-l2',
            title: '斜面',
            coreConceptId: 3,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '移动支点位置撬动大石头或钩码，认识省力杠杆、费力杠杆与等臂杠杆。',
            pedagogyTip: '实操撬棍杠杆尺后，3D 可任意拖动支点位置并实时标注力臂长度与平衡力矩。',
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
            presetEngine: 'ai_sandbox',
            summary: '重现奥斯特实验：通电直导线靠近指南针使磁针偏转，增大电流或绕成线圈效应增强。',
            pedagogyTip: '串联电池与短接测试仅可瞬间闭合观察，3D 模拟可以安全稳定展示通电瞬间磁偏转与磁感线。',
            keyVariables: ['开关通断', '线圈匝数/电流方向']
          },
          {
            id: '6a-u4-l2',
            title: '电磁铁',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '制作铁钉电磁铁，用控制变量法探究电磁铁磁力大小与线圈匝数、电池节数的关系。',
            pedagogyTip: '保持单一变量：先固定电池节数改匝数(20/40/60圈)，再固定匝数改节数测吸起大头针数量。',
            keyVariables: ['线圈匝数', '电池节数', '电流方向']
          },
          {
            id: '6a-u4-l3',
            title: '能量的转化和利用',
            coreConceptId: 4,
            crossConcept: '物质与能量',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '分析电风扇、太阳能小车、水力发电站中电能、光能、机械能与内能的相互转化。',
            pedagogyTip: '在 3D 能量链工坊连接不同发电与用电器节点，实时高亮呈现能量转化路径。',
            keyVariables: ['能源类型(水电/风电/光伏)', '负载设备']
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
            id: '6b-u1-l1',
            title: '了解我们的住房',
            coreConceptId: 13,
            crossConcept: '系统与模型',
            lessonType: '工程设计类',
            presetEngine: 'ai_sandbox',
            summary: '解剖现代住房的框架承重、供水、供电、采光与通风等相互配合的系统。',
            pedagogyTip: '用 3D 透明建筑分层剥离墙体与管线，帮助学生理解“工程是多个系统协同工作的结果”。',
            keyVariables: ['系统图层(框架/水电/暖通)', '结构剖视']
          },
          {
            id: '6b-u1-l2',
            title: '制作塔台模型',
            coreConceptId: 13,
            crossConcept: '结构与功能',
            lessonType: '工程设计类',
            presetEngine: 'ai_sandbox',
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
            presetEngine: 'ai_sandbox',
            summary: '依据高度、承重、抗风抗震和成本评分标准对初版模型进行诊断与工程迭代。',
            pedagogyTip: '引导对照评分量规定位薄弱节点，体验“测试—发现问题—优化迭代”的真实工程闭环。',
            keyVariables: ['底座配重', '斜撑加固方案']
          }
        ]
      },
      {
        id: '6b-u2',
        title: '第二单元 生物的多样性',
        lessons: [
          {
            id: '6b-u2-l1',
            title: '校园生物大搜索',
            coreConceptId: 7,
            crossConcept: '系统与模型',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '分区调查校园内不同微环境下的动植物分布并制作分布图。',
            pedagogyTip: '实地调研统计是核心，3D 校园沙盘仅用于汇总各小组发现并可视化生物栖息生境关联。',
            keyVariables: ['微生境分区', '物种分布图钉']
          },
          {
            id: '6b-u2-l2',
            title: '制作校园生物分布图',
            coreConceptId: 5,
            crossConcept: '结构与功能',
            lessonType: '观察记录类',
            presetEngine: 'ai_sandbox',
            summary: '运用二歧分类法根据显著特征整理常见动植物，理解分类学的层级思想。',
            pedagogyTip: '结合校园调研成果，用 3D 分类树模型把草本/木本、脊椎/无脊椎动物节点清晰挂接。',
            keyVariables: ['二歧分类标准', '类群高亮']
          },
          {
            id: '6b-u2-l3',
            title: '古代生物的多样性',
            coreConceptId: 8,
            crossConcept: '稳定与变化',
            lessonType: '3D模型类',
            presetEngine: 'ai_sandbox',
            summary: '观察猛犸象、三叶虫、恐龙化石特征，对比古代生物与现代近亲的演化联系。',
            pedagogyTip: '借助 3D 化石复原切变视图，从岩石地层深度对照古老物种向现代物种的演替。',
            keyVariables: ['地层年代滑块', '化石/复原切换']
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
            presetEngine: 'ai_sandbox',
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
            id: '6b-u4-l1',
            title: '厨房里的物质与变化',
            coreConceptId: 2,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '分辨冰融化、水烧开（物理变化）与米饭煮熟、铁锅生锈（化学变化）的本质区别。',
            pedagogyTip: '通过 3D 分子微粒视角展示物理变化仅改变分子间距，化学变化则是原子重新组合生成新物质。',
            keyVariables: ['变化场景切换', '分子微观透视']
          },
          {
            id: '6b-u4-l2',
            title: '产生气体的变化',
            coreConceptId: 2,
            crossConcept: '物质与能量',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '将小苏打与白醋混合产生二氧化碳气体，体验收集气体并使燃着小木条熄灭的检验方法。',
            pedagogyTip: '课堂实操小苏打白醋反应并触摸瓶壁变凉，3D 模型辅助表现气体生成速率与密度下沉灭火效果。',
            keyVariables: ['小苏打/白醋配比', '气体收集检验']
          },
          {
            id: '6b-u4-l3',
            title: '铁生锈了',
            coreConceptId: 2,
            crossConcept: '稳定与变化',
            lessonType: '器材实验类',
            presetEngine: 'ai_sandbox',
            summary: '对比空气、纯水、空气+水、盐水等环境下的铁钉变化，实证铁生锈需要水和空气共同作用。',
            pedagogyTip: '结合为期数天的真实铁钉对照实验，用 3D 加速推演一周后各试管内铁锈厚度差异与防锈原理。',
            keyVariables: ['试管环境(纯水/干燥空气/水+空气/盐水)', '观察天数']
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

export function getEditionById(editionId) {
  return TEXTBOOK_EDITIONS.find((e) => e.id === editionId) || TEXTBOOK_EDITIONS[0];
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
  const v = TEXTBOOK_VOLUMES[8];
  return { volume: v, unit: v.units[2], lesson: v.units[2].lessons[2] };
}

export function getEditionUnitDisplay(unit, editionId) {
  if (editionId === 'std2022') {
    const firstLesson = unit.lessons[0];
    const concept = getCoreConceptById(firstLesson.coreConceptId);
    return `${concept.id}. ${concept.name} · ${unit.title.replace(/^第.+单元\s*/, '')}`;
  }
  if (editionId === 'sj') {
    return unit.title.replace(/^第(.+?)单元\s*/, '苏教对照·');
  }
  if (editionId === 'rjej') {
    return unit.title.replace(/^第(.+?)单元\s*/, '人教鄂教对照·');
  }
  return unit.title;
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
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      coreConceptId: concept.id,
      crossConcept: '系统与模型',
      lessonType: presetEngine === 'earth' || presetEngine === 'solar_sandbox' ? '3D模型类' : '器材实验类',
      presetEngine,
      summary: `围绕“${cleanTitle}”开展 2022 版新课标交互式 3D 探究教学与变量实证。`,
      pedagogyTip: '建议教师先引导学生提出猜想，再通过 3D 交互台调节核心变量、采集数据并总结规律。',
      keyVariables: ['核心变量控制', '现象对比观测']
    }
  };
}

export function getFallbackDirections(lesson, coreConcept, gradeBand) {
  const engine = lesson.presetEngine || 'ai_sandbox';
  const bandGoal = gradeBand?.goal || '围绕单一变量寻找实证';
  const conceptLabel = `${coreConcept.id}. ${coreConcept.name}`;

  if (engine === 'pendulum') {
    return [
      {
        id: 'A',
        category: '控制变量器材实验台',
        title: '单摆等时性与摆长控制变量实测台',
        description: '完整呈现金属铁架台、动态伸缩摆绳、可换轻中重摆锤与高清标尺；严格遵循 T=2π√(L/g) 物理规律，一键开启 15 秒标准计时并自动录入实验数据表。',
        variables: ['摆绳长度 (15–60 cm)', '摆锤重量 (轻/中/重)', '15 秒标准计时与 2 倍速'],
        standardAlignment: `对齐「${conceptLabel}」与学段目标（${bandGoal}），实证摆长越短摆动越快、与摆重无关。`,
        engineType: 'pendulum',
        engineLabel: '精雕 3D 物理母版',
        recommended: true,
        initialPreset: { lengthCm: 30, mass: 'medium', gravity: 'earth', speed: 1 }
      },
      {
        id: 'B',
        category: '3D 结构剖切与原理可视化模型',
        title: '单摆周期公式动态标尺与视角剖析仪',
        description: '聚焦摆长起点（悬点至摆锤重心）与刻度标尺游标的精准对应关系，支持自由旋转俯仰观察摆角振幅保持与周期稳定性。',
        variables: ['摆长精确标尺读数', '摆锤尺寸与重心观察', '多角度 3D 视角锁定'],
        standardAlignment: `强化跨学科概念「${lesson.crossConcept}」，帮助学生建立摆长—周期物理模型。`,
        engineType: 'pendulum',
        engineLabel: '精雕 3D 物理母版',
        recommended: false,
        initialPreset: { lengthCm: 45, mass: 'heavy', gravity: 'earth', speed: 1 }
      },
      {
        id: 'C',
        category: '故障排查 / 生活情境互动探究',
        title: '地球 vs 月球重力对比与“校准秒摆”挑战',
        description: '模拟宇航员把单摆带到月球表面（g=1.62 m/s²）的跨情境反直觉对比，并挑战调出“15 秒正好摆动 15 次”的精准机械钟摆。',
        variables: ['重力切换 (地球 / 月球)', '25 cm 秒摆校准挑战', '实时 15s 偏差对比'],
        standardAlignment: `深化「稳定与变化」思维，检验学生能否迁移控制变量规律解决实际校准问题。`,
        engineType: 'pendulum',
        engineLabel: '精雕 3D 物理母版',
        recommended: false,
        initialPreset: { lengthCm: 25, mass: 'medium', gravity: 'moon', speed: 1 }
      }
    ];
  }

  if (engine === 'circuit') {
    return [
      {
        id: 'A',
        category: '控制变量器材实验台',
        title: '木质串联电路拼装与单刀开关实操台',
        description: '1:1 复刻小学实验室木质实验板、1/2 节电池盒、可点击上下闭合的 3D 单刀开关与透明钨丝小灯泡，直观观察电子粒子沿闭合回路流动与亮度差异。',
        variables: ['1 节 / 2 节电池串联切换', '3D 鼠标点击开关通断', '电子粒子流速可视化'],
        standardAlignment: `紧扣「${conceptLabel}」与（${bandGoal}），实证闭合回路与电压对灯泡亮度的影响。`,
        engineType: 'circuit',
        engineLabel: '精雕 3D 物理母版',
        recommended: true,
        initialPreset: { mode: 'closed', batteries: 1, showFlow: true }
      },
      {
        id: 'B',
        category: '3D 结构剖切与原理可视化模型',
        title: '小灯泡透明玻璃泡与闭合回路电流透视仪',
        description: '放大透明玻璃泡内部钨丝与两个金属连接点，清晰展示电流从电池正极出发流经开关、灯丝回到负极的完整空间路径。',
        variables: ['双节电池高亮强流', '透明玻璃泡钨丝特写', '电流方向粒子开关'],
        standardAlignment: `落实跨学科概念「${lesson.crossConcept}」，破除“电流只进灯泡一条线”的前概念迷思。`,
        engineType: 'circuit',
        engineLabel: '精雕 3D 物理母版',
        recommended: false,
        initialPreset: { mode: 'closed', batteries: 2, showFlow: true }
      },
      {
        id: 'C',
        category: '故障排查 / 生活情境互动探究',
        title: '电池正负极短路警报与电路故障排故实验室',
        description: '安全模拟小学课堂绝对不可真实久试的“正负极直接短路”（触发电池红光脉冲警报）以及灯座接触不良故障，训练有序排查思路。',
        variables: ['正常通路 / 开关断开 / 短路警报 / 接点故障', '安全红光脉冲警告', '排故结果记表'],
        standardAlignment: `培养科学探究与安全用电意识，落实 ${gradeBand?.label || '3-4年级'} 实证分析能力。`,
        engineType: 'circuit',
        engineLabel: '精雕 3D 物理母版',
        recommended: false,
        initialPreset: { mode: 'short', batteries: 1, showFlow: true }
      }
    ];
  }

  if (engine === 'earth') {
    return [
      {
        id: 'A',
        category: '控制变量器材实验台',
        title: '地球内部四圈层参数测控与对比实验台',
        description: '通过 0°–180° 平滑剖切滑块定量对比地壳、地幔、外核、内核的厚度比例、温度区间与物质状态并一键录入结构观察表。',
        variables: ['剖切角度 (0°–180°)', '圈层逐级高亮开关', '各层厚度数据记表'],
        standardAlignment: `对应「${conceptLabel}」与（${bandGoal}），建立地球内部圈层比例的定量认知。`,
        engineType: 'earth',
        engineLabel: '精雕 3D 物理母版',
        recommended: false,
        initialPreset: { cutAngle: 90, highlightLayer: 'none', autoRotate: false }
      },
      {
        id: 'B',
        category: '3D 结构剖切与原理可视化模型',
        title: '地球海陆外表与四圈层立体剖切模型',
        description: '深空星空背景下的程序化海陆地球，支持 0°–180° 零破面实心封口剖切与地壳/地幔/外核/内核高亮，自带各圈层百科浮卡与自转切换。',
        variables: ['0°–180° 实心切面滑块', '地壳/地幔/外核/内核高亮', '地球自转与科普浮卡'],
        standardAlignment: `完美契合跨学科概念「${lesson.crossConcept}」和「系统与模型」，透视肉眼不可见的地下结构。`,
        engineType: 'earth',
        engineLabel: '精雕 3D 物理母版',
        recommended: true,
        initialPreset: { cutAngle: 105, highlightLayer: 'mantle', autoRotate: true }
      },
      {
        id: 'C',
        category: '故障排查 / 生活情境互动探究',
        title: '“鸡蛋比喻地球”辨析与地壳薄度震撼对比',
        description: '直击常见教学误区：切开地球后聚焦仅占半径不到 1% 的“地壳”，对比“煮鸡蛋壳”模型与真实比例差异，启发学生寻找模型局限性。',
        variables: ['地壳超薄高亮对比', '全剖 180° 半球透视', '模型局限性探究提问'],
        standardAlignment: `引导高学段学生批判性审视科学模型边界，达成（${bandGoal}）课标要求。`,
        engineType: 'earth',
        engineLabel: '精雕 3D 物理母版',
        recommended: false,
        initialPreset: { cutAngle: 150, highlightLayer: 'crust', autoRotate: false }
      }
    ];
  }

  if (engine === 'solar_sandbox') {
    return [
      {
        id: 'A',
        category: '控制变量器材实验台',
        title: '八大行星轨道半径与公转速度调控实验台',
        description: '通过公转速度倍率滑块观察“离太阳越近公转越快、离太阳越远公转越慢”的规律，支持逐一点击行星记录轨道特征。',
        variables: ['公转速度倍率 (0x–4x)', '行星点击数据采样', '轨道清晰高亮'],
        standardAlignment: `服务「${conceptLabel}」与（${bandGoal}），定量归纳行星距离与公转周期的秩序。`,
        engineType: 'solar_sandbox',
        engineLabel: '内置 3D 太阳系引擎',
        recommended: false
      },
      {
        id: 'B',
        category: '3D 结构剖切与原理可视化模型',
        title: '太阳系大家庭 3D 公转全景演示仪',
        description: '沉浸式深空舞台呈现中心发光太阳与水、金、地、火、木、土（含斜向行星环）、天、海八大行星绕日公转，点击任意天体弹出科普名片。',
        variables: ['360° 轨道全景俯仰', '八大行星点击科普卡', '土星环与自转细节'],
        standardAlignment: `强化跨学科概念「系统与模型」，构建太阳系宏观空间尺度认知。`,
        engineType: 'solar_sandbox',
        engineLabel: '内置 3D 太阳系引擎',
        recommended: true
      },
      {
        id: 'C',
        category: '故障排查 / 生活情境互动探究',
        title: '“地球为什么宜居”类地与巨行星对比探究',
        description: '点击对比水星（过近炙烤）、金星（浓厚温室）、火星与地球的位置条件，探讨“如果地球公转轨道换到木星位置会发生什么”。',
        variables: ['暂停瞬时定格比对', '类地行星对比弹窗', '宜居带情境提问'],
        standardAlignment: `联动「人类活动与环境」，引导高段学生基于太空模型推演生命存在条件。`,
        engineType: 'solar_sandbox',
        engineLabel: '内置 3D 太阳系引擎',
        recommended: false
      }
    ];
  }

  const isObservation = lesson.lessonType === '观察记录类';
  const vars = Array.isArray(lesson.keyVariables) && lesson.keyVariables.length > 0
    ? lesson.keyVariables
    : ['关键变量控制', '状态开关切换', '实时数值读数'];

  return [
    {
      id: 'A',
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
