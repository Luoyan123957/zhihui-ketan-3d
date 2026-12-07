import {
  CORE_CONCEPTS,
  GRADE_BANDS,
  TEXTBOOK_EDITIONS,
  TEXTBOOK_VOLUMES,
  getCoreConceptById,
  getCrossConceptByName,
  getEditionById,
  getVolumeById,
  getLessonLocationById,
  getEditionUnitDisplay,
  createCustomLesson,
  getFallbackDirections
} from './data/textbook_2022.js';
import {
  SOLAR_SYSTEM_SANDBOX_HTML,
  injectSandboxErrorBridge,
  extractHtmlFromResponse,
  SANDBOX_SYSTEM_PROMPT,
  buildSandboxUserPrompt,
  buildRepairPrompt
} from './data/sandbox_presets.js';
import { buildLessonMarkdown } from './data/export_md.js';
import { computePendulumPeriod } from './scenes/pendulum.js';
import { EARTH_LAYERS_INFO } from './scenes/earth.js';

const STORAGE_KEY = 'zhihui_ketan_3d_api_v1';

const COMPAT_PRESETS = {
  deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  qwen: { baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  doubao: { baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-1-5-pro-32k-250115' }
};

const appState = {
  step: 1,
  liveMode: false,
  backendApiAvailable: true,
  hasEnvGeminiKey: false,
  apiConfig: loadApiConfig(),
  editionId: 'jk',
  conceptFilter: 'all',
  volumeId: '5a',
  unitId: '5a-u3',
  lessonId: '5a-u3-l3',
  customLessonEntry: null,
  directions: [],
  selectedDirectionId: 'A',
  customRequirement: '',
  activeEngine: null, // pendulum | circuit | earth | solar_sandbox | ai_sandbox
  activeScene: null,
  sandboxHtml: '',
  sandboxBuildId: '',
  sandboxRepairAttempts: 0,
  isGeneratingSandbox: false,
  records: [],
  summaryText: '',
  chatMessages: [],
  agentLogs: []
};

function loadApiConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      provider: saved.provider === 'openai_compat' ? 'openai_compat' : 'gemini',
      baseUrl: saved.baseUrl || '',
      model: saved.model || 'gemini-2.5-flash',
      apiKey: saved.apiKey || ''
    };
  } catch {
    return { provider: 'gemini', baseUrl: '', model: 'gemini-2.5-flash', apiKey: '' };
  }
}

function saveApiConfig(cfg) {
  appState.apiConfig = cfg;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // 忽略隐私模式存储限制
  }
}

// DOM 引用
const els = {
  appShell: document.getElementById('appShell'),
  stepBtns: Array.from(document.querySelectorAll('[data-step-btn]')),
  stepViews: [1, 2, 3].map((n) => document.getElementById(`stepView${n}`)),
  modeToggleBtn: document.getElementById('modeToggleBtn'),
  modeToggleText: document.getElementById('modeToggleText'),
  openSettingsBtn: document.getElementById('openSettingsBtn'),
  whiteboardBtn: document.getElementById('whiteboardBtn'),
  exportMdBtn: document.getElementById('exportMdBtn'),
  // Step 1
  editionSelect: document.getElementById('editionSelect'),
  conceptFilterSelect: document.getElementById('conceptFilterSelect'),
  volumePills: document.getElementById('volumePills'),
  unitTabs: document.getElementById('unitTabs'),
  lessonGrid: document.getElementById('lessonGrid'),
  customTopicInput: document.getElementById('customTopicInput'),
  customConceptSelect: document.getElementById('customConceptSelect'),
  customBandSelect: document.getElementById('customBandSelect'),
  applyCustomTopicBtn: document.getElementById('applyCustomTopicBtn'),
  inspectorLessonTitle: document.getElementById('inspectorLessonTitle'),
  inspectorLessonMeta: document.getElementById('inspectorLessonMeta'),
  inspectorCoreConcept: document.getElementById('inspectorCoreConcept'),
  inspectorCoreFocus: document.getElementById('inspectorCoreFocus'),
  inspectorCrossConcept: document.getElementById('inspectorCrossConcept'),
  inspectorCrossDesc: document.getElementById('inspectorCrossDesc'),
  inspectorGradeBand: document.getElementById('inspectorGradeBand'),
  inspectorGradeDetail: document.getElementById('inspectorGradeDetail'),
  inspectorPedagogyBox: document.getElementById('inspectorPedagogyBox'),
  inspectorLessonType: document.getElementById('inspectorLessonType'),
  inspectorPedagogyTip: document.getElementById('inspectorPedagogyTip'),
  inspectorEngineBadge: document.getElementById('inspectorEngineBadge'),
  generateDirectionsBtn: document.getElementById('generateDirectionsBtn'),
  // Step 2
  step2LessonBadge: document.getElementById('step2LessonBadge'),
  step2SubDesc: document.getElementById('step2SubDesc'),
  regenDirectionsBtn: document.getElementById('regenDirectionsBtn'),
  directionCardsGrid: document.getElementById('directionCardsGrid'),
  directionCustomReq: document.getElementById('directionCustomReq'),
  backToStep1Btn: document.getElementById('backToStep1Btn'),
  buildLabBtn: document.getElementById('buildLabBtn'),
  // Step 3
  stageEngineTag: document.getElementById('stageEngineTag'),
  stageLessonTitle: document.getElementById('stageLessonTitle'),
  stageDirectionTitle: document.getElementById('stageDirectionTitle'),
  resetCameraBtn: document.getElementById('resetCameraBtn'),
  backToStep2Btn: document.getElementById('backToStep2Btn'),
  threeContainer: document.getElementById('threeContainer'),
  sandboxFrame: document.getElementById('sandboxFrame'),
  stageHud: document.getElementById('stageHud'),
  sandboxStatusOverlay: document.getElementById('sandboxStatusOverlay'),
  sandboxStatusText: document.getElementById('sandboxStatusText'),
  controlDeck: document.getElementById('controlDeck'),
  copilotModeBadge: document.getElementById('copilotModeBadge'),
  traceLatestTag: document.getElementById('traceLatestTag'),
  agentTraceList: document.getElementById('agentTraceList'),
  chatHistory: document.getElementById('chatHistory'),
  quickPromptsBar: document.getElementById('quickPromptsBar'),
  chatForm: document.getElementById('chatForm'),
  chatInput: document.getElementById('chatInput'),
  sendChatBtn: document.getElementById('sendChatBtn'),
  clearRecordsBtn: document.getElementById('clearRecordsBtn'),
  summarizeBtn: document.getElementById('summarizeBtn'),
  recordsTbody: document.getElementById('recordsTbody'),
  summaryPanel: document.getElementById('summaryPanel'),
  summaryContent: document.getElementById('summaryContent'),
  // Modal
  apiModal: document.getElementById('apiModal'),
  closeApiModalBtn: document.getElementById('closeApiModalBtn'),
  envKeyNotice: document.getElementById('envKeyNotice'),
  providerSelect: document.getElementById('providerSelect'),
  compatPresetsRow: document.getElementById('compatPresetsRow'),
  baseUrlRow: document.getElementById('baseUrlRow'),
  baseUrlInput: document.getElementById('baseUrlInput'),
  modelInput: document.getElementById('modelInput'),
  apiKeyInput: document.getElementById('apiKeyInput'),
  testConnStatus: document.getElementById('testConnStatus'),
  testConnBtn: document.getElementById('testConnBtn'),
  saveApiBtn: document.getElementById('saveApiBtn')
};

function addAgentTrace(stage, message, status = 'info') {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  appState.agentLogs.push({ time, stage, message, status });
  if (appState.agentLogs.length > 40) appState.agentLogs.shift();
  renderAgentTraces();
}

function renderAgentTraces() {
  if (!els.agentTraceList) return;
  const recent = appState.agentLogs.slice(-8);
  els.agentTraceList.innerHTML = recent.map((item) => {
    const cls = item.status === 'error' ? 'error' : item.status === 'ok' ? 'ok' : '';
    return `<div class="trace-item ${cls}">[${escapeHtml(item.time)}] ${escapeHtml(item.stage)} · ${escapeHtml(item.message)}</div>`;
  }).join('');
  els.agentTraceList.scrollTop = els.agentTraceList.scrollHeight;
  const latest = recent[recent.length - 1];
  if (latest) {
    els.traceLatestTag.textContent = latest.stage;
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getCurrentContext() {
  const edition = getEditionById(appState.editionId);
  const loc = appState.customLessonEntry || getLessonLocationById(appState.lessonId);
  const { volume, unit, lesson } = loc;
  const coreConcept = getCoreConceptById(lesson.coreConceptId);
  const crossConcept = getCrossConceptByName(lesson.crossConcept);
  const gradeBand = GRADE_BANDS[volume.gradeBand] || GRADE_BANDS['3-4'];
  return { edition, volume, unit, lesson, coreConcept, crossConcept, gradeBand };
}

function getSelectedDirection() {
  return appState.directions.find((d) => d.id === appState.selectedDirectionId) || appState.directions[0] || null;
}

function goToStep(stepNum) {
  if (stepNum === 2 && appState.directions.length === 0) {
    const ctx = getCurrentContext();
    appState.directions = getFallbackDirections(ctx.lesson, ctx.coreConcept, ctx.gradeBand);
  }
  if (stepNum === 3 && !appState.activeEngine) {
    buildAndEnterLab();
    return;
  }

  appState.step = stepNum;
  els.stepBtns.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.stepBtn) === stepNum);
  });
  els.stepViews.forEach((view, idx) => {
    view.classList.toggle('active', idx + 1 === stepNum);
  });
  if (stepNum === 2) {
    renderStep2();
  }
}

