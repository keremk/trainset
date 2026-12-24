// Start a layout with an AI app: say what to build, then carry on in the app with that request
// filled in. An app that isn't connected yet is connected on the way, once.
//
// Links that fill in a request, checked in December 2026:
// claude.ai/code https://code.claude.com/docs/en/web-quickstart#pre-fill-sessions and, for its phone
// app, https://code.claude.com/docs/en/mobile#start-a-session-from-a-link
// claude-cli:// https://code.claude.com/docs/en/deep-links
// codex:// https://learn.chatgpt.com/docs/reference/commands#deep-links
// ChatGPT documents no such link for the web. It fills the box and waits for the owner to send it.
// In case that changes, the last step can copy the request.
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { icon } from '../interface/icons.ts';
import { connectedApps, rememberApp, type App } from '../project/connected.ts';
import { track } from '../analytics/analytics.ts';

const address = 'https://layoutyard.com/mcp';
const copy = (text: string) =>
  `<span class="copy"><code>${text}</code><button type="button" data-copy="${text}" title="Copy" aria-label="Copy ${text}">${icon('copy')}</button></span>`;

const apps: { id: App; name: string; open: string; first?: string; connect: string }[] = [
  {
    // A landscape is code, so Claude builds it in a cloud session of Claude Code. The connector
    // belongs to the Claude account and works there, too.
    id: 'claude',
    name: 'Claude Code',
    open: 'https://claude.ai/code/new?q=',
    first: 'Choose <b>No repository</b>.',
    connect: `<p><a class="primary" target="_blank" rel="noopener" href="https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Layout%20Yard&connectorUrl=${encodeURIComponent(address)}">Add to Claude</a></p>
      <p>Choose <b>Add</b> there, then come back.</p>`,
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    open: 'https://chatgpt.com/?prompt=',
    connect: `<ol><li>In <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener">ChatGPT Plugins</a>, press plus and choose <b>Add custom MCP server</b>.</li>
      <li>Enter ${copy(address)}</li>
      <li>Choose <b>Create as a plugin</b>, then install it.</li></ol>`,
  },
  {
    id: 'claude-code',
    name: 'Claude Code CLI',
    open: 'claude-cli://open?q=',
    // The link opens a session in the home folder, so every folder needs the server.
    connect: `<p>Run this in a terminal:</p><p>${copy('claude mcp add --transport http --scope user layout-yard ' + address)}</p>`,
  },
  {
    id: 'codex',
    name: 'Codex',
    open: 'codex://new?prompt=',
    connect: `<p>Run this in a terminal:</p><p>${copy('codex mcp add layout-yard --url ' + address)}</p>
      <p>Or in <b>Settings</b>, <b>MCP servers</b>, add a <b>Streamable HTTP</b> server:</p><p>${copy(address)}</p>`,
  },
];
const ideas = [
  ['My drawing', 'Follow the drawing I’m attaching. '],
  ['Kyoto in spring', 'A Shinkansen line through Kyoto in spring.'],
  ['Welsh slate', 'A Welsh slate railway in the rain, about 1935, on a table of 2.4 × 1.2 m.'],
  ['Black Forest', 'A Black Forest branch line in autumn with a long viaduct. Keep the track under €400.'],
];
type Step = 'wish' | 'connect' | 'sent';

