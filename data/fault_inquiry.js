export const FAULTS = {
  circuit: {
    short: {
      label: '导线直连正负极（短路）', match: /短路|直连.*正负极/,
      effect: '灯泡熄灭，电池旁红色警报闪烁',
      principle: '电流绕过灯丝走低电阻近路，短路会使电池发热。',
      correction: '断开跨接导线，让电流经开关和灯丝形成回路。'
    },
    fault: {
      label: '两根线全接灯泡底端（连接点错位）', match: /两根.*底端|接触不良|松脱|虚接|灯座没接好|接点|侧壁.*(?:没接|未接)|底端.*底端/,
      effect: '两根线接到同一触点，灯泡熄灭',
      principle: '灯丝的两端需要分别接入回路，同一触点的两根线无法让电流流过灯丝。',
      correction: '一根线接灯泡底端，另一根线接侧壁金属触点。'
    },
    reverse_battery: {
      label: '两节电池装反（正极对正极）', match: /装反|反装|电池.*反[了向接]|正极.*正极|正正相对/,
      effect: '电池铜帽相对，电子粒子停止，灯泡熄灭',
      principle: '两节同规格电池反向串联，电动势互相抵消。',
      correction: '将第二节翻回，让中间的正极接负极。'
    }
  },
  pendulum: {
    push_release: {
      label: '释放时推摆锤一把', match: /推一把|推了?一下|推.*释放|释放.*推|摆幅过大/,
      effect: '摆锤大角度摆动，演示周期增加约 12%',
      principle: '大摆角下小角度周期公式不再适用，推着放也改变了实验的起始条件。',
      correction: '每次拉开同样的小角度，松手时不推摆锤。'
    },
    half_as_one: {
      label: '把单程当来回计数', match: /单程|半个周期|半摆|半圈.*一次|只数去程|计数.*翻倍/,
      effect: '摆动速度相同，计数器的读数却翻倍',
      principle: '从一端到另一端是半次，回到出发端才算一次。',
      correction: '一个来回记一次，比较时都用相同的计数规则。'
    },
    shortened_knot: {
      label: '摆绳打结，量错有效摆长', match: /打结|绳结|有效摆长.*(?:短|变)|摆绳.*(?:缩短|拉直)/,
      effect: '摆绳有效长度少了 8 cm，摆锤摆得更快',
      principle: '从悬点到摆锤中心的有效长度变短，来回周期也变短。',
      correction: '解开绳结，拉直摆绳，从悬点量到摆锤中心。'
    }
  },
  mechanics: {
    unzeroed_gauge: {
      label: '测力计使用前未归零', match: /(?:没|未|没有|忘了|没有先)归零|零点.*(?:偏|不准)|没调零|未调零/,
      effect: '空载指针显示 0.80 N，拉动读数也多 0.80 N',
      principle: '测力计的零点偏移会叠加到每一次读数。',
      correction: '沿测量方向放好空载测力计，先把指针调到 0 N。'
    },
    jerky_pull: {
      label: '一顿一顿地猛拉木块', match: /猛拉|顿一顿|不(?:是|保持)?匀速|没有保持匀速|拉动.*忽快忽慢/,
      effect: '木块忽快忽慢，指针来回跳动，峰值升高约 1.1 N',
      principle: '加速拉动需要额外拉力，跳动的指针无法代表匀速拉力。',
      correction: '沿斜面方向匀速直线拉动，等指针稳定再读数。'
    },
    steep_rough: {
      label: '斜面太陡且铺粗毛巾', match: /粗毛巾|太陡|过陡|55\s*度/,
      effect: '55° 粗糙斜面上，拉力超过直接提起的 4.90 N',
      principle: '斜面越陡，沿斜面的重力分量越大；粗糙表面还增加了摩擦。',
      correction: '比较斜面时只改一个变量，从较缓、光滑的斜面开始。'
    }
  },
  optics: {
    misaligned_card: {
      label: '让 2 号带孔卡纸错位', match: /(?:卡纸|挡板|小孔).*(?:错|偏|没.*齐|不.*齐)/,
      effect: '红斑停在 2 号卡纸上，终点绿灯熄灭',
      principle: '光沿直线传播，小孔偏离光路时，卡纸把光挡住了。',
      correction: '把三个小孔沿激光方向对齐，让光到达终点标靶。'
    },
    wrong_mirror_angle: {
      label: '将镜面偏离命中角 18°', match: /镜.*(?:错|偏|十八|18|不对|没(?:有)?校准|未校准)/,
      effect: '反射光打向实验台边缘，终点绿灯熄灭',
      principle: '入射角等于反射角，镜面转动会改变反射光方向。',
      correction: '对准入射光和标靶，平稳调整镜面角度直到绿灯亮起。'
    }
  }
};

