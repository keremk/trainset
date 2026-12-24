// Save a copy of a layout, or delete it.
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { download, load, remove } from '../project/store.ts';
import { track } from '../analytics/analytics.ts';

export async function manage(root: HTMLElement, id: string) {
  // A Run tab can receive new recordings while the start page is open. Read the
  // current copy here instead of retaining every layout's audio on the start page.
  const kept = await load(id).catch(() => undefined);
  if (!kept) return location.reload();
  const { draft, saved } = kept;
  root.querySelector('#manage')?.remove();
  const title = draft?.title ?? 'New layout';
  const when = new Date(saved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  root.insertAdjacentHTML(
    'beforeend',
    modal(
      'manage',
      modalHead(title, 'close-manage', 'Close') +
        `<div id="keep-or-go"><p>This browser saved the layout on ${when}. Download a file to keep a backup or open it in another browser.${draft?.sounds ? ' The file includes your custom sounds.' : ''}</p>
        <div class="actions"><button type="button" id="ask-delete">Delete layout</button>${draft ? '<button type="button" id="save-file" class="primary">Download file</button>' : ''}</div></div>
        <div id="really" hidden><p>Delete ${title}? Its track, scenery, sounds and your own changes are removed from this browser. You can’t undo this.</p>
        <div class="actions"><button type="button" id="keep-it">Keep it</button><button type="button" id="delete-it" class="primary">Delete layout</button></div></div>`,
    ),
  );
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const dialog = $<UiDialogElement>('#manage');
  const ask = (yes: boolean) => {
    $('#keep-or-go').hidden = yes;
    $('#really').hidden = !yes;
    $(yes ? '#keep-it' : '#ask-delete').focus();
  };
  if (draft) $('#save-file').onclick = () => {
    download(draft);
    track('layout_file', { action: 'downloaded' });
  };
  $('#ask-delete').onclick = () => ask(true);
  $('#keep-it').onclick = () => ask(false);
  $('#delete-it').onclick = async () => {
    await remove(id);
    location.replace(location.pathname);
  };
  dialog.open = true;
}