export function openDesign(root: HTMLElement) {
  const dialog = root.querySelector<UiDialogElement>('#design') ?? build(root);
  dialog.dispatchEvent(new Event('restart'));
  dialog.open = true;
  track('design_opened', {});
}
function build(root: HTMLElement) {
  // On a phone the keyboard would cover the rest.
  const focus = matchMedia('(hover: hover)').matches ? '#wish' : 'content';
  root.insertAdjacentHTML(
    'beforeend',
    modal(
      'design',
      modalHead('', 'close-design', 'Close') +
        `<section data-step="wish">
          <textarea id="wish" rows="4" maxlength="1200" aria-label="What would you like to build?" placeholder="Where it runs, when, and the size of your table"></textarea>
          <div class="ideas">${ideas.map(([name], i) => `<button type="button" data-idea="${i}">${name}</button>`).join('')}</div>
          <div class="segments" role="group" aria-label="AI app">${apps.map((a) => `<button type="button" data-app="${a.id}">${a.name}</button>`).join('')}</div>
          <a class="primary" data-go></a><button type="button" class="primary" id="connect-app"></button>
        </section>
        <section data-step="connect">
          ${apps.map((a) => `<div data-connect="${a.id}">${a.connect}</div>`).join('')}
          <div class="actions"><button type="button" class="plain" data-back>Back</button><a class="plain" data-go></a></div>
        </section>
        <section data-step="sent">
          <p id="next"></p>
          <p>Request missing? <button type="button" class="link" id="copy-wish">Copy your request</button></p>
          <p>Layout Yard missing? <button type="button" class="link" id="connect-again">Connect again</button></p>
        </section>
        <p id="copied" role="status"></p>`,
      focus,
    ),
  );
  const dialog = root.querySelector<UiDialogElement>('#design')!;
  const $ = <E extends HTMLElement>(q: string) => dialog.querySelector<E>(q)!;
  const every = <E extends HTMLElement>(q: string) => dialog.querySelectorAll<E>(q);
  const wish = $<HTMLTextAreaElement>('#wish');
  let app = apps[0],
    sent = '';

  const request = () => {
    const text = wish.value.trim();
    return text
      ? 'Use the Layout Yard connector to design this model railway: ' + text
      : 'Use the Layout Yard connector to design a model railway with me.';
  };
  const link = () => {
    for (const a of every<HTMLAnchorElement>('[data-go]')) a.href = app.open + encodeURIComponent(request());
  };
  function choose(id: App) {
    app = apps.find((a) => a.id === id)!;
    const connected = connectedApps().includes(id);
    for (const b of every('[data-app]')) b.setAttribute('aria-pressed', String(b.dataset.app === id));
    for (const how of every('[data-connect]')) how.hidden = how.dataset.connect !== id;
    for (const a of every<HTMLAnchorElement>('[data-go]')) {
      a.textContent = 'Open in ' + app.name;
      // Another app takes its own kind of link. A new tab for it would stay empty.
      a.target = app.open.startsWith('https:') ? '_blank' : '';
      a.rel = 'noopener';
    }
    $('#connect-app').textContent = 'Connect ' + app.name;
    $('[data-step=wish] [data-go]').hidden = !connected;
    $('#connect-app').hidden = connected;
    link();
  }
  function show(step: Step) {
    for (const section of every('[data-step]')) section.hidden = section.dataset.step !== step;
    $('ui-dialog-title').textContent = {
      wish: 'What would you like to build?',
      connect: 'Connect ' + app.name,
      sent: 'Send it in ' + app.name,
    }[step];
    emphasize(false);
  }
  // One main button at a time: first the one that connects, then the one that goes on.
  function emphasize(tried: boolean) {
    const [connect, go] = [$(`[data-connect="${app.id}"] a.primary, [data-connect="${app.id}"] a.plain`), $('.actions [data-go]')];
    const first = !!connect && !tried;
    connect?.classList.toggle('primary', first);
    connect?.classList.toggle('plain', !first);
    go.classList.toggle('primary', !first);
    go.classList.toggle('plain', first);
  }

  wish.oninput = link;
  for (const b of every('[data-idea]'))
    b.onclick = () => {
      const text = ideas[Number(b.dataset.idea)][1];
      // Never lose what the owner wrote.
      const own = wish.value.trim() && wish.value !== sent && !ideas.some(([, idea]) => idea.trim() === wish.value.trim());
      wish.value = own ? wish.value.trimEnd() + '\n' + text : text;
      wish.focus();
      link();
    };
  for (const b of every('[data-app]')) b.onclick = () => choose(b.dataset.app as App);
  $('#connect-app').onclick = $('#connect-again').onclick = () => {
    show('connect');
    track('connect_opened', { app: app.id });
    $(`[data-connect="${app.id}"] :is(a, button)`).focus();
  };
  for (const a of every('[data-connect] a')) a.addEventListener('click', () => emphasize(true));
  $('[data-back]').onclick = () => {
    choose(app.id);
    show('wish');
    wish.focus();
  };
  for (const a of every('[data-go]'))
    a.onclick = () => {
      rememberApp(app.id);
      track('design_sent', { app: app.id });
      sent = wish.value;
      $('#next').innerHTML = [
        app.first,
        /draw|sketch|photo|picture/i.test(sent) && 'Add your drawing.',
        `${app.name} then gives you a link to watch it grow here.`,
      ]
        .filter(Boolean)
        .join(' ');
      show('sent');
      $('#copy-wish').focus();
    };
  let timer = 0;
  const copyText = async (text: string) => {
    const done = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    $('#copied').textContent = done ? 'Copied' : 'Select the text and copy it.';
    clearTimeout(timer);
    timer = window.setTimeout(() => ($('#copied').textContent = ''), 2500);
  };
  for (const b of every('[data-copy]')) b.onclick = () => copyText(b.dataset.copy!);
  $('#copy-wish').onclick = () => copyText(request());
  dialog.addEventListener('restart', () => {
    choose(connectedApps()[0] ?? app.id);
    show('wish');
  });
  return dialog;
}
