const DAILY_LIMIT = 30;
const MAX_BODY_BYTES = 96 * 1024;
const MAX_TOKENS = 8192;
const DEFAULT_BASE = 'https://api.deepseek.com/v1';

function json(body, status = 200, remaining, reset, retryAfter) {
  const headers = { 'Cache-Control': 'no-store' };
  if (remaining !== undefined) headers['X-RateLimit-Remaining'] = String(remaining);
  if (reset !== undefined) headers['X-RateLimit-Reset'] = String(reset);
  if (retryAfter !== undefined) headers['Retry-After'] = String(retryAfter);
  return Response.json(body, { status, headers });
}

function clientIp(request) {
  const ip = request.headers.get('CF-Connecting-IP');
  return ip && /^[\da-f:.]{3,45}$/i.test(ip) ? ip.toLowerCase() : null;
}

const LOCAL_OFFSET_SECONDS = 8 * 3600;

// The classroom quota follows midnight in UTC+8 on every edge.
function quotaDay() {
  return Math.floor((Date.now() / 1000 + LOCAL_OFFSET_SECONDS) / 86400);
}

function quotaReset(day) {
  return (day + 1) * 86400 - LOCAL_OFFSET_SECONDS;
}

async function quotaBucket(ip, day) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(day + ':' + ip));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet({ env, request }) {
  const available = Boolean(env.DEEPSEEK_API_KEY);
  const status = { available, provider: 'deepseek', dailyLimit: DAILY_LIMIT };
  if (!available) return json(status);
  const ip = clientIp(request);
  if (env.AI_QUOTA && ip) {
    try {
      const day = quotaDay();
      const bucket = await quotaBucket(ip, day);
      const row = await env.AI_QUOTA.prepare('SELECT used FROM ai_daily_quota WHERE bucket = ?').bind(bucket).first();
      return json(status, 200, DAILY_LIMIT - (row?.used ?? 0), quotaReset(day));
    } catch {
      // Keep the probe silent when the quota store is unreachable.
    }
  }
  const response = json(status);
  response.headers.set('X-AI-Quota-Ready', '0');
  return response;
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

export async function onRequestPost({ request, env, waitUntil }) {
  const key = env.DEEPSEEK_API_KEY;
  if (!key) return json({ error: '免费 AI 通道尚未启用，可以在「API 设置」填写自有 Key。' }, 503);
  if (!env.AI_QUOTA) return json({ error: '免费 AI 额度服务暂不可用，请稍后再试或使用自有 Key。' }, 503);

  const origin = request.headers.get('Origin');
  const ip = clientIp(request);
  if (!ip || (origin && origin !== new URL(request.url).origin)) {
    return json({ error: '请在小科智教站内使用免费 AI 通道。' }, 403);
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({ error: '请求格式应为 application/json。' }, 415);
  }

  let body;
  try {
    body = await readPayload(request);
  } catch {
    return json({ error: '请求体必须是合法 JSON。' }, 400);
  }
  if (body === null) return json({ error: '对话内容过长，请缩短后重试。' }, 413);

  const { messages, temperature = 0.4, max_tokens = 1024, response_format } = body;
  if (!Array.isArray(messages) || !messages.length || messages.length > 25 ||
    !messages.every((msg) => msg && ['system', 'user', 'assistant'].includes(msg.role) && typeof msg.content === 'string' && msg.content.trim()) ||
    !messages.some((msg) => msg.role === 'user') || !Number.isFinite(temperature) || temperature < 0 || temperature > 2 ||
    !Number.isInteger(max_tokens) || max_tokens < 1 || max_tokens > MAX_TOKENS ||
    (response_format !== undefined && !['text', 'json_object'].includes(response_format?.type))) {
    return json({ error: '对话消息或模型参数无效。' }, 400);
  }

  let endpoint;
  try {
    const base = new URL(env.DEEPSEEK_BASE_URL || DEFAULT_BASE);
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error();
    endpoint = base.href.replace(/\/+$/, '');
    if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';
  } catch {
    return json({ error: '免费 AI 通道配置有误，请联系站点维护者。' }, 503);
  }

  let remaining;
  const day = quotaDay();
  const reset = quotaReset(day);
  try {
    const bucket = await quotaBucket(ip, day);
    // Reserve the turn atomically before calling the upstream, including concurrent requests.
    const row = await env.AI_QUOTA.prepare(`
      INSERT INTO ai_daily_quota (bucket, day, used) VALUES (?, ?, 1)
      ON CONFLICT(bucket) DO UPDATE SET used = used + 1 WHERE used < ?
      RETURNING used`
    ).bind(bucket, day, DAILY_LIMIT).first();

    if (!row) {
      const retryAfter = Math.max(1, Math.ceil(reset - Date.now() / 1000));
      return json({ error: '今天的 30 轮免费 AI 已用完。明天可继续体验，也可以在「API 设置」填写自有 Key。', remaining: 0 }, 429, 0, reset, retryAfter);
    }
    remaining = DAILY_LIMIT - row.used;
    if (waitUntil && row.used === 1 && Math.random() < 0.05) {
      waitUntil(env.AI_QUOTA.prepare('DELETE FROM ai_daily_quota WHERE day < ?').bind(day - 1).run().catch(() => {}));
    }
  } catch {
    return json({ error: '免费 AI 额度服务暂不可用，请稍后再试或使用自有 Key。' }, 503);
  }

  const model = env.DEEPSEEK_MODEL || 'deepseek-chat';
  const signal = AbortSignal.timeout(30000);
  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      redirect: 'error',
      signal,
      body: JSON.stringify({
        model, temperature, max_tokens,
        messages: messages.map(({ role, content }) => ({ role, content })),
        ...(response_format && { response_format: { type: response_format.type } })
      })
    });
    if (!upstream.ok) {
      return json({ error: 'DeepSeek 暂时无法回复，请稍后再试或改用自有 Key。', remaining }, 502, remaining, reset);
    }
    const result = await upstream.json();
    const content = result?.choices?.[0]?.message?.content;
    if (!content?.trim?.()) {
      return json({ error: 'DeepSeek 暂未生成有效回复，请稍后再试。', remaining }, 502, remaining, reset);
    }
    return json({
      model,
      choices: [{ message: { role: 'assistant', content }, finish_reason: result.choices[0].finish_reason }],
      usage: result.usage,
      remaining
    }, 200, remaining, reset);
  } catch {
    return signal.aborted
      ? json({ error: 'DeepSeek 回复超时，请稍后再试。', remaining }, 504, remaining, reset)
      : json({ error: '暂时无法连接 DeepSeek，请稍后再试。', remaining }, 502, remaining, reset);
  }
}
