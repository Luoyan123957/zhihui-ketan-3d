import { createServer } from 'node:http';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { onRequestGet, onRequestPost } from './functions/api/chat.js';

const local = new URL('./.env.local', import.meta.url);
if (existsSync(local)) process.loadEnvFile(local);

const key = process.env.DEEPSEEK_API_KEY?.trim();
const direct = Boolean(key && !/^(请替换为你的key|你的key|your[_ -]?(api[_ -]?)?key)$/i.test(key));
const base = (process.env.DEEPSEEK_BASE_URL?.trim() || 'https://api.deepseek.com').replace(/\/+$/, '');
const env = {
  DEEPSEEK_API_KEY: direct ? key : '',
  DEEPSEEK_BASE_URL: base.endsWith('/chat/completions') ? base : base + '/chat/completions',
  DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL
};
const hosted = 'https://xiaoke3d.top/api/chat';

async function relay(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    // Never forward browser cookies, authorization or local configuration.
    const response = await fetch(hosted, {
      redirect: 'error', signal: controller.signal,
      ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    });
    return Response.json(await response.json(), { status: response.status });
  } catch {
    return Response.json({ error: '线上对话服务暂时不可用。' }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}

const root = new URL('./public/', import.meta.url);
const rootPath = realpathSync(root);
const prefix = rootPath + (process.platform === 'win32' ? '\\' : '/');
const types = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
  mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  ico: 'image/x-icon', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg'
};

createServer(async (req, res) => {
  const fail = status => { res.writeHead(status); res.end(); };
  const host = req.headers.host;
  if (!['localhost:8000', '127.0.0.1:8000'].includes(host)) return fail(403);
  try {
    const url = new URL('http://' + host + req.url);
    if (url.pathname === '/api/chat') {
      if (!['POST', 'GET'].includes(req.method)) return fail(405);
      const request = new Request(url, {
        method: req.method, headers: req.headers,
        ...(req.method === 'POST' && { body: req, duplex: 'half' })
      });
      const result = req.method === 'GET'
        ? (direct ? await onRequestGet({ request, env }) : await relay())
        : await onRequestPost({ request, env, forwardChat: direct ? undefined : relay });
      res.writeHead(result.status, Object.fromEntries(result.headers));
      return res.end(await result.text());
    }
    if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
    const file = new URL(url.pathname === '/' ? 'index.html' : '.' + url.pathname, root);
    if (!file.href.startsWith(root.href)) return fail(403);
    const path = realpathSync(file);
    if (!path.startsWith(prefix)) return fail(403);
    const data = readFileSync(path);
    res.writeHead(200, {
      'Content-Type': types[path.split('.').pop()] || 'application/octet-stream',
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    fail(['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code) ? 404 : 500);
  }
}).listen(8000, '127.0.0.1', () => {
  console.log('http://localhost:8000', direct ? 'DeepSeek 直连模式' : '线上代理模式 → ' + hosted);
});