function updateModeUI() {
  els.modeToggleBtn.classList.toggle('live', appState.liveMode);
  els.modeToggleBtn.classList.toggle('demo', !appState.liveMode);
  els.modeToggleText.textContent = appState.liveMode ? '实时 AI 模式' : '演示兜底模式';
  els.copilotModeBadge.textContent = appState.liveMode ? '实时大模型联动' : '本地演示引擎联动';
}

async function fetchConfigStatus() {
  try {
    const resp = await fetch('/api/config-status', { cache: 'no-store' });
    const contentType = String(resp.headers.get('content-type') || '').toLowerCase();
    if (!resp.ok || !contentType.includes('application/json')) {
      appState.backendApiAvailable = false;
      appState.hasEnvGeminiKey = false;
    } else {
      const data = await resp.json();
      if (typeof data?.hasEnvGeminiKey === 'boolean') {
        appState.backendApiAvailable = true;
        appState.hasEnvGeminiKey = data.hasEnvGeminiKey;
      } else {
        appState.backendApiAvailable = false;
        appState.hasEnvGeminiKey = false;
      }
    }
  } catch {
    appState.backendApiAvailable = false;
    appState.hasEnvGeminiKey = false;
  }
  renderEnvNotice();
}

function renderEnvNotice() {
  if (!appState.backendApiAvailable) {
    els.envKeyNotice.className = 'env-notice';
    els.envKeyNotice.textContent = 'ℹ️ 当前为纯静态托管模式（如 GitHub Pages），默认「演示兜底模式」全部 3D 实验完整可用；开启「实时 AI 模式」将由浏览器直接请求模型接口（支持 Gemini / DeepSeek / 通义千问等允许 CORS 跨域的服务，密钥仅存本地浏览器）；如需服务端代理与环境变量密钥，可导入 Vercel 或本地运行 node server.mjs。';
  } else if (appState.hasEnvGeminiKey) {
    els.envKeyNotice.className = 'env-notice ok';
    els.envKeyNotice.textContent = '✅ 检测到服务端已配置 GEMINI_API_KEY 环境变量，选择 Gemini 时无需在前端重复填写密钥。';
  } else {
    els.envKeyNotice.className = 'env-notice';
    els.envKeyNotice.textContent = 'ℹ️ 服务端未检测到 GEMINI_API_KEY 环境变量，可直接在此填写密钥，或使用默认「演示兜底模式」。';
  }
}

async function callDirectBrowserChat({ cfg, systemPrompt, messages, responseFormat, temperature = 0.4 }) {
  const provider = cfg.provider === 'openai_compat' ? 'openai_compat' : 'gemini';
  const rawMessages = Array.isArray(messages) ? messages : [];
  if (rawMessages.length === 0) {
    throw new Error('messages 不能为空。');
  }

  try {
    if (provider === 'openai_compat') {
      const baseUrlRaw = String(cfg.baseUrl || '').trim();
      const model = String(cfg.model || '').trim();
      const apiKey = String(cfg.apiKey || '').trim();
      if (!baseUrlRaw) throw new Error('OpenAI 兼容模式必须填写 Base URL。');

      let parsedUrl;
      try {
        parsedUrl = new URL(baseUrlRaw);
      } catch {
        throw new Error('Base URL 格式无效，请输入完整 http(s) 地址。');
      }
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Base URL 仅支持 http 或 https 协议。');
      }
      if (!model) throw new Error('OpenAI 兼容模式必须填写模型名称（Model）。');
      const isLocal = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1';
      if (!apiKey && !isLocal) throw new Error('请填写 API Key。');

      const trimmedBase = baseUrlRaw.replace(/\/+$/, '');
      const endpoint = trimmedBase.endsWith('/chat/completions')
        ? trimmedBase
        : `${trimmedBase}/chat/completions`;

      const outMessages = [];
      if (systemPrompt && String(systemPrompt).trim()) {
        outMessages.push({ role: 'system', content: String(systemPrompt).trim() });
      }
      for (const msg of rawMessages) {
        outMessages.push({
          role: msg.role === 'assistant' || msg.role === 'system' ? msg.role : 'user',
          content: String(msg.content || '')
        });
      }

      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, temperature, messages: outMessages })
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok) {
        throw new Error(data?.error?.message || data?.message || `上游返回 HTTP ${resp.status}`);
      }
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new Error('模型接口未返回有效 choices[0].message.content。');
      }
      return { content, model: data?.model || model, provider: 'openai_compat', usage: data?.usage || null };
    }

    const apiKey = String(cfg.apiKey || '').trim();
    if (!apiKey) {
      throw new Error('当前为纯静态托管模式，请先在「API 设置」填写 API Key（本地仅存浏览器），或切回「演示兜底模式」。');
    }
    const model = String(cfg.model || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
    const contents = rawMessages.map((msg) => ({
      role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(msg.content || '') }]
    }));
    const generationConfig = { temperature };
    if (responseFormat === 'json') {
      generationConfig.responseMimeType = 'application/json';
    }
    const payload = { contents, generationConfig };
    if (systemPrompt && String(systemPrompt).trim()) {
      payload.systemInstruction = { parts: [{ text: String(systemPrompt).trim() }] };
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(payload)
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok) {
      throw new Error(data?.error?.message || `Gemini 返回 HTTP ${resp.status}`);
    }
    const parts = data?.candidates?.[0]?.content?.parts;
    const content = Array.isArray(parts) ? parts.map((p) => p?.text || '').join('') : '';
    if (!content) {
      throw new Error('Gemini 未返回有效文本内容，请检查模型名称或提示词。');
    }
    return { content, model, provider: 'gemini', usage: data?.usageMetadata || null };
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error('浏览器直连模型接口被跨域（CORS）或网络策略拦截：请改用允许浏览器跨域的接口（如 DeepSeek / 通义千问 / Gemini），或使用 Vercel 部署版 / 本地运行 node server.mjs。');
    }
    throw err;
  }
}

async function callChatApi({ systemPrompt, messages, responseFormat, temperature = 0.4 }) {
  const cfg = appState.apiConfig;
  if (appState.backendApiAvailable) {
    const resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: cfg.provider,
        baseUrl: cfg.baseUrl,
        model: cfg.model || (cfg.provider === 'gemini' ? 'gemini-2.5-flash' : ''),
        apiKey: cfg.apiKey,
        systemPrompt,
        messages,
        responseFormat,
        temperature
      })
    });
    if (resp.status !== 404 && resp.status !== 405) {
      const data = await resp.json().catch(() => null);
      if (!resp.ok) {
        throw new Error(data?.error || `接口返回 HTTP ${resp.status}`);
      }
      return data;
    }
    appState.backendApiAvailable = false;
    renderEnvNotice();
  }
  return await callDirectBrowserChat({ cfg, systemPrompt, messages, responseFormat, temperature });
}

// ==================== 步骤一：选课级联渲染 ====================
function initStep1Selectors() {
  els.editionSelect.innerHTML = TEXTBOOK_EDITIONS
    .map((ed) => `<option value="${ed.id}">${escapeHtml(ed.name)}</option>`)
    .join('');
  els.editionSelect.value = appState.editionId;

  const conceptOptions = CORE_CONCEPTS
    .map((c) => `<option value="${c.id}">${c.id}. ${escapeHtml(c.name)}</option>`)
    .join('');
  els.conceptFilterSelect.innerHTML = `<option value="all">全部 13 个学科核心概念（按年级册次浏览）</option>${conceptOptions}`;
  els.customConceptSelect.innerHTML = conceptOptions;
  els.customConceptSelect.value = '3';
}

function renderVolumePills() {
  els.volumePills.innerHTML = TEXTBOOK_VOLUMES.map((v) => {
    const active = !appState.customLessonEntry && v.id === appState.volumeId ? 'active' : '';
    return `<button type="button" class="vol-pill ${active}" data-vol-id="${v.id}">${escapeHtml(v.label)}</button>`;
  }).join('');
}

function getFilteredUnitsForVolume(volume) {
  if (appState.conceptFilter === 'all') return volume.units;
  const cid = Number(appState.conceptFilter);
  const matching = volume.units
    .map((u) => ({
      ...u,
      lessons: u.lessons.filter((l) => l.coreConceptId === cid)
    }))
    .filter((u) => u.lessons.length > 0);
  return matching;
}

function renderUnitsAndLessons() {
  if (appState.conceptFilter !== 'all') {
    const cid = Number(appState.conceptFilter);
    const matchingLessons = [];
    for (const v of TEXTBOOK_VOLUMES) {
      for (const u of v.units) {
        for (const l of u.lessons) {
          if (l.coreConceptId === cid) {
            matchingLessons.push({ volume: v, unit: u, lesson: l });
          }
        }
      }
    }
    const concept = getCoreConceptById(cid);
    els.unitTabs.innerHTML = `<div class="unit-tab active">核心概念 ${cid}. ${escapeHtml(concept.name)}（跨年级共 ${matchingLessons.length} 课）</div>`;
    els.lessonGrid.innerHTML = matchingLessons.map(({ volume, lesson }) => renderLessonCardHtml(lesson, volume.label)).join('');
    renderCurriculumInspector();
    return;
  }

  const volume = getVolumeById(appState.volumeId);
  const units = getFilteredUnitsForVolume(volume);
  if (!units.some((u) => u.id === appState.unitId) && units[0]) {
    appState.unitId = units[0].id;
  }

  els.unitTabs.innerHTML = units.map((u) => {
    const active = !appState.customLessonEntry && u.id === appState.unitId ? 'active' : '';
    const title = getEditionUnitDisplay(u, appState.editionId);
    return `<button type="button" class="unit-tab ${active}" data-unit-id="${u.id}">${escapeHtml(title)}</button>`;
  }).join('');

  const currentUnit = units.find((u) => u.id === appState.unitId) || units[0];
  if (currentUnit) {
    if (!appState.customLessonEntry && !currentUnit.lessons.some((l) => l.id === appState.lessonId)) {
      appState.lessonId = currentUnit.lessons[0].id;
    }
    els.lessonGrid.innerHTML = currentUnit.lessons.map((l) => renderLessonCardHtml(l)).join('');
  } else {
    els.lessonGrid.innerHTML = '<p class="sub-desc">该筛选条件下暂无匹配课文。</p>';
  }

  renderCurriculumInspector();
}

