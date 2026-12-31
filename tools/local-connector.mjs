// The built site and the connector under one address, as in production. "host" is the AI app that
// the connector believes to talk to.
import { request as forward } from 'node:http';
import { resolve } from 'node:path';
import { card } from './card.mjs';
import { serveSite } from './site.mjs';

export async function serveLocal(host) {
  const { createServer: vite } = await import('vite');
  const { cloudflare } = await import('@cloudflare/vite-plugin');
  const connector = await vite({
    configFile: false,
    root: resolve('connector'),
    publicDir: false,
    cacheDir: resolve('node_modules/.vite-connector-check'),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    plugins: [card(), cloudflare({ inspectorPort: false, persistState: false })],
    logLevel: 'error',
  });
  await connector.listen();
  const port = connector.httpServer.address().port;
  const { site, origin, close } = await serveSite((path, request, response) => {
    if (path !== '/mcp' && !path.startsWith('/connect/')) return false;
    const headers = { ...request.headers, 'user-agent': 'layout-yard-test-' + host };
    const onward = forward({ host: '127.0.0.1', port, path: request.url, method: request.method, headers }, (answer) => {
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
    });
    onward.on('error', () => response.writeHead(502).end());
    request.pipe(onward);
    return true;
  });
  site.on('upgrade', (request, socket, head) => {
    const onward = forward({ host: '127.0.0.1', port, path: request.url, headers: request.headers });
    onward.on('upgrade', (answer, other, rest) => {
      const lines = Object.entries(answer.headers).map(([k, v]) => k + ': ' + v);
      socket.write('HTTP/1.1 101 Switching Protocols\r\n' + lines.join('\r\n') + '\r\n\r\n');
      if (rest.length) socket.write(rest);
      if (head.length) other.write(head);
      other.pipe(socket).pipe(other);
      for (const s of [socket, other]) s.on('error', () => (socket.destroy(), other.destroy()));
    });
    onward.on('response', (answer) => socket.end('HTTP/1.1 ' + answer.statusCode + ' Refused\r\n\r\n'));
    onward.on('error', () => socket.destroy());
    onward.end();
  });
  return {
    origin,
    close: async () => {
      close();
      await connector.close();
    },
  };
}
