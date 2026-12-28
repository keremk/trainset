// Beside the track: what the design tool proposed. The owner answers it in the conversation.
import { icon } from '../interface/icons.ts';
import type { Network } from '../track/network.ts';
import type { Draft, Suggestion } from './draft.ts';
import { factsOf } from './facts.ts';
import { keep, load } from './store.ts';
import { exportLayout } from './transfer.ts';

const order: Suggestion['kind'][] = ['train', 'building', 'people', 'scenery'];
const kinds = { train: 'Train', building: 'Buildings', people: 'People', scenery: 'Scenery' };

export interface Proposal {
  draft: Draft;
  track: Network;
  // Open the finished scenery
  scenery: () => void;
}
// Names in a draft were cleaned when it was read, so they are safe in markup.
export function proposal(panel: HTMLElement, { draft, track, scenery }: Proposal) {
  const version = draft.track!,
    agreed = draft.approved === version.revision,
    built = agreed && Object.keys(draft.files).length > 0;
  const answer = !agreed
    ? `Do you like it? Say so in your chat${draft.by ? ' with ' + draft.by : ''}, and the scenery comes next. If something should change, say that there, too.`
    : built
      ? ''
      : `${draft.by ?? 'Your AI app'} is building the scenery. It appears here by itself.`;
  const { facts } = factsOf(track, version.crossings);
  const warnings = version.findings.filter((f) => f.level === 'warning');
  const { suggestions = [] } = draft.setting;
  panel.innerHTML = `
    <header><h2>${agreed ? 'Your track' : 'Track proposal'}</h2>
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
      <p id="reply" role="status">${answer}</p>
      ${agreed ? `<button type="button" id="show-made" class="main">${built ? 'Show scenery' : 'Open the table'}</button>` : ''}
      <button type="button" id="export-layout">${icon('export')}Export layout</button>
      <p id="exported" role="status"></p>
    </footer>`;
  const made = panel.querySelector<HTMLButtonElement>('#show-made');
  if (made) made.onclick = scenery;
  const exported = panel.querySelector('#exported')!;
  panel.querySelector<HTMLButtonElement>('#export-layout')!.onclick = async () => {
    try {
      // This page can hold a newer draft than a browser without free space could save.
      const name = await exportLayout({ ...(await load(draft.id).catch(() => undefined)), id: draft.id, draft });
      if (name) exported.textContent = `Exported as ${name}.`;
    } catch (e) {
      console.warn(e);
      exported.textContent = 'The layout could not be exported. Try another folder.';
    }
  };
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
    await keep({ id, sketch }, { create: false });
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