function getEngineLabel(engineType) {
  if (engineType === 'pendulum' || engineType === 'circuit' || engineType === 'earth') {
    return '精雕 3D 物理母版';
  }
  if (engineType === 'solar_sandbox') {
    return '内置 3D 太阳系引擎';
  }
  return 'AI 实时 3D 沙箱';
}

function renderLessonCardHtml(lesson, extraVolLabel = '') {
  const active = !appState.customLessonEntry && lesson.id === appState.lessonId ? 'active' : '';
  const concept = getCoreConceptById(lesson.coreConceptId);
  let tagCls = '';
  let tagText = lesson.lessonType;
  if (lesson.presetEngine === 'pendulum' || lesson.presetEngine === 'circuit' || lesson.presetEngine === 'earth') {
    tagCls = 'sculpted';
    tagText = '精雕 3D 母版';
  } else if (lesson.presetEngine === 'solar_sandbox') {
    tagCls = 'solar';
    tagText = '3D 太阳系示范';
  }

  return `<button type="button" class="lesson-card ${active}" data-lesson-id="${lesson.id}">
    <div class="lesson-card-top">
      <span class="lesson-card-title">${escapeHtml(lesson.title)}</span>
      <span class="lesson-tag ${tagCls}">${escapeHtml(tagText)}</span>
    </div>
    <div class="lesson-card-desc">${escapeHtml(lesson.summary)}</div>
    <div class="lesson-card-foot">${extraVolLabel ? `${escapeHtml(extraVolLabel)} · ` : ''}核心概念 ${concept.id}. ${escapeHtml(concept.name)}</div>
  </button>`;
}

function renderCurriculumInspector() {
  const { edition, volume, unit, lesson, coreConcept, crossConcept, gradeBand } = getCurrentContext();
  els.inspectorLessonTitle.textContent = lesson.title;
  els.inspectorLessonMeta.textContent = `${edition.shortName} · ${volume.label} · ${getEditionUnitDisplay(unit, edition.id)}`;
  els.inspectorCoreConcept.textContent = `${coreConcept.id}. ${coreConcept.name}`;
  els.inspectorCoreFocus.textContent = coreConcept.focus;
  els.inspectorCrossConcept.textContent = crossConcept.name;
  els.inspectorCrossDesc.textContent = crossConcept.desc;
  els.inspectorGradeBand.textContent = `${gradeBand.label} · ${gradeBand.goal}`;
  els.inspectorGradeDetail.textContent = gradeBand.detail;
  els.inspectorLessonType.textContent = lesson.lessonType;
  els.inspectorPedagogyTip.textContent = lesson.pedagogyTip;
  els.inspectorPedagogyBox.classList.toggle('observation-warn', lesson.lessonType === '观察记录类');
  els.inspectorEngineBadge.textContent = getEngineLabel(lesson.presetEngine);
}

// ==================== 步骤二：规划与选择 3 个 3D 构建方向 ====================
async function generateDirectionsAndGoStep2() {
  const ctx = getCurrentContext();
  const btn = els.generateDirectionsBtn;
  const origText = btn.textContent;
  btn.disabled = true;
  btn.textContent = '⏳ 正在依据 2022 课标规划 3 个构建方向…';

  addAgentTrace('课标解析', `锁定《${ctx.lesson.title}》（${ctx.coreConcept.id}.${ctx.coreConcept.name}）`, 'ok');

  let directions = getFallbackDirections(ctx.lesson, ctx.coreConcept, ctx.gradeBand);

  if (appState.liveMode) {
    try {
      const sys = `你是小学科学课程与 3D 教具设计专家，严格依据《2022版义务教育科学课程标准》。
请根据输入课文输出 JSON（仅返回合法 JSON，不要额外文本），格式：
{
  "directions": [
    {
      "id": "A",
      "category": "控制变量器材实验台",
      "title": "...",
      "description": "...",
      "variables": ["变量1", "变量2", "变量3"],
      "standardAlignment": "..."
    },
    { "id": "B", "category": "3D 结构剖切与原理可视化模型", ... },
    { "id": "C", "category": "故障排查 / 生活情境互动探究", ... }
  ]
}`;
      const userMsg = `课文：${ctx.lesson.title}（${ctx.volume.label}，${ctx.lesson.lessonType}）
简介：${ctx.lesson.summary}
学科核心概念：${ctx.coreConcept.id}. ${ctx.coreConcept.name}
跨学科概念：${ctx.lesson.crossConcept}
学段进阶目标：${ctx.gradeBand.label} - ${ctx.gradeBand.goal}
请生成 3 个差异化 3D 教具构建方向。`;

      const res = await callChatApi({
        systemPrompt: sys,
        messages: [{ role: 'user', content: userMsg }],
        responseFormat: 'json',
        temperature: 0.45
      });

      const parsed = JSON.parse(extractJsonBlock(res.content));
      if (Array.isArray(parsed?.directions) && parsed.directions.length >= 3) {
        const baseFallback = directions;
        directions = parsed.directions.slice(0, 3).map((d, idx) => ({
          ...baseFallback[idx],
          id: ['A', 'B', 'C'][idx],
          category: d.category || baseFallback[idx].category,
          title: d.title || baseFallback[idx].title,
          description: d.description || baseFallback[idx].description,
          variables: Array.isArray(d.variables) && d.variables.length > 0 ? d.variables : baseFallback[idx].variables,
          standardAlignment: d.standardAlignment || baseFallback[idx].standardAlignment
        }));
        addAgentTrace('方向规划', '实时大模型已生成 3 套差异化课标方案', 'ok');
      }
    } catch (err) {
      addAgentTrace('方向规划', `实时调用失败(${err.message})，已平滑兜底预置方案`, 'error');
    }
  } else {
    addAgentTrace('方向规划', '演示模式已生成 A/B/C 三套课标差异化构建方向', 'ok');
  }

  appState.directions = directions;
  const rec = directions.find((d) => d.recommended) || directions[0];
  appState.selectedDirectionId = rec.id;

  btn.disabled = false;
  btn.textContent = origText;
  goToStep(2);
}

function extractJsonBlock(text) {
  const raw = String(text || '').trim();
  const fenced = /```json\s*([\s\S]*?)```/i.exec(raw) || /```\s*([\s\S]*?)```/.exec(raw);
  if (fenced) return fenced[1].trim();
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return raw.slice(firstBrace, lastBrace + 1);
  }
  return raw;
}

function renderStep2() {
  const ctx = getCurrentContext();
  els.step2LessonBadge.textContent = `${ctx.volume.label} · ${ctx.lesson.title} · ${ctx.coreConcept.id}. ${ctx.coreConcept.name}`;
  els.step2SubDesc.textContent = `学段目标：${ctx.gradeBand.goal} | 跨学科概念：${ctx.lesson.crossConcept} | 课型：${ctx.lesson.lessonType}`;

  els.directionCardsGrid.innerHTML = appState.directions.map((dir) => {
    const selected = dir.id === appState.selectedDirectionId ? 'selected' : '';
    const varsHtml = (dir.variables || []).map((v) => `<span class="dir-var-chip">${escapeHtml(v)}</span>`).join('');
    return `<div class="dir-card ${selected}" data-dir-id="${dir.id}" tabindex="0" role="button">
      <div class="dir-card-head">
        <span class="dir-letter">方向 ${dir.id}${dir.recommended ? ' · 推荐' : ''}</span>
        <span class="dir-engine-tag">${escapeHtml(dir.engineLabel)}</span>
      </div>
      <div class="dir-category">${escapeHtml(dir.category)}</div>
      <h3>${escapeHtml(dir.title)}</h3>
      <p class="dir-desc">${escapeHtml(dir.description)}</p>
      <div class="dir-vars">${varsHtml}</div>
      <div class="dir-align">📌 ${escapeHtml(dir.standardAlignment)}</div>
    </div>`;
  }).join('');
}

// ==================== 步骤三：构建 3D 实验台与 AI 协同 ====================
function disposeActiveScene() {
  if (appState.activeScene && typeof appState.activeScene.dispose === 'function') {
    appState.activeScene.dispose();
  }
  appState.activeScene = null;
}

async function buildAndEnterLab() {
  const ctx = getCurrentContext();
  const dir = getSelectedDirection() || getFallbackDirections(ctx.lesson, ctx.coreConcept, ctx.gradeBand)[0];
  appState.customRequirement = els.directionCustomReq.value.trim();

  // 先切到 Step 3 视图，确保容器有真实宽高
  appState.step = 3;
  els.stepBtns.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.stepBtn) === 3));
  els.stepViews.forEach((view, idx) => view.classList.toggle('active', idx === 2));

  disposeActiveScene();
  els.stageHud.innerHTML = '';
  els.sandboxStatusOverlay.classList.add('hidden');
  els.stageLessonTitle.textContent = ctx.lesson.title;
  els.stageDirectionTitle.textContent = `方向 ${dir.id}：${dir.title}`;
  els.stageEngineTag.textContent = dir.engineLabel;

  // 重置记录与对话欢迎语
  appState.records = [];
  appState.summaryText = '';
  els.summaryPanel.classList.add('hidden');
  renderRecordsTable();

  const engine = dir.engineType || ctx.lesson.presetEngine || 'ai_sandbox';
  appState.activeEngine = engine;
  addAgentTrace('3D 构建', `加载引擎 [${dir.engineLabel}] · ${ctx.lesson.title}`, 'ok');

  if (engine === 'pendulum' || engine === 'circuit' || engine === 'earth') {
    els.sandboxFrame.classList.add('hidden');
    els.sandboxFrame.removeAttribute('srcdoc');
    els.threeContainer.classList.remove('hidden');
    await mountSculptedScene(engine, dir, ctx);
  } else {
    els.threeContainer.classList.add('hidden');
    els.threeContainer.innerHTML = '';
    els.sandboxFrame.classList.remove('hidden');
    await mountSandboxScene(engine, dir, ctx);
  }

  initCopilotGreeting(ctx, dir, engine);
}

