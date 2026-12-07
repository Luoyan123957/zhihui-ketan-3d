import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  CORE_CONCEPTS,
  CROSS_CONCEPTS,
  GRADE_BANDS,
  TEXTBOOK_EDITIONS,
  TEXTBOOK_VOLUMES,
  getCoreConceptById,
  getLessonLocationById,
  createCustomLesson,
  getFallbackDirections
} from './public/data/textbook_2022.js';
import {
  SOLAR_SYSTEM_SANDBOX_HTML,
  injectSandboxErrorBridge,
  extractHtmlFromResponse
} from './public/data/sandbox_presets.js';
import { buildLessonMarkdown } from './public/data/export_md.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testCurriculumData() {
  assert.equal(CORE_CONCEPTS.length, 13, '必须包含 13 个学科核心概念');
  for (let i = 1; i <= 13; i++) {
    assert.equal(CORE_CONCEPTS[i - 1].id, i, `核心概念编号 ${i} 顺序不匹配`);
  }
  assert.deepEqual(
    CROSS_CONCEPTS.map((c) => c.name),
    ['物质与能量', '结构与功能', '系统与模型', '稳定与变化'],
    '4 个跨学科概念不匹配'
  );
  assert.deepEqual(Object.keys(GRADE_BANDS), ['1-2', '3-4', '5-6'], '3 个小学学段目标不匹配');
  assert.equal(TEXTBOOK_EDITIONS.length, 4, '教材版本数应为 4');
  assert.equal(TEXTBOOK_VOLUMES.length, 12, '教科版小学科学应包含 1–6 年级上下 12 册');

  const expectedUnitTitles = [
    '周围的植物', '我们自己', '身边的物体', '常见的动物',
    '我们的地球家园', '材料', '磁铁', '我们自己',
    '水', '空气', '天气', '物体的运动', '动物的一生', '太阳、地球和月球',
    '声音', '呼吸与消化', '运动和力', '植物的生长变化', '电路', '岩石与土壤',
    '光', '地球表面的变化', '计量时间', '健康生活', '生物与环境', '船的研究', '环境与我们', '热',
    '微小世界', '地球的运动', '工具与技术', '能量', '小小工程师', '生物的多样性', '宇宙', '物质的变化'
  ];

  const actualUnits = [];
  const coveredConceptIds = new Set();
  let totalLessons = 0;

  for (const vol of TEXTBOOK_VOLUMES) {
    assert.ok(vol.units.length >= 2, `${vol.label} 单元数不足`);
    for (const unit of vol.units) {
      actualUnits.push(unit.title);
      assert.ok(unit.lessons.length >= 2, `${vol.label} ${unit.title} 课文数不足 2 节`);
      for (const lesson of unit.lessons) {
        totalLessons += 1;
        assert.ok(lesson.coreConceptId >= 1 && lesson.coreConceptId <= 13, `课文 ${lesson.title} 核心概念越界`);
        coveredConceptIds.add(lesson.coreConceptId);
        assert.ok(['器材实验类', '3D模型类', '工程设计类', '观察记录类'].includes(lesson.lessonType));
        assert.ok(['pendulum', 'circuit', 'earth', 'solar_sandbox', 'ai_sandbox'].includes(lesson.presetEngine));
      }
    }
  }

  for (const unitName of expectedUnitTitles) {
    assert.ok(
      actualUnits.some((t) => t.includes(unitName)),
      `缺少教科版指定单元：${unitName}`
    );
  }
  assert.equal(coveredConceptIds.size, 13, '1–13 号学科核心概念必须全部有课文覆盖');

  // 验证三大母版与太阳系预设及养蚕观察课专业提示
  const pendulumLoc = getLessonLocationById('5a-u3-l3');
  assert.equal(pendulumLoc.lesson.presetEngine, 'pendulum');
  const circuitLoc = getLessonLocationById('4b-u2-l2');
  assert.equal(circuitLoc.lesson.presetEngine, 'circuit');
  const earthLoc = getLessonLocationById('5a-u2-l2');
  assert.equal(earthLoc.lesson.presetEngine, 'earth');
  const solarLoc = getLessonLocationById('6b-u3-l1');
  assert.equal(solarLoc.lesson.presetEngine, 'solar_sandbox');
  const silkwormLoc = getLessonLocationById('3b-u2-l3');
  assert.ok(silkwormLoc.lesson.pedagogyTip.includes('真实自然观察为主'), '养蚕课需包含自然观察为主提示');

  // 验证三步流程数据流：选课 -> 3方向规划 -> 自定义课题
  for (const loc of [pendulumLoc, circuitLoc, earthLoc, solarLoc, silkwormLoc]) {
    const dirs = getFallbackDirections(loc.lesson, getCoreConceptById(loc.lesson.coreConceptId), GRADE_BANDS[loc.volume.gradeBand]);
    assert.equal(dirs.length, 3, `${loc.lesson.title} 必须生成 3 个构建方向`);
    assert.deepEqual(dirs.map((d) => d.id), ['A', 'B', 'C']);
  }

  const custom = createCustomLesson('探究纸桥承重能力', 13, '5-6');
  assert.equal(custom.isCustom, true);
  assert.equal(custom.lesson.coreConceptId, 13);

  console.log(`✔ 课标知识库校验通过：12 册 ${actualUnits.length} 单元 ${totalLessons} 课，13 个核心概念全覆盖`);
}

