export function buildLessonMarkdown({
  lesson,
  volume,
  unit,
  edition,
  coreConcept,
  gradeBand,
  direction,
  customNote,
  playbook = null,
  records = [],
  inquiryTrials = [],
  inquiryCases = [],
  summaryText = '',
  chatMessages = [],
  agentLogs = []
}) {
  const now = new Date().toLocaleString('zh-CN', { hour12: false });
  const lines = [];

  lines.push(`# 小科智教 · 小学科学教案与课堂实验记录`);
  lines.push('');
  lines.push(`> 导出时间：${now} | 依据：《义务教育科学课程标准（2022年版）》`);
  lines.push('');
  lines.push('## 一、课标与教材锚点');
  lines.push(`- **教材版本与册次**：${edition?.name || '教科版'} · ${volume?.label || ''} · ${unit?.title || ''}`);
  lines.push(`- **课题名称**：${lesson?.title || '未选择课题'}（${lesson?.lessonType || '探究实验'}）`);
  lines.push(`- **学科核心概念**：${coreConcept?.id || ''}. ${coreConcept?.name || ''}`);
  lines.push(`- **跨学科概念**：${lesson?.crossConcept || '系统与模型'}`);
  lines.push(`- **学段进阶要求**：${gradeBand?.label || ''} — ${gradeBand?.goal || ''}`);
  if (lesson?.pedagogyTip) {
    lines.push(`- **教学专业提示**：${lesson.pedagogyTip}`);
  }
  lines.push('');

  lines.push('## 二、选定 3D 教具构建方向');
  if (direction) {
    lines.push(`- **方向 ${direction.id}（${direction.category}）**：${direction.title}`);
    lines.push(`- **引擎类型**：${direction.engineLabel}`);
    lines.push(`- **场景设计说明**：${direction.description}`);
    lines.push(`- **互动变量清单**：${(direction.variables || []).join('、')}`);
    lines.push(`- **课标素养对齐**：${direction.standardAlignment}`);
  } else {
    lines.push('- 尚未选定具体构建方向');
  }
  if (customNote) {
    lines.push(`- **教师补充个性化要求**：${customNote}`);
  }
  lines.push('');

  if (playbook && Array.isArray(playbook.acts) && playbook.acts.length > 0) {
    lines.push('## 智能体课堂 3D 演练剧本');
    if (playbook.goalSummary) {
      lines.push(`- **剧本概述**：${playbook.goalSummary}`);
    }
    playbook.acts.forEach((act, idx) => {
      lines.push(`${idx + 1}. **${act.title || `第 ${idx + 1} 幕`}**（${act.stageActionLabel || act.inquiryMode || '3D 演练'}）`);
      if (act.goal) lines.push(`   - **环节目标**：${act.goal}`);
      if (act.teacherSay) lines.push(`   - **讲授话术**：${act.teacherSay}`);
    });
    lines.push('');
  }

  lines.push('## 三、《小学科学实验记录表》');
  if (records.length === 0) {
    lines.push('（暂无实验记录行，可在 3D 实验台完成测量或点击“记入实验表”后导出）');
  } else {
    lines.push('| 序号 | 实验条件 / 变量设置 | 现象 / 实测数据 | 课堂记录结论 |');
    lines.push('| :---: | :--- | :--- | :--- |');
    records.forEach((row, index) => {
      const esc = (v) => String(v || '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
      lines.push(`| ${index + 1} | ${esc(row.condition)} | ${esc(row.observation)} | ${esc(row.conclusion)} |`);
    });
  }
  lines.push('');

  lines.push('## 双向错因探究与破案复盘');
  if (inquiryTrials.length || inquiryCases.length) {
    if (inquiryTrials.length) {
      lines.push('### 正向试错');
      inquiryTrials.forEach(({ label, effect, principle }) => lines.push(`- **${label}** → ${effect} → ${principle}`));
    }
    if (inquiryCases.length) {
      lines.push('### 逆向溯源');
      inquiryCases.forEach(({ phenomenon, cause, fault, fixed }) => {
        lines.push(`- **课堂现象**：${phenomenon}`);
        lines.push(`  - **因果复盘**：${cause} → ${fault.effect} → ${fault.correction}`);
        lines.push(`  - **修正重演**：${fixed ? '已重演' : '待重演'}`);
      });
    }
  } else {
    lines.push('（本轮尚无试错或破案记录）');
  }
  lines.push('');

  lines.push('## 四、AI 课堂规律归纳与启发式提问');
  lines.push(summaryText ? summaryText.trim() : '（尚未生成 AI 规律归纳总结）');
  lines.push('');

  if (chatMessages.length > 0) {
    lines.push('## 五、课堂 AI 助教互动摘录');
    chatMessages.forEach((m) => {
      const speaker = m.role === 'user' ? '教师/学生' : 'AI 实验助教';
      lines.push(`- **${speaker}**：${String(m.content || '').replace(/\r?\n/g, ' ')}`);
    });
    lines.push('');
  }

  if (agentLogs.length > 0) {
    lines.push('## 六、多智能体执行轨迹摘要');
    agentLogs.slice(-12).forEach((log) => {
      lines.push(`- [${log.time || ''}] **${log.stage || 'Agent'}**：${log.message || ''}`);
    });
    lines.push('');
  }

  return lines.join('\n');
}
