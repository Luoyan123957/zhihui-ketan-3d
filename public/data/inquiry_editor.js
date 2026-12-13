// 只保存引擎可回放的输入。计时、运动从起点重演，不复用派生读数。
const fields = {
  pendulum: 'lengthCm mass gravity speed compareMode paused',
  circuit: 'mode material switchClosed batteries showFlow',
  earth: 'cutAngle highlightLayer autoRotate',
  optics: 'mode laserOn offset mirrorAngle secondMirrorAngle laserAngle sunAltitude sunAzimuth',
  mechanics: 'mode angle surface pivot leftSlot rightSlot leftWeights rightWeights pullForce paused'
};

export function captureScene(state, studio) {
  const keys = studio ? [...studio.controls.map(([key]) => key), 'paused'] : fields[state.engine]?.split(' ') || [];
  const params = {};
  for (const key of [...keys, 'faultType']) {
    if (key === 'material' && state.mode !== 'test') continue;
    if (['string','boolean','number'].includes(typeof state[key])) params[key] = state[key];
  }
  if (state.engine === 'pendulum') params.startTimer = !!(state.timerRunning || state.canRecord);
  if (studio?.run || state.engine === 'mechanics') params.start = !!(state.running || state.elapsed || state.canRecord);
  return params;
}

export function customItem(type, data) {
  const clean = (text, max) => {
    if (typeof text !== 'string' || !text.trim() || text.trim().length > max) throw Error('请填写完整，并将每项控制在 ' + max + ' 字内。');
    return text.trim();
  };
  if (type === 'trial') return { type, label: clean(data.label, 36), guide: clean(data.guide, 300) };
  if (!Array.isArray(data.options) || data.options.length < 2 || data.options.length > 4) throw Error('需要 2–4 个选项。');
  const suspects = data.options.map(text => clean(text, 100));
  if (new Set(suspects).size !== suspects.length) throw Error('请让每个选项都不同。');
  const correct = data.correct;
  if (!Number.isInteger(correct) || !suspects[correct]) throw Error('请勾选一个正确答案。');
  return { type, phenomenon: clean(data.question, 200), suspects, correct, explanation: clean(data.explanation, 400) };
}

export const customSchema = {
  trial: '{"label":"错法名称，36字以内","guide":"结合观察证据给老师一句引导语"}',
  mystery: '{"question":"不泄露答案的情境提问","options":["选项1","选项2","选项3","选项4"],"correct":0,"explanation":"纠偏解析"}'
};

const storageKey = id => 'xiaoke.inquiry.v1.' + id;
export function readItems(lessonId) {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey(lessonId)) || '[]');
    return items.filter(item => {
      if (!/^custom-[\da-f-]+$/.test(item?.id) || !item.params || !['trial','mystery'].includes(item.type)) return false;
      try {
        customItem(item.type, { ...item, question: item.phenomenon, options: item.suspects });
        return true;
      } catch { return false; }
    });
  } catch { return []; }
}

export function writeItems(lessonId, items) {
  try { localStorage.setItem(storageKey(lessonId), JSON.stringify(items)); }
  catch { throw Error('浏览器未能保存，请检查本机存储权限或可用空间。'); }
}

export function judgeCustom(item, guess) {
  const text = String(guess).trim();
  const choice = /^(?:我选|选)?\s*第?\s*([1-4A-D一二三四])\s*(?:号|项|个)?[。.]?$/i.exec(text);
  const index = Number.isInteger(guess) ? guess : choice
    ? '1234ABCD一二三四'.indexOf(choice[1].toUpperCase()) % 4 : item.suspects.indexOf(text);
  return { correct: index === item.correct, studentGuess: item.suspects[index] || text,
    hint: '再看看实验中的变化，哪一个选项能解释你观察到的现象？' };
}

