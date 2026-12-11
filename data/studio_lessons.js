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
  }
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
