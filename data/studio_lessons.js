import { FINAL_STUDIO_LESSONS } from './studio_final_lessons.js';

export const SCALE_NOTICE = '※ 非真实大小与距离比例示意';

// Controls use [property, label, choices] or [property, label, min, max, step, unit].
export const STUDIO_LESSONS = {
  '2a-u1-l3': {
    engine: 'optics', mode: 'sun_position', scaleNotice: true,
    baseline: { hour: 12 }, anatomy: { hour: 9 },
    controls: [['hour', '观测时刻', 7, 17, 0.5]],
    question: '同一根立杆，早、中、晚的影子朝哪边，各有多长？',
    faults: [
      ['sun_reversed_card', '把方位垫转反', /方位.*反|东.*西.*弄反/, { reversed: true, hour: 9 },
        '上午的太阳被标到了西北，地垫和校园方位对不上。', '太阳和立杆都没动，方位垫与固定北标还对得齐吗？',
        '用指南针校准地垫。背向太阳的一侧才是影子方向。', '立杆倒了', '太阳忽然换方向了'],
      ['sun_moved_pole', '把立杆换矮了再比影长', /立杆.*矮|换.*杆/, { poleHeight: 0.55, hour: 9 },
        '同一时刻测得的影子变短了。', '对照旁边的高度刻线，两次用的立杆一样高吗？',
        '固定立杆高度和位置，只改变观测时刻。', '太阳高度没有变化', '影子方向取反了']
    ]
  },
  '5a-u2-l3': {
    engine: 'earth', mode: 'volcano', scaleNotice: true, run: '演示气体积聚',
    baseline: { gas: 65, vent: 'weak' }, anatomy: { gas: 38 },
    controls: [['gas', '气体积聚程度（示意）', 0, 100, 5, '%'], ['vent', '通道', { weak: '薄弱通道', sealed: '受阻通道' }]],
    question: '气体如何推动岩浆沿薄弱处上升？',
    faults: [
      ['volcano_no_gas', '忽略气体积聚', /忽略.*气体|气体.*不足/, { gas: 12, start: true },
        '岩浆几乎没有喷出，剖面里只有少量气泡。', '比较两次演示的气泡数量，通道有没有被堵住？',
        '保持通道不变，提高模拟气体积聚程度再观察。这里演示气体驱动的一类喷发。', '火山口被封住了', '观测位置太远'],
      ['volcano_blocked_vent', '把受阻通道当成畅通通道', /堵.*通道|通道.*受阻/, { vent: 'sealed', start: true },
        '地下的红色物质向上移了一段，却没有喷到地表。', '沿着红色物质向上找，它在哪个部位停住了？',
        '对照有薄弱通道的模型。真实火山的封堵在足够压力下也可能被突破。', '岩浆房没有气泡', '岩浆已经全部冷却']
    ]
  },
  '6a-u2-l2': {
    engine: 'earth', mode: 'day_night', scaleNotice: true,
    baseline: { hypothesis: 'spin', speed: 1, autoRotate: true }, anatomy: { autoRotate: false },
    controls: [['hypothesis', '四种待验证假说', { spin: '地球自转，太阳方向不变', sun_orbit: '太阳绕固定地球转', earth_orbit: '地球只公转、不自转', both: '地球自转，同时绕太阳公转' }],
      ['speed', '演示速度', 0.5, 2, 0.5, '×'], ['autoRotate', '运行', { true: '播放', false: '暂停' }]],
    question: '仅凭看到昼夜交替，能排除其他假说吗？还要比较什么证据？',
    faults: [
      ['day_orbit_only', '把只公转当作每天昼夜交替的原因', /只公转|公转.*每天/, { hypothesis: 'earth_orbit' },
        '城市经历一轮明暗交替时，地球也走完了一整圈公转轨道。', '走完这圈轨道代表一天还是一年？',
        '对照地球自转模型，用实际测得的交替周期约一天检验假说。', '地球表面变透明了', '城市标记自己移动了'],
      ['day_sun_orbits', '把太阳绕地当成已证实的结论', /太阳绕地|地心说/, { hypothesis: 'sun_orbit' },
        '这个模型也能出现昼夜交替，但城市相对背景的方向一直不变。', '是谁在改变照向城市的光线方向？还需要哪项独立证据？',
        '比较固定太阳、地球自转模型，并用地球自转的实测证据判断。', '城市标记换了位置', '光源一直关着']
    ]
  },
  '6a-u2-l3': {
    engine: 'earth', mode: 'seasons', scaleNotice: true,
    baseline: { season: 0, latitude: 40, autoRotate: false }, anatomy: { season: 90 },
    controls: [['season', '公转位置', { 0: '春分', 90: '夏至', 180: '秋分', 270: '冬至' }],
      ['latitude', '观测纬度（北为正）', -60, 60, 5, '°'], ['autoRotate', '公转', { true: '播放', false: '定格' }]],
    question: '地轴朝向保持不变时，南北半球的正午影长如何变化？',
    faults: [
      ['seasons_upright', '把地轴完全竖直', /地轴.*竖直|取消倾斜/, { tilt: 0, season: 90, autoRotate: false },
        '到达夏至轨道位置时，直射点仍在赤道，北纬同地的正午影长没有变化。', '比较地轴与轨道平面，北极方向有什么变化？',
        '恢复 23.5° 地轴倾角，并在公转中保持地轴空间朝向不变。', '影尺读反了', '地球没有自转'],
      ['seasons_axis_tracks', '让地轴北端始终朝向太阳', /地轴.*始终朝|一直朝向太阳/, { tracksSun: true, season: 270, autoRotate: false },
        '已经到冬至轨道位置了，太阳却仍直射北回归线附近。', '转到轨道另一边，北极相对背景的朝向改变了吗？',
        '四个轨道位置都保持地轴朝向一致，再重新记录。', '地面标杆换矮了', '太阳变大了']
    ]
  },
  '6a-u4-l1': {
    engine: 'circuit', mode: 'oersted',
    baseline: { switchClosed: true, polarity: 1, wireAngle: 0 }, anatomy: { polarity: -1 },
    controls: [['switchClosed', '开关', { true: '接通', false: '断开' }], ['polarity', '电池极性', { 1: '原接法', '-1': '换接正负极' }],
      ['wireAngle', '导线方向', 0, 90, 5, '°']],
    question: '接通开关、交换电池接线后，磁针分别怎样偏转？',
    faults: [
      ['oersted_crossed', '把导线垂直放在磁针上方', /导线.*垂直|垂直.*磁针/, { wireAngle: 90 },
        '电路已经接通，磁针从静止方向的偏转不明显。', '断电时磁针和上方直导线的朝向夹了多少度？',
        '沿磁针静止方向平行放置导线，再接通观察。', '线圈匝数太少', '指南针玻璃太厚'],
      ['oersted_short', '用导线直接跨接电池', /短路|跨接.*电池/, { bypass: true },
        '电池发红，跨接处在模拟中烧损断开，磁针没有出现规范组的偏转。', '追踪发红的回路，它经过磁针上方了吗？',
        '仅在模拟中观察短路。移除跨接线，恢复带限流元件的观察回路。', '导线遮住了磁针', '电池换了方向']
    ]
  },
  '6a-u4-l2': {
    engine: 'circuit', mode: 'electromagnet',
    baseline: { batteries: 1, turns: 20, switchClosed: true, polarity: 1 }, anatomy: { turns: 40 },
    controls: [['switchClosed', '开关', { true: '接通', false: '断开' }], ['batteries', '电池节数', 1, 3, 1, ' 节'],
      ['turns', '线圈匝数', 20, 60, 20, ' 匝'], ['polarity', '电池极性', { 1: '原接法', '-1': '换接正负极' }]],
    question: '一次只改变电池节数或匝数，分别能吸起多少枚大头针？',
    faults: [
      ['magnet_wood_core', '用木棒替换铁钉', /木棒|木芯|换.*铁芯/, { core: 'wood' },
        '线圈通电，大头针却留在托盘上。', '看线圈中心的材料。接线和电池节数也改变了吗？',
        '换回铁钉，固定电池节数、线圈和针的位置再测。', '大头针被吹走了', '电池全都没装'],
      ['magnet_open_turn', '让线圈端头脱离接线柱', /端头.*脱|线圈.*断|断开.*线圈/, { disconnected: true },
        '开关看起来合上了，大头针仍然落在托盘上。', '沿导线走一圈，线圈端头在哪一处没接牢？',
        '先断电接牢端头，再合开关观察。', '正负极互换了', '线圈颜色太深']
    ]
  },
  '6a-u1-l1': {
    engine: 'optics', mode: 'magnifier',
    baseline: { curvature: 'low', distance: 4 }, anatomy: { curvature: 'high', distance: 4 },
    controls: [['curvature', '镜片凸度（同材质、同口径）', { low: '较小（焦距 12 cm）', high: '较大（焦距 8 cm）' }],
      ['distance', '物距', 2, 22, 0.5, ' cm']],
    question: '怎样取得清晰的正立放大像，同时看见更多周边图案？',
    faults: [
      ['lens_past_focus', '把放大镜拉到焦距之外', /距离.*过远|焦距.*之外|倒立/, { curvature: 'high', distance: 14 },
        '另一侧的接像屏上能观察到像，箭头方向与样品不同。', '沿折射光找到交点后，屏上的箭头朝哪边？',
        '把物体移回焦距以内，得到正立的放大虚像。', '凸透镜变成平面镜了', '样品在台面上转了半圈'],
      ['lens_at_focus', '把样品放在焦点上', /正好.*焦|焦点处|物距等于焦距/, { curvature: 'high', distance: 8 },
        '观察区内移动接像屏也找不到清晰像。', '镜片右侧的同色光线，在观察区内有没有相交？',
        '将样品向镜片靠近一些，微调至图案清晰正立。', '样品被拿走了', '镜片上下装反了']
    ]
  },
  '1b-u1-l2': {
    engine: 'mechanics', mode: 'balance',
    baseline: { sample: 'wood', clips: 3 }, anatomy: { sample: 'rubber', clips: 6 },
    controls: [['sample', '左盘同大小积木', { wood: '木块', rubber: '橡胶块', metal: '金属块', empty: '空盘' }],
      ['clips', '右盘回形针', 0, 12, 1, ' 枚']],
    question: '大小一样的积木，分别需要几枚相同回形针才能平衡？',
    faults: [
      ['balance_unzeroed', '天平没调平就开始称', /未调平|没调平|天平.*没归零/, { bias: 2, sample: 'empty', clips: 0 },
        '两个托盘都没有放积木或回形针，指针却偏离中央。', '空盘时指针应该在哪一条线上？',
        '先用空盘调平，再放物体和相同规格的回形针。', '左盘木块太重', '右盘多放了回形针'],
      ['balance_mixed', '混用大小不一的回形针', /混.*回形针|大小.*回形针|大回形针/, { mixed: true },
        '右盘数量没变，天平却向右偏了。', '数完回形针，它们的大小都相同吗？',
        '每一枚都用同样的规格，再比较数量。', '空盘时没有调平', '左盘积木换了颜色']
    ]
  },
  '3b-u1-l1': {
    engine: 'mechanics', mode: 'position',
    baseline: { reference: 'tree', position: 5 }, anatomy: { reference: 'flag', position: 3 },
    controls: [['reference', '参照物', { tree: '树', flag: '旗杆' }], ['position', '小车的位置', 0, 8, 1]],
    question: '小车没动，换个参照物后，描述的位置会一样吗？',
    faults: [
      ['position_wrong_origin', '切换参照物后还从旧位置量', /旧参照|起点.*错|还从.*量/, { wrongOrigin: true, reference: 'flag' },
        '选中的标记与测距线的起点不重合，量得的距离变了。', '测距线从哪里出发？和选中的参照物是同一处吗？',
        '换参照物后从新的参照物重新量距离。', '小车变轻了', '方格变小了'],
      ['position_backwards', '从小车向参照物倒读方向', /方向.*倒|方向.*读反/, { backwards: true },
        '距离能对上，方向却指向另一边。', '跟着箭头走一遍，应该描述谁在谁的哪一边？',
        '从参照物指向小车，再按照地面方位标记读方向。', '参照物被移走了', '距离单位换了']
    ]
  },
  '3b-u1-l2': {
    engine: 'mechanics', mode: 'trajectory', run: '释放小球',
    baseline: { track: 'straight', speed: 1 }, anatomy: { track: 'curve' },
    controls: [['track', '轨道', { straight: '直线轨道', curve: '弯曲轨道' }], ['speed', '释放速度', 0.5, 1.5, 0.25, ' m/s']],
    question: '怎样根据小球留下的整条线判断是直线运动还是曲线运动？',
    faults: [
      ['track_compare_ends', '只连接起点和终点', /只.*起.*终|只.*两点|连.*起点.*终点/, { endsOnly: true, track: 'curve', start: true },
        '小球经过弯轨中段，记录板上的线却是直的。', '观察中段的小球，它真的经过记录线上的每个位置吗？',
        '从头到尾连续记录各时刻的位置，再看整条轨迹。', '小球离开了弯轨', '计时器太慢'],
      ['track_gap', '让弯道导轨中途断开', /导轨.*断|轨道.*缺口|弯道.*断开/, { gap: true, track: 'curve', start: true },
        '滚珠从某一点起沿当时的前进方向直走。', '在哪个位置运动从弯变直？那里少了什么？',
        '补齐弯轨再做同速对照。导轨对转弯提供约束。', '球释放得太慢', '记录从终点才开始']
    ]
  },
  '4a-u3-l3': {
    engine: 'mechanics', mode: 'powered_cart', run: '从起点试车',
    baseline: { power: 'balloon', charge: 3, load: 0 }, anatomy: { power: 'rubber' },
    controls: [['power', '动力方案', { balloon: '气球反冲', rubber: '橡皮筋回弹' }],
      ['charge', '动力准备', 1, 5, 1, ' 档'], ['load', '车身配重', 0, 3, 1, ' 块']],
    question: '固定车身与场地，只改动力方案或配重时，行驶距离怎样变化？',
    faults: [
      ['cart_weak_drive', '气球充气少或橡皮筋没绕紧', /动力不足|充气不足|橡皮筋.*没绕/, { weak: true, start: true },
        '小车很快停下，两侧车轮都曾顺畅转动。', '看动力件和两侧车轮。是起步推力小，还是有一侧轮轴卡住？',
        '在同一车身上提高动力准备档位，用同一条起跑线重新测距。', '一只车轮锁住了', '刻度变长了'],
      ['cart_stuck_axle', '左车轮被车身卡住', /轮轴.*卡|车轮.*卡|跑偏/, { jam: true, start: true },
        '小车向左侧跑偏，直线前进距离缩短了。', '盯住两侧的车轮和桌面轨迹，哪侧没有顺畅转动？',
        '留出轮轴间隙，再用原动力档位试车。', '两侧车轮正常但气球小', '起跑线画反了']
    ]
  },
  '3a-u1-l1': {
    engine: 'thermal_lab', mode: 'evaporation', scaleNotice: '※ 蒸气微粒为非真实比例示意',
    baseline: { hours: 12, temp: 25 }, anatomy: { hours: 18, temp: 30 },
    controls: [['hours', '经过时间', 0, 24, 2, ' 小时'], ['temp', '环境温度', 15, 40, 5, ' ℃']],
    question: '敞口杯和封口杯里的水，经过相同时间后水量有什么不同？',
    teacherTip: '科学边界：水蒸气是无色透明、肉眼看不见的气体，天冷或烧开时看到的“白气”其实是水蒸气遇冷后变成的小水珠。实验要保证两杯起始水量相同，对照组保鲜膜须用橡皮筋扎紧，并在相同环境下放置。',
    faults: [
      ['evap_unequal_water', '把两杯水的起始水量装得不一样多', /起始水量|装得不一样|水量.*不同|不一般多/, { unequalWater: true },
        '一开始左右两杯水面就不在同一刻度线，没法直接对比减少量。', '对照两只烧杯的起始刻度，实验开始前它们的水一样多吗？',
        '先让敞口杯和封口杯装入相同刻度线的水，再放进同一环境定时观察。', '环境温度不一样', '保鲜膜漏了一个洞'],
      ['evap_no_seal', '忘记给对照组盖上保鲜膜', /保鲜膜|没盖|忘记.*封|未密封/, { unsealed: true },
        '右侧对照组杯口没有封住，两杯水都在慢慢减少，杯顶也看不到凝结小水珠。', '看看右侧杯口，有没有阻挡水蒸气散失到空气中的密封膜？',
        '给对照组杯口盖紧保鲜膜并用橡皮筋扎牢，再与敞口杯比较水量变化。', '左侧水量装得太少', '实验放置时间太短']
    ]
  },
  '3a-u1-l2': {
    engine: 'thermal_lab', mode: 'boiling', run: '开始加热观测',
    baseline: { flame: 'on', duration: 6 }, anatomy: { flame: 'on', duration: 9 },
    controls: [['flame', '酒精灯状态', { on: '外焰加热', cap: '灯帽盖灭' }], ['duration', '加热时长', 0, 10, 1, ' 分钟']],
    question: '水烧开前和沸腾时，气泡大小、水面高度和温度有什么变化？',
    teacherTip: '安全与边界：加热烧杯必须垫陶土网使杯底受热均匀，温度计玻璃泡要悬在水中不能碰杯底或杯壁；严禁用嘴吹灭酒精灯，必须用灯帽盖灭（真实实验需盖两次）。沸腾后持续加热温度维持在约 100 ℃。',
    faults: [
      ['boil_touch_bottom', '让温度计玻璃泡碰到烧杯底部', /碰.*底|触底|玻璃泡.*底/, { touchBottom: true, duration: 8 },
        '温度计读数冲到了 106 ℃ 以上，比水沸腾时的正常温度高出一截。', '放大看温度计最下端的红色玻璃泡，它悬在水中还是顶到了杯底？',
        '把铁夹调高一点，让玻璃泡完全浸在水中但不触碰烧杯底和壁。', '酒精灯火焰太弱', '杯里的水倒得太多'],
      ['boil_unsafe_lamp', '撤掉陶土网加热并用嘴吹灭酒精灯', /陶土网|吹灭|用嘴吹/, { unsafeLamp: true, duration: 6 },
        '铁圈上少了陶土网导致局部受热不均，吹气时火焰猛地横窜并亮起危险警告。', '看看烧杯底部垫了什么，熄灭酒精灯的动作安全吗？',
        '在铁圈上垫好陶土网再放烧杯；熄灭酒精灯只能用灯帽盖灭，严禁用嘴吹。', '温度计刻度看错了', '烧杯没有加盖子']
    ]
  },
  '3a-u1-l3': {
    engine: 'thermal_lab', mode: 'dissolving',
    baseline: { scoops: 4, stir: true }, anatomy: { scoops: 6, stir: true },
    controls: [['scoops', '逐份加入量（每份 2 g）', 0, 10, 1, ' 份'], ['stir', '玻璃棒搅拌', { true: '轻柔搅拌（不碰壁）', false: '静置未搅拌' }]],
    question: '在等量相同温度的水里，食盐和小苏打最多分别能溶解多少份？',
    teacherTip: '科学边界与操作：比较不同物质的溶解能力，必须保持水量和温度完全相同，并采用“一份一份加、完全溶解后再加下一份”的规范步骤；玻璃棒搅拌时应绕圈轻搅，避免碰撞烧杯壁或杯底。',
    faults: [
      ['dissolve_dump_all', '未等前一份溶解就一次全部倒入且不搅拌', /一次.*倒|全部倒入|未等.*溶解/, { dumpAll: true, scoops: 5, stir: false },
        '两只杯底一下子堆起厚厚的白色颗粒，分不清到底哪一份开始不能再溶解。', '这一步是逐份加并充分搅拌，还是一口气全倒进去了？',
        '每次只加 1 份，用玻璃棒轻柔搅拌至完全看不见颗粒后，再加下一份。', '把食盐和小苏打放反了', '水杯水温过高'],
      ['dissolve_unequal_water', '两只烧杯装的水量不一致', /水量.*不一致|水量.*不同|装得不一样/, { unequalWater: true, scoops: 5 },
        '左杯水明显比右杯多出一大截，杯底剩下的颗粒多少受水量影响很大。', '观察两只烧杯的液面刻度，这次对比做到“等量水”了吗？',
        '把两只烧杯先装到相同的毫升刻度线，再分别逐份加入食盐和小苏打。', '玻璃棒搅拌速度太快', '每份质量称错了']
    ]
  },
  '3a-u2-l1': {
    engine: 'thermal_lab', mode: 'air_space',
    baseline: { depth: 100, tilt: 0 }, anatomy: { depth: 100, tilt: 0 },
    controls: [['depth', '压入水深', 0, 100, 10, '%'], ['tilt', '杯身倾斜角', 0, 35, 5, '°']],
    question: '把粘着干纸团的透明杯竖直压入水底再提起，纸团为什么没有湿？',
    teacherTip: '科学边界：本课通过“水进不去”的宏观现象感受空气占据空间，建议引导三年级学生观察杯内空气柱和气泡逸出，不引入压强计算或微粒公式；提示学生实验前将纸团塞紧在杯底并竖直慢压。',
    faults: [
      ['air_tilted_cup', '压入水中时把杯子倾斜漏出气泡', /倾斜|歪|漏.*气泡/, { tilt: 30, depth: 100 },
        '斜着压杯时杯口不断冒出气泡，水涌进杯内把纸团浸湿了。', '气泡从哪里跑出来了？杯子保持竖直了吗？',
        '保持杯口水平、竖直向下缓慢压入水底，不让杯内空气漏出。', '水槽里的水太多了', '纸团质量太轻'],
      ['air_loose_paper', '杯底纸团没有塞紧掉进水里', /纸团.*掉|没塞紧|松脱/, { loosePaper: true, depth: 100, tilt: 0 },
        '杯子是竖直压下去的，可纸团自己从杯底滑落掉进水里泡湿了。', '看看杯口和纸团的位置，纸团还固定在杯底吗？',
        '把干纸团揉紧实塞稳在杯底再倒扣压入水中，检查纸团不掉落后再提起。', '杯壁出现了裂缝', '水槽底部不平']
    ]
  },
  '3a-u2-l2': {
    engine: 'thermal_lab', mode: 'compress_air', scaleNotice: '※ 管内空气微粒为非真实比例示意',
    baseline: { medium: 'air', push: 60 }, anatomy: { medium: 'air', push: 70 },
    controls: [['medium', '重点推压针筒', { air: '空气（与水对照）', water: '水（与空气对照）' }], ['push', '活塞推力', 0, 100, 10, '%']],
    question: '堵住针筒出口用力推活塞，装空气的针筒和装水的针筒有什么不同？',
    teacherTip: '科学边界：颗粒间距变化仅为帮助理解“空气容易被压缩、有弹性”，并非真实肉眼可见的微粒大小。安全提示：切勿把针筒口对着他人弹射活塞，观察水几乎不能被压缩即可，不要暴力猛压。',
    faults: [
      ['syringe_uncapped', '没有堵紧针筒出口就开始推压', /没堵|堵住.*出口|漏气|未堵/, { uncapped: true, push: 80, medium: 'air' },
        '红色堵帽落在了桌面上，活塞一推就滑到底部 0 mL，松手也不会弹回。', '看看装空气的针筒最下端出口，红色堵帽堵上了吗？',
        '先用橡皮帽堵紧针筒出口，再推进活塞观察体积缩小和回弹力。', '针筒刻度印反了', '活塞密封圈太松'],
      ['syringe_force_water', '只顾猛推装水的针筒，未做空气对比', /猛推.*水|未做.*对照|只推.*水/, { forceWater: true, push: 90, medium: 'water' },
        '装水的针筒活塞纹丝不动、提示受力卡死，旁边装空气的针筒却一直没有推压比较。', '两次对比了吗？水为什么推不动，空气那支又会怎样？',
        '装水针筒感受到推不动即可，不要蛮力猛压，重点对比装空气针筒的可压缩与回弹现象。', '装水的针筒没堵帽', '装空气的针筒漏气']
    ]
  },
  '3a-u2-l3': {
    engine: 'thermal_lab', mode: 'hot_cold_air', scaleNotice: '※ 气流箭头与热冷空气为非真实比例示意',
    baseline: { heat: 80, release: true }, anatomy: { heat: 80, release: true },
    controls: [['heat', '底部热源强度', 0, 100, 10, '%'], ['release', '松手放飞', { true: '松手观察', false: '扶住加热' }]],
    question: '袋内空气被加热变热后，气球袋为什么会慢慢鼓起并升空？',
    teacherTip: '安全与边界：加热塑料袋模拟“热气球”必须在空旷无风桌面并在教师看护下进行，塑料袋下缘要与热源保持安全距离防止烤化；只定性理解“热空气变轻上升、周围冷空气补充”，不涉及浮力公式。',
    faults: [
      ['balloon_top_hole', '把热气球袋顶开了一个透气孔', /透气孔|破洞|开口|漏气/, { topHole: true, heat: 80, release: true },
        '袋顶开了小口后，橙色热气流直接从顶部散跑出去，气球袋鼓不起来也飞不起。', '看热气流箭头去了哪里？热气球袋顶端是封闭的吗？',
        '选用完整无破洞的轻薄塑料袋作为热气球袋，只在下方留出进热口。', '底部热源没有点亮', '塑料袋压了重物'],
      ['balloon_no_heat', '没有点燃底部热源就直接松手', /没.*加热|未点燃|没有热源/, { noHeat: true, heat: 0, release: true },
        '底部没有热源加热，袋内冷空气没有变热上升，松手后气球袋直接瘪落下来。', '看看底座上的热源亮着吗？袋里的空气被加热了吗？',
        '先打开底部热源把袋内空气加热到充分鼓起，再松手观察它缓缓升空。', '塑料袋顶端漏气了', '热气球罩卡在支架上']
    ]
  },
  '3a-u3-l2': {
    engine: 'thermal_lab', mode: 'measure_temp',
    baseline: { spot: 'shade', eyeLevel: 'level' }, anatomy: { spot: 'shade', eyeLevel: 'level' },
    controls: [['spot', '测温位置', { shade: '百叶箱（阴凉通风）', sun: '阳光直射处' }], ['eyeLevel', '读数视线', { level: '平视液柱顶端', high: '俯视读数', low: '仰视读数' }]],
    question: '测量当地真实气温时，气温计应放在哪里？视线要怎样对准液柱顶端？',
    teacherTip: '科学边界：气象站测气温放在离地约 1.5 米、白色通风的百叶箱内，避免太阳直射和地面剧烈辐射干扰；读数时眼睛要与液柱顶端相平，俯视会偏高、仰视会偏低。',
    faults: [
      ['temp_in_sun', '把气温计放到阳光直射下测气温', /阳光.*直射|晒|太阳下/, { spot: 'sun', eyeLevel: 'level' },
        '气温计被移到了太阳直晒的地砖上，液柱飙升到 34.5 ℃，不能反映阴凉通风处的真实气温。', '气温计挂在百叶箱阴凉通风处，还是放在太阳底下晒着？',
        '把气温计放回阴凉通风的百叶箱内，待液柱稳定后再读数。', '读数时眼睛俯视了', '气温计刻度印错了'],
      ['temp_parallax', '没有平视液柱顶端而从高处俯视读数', /俯视|仰视|未平视|视线/, { spot: 'shade', eyeLevel: 'high' },
        '眼睛位置抬高斜向下俯视，虚线落到了刻度偏上方，读出的数比真实气温高了 1.8 ℃。', '顺着读数视线虚线看过去，眼睛高度和红液柱顶端齐平吗？',
        '调整眼睛高度，使视线与气温计液柱顶端保持水平再准确读数。', '百叶箱门没有关', '太阳照到了温度计']
    ]
  },
  '5b-u4-l1': {
    engine: 'thermal_lab', mode: 'metal_conduction', run: '开始加热传热',
    baseline: { shape: 'rod', heatPos: 'left', timeSec: 20 }, anatomy: { shape: 'rod', heatPos: 'left', timeSec: 24 },
    controls: [['shape', '金属样本', { rod: '金属棒（火柴依次掉落）', disc: '金属圆片（同心圆变色）' }], ['heatPos', '加热点位置', { left: '左端 / 边缘', center: '中央加热' }], ['timeSec', '加热时长', 0, 30, 2, ' 秒']],
    question: '在金属的一端或中央加热，热是按什么顺序传递的？',
    teacherTip: '安全与边界：加热后的金属棒和金属圆片温度极高，严禁用手直接触摸，应使用铁夹夹持并待完全冷却后再收拾；本课重在归纳“热从温度高的一端传向温度低的一端”，不引入导热率计算公式。',
    faults: [
      ['cond_reverse_judge', '只看冷端火柴没掉就错判热向热端传递', /冷.*传|反向|热端传递/, { reversedArrow: true, shape: 'rod', heatPos: 'left', timeSec: 20 },
        '金属棒正从加热点向冷端依次掉火柴，画面中却出现了指向热端的红色反向判断箭头。', '看火柴掉落和感温变色的先后顺序，热到底是从哪边传向哪边？',
        '对照火柴依次掉落的顺序，确认热总是从温度高的一端传向温度低的一端。', '火柴棒粘得不够牢', '酒精灯没有点燃'],
      ['cond_uneven_matches', '粘在金属棒上的火柴棒间距不相等', /间距.*不等|距离.*不同|火柴.*不均/, { unevenMatches: true, shape: 'rod', heatPos: 'left', timeSec: 18 },
        '金属棒下方的火柴有的挤在一堆、有的隔得很远，没法公平判断传热是否匀速递进。', '仔细看下方 5 根火柴棒的排列，相邻两根之间的距离一样吗？',
        '先在金属棒上按相等间距抹等量凡士林粘好火柴，再从同一位置开始加热观察。', '酒精灯放在了中央', '金属棒换成木棒了']
    ]
  },
  '5b-u4-l2': {
    engine: 'thermal_lab', mode: 'water_convection', run: '观察水中热对流', scaleNotice: '※ 对流路径箭头与示踪微粒为示意',
    baseline: { heatSide: 'bottom_left', dyeLevel: 'normal' }, anatomy: { heatSide: 'bottom_left', dyeLevel: 'normal' },
    controls: [['heatSide', '热源位置', { bottom_left: '杯底左侧加热', bottom_center: '杯底中央加热' }], ['dyeLevel', '感温粉/红墨水用量', { normal: '适量清晰示踪', trace: '少量精追踪' }]],
    question: '在烧杯底部一侧加热时，热水和冷水怎样循环流动？',
    teacherTip: '科学边界与操作：红墨水或感温粉只作为冷水与热水流动的示踪剂，每次仅需放少量以保持轨迹清晰；加热烧杯下方务必垫陶土网。引导学生用“热上升、冷下降循环”描述热对流。',
    faults: [
      ['conv_top_heat', '只在水面顶部加热，忽略底部上升空间', /水面.*加热|顶部加热|上方加热/, { topHeat: true, start: true },
        '热源移到了靠近水面的上部，上方水变热停在顶部，底部依然冰凉，整杯水无法循环起来。', '热源在烧杯的上方还是底部？热水还有向上升的空间吗？',
        '把热源放在烧杯底部一侧或中央加热，让受热变轻的水能不断上升形成整杯循环。', '红墨水放得太少了', '温度计插错了位置'],
      ['conv_too_much_dye', '加入过多红墨水把整杯水染糊', /过多.*红墨水|染糊|墨水太多/, { muddyDye: true, start: true },
        '整杯水瞬间被染成浑浊的深红色，冷水和热水循环的箭头路径全被挡住看不清了。', '为什么看不清循环轨迹？是水流停了还是水太浑浊了？',
        '每次只加适量或少量示踪红墨水/感温粉，清澈水体中才能看清上升与下沉路线。', '陶土网没有垫好', '酒精灯熄灭了']
    ]
  },
  '5b-u4-l3': {
    engine: 'thermal_lab', mode: 'heat_conductors', run: '同步浸入热水赛跑',
    baseline: { timeSec: 18, bathTemp: 85 }, anatomy: { timeSec: 24, bathTemp: 85 },
    controls: [['timeSec', '浸入热水时长', 0, 30, 2, ' 秒'], ['bathTemp', '热水温度', 60, 95, 5, ' ℃']],
    question: '粗细和长度相同的铜、铝、铁、木棒同时放进热水，哪种传热最快？',
    teacherTip: '安全与边界：水槽使用约 80 ℃ 热水模拟，实验时提醒防烫伤；比较不同材料的导热快慢，必须控制长度、粗细、浸入深度和开始时间完全一致。热的良导体传热快，不良导体传热慢。',
    faults: [
      ['cond_uneven_depth', '各棒浸入热水的深度不一致', /深度.*不一致|深浅.*不同|浸入.*不同/, { unevenDepth: true, timeSec: 18 },
        '有的棒子深插进热水半截，铜棒却几乎只挨到水面，起点不公平导致比较结果失真。', '看热水槽里四根棒子浸入水面的位置，它们泡进水里的深度一样吗？',
        '用顶架把四根棒齐平夹稳，让它们以相同深度同时浸入热水中比较。', '热水槽水温只有常温', '只放了铜棒和木棒'],
      ['cond_uneven_size', '比较的金属棒长短和粗细不同', /长短.*不同|粗细.*不同|规格.*不同/, { unevenSize: true, timeSec: 18 },
        '铁棒又短又粗、铜棒却拉得又细又长，变色顺序不再只反映材料本身的导热本领。', '比一比四根棒子的高矮和粗细，它们的规格一模一样吗？',
        '换用长度和粗细完全相同的铜、铝、铁、木棒，才能公平比较谁传热更快。', '感温色带贴反了', '有一根棒没碰到水']
    ]
  },
  '6b-u4-l2': {
    engine: 'thermal_lab', mode: 'gas_reaction', run: '混合观察产气',
    baseline: { reagent: 'vinegar', bakingSoda: 2 }, anatomy: { reagent: 'vinegar', bakingSoda: 3 },
    controls: [['reagent', '锥形瓶中液体', { vinegar: '白醋（与清水白糖对照）', water: '清水（对照）' }], ['bakingSoda', '小苏打匙数', 0, 3, 1, ' 匙']],
    question: '小苏打和白醋混合会产生什么新现象？气球和瓶身温度各有什么变化？',
    teacherTip: '科学边界与安全：该反应生成的新气体不支持燃烧且比空气重，但切忌凑近瓶口猛吸，也不可把气球套得过满以免崩脱溅液；白糖与清水组仅物理溶解无新物质产生，注意观察瓶身温度微降的吸热现象。',
    faults: [
      ['gas_unsealed_neck', '气球套在瓶口没扎紧导致漏气', /没扎紧|瓶口.*漏气|未套紧/, { unsealedNeck: true, reagent: 'vinegar', bakingSoda: 2, start: true },
        '瓶底明明冒出了大量气泡，可蓝色气球歪在瓶口边漏出白雾，一直鼓不起来。', '气泡明明产生了，顺着锥形瓶口看气球套紧了吗？',
        '先把小苏打装进气球再把气球口紧套密封在锥形瓶口，最后倒下小苏打观察鼓球。', '锥形瓶里装的是清水', '小苏打没有倒进瓶里'],
      ['gas_wrong_liquid', '误把清水当成白醋去混合小苏打', /清水.*当|误.*清水|没有用白醋/, { wrongLiquid: true, reagent: 'water', bakingSoda: 2, start: true },
        '小苏打落入液体后没有产生大量气泡，气球软塌塌地垂在一旁，瓶身温度也没变化。', '核对瓶中装的液体，白醋和清水都能和小苏打反应产生大量气体吗？',
        '左侧反应组改用白醋与小苏打混合，右侧保留清水白糖组作为对照。', '气球被扎破了一个洞', '橡皮筋绑得太紧']
    ]
  },
  '6b-u4-l3': {
    engine: 'thermal_lab', mode: 'iron_rust',
    baseline: { days: 7 }, anatomy: { days: 10 },
    controls: [['days', '放置天数', 0, 14, 1, ' 天']],
    question: '对比三支试管里铁钉的变化，铁生锈需要哪些条件同时存在？',
    teacherTip: '科学边界与操作：冷开水需煮沸赶走溶解空气并立刻用植物油液封，干燥空气组须放足量干燥剂并塞紧橡皮塞；铁锈是不同于铁的新物质，需要水和空气共同作用才会较快生成。',
    faults: [
      ['rust_no_oil_seal', '浸水试管没有倒植物油隔绝空气', /植物油|油封|隔绝空气/, { noOilSeal: true, days: 10 },
        '第二支冷开水试管上方少了金黄色油层，一段时间后水里的铁钉也出现了明显红锈。', '看第二支试管的水面最上层，用来隔绝上方空气的植物油层还在吗？',
        '在冷开水上方加一层植物油封住液面，确保第二支试管只接触水而隔绝空气。', '第一支试管没放铁钉', '放置的天数不够久'],
      ['rust_no_dry_control', '省掉干燥空气对照组且管塞未密封', /干燥.*对照|没.*塞|未密封/, { noDryControl: true, days: 10 },
        '第一支试管少了橡皮塞和干燥剂还进了潮气，铁钉表面也锈迹斑斑，没法证明干燥空气不生锈。', '看看第一支试管的管口和底部，塞紧橡皮塞、放干燥剂了吗？',
        '补回干燥剂并塞紧橡皮塞保持干燥空气对照，才能对比出水和空气缺一不可。', '第三支试管水太少了', '铁钉表面涂了油漆']
    ]
  },
  '2b-u1-l1': {
    engine: 'magnet_sound', mode: 'magnet_materials', run: '靠近并提起磁铁',
    baseline: { sample: 'nail', gap: 1 }, anatomy: { sample: 'clip', gap: 1 },
    controls: [['sample', '测试样品', { clip: '钢回形针', nail: '铁钉', nickel: '镍片', copper: '铜片', aluminum: '铝片', wood: '木块', plastic: '塑料尺', eraser: '橡皮' }], ['gap', '最近间距', { 1: '近距离', 6: '远距离' }]],
    question: '用同一块磁铁、从同样近的距离逐个试，金属做的物体都会被吸起来吗？',
    teacherTip: '用纯铜和纯铝薄片作样品；有些硬币的镀层或合金含可被磁铁明显吸引的金属。压住或挂在铁件上的样品要拆开单测。木板不会屏蔽磁场，它只是增大了实际间距。',
    faults: [
      ['magnet_thick_wood', '隔着厚木板测试铁钉', /厚木板|距离太远|隔.*木板/, { sample: 'nail', gap: 6, barrier: true, start: true },
        '磁铁提起来了，下面的铁钉一直留在托盘上。', '转到托盘侧面，磁铁的底面离铁钉有多远？', '移走厚板，保持近距离逐件测试。', '铁钉换成了铜钉', '磁铁从两极中间断开了'],
      ['magnet_mixed_samples', '铜片夹在钢回形针上一起测试', /混.*铁|铜片.*夹|一起测/, { sample: 'copper', gap: 1, mixed: true, start: true },
        '铜片跟着磁铁升起来了；铜片和磁铁之间还夹着一件小物品。', '放大铜片上方，哪件物品先接触到磁铁？', '拆开回形针和铜片，再分别测试铜片和铝片。', '铜片放得不够近', '换成了另一块磁铁']
    ]
  },
  '2b-u1-l2': {
    engine: 'magnet_sound', mode: 'magnet_poles', run: '同步测试五个位置',
    baseline: { display: 'clips' }, anatomy: { display: 'field' },
    controls: [['display', '观察方式', { clips: '回形针计数', field: '铁粉 / 磁感线模型' }]],
    question: '五组回形针都从同样的高度靠近磁铁，哪两个位置吸起的最多？正中呢？',
    teacherTip: '回形针计数用来比较同一块磁铁不同部位，数量是本台教具的示意结果。铁粉显出局部排列方向，磁感线是连续模型，外部由 N 极指向 S 极。',
    faults: [
      ['magnet_one_end', '只用铁钉测一端就判断整块磁力一样', /只.*一端|整块.*一样/, { onlyEnd: true, display: 'clips', start: true },
        '只有 A 点吸起了一枚铁钉，B、C、D、E 都没有测量数据。', '这次有几个位置接受了测试？哪里还能再取证？', '用同样的钢回形针，以相同间距测量 A–E 五点。', '回形针不是金属', '磁铁的两头都向上翘了'],
      ['magnet_tilted_bar', '把磁铁斜着固定后比较各点', /磁铁.*倾斜|斜着固定|位置偏移/, { tilted: true, display: 'clips', start: true },
        'A 点吸起的回形针比 E 点多，五组测试距离看起来并不一样。', '从正面平视，A 点与 E 点到磁铁的间距相同吗？', '调平夹架，让磁铁与五组回形针保持相同的测试间距。', '只测了中间', 'E 点换用了木制夹子']
    ]
  },
  '2b-u1-l3': {
    engine: 'magnet_sound', mode: 'magnet_carts', run: '同时松开小车',
    baseline: { facing: 'NN' }, anatomy: { facing: 'NS' },
    controls: [['facing', '相向的两极', { NN: 'N ↔ N', SS: 'S ↔ S', NS: 'N ↔ S', SN: 'S ↔ N' }]],
    question: '改变两块磁铁相向的磁极，松手后两车的间距怎样变化？',
    teacherTip: '相互作用来自两块磁铁。先把车轮、起始间距和磁极高度调成一致。模型可比较间距变化的方向，不能用这些位移预测真实磁力大小。',
    faults: [
      ['magnet_held_carts', '按住车身还没真正松开', /按住.*车|没.*松开/, { facing: 'NN', held: true, start: true },
        '两个红色 N 极彼此相向，车距却一直没变。', '从车轮往上看，哪些部件限制了两辆车的运动？', '移开压块，保持两极相对，再同时释放两车。', 'N 极遇到 N 极会相吸', '两辆车没有安装磁铁'],
      ['magnet_side_by_side', '把两块磁铁侧面贴近，没有对准端面', /侧贴|侧面贴近|没.*对准/, { facing: 'NS', side: true, start: true },
        '车头先偏转再靠拢，沿车道测出的间距不能代表两磁极间距。', '俯视两车，靠得最近的是磁极端面还是磁铁长边？', '把两辆车放回同一条中线，使相向的两极端面对齐。', '磁铁太短', '两辆车被压块按住了']
    ]
  },
  '4a-u1-l1': {
    engine: 'magnet_sound', mode: 'sound_fork', run: '用橡胶锤敲击音叉',
    baseline: { evidence: 'ball', held: false }, anatomy: { evidence: 'water', held: false },
    controls: [['evidence', '振动证据', { ball: '悬吊乒乓球', water: '让叉尖接触水面' }], ['held', '叉股状态', { false: '松开叉股', true: '按住叉股止振' }]],
    scaleNotice: '※ 振动慢放、位移放大；声音按原音高播放',
    question: '音叉碰到静止的小球或水面时，有什么证据说明正在发声的音叉在振动？',
    teacherTip: '先敲击再用一侧叉尖轻触乒乓球或浅浅接触水面；小球已经获得的运动会逐渐衰减。画面放大并放慢叉股的运动，发出的模拟声音保持固定音高。',
    faults: [
      ['sound_gentle_touch', '只用橡胶锤轻碰叉股，没有有效敲击', /轻轻?碰|没有.*敲击|未敲响/, { gentle: true, evidence: 'ball', held: false, start: true },
        '锤头碰到了叉股，但没有听见持续的音叉声，乒乓球也没被弹开。', '橡胶锤接触叉股前后，叉股和小球发生了什么变化？', '适度敲击音叉，比较敲击前后的叉股、声音和小球。', '乒乓球没有吊起来', '敲响后把水槽倒空了'],
      ['sound_distant_probe', '小球或水面离叉尖太远', /太远|未接触水面|没有碰到.*水/, { distant: true, held: false, start: true },
        '音叉持续振动并发声，但小球没跳开，换到水槽也看不到涟漪。', '侧面看叉尖与小球或水面，其中留有缝隙吗？', '让振动的叉尖轻触小球，或只浅浅触到水面。', '橡胶锤没有敲动', '用手按停了叉股']
    ]
  },
  '4a-u1-l2': {
    engine: 'magnet_sound', mode: 'sound_loudness', run: '拨动钢尺',
    baseline: { force: 'light', length: 18 }, anatomy: { force: 'strong', length: 18 },
    controls: [['force', '拨动用力', { light: '轻轻拨动', strong: '用力拨动' }]],
    scaleNotice: '※ 钢尺振动慢放、位移放大',
    question: '把钢尺夹在同一个刻度处，只改变拨动用力，哪次振幅更大、声音更强？',
    teacherTip: '音量是听感。保持音高、听音距离和环境相近时，振幅较大的振动通常听起来较响。本课用波形高度和听感比较，避开分贝的对数定义。',
    faults: [
      ['sound_changed_length', '用力拨动时还缩短了钢尺伸出长度', /同时.*长度|缩短.*钢尺|改变.*伸出/, { force: 'strong', length: 12, start: true },
        '第二次拨动后波形更高，波峰也密了；刻度从 18 cm 变成了 12 cm。', '两次除了拨动用力，夹口对准的刻度还一样吗？', '两次都固定在 18 cm，只改变拨动用力。', '听音人走远了', '钢尺振动端被压住了'],
      ['sound_damped_ruler', '用手压住钢尺振动端', /压住.*振动端|按住.*钢尺/, { force: 'strong', damped: true, start: true },
        '钢尺自由端的摆动很快消失，音量和波形都迅速减弱。', '看尺的两头，哪一个位置多了接触物？', '只固定桌沿的一端，让伸出的尺端自由振动。', '换了一把更长的钢尺', '把拨动力度调小了']
    ]
  },
  '4a-u1-l3': {
    engine: 'magnet_sound', mode: 'sound_pitch', run: '拨尺 / 敲击铝片',
    baseline: { length: 18, force: 'light', instrument: 'ruler' }, anatomy: { length: 12, force: 'light', instrument: 'bars' },
    controls: [['length', '长度', { 12: '短 · 12 cm', 18: '中 · 18 cm', 24: '长 · 24 cm' }], ['force', '用力', { light: '轻', strong: '重' }], ['instrument', '器材', { ruler: '桌沿钢尺', bars: '三音铝片琴' }]],
    scaleNotice: '※ 振动慢放、位移放大；频率为教学模拟值',
    question: '用相同力度拨动伸出长短不同的钢尺，哪把振动更快、听起来更高？',
    teacherTip: '同一把钢尺悬出越短，振动越快；固定长度只改变拨动幅度，主要改变强弱。铝片琴只比较同材质、同厚度的三片，不把单个频率值当成所有实物的通用读数。',
    faults: [
      ['sound_force_is_pitch', '保持长度不变，误把重拨的响声当成高音', /用力.*高音|重拨|响声.*高音/, { instrument: 'ruler', length: 18, force: 'strong', compareForce: true, start: true },
        '波形比轻拨时高，但同一时间窗内波峰个数相同。', '两条波线是高度不同，还是同一时间里波峰个数不同？', '先固定拨动用力，再对比短、中、长三个长度。', '夹口从 18 cm 移到了 12 cm', '换成了铝片琴'],
      ['sound_loose_clamp', '钢尺夹口松动，没有压紧尺身', /夹口松|未按紧|杂音|没.*压紧/, { instrument: 'ruler', length: 18, force: 'strong', loose: true, start: true },
        '桌沿处的尺身拍打着夹口，听到一阵断续杂音，波峰间距也不再稳定。', '注意桌沿处，固定端也在上下拍动吗？', '夹紧桌沿上的尺身，再用相同力度拨动自由端。', '用了太短的铝片', '音量按钮被调低了']
    ]
  },
  ...FINAL_STUDIO_LESSONS
};

export const STUDIO_MODES = Object.fromEntries(Object.values(STUDIO_LESSONS).map((lesson) => [lesson.mode, lesson]));

export function studioFaults(mode) {
  return Object.fromEntries(STUDIO_MODES[mode].faults.map(([id, label, match, , effect, question, correction]) =>
    [id, { label, match, effect, question, principle: correction, correction }]));
}

export function studioCases(mode) {
  return STUDIO_MODES[mode].faults.map(([fault, label, , , phenomenon, hint, , ...suspects], index) => {
    const correct = index + 1;
    suspects.splice(correct, 0, label);
    return { fault, phenomenon, suspects, correct, hints: ['', '', ''].map((_, i) => i === correct ? '' : hint) };
  });
}
