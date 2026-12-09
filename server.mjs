import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAX_BODY_BYTES,
  getConfigStatusPayload,
  handleChatPayload
} from './lib/chat_core.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const TEMPLATES_STAGING_DIR = path.resolve(PUBLIC_DIR, 'data', 'templates_staging');
const TEMPLATES_PUBLISHED_DIR = path.resolve(PUBLIC_DIR, 'data', 'templates');
const TEMPLATES_MANIFEST_PATH = path.join(TEMPLATES_PUBLISHED_DIR, 'manifest.json');
const SAFE_TEMPLATE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('请求体超过 2MB 限制'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('请求体必须是合法 JSON'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => {
      reject(Object.assign(new Error(err.message || '读取请求失败'), { statusCode: 400 }));
    });
  });
}

async function serveStatic(req, res, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const relativePath = decodedPath === '/' ? '/index.html' : decodedPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${relativePath}`);
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let filePath = resolved;
  let stat;
  try {
    stat = await fs.promises.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = await fs.promises.stat(filePath);
    }
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': mimeType,
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' || ext === '.json' ? 'no-cache' : 'public, max-age=300'
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  });
  stream.pipe(res);
}

async function listStagingTemplateIds() {
  let entries;
  try {
    entries = await fs.promises.readdir(TEMPLATES_STAGING_DIR, { withFileTypes: true });
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => entry.name.slice(0, -5))
    .filter((id) => SAFE_TEMPLATE_ID_RE.test(id))
    .sort((a, b) => a.localeCompare(b));
}

async function promoteTemplates(approvedIds) {
  if (!Array.isArray(approvedIds)) {
    throw Object.assign(new Error('approvedIds 必须是字符串数组'), { statusCode: 400 });
  }
  const uniqueIds = [];
  const seen = new Set();
  for (const rawId of approvedIds) {
    if (typeof rawId !== 'string' || !SAFE_TEMPLATE_ID_RE.test(rawId)) {
      throw Object.assign(new Error('包含非法的 lessonId'), { statusCode: 400 });
    }
    if (!seen.has(rawId)) {
      seen.add(rawId);
      uniqueIds.push(rawId);
    }
  }

  await fs.promises.mkdir(TEMPLATES_PUBLISHED_DIR, { recursive: true });
  const promotedIds = [];
  const copiedIds = [];
  const keptIds = [];
  const missingIds = [];

  for (const id of uniqueIds) {
    const srcPath = path.resolve(TEMPLATES_STAGING_DIR, `${id}.html`);
    const destPath = path.resolve(TEMPLATES_PUBLISHED_DIR, `${id}.html`);
    if (
      !srcPath.startsWith(TEMPLATES_STAGING_DIR + path.sep)
      || !destPath.startsWith(TEMPLATES_PUBLISHED_DIR + path.sep)
    ) {
      throw Object.assign(new Error('包含非法的 lessonId'), { statusCode: 400 });
    }

    let srcExists = false;
    try {
      const stat = await fs.promises.stat(srcPath);
      srcExists = stat.isFile();
    } catch {
      srcExists = false;
    }

    if (srcExists) {
      await fs.promises.copyFile(srcPath, destPath);
      promotedIds.push(id);
      copiedIds.push(id);
      continue;
    }

    let destExists = false;
    try {
      const stat = await fs.promises.stat(destPath);
      destExists = stat.isFile();
    } catch {
      destExists = false;
    }

    if (destExists) {
      promotedIds.push(id);
      keptIds.push(id);
    } else {
      missingIds.push(id);
    }
  }

  await fs.promises.writeFile(
    TEMPLATES_MANIFEST_PATH,
    `${JSON.stringify(promotedIds, null, 2)}\n`,
    'utf8'
  );

  return {
    ok: true,
    approvedIds: promotedIds,
    copiedCount: copiedIds.length,
    keptCount: keptIds.length,
    missingIds
  };
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;

    if (req.method === 'GET' && pathname === '/api/config-status') {
      sendJson(res, 200, getConfigStatusPayload());
      return;
    }

    if (req.method === 'POST' && pathname === '/api/chat') {
      try {
        const body = await readJsonBody(req);
        const result = await handleChatPayload(body);
        sendJson(res, result.statusCode, result.payload);
      } catch (err) {
        sendJson(res, err.statusCode || 500, { error: err.message || '服务器处理请求异常' });
      }
      return;
    }

    if (req.method === 'GET' && pathname === '/api/staging-templates') {
      try {
        const stagingIds = await listStagingTemplateIds();
        sendJson(res, 200, { stagingIds, count: stagingIds.length });
      } catch (err) {
        sendJson(res, err.statusCode || 500, { error: err.message || '扫描待审模板目录失败' });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/promote-templates') {
      try {
        const body = await readJsonBody(req);
        const result = await promoteTemplates(body?.approvedIds);
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, err.statusCode || 500, { error: err.message || '发布已通过模板失败' });
      }
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    await serveStatic(req, res, pathname);
  });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const server = createAppServer();
  server.listen(DEFAULT_PORT, () => {
    console.log(`小科智教 已启动: http://localhost:${DEFAULT_PORT}`);
  });
}
