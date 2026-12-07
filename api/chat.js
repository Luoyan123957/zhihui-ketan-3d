import { MAX_BODY_BYTES, handleChatPayload } from '../lib/chat_core.mjs';

const JSON_HEADERS = { 'Cache-Control': 'no-store' };

export async function POST(request) {
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
      return Response.json(
        { error: '请求体超过 2MB 限制' },
        { status: 413, headers: JSON_HEADERS }
      );
    }

    let body = {};
    const trimmed = rawText.trim();
    if (trimmed) {
      try {
        body = JSON.parse(trimmed);
      } catch {
        return Response.json(
          { error: '请求体必须是合法 JSON' },
          { status: 400, headers: JSON_HEADERS }
        );
      }
    }

    const result = await handleChatPayload(body);
    return Response.json(result.payload, {
      status: result.statusCode,
      headers: JSON_HEADERS
    });
  } catch (err) {
    console.error('[api/chat]', err);
    return Response.json(
      { error: '服务器处理请求异常' },
      { status: 500, headers: JSON_HEADERS }
    );
  }
}
