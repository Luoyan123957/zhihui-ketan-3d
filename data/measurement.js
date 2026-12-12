// Freeze the reference at panel open so a running animation cannot move the baseline during entry.
export function measurementReference(state, scene, hud) {
  const s = state || {};
  if (s.engine === 'pendulum') {
    const length = s.compareMode && s.compareMode !== 'none' ? 30 : s.lengthCm;
    const period = scene.computePendulumPeriod(length, s.gravity);
    return ['15 秒摆动次数', Math.floor(30 / period) / 2, '次', length + ' cm · 每半个来回计 0.5 次'];
  }
  if (s.mode === 'boiling') return ['水的沸点', 100, '℃', '标准大气压下的纯水'];
  if (s.mode === 'inclined_plane') return ['斜面匀速拉力', +s.inclinedForce.toFixed(2), 'N', s.angle + '° · 测力计平行于斜面'];
  if (s.mode === 'slope_compare') return ['左侧斜面拉力', +s.slopes[0].force.toFixed(2), 'N', s.slopes[0].angle + '° · 匀速拉动'];
  if (s.mode === 'soil_drainage') {
    const t = s.elapsed > 0.5 ? Math.min(s.elapsed, s.seconds) : s.seconds;
    return ['沙质土渗水量', scene.soilReading(0, s.water, t), 'mL', s.water + ' mL 等量浇水 · ' + t.toFixed(1) + ' 秒'];
  }
  if (s.mode === 'reflect' && Number.isFinite(s.incidence)) return ['反射角', +s.incidence.toFixed(1), '°', '以入射角为基准'];
  if (s.mode === 'shadow') return ['影长', +s.shadowLength.toFixed(2), 'm', '当前太阳高度'];
  if (s.mode === 'lever') return ['左侧力矩', s.leftMoment, '格·个', '用格数和钩码个数的乘积表示'];
  if (s.engine === 'earth' && Number.isFinite(s.cutAngle)) return ['模型剖切角', s.cutAngle, '°', '当前剖面位置'];
  if (s.mode === 'cart' && s.elapsed) return ['小车用时', +s.elapsed.toFixed(2), 's', '当前秒表读数'];
  if (s.engine === 'circuit' && !s.metric && s.batteries) return ['电源电压', s.batteries * 1.5, 'V', s.batteries === 1 ? '一节 1.5 V 电池' : '两节 1.5 V 电池同向串联'];
  if (s.trueTempC != null) return ['温度', +s.trueTempC.toFixed(1), '℃', '模型真实温度'];
  if (s.moonAngle != null) return ['月球位置角', s.moonAngle, '°', '当前月球位置'];
  const match = /([^·：\d]{0,12}?)(-?\d+(?:\.\d+)?)\s*(次\/分|mL|cm|mm|Hz|℃|°C|°|%|m|N|s|秒|枚|次|份|个)/.exec(s.metric || hud);
  if (match && (!s.faultType || s.faultType === 'none')) {
    return [match[1].trim() || '当前读数', Number(match[2]), match[3], '来自当前 3D 读数，请核对实验条件'];
  }
  return ['10 次操作成功次数', 10, '次', '定性观察 · 示例目标，可手动设置指标和基准'];
}

export function sampleValues(base, unit, mode) {
  if (!base) return [0, 1, 0];
  if (unit === '℃' && base === 100) return [99.5, 106.5, 100];
  if (unit === 'N' && mode === 'inclined_plane') return [base, +(base + 0.8).toFixed(2), +(base * 0.98).toFixed(2)];
  if (unit === 'V' && base > 0) return [base, 0, +(base * 0.98).toFixed(2)];
  const step = unit === '次' ? 0.5 : ['枚', '个'].includes(unit) ? 1 : Math.abs(base) >= 10 ? 0.1 : Math.abs(base) >= 1 ? 0.01 : 0.001;
  return [1, 0.8, 0.96].map(factor => +(Math.round(base * factor / step) * step).toFixed(3));
}

export function drawMeasurements(svg, base, groups) {
  const min = Math.min(0, base, ...groups.filter(Number.isFinite));
  const max = Math.max(0, base, ...groups.filter(Number.isFinite));
  const x = n => 55 + 216 * (n - min) / (max - min || 1);
  const origin = x(0);
  const labels = [];
  const bars = groups.map((n, i) => {
    const y = 28 + i * 44;
    const ready = Number.isFinite(n);
    const delta = base ? (n - base) / Math.abs(base) * 100 : n - base;
    const value = +delta.toFixed(base ? 1 : 3);
    const label = ready ? (value > 0 ? '+' : '') + value + (base ? '%' : '') : '待填';
    labels.push(label);
    const color = !ready ? '#64748b' : Math.abs(delta) > (base ? 5 : 0) + 1e-8 ? '#c2410c' : '#047857';
    return `<text x="0" y="${y + 20}">第${i + 1}组</text>
      <rect x="55" y="${y}" rx="6" width="216" height="28" fill="#e4edf6"/>
      ${ready ? `<rect class="measured" x="${Math.min(x(n), origin)}" y="${y}" rx="5" width="${Math.abs(x(n) - origin)}" height="28" fill="${color}"/>` : ''}
      <text x="357" y="${y + 20}" text-anchor="end" fill="${color}">${label}</text>`;
  }).join('');
  const line = x(base);
  svg.innerHTML = bars + `<path d="M${line} 21V152" stroke="#2563eb" stroke-width="3" stroke-dasharray="5 4"/>
    <text x="${Math.max(65, line)}" y="15" text-anchor="middle" fill="#1d4ed8">3D 理想值</text>`;
  svg.setAttribute('aria-label', '3D 理想值 ' + base + '，三组偏差依次为 ' + labels.join('、'));
  return labels;
}
