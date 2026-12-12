const model = '※ 教学模型示意 · 器材与运动非真实比例';

export const FINAL_STUDIO_LESSONS = {
  '5b-u2-l1': {
    engine: 'buoyancy_structure', mode: 'raft', run: '投放载重并观察', scaleNotice: model,
    baseline: { hull: 'wide', cargo: 3 }, anatomy: { hull: 'narrow' },
    controls: [['hull', '筏形', { wide: '宽底扎紧木排', narrow: '窄长竹筏' }], ['cargo', '垫圈个数', 0, 8, 1, ' 个']],
    question: '同样的垫圈逐个加到木排上，吃水线怎样变化？怎样摆才稳？',
    teacherTip: '吃水是水面到船底的距离。同一稳定漂浮的船增加载荷会排开更多水。载物须分散，宽底能增强抗侧倾能力。数值为教具的示意读数。',
    faults: [
      ['raft_loose', '竹竿没有扎紧', /竹.*扎|筏.*散/, { loose: true, cargo: 4, start: true }, '加垫圈后，排面慢慢裂开，垫圈跌进水里。', '两侧的绑带还连着吗？木条之间的缝起了什么变化？', '把同组木条捆紧，再逐个均匀加载。', '水槽换成了清水', '垫圈质量变小了'],
      ['raft_bow_load', '把垫圈堆在船头同一边', /船头.*堆|垫圈.*一边/, { offCenter: true, cargo: 7, start: true }, '船头一角先压进水，筏面倾翻，垫圈滑落。', '俯视木排，哪边的垫圈最多？', '把载荷分散摆在中心线两侧。', '绑带松开了', '木排没有接触水']
    ]
  },
  '5b-u2-l2': {
    engine: 'buoyancy_structure', mode: 'clay_boat', run: '放入水中测试', scaleNotice: model,
    baseline: { material: 'clay', area: 16, rim: 5, cargo: 3 }, anatomy: { area: 20 },
    controls: [['material', '同质量材料', { clay: '橡皮泥', foil: '铝箔' }], ['area', '底宽档位', 12, 20, 4, ' cm'], ['rim', '船舷高度', 2, 8, 1, ' cm'], ['cargo', '垫圈个数', 0, 8, 1, ' 个']],
    question: '质量相同的实心团和空心船一起放入水里，哪种形状能浮起来载物？',
    teacherTip: '对照组用同材料、同质量。把下沉材料做成中空船形，可在进水前排开更多水。让船底密封并保留干舷，避免把材料名称当成沉浮结论。',
    faults: [
      ['clay_solid', '没有捏出空腔，只做了实心块', /实心|没有.*空腔/, { solid: true, start: true }, '两边的材料都下沉了，右边没有可以载物的船舱。', '从上方看，右边有没有能盛空气的船舱？', '保留相同质量，把右侧压成中空船形，并留足船舷。', '换了更轻的水', '船舷有裂缝'],
      ['clay_crack', '低船舷留有裂口，进水后继续载重', /裂口|裂缝|船舷.*矮/, { cracked: true, rim: 2, cargo: 5, start: true }, '船先浮了一会儿，水从缺口漫入，最后船和货物一起下沉。', '试着从水线侧面看，水先从哪里进入船舱？', '补齐船舷、封好裂口，逐级载重直至接近安全水线。', '右侧只有实心泥球', '加了太少的垫圈']
    ]
  },
  '5b-u2-l3': {
    engine: 'buoyancy_structure', mode: 'powered_boat', run: '启动推进测试', scaleNotice: model,
    baseline: { bow: 'pointed', power: 'fan', cargo: 4, rudder: true, divider: true }, anatomy: { power: 'motor' },
    controls: [['bow', '船头', { pointed: '尖船头', flat: '方船头' }], ['power', '推进方式', { fan: '船上风扇', motor: '水下电动推进' }], ['cargo', '垫圈个数', 0, 8, 1, ' 个'],
      ['rudder', '航向', { true: '安装船舵', false: '拆掉船舵' }], ['divider', '货舱', { true: '分格', false: '未分格' }]],
    question: '固定动力和载重时，哪种船头走得更远？货物固定和船舵分别解决什么问题？',
    teacherTip: '评估时分开比较船形、动力、舵和装载。阻力与航速差异是本模型的相对示意，真实航行还受水深、风向和船体细节影响。',
    faults: [
      ['boat_shifted_cargo', '没有分格，货物滚向一边', /未分格|货物.*滚|偏载/, { divider: false, cargo: 6, start: true }, '小船启动后货物越滚越偏，船身先侧倾再翻入水。', '转到船舱上方，启动前后重物位置一样吗？', '加分隔栏，把货物固定在中心线两侧后再测试。', '推进器没启动', '水槽里水太少'],
      ['boat_off_axis', '拆掉船舵，推进器还偏在一侧', /偏心|没有.*舵|拆.*舵/, { rudder: false, offAxis: true, start: true }, '推进器在转，但船头连续偏转，没能沿水槽中线前进。', '俯视船尾，推力作用的位置在船体中线上吗？', '将推进器放回中线，装好船舵并重新试航。', '货物滚到了一边', '船头碰到槽壁而停住']
    ]
  },
  '6b-u1-l2': {
    engine: 'buoyancy_structure', mode: 'tower_build', run: '横向推力测试', scaleNotice: model,
    baseline: { brace: true, width: 'wide', load: 1 }, anatomy: { load: 0 },
    controls: [['brace', '支撑结构', { true: '三角形斜撑', false: '四边形框架' }], ['width', '底座', { wide: '上小下大', narrow: '上下一样宽' }], ['load', '顶载砝码', 0, 4, 1, ' 块']],
    question: '同样轻推塔台，哪种连接较难歪斜？底座变窄会有什么影响？',
    teacherTip: '节点连接牢固时，三角形支撑有助于限制框架变形。将重物升高或缩窄底座会使整体更容易倾倒。验收区分结构变形和整体倾倒。',
    faults: [
      ['tower_no_brace', '只搭四边形，没有装三角斜撑', /四边形|缺.*斜撑|没有.*斜撑/, { brace: false, start: true }, '轻推上层，四边形歪成了斜框，底部仍在台面上。', '观察每层的对角线，哪里还能加一根吸管？', '给各面增加三角形斜撑，并检查胶带节点。', '底座太宽', '砝码从顶部滑落了'],
      ['tower_top_heavy', '窄底座上堆了太多重物', /上重下轻|底座.*窄/, { width: 'narrow', load: 4, topHeavy: true, start: true }, '框架还保持形状，但整个塔绕底脚倾倒。', '塔是每层变形了，还是整个绕一只底脚翻倒？', '加宽底座，将非必需重物从塔顶移走，然后重测。', '塔身没有任何斜撑', '地面本来就是斜的']
    ]
  },
  '6b-u1-l3': {
    engine: 'buoyancy_structure', mode: 'tower_eval', run: '开始量化评估', scaleNotice: model,
    baseline: { test: 'wind', strength: 2, load: 2, brace: true }, anatomy: { test: 'shake' },
    controls: [['test', '测试项目', { load: '顶部承重', wind: '侧面风扇', shake: '振动平台' }], ['strength', '风力 / 振动档', 1, 3, 1, ' 档'], ['load', '砝码数量', 0, 6, 1, ' 块'],
      ['brace', '塔身结构', { true: '三角形斜撑', false: '四边形框架' }]],
    question: '逐项记录承重、抗风、抗震结果。塔台在哪一项最需要改进？',
    teacherTip: '先查高度和固定方式达标，再用相同档位分项评估。记录顶部最大侧移和是否倾倒。评分是本课统一换算值，不能用于真实结构验收。',
    faults: [
      ['tower_raised_only', '只加高，未加固底座和斜撑', /只.*加高|增高.*加固/, { raised: true, brace: false, test: 'wind', strength: 3, start: true }, '顶端明显摆动，随后塔身向侧方倒下。', '与标尺和底脚一起比，增高后哪一处没有相应改变？', '降低不必要的高度，增加斜撑并加宽底座，再按同档重测。', '没有打开风扇', '顶部没有放书'],
      ['tower_unfixed_short', '底座未固定且高度不足就开始评估', /没.*固定|高度.*不足|未达标/, { unfixed: true, test: 'shake', strength: 2, start: true }, '振动时塔底沿平台打滑，顶端还没到最低高度线，得不到可比评分。', '先看最低高度线和底脚，哪两处条件和要求不一致？', '先补足高度并固定底座，满足相同条件后再测。', '风力档太大', '顶部加载了六块砝码']
    ]
  },
  '4a-u2-l1': {
    engine: 'life_micro', mode: 'breathing', run: '操作膈肌模型', scaleNotice: '※ 呼吸装置为教学模型示意',
    baseline: { breath: 'in' }, anatomy: { breath: 'out' },
    controls: [['breath', '呼吸阶段', { in: '吸气：向下拉膜', out: '呼气：向上推膜' }]],
    question: '向下拉膜后气球怎么变？往上推呢？模型里的橡皮膜代表什么？',
    teacherTip: '吸气时膈肌收缩下降，胸腔容积增大；呼气时通常放松上移。瓶壁没有模拟肋骨主动运动。漏气时瓶内外气压很难拉开差异。',
    faults: [
      ['breath_reversed', '把向上推膜当成吸气', /倒推|上推.*吸气|方向.*反/, { reversed: true, breath: 'in', start: true }, '底部橡皮膜向上鼓起，两个气球缩小了。', '橡皮膜上移后，罩内给气球留下的空间是变大还是变小？', '向下拉膜、观察肺膨胀；向上推膜对应呼气。', '钟罩接口漏气', '进气管堵住了'],
      ['breath_air_leak', '钟罩接口漏气', /漏气|接口.*松/, { leaky: true, breath: 'in', start: true }, '底膜向下移动，两个气球几乎没变大，管口旁有可见缝隙。', '看看进气管与罩口之间，气流还能从哪里走？', '密封罩口周边，再以同样幅度向下拉膜。', '底膜被向上推了', '气球已充到最大']
    ]
  },
  '4a-u2-l3': {
    engine: 'life_micro', mode: 'digestion', run: '送入食物团', scaleNotice: '※ 人体器官模型为教学比例示意',
    baseline: { speed: 1 }, anatomy: { speed: 0.5 },
    controls: [['speed', '通过速度', 0.5, 2, 0.5, '×']],
    question: '食物经过哪些器官？在哪里吸收大部分养分？',
    teacherTip: '小肠吸收大部分养分，大肠主要重吸收水分等，胃也能吸收某些物质。模型简化了口咽、肠道分段以及消化腺。',
    faults: [
      ['digestion_wrong_route', '把小肠接在胃的前面', /小肠.*前|顺序.*反|颠倒/, { wrongRoute: true, start: true }, '食物团从食道出来先进入下方肠段，之后才进入胃。', '跟着食物团走，食道末端连接的是哪段器官？', '复原口腔→食道→胃→小肠→大肠的顺序。', '食物团太小', '大肠没有吸水'],
      ['digestion_stomach_absorb', '把主要养分吸收演示管接到了胃', /胃.*主要|胃.*吸收/, { stomachAbsorb: true, start: true }, '大批养分颗粒从胃模型旁分流，而小肠对应的吸收支路没有工作。', '这根收集养分的支路插在何处？比较胃和小肠哪个有更大的吸收表面？', '把主要养分吸收演示管接回小肠，沿盘曲小肠观察。', '食道被接到了大肠', '食物团卡在口腔']
    ]
  },
  '5a-u4-l1': {
    engine: 'life_micro', mode: 'arm_motion', scaleNotice: '※ 骨骼与肌肉连接为教学模型示意',
    baseline: { angle: 55 }, anatomy: { angle: 90 },
    controls: [['angle', '屈臂角度', 0, 110, 5, '°']],
    question: '屈臂和伸臂时，肘两侧的肌肉哪边缩短变粗、哪边舒张？',
    teacherTip: '示意主动屈肘与伸肘的拮抗关系。真实人体为稳定关节也可能有协同收缩。模型将肌腱连接、骨和关节都显露出来。',
    faults: [
      ['arm_both_contract', '同时拉紧内外两条肌肉来屈臂', /同时.*收缩|两条.*拉紧/, { both: true, angle: 95 }, '内外两条肌肉都鼓起，肘关节却几乎没有朝目标角度转动。', '看看两条肌肉各拉向哪边，同时拉紧会怎样？', '屈臂时内侧收缩外侧舒张，伸臂时交换。', '肘关节完全不存在', '两条肌肉都舒张了'],
      ['arm_tendon_gap', '肌腱没有跨过肘关节连接前臂', /没.*跨过|没.*连接|肌腱.*脱/, { detached: true, angle: 95 }, '内侧肌肉缩短，但它的末端没有拉到前臂，前臂保持原位。', '顺着内侧肌肉找末端，力有没有传到活动的骨上？', '把肌腱跨过关节并接到前臂骨上。', '肌肉太长', '量角器上的零点错了']
    ]
  },
  '5a-u4-l2': {
    engine: 'life_micro', mode: 'circulation', run: '启动洗耳球循环', scaleNotice: '※ 循环路径为教学模型示意',
    baseline: { activity: 'rest' }, anatomy: { activity: 'active' },
    controls: [['activity', '身体状态', { rest: '平静', active: '运动后' }]],
    question: '挤压与松手时液体各往哪里走？同一时间内，运动后模型完成多少次循环？',
    teacherTip: '洗耳球只显示泵出与重新充盈。模型的进、出支路表示有方向的循环，心率是假设对照值，不作健康判断。',
    faults: [
      ['heart_tube_blocked', '把回流软管夹扁了', /夹.*软管|回流.*阻断/, { clamped: true, start: true }, '开始挤压还能看到少量液体离开，松手后洗耳球没有恢复原来的体积。', '找找回流那根软管，哪个位置改变了截面？', '移开夹子，保持回流软管畅通。', '水槽中没有液体', '把两个软管接口对调了'],
      ['heart_no_release', '只挤压洗耳球，没有松手回充', /只.*挤压|不.*松手|只.*压出/, { held: true, activity: 'active', start: true }, '第一次可以压出红液，之后不论等待多久都看不到下一次泵出。', '比较洗耳球挤压前后，它什么时候重新变圆？', '每次挤压后松手，让洗耳球重新回充，再比较节奏。', '水换成了颜色很浅的液体', '回流软管被夹住了']
    ]
  },
  '6a-u1-l2': {
    engine: 'life_micro', mode: 'onion_cells', scaleNotice: '※ 显微视野为放大教学示意',
    baseline: { focus: 50, stained: true }, anatomy: { stained: true },
    controls: [['focus', '准焦螺旋', 0, 100, 5, '%'], ['stained', '装片', { true: '染色薄表皮', false: '未染色薄表皮' }]],
    question: '单层表皮调清楚后，能否从重复的砖形轮廓辨认四类结构？',
    teacherTip: '薄表皮平铺、适当染色可提高细胞核与周围结构的反差。显微图是理想化示意，实际液泡和细胞质的可见程度随制片、染色与光照而变。',
    faults: [
      ['onion_out_of_focus', '没有调好准焦螺旋', /没.*准焦|不.*对焦|视野.*模糊/, { focus: 5 }, '视野均匀发亮但边界弥散，各个细胞轮廓无法辨认。', '载物台和物镜之间的距离还可以微调吗？', '缓慢调节准焦螺旋，先找到轮廓最清楚的位置。', '已叠了三层表皮', '用了空的载玻片'],
      ['onion_thick_fold', '表皮撕得过厚而且没有展平', /表皮.*厚|没.*展平|重叠/, { thick: true, focus: 50 }, '不同方向的细胞轮廓叠在一起，深色褶皱遮住中间视野。', '移动到褶皱边上，那里和中心看到的细胞层数一样吗？', '重新撕取一层薄表皮，滴水后展平再盖玻片。', '准焦螺旋转远了', '反光镜没有对光']
    ]
  },
  '4b-u3-l3': {
    engine: 'life_micro', mode: 'soil_drainage', run: '等时浇水并计时', scaleNotice: model,
    baseline: { water: 60, seconds: 8 }, anatomy: { seconds: 10 },
    controls: [['water', '每组加水', 40, 80, 10, ' mL'], ['seconds', '观察时长', 6, 10, 1, ' 秒']],
    question: '同样的土量、水量和等待时间，哪组漏得快、量筒里最多？',
    teacherTip: '比较同体积、相近初始含水量并按相同方式装填的样品。持续入渗还受团粒、压实、初始含水量等影响，模型结果仅对应这组控制条件。',
    faults: [
      ['soil_unequal_water', '三组倒入的水量或土量不等', /水量.*不等|土量.*不等|不等量/, { unfair: true, start: true }, '三组透明杯里的初始水位不齐，量筒排序也和等量测试不同。', '在看量筒之前，对比三个加水杯的起始水位一样吗？', '统一土量、水量、压实方式和计时，再比较。', '三只量筒的刻度相同', '每个漏斗里都少了滤纸'],
      ['soil_no_filter', '漏斗没有垫好滤纸', /没.*滤纸|未.*滤纸|漏.*泥沙/, { noFilter: true, start: true }, '漏斗滴下带颗粒的浑水，量筒底部出现沉积物。', '量筒里的深色颗粒从哪里漏下来的？漏斗底部还看得见挡土粒的薄层吗？', '用相同滤纸挡住各组土粒，然后重新读水位。', '三组加水时间相同', '量筒底在同一水平面']
    ]
  }
};
