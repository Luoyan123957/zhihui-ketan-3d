const DAILY_LIMIT = 30;
const MAX_BODY_BYTES = 96 * 1024;
const MAX_TOKENS = 8192;
const UPSTREAM_TIMEOUT_MS = 30000;
const DEFAULT_BASE = 'https://api.deepseek.com/v1';

const CREATE_QUOTA_TABLE_SQL =
  'CREATE TABLE IF NOT EXISTS ai_daily_quota (bucket TEXT PRIMARY KEY, day INTEGER NOT NULL, used INTEGER NOT NULL CHECK (used > 0))';
const CREATE_QUOTA_INDEX_SQL =
  'CREATE INDEX IF NOT EXISTS ai_daily_quota_day ON ai_daily_quota (day)';

const INSERT_QUOTA_SQL = `
      INSERT INTO ai_daily_quota (bucket, day, used) VALUES (?, ?, 1)
      ON CONFLICT(bucket) DO UPDATE SET used = used + 1 WHERE used < ?
      RETURNING used`;

const memoryQuotas = new Map();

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

function json(body, status = 200, remaining, reset, retryAfter, extraHeaders) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  if (remaining !== undefined) headers.set('X-RateLimit-Remaining', String(remaining));
  if (reset !== undefined) headers.set('X-RateLimit-Reset', String(reset));
  if (retryAfter !== undefined) headers.set('Retry-After', String(retryAfter));
  if (extraHeaders && typeof extraHeaders === 'object') {
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (v !== undefined && v !== null) headers.set(k, String(v));
    }
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function clientIp(request) {
  const ip = request?.headers?.get?.('CF-Connecting-IP');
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

async function ensureQuotaTable(db) {
  if (!db) return false;
  for (const sql of [CREATE_QUOTA_TABLE_SQL, CREATE_QUOTA_INDEX_SQL]) {
    const stmt = typeof db.prepare === 'function' ? db.prepare(sql) : null;
    if (stmt && typeof stmt.run === 'function') {
      await stmt.run();
    } else if (typeof db.exec === 'function') {
      await db.exec(sql);
    } else {
      throw new Error('D1 schema initializer unavailable');
    }
  }
  return true;
}

function consumeMemoryQuota(bucket, day) {
  if (memoryQuotas.size > 2000) {
    for (const [key, entry] of memoryQuotas.entries()) {
      if (!entry || entry.day < day) memoryQuotas.delete(key);
    }
  }
  const existing = memoryQuotas.get(bucket);
  const current = existing && existing.day === day ? existing.used : 0;
  if (current >= DAILY_LIMIT) return null;
  const next = current + 1;
  memoryQuotas.set(bucket, { day, used: next });
  return { used: next };
}

function createTimeoutSignal(ms) {
  try {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      const signal = AbortSignal.timeout(ms);
      if (signal) return { signal, cleanup: () => {} };
    }
  } catch {
    // Fallback to AbortController + setTimeout on runtimes without AbortSignal.timeout.
  }
  const controller = new AbortController();
  const timer = setTimeout(() => {
    try {
      controller.abort(new DOMException('TimeoutError', 'TimeoutError'));
    } catch {
      controller.abort();
    }
  }, ms);
  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer)
  };
}