async function mountSculptedScene(engine, dir, ctx) {
  const preset = { ...(dir.initialPreset || {}) };
  const reqText = appState.customRequirement;
  if (engine === 'pendulum' && /月球/.test(reqText)) preset.gravity = 'moon';
  if (engine === 'circuit' && /短路/.test(reqText)) preset.mode = 'short';
  if (engine === 'circuit' && /2节|两节/.test(reqText)) preset.batteries = 2;
  if (engine === 'earth' && /地幔/.test(reqText)) preset.highlightLayer = 'mantle';

  if (engine === 'pendulum') {
    const mod = await import('./scenes/pendulum.js');
    appState.activeScene = mod.createScene(els.threeContainer, {
      onHudUpdate: (s) => renderPendulumHud(s),
      onRecordExperiment: (row) => appendExperimentRecord(row),
      onTimerComplete: (s) => {
        addAgentTrace('计时完成', `15s 测量完毕，约 ${s.swingCount.toFixed(1)} 次已记入表格`, 'ok');
      }
    });
    appState.activeScene.applyControl(preset);
    renderPendulumDeck();
    renderPendulumHud(appState.activeScene.getState());
  } else if (engine === 'circuit') {
    const mod = await import('./scenes/circuit.js');
    appState.activeScene = mod.createScene(els.threeContainer, {
      onStateChange: (s) => {
        renderCircuitHud(s);
        syncCircuitDeckButtons(s);
      },
      onRecordExperiment: (row) => appendExperimentRecord(row)
    });
    appState.activeScene.applyControl(preset);
    renderCircuitDeck();
    renderCircuitHud(appState.activeScene.getState());
  } else if (engine === 'earth') {
    const mod = await import('./scenes/earth.js');
    appState.activeScene = mod.createScene(els.threeContainer, {
      onStateChange: (s) => {
        renderEarthHud(s);
        syncEarthDeckControls(s);
      },
      onRecordExperiment: (row) => appendExperimentRecord(row)
    });
    appState.activeScene.applyControl(preset);
    renderEarthDeck();
    renderEarthHud(appState.activeScene.getState());
  }

  addAgentTrace('构建就绪', `${ctx.lesson.title} 精雕 3D 实验台已启动`, 'ok');
}

// ---------- 三大精雕 HUD 与操作面板 ----------
function renderPendulumHud(s) {
  const pct = Math.min(100, Math.round((s.timerElapsed / s.timerDuration) * 100));
  els.stageHud.innerHTML = `
    <div class="hud-box">
      <div><strong>单摆实时参数</strong>（T = 2π√(L/g)）</div>
      <div class="hud-metric">周期 T = ${s.periodSec.toFixed(2)} s · 约 ${(15 / s.periodSec).toFixed(1)} 次/15s</div>
      <div>摆长 <b>${s.lengthCm} cm</b> · ${escapeHtml(s.massLabel)} · ${escapeHtml(s.gravityLabel)}</div>
    </div>
    <div class="hud-box">
      <div><strong>15 秒标准计时器</strong>（${s.speed}x 速度）</div>
      <div class="hud-metric">${s.timerElapsed.toFixed(1)}s / 15.0s · 已摆 ${s.swingCount.toFixed(1)} 次</div>
      <div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin-top:4px;">
        <div style="width:${pct}%;height:100%;background:#1d4ed8;transition:width 0.08s;"></div>
      </div>
    </div>`;
}

function renderPendulumDeck() {
  const s = appState.activeScene.getState();
  els.controlDeck.innerHTML = `
    <div class="deck-group">
      <span class="deck-label">摆长:</span>
      <input id="pendLenSlider" class="deck-slider" type="range" min="15" max="60" step="1" value="${s.lengthCm}" />
      <span id="pendLenVal" class="deck-val">${s.lengthCm} cm</span>
    </div>
    <div class="deck-group">
      <span class="deck-label">摆重:</span>
      <button type="button" class="seg-btn ${s.mass === 'light' ? 'active' : ''}" data-pmass="light">轻</button>
      <button type="button" class="seg-btn ${s.mass === 'medium' ? 'active' : ''}" data-pmass="medium">中</button>
      <button type="button" class="seg-btn ${s.mass === 'heavy' ? 'active' : ''}" data-pmass="heavy">重</button>
    </div>
    <div class="deck-group">
      <span class="deck-label">重力:</span>
      <button type="button" class="seg-btn ${s.gravity === 'earth' ? 'active' : ''}" data-pgrav="earth">地球</button>
      <button type="button" class="seg-btn ${s.gravity === 'moon' ? 'active' : ''}" data-pgrav="moon">月球</button>
    </div>
    <div class="deck-group">
      <button type="button" id="pendSpeedBtn" class="seg-btn ${s.speed === 2 ? 'active' : ''}">${s.speed}x 速度</button>
      <button type="button" id="pendTimerBtn" class="btn small primary">▶ 开始 15 秒标准计时</button>
      <button type="button" id="pendRecordBtn" class="btn small secondary">📝 记入实验表</button>
    </div>`;

  const slider = document.getElementById('pendLenSlider');
  const valEl = document.getElementById('pendLenVal');
  slider.addEventListener('input', () => {
    const val = Number(slider.value);
    valEl.textContent = `${val} cm`;
    appState.activeScene.applyControl({ lengthCm: val });
  });

  els.controlDeck.querySelectorAll('[data-pmass]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeScene.applyControl({ mass: btn.dataset.pmass });
      renderPendulumDeck();
    });
  });

  els.controlDeck.querySelectorAll('[data-pgrav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeScene.applyControl({ gravity: btn.dataset.pgrav });
      renderPendulumDeck();
    });
  });

  document.getElementById('pendSpeedBtn').addEventListener('click', () => {
    const cur = appState.activeScene.getState().speed;
    appState.activeScene.applyControl({ speed: cur === 2 ? 1 : 2 });
    renderPendulumDeck();
  });

  document.getElementById('pendTimerBtn').addEventListener('click', () => {
    appState.activeScene.applyControl({ startTimer: true });
    addAgentTrace('实验计时', '开始 15 秒单摆标准计时', 'info');
  });

  document.getElementById('pendRecordBtn').addEventListener('click', () => {
    appState.activeScene.recordCurrent('手动记表');
  });
}

function renderCircuitHud(s) {
  const boxCls = s.isShortAlarm ? 'hud-box danger' : 'hud-box';
  els.stageHud.innerHTML = `
    <div class="${boxCls}">
      <div><strong>电路状态：${escapeHtml(s.modeLabel)}</strong></div>
      <div class="hud-metric" style="color:${s.isShortAlarm ? '#fff' : (s.isLit ? '#d97706' : '#64748b')}">
        ${s.isShortAlarm ? '🚨 正负极短路警报！' : (s.isLit ? `💡 灯泡已点亮 (${s.batteries * 1.5}V)` : '⚫ 灯泡未亮')}
      </div>
      <div>${escapeHtml(s.statusText)}</div>
    </div>
    <div class="hud-box">
      <div><strong>3D 直接交互提示</strong></div>
      <div>可直接点击场景中的 <b>红色手柄 3D 单刀开关</b> 切换闭合/断开！</div>
    </div>`;
}

function renderCircuitDeck() {
  const s = appState.activeScene.getState();
  els.controlDeck.innerHTML = `
    <div class="deck-group">
      <span class="deck-label">电路模式:</span>
      <button type="button" class="seg-btn ${s.mode === 'closed' ? 'active' : ''}" data-cmode="closed">正常通路</button>
      <button type="button" class="seg-btn ${s.mode === 'open' ? 'active' : ''}" data-cmode="open">开关断开</button>
      <button type="button" class="seg-btn danger ${s.mode === 'short' ? 'active' : ''}" data-cmode="short">⚠️ 正负极短路</button>
      <button type="button" class="seg-btn ${s.mode === 'fault' ? 'active' : ''}" data-cmode="fault">连接点故障</button>
    </div>
    <div class="deck-group">
      <span class="deck-label">电源:</span>
      <button type="button" class="seg-btn ${s.batteries === 1 ? 'active' : ''}" data-cbat="1">1 节 (1.5V)</button>
      <button type="button" class="seg-btn ${s.batteries === 2 ? 'active' : ''}" data-cbat="2">2 节 (3.0V)</button>
    </div>
    <div class="deck-group">
      <button type="button" id="circuitFlowBtn" class="seg-btn ${s.showFlow ? 'active' : ''}">电子流粒子</button>
      <button type="button" id="circuitRecordBtn" class="btn small primary">📝 一键记入实验表</button>
    </div>`;

  els.controlDeck.querySelectorAll('[data-cmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeScene.applyControl({ mode: btn.dataset.cmode });
      renderCircuitDeck();
    });
  });

  els.controlDeck.querySelectorAll('[data-cbat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeScene.applyControl({ batteries: Number(btn.dataset.cbat) });
      renderCircuitDeck();
    });
  });

  document.getElementById('circuitFlowBtn').addEventListener('click', () => {
    const cur = appState.activeScene.getState().showFlow;
    appState.activeScene.applyControl({ showFlow: !cur });
    renderCircuitDeck();
  });

  document.getElementById('circuitRecordBtn').addEventListener('click', () => {
    appState.activeScene.recordCurrent('手动记表');
  });
}

