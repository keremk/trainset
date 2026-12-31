// The AI apps that Layout Yard works with, and how a request gets into them.
//
// Links that fill in a request, checked in December 2026:
// claude.ai/code https://code.claude.com/docs/en/web-quickstart#pre-fill-sessions and, for its phone
// app, https://code.claude.com/docs/en/mobile#start-a-session-from-a-link
// claude-cli:// https://code.claude.com/docs/en/deep-links
// codex:// https://learn.chatgpt.com/docs/reference/commands#deep-links
// ChatGPT documents no such link for the web. It fills the box and waits for the owner to send it.
// In case that changes, the owner can always copy the request.
import { icon } from '../interface/icons.ts';
import type { App } from '../project/connected.ts';

// The page and the AI app meet at our connector. The offline file has no way to get there.
export const reachable = globalThis.location?.protocol !== 'file:';

const address = 'https://layoutyard.com/mcp';
const copy = (text: string) =>
  `<span class="copy"><code>${text}</code><button type="button" data-copy="${text}" title="Copy" aria-label="Copy ${text}">${icon('copy')}</button></span>`;

export interface AiApp {
  id: App;
  name: string;
  // Who answers there
  by: string;
  open: string;
  first?: string;
  connect: string;
}
export const aiApps: AiApp[] = [
  {
    // A landscape is code, so Claude builds it in a cloud session of Claude Code. The connector
    // belongs to the Claude account and works there, too.
    id: 'claude',
    name: 'Claude Code',
    by: 'Claude',
    open: 'https://claude.ai/code/new?q=',
    first: 'Choose <b>No repository</b>.',
    connect: `<p><a class="primary" target="_blank" rel="noopener" href="https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Layout%20Yard&connectorUrl=${encodeURIComponent(address)}">Add to Claude</a></p>
      <p>Choose <b>Add</b> there, then come back.</p>`,
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    by: 'ChatGPT',
    open: 'https://chatgpt.com/?prompt=',
    connect: `<ol><li>In <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener">ChatGPT Plugins</a>, press plus and choose <b>Add custom MCP server</b>.</li>
      <li>Enter ${copy(address)}</li>
      <li>Choose <b>Create as a plugin</b>, then install it.</li></ol>`,
  },
  {
    id: 'claude-code',
    name: 'Claude Code CLI',
    by: 'Claude',
    open: 'claude-cli://open?q=',
    // The link opens a session in the home folder, so every folder needs the server.
    connect: `<p>Run this in a terminal:</p><p>${copy('claude mcp add --transport http --scope user layout-yard ' + address)}</p>`,
  },
  {
    id: 'codex',
    name: 'Codex',
    by: 'Codex',
    open: 'codex://new?prompt=',
    connect: `<p>Run this in a terminal:</p><p>${copy('codex mcp add layout-yard --url ' + address)}</p>
      <p>Or in <b>Settings</b>, <b>MCP servers</b>, add a <b>Streamable HTTP</b> server:</p><p>${copy(address)}</p>`,
  },
];
export const appOf = (id: App) => aiApps.find((a) => a.id === id)!;
// The others are programs on this computer. Their own link brings them to the front.
export const online = (app: AiApp) => app.open.startsWith('https:');

// ---- A window beside this one

interface Area {
  left: number;
  top: number;
  width: number;
  height: number;
}
// In the free space next to this window. Without any, over its right edge, so that the model on the left
// stays in sight. "covered" is how much of this window it hides.
export function place(screen: Area, own: Area): Area & { covered: number } {
  const width = Math.round(Math.min(620, Math.max(430, screen.width * 0.36))),
    right = own.left + own.width,
    end = screen.left + screen.width,
    left = end - right >= width ? right : own.left - screen.left >= width ? own.left - width : end - width,
    top = Math.max(screen.top, own.top);
  return { left, top, width, height: Math.min(own.height, screen.top + screen.height - top), covered: left >= own.left ? Math.max(0, right - left) : 0 };
}
// Only during a click. A browser blocks a window that waits for an answer first, so it opens empty and
// gets its address later. A phone has no windows next to each other and opens a tab.
export function openBeside(name: string) {
  const area = screen as Screen & { availLeft?: number; availTop?: number },
    beside = matchMedia('(hover: hover)').matches,
    { left, top, width, height, covered } = place(
      { left: area.availLeft ?? 0, top: area.availTop ?? 0, width: area.availWidth, height: area.availHeight },
      { left: screenX, top: screenY, width: outerWidth, height: outerHeight },
    );
  // The height is that of the page, without the title bar.
  const opened = window.open('', '_blank', beside ? `popup,left=${left},top=${top},width=${width},height=${height - 60}` : '');
  if (!opened) return;
  try {
    const { document } = opened;
    document.title = name;
    document.body.textContent = 'Opening ' + name + '…';
    Object.assign(document.body.style, { margin: '0', height: '100vh', display: 'grid', placeItems: 'center', font: '500 15px system-ui,sans-serif', color: '#f3efe4', backgroundColor: '#262b28' });
  } catch {
    // It only stays empty for a moment.
  }
  opened.opener = null;
  return {
    covered: beside ? covered : 0,
    go: (url: string) => opened.location.replace(url),
    close: () => opened.close(),
  };
}
