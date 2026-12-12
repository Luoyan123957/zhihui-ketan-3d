import { buildLessonNotes, CLASSROOM_FLOW } from './lesson_plan.js';
import { getDefaultPlaybookForLesson } from './agent_planner.js';
import { STUDIO_MODES } from './studio_lessons.js';
import { ENGINE_OVERVIEW } from './textbook_2022.js';

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function link(value, label) {
  if (!value) return '';
  const url = new URL(value);
  return ['https:', 'http:'].includes(url.protocol)
    ? `<li><a href="${text(url.href)}">${label}</a></li>` : '';
}

function studentQuestion(lesson) {
  const variable = lesson.keyVariables?.[0];
  return variable ? `改变「${variable}」时，实验中能观察到什么变化？` : '实验前后出现了什么变化？哪项证据支持你的解释？';
}

export { studentQuestion };

export function buildLessonHtml({
  lesson, volume, unit, edition, coreConcept, crossConcept, gradeBand, direction, customNote,
  playbook = null, records = [], inquiryTrials = [], inquiryCases = [], summaryText = '', diagnosis = '', whiteboardUrl, embedUrl
}) {
  const notes = buildLessonNotes(lesson, direction);
  const resolvedPlaybook = (playbook && Array.isArray(playbook.acts) && playbook.acts.length)
    ? playbook
    : getDefaultPlaybookForLesson(lesson, direction);
  const teacherTip = STUDIO_MODES[direction?.initialPreset?.mode || resolvedPlaybook?.studioMode]?.teacherTip;
  const playbookRows = (resolvedPlaybook?.acts || []).map((act) => `<tr>
    <td>${text(act.title)}</td>
    <td>${text(act.goal)}</td>
    <td>${text(act.teacherSay)}</td>
    <td>${text(act.stageActionLabel || act.inquiryMode)}</td>
  </tr>`).join('');
  const anchors = [
    ['教材与单元', [edition?.name, volume?.label, unit?.title].filter(Boolean).join(' · ')],
    ['课例类型', lesson.lessonType],
    ['学科核心概念', `${coreConcept.id}. ${coreConcept.name} · ${coreConcept.focus}`],
    ['跨学科概念', `${crossConcept?.name || lesson.crossConcept} ${crossConcept?.desc || ''}`],
    ['学段进阶目标', `${gradeBand.label} · ${gradeBand.goal}。 ${gradeBand.detail}`]
  ];
  const launchLinks = link(whiteboardUrl, '打开课中白板') + link(embedUrl, '打开 PPT / 希沃白板嵌入版');
  const rows = records.map((row, index) => `<tr><td>${index + 1}</td><td>${text(row.condition)}</td>
    <td>${text(row.observation)}</td><td>${text(row.conclusion)}</td></tr>`).join('');
  const trials = inquiryTrials.map(({ label, effect, principle }) =>
    `<li><strong>${text(label)}</strong> · ${text(effect)} · ${text(principle)}</li>`).join('');
  const cases = inquiryCases.map(({ phenomenon, cause, fault, fixed }) => `<li><strong>${text(phenomenon)}</strong>
    <div>${text(cause)} → ${text(fault.effect)} → ${text(fault.correction)}</div>
    <div>修正重演 · ${fixed ? '已重演' : '待重演'}</div></li>`).join('');

  return printablePage(`${lesson.title} · 备课教案`, `
  <header><p>小科智教 · 小学科学备课教案</p><h1>${text(lesson.title)}</h1>
  <p>依据《义务教育科学课程标准（2022 年版）》<br>${ENGINE_OVERVIEW}</p></header>
  <section><h2>一、课标与教材锚点</h2><table class="anchors"><tbody>
  ${anchors.map(([key, value]) => `<tr><th scope="row">${key}</th><td>${text(value)}</td></tr>`).join('')}
  </tbody></table></section>
  <section><h2>二、课堂教学流程</h2><p><strong>本课讲授切入点</strong> · ${text(lesson.pedagogyTip)}</p>
  <ol>${CLASSROOM_FLOW.map((step) => `<li>${step}</li>`).join('')}</ol>
  ${direction ? `<p><strong>实验操作</strong> · ${text(direction.description)}</p>` : ''}
  ${customNote ? `<p><strong>备课补充</strong> · ${text(customNote)}</p>` : ''}
  ${teacherTip ? `<details class="teacher-background"><summary>💡 教师锦囊（备课拓展）</summary><p>${text(teacherTip)}</p></details>` : ''}</section>
  <section><h2>🎬 智能体课堂 3D 演练剧本</h2>
  <table class="playbook-table"><thead><tr><th>幕次</th><th>环节目标</th><th>推荐讲授话术</th><th>3D 舞台动作</th></tr></thead><tbody>${playbookRows}</tbody></table></section>
  <section><h2>三、高频易错点与课堂追问</h2>
  ${notes.length ? notes.map(({ label, effect, question, correction }) => `<article class="note">
    <h3>${text(label)}</h3><dl>${effect ? `<dt>翻车现象</dt><dd>${text(effect)}</dd>` : ''}
    <dt>课堂追问</dt><dd>${text(question)}</dd><dt>正确规范与讲解</dt><dd>${text(correction)}</dd></dl>
  </article>`).join('') : '<p>以本课实验现象为依据，请学生说明操作前后改变了哪些条件。</p>'}
  </section>
  <section><h2>四、课堂实验实测记录</h2>
  ${rows ? `<table class="records"><thead><tr><th scope="col">序号</th><th scope="col">实验条件</th>
  <th scope="col">实测现象与读数</th><th scope="col">课堂记录结论</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>本轮尚无实测记录。</p>'}
  ${summaryText ? `<p class="summary">${text(summaryText)}</p>` : ''}</section>
  ${diagnosis ? `<section><h2>科学思维误差诊断</h2><p class="summary">${text(diagnosis)}</p></section>` : ''}
  <section><h2>五、双向错因探究与破案复盘</h2>
  ${trials ? `<h3>正向试错</h3><ul>${trials}</ul>` : ''}
  ${cases ? `<h3>逆向溯源</h3><ul>${cases}</ul>` : ''}
  ${!trials && !cases ? '<p>本轮尚无试错或破案记录。</p>' : ''}</section>
  <section><h2>六、课中白板 / PPT 嵌入直达链接</h2>
  ${launchLinks ? `<ul>${launchLinks}</ul>` : '<p>本课通过小科智教备课页打开实验台。</p>'}</section>`);
}

export function buildStudentWorksheetHtml({ lesson, volume, unit, whiteboardUrl }) {
  return printablePage(`${lesson.title} · 学生实验单`, `
  <header><p>小科智教 · 学生实验单</p><h1>${text(lesson.title)}</h1>
  <p>${text(volume?.label)} · ${text(unit?.title)}</p><p>姓名 __________________　班级 __________　日期 __________</p></header>
  <section><h2>一、我的探究问题</h2><p>${text(studentQuestion(lesson))}</p>
  <p>我预测 __________________________________________________________</p></section>
  <section><h2>二、怎样做实验</h2><p>${text(lesson.interactionBlueprint)}</p>
  <p>我改变的条件 __________________　保持不变的条件 __________________</p></section>
  <section><h2>三、实验记录</h2><table class="records"><thead><tr>
  <th scope="col">序号</th><th scope="col">实验条件</th><th scope="col">观察现象或读数</th><th scope="col">需要复查的地方</th>
  </tr></thead><tbody>${[1, 2, 3].map((i) => `<tr style="height:15mm"><td>${i}</td><td></td><td></td><td></td></tr>`).join('')}
  </tbody></table></section>
  <section><h2>四、用证据说明发现</h2>
  <p>我发现 __________________________________________________________</p>
  <p>支持这个结论的观察或读数是 ________________________________________</p>
  <p>如果结果异常，我会先检查 __________________________________________</p></section>
  ${whiteboardUrl ? `<ul>${link(whiteboardUrl, '打开本课互动白板')}</ul>` : ''}`);
}

function printablePage(title, body) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(title)}</title>
<style>
  :root { color-scheme: light; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; color: #193149; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #ecf1f6; }
  main { max-width: 210mm; margin: 16px auto 28px; padding: 12mm 14mm; background: white; }
  .toolbar { position: sticky; top: 0; text-align: right; background: #ecf1f6; padding: 8px max(16px, calc((100vw - 210mm) / 2)); }
  button { min-height: 42px; padding: 6px 14px; border: 0; border-radius: 8px; background: #2563eb; color: white; font: inherit; cursor: pointer; }
  header { padding-bottom: 10px; border-bottom: 2px solid #2563eb; }
  h1 { font-size: 27px; margin: 4px 0 8px; }
  h2 { font-size: 18px; margin: 18px 0 8px; }
  h3 { font-size: 15px; margin: 0 0 4px; }
  p, li, td, th { font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
  p { margin: 5px 0; } ul, ol { margin: 4px 0; padding-left: 1.7em; }
  dl { margin: 0; } dt { font-weight: 700; } dd { margin: 0 0 3px; }
  a { color: #2563eb; } section { margin-top: 15px; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1px solid #bbcbdc; padding: 5px 8px; text-align: left; vertical-align: top; }
  th { background: #eff6ff; }
  .anchors th { width: 22%; } .records th:first-child { width: 10%; } .playbook-table th:first-child { width: 21%; } .playbook-table th:last-child { width: 16%; }
  .note { border-left: 3px solid #b4d0eb; padding: 3px 10px; margin: 9px 0; }
  .summary { white-space: pre-line; }
  @page { size: A4; margin: 15mm; }
  @media print {
    body { background: white; }
    main { padding: 0; margin: 0; max-width: none; }
    .toolbar { display: none; }
    h2, h3 { break-after: avoid; }
    tr, .note { break-inside: avoid; }
    thead { display: table-header-group; }
  }
  @media screen and (max-width: 620px) { main { padding: 16px; } }
</style></head><body>
<div class="toolbar"><button type="button" onclick="window.print()">🖨️ 打印 / 存为 PDF</button></div>
<main>${body}</main></body></html>`;
}
