// Beside the track: what the design tool proposed, and the owner's answer to it.
import { icon } from '../interface/icons.ts';
import type { Network } from '../track/network.ts';
import type { Draft, Suggestion } from './draft.ts';
import { factsOf } from './facts.ts';
import type { Live } from './live.ts';
import { download, keep, load } from './store.ts';

const order: Suggestion['kind'][] = ['train', 'building', 'people', 'scenery'];
const kinds = { train: 'Train', building: 'Buildings', people: 'People', scenery: 'Scenery' };

export interface Proposal {
  draft: Draft;
  track: Network;
  live?: Live;
  // Open the finished scenery
  scenery: () => void;
}
// Names in a draft were cleaned when it was read, so they are safe in markup.
export function proposal(panel: HTMLElement, { draft, track, live, scenery }: Proposal) {
  const version = draft.track!,
    approved = draft.approved === version.revision,
    who = draft.by ?? 'your AI app',
    built = approved && Object.keys(draft.files).length > 0;
  const { facts } = factsOf(track, version.crossings);
  const warnings = version.findings.filter((f) => f.level === 'warning');
  const { suggestions = [] } = draft.setting;
  panel.innerHTML = `
    <header><h2>${approved ? 'Track approved' : 'Track proposal'}</h2>
      <p>Version ${version.revision}${draft.by ? ', from ' + draft.by : ''}</p></header>
    <dl class="facts">${facts
      .filter((f) => f.id !== 'size' && f.id !== 'length')
      .map((f) => `<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`)
      .join('')}</dl>
    ${warnings.length ? `<ul class="findings">${warnings.map((f) => `<li>${f.text}</li>`).join('')}</ul>` : ''}
    ${
      suggestions.length
        ? `<section class="ideas"><h3>Suggested for this layout</h3>${order
            .filter((kind) => suggestions.some((s) => s.kind === kind))
            .map(
              (kind) =>
                `<div><h4>${kinds[kind]}</h4><ul>${suggestions
                  .filter((s) => s.kind === kind)
                  .map((s) => `<li><b>${s.name}</b>${s.note ? `<span>${s.note}</span>` : ''}</li>`)
                  .join('')}</ul></div>`,
            )
            .join('')}</section>`
        : ''
    }
    <footer>
      <p id="reply" role="status"></p>
      <form id="wish" hidden>
        <label for="wish-text">What should change?</label>
        <textarea id="wish-text" rows="3" maxlength="2000" placeholder="Make the siding longer and move the station to the back."></textarea>
        <div><button type="button" id="wish-cancel">Cancel</button><button class="main">Send</button></div>
      </form>
      <div id="answer">
        <button type="button" id="ask-change">Ask for changes</button>
        ${
          approved
            ? `<button type="button" id="show-made" class="main">${built ? 'Show scenery' : 'Open the table'}</button>`
            : '<button type="button" id="approve" class="main">Approve track</button>'
        }
      </div>
      <button type="button" id="save-file">${icon('save')}Download layout file</button>
    </footer>`;
  const $ = <E extends HTMLElement>(id: string) => panel.querySelector<E>('#' + id)!;
  const reply = $('reply'),
    form = $<HTMLFormElement>('wish'),
    text = $<HTMLTextAreaElement>('wish-text');
  const last = draft.asked.at(-1);
  // A request is open until the next version arrives.
  if (last && last.revision + 1 >= draft.revision)
    reply.textContent = `Sent to ${who}: “${last.text}”`;
  else if (approved && !built)
    reply.textContent = `${draft.by ?? 'Your AI app'} can build the scenery now. If it has stopped, tell it to go on.`;
  const writing = (on: boolean) => {
    form.hidden = !on;
    $('answer').hidden = on;
    if (on) text.focus();
    else $('ask-change').focus();
  };
  $('ask-change').onclick = () => writing(true);
  $('wish-cancel').onclick = () => writing(false);
  form.onsubmit = async (event) => {
    event.preventDefault();
    const wish = text.value.trim();
    if (!wish) return;
    if (live?.request(wish)) return;
    // Without a connection the words can still be pasted into the chat.
    const copied = await navigator.clipboard.writeText(wish).then(
      () => true,
      () => false,
    );
    writing(false);
    reply.textContent = copied
      ? `Not connected. Your words are copied, so you can paste them to ${who}.`
      : `Not connected. Write to ${who} in your chat instead.`;
  };
  const approve = panel.querySelector<HTMLButtonElement>('#approve');
  if (approve)
    approve.onclick = () => {
      if (live?.approve(version.revision)) approve.disabled = true;
      else reply.textContent = 'Not connected. Check your internet connection, then try again.';
    };
  const made = panel.querySelector<HTMLButtonElement>('#show-made');
  if (made) made.onclick = scenery;
  $('save-file').onclick = () => download(draft);
}

// The owner's drawing stays in this browser. It lies on the table's edge for comparison.
export async function sketchCard(stage: HTMLElement, id: string) {
  const card = document.createElement('div');
  card.id = 'sketch';
  stage.append(card);
  const show = (picture?: string) => {
    card.className = picture ? 'filled' : '';
    card.innerHTML = picture
      ? `<img alt="Your drawing"><p>Your drawing<button type="button" aria-label="Remove your drawing">${icon('close')}</button></p>`
      : `<label>${icon('add')}Compare with your drawing<input type="file" accept="image/*"></label>`;
    if (picture) card.querySelector('img')!.src = picture;
    const remove = card.querySelector('button');
    if (remove) remove.onclick = () => save(undefined);
    const input = card.querySelector('input');
    if (input) input.onchange = () => input.files?.[0] && read(input.files[0]);
  };
  async function save(sketch?: string) {
    const kept = await load(id);
    if (kept) await keep({ ...kept, sketch });
    show(sketch);
  }
  async function read(file: File) {
    const picture = await createImageBitmap(file).catch(() => undefined);
    if (!picture) return;
    const scale = Math.min(1, 720 / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(picture, 0, 0, canvas.width, canvas.height);
    await save(canvas.toDataURL('image/jpeg', 0.8));
  }
  show((await load(id).catch(() => undefined))?.sketch);
}
