const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const { createReadStream } = require('node:fs');

const pages = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/learning.html', ['learning.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/assets/vanisign-family-learning.png', ['assets/vanisign-family-learning.png', 'image/png']],
  ['/assets/digestion-lesson.mp4', ['assets/digestion-lesson.mp4', 'video/mp4']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);
const host = '127.0.0.1';
const port = 4173;

async function serveVideo(file, request, response) {
  const { size } = await fs.stat(file);
  const headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' };
  const range = request.headers.range;
  let start = 0;
  let end = size - 1;
  if (range) {
    const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (parts?.[1]) {
      start = Number(parts[1]);
      if (parts[2]) end = Math.min(end, Number(parts[2]));
    } else if (parts?.[2]) {
      start = Math.max(0, size - Number(parts[2]));
    } else {
      start = size;
    }
    if (start > end) {
      response.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` }).end();
      return;
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  response.writeHead(range ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  const stream = createReadStream(file, { start, end });
  stream.on('error', () => response.destroy());
  response.on('close', () => stream.destroy());
  stream.pipe(response);
}

http.createServer(async (request, response) => {
  const route = pages.get(request.url.split('?')[0]);
  if (!route || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const file = path.join(__dirname, route[0]);
    if (route[1] === 'video/mp4') {
      await serveVideo(file, request, response);
      return;
    }
    const content = await fs.readFile(file);
    response.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(500).end('Could not load this page');
  }
}).listen(port, host, () => console.log(`VaniSign is ready at http://${host}:${port}`));
