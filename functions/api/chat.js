const MAX_BODY_BYTES = 96 * 1024;
const MAX_TOKENS = 8192;
const UPSTREAM_TIMEOUT_MS = 30000;
// Leave time for the second request inside the 30 s local proxy budget.
const RETRY_LEG_MS = 14000;

function providers(env = {}) {
  return [
    {
      id: 'deepseek',
      key: cleanEnvString(env.DEEPSEEK_API_KEY),
      base: cleanEnvString(env.DEEPSEEK_BASE_URL) || 'https://api.deepseek.com',
      model: cleanEnvString(env.DEEPSEEK_MODEL) || 'deepseek-chat'
    },
    {
      id: 'fallback',
      key: cleanEnvString(env.FALLBACK_API_KEY),
      base: cleanEnvString(env.FALLBACK_BASE_URL) || 'https://open.bigmodel.cn/api/paas/v4',
      model: cleanEnvString(env.FALLBACK_MODEL) || 'glm-4-flash-250414'
    }
  ].filter(({ key }) => key && !/[\r\n\0]/.test(key) &&
    !/^(请替换为你的key|你的key|your[_ -]?(api[_ -]?)?key)$/i.test(key));
}

function cleanEnvString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeText(text, secrets = []) {
  let output = String(text ?? '');
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.trim().length >= 4) {
      output = output.replace(new RegExp(escapeRegExp(secret.trim()), 'g'), '[REDACTED]');
    }
  }
  output = output
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/sk-[A-Za-z0-9_-]{6,}/g, '[REDACTED]')
    .replace(/AIza[A-Za-z0-9_-]{10,}/g, '[REDACTED]')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return output.slice(0, 180);
}

function describeUpstreamStatus(status) {
  const map = {
    400: '请求参数不被上游接受',
    401: '认证失败，API Key 无效或已失效',
    402: '余额不足',
    403: '访问被拒绝',
    404: '接口地址或模型不存在',
    422: '请求参数格式错误',
    429: '上游限流或请求过于频繁',
    500: '上游服务暂时繁忙或不可用',
    502: '上游服务暂时繁忙或不可用',
    503: '上游服务暂时繁忙或不可用',
    504: '上游服务暂时繁忙或不可用'
  };
  return map[status] || '上游接口返回异常';
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

export function onRequestGet({ env }) {
  const [primary] = providers(env);
  return json({ available: Boolean(primary), provider: primary?.id || 'deepseek' });
}

async function readPayload(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.byteLength > bytes.byteLength) {
      await reader.cancel().catch(() => {});
      return null;
    }
    bytes.set(value, length);
    length += value.byteLength;
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length))) ?? {};
}

// Only teacher conversations use the action protocol. Quiz and lesson tools keep their own formats.
const TEACHER_TOOLS = `用自然中文回复。问候、科学问答、教法讨论、假设和否定请求都只回复正文，绝不调用工具。
仅当明确要求备某课、打开或操作实验时，在正文末尾另起一行输出
[[ACTION:{"type":"open_lesson","lessonId":"目录中的ID","mode":"standard","params":{}}]]
mode 可为 standard 正常演示、trial 模拟做错、mystery 大家来找错。只调参数时可省略 mode。参数按提供的定义填写。
例如“帮我备《摆的快慢》”用 5a-u3-l3 的 open_lesson；“打开简易电路演示电池反接”用 4b-u2-l2，mode 为 trial，params 为 {"faultType":"reverse_battery"}。
仅索取材料时不要打开实验台，输出
[[ACTION:{"type":"show_resource","lessonId":"目录中的ID","resources":["pptx","family"]}]]
只列实际需要的资源。可用 pptx 六页课件、family 家校二维码、worksheet A4教案、playbook 四幕剧本、measure 实测、records 记录表、whiteboard 白板、exportMenu 截图。
同时索取实验和资源可依次输出两行。结合上下文选择准确课程，无法确定时自然追问，不猜 ID。不把指令放进代码块，不声称已下载或发群。`;