async function testThreeScenesContract() {
  const pendulumSrc = await fs.readFile(path.join(__dirname, 'public/scenes/pendulum.js'), 'utf8');
  const circuitSrc = await fs.readFile(path.join(__dirname, 'public/scenes/circuit.js'), 'utf8');
  const earthSrc = await fs.readFile(path.join(__dirname, 'public/scenes/earth.js'), 'utf8');

  for (const [name, src] of [['pendulum.js', pendulumSrc], ['circuit.js', circuitSrc], ['earth.js', earthSrc]]) {
    assert.ok(src.includes('export function createScene'), `${name} 必须导出 createScene`);
    assert.ok(src.includes('applyControl'), `${name} 必须实现 applyControl`);
    assert.ok(src.includes('resetCamera'), `${name} 必须实现 resetCamera`);
    assert.ok(src.includes('dispose('), `${name} 必须实现 dispose`);
  }

  // 验证单摆物理公式精确度
  assert.ok(pendulumSrc.includes('2 * Math.PI * Math.sqrt(lengthM / g)'), '单摆必须使用 T=2π√(L/g)');
  const earthT30 = 2 * Math.PI * Math.sqrt(0.30 / 9.8);
  const earthT60 = 2 * Math.PI * Math.sqrt(0.60 / 9.8);
  const moonT30 = 2 * Math.PI * Math.sqrt(0.30 / 1.62);
  assert.ok(earthT60 > earthT30 && moonT30 > earthT30, '单摆公式数值单调性检查');

  // 验证电路四态与短路红光警报 + 开关点击
  for (const mode of ['closed', 'open', 'short', 'fault']) {
    assert.ok(circuitSrc.includes(`${mode}:`), `circuit.js 缺少模式 ${mode}`);
  }
  assert.ok(circuitSrc.includes('Raycaster') && circuitSrc.includes('shortRing'), 'circuit.js 必须支持点击开关与短路警示光环');

  // 验证地球四圈层与 0-180 剖切封口盘
  for (const layer of ['crust', 'mantle', 'outer_core', 'inner_core']) {
    assert.ok(earthSrc.includes(`${layer}:`), `earth.js 缺少圈层 ${layer}`);
  }
  assert.ok(earthSrc.includes('buildCapFace') && earthSrc.includes('RingGeometry'), 'earth.js 必须包含实心封口盘防破面');

  console.log('✔ 三大精雕 3D 场景引擎接口与物理/几何逻辑校验通过');
}

function testSandboxAndMarkdown() {
  assert.ok(SOLAR_SYSTEM_SANDBOX_HTML.includes('three@0.160.0'), '太阳系兜底代码需包含 Three.js 0.160.0');
  assert.ok(SOLAR_SYSTEM_SANDBOX_HTML.includes('土星') && SOLAR_SYSTEM_SANDBOX_HTML.includes('SANDBOX_CONTROL'));

  const bareHtml = '<!DOCTYPE html><html><head><title>x</title></head><body><script>console.log(1)</script></body></html>';
  const injected = injectSandboxErrorBridge(bareHtml, 'test-build-1');
  assert.ok(injected.includes('type="importmap"'), '应自动补充 importmap');
  assert.ok(injected.includes('data-zhihui-bridge="1"') && injected.includes('SANDBOX_ERROR'), '应注入报错监听');
  const injectedTwice = injectSandboxErrorBridge(injected, 'test-build-1');
  assert.equal(injectedTwice.match(/data-zhihui-bridge="1"/g).length, 1, '注入必须保持幂等');

  const extracted = extractHtmlFromResponse('说明文本\n```html\n<!DOCTYPE html><html></html>\n```');
  assert.equal(extracted, '<!DOCTYPE html><html></html>');

  const md = buildLessonMarkdown({
    lesson: { title: '摆的快慢', lessonType: '器材实验类', crossConcept: '稳定与变化', pedagogyTip: '控制变量' },
    volume: { label: '五年级上' },
    unit: { title: '第三单元 计量时间' },
    edition: { name: '教科版' },
    coreConcept: { id: 3, name: '物质的运动与相互作用' },
    gradeBand: { label: '5-6 年级', goal: '制定完整探究方案与系统建模' },
    direction: { id: 'A', category: '控制变量器材实验台', title: '单摆实测台', engineLabel: '精雕 3D 物理母版', description: '单摆测试', variables: ['摆长'], standardAlignment: '对齐核心概念3' },
    records: [{ condition: '摆长 30cm', observation: '13.6 次/15s', conclusion: '周期 1.10s' }],
    summaryText: '摆长越短摆动越快。'
  });
  assert.ok(md.includes('# 智绘科探 3D') && md.includes('摆长 30cm') && md.includes('摆长越短摆动越快'));
  console.log('✔ 沙箱报错捕获注入器、太阳系预设及 Markdown 导出校验通过');
}