export const FAULT_CASES = {
  circuit: [
    {
      fault: 'reverse_battery',
      phenomenon: '开关闭合了、两节电池也装进去了，小灯泡为什么不亮？',
      suspects: ['开关坏了', '两节电池正负极装反了', '导线太长电阻太大'],
      correct: 1,
      hints: ['放大看，闸刀有没有同时贴住两端的金属接点？', '', '沿着导线观察，有没有哪一段和亮灯时走的路线不同？']
    },
    {
      fault: 'fault',
      phenomenon: '电池装对了、开关也合上了，小灯泡还是不亮！',
      suspects: ['导线未接通灯泡侧壁金属连接点', '电池电压太高烧了', '桌面绝缘板漏电'],
      correct: 0,
      hints: ['', '看看灯泡里面，灯丝有没有断开，再追一追两根导线分别通到哪里？', '沿着两根导线追一圈，有没有哪一条真的接到了桌面上？']
    }
  ],
  pendulum: [
    {
      fault: 'half_as_one',
      phenomenon: '同样 30 cm 摆长，A 组 15 秒数了 14 次，B 组竟然数了 27 次！计时会以 2x 自动开始，请盯紧摆锤和计数器，也可点「重计 15 秒」再观察。',
      suspects: ['B 组摆锤太重', 'B 组把“单程去一次”算成了“一个来回”', '地球重力突然变大'],
      correct: 1,
      hints: ['对比两组摆锤，计数器跳字时摆锤都到了原来的出发点吗？', '', '看清摆锤回到出发点要多久，再比较这段时间里计数器变了几次，好吗？']
    },
    {
      fault: 'shortened_knot',
      phenomenon: '标称 30 cm 的摆，课堂记录 15 秒摆了 16.5 次，比全班都快！转转 3D 摆绳，再计时对照。',
      suspects: ['摆绳上方打结导致实际有效摆长变短', '摆锤颜色不同', '秒表走慢了'],
      correct: 0,
      hints: ['', '用 3D 标尺比一比，换一种颜色会改变悬点到摆锤中心的距离吗？', '盯着秒表和摆锤各看一个来回，哪件器材和另一组的样子不同？']
    }
  ],
  mechanics: [
    {
      fault: 'unzeroed_gauge',
      phenomenon: '30° 光滑木板拉 0.5 kg 木块，正常约 3.1 N，这组竟然读出 3.9 N！放大观察还没拉动的测力计。',
      suspects: ['弹簧测力计使用前未归零', '斜面太短', '木块质量变轻了'],
      correct: 0,
      hints: ['', '木块还没动的时候指针停在哪里，斜面长短会影响这时的读数吗？', '还没拉木块时它轻一点或重一点，测力计上的刻度会跟着变吗？']
    },
    {
      fault: 'jerky_pull',
      phenomenon: '拉木块时，测力计指针狂跳，读数一会儿约 3.2 N，一会儿接近 4.4 N，完全读不准！',
      suspects: ['拉动时没有保持匀速直线运动', '木板太光滑', '地球重力变化'],
      correct: 0,
      hints: ['', '重播拉动，木块在同一块木板上一直以同样的速度前进吗？', '指针跳起来的那一刻，木块的速度也刚好发生变化了吗？']
    }
  ],
  optics: [
    {
      fault: 'misaligned_card',
      phenomenon: '激光笔开着，但终点标靶绿灯不亮。旋转实验台，沿着红色光束观察光斑停在哪里。',
      suspects: ['2 号带孔卡纸没有对齐', '激光笔电量太低', '终点标靶放得太高'],
      correct: 0,
      hints: ['', '光斑还亮着，它落在了哪件器材上？', '从侧面看，红光有没有到达标靶旁边的空间？']
    }
  ]
};

export const REFLECTION_CASES = [{
  fault: 'wrong_mirror_angle',
  phenomenon: '激光笔开着，但终点标靶绿灯不亮。旋转实验台，沿着镜面反射后的红色光束找一找光斑。',
  suspects: ['平面镜角度没有校准', '激光笔电量太低', '标靶绿灯损坏'],
  correct: 0,
  hints: ['', '镜面上已经有红光了，光线离开镜面后朝哪边走？', '从标靶后面看，红光有照到靶面吗？']
}];

export function findFaultCommand(engine, text) {
  if (!FAULTS[engine]) return null;
  if (/复位|清除|取消|恢复/.test(text) && /故障|试错|标准|正常/.test(text)) return { resetFault: true };
  if (!/演示|模拟|试错|看看|试试|会怎样/.test(text)) return null;
  const faultType = Object.keys(FAULTS[engine]).find((id) => FAULTS[engine][id].match.test(text));
  return faultType ? { faultType } : null;
}

export function judgeFaultGuess(engine, mystery, guess) {
  const spec = FAULTS[engine][mystery.fault];
  const text = String(guess).trim();
  const matches = mystery.suspects.map((suspect, index) => text.includes(suspect) ? index : -1).filter((index) => index >= 0);
  const numbered = /^(?:我选|选)?\s*第?\s*([123])\s*(?:号|项|个)?[。.]?$/.exec(text);
  const index = Number.isInteger(guess) ? guess : numbered ? Number(numbered[1]) - 1 : matches[0] ?? -1;
  const negated = /(?:排除|不像|不可能|选错|选项都不)|不是(?!匀速)/.test(text);
  const correct = matches.length <= 1 && (index === mystery.correct || (index === -1 && spec.match.test(text)));
  return {
    correct: correct && !negated,
    studentGuess: mystery.suspects[index] || text,
    hint: mystery.hints[index] || '转动或重播 3D 实验，异常是从哪个器材或哪个时刻开始的？'
  };
}

export function faultRepairCommand(engine) {
  if (engine === 'pendulum') return { resetFault: true, startTimer: true };
  if (engine === 'mechanics') return { resetFault: true, start: true };
  return { resetFault: true };
}
