import { createMcpHandler, McpServer, originValidationResponse } from '@modelcontextprotocol/server';
import { instructions } from './guide.ts';
import { benchLimits } from '../src/project/bench.ts';
import { openBench, register, type Env, type Rooms } from './tools.ts';

export { Room } from './room.ts';
export { Meter } from './meter.ts';

const hosts = ['layoutyard.com', 'localhost', '127.0.0.1'];
const local = (url: URL) => url.hostname === 'localhost' || url.hostname === '127.0.0.1';
const plain = (text: string, status: number, headers = {}) =>
  new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const rooms = ctx.exports as unknown as Rooms;
    if (!hosts.includes(url.hostname)) return plain('Not found', 404);

    const address = request.headers.get('CF-Connecting-IP') ?? 'local';

    // The app's page follows its draft here. Other websites can't.
    const draft = /^\/connect\/([a-z\d-]{3,64})$/.exec(url.pathname);
    if (draft) {
      const origin = request.headers.get('Origin');
      const allowed = origin === 'https://layoutyard.com' || (local(url) && !!origin && local(new URL(origin)));
      if (!allowed) return plain('Forbidden', 403);
      if (draft[1] === 'bench' && request.method === 'POST') {
        // Ask AI in Build. Only what the owner points at comes along, and no other layout.
        const size = Number(request.headers.get('Content-Length'));
        if (!request.headers.get('Content-Type')?.startsWith('application/json')) return plain('Expected JSON', 415);
        if (!size || size > benchLimits.body * 1.4) return plain('This is too much at once', 413);
        try {
          const opened = await openBench({ env, rooms, address }, await request.json());
          return opened ? Response.json(opened, { headers: { 'Cache-Control': 'no-store' } }) : plain('Too many requests', 429);
        } catch (error) {
          console.error('bench', (error as Error).message.slice(0, 200));
          return plain('Layout Yard could not read this', 400);
        }
      }
      if (request.headers.get('Upgrade') !== 'websocket') return plain('Expected a WebSocket', 426);
      if (!(await env.CALLS.limit({ key: 'app:' + draft[1] + address })).success) return plain('Too many requests', 429);
      return rooms.Room.getByName(draft[1]).fetch(request);
    }

    if (url.pathname !== '/mcp') return plain('Not found', 404);
    const refused = originValidationResponse(request, [...hosts, 'claude.ai', 'chatgpt.com', 'chat.openai.com']);
    if (refused) return refused;
    if (request.method === 'GET' && !request.headers.get('Accept')?.includes('text/event-stream'))
      return plain(
        'This is the Layout Yard connector for AI apps. Add this address as a connector in Claude, ChatGPT or Codex. Instructions: https://layoutyard.com/?design',
        200,
      );
    const handler = createMcpHandler(
      () => {
        const server = new McpServer(
          { name: 'layout-yard', title: 'Layout Yard', version: '1.0.0', websiteUrl: 'https://layoutyard.com/' },
          { instructions },
        );
        register(server, {
          env,
          rooms,
          site: local(url) ? 'http://localhost:5187' : 'https://layoutyard.com',
          address,
          agent: request.headers.get('User-Agent') ?? '',
        });
        return server;
      },
      {
        maxRequestBodySize: 600_000,
        // Whatever looks like a key stays out of the log.
        onerror: (error) => console.error(error.name, error.message.slice(0, 200).replace(/[\w-]{20,}/g, '…')),
      },
    );
    return handler.fetch(request);
  },
} satisfies ExportedHandler<Env>;
