import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  CORE_CONCEPTS,
  CROSS_CONCEPTS,
  GRADE_BANDS,
  TEXTBOOK_EDITION,
  TEXTBOOK_VOLUMES,
  getCoreConceptById,
  getLessonLocationById,
  createCustomLesson,
  getFallbackDirections
} from './public/data/textbook_2022.js';
import {
  SANDBOX_SYSTEM_PROMPT,
  SOLAR_SYSTEM_SANDBOX_HTML,
  getSolarSandboxHtml,
  buildSandboxUserPrompt,
  injectSandboxErrorBridge,
  extractHtmlFromResponse
} from './public/data/sandbox_presets.js';
import { buildLessonMarkdown } from './public/data/export_md.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REMOVED_IDS = `
1a-u1-l1 1a-u1-l2 1a-u1-l3 1a-u2-l1 1a-u2-l2 1a-u2-l3
1b-u1-l1 1b-u1-l3 1b-u2-l1 1b-u2-l2 1b-u2-l3
2a-u1-l1 2a-u1-l2 2a-u2-l1 2a-u2-l2 2a-u2-l3
2b-u2-l1 2b-u2-l2 2b-u2-l3
3a-u3-l1 3a-u3-l3
3b-u2-l1 3b-u2-l2 3b-u2-l3 3b-u3-l3
4a-u2-l2
4b-u1-l1 4b-u1-l2 4b-u1-l3 4b-u3-l1 4b-u3-l2
5a-u1-l1 5a-u2-l1 5a-u3-l1
5b-u1-l1 5b-u1-l2 5b-u1-l3 5b-u3-l1 5b-u3-l2 5b-u3-l3
6a-u1-l3 6a-u3-l1 6a-u4-l3
6b-u1-l1 6b-u2-l1 6b-u2-l2 6b-u2-l3 6b-u4-l1
`.trim().split(/\s+/);

const ENGINE_LESSONS = {
  pendulum: ['5a-u3-l2', '5a-u3-l3', '5a-u3-l4'],
  circuit: ['4b-u2-l1', '4b-u2-l2', '4b-u2-l3', '4b-u2-l4'],
  earth: ['5a-u2-l2', '6a-u2-l1'],
  optics: ['5a-u1-l2', '5a-u1-l3', '3b-u3-l1'],
  mechanics: ['6a-u3-l2', '6a-u3-l3', '4a-u3-l1', '4a-u3-l2', '3b-u1-l3'],
  solar_sandbox: ['6b-u3-l1', '6b-u3-l2', '6b-u3-l3', '3b-u3-l2']
};

const SCENES = Object.keys(ENGINE_LESSONS).filter((engine) => engine !== 'solar_sandbox');

async function testCurriculumData() {
  assert.deepEqual(CORE_CONCEPTS.map((concept) => concept.id), Array.from({ length: 13 }, (_, i) => i + 1));
  assert.deepEqual(CROSS_CONCEPTS.map((concept) => concept.name), ['物质与能量', '结构与功能', '系统与模型', '稳定与变化']);
  assert.deepEqual(Object.keys(GRADE_BANDS), ['1-2', '3-4', '5-6']);
  assert.equal(TEXTBOOK_EDITION.shortName, '教科版');
  assert.equal(TEXTBOOK_VOLUMES.length, 11);
  const units = TEXTBOOK_VOLUMES.flatMap((volume) => {
    assert.ok(volume.units.length, volume.id + ' 为空册');
    return volume.units;
  });
  const lessons = units.flatMap((unit) => {
    assert.ok(unit.lessons.length, unit.id + ' 为空单元');
    return unit.lessons;
  });
  assert.equal(units.length, 26);
  assert.equal(new Set(REMOVED_IDS).size, 48);
  assert.equal(lessons.length, 109 - REMOVED_IDS.length);
  assert.equal(new Set(lessons.map(({ id }) => id)).size, lessons.length);
  const curriculumCode = await fs.readFile(path.join(__dirname, 'public/data/textbook_2022.js'), 'utf8');
  for (const id of REMOVED_IDS) {
    assert.equal(getLessonLocationById(id), null, id + ' 必须删除');
    assert.ok(!curriculumCode.includes("'" + id + "'"), id + ' 仍留在课表源码');
  }

  const builtIn = new Map(Object.entries(ENGINE_LESSONS).flatMap(([engine, ids]) => ids.map((id) => [id, engine])));
  for (const lesson of lessons) {
    const location = getLessonLocationById(lesson.id);
    assert.equal(location.lesson, lesson);
    assert.ok(lesson.equipmentList.length && lesson.equipmentList.every((item) => typeof item === 'string' && item.trim()));
    assert.ok(lesson.interactionBlueprint.trim());
    assert.equal(lesson.presetEngine, builtIn.get(lesson.id) || 'ai_sandbox');
    const coreConcept = getCoreConceptById(lesson.coreConceptId);
    assert.equal(coreConcept.id, lesson.coreConceptId);
    const gradeBand = GRADE_BANDS[location.volume.gradeBand];
    const directions = getFallbackDirections(lesson, coreConcept, gradeBand);
    assert.deepEqual(directions.map((dir) => dir.id), ['A', 'B', 'C']);
    assert.ok(directions.every((dir) => dir.engineType === lesson.presetEngine));
    const prompt = buildSandboxUserPrompt({ lesson, coreConcept, gradeBand, direction: directions[0] });
    assert.ok(prompt.includes(lesson.interactionBlueprint));
    assert.ok(prompt.includes(lesson.equipmentList.join('、')));
  }
  assert.ok([...builtIn.keys()].every((id) => getLessonLocationById(id)));
  assert.equal(createCustomLesson('探究纸桥承重能力', 13, '5-6').lesson.coreConceptId, 13);
  console.log('✔ 精确删除 48 节，保留 11 册 / 26 单元 / 61 课，其中 21 课映射到六大内置引擎');
}

async function testThreeScenesContract() {
  const syntaxFiles = ['server.mjs', 'public/app.js', 'public/data/textbook_2022.js',
    'public/data/sandbox_presets.js', 'public/scenes/scene_utils.js', ...SCENES.map((scene) => 'public/scenes/' + scene + '.js')];
  for (const file of syntaxFiles) {
    const check = spawnSync(process.execPath, ['--check', file], { cwd: __dirname, encoding: 'utf8' });
    assert.equal(check.status, 0, check.stderr || file);
  }
  const read = (file) => fs.readFile(path.join(__dirname, 'public', file), 'utf8');
  const app = await read('app.js');
  const html = await read('index.html');
  assert.ok(!html.includes('editionSelect') && html.includes('builtInOnly') && html.includes('blueprintCard'));
  const sceneUtils = await read('scenes/scene_utils.js');
  assert.ok(sceneUtils.includes('Raycaster'));
  for (const name of SCENES) {
    const code = await read('scenes/' + name + '.js');
    assert.ok(app.includes(name + ": () => import('./scenes/" + name + ".js')"), name + ' 未接入路由');
    for (const method of ['createScene', 'applyControl', 'resetCamera', 'dispose', 'recordCurrent', 'bindScenePicking']) {
      assert.ok(code.includes(method), name + ' 缺少 ' + method);
    }
  }
  const pendulum = await read('scenes/pendulum.js');
  assert.match(pendulum, /while \(nextTurnTime <= state\.timerElapsed\)\s*\{\s*state\.swingCount \+= 0\.5/);
  assert.ok(pendulum.includes("conclusion: '待多组对照后归纳'"));
  assert.doesNotMatch(pendulum, /15\s*\/\s*(?:t|state\.periodSec)\b/);
  const mechanics = await read('scenes/mechanics.js');
  assert.match(mechanics, /cartRig\.add\(axle, pulley, towRope, dropRope, bendRope, hangingPan\)/);
  assert.match(mechanics, /panTop - displacement/);
  assert.match(mechanics, /weightCount = Math\.round\(state\.pullForce \/ cartWeightForce\);\s*cartWeights\.forEach\(\(item, i\) => \{ item\.visible = i < weightCount;/);
  assert.match(mechanics, /斜面拉力[^}]*conclusion: '待多组对照后归纳'/);
  assert.match(mechanics, /左 \$\{s\.leftWeights\} 个钩码 × \$\{leftTicks\} 格 · 右 \$\{s\.rightWeights\} 个钩码 × \$\{rightTicks\} 格/);
  assert.doesNotMatch(mechanics, /kg·m/);
  assert.match(mechanics, /deck\.material = wood;\s*cloth\.dispose\(\);\s*towel\.dispose\(\);\s*disposeSceneResources\(scene, renderer\);/);
  const optics = await read('scenes/optics.js');
  assert.match(optics, /function labelMaterial\(label\)[\s\S]+?new THREE\.CanvasTexture\(canvas\)/);
  assert.match(optics, /\['东', [\d.]+, 0\], \['南', 0, [\d.]+\], \['西', -[\d.]+, 0\], \['北', 0, -[\d.]+\]/);
  assert.match(optics, /labelMaterial\(label\), x,[^;]+;[\s\S]+?shadow\.add\(marker\)/);
  assert.match(optics, /shadowLine\.position\.set\(-east \* length \/ 2, [\d.]+, north \* length \/ 2\)/);
  console.log('✔ 小车滑轮与砝码、斜面和杠杆记录、毛巾资源清理及影子方位标校验通过');
  assert.match(app, /other\.series === row\.series && other\.condition !== row\.condition/);
  assert.match(app, /comparisons\.length < 2/);
  assert.equal(app.match(/loadHtmlIntoSandbox\(getSolarSandboxHtml\(/g)?.length, 1);
  assert.match(app, /if \(engine === 'solar_sandbox'\) \{[^}]*\};\s+loadHtmlIntoSandbox\(getSolarSandboxHtml/);
  assert.match(app, /async function fetchConfigStatus\(\) \{[\s\S]+?location\.hostname[\s\S]+?return;[\s\S]+?fetch\('\/api\/config-status'/);
  assert.match(getSolarSandboxHtml('6b-u3-l3'), /data-model="eclipse"/);
  assert.match(getSolarSandboxHtml('3b-u3-l2'), /data-model="phase"/);
  assert.match(SOLAR_SYSTEM_SANDBOX_HTML, /function applyControl\(cmd\)/);
  console.log('✔ 语法、六大引擎控制协议、单摆计数、蓝图与静态站点路由校验通过');
}

function testSandboxAndMarkdown() {
  assert.match(SANDBOX_SYSTEM_PROMPT, /\(0, 0\.8, 0\) 为模型构建中心[^\n]*浅色实验台面/);
  assert.match(SANDBOX_SYSTEM_PROMPT, /相机默认置于 \(4, 3\.2, 5\.5\)，对准 \(0, 0\.8, 0\)/);
  assert.match(SANDBOX_SYSTEM_PROMPT, /至少 2 个[^\n]+中文交互控件[^\n]+直接改变 3D 物体的运动或形态[^\n]+严禁输出静止不动的纯展示模型/);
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
    records: [{ condition: '摆长 30cm', observation: '15 秒实测 13.5 次', conclusion: '待多组对照后归纳' }],
    summaryText: '摆长越短摆动越快。'
  });
  assert.ok(md.includes('# 智绘科探 3D') && md.includes('摆长 30cm') && md.includes('摆长越短摆动越快'));
  console.log('✔ 沙箱生成规范、报错捕获注入器、太阳系预设及 Markdown 导出校验通过');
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
      '/scenes/earth.js',
      '/scenes/optics.js',
      '/scenes/mechanics.js'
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