function syncCircuitDeckButtons(s) {
  els.controlDeck.querySelectorAll('[data-cmode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cmode === s.mode);
  });
  els.controlDeck.querySelectorAll('[data-cbat]').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.cbat) === s.batteries);
  });
}

function renderEarthHud(s) {
  const info = s.layerInfo || EARTH_LAYERS_INFO.none;
  els.stageHud.innerHTML = `
    <div class="hud-box dark">
      <div><strong>当前剖切角度：${s.cutAngle}°</strong> · ${s.autoRotate ? '自转中' : '已暂停自转'}</div>
      <div class="hud-metric">${escapeHtml(info.name)}</div>
      <div><b>厚度：</b>${escapeHtml(info.thickness)}</div>
      <div><b>温度：</b>${escapeHtml(info.temp)}</div>
      <div><b>状态：</b>${escapeHtml(info.stateDesc)}</div>
      <div style="margin-top:4px;color:#bae6fd;">💡 ${escapeHtml(info.tip)}</div>
    </div>`;
}

function renderEarthDeck() {
  const s = appState.activeScene.getState();
  els.controlDeck.innerHTML = `
    <div class="deck-group">
      <span class="deck-label">剖切角度:</span>
      <input id="earthCutSlider" class="deck-slider" type="range" min="0" max="180" step="1" value="${s.cutAngle}" />
      <span id="earthCutVal" class="deck-val">${s.cutAngle}°</span>
    </div>
    <div class="deck-group">
      <span class="deck-label">圈层高亮:</span>
      <button type="button" class="seg-btn ${s.highlightLayer === 'none' ? 'active' : ''}" data-elayer="none">整体</button>
      <button type="button" class="seg-btn ${s.highlightLayer === 'crust' ? 'active' : ''}" data-elayer="crust">地壳</button>
      <button type="button" class="seg-btn ${s.highlightLayer === 'mantle' ? 'active' : ''}" data-elayer="mantle">地幔</button>
      <button type="button" class="seg-btn ${s.highlightLayer === 'outer_core' ? 'active' : ''}" data-elayer="outer_core">外核</button>
      <button type="button" class="seg-btn ${s.highlightLayer === 'inner_core' ? 'active' : ''}" data-elayer="inner_core">内核</button>
    </div>
    <div class="deck-group">
      <button type="button" id="earthRotateBtn" class="seg-btn ${s.autoRotate ? 'active' : ''}">${s.autoRotate ? '⏸ 暂停自转' : '▶ 开启自转'}</button>
      <button type="button" id="earthRecordBtn" class="btn small primary">📝 记入实验表</button>
    </div>`;

  const slider = document.getElementById('earthCutSlider');
  const valEl = document.getElementById('earthCutVal');
  slider.addEventListener('input', () => {
    const val = Number(slider.value);
    valEl.textContent = `${val}°`;
    appState.activeScene.applyControl({ cutAngle: val });
  });

  els.controlDeck.querySelectorAll('[data-elayer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeScene.applyControl({ highlightLayer: btn.dataset.elayer });
      renderEarthDeck();
    });
  });

  document.getElementById('earthRotateBtn').addEventListener('click', () => {
    const cur = appState.activeScene.getState().autoRotate;
    appState.activeScene.applyControl({ autoRotate: !cur });
    renderEarthDeck();
  });

  document.getElementById('earthRecordBtn').addEventListener('click', () => {
    appState.activeScene.recordCurrent('手动记表');
  });
}

function syncEarthDeckControls(s) {
  const slider = document.getElementById('earthCutSlider');
  const valEl = document.getElementById('earthCutVal');
  if (slider) slider.value = String(s.cutAngle);
  if (valEl) valEl.textContent = `${s.cutAngle}°`;
  els.controlDeck.querySelectorAll('[data-elayer]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.elayer === s.highlightLayer);
  });
}

// ---------- AI 实时 3D 沙箱与报错自愈闭环 ----------
async function mountSandboxScene(engine, dir, ctx) {
  appState.sandboxRepairAttempts = 0;
  appState.sandboxBuildId = `build-${Date.now()}`;
  renderSandboxDeck(engine);

  if (engine === 'solar_sandbox' || !appState.liveMode) {
    loadHtmlIntoSandbox(SOLAR_SYSTEM_SANDBOX_HTML);
    if (engine !== 'solar_sandbox' && !appState.liveMode) {
      addAgentTrace('沙箱兜底', '演示模式加载内置《3D 太阳系公转演示仪》示范沙箱（切实时 AI 可生成任意课题）', 'info');
    } else {
      addAgentTrace('太阳系沙箱', '已加载《太阳系大家庭 3D 公转演示仪》', 'ok');
    }
    return;
  }

  await generateLiveSandboxHtml(dir, ctx);
}

async function generateLiveSandboxHtml(dir, ctx) {
  appState.isGeneratingSandbox = true;
  appState.sandboxRepairAttempts = 0;
  appState.sandboxBuildId = `build-${Date.now()}`;
  els.sandboxStatusOverlay.classList.remove('hidden');
  els.sandboxStatusText.textContent = `AI 正在按「方向 ${dir.id}」构建《${ctx.lesson.title}》3D 交互代码…`;
  addAgentTrace('沙箱生成', `调用云端模型编写《${ctx.lesson.title}》Three.js 代码…`, 'info');

  try {
    const userPrompt = buildSandboxUserPrompt({
      lesson: ctx.lesson,
      coreConcept: ctx.coreConcept,
      gradeBand: ctx.gradeBand,
      direction: dir,
      customNote: appState.customRequirement
    });

    const res = await callChatApi({
      systemPrompt: SANDBOX_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
      temperature: 0.35
    });

    const html = extractHtmlFromResponse(res.content);
    if (!html.includes('<script')) {
      throw new Error('模型未返回有效 HTML 脚本结构');
    }
    loadHtmlIntoSandbox(html);
    addAgentTrace('沙箱渲染', '3D 沙箱代码已注入错误监听并开始渲染', 'ok');
  } catch (err) {
    addAgentTrace('沙箱异常', `实时生成失败(${err.message})，回退至太阳系 3D 兜底沙箱`, 'error');
    loadHtmlIntoSandbox(SOLAR_SYSTEM_SANDBOX_HTML);
  } finally {
    appState.isGeneratingSandbox = false;
    els.sandboxStatusOverlay.classList.add('hidden');
  }
}

function loadHtmlIntoSandbox(rawHtml) {
  appState.sandboxHtml = rawHtml;
  const instrumented = injectSandboxErrorBridge(rawHtml, appState.sandboxBuildId);
  els.sandboxFrame.srcdoc = instrumented;
}