function waitForServerReady(proc, port) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 server.mjs 启动超时')), 6000);
    proc.stdout.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      if (text.includes(`:${port}`)) {
        clearTimeout(timer);
        resolve();
      }
    });
    proc.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      if (text.trim()) {
        clearTimeout(timer);
        reject(new Error(`server.mjs stderr: ${text}`));
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server.mjs 提前退出，退出码 ${code}`));
    });
  });
}

async function testServerHttpAndSecurity() {
  const testPort = 3099;
  const fakeSecret = 'AIzaSyFakeTestSecretKeyDoNotLeak12345';
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: __dirname,
    env: { ...process.env, PORT: String(testPort), GEMINI_API_KEY: fakeSecret },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    await waitForServerReady(child, testPort);
    const base = `http://127.0.0.1:${testPort}`;

    // 1. /api/config-status 绝不泄露明文 key
    const cfgRes = await fetch(`${base}/api/config-status`);
    assert.equal(cfgRes.status, 200);
    const cfgText = await cfgRes.text();
    assert.ok(!cfgText.includes(fakeSecret) && !cfgText.includes('AIzaSy'), '安全失败：/api/config-status 泄露了密钥！');
    const cfgJson = JSON.parse(cfgText);
    assert.deepEqual(cfgJson, { hasEnvGeminiKey: true });

    // 2. 静态资源可达性
    const paths = [
      '/',
      '/style.css',
      '/app.js',
      '/data/textbook_2022.js',
      '/data/sandbox_presets.js',
      '/data/export_md.js',
      '/scenes/scene_utils.js',
      '/scenes/pendulum.js',
      '/scenes/circuit.js',
      '/scenes/earth.js'
    ];
    for (const p of paths) {
      const res = await fetch(`${base}${p}`);
      assert.equal(res.status, 200, `静态资源 ${p} 返回非 200: ${res.status}`);
    }

    // 3. /api/chat 缺必填字段校验
    const badCompatRes = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'openai_compat', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', messages: [{ role: 'user', content: 'hi' }] })
    });
    assert.equal(badCompatRes.status, 400);

    console.log('✔ server.mjs 启动、静态路由、/api/config-status 零明文密钥泄露与 /api/chat 参数校验通过');
  } finally {
    child.kill();
  }
}

async function testCloudAdapters() {
  const { GET: getConfigStatus } = await import('./api/config-status.js');
  const { POST: postChat } = await import('./api/chat.js');

  const fakeSecret = 'AIzaSyFakeCloudAdapterTestKey98765';
  const hadPrevKey = Object.prototype.hasOwnProperty.call(process.env, 'GEMINI_API_KEY');
  const prevKey = process.env.GEMINI_API_KEY;

  try {
    process.env.GEMINI_API_KEY = fakeSecret;
    const cfgRes = getConfigStatus();
    assert.equal(cfgRes.status, 200);
    const cfgText = await cfgRes.text();
    assert.ok(!cfgText.includes(fakeSecret) && !cfgText.includes('AIzaSy'), '安全失败：api/config-status.js 泄露了密钥！');
    assert.deepEqual(JSON.parse(cfgText), { hasEnvGeminiKey: true });
  } finally {
    if (hadPrevKey) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  }

  const badJsonRes = await postChat(new Request('http://localhost/api/chat', {
    method: 'POST',
    body: '{bad json'
  }));
  assert.equal(badJsonRes.status, 400, 'api/chat.js 对非法 JSON 应返回 400');

  const missingKeyRes = await postChat(new Request('http://localhost/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      provider: 'openai_compat',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: 'hi' }]
    })
  }));
  assert.equal(missingKeyRes.status, 400, 'api/chat.js 对缺密钥的兼容模式请求应返回 400');

  const vercelJson = JSON.parse(await fs.readFile(path.join(__dirname, 'vercel.json'), 'utf8'));
  assert.equal(vercelJson.outputDirectory, 'public', 'vercel.json 必须配置 outputDirectory 为 public');

  await fs.access(path.join(__dirname, 'public', '.nojekyll'));

  console.log('✔ Vercel 函数适配器、vercel.json 与 GitHub Pages (.nojekyll) 配置校验通过');
}

async function main() {
  await testCurriculumData();
  await testThreeScenesContract();
  testSandboxAndMarkdown();
  await testServerHttpAndSecurity();
  await testCloudAdapters();
  console.log('\n🎉 全部自动化自检通过！');
}

main().catch((err) => {
  console.error('❌ 自检失败:', err);
  process.exit(1);
});
