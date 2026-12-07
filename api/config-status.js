import { getConfigStatusPayload } from '../lib/chat_core.mjs';

export function GET() {
  return Response.json(getConfigStatusPayload(), {
    status: 200,
    headers: { 'Cache-Control': 'no-store' }
  });
}
