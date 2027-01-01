// Rename, export, import or delete a layout of the owner.
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { layoutUrl } from '../interface/layouts.ts';
import { keep, load, remove, type Kept } from '../project/store.ts';
import { exportLayout, importLayout } from '../project/transfer.ts';
import { track } from '../analytics/analytics.ts';

type Say = (text: string) => void;

export async function exportOwn(id: string, say: Say) {
  // A tab with the layout can receive new recordings while the start page is open. Read the
  // current copy here instead of retaining every layout's audio on the start page.
  const kept = await load(id).catch(() => undefined);
  if (!kept?.draft && !kept?.copy) return location.reload();
  try {
    const name = await exportLayout(kept);
    if (!name) return;
    track('layout_file', { action: 'downloaded' });
    say(`Exported as ${name}. Bring it back any time with Import a layout.`);
  } catch (e) {
    console.warn(e);
    say('The layout could not be exported. Try another folder.');
  }
}

export async function renameOwn(id: string, title: string): Promise<Kept> {
  const kept = await load(id);
  if (!kept) throw Error('This layout is no longer in this browser.');
  const { copy, draft, named } = kept;
  const change = copy
    ? { copy: { ...copy, title } }
    : { draft: { ...draft!, title }, named: { title, instead: named?.title === draft!.title ? named.instead : draft!.title } };
  await keep({ id, ...change }, { create: false });
  return { ...kept, ...change };
}

export async function importOwn(file: File, say: Say) {
  try {
    const { id, draft } = await importLayout(file);
    track('layout_file', { action: 'opened' });
    const finished = !draft || (draft.track && draft.approved === draft.track.revision && Object.keys(draft.files).length);
    location.assign(layoutUrl(id, finished ? 'play' : 'track'));
  } catch (e) {
    // Keep browser and parser diagnostics out of the message shown to the player.
    if (e instanceof Error && e.name === 'Error') say(e.message);
    else say('We couldn’t read this layout. Try downloading it again.');
  }
}

export async function askDelete(root: HTMLElement, id: string) {
  const kept = await load(id).catch(() => undefined);
  if (!kept) return location.reload();
  const { draft = kept.copy } = kept;
  root.querySelector('#manage')?.remove();
  root.insertAdjacentHTML(
    'beforeend',
    modal(
      'manage',
      modalHead(`Delete ${draft?.title ?? 'New layout'}?`, 'close-manage', 'Close') +
        `<p>${kept.copy ? 'Your copy and all your changes are removed from this browser. The starter stays.' : draft ? 'Its track, scenery, sounds and your own changes are removed from this browser.' : 'It is removed from this browser.'} You can’t undo this.</p>
        ${draft ? '<p>To keep a copy, export it first.</p>' : ''}
        <p id="manage-reply" role="status"></p>
        <div class="actions">${draft ? '<button type="button" id="export-first">Export layout</button>' : ''}<button type="button" id="keep-it">Keep it</button><button type="button" id="delete-it">Delete layout</button></div>`,
      '#keep-it',
    ),
  );
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const dialog = $<UiDialogElement>('#manage');
  const say: Say = (text) => ($('#manage-reply').textContent = text);
  if (draft) $('#export-first').onclick = () => exportOwn(id, say);
  $('#keep-it').onclick = () => (dialog.open = false);
  $('#delete-it').onclick = async () => {
    try {
      await remove(id);
    } catch {
      return say('This browser could not delete the layout. Reload the page and try again.');
    }
    // Back to the page it was deleted from
    location.replace(location.pathname + (root.classList.contains('yard') ? '?layouts' : ''));
  };
  dialog.open = true;
}