function renderSandboxDeck(engine) {
  const isSolar = engine === 'solar_sandbox' || !appState.liveMode;
  els.controlDeck.innerHTML = `
    <div class="deck-group">
      <span class="deck-label">${isSolar ? '3D 沙箱控制台:' : 'AI 实时沙箱控制台:'}</span>
      <button type="button" id="sbResetBtn" class="btn small secondary">🔄 重置沙箱视角</button>
      ${appState.liveMode ? '<button type="button" id="sbRegenBtn" class="btn small primary">✨ 重新生成 3D 沙箱</button>' : ''}
      <button type="button" id="sbTestRepairBtn" class="btn small secondary" title="测试沙箱异常捕获与自动修复闭环">🛠️ 测试报错自愈</button>
    </div>
    <div class="deck-group">
      <span class="deck-label">自愈状态:</span>
      <span id="sbRepairBadge" class="mini-badge">已挂载异常捕获桥（最多自动修复 2 次）</span>
    </div>`;

  document.getElementById('sbResetBtn').addEventListener('click', () => {
    sendSandboxControl({ reset: true });
  });

  const regenBtn = document.getElementById('sbRegenBtn');
  if (regenBtn) {
    regenBtn.addEventListener('click', () => {
      const ctx = getCurrentContext();
      const dir = getSelectedDirection();
      if (dir) generateLiveSandboxHtml(dir, ctx);
    });
  }

  document.getElementById('sbTestRepairBtn').addEventListener('click', () => {
    const brokenHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/></head><body><script>throw new ReferenceError("模拟测试异常: undefinedMesh is not defined");</script></body></html>`;
    appState.sandboxRepairAttempts = 0;
    appState.sandboxBuildId = `repair-test-${Date.now()}`;
    addAgentTrace('故障注入', '已向沙箱注入模拟脚本错误，等待 postMessage 回传…', 'error');
    loadHtmlIntoSandbox(brokenHtml);
  });
}

function sendSandboxControl(command) {
  if (els.sandboxFrame && els.sandboxFrame.contentWindow) {
    els.sandboxFrame.contentWindow.postMessage({ type: 'SANDBOX_CONTROL', command }, '*');
  }
}

window.addEventListener('message', async (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'SANDBOX_READY') {
    if (msg.buildId === appState.sandboxBuildId) {
      addAgentTrace('沙箱校验', '检测到 WebGL <canvas> 渲染正常，无运行错误', 'ok');
    }
    return;
  }

  if (msg.type === 'SANDBOX_TELEMETRY' && msg.record) {
    appendExperimentRecord(msg.record);
    return;
  }

  if (msg.type === 'SANDBOX_ERROR') {
    if (msg.buildId && msg.buildId !== appState.sandboxBuildId) return;
    const errDesc = msg.message || '未知沙箱运行时错误';
    addAgentTrace('沙箱捕获报错', errDesc, 'error');

    if (appState.sandboxRepairAttempts >= 2) {
      addAgentTrace('自愈终止', '已达到最大自动修复次数(2次)，请切换到演示兜底或重新生成', 'error');
      const badge = document.getElementById('sbRepairBadge');
      if (badge) badge.textContent = '⚠️ 已达到 2 次修复上限';
      return;
    }

    appState.sandboxRepairAttempts += 1;
    const attemptNo = appState.sandboxRepairAttempts;
    const badge = document.getElementById('sbRepairBadge');
    if (badge) badge.textContent = `🔧 正在执行第 ${attemptNo}/2 次自动修复…`;

    if (appState.liveMode) {
      els.sandboxStatusOverlay.classList.remove('hidden');
      els.sandboxStatusText.textContent = `捕获到沙箱报错，Agent 正在执行第 ${attemptNo}/2 次自动修复重写…`;
      try {
        const res = await callChatApi({
          systemPrompt: SANDBOX_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: buildRepairPrompt(appState.sandboxHtml, msg) }],
          temperature: 0.25
        });
        const fixedHtml = extractHtmlFromResponse(res.content);
        if (fixedHtml.includes('<script')) {
          appState.sandboxBuildId = `build-fixed-${Date.now()}`;
          loadHtmlIntoSandbox(fixedHtml);
          addAgentTrace('自愈成功', `第 ${attemptNo} 次自动修复重写完成并重新渲染`, 'ok');
          if (badge) badge.textContent = `✅ 第 ${attemptNo} 次自动修复完成`;
        }
      } catch (err) {
        addAgentTrace('修复失败', `第 ${attemptNo} 次修复请求失败: ${err.message}，回退太阳系演示仪`, 'error');
        appState.sandboxBuildId = `fallback-${Date.now()}`;
        loadHtmlIntoSandbox(SOLAR_SYSTEM_SANDBOX_HTML);
      } finally {
        els.sandboxStatusOverlay.classList.add('hidden');
      }
    } else {
      addAgentTrace('自愈兜底', `演示模式下捕获报错，自动修复恢复为可用 3D 示范沙箱（第 ${attemptNo} 次）`, 'ok');
      appState.sandboxBuildId = `demo-fixed-${Date.now()}`;
      loadHtmlIntoSandbox(SOLAR_SYSTEM_SANDBOX_HTML);
      if (badge) badge.textContent = `✅ 已捕获报错并自愈恢复（第 ${attemptNo}/2 次）`;
    }
  }
});

// ==================== AI 课堂实验助教与 control_3d_scene ====================
function initCopilotGreeting(ctx, dir, engine) {
  appState.chatMessages = [];
  els.chatHistory.innerHTML = '';

  const quickByEngine = {
    pendulum: [
      '把摆长调到 20cm 并开始 15 秒实验',
      '把摆锤改成重摆锤并对比',
      '切换到月球重力环境看看变化',
      '帮我把摆长调到 25cm 校准秒摆'
    ],
    circuit: [
      '演示正负极短路并说明危害',
      '把电源换成 2 节电池观察亮度',
      '断开开关并记录当前现象',
      '模拟连接点接触不良故障'
    ],
    earth: [
      '把地球剖开 90 度并讲解地幔',
      '高亮最中心的内核并记入表格',
      '把剖切角调到 150 度高亮地壳',
      '暂停自转方便全班观察'
    ],
    solar_sandbox: [
      '聚焦火星并把公转速度调到 2 倍',
      '看看土星光环特点',
      '暂停公转方便学生观察轨道',
      '重置太阳系全景'
    ],
    ai_sandbox: [
      '重置 3D 实验台视角',
      '给我 3 个围绕本课的课堂提问'
    ]
  };

  const prompts = quickByEngine[engine] || quickByEngine.ai_sandbox;
  els.quickPromptsBar.innerHTML = prompts
    .map((p) => `<button type="button" class="prompt-pill">${escapeHtml(p)}</button>`)
    .join('');

  appendChatMessage('assistant',
    `你好！已为《${ctx.lesson.title}》挂载「${dir.engineLabel}」。你可以直接用自然语言指挥 3D 实验台（例如点击下方快捷指令），我会同步驱动参数变化并协助记录实验表。`
  );
}

function appendChatMessage(role, content, toolBadge = '') {
  appState.chatMessages.push({ role, content, toolBadge });
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.innerHTML = `<div>${escapeHtml(content)}</div>${toolBadge ? `<div class="tool-call-badge">⚙️ ${escapeHtml(toolBadge)}</div>` : ''}`;
  els.chatHistory.appendChild(div);
  els.chatHistory.scrollTop = els.chatHistory.scrollHeight;
}

function executeControl3dScene(control) {
  if (!control || typeof control !== 'object') return '';
  const engine = appState.activeEngine;

  if ((engine === 'pendulum' || engine === 'circuit' || engine === 'earth') && appState.activeScene) {
    appState.activeScene.applyControl(control);
    if (engine === 'pendulum') renderPendulumDeck();
    if (engine === 'circuit') renderCircuitDeck();
    if (engine === 'earth') renderEarthDeck();
    return `control_3d_scene(${JSON.stringify(control)})`;
  }

  sendSandboxControl(control);
  return `control_3d_scene -> sandbox(${JSON.stringify(control)})`;
}

function parseDemoCopilotCommand(text) {
  const t = String(text || '').trim();
  const engine = appState.activeEngine;

  if (engine === 'pendulum') {
    const cmd = {};
    const lenMatch = /(\d{1,3})\s*(?:cm|厘米)/i.exec(t);
    if (lenMatch) cmd.lengthCm = Number(lenMatch[1]);
    if (/轻/.test(t)) cmd.mass = 'light';
    else if (/重/.test(t)) cmd.mass = 'heavy';
    else if (/中/.test(t)) cmd.mass = 'medium';
    if (/月球/.test(t)) cmd.gravity = 'moon';
    else if (/地球/.test(t)) cmd.gravity = 'earth';
    if (/2\s*倍|两倍|加快/.test(t)) cmd.speed = 2;
    if (/1\s*倍|正常速度/.test(t)) cmd.speed = 1;
    if (/开始.*计时|开始.*实验|15\s*秒|测一下/.test(t)) cmd.startTimer = true;
    if (/记|保存|填入/.test(t) && !cmd.startTimer) cmd.record = true;
    if (/重置/.test(t)) cmd.reset = true;

    if (Object.keys(cmd).length > 0) {
      const nextPeriod = cmd.lengthCm || appState.activeScene.getState().lengthCm;
      const g = cmd.gravity || appState.activeScene.getState().gravity;
      const tSec = computePendulumPeriod(nextPeriod, g);
      return {
        reply: `已执行参数调节：${cmd.lengthCm ? `摆长 ${cmd.lengthCm}cm、` : ''}${cmd.gravity === 'moon' ? '切换至月球重力、' : ''}${cmd.mass ? `摆锤改为${cmd.mass === 'heavy' ? '重' : cmd.mass === 'light' ? '轻' : '中'}摆锤、` : ''}${cmd.startTimer ? '已开启 15 秒标准计时（结束后将自动写入实验表）' : `理论周期约 ${tSec.toFixed(2)} 秒`}。`,
        control: cmd
      };
    }
    return {
      reply: '在探究“摆的快慢”时，记得遵循控制变量法哦！试试对我说“把摆长调到 20cm 并开始 15 秒实验”或“把摆锤改成重摆锤”。',
      control: null
    };
  }

  if (engine === 'circuit') {
    const cmd = {};
    if (/短路/.test(t)) cmd.mode = 'short';
    else if (/断开|切断|打开开关/.test(t)) cmd.mode = 'open';
    else if (/故障|接触不良|松/.test(t)) cmd.mode = 'fault';
    else if (/正常|通路|点亮|闭合/.test(t)) cmd.mode = 'closed';
    if (/2\s*节|两节/.test(t)) cmd.batteries = 2;
    else if (/1\s*节|一节/.test(t)) cmd.batteries = 1;
    if (/记|保存/.test(t)) cmd.record = true;
    if (/重置/.test(t)) cmd.reset = true;

    if (Object.keys(cmd).length > 0) {
      const warn = cmd.mode === 'short' ? '注意看电池旁闪烁的红色警示光环：短路时电流不经灯泡直接从正极流回负极，极易损坏电池甚至引发火灾！' : '观察钨丝亮度变化与蓝色电子粒子流动状态，可以引导同学说说为什么必须形成闭合回路。';
      return { reply: `已为你切换电路状态。${warn}`, control: cmd };
    }
    return { reply: '你可以直接点击 3D 舞台中的红色手柄开关，或告诉我“演示电池短路”、“换成 2 节电池”。', control: null };
  }

  if (engine === 'earth') {
    const cmd = {};
    const angMatch = /(\d{1,3})\s*(?:度|°)/.exec(t);
    if (angMatch) cmd.cutAngle = Number(angMatch[1]);
    if (/地壳/.test(t)) cmd.highlightLayer = 'crust';
    else if (/地幔/.test(t)) cmd.highlightLayer = 'mantle';
    else if (/外核/.test(t)) cmd.highlightLayer = 'outer_core';
    else if (/内核/.test(t)) cmd.highlightLayer = 'inner_core';
    else if (/整体|取消高亮/.test(t)) cmd.highlightLayer = 'none';
    if (/暂停|停止自转/.test(t)) cmd.autoRotate = false;
    else if (/开始自转|恢复自转/.test(t)) cmd.autoRotate = true;
    if (/记|保存/.test(t)) cmd.record = true;
    if (/重置/.test(t)) cmd.reset = true;

    if (Object.keys(cmd).length > 0) {
      const info = cmd.highlightLayer ? EARTH_LAYERS_INFO[cmd.highlightLayer] : null;
      const extra = info ? `【${info.name}】${info.thickness}，${info.stateDesc}。${info.tip}` : '已更新地球剖切视角，截面采用实心分层封口方便全班观察。';
      return { reply: extra, control: cmd };
    }
    return { reply: '你可以让我“把地球剖开 90 度并讲解地幔”或“高亮最中心的内核”。', control: null };
  }

  // 沙箱模式
  const cmd = {};
  const planetMap = [
    ['太阳', 'sun'], ['水星', 'mercury'], ['金星', 'venus'], ['地球', 'earth'],
    ['火星', 'mars'], ['木星', 'jupiter'], ['土星', 'saturn'], ['天王星', 'uranus'], ['海王星', 'neptune']
  ];
  for (const [zh, key] of planetMap) {
    if (t.includes(zh)) cmd.focusPlanet = key;
  }
  const spdMatch = /(\d(?:\.\d)?)\s*倍/.exec(t);
  if (spdMatch) cmd.speed = Number(spdMatch[1]);
  if (/暂停/.test(t)) cmd.paused = true;
  if (/继续|播放/.test(t)) cmd.paused = false;
  if (/重置/.test(t)) cmd.reset = true;

  if (Object.keys(cmd).length > 0) {
    return { reply: '已向 3D 沙箱发送实时控制指令，请观察左侧天体轨道与科普卡同步更新。', control: cmd };
  }
  return { reply: '已收到课堂提问建议：可以请同学先猜想变量改变后的现象，再在 3D 舞台实测对比并记录表格。', control: null };
}

async function handleCopilotSend(userText) {
  const text = String(userText || '').trim();
  if (!text) return;

  appendChatMessage('user', text);
  els.chatInput.value = '';
  els.sendChatBtn.disabled = true;

  const ctx = getCurrentContext();
  const curState = appState.activeScene ? appState.activeScene.getState() : { engine: appState.activeEngine };

  if (!appState.liveMode) {
    const parsed = parseDemoCopilotCommand(text);
    let badge = '';
    if (parsed.control) {
      badge = executeControl3dScene(parsed.control);
      addAgentTrace('工具操控', badge, 'ok');
    } else {
      addAgentTrace('助教答疑', '演示助教已回复课堂教学引导', 'info');
    }
    appendChatMessage('assistant', parsed.reply, badge);
    els.sendChatBtn.disabled = false;
    return;
  }

  try {
    const sys = `你是小学科学课堂 AI 实验助教，能用简明口语向小学生和师范生解释科学现象，并通过 JSON 返回 control_3d_scene 参数直接操控 3D 实验台。
当前课题：《${ctx.lesson.title}》（2022 课标核心概念 ${ctx.coreConcept.id}. ${ctx.coreConcept.name}）
当前引擎：${appState.activeEngine}
当前 3D 状态：${JSON.stringify(curState)}

请严格返回合法 JSON：
{
  "reply": "给师生的口语化回复（不超过120字）",
  "control": null 或 参数对象
}
其中不同引擎可用的 control 参数 schema：
- pendulum: { lengthCm?: 15..60, mass?: "light"|"medium"|"heavy", gravity?: "earth"|"moon", speed?: 1|2, startTimer?: boolean, record?: boolean, reset?: boolean }
- circuit: { mode?: "closed"|"open"|"short"|"fault", batteries?: 1|2, showFlow?: boolean, record?: boolean, reset?: boolean }
- earth: { cutAngle?: 0..180, highlightLayer?: "none"|"crust"|"mantle"|"outer_core"|"inner_core", autoRotate?: boolean, record?: boolean, reset?: boolean }
- solar_sandbox / ai_sandbox: { speed?: 0..4, paused?: boolean, focusPlanet?: "sun"|"mercury"|"venus"|"earth"|"mars"|"jupiter"|"saturn"|"uranus"|"neptune", reset?: boolean }`;

    const res = await callChatApi({
      systemPrompt: sys,
      messages: [{ role: 'user', content: text }],
      responseFormat: 'json',
      temperature: 0.3
    });

    const parsed = JSON.parse(extractJsonBlock(res.content));
    let badge = '';
    if (parsed?.control && typeof parsed.control === 'object') {
      badge = executeControl3dScene(parsed.control);
      addAgentTrace('AI 控台', badge, 'ok');
    }
    appendChatMessage('assistant', parsed?.reply || '已处理你的实验指令。', badge);
  } catch (err) {
    addAgentTrace('助教降级', `实时助教报错(${err.message})，改用本地规则引擎`, 'error');
    const fallback = parseDemoCopilotCommand(text);
    const badge = fallback.control ? executeControl3dScene(fallback.control) : '';
    appendChatMessage('assistant', fallback.reply, badge);
  } finally {
    els.sendChatBtn.disabled = false;
  }
}

// ==================== 实验记录表与规律归纳 ====================
function appendExperimentRecord(row) {
  appState.records.push({
    condition: row.condition || '-',
    observation: row.observation || '-',
    conclusion: row.conclusion || '-'
  });
  renderRecordsTable();
  addAgentTrace('数据记录', `实验表新增第 ${appState.records.length} 条实测记录`, 'ok');
}

function renderRecordsTable() {
  if (appState.records.length === 0) {
    els.recordsTbody.innerHTML = `<tr class="empty-row"><td colspan="4">暂无实验记录，请调整参数开始实验或点击「记入实验表」。</td></tr>`;
    return;
  }
  els.recordsTbody.innerHTML = appState.records.map((r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(r.condition)}</td>
      <td>${escapeHtml(r.observation)}</td>
      <td>${escapeHtml(r.conclusion)}</td>
    </tr>`).join('');
}

async function summarizeExperimentRecords() {
  const ctx = getCurrentContext();
  if (appState.records.length === 0) {
    if (appState.activeScene && typeof appState.activeScene.recordCurrent === 'function') {
      appState.activeScene.recordCurrent('自动补录');
    } else {
      appendExperimentRecord({
        condition: `《${ctx.lesson.title}》基础观测状态`,
        observation: '已完成 3D 教具多角度空间观察',
        conclusion: ctx.lesson.summary
      });
    }
  }

  els.summarizeBtn.disabled = true;
  els.summarizeBtn.textContent = '⏳ 正在归纳…';
  els.summaryPanel.classList.remove('hidden');

  if (appState.liveMode) {
    try {
      const tableText = appState.records
        .map((r, idx) => `${idx + 1}. 条件：${r.condition} | 现象：${r.observation} | 结论：${r.conclusion}`)
        .join('\n');
      const res = await callChatApi({
        systemPrompt: '你是小学科学特级教师教研顾问，请根据真实实验记录表生成简洁的实证结论与 2 个适合全班讨论的启发式提问（共不超过 180 字）。',
        messages: [{
          role: 'user',
          content: `课题：《${ctx.lesson.title}》\n课标核心概念：${ctx.coreConcept.id}. ${ctx.coreConcept.name}\n学段目标：${ctx.gradeBand.goal}\n实验记录表：\n${tableText}`
        }],
        temperature: 0.4
      });
      appState.summaryText = res.content.trim();
      els.summaryContent.textContent = appState.summaryText;
      addAgentTrace('规律归纳', 'AI 已依据实测记录生成实证结论与课堂追问', 'ok');
      els.summarizeBtn.disabled = false;
      els.summarizeBtn.textContent = '✨ AI 引导全班总结规律';
      return;
    } catch (err) {
      addAgentTrace('归纳降级', `实时归纳失败(${err.message})，使用本地实证模板`, 'error');
    }
  }

  // 本地高精准实证归纳
  const count = appState.records.length;
  let localSummary = '';
  if (appState.activeEngine === 'pendulum') {
    localSummary = `📊 基于已采集的 ${count} 组单摆数据：\n1. 实证规律：同一单摆在相同条件下具有等时性；摆绳越短，摆动周期越小（15 秒内摆动次数越多）；改变摆锤轻重几乎不改变摆动快慢。\n2. 启发追问：① 对比“轻/中/重”三组数据，如果只看结论你发现了什么反直觉现象？② 为什么把单摆带到月球上会明显变慢？`;
  } else if (appState.activeEngine === 'circuit') {
    localSummary = `📊 基于已采集的 ${count} 组电路状态数据：\n1. 实证规律：只有电流从电源正极出发、经开关与用电器回到负极形成完整闭合回路时，小灯泡才会发光；串联 2 节电池电压翻倍，灯泡更亮；正负极直接相连会造成危险短路。\n2. 启发追问：① 遇到灯泡不亮时，我们应该按什么顺序排查故障？② 为什么实验课绝对禁止用真导线直接短接电池？`;
  } else if (appState.activeEngine === 'earth') {
    localSummary = `📊 基于已采集的 ${count} 组地球剖切观察记录：\n1. 实证规律：地球内部自外向内分为地壳、地幔、外核、内核四个同心圈层；地壳最薄，地幔体积最大且是岩浆主要源头，越往地心温度与压强越高。\n2. 启发追问：① 如果把地球比作煮鸡蛋，这个比喻哪里准确、哪里又不够准确？`;
  } else {
    localSummary = `📊 基于已采集的 ${count} 组《${ctx.lesson.title}》观察记录：\n1. 课标实证结论：紧扣「${ctx.coreConcept.name}」与「${ctx.lesson.crossConcept}」，通过对比条件变化确认了关键科学因果关系。\n2. 启发追问：① 在实验中我们只改变了哪个条件、保持了哪些条件不变？② 这一规律在日常生活中还有哪些应用？`;
  }

  appState.summaryText = localSummary;
  els.summaryContent.innerHTML = escapeHtml(localSummary).replace(/\n/g, '<br>');
  addAgentTrace('规律归纳', `已依据 ${count} 组实验记录生成课标实证结论`, 'ok');
  els.summarizeBtn.disabled = false;
  els.summarizeBtn.textContent = '✨ AI 引导全班总结规律';
}

function downloadLessonMarkdown() {
  const ctx = getCurrentContext();
  const dir = getSelectedDirection();
  const md = buildLessonMarkdown({
    lesson: ctx.lesson,
    volume: ctx.volume,
    unit: ctx.unit,
    edition: ctx.edition,
    coreConcept: ctx.coreConcept,
    gradeBand: ctx.gradeBand,
    direction: dir,
    customNote: appState.customRequirement,
    records: appState.records,
    summaryText: appState.summaryText,
    chatMessages: appState.chatMessages,
    agentLogs: appState.agentLogs
  });

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `智绘科探3D_${ctx.lesson.title}_教案与实验记录.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  addAgentTrace('导出教案', '已导出 Markdown 教案与实验记录', 'ok');
}

// ==================== 事件绑定与初始化 ====================
function bindEvents() {
  els.stepBtns.forEach((btn) => {
    btn.addEventListener('click', () => goToStep(Number(btn.dataset.stepBtn)));
  });

  els.modeToggleBtn.addEventListener('click', () => {
    if (!appState.liveMode) {
      const hasAnyKey = Boolean(appState.apiConfig.apiKey || (appState.apiConfig.provider === 'gemini' && appState.hasEnvGeminiKey));
      if (!hasAnyKey) {
        openApiModal();
        return;
      }
    }
    appState.liveMode = !appState.liveMode;
    updateModeUI();
    addAgentTrace('模式切换', appState.liveMode ? '已切换至实时大模型模式' : '已切换至演示兜底模式', 'info');
  });

  els.whiteboardBtn.addEventListener('click', async () => {
    const active = els.appShell.classList.toggle('whiteboard-mode');
    els.whiteboardBtn.textContent = active ? '🖥️ 退出白板全屏' : '🖥️ 教室白板全屏';
    try {
      if (active && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (!active && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // 无用户全屏权限时仅使用页面级大屏适配模式
    }
  });

  els.exportMdBtn.addEventListener('click', downloadLessonMarkdown);

  // 步骤一交互
  els.editionSelect.addEventListener('change', () => {
    appState.editionId = els.editionSelect.value;
    renderUnitsAndLessons();
  });

  els.conceptFilterSelect.addEventListener('change', () => {
    appState.conceptFilter = els.conceptFilterSelect.value;
    appState.customLessonEntry = null;
    renderUnitsAndLessons();
  });

  els.volumePills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-vol-id]');
    if (!btn) return;
    appState.customLessonEntry = null;
    appState.conceptFilter = 'all';
    els.conceptFilterSelect.value = 'all';
    appState.volumeId = btn.dataset.volId;
    const vol = getVolumeById(appState.volumeId);
    appState.unitId = vol.units[0].id;
    appState.lessonId = vol.units[0].lessons[0].id;
    renderVolumePills();
    renderUnitsAndLessons();
  });

  els.unitTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-unit-id]');
    if (!btn) return;
    appState.customLessonEntry = null;
    appState.unitId = btn.dataset.unitId;
    const vol = getVolumeById(appState.volumeId);
    const unit = vol.units.find((u) => u.id === appState.unitId);
    if (unit && unit.lessons[0]) appState.lessonId = unit.lessons[0].id;
    renderUnitsAndLessons();
  });

  els.lessonGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lesson-id]');
    if (!btn) return;
    appState.customLessonEntry = null;
    appState.lessonId = btn.dataset.lessonId;
    const loc = getLessonLocationById(appState.lessonId);
    appState.volumeId = loc.volume.id;
    appState.unitId = loc.unit.id;
    renderVolumePills();
    renderUnitsAndLessons();
  });

  document.querySelectorAll('[data-quick-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.customLessonEntry = null;
      appState.conceptFilter = 'all';
      els.conceptFilterSelect.value = 'all';
      appState.lessonId = btn.dataset.quickLesson;
      const loc = getLessonLocationById(appState.lessonId);
      appState.volumeId = loc.volume.id;
      appState.unitId = loc.unit.id;
      renderVolumePills();
      renderUnitsAndLessons();
    });
  });

  els.applyCustomTopicBtn.addEventListener('click', () => {
    const topic = els.customTopicInput.value.trim();
    if (!topic) return;
    appState.customLessonEntry = createCustomLesson(
      topic,
      Number(els.customConceptSelect.value),
      els.customBandSelect.value
    );
    renderVolumePills();
    renderCurriculumInspector();
    addAgentTrace('自定义课题', `已设定自主课题：${topic}`, 'info');
  });

  els.generateDirectionsBtn.addEventListener('click', generateDirectionsAndGoStep2);

  // 步骤二交互
  els.regenDirectionsBtn.addEventListener('click', generateDirectionsAndGoStep2);
  els.directionCardsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-dir-id]');
    if (!card) return;
    appState.selectedDirectionId = card.dataset.dirId;
    renderStep2();
  });
  els.backToStep1Btn.addEventListener('click', () => goToStep(1));
  els.buildLabBtn.addEventListener('click', buildAndEnterLab);

  // 步骤三交互
  els.resetCameraBtn.addEventListener('click', () => {
    if (appState.activeScene && typeof appState.activeScene.resetCamera === 'function') {
      appState.activeScene.resetCamera();
    } else {
      sendSandboxControl({ reset: true });
    }
  });
  els.backToStep2Btn.addEventListener('click', () => goToStep(2));

  els.quickPromptsBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.prompt-pill');
    if (btn) handleCopilotSend(btn.textContent);
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleCopilotSend(els.chatInput.value);
  });

  els.clearRecordsBtn.addEventListener('click', () => {
    appState.records = [];
    appState.summaryText = '';
    els.summaryPanel.classList.add('hidden');
    renderRecordsTable();
  });
  els.summarizeBtn.addEventListener('click', summarizeExperimentRecords);

  // API 模态框交互
  els.openSettingsBtn.addEventListener('click', openApiModal);
  els.closeApiModalBtn.addEventListener('click', closeApiModal);
  els.apiModal.addEventListener('click', (e) => {
    if (e.target === els.apiModal) closeApiModal();
  });

  els.providerSelect.addEventListener('change', syncModalProviderFields);
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = COMPAT_PRESETS[btn.dataset.preset];
      if (!p) return;
      els.baseUrlInput.value = p.baseUrl;
      els.modelInput.value = p.model;
    });
  });

  els.testConnBtn.addEventListener('click', testApiConnection);
  els.saveApiBtn.addEventListener('click', () => {
    const nextCfg = readModalApiConfig();
    saveApiConfig(nextCfg);
    appState.liveMode = true;
    updateModeUI();
    closeApiModal();
    addAgentTrace('API 配置', `已保存 ${nextCfg.provider} (${nextCfg.model}) 并启用实时 AI 模式`, 'ok');
  });
}

function readModalApiConfig() {
  return {
    provider: els.providerSelect.value === 'openai_compat' ? 'openai_compat' : 'gemini',
    baseUrl: els.baseUrlInput.value.trim(),
    model: els.modelInput.value.trim() || 'gemini-2.5-flash',
    apiKey: els.apiKeyInput.value.trim()
  };
}

function syncModalProviderFields() {
  const isCompat = els.providerSelect.value === 'openai_compat';
  els.compatPresetsRow.classList.toggle('hidden', !isCompat);
  els.baseUrlRow.classList.toggle('hidden', !isCompat);
  if (!isCompat && (!els.modelInput.value.trim() || els.modelInput.value.includes('deepseek') || els.modelInput.value.includes('qwen') || els.modelInput.value.includes('doubao'))) {
    els.modelInput.value = 'gemini-2.5-flash';
  }
}

function openApiModal() {
  const cfg = appState.apiConfig;
  els.providerSelect.value = cfg.provider;
  els.baseUrlInput.value = cfg.baseUrl;
  els.modelInput.value = cfg.model || 'gemini-2.5-flash';
  els.apiKeyInput.value = cfg.apiKey || '';
  els.testConnStatus.classList.add('hidden');
  syncModalProviderFields();
  els.apiModal.classList.remove('hidden');
}

function closeApiModal() {
  els.apiModal.classList.add('hidden');
}

async function testApiConnection() {
  const tempCfg = readModalApiConfig();
  const prevCfg = appState.apiConfig;
  appState.apiConfig = tempCfg;

  els.testConnBtn.disabled = true;
  els.testConnStatus.className = 'test-status';
  els.testConnStatus.textContent = '正在测试与大模型接口的连通性…';
  els.testConnStatus.classList.remove('hidden');

  try {
    const res = await callChatApi({
      messages: [{ role: 'user', content: '请回复“连接正常”四字。' }],
      temperature: 0
    });
    els.testConnStatus.className = 'test-status ok';
    els.testConnStatus.textContent = `✅ 连接成功！模型(${res.model}) 回复：${res.content.slice(0, 60)}`;
  } catch (err) {
    els.testConnStatus.className = 'test-status err';
    els.testConnStatus.textContent = `❌ 连接失败：${err.message}`;
  } finally {
    appState.apiConfig = prevCfg;
    els.testConnBtn.disabled = false;
  }
}

function init() {
  initStep1Selectors();
  renderVolumePills();
  renderUnitsAndLessons();
  updateModeUI();
  bindEvents();
  fetchConfigStatus();
  addAgentTrace('系统启动', '智绘科探 3D 就绪，已加载 2022 新课标 1–6 年级知识库', 'ok');
}

init();
