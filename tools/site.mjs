// The built site at a local address, with the headers of public/_headers as in production.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

// "other" may answer a request itself, and then returns true.
export async function serveSite(other = () => false) {
  // Only the parts of a _headers file that this site uses
  const rules = [];
  for (const line of (await readFile('dist/_headers', 'utf8')).split('\n')) {
    if (/^\//.test(line)) rules.push({ path: new RegExp('^' + line.trim().replace('*', '.*') + '$'), lines: [] });
    else if (/^\s+\S/.test(line)) rules.at(-1).lines.push(line.trim());
  }
  const headers = (path) => {
    const out = {};
    for (const rule of rules.filter((r) => r.path.test(path)))
      for (const line of rule.lines)
        if (line.startsWith('! ')) delete out[line.slice(2)];
        else out[line.slice(0, line.indexOf(':'))] = line.slice(line.indexOf(':') + 1).trim();
    return out;
  };
  const site = createServer(async (request, response) => {
    const path = normalize(new URL(request.url, 'http://localhost').pathname);
    if (other(path, request, response)) return;
    // Cloudflare serves box.html at /box and redirects the longer address.
    if (/\.html$/.test(path)) return response.writeHead(307, { Location: path.replace(/(index)?\.html$/, '') }).end();
    try {
      const body = await readFile(join('dist', path === '/' ? 'index.html' : extname(path) ? path : path + '.html'));
      response.writeHead(200, { 'Content-Type': types[extname(path) || '.html'] ?? 'text/plain', ...headers(path) });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => site.listen(0, '127.0.0.1', done));
  return {
    site,
    origin: 'http://localhost:' + site.address().port,
    close() {
      site.closeAllConnections();
      site.close();
    },
  };
}
