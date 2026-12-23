// Save a copy of a layout, or delete it.
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { download, remove, type Kept } from '../project/store.ts';

export function manage(root: HTMLElement, { id, draft, saved }: Kept) {
  root.querySelector('#manage')?.remove();
  const title = draft?.title ?? 'New layout';
  const when = new Date(saved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  root.insertAdjacentHTML(
    'beforeend',
    modal(
      'manage',
      modalHead(title, 'close-manage', 'Close') +
        `<div id="keep-or-go"><p>This layout is kept in this browser only. It last changed on ${when}. A file keeps it safe, and opens it in another browser.</p>
        <div class="actions"><button type="button" id="ask-delete">Delete layout</button>${draft ? '<button type="button" id="save-file" class="primary">Download file</button>' : ''}</div></div>
        <div id="really" hidden><p>Delete ${title}? Its track, scenery and your own changes are removed from this browser. You can’t undo this.</p>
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
  if (draft) $('#save-file').onclick = () => download(draft);
  $('#ask-delete').onclick = () => ask(true);
  $('#keep-it').onclick = () => ask(false);
  $('#delete-it').onclick = async () => {
    await remove(id);
    location.replace(location.pathname);
  };
  dialog.open = true;
}