export async function onRequestGet(context) {
  try {
    const env = context?.env || {};
    const request = context?.request;
    const available = Boolean(cleanEnvString(env.DEEPSEEK_API_KEY));
    const status = { available, provider: 'deepseek', dailyLimit: DAILY_LIMIT };
    if (!available) return json(status);

    const ip = clientIp(request);
    if (env.AI_QUOTA && ip) {
      try {
        const day = quotaDay();
        const bucket = await quotaBucket(ip, day);
        const queryQuota = () =>
          env.AI_QUOTA.prepare('SELECT used FROM ai_daily_quota WHERE bucket = ?').bind(bucket).first();
        let row;
        try {
          row = await queryQuota();
        } catch (err) {
          if (/no such table/i.test(String(err?.message || err))) {
            await ensureQuotaTable(env.AI_QUOTA);
            row = await queryQuota();
          } else {
            throw err;
          }
        }
        return json(status, 200, DAILY_LIMIT - (row?.used ?? 0), quotaReset(day));
      } catch {
        // Keep the probe silent when the quota store is unreachable.
      }
    }
    return json(status, 200, undefined, undefined, undefined, { 'X-AI-Quota-Ready': '0' });
  } catch {
    return json({ available: false, provider: 'deepseek', dailyLimit: DAILY_LIMIT }, 200, undefined, undefined, undefined, {
      'X-AI-Quota-Ready': '0'
    });
  }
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

export async function onRequestPost(context) {
  const env = context?.env || {};
  const request = context?.request;
  const rawKey = typeof env.DEEPSEEK_API_KEY === 'string' ? env.DEEPSEEK_API_KEY : '';
  const key = cleanEnvString(rawKey);
  const secrets = [rawKey, key].filter(Boolean);

  try {
    if (!key) {
      return json({ error: '免费 AI 通道尚未启用，可以在「API 设置」填写自有 Key。', stage: 'config' }, 503);
    }
    if (/[\r\n\0]/.test(key)) {
      return json({ error: '免费 AI 通道密钥配置包含非法换行符，请联系站点维护者。', stage: 'config' }, 503);
    }
    if (!env.AI_QUOTA) {
      return json({ error: '免费 AI 额度服务暂不可用，请稍后再试或使用自有 Key。', stage: 'quota' }, 503);
    }

    const origin = request?.headers?.get?.('Origin');
    const ip = clientIp(request);
    if (!ip || (origin && origin !== new URL(request.url).origin)) {
      return json({ error: '请在小科智教站内使用免费 AI 通道。', stage: 'auth' }, 403);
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
    if (!Array.isArray(messages) || !messages.length || messages.length > 25 ||
      !messages.every((msg) => msg && ['system', 'user', 'assistant'].includes(msg.role) && typeof msg.content === 'string' && msg.content.trim()) ||
      !messages.some((msg) => msg.role === 'user') || !Number.isFinite(temperature) || temperature < 0 || temperature > 2 ||
      !Number.isInteger(max_tokens) || max_tokens < 1 || max_tokens > MAX_TOKENS ||
      (response_format !== undefined && !['text', 'json_object'].includes(response_format?.type))) {
      return json({ error: '对话消息或模型参数无效。', stage: 'request' }, 400);
    }

    let endpoint;
    try {
      const base = new URL(cleanEnvString(env.DEEPSEEK_BASE_URL) || DEFAULT_BASE);
      if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error();
      endpoint = base.href.replace(/\/+$/, '');
      if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';
    } catch {
      return json({ error: '免费 AI 通道配置有误，请联系站点维护者。', stage: 'config' }, 503);
    }

    let remaining;
    let quotaFallback = false;
    const day = quotaDay();
    const reset = quotaReset(day);
    try {
      const bucket = await quotaBucket(ip, day);
      const reserveQuota = () => env.AI_QUOTA.prepare(INSERT_QUOTA_SQL).bind(bucket, day, DAILY_LIMIT).first();
      let row;
      try {
        row = await reserveQuota();
      } catch {
        try {
          await ensureQuotaTable(env.AI_QUOTA);
          row = await reserveQuota();
        } catch {
          quotaFallback = true;
          row = consumeMemoryQuota(bucket, day);
        }
      }

      const quotaHeaders = quotaFallback ? { 'X-AI-Quota-Mode': 'memory-fallback' } : undefined;
      if (!row) {
        const retryAfter = Math.max(1, Math.ceil(reset - Date.now() / 1000));
        return json(
          {
            error: '今天的 30 轮免费 AI 已用完。明天可继续体验，也可以在「API 设置」填写自有 Key。',
            stage: 'quota',
            remaining: 0
          },
          429,
          0,
          reset,
          retryAfter,
          quotaHeaders
        );
      }
      remaining = DAILY_LIMIT - row.used;
      if (!quotaFallback && typeof context?.waitUntil === 'function' && row.used === 1 && Math.random() < 0.05) {
        try {
          context.waitUntil(
            env.AI_QUOTA.prepare('DELETE FROM ai_daily_quota WHERE day < ?').bind(day - 1).run().catch(() => {})
          );
        } catch {
          // Ignore waitUntil scheduling errors.
        }
      }
    } catch (err) {
      return json(
        {
          error: '免费 AI 额度服务暂不可用，请稍后再试或使用自有 Key。',
          stage: 'quota',
          detail: sanitizeText(err?.message || String(err), secrets)
        },
        503
      );
    }

    const extraHeaders = quotaFallback ? { 'X-AI-Quota-Mode': 'memory-fallback' } : undefined;
    const model = cleanEnvString(env.DEEPSEEK_MODEL) || 'deepseek-chat';
    let signal;
    let cleanup = () => {};

    try {
      ({ signal, cleanup } = createTimeoutSignal(UPSTREAM_TIMEOUT_MS));
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        redirect: 'manual',
        signal,
        body: JSON.stringify({
          model,
          temperature,
          max_tokens,
          messages: messages.map(({ role, content }) => ({ role, content })),
          ...(response_format && { response_format: { type: response_format.type } })
        })
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        return json(
          {
            error: `上游 DeepSeek 返回异常重定向 (${upstream.status})，已拦截。`,
            stage: 'upstream',
            upstreamStatus: upstream.status,
            remaining
          },
          502,
          remaining,
          reset,
          undefined,
          extraHeaders
        );
      }

      if (!upstream.ok) {
        const errPayload = await upstream.json().catch(() => null);
        const rawCode = errPayload?.error?.code ?? errPayload?.error?.type ?? errPayload?.code;
        const safeCode =
          typeof rawCode === 'string' && /^[a-zA-Z0-9_.-]{1,48}$/.test(rawCode) ? rawCode : undefined;
        return json(
          {
            error: `上游 DeepSeek 返回 ${upstream.status}（${describeUpstreamStatus(upstream.status)}），请稍后再试或改用自有 Key。`,
            stage: 'upstream',
            upstreamStatus: upstream.status,
            ...(safeCode ? { upstreamCode: safeCode } : {}),
            remaining
          },
          502,
          remaining,
          reset,
          undefined,
          extraHeaders
        );
      }

      const result = await upstream.json();
      const content = result?.choices?.[0]?.message?.content;
      if (!content?.trim?.()) {
        return json(
          {
            error: 'DeepSeek 暂未生成有效回复，请稍后再试。',
            stage: 'upstream',
            remaining
          },
          502,
          remaining,
          reset,
          undefined,
          extraHeaders
        );
      }

      return json(
        {
          model,
          choices: [{ message: { role: 'assistant', content }, finish_reason: result.choices[0].finish_reason }],
          usage: result.usage,
          remaining
        },
        200,
        remaining,
        reset,
        undefined,
        extraHeaders
      );
    } catch (err) {
      const timedOut = Boolean(
        signal?.aborted || err?.name === 'TimeoutError' || err?.name === 'AbortError'
      );
      if (timedOut) {
        return json(
          { error: 'DeepSeek 回复超时，请稍后再试。', stage: 'upstream', remaining },
          504,
          remaining,
          reset,
          undefined,
          extraHeaders
        );
      }
      return json(
        {
          error: '暂时无法连接 DeepSeek，请稍后再试。',
          stage: 'upstream',
          detail: sanitizeText(err?.message || String(err), secrets),
          remaining
        },
        502,
        remaining,
        reset,
        undefined,
        extraHeaders
      );
    } finally {
      cleanup();
    }
  } catch (err) {
    return json(
      {
        error: '免费 AI 通道内部处理异常，请稍后再试。',
        stage: 'internal',
        detail: sanitizeText(err?.message || String(err), secrets)
      },
      500
    );
  }
}
