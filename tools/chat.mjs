// A small stand-in for Claude or ChatGPT: it shows a tool's card inside a conversation, by the
// MCP Apps standard, and passes on what the card asks for. The card runs under the content
// policy that the standard prescribes when a connector asks for no other sites.
import { build } from 'vite';

const policy =
  "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'self'";
// Claude's own values, from its design guidelines
const colors = {
  light: {
    '--color-background-primary': '#FFFFFF',
    '--color-background-secondary': '#F5F4ED',
    '--color-text-primary': '#141413',
    '--color-text-secondary': '#3D3D3A',
  },
  dark: {
    '--color-background-primary': '#30302E',
    '--color-background-secondary': '#262624',
    '--color-text-primary': '#FAF9F5',
    '--color-text-secondary': '#C2C0B6',
  },
};
const script = `
import { AppBridge, PostMessageTransport } from '@modelcontextprotocol/ext-apps/app-bridge';
window.mount = async ({ html, policy, input, result, theme, variables }) => {
  document.body.style.cssText = 'margin:0;padding:12px;background:' + (theme === 'dark' ? '#262624' : '#faf9f5');
  const frame = document.createElement('iframe');
  frame.style.cssText = 'display:block;width:100%;border:1px solid #8884;border-radius:12px;background:' + variables['--color-background-primary'];
  frame.sandbox = 'allow-scripts allow-same-origin';
  document.body.replaceChildren(frame);
  const bridge = new AppBridge(null, { name: 'Chat', version: '1' }, { openLinks: {}, serverTools: {}, message: { text: {} } }, {
    hostContext: { theme, platform: 'web', displayMode: 'inline', availableDisplayModes: ['inline'], styles: { variables } },
  });
  bridge.oncalltool = (params) => window.callTool(params);
  bridge.onmessage = async ({ content }) => (await window.said(content.map((c) => c.text).join('\\n')));
  bridge.onopenlink = async ({ url }) => (await window.opened(url), {});
  bridge.onsizechange = ({ height }) => { if (height) frame.style.height = height + 'px'; };
  bridge.oninitialized = async () => {
    await bridge.sendToolInput({ arguments: input });
    await bridge.sendToolResult(result);
  };
  await bridge.connect(new PostMessageTransport(frame.contentWindow, frame.contentWindow));
  frame.srcdoc = html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">');
};`;

export async function chat(context, client) {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [{ name: 'chat', resolveId: (id) => (id === 'chat.js' ? id : null), load: (id) => (id === 'chat.js' ? script : null) }],
    build: { write: false, target: 'es2022', rollupOptions: { input: 'chat.js' }, modulePreload: false },
  });
  const { code } = result.output[0];
  const page = await context.newPage();
  const said = [],
    opened = [],
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  let refuse = false;
  await page.exposeFunction('callTool', ({ name, arguments: input }) => client.callTool({ name, arguments: input }));
  await page.exposeFunction('said', (text) => (refuse ? { isError: true } : (said.push(text), {})));
  await page.exposeFunction('opened', (url) => void opened.push(url));
  await page.goto('about:blank');
  await page.addScriptTag({ content: code, type: 'module' });
  await page.waitForFunction(() => 'mount' in window);
  const { tools } = await client.listTools();
  return {
    page,
    card: page.frameLocator('iframe'),
    said,
    opened,
    errors,
    refuse: (on) => (refuse = on),
    // Show the card of a tool call that has been made
    async show(name, input, answer, theme = 'light') {
      const uri = tools.find((t) => t.name === name)._meta.ui.resourceUri;
      const [{ text: html, mimeType }] = (await client.readResource({ uri })).contents;
      if (mimeType !== 'text/html;profile=mcp-app') throw Error('Wrong type of card: ' + mimeType);
      await page.evaluate((it) => window.mount(it), { html, policy, input, result: answer, theme, variables: colors[theme] });
      await page.frameLocator('iframe').locator('h1, .note').first().waitFor();
      await page.waitForTimeout(250);
    },
  };
}