export function editItem(form, { type, source, capture, describe, loadScene, clearFault, generate, save, remove, close }) {
  const mystery = type === 'mystery';
  const find = name => form.querySelector('[data-field="' + name + '"]');
  const status = find('status');
  let snapshot = capture();
  let request;
  form.reset();
  form.hidden = false;
  form.classList.toggle('question-editor', mystery);
  find('title').textContent = (source?.id ? '编辑' : source ? '另存副本 · ' : '新增') + (mystery ? '找错题' : '自定义错法');
  find('promptLabel').textContent = mystery ? '题目情境 / 提问' : '错法名称';
  find('prompt').maxLength = mystery ? 200 : 36;
  find('guideLabel').textContent = mystery ? '纠偏解析' : '课堂错因提示 / 教师引导语';
  find('guide').maxLength = mystery ? 400 : 300;
  find('remove').hidden = !source?.id;
  find('remove').textContent = '删除';
  find('ai').textContent = mystery ? '✨ AI 帮拟题目与选项' : '✨ AI 帮写';
  find('ai').disabled = false;
  status.textContent = '';
  const rows = find('options');
  function options() { return Array.from(rows.querySelectorAll('input[type=text]'), input => input.value); }
  function correct() { return Array.from(rows.querySelectorAll('input[type=radio]')).findIndex(input => input.checked); }
  function draw(values, answer) {
    rows.replaceChildren();
    values.forEach((value, index) => {
      const row = document.createElement('div');
      const name = 'ABCD'[index];
      row.innerHTML = '<input type="radio" name="correct" aria-label="选 ' + name + ' 为正确答案"><input type="text" required maxlength="100" placeholder="选项 ' + name + '" aria-label="选项 ' + name + '"><button type="button" aria-label="移除选项 ' + name + '">−</button>';
      row.children[0].checked = index === answer;
      row.children[1].value = value;
      row.children[2].disabled = values.length <= 2;
      row.children[2].onclick = () => {
        const selected = correct();
        draw(options().filter((_, i) => i !== index), selected === index ? -1 : selected - Number(index < selected));
      };
      rows.append(row);
    });
    find('add').disabled = values.length >= 4;
  }
  function fill(item) {
    find('prompt').value = (mystery ? item?.phenomenon : item?.label) || '';
    find('guide').value = (mystery ? item?.explanation : item?.guide) || '';
    draw(mystery ? item?.suspects || ['', '', ''] : [], item?.correct ?? -1);
  }
  fill(source);
  find('add').onclick = () => draw([...options(), ''], correct());
  function showSnapshot() {
    find('snapshot').textContent = describe(snapshot);
    find('clear').hidden = !snapshot.faultType || snapshot.faultType === 'none';
  }
  showSnapshot();
  find('capture').onclick = () => {
    request?.abort();
    snapshot = capture();
    showSnapshot();
    status.textContent = '已更新快照';
  };
  find('load').hidden = !loadScene;
  find('load').onclick = () => { loadScene(); find('capture').click(); };
  find('clear').onclick = () => { clearFault(); find('capture').click(); };
  find('ai').onclick = async () => {
    const controller = request = new AbortController();
    find('ai').disabled = true;
    status.textContent = '正在根据快照拟写…';
    try {
      const data = await generate(snapshot, controller.signal);
      if (controller.signal.aborted) return;
      const item = customItem(type, data);
      if (mystery && item.suspects.length !== 4) throw Error();
      fill(item);
      status.textContent = '请核对内容后保存。';
    } catch {
      if (!controller.signal.aborted) status.textContent = '这次没能生成有效内容，可重试或手动填写。';
    } finally {
      if (request === controller) find('ai').disabled = false;
    }
  };
  find('cancel').onclick = close;
  find('remove').onclick = () => {
    if (find('remove').textContent === '删除') { find('remove').textContent = '确认删除'; return; }
    try { remove(); } catch (error) { status.textContent = error.message; }
  };
  form.onsubmit = event => {
    event.preventDefault();
    try {
      const text = find('prompt').value, guide = find('guide').value;
      save(customItem(type, { label: text, guide, question: text, explanation: guide, options: options(), correct: correct() }), snapshot);
    } catch (error) { status.textContent = error.message; }
  };
  form.onkeydown = event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } };
  find('prompt').focus({ preventScroll: true });
  return () => {
    request?.abort();
    request = null;
    form.hidden = true;
    form.onsubmit = form.onkeydown = null;
  };
}
