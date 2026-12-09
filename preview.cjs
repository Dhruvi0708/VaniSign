const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');

const pages = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/learning.html', ['learning.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/assets/vanisign-family-learning.png', ['assets/vanisign-family-learning.png', 'image/png']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);
const host = '127.0.0.1';
const port = 4173;

http.createServer(async (request, response) => {
  const route = pages.get(request.url.split('?')[0]);
  if (!route || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const content = await fs.readFile(path.join(__dirname, route[0]));
    response.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(500).end('Could not load this page');
  }
}).listen(port, host, () => console.log(`VaniSign is ready at http://${host}:${port}`));