export async function onRequestPost(context) {
  const env = context?.env || {};
  const request = context?.request;
  const targets = providers(env);
  const secrets = targets.map(target => target.key);
  try {
    if (!targets.length && !context.forwardChat) {
      return json({ error: '对话服务尚未启用。', stage: 'config' }, 503);
    }
    const origin = request?.headers?.get?.('Origin');
    if (origin && origin !== new URL(request.url).origin) {
      return json({ error: '请在小科智教站内使用对话服务。', stage: 'auth' }, 403);
    }
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json({ error: '请求格式应为 application/json。', stage: 'request' }, 415);
    }

    let body;
    try {
      body = await readPayload(request);
    } catch {
      return json({ error: '请求体必须是合法 JSON。', stage: 'request' }, 400);
    }
    if (body === null) return json({ error: '对话内容过长，请缩短后重试。', stage: 'request' }, 413);

    const { messages, temperature = 0.4, max_tokens = 1024, response_format } = body;
    if (!Array.isArray(messages) || !messages.length ||
      !messages.every((msg) => msg && ['system', 'user', 'assistant'].includes(msg.role) && typeof msg.content === 'string' && msg.content.trim()) ||
      !messages.some((msg) => msg.role === 'user') || !Number.isFinite(temperature) || temperature < 0 || temperature > 2 ||
      !Number.isInteger(max_tokens) || max_tokens < 1 || max_tokens > MAX_TOKENS ||
      (response_format !== undefined && !['text', 'json_object'].includes(response_format?.type))) {
      return json({ error: '对话消息或模型参数无效。', stage: 'request' }, 400);
    }

    // The hosted function applies the teacher protocol when local preview relays.
    if (context.forwardChat) return context.forwardChat(body);

    if (body.agent === 'teacher' && messages[0].role === 'system') {
      messages[0].content = TEACHER_TOOLS + '\n' + messages[0].content;
    }

    const payload = {
      temperature, max_tokens,
      messages: messages.map(({ role, content }) => ({ role, content })),
      ...(response_format && { response_format: { type: response_format.type } })
    };
    const timeout = targets.length > 1 ? RETRY_LEG_MS : UPSTREAM_TIMEOUT_MS;
    for (const target of targets) {
      const response = await requestCompletion(target, payload, timeout, secrets);
      if (response.ok || target === targets[targets.length - 1]) return response;
    }
  } catch (err) {
    return json(
      {
        error: '对话服务内部处理异常，请稍后再试。',
        stage: 'internal',
        detail: sanitizeText(err?.message || String(err), secrets)
      },
      500
    );
  }
}

async function requestCompletion(target, payload, timeout, secrets) {
  let endpoint;
  try {
    const base = new URL(target.base);
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error();
    endpoint = base.href.replace(/\/+$/, '');
    if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';
  } catch {
    return json({ error: '对话服务配置有误，请联系站点维护者。', stage: 'config' }, 503);
  }

  const { model, key } = target;
  const controller = new AbortController();
  const signal = controller.signal;
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      redirect: 'manual',
      signal,
      body: JSON.stringify({ model, ...payload })
    });

    if (!upstream.ok) {
      // Do not forward provider error bodies or follow redirects with credentials.
      upstream.body?.cancel().catch(() => {});
      return json({
        error: '上游接口返回 ' + upstream.status + '（' + describeUpstreamStatus(upstream.status) + '），请稍后再试。',
        stage: 'upstream',
        upstreamStatus: upstream.status
      }, 502);
    }

    const result = await upstream.json();
    const content = result?.choices?.[0]?.message?.content;
    if (!content?.trim?.()) {
      return json(
        {
          error: '对话服务暂未生成有效回复，请稍后再试。',
          stage: 'upstream'
        },
        502
      );
    }

    return json(
      {
        model,
        choices: [{ message: { role: 'assistant', content }, finish_reason: result.choices[0].finish_reason }],
        usage: result.usage
      },
      200
    );
  } catch (err) {
    const timedOut = Boolean(
      signal?.aborted || err?.name === 'TimeoutError' || err?.name === 'AbortError'
    );
    if (timedOut) {
      return json(
        { error: '对话服务回复超时，请稍后再试。', stage: 'upstream' },
        504
      );
    }
    return json(
      {
        error: '暂时无法连接对话服务，请稍后再试。',
        stage: 'upstream',
        detail: sanitizeText(err?.message || String(err), secrets)
      },
      502
    );
  } finally {
    clearTimeout(timer);
  }
}
