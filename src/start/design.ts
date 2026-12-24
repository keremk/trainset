// How to start a layout from an AI app: connect it once, ask, then talk about the track there.
// The steps follow the setup guides of Claude, ChatGPT and Codex as of December 2026.
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { icon } from '../interface/icons.ts';

const address = 'https://layoutyard.com/mcp';
const copy = (text: string) =>
  `<span class="copy"><code>${text}</code><button type="button" data-copy="${text}" title="Copy" aria-label="Copy ${text}">${icon('copy')}</button></span>`;
const link = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

const apps = [
  {
    id: 'claude',
    name: 'Claude',
    steps: `<p><a class="main" target="_blank" rel="noopener" href="https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Layout%20Yard&connectorUrl=${encodeURIComponent(address)}">Add to Claude</a></p>
      <p>Claude opens with the address filled in. Check it, then choose <b>Add</b>. It works on the web, on your computer and on your phone. On a Team or Enterprise plan, an Owner adds it for everyone.</p>`,
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    steps: `<ol><li>Open ${link('https://chatgpt.com/plugins', 'ChatGPT Plugins')}, press the plus button and choose <b>Add custom MCP server</b>.</li>
      <li>Name it Layout Yard and enter this address: ${copy(address)}</li>
      <li>It needs no sign-in. Read the warning, continue, and choose <b>Create as a plugin</b>. Then install the plugin.</li></ol>
      <p>Your account or workspace may not allow custom servers.</p>`,
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    steps: `<p>Run this in a terminal, then start a new session:</p><p>${copy('claude mcp add --transport http layout-yard ' + address)}</p>`,
  },
  {
    id: 'codex',
    name: 'Codex',
    steps: `<p>Run this in a terminal, then start a new session:</p><p>${copy('codex mcp add layout-yard --url ' + address)}</p>
      <p>Or open <b>Settings</b>, <b>MCP servers</b>, <b>Add server</b> in the ChatGPT desktop app. Choose <b>Streamable HTTP</b> and enter ${copy(address)}</p>`,
  },
];
const ideas = [
  'Use Layout Yard to turn my drawing into a track. A Shinkansen line through Kyoto in spring.',
  'Design a Layout Yard layout for a table of 2.4 × 1.2 m: a Welsh slate railway in the rain, about 1935.',
  'Use Layout Yard to build a Black Forest branch line in autumn with a long viaduct. Keep the track under €400.',
];

export function openDesign(root: HTMLElement) {
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  if (!$('#design')) {
    root.insertAdjacentHTML(
      'beforeend',
      modal(
        'design',
        modalHead('Design with AI', 'close-design', 'Close') +
          `<section><h3>1. Connect your AI app, once</h3>
          <div class="segments" role="group" aria-label="AI app">${apps.map((a, i) => `<button type="button" data-app="${a.id}" aria-pressed="${!i}">${a.name}</button>`).join('')}</div>
          ${apps.map((a, i) => `<div data-steps="${a.id}"${i ? ' hidden' : ''}>${a.steps}
          <p><b>Sound effects</b> come with every layout. ${a.id.startsWith('claude')
            ? a.name + ' can choose built-in sounds but may be unable to generate new ones. '
            : ''}For new recordings, ask Codex with the Sound plugin. Your browser saves them with the layout.</p></div>`).join('')}</section>
          <section><h3>2. Ask for a layout</h3><p>Add a photo of your drawing if you have one. A rough line is enough. For example:</p>
          <ul class="ideas">${ideas.map((text) => `<li><button type="button" data-copy="${text}"><span>${text}</span>${icon('copy')}</button></li>`).join('')}</ul></section>
          <section><h3>3. Say yes to the track</h3><p>Your AI app asks about your table, then shows you the track with its price and a link to see it here. Say yes in the chat, and it builds the scenery while you watch. Keep this page open until it’s done.</p><p>Keep the link private. Your browser saves the layout. The online draft expires 30 days after the last change.</p></section>
          <p id="copied" role="status"></p>`,
      ),
    );
    for (const b of root.querySelectorAll<HTMLElement>('#design [data-app]'))
      b.onclick = () => {
        for (const other of root.querySelectorAll<HTMLElement>('#design [data-app]'))
          other.setAttribute('aria-pressed', String(other === b));
        for (const steps of root.querySelectorAll<HTMLElement>('#design [data-steps]'))
          steps.hidden = steps.dataset.steps !== b.dataset.app;
      };
    let timer = 0;
    for (const b of root.querySelectorAll<HTMLElement>('#design [data-copy]'))
      b.onclick = async () => {
        const done = await navigator.clipboard.writeText(b.dataset.copy!).then(
          () => true,
          () => false,
        );
        $('#copied').textContent = done ? 'Copied' : 'Select the text and copy it.';
        clearTimeout(timer);
        timer = window.setTimeout(() => ($('#copied').textContent = ''), 2500);
      };
  }
  $<UiDialogElement>('#design').open = true;
}
