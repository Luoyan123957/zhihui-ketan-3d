export const MAX_BODY_BYTES = 2 * 1024 * 1024;
export const UPSTREAM_TIMEOUT_MS = 90_000;

export function sanitizeErrorText(text, secretKey) {
  let msg = String(text || '请求上游模型服务失败');
  if (secretKey && secretKey.length > 3) {
    msg = msg.split(secretKey).join('***');
  }
  const envKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (envKey && envKey.length > 3) {
    msg = msg.split(envKey).join('***');
  }
  return msg;
}

export function getConfigStatusPayload() {
  return {
    hasEnvGeminiKey: Boolean(String(process.env.GEMINI_API_KEY || '').trim())
  };
}

function isTimeoutAbortError(err) {
  return err?.name === 'AbortError' || err?.name === 'TimeoutError';
}

export async function handleGeminiChat(body = {}) {
  const apiKey = String(body.apiKey || '').trim() || String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      statusCode: 400,
      payload: {
        error: '未配置 Gemini API Key：请在右上角「API 设置」填写密钥，或在启动前设置环境变量 GEMINI_API_KEY。'
      }
    };
  }

  const model = String(body.model || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  if (rawMessages.length === 0) {
    return { statusCode: 400, payload: { error: 'messages 不能为空。' } };
  }

  const contents = rawMessages.map((msg) => ({
    role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(msg.content || '') }]
  }));

  const generationConfig = {
    temperature: typeof body.temperature === 'number' ? body.temperature : 0.4,
    maxOutputTokens: Number.isInteger(body.maxTokens) && body.maxTokens > 0 ? Math.min(8192, body.maxTokens) : undefined
  };
  if (body.responseFormat === 'json') {
    generationConfig.responseMimeType = 'application/json';
  }

  const requestPayload = {
    contents,
    generationConfig
  };

  if (body.systemPrompt && String(body.systemPrompt).trim()) {
    requestPayload.systemInstruction = {
      parts: [{ text: String(body.systemPrompt).trim() }]
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(requestPayload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });

    const rawText = await upstream.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = null;
    }

    if (!upstream.ok) {
      const errMsg = data?.error?.message || rawText || `Gemini 返回 HTTP ${upstream.status}`;
      return {
        statusCode: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
        payload: { error: sanitizeErrorText(errMsg, apiKey) }
      };
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    const content = Array.isArray(parts)
      ? parts.map((p) => p?.text || '').join('')
      : '';

    if (!content) {
      return {
        statusCode: 502,
        payload: { error: 'Gemini 未返回有效文本内容，请检查模型名称或提示词。' }
      };
    }

    return {
      statusCode: 200,
      payload: {
        content,
        model,
        provider: 'gemini',
        usage: data?.usageMetadata || null
      }
    };
  } catch (err) {
    const isAbort = isTimeoutAbortError(err);
    return {
      statusCode: isAbort ? 504 : 502,
      payload: {
        error: isAbort
          ? '连接 Gemini 超时（90s），请检查网络或代理设置。'
          : sanitizeErrorText(`请求 Gemini 失败：${err?.message || '未知网络错误'}`, apiKey)
      }
    };
  }
}

export async function handleOpenAICompatChat(body = {}) {
  const baseUrlRaw = String(body.baseUrl || '').trim();
  const model = String(body.model || '').trim();
  const apiKey = String(body.apiKey || '').trim();

  if (!baseUrlRaw) {
    return { statusCode: 400, payload: { error: 'OpenAI 兼容模式必须填写 Base URL。' } };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(baseUrlRaw);
  } catch {
    return { statusCode: 400, payload: { error: 'Base URL 格式无效，请输入完整 http(s) 地址。' } };
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return { statusCode: 400, payload: { error: 'Base URL 仅支持 http 或 https 协议。' } };
  }

  if (!model) {
    return { statusCode: 400, payload: { error: 'OpenAI 兼容模式必须填写模型名称（Model）。' } };
  }

  const isLocal = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1';
  if (!apiKey && !isLocal) {
    return { statusCode: 400, payload: { error: '请填写 API Key。' } };
  }

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  if (rawMessages.length === 0) {
    return { statusCode: 400, payload: { error: 'messages 不能为空。' } };
  }

  const trimmedBase = baseUrlRaw.replace(/\/+$/, '');
  const endpoint = trimmedBase.endsWith('/chat/completions')
    ? trimmedBase
    : `${trimmedBase}/chat/completions`;

  const messages = [];
  if (body.systemPrompt && String(body.systemPrompt).trim()) {
    messages.push({ role: 'system', content: String(body.systemPrompt).trim() });
  }
  for (const msg of rawMessages) {
    messages.push({
      role: msg.role === 'assistant' || msg.role === 'system' ? msg.role : 'user',
      content: String(msg.content || '')
    });
  }

  const headers = {
    'Content-Type': 'application/json'
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const requestPayload = {
    model,
    temperature: typeof body.temperature === 'number' ? body.temperature : 0.4,
    messages,
    max_tokens: Number.isInteger(body.maxTokens) && body.maxTokens > 0 ? Math.min(8192, body.maxTokens) : undefined
  };

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestPayload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });

    const rawText = await upstream.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = null;
    }

    if (!upstream.ok) {
      const errMsg = data?.error?.message || data?.message || rawText || `上游返回 HTTP ${upstream.status}`;
      return {
        statusCode: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
        payload: { error: sanitizeErrorText(errMsg, apiKey) }
      };
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      return {
        statusCode: 502,
        payload: { error: '模型接口未返回有效 choices[0].message.content。' }
      };
    }

    return {
      statusCode: 200,
      payload: {
        content,
        model: data?.model || model,
        provider: 'openai_compat',
        usage: data?.usage || null
      }
    };
  } catch (err) {
    const isAbort = isTimeoutAbortError(err);
    return {
      statusCode: isAbort ? 504 : 502,
      payload: {
        error: isAbort
          ? '连接模型接口超时（90s），请检查 Base URL 与网络。'
          : sanitizeErrorText(`请求模型接口失败：${err?.message || '未知网络错误'}`, apiKey)
      }
    };
  }
}

export async function handleChatPayload(body = {}) {
  const provider = String(body?.provider || 'gemini').trim().toLowerCase();
  return provider === 'openai_compat'
    ? await handleOpenAICompatChat(body)
    : await handleGeminiChat(body);
}
