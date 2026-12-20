import type * as T from 'three';
import { isEngine } from '../railway/catalog.ts';
import type { Copy, Edit, Layout, Workshop } from '../railway/layout.ts';
import type { Navigation } from '../render/navigation.ts';
import type { Train } from '../vehicles/train.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { Studio } from '../render/studio.ts';
import { Portraits } from '../render/portraits.ts';
import { Selection } from '../render/selection.ts';
import { Collection, type Choice } from './collection.ts';
import { TrainStrip } from './train-strip.ts';
import { ModelEditor, modelName, choiceList } from './model-editor.ts';
import { $, button, workspace } from './workspace.ts';
import { icon, type Icon } from './icons.ts';
import './builder.css';
import './inspector.css';
import './compact.css';

interface Actions {
  resize: () => void;
  run: (selected: string) => void;
  show: (layout: Layout) => void;
  redraw: () => void;
}
type Intent = { replace: string } | { at: number };

export class Builder {
  private root = workspace();
  private db: Workshop;
  private hooks: Actions;
  private selected = '';
  private strip: TrainStrip;
  private collection: Collection;
  private editor: ModelEditor;
  private sceneSelection: Selection;
  private toastTimer = 0;
  private intent?: Intent;
  private proposal?: { edit: Edit; choice: Choice; layout: Layout };
  private guide = $<HTMLDialogElement>('build-guide');
  private menu = $('car-menu');
  private toolbar = $('car-tools');
  readonly studio: Studio;
  inspecting = false;
  get active() {
    return !this.root.hidden;
  }
  get viewport() {
    return $(this.inspecting ? 'model-window' : 'board-window');
  }

  constructor(
    db: Workshop,
    scene: T.Scene,
    renderer: T.WebGLRenderer,
    nav: Navigation,
    train: Train,
    library: ModelLibrary,
    hooks: Actions,
  ) {
    this.db = db;
    this.hooks = hooks;
    const portraits = new Portraits(renderer, scene.environment, library);
    this.studio = new Studio($('orbit-surface'), library, scene.environment);
    this.sceneSelection = new Selection(scene, renderer.domElement, nav, train, library, (id) =>
      this.select(id, false),
    );
    this.strip = new TrainStrip(portraits, {
      select: (id) => this.select(id),
      insert: (at) => this.start({ at }),
      commit: (cmd) => this.commit(cmd),
    });
    this.collection = new Collection(db, portraits, this.strip, {
      select: (id) => this.select(id),
      choose: (c) => this.choose(c),
      cancel: () => this.cancel(),
      quick: (choice) => {
        if (isEngine(choice.model)) {
          this.selected = db.current.train[0].id;
          this.start({ replace: this.selected });
          this.choose(choice);
        } else this.commit({ type: 'insert', at: db.current.train.length, item: choice });
      },
    });
    this.editor = new ModelEditor(db, this.studio, portraits, {
      close: (edit) => this.exitViewer(edit),
      redraw: hooks.redraw,
      toast: (s) => this.toast(s),
    });
    $('run-tab').onclick = () => this.leave();
    $('build-tab').onclick = () => this.back();
    $('undo').onclick = () => this.history(false);
    $('redo').onclick = () => this.history(true);
    $('build-help').onclick = () => {
      $<HTMLButtonElement>('reset-layout').hidden = this.inspecting;
      this.guide.showModal();
    };
    $('close-guide').onclick = () => this.guide.close();
    $('reset-layout').onclick = () => {
      this.guide.close();
      this.commit({ type: 'reset' });
    };
    document.addEventListener('keydown', (e) => this.hotkeys(e));
    document.addEventListener('pointerdown', (e) => {
      if (e.target instanceof Element && !e.target.closest('#car-menu, #more-actions'))
        this.menu.hidden = true;
    });
    // The thin fascia uses the same timber texture as the workshop table.
    const top = scene.userData.worktop as HTMLCanvasElement;
    if (top) this.root.style.setProperty('--worktop', 'url(' + top.toDataURL('image/webp', 0.968) + ')');
  }

  private toast(message: string) {
    const toast = $('builder-toast');
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (toast.hidden = true), 2250);
    this.warning();
  }
  private warning() {
    $('storage-warning').hidden = !this.db.warning;
    $('storage-warning').textContent = this.db.warning;
  }
  open(id?: string, modelId?: string | null) {
    this.root.hidden = false;
    this.selected = id ?? (this.db.current.train[1] ?? this.db.current.train[0]).id;
    this.hooks.resize();
    this.warning();
    this.refresh();
    const model = modelId && choiceList(this.db).find((c) => c.id === modelId);
    if (model) this.inspect(model);
  }
  private leave() {
    const run = () => {
      if (this.inspecting) this.exitViewer();
      if (this.intent) this.cancel();
      this.root.hidden = true;
      this.sceneSelection.clear();
      this.hooks.run(this.selected);
    };
    if (this.inspecting) this.editor.leave(run);
    else run();
  }
  private back() {
    if (!this.menu.hidden) this.menu.hidden = true;
    else if (this.inspecting) this.editor.leave(() => this.exitViewer());
    else if (this.intent) this.cancel();
    else this.select(this.selected);
  }
  private hotkeys(e: KeyboardEvent) {
    if (e.defaultPrevented || !this.active || this.root.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.back();
      return;
    }
    if (
      (e.target instanceof HTMLInputElement && ['search', 'text'].includes(e.target.type)) ||
      e.target instanceof HTMLSelectElement
    )
      return;
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
      e.preventDefault();
      this.history(e.shiftKey);
      return;
    }
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code === 'KeyB' && !e.repeat) {
      e.preventDefault();
      this.leave();
    } else if (e.key === '?') $('build-help').click();
    else if (!this.inspecting && !this.intent) {
      const car = this.db.current.train.findIndex((c) => c.id === this.selected);
      if (e.key === 'Delete' && car > 0 && !e.repeat) this.commit({ type: 'remove', id: this.selected });
      if (e.key === '/' && !e.repeat) {
        e.preventDefault();
        $('find-model').focus();
      }
    }
  }

  private select(id: string, reframe = true) {
    this.stopPreview();
    this.selected = id;
    this.refresh(reframe);
  }
  private start(intent: Intent) {
    this.stopPreview();
    this.intent = intent;
    const replace = 'replace' in intent;
    const target = replace ? this.db.current.train.find((c) => c.id === intent.replace)! : undefined;
    this.collection.chooseFor(
      target && isEngine(target.model) ? 'Locomotives' : 'Wagons',
      target
        ? 'Replace ' + modelName(target).toLowerCase()
        : !replace && intent.at === this.db.current.train.length
          ? 'Add a wagon'
          : 'Insert a wagon',
    );
    this.refresh(false);
    $('collection').querySelector<HTMLButtonElement>('.tile')?.focus({ preventScroll: true });
  }
  private choose(choice: Choice) {
    if (!this.intent) {
      this.inspect(choice);
      return;
    }
    const edit: Edit =
      'replace' in this.intent
        ? { type: 'replace', item: choice, id: this.intent.replace }
        : { type: 'insert', item: choice, at: this.intent.at };
    try {
      const layout = this.db.preview(edit);
      this.proposal = { edit, choice, layout };
      this.hooks.show(layout);
      this.refresh();
    } catch (error) {
      this.toast((error as Error).message);
    }
  }
  private stopPreview() {
    if (this.proposal) this.hooks.show(this.db.current);
    this.proposal = this.intent = undefined;
    this.collection.stop();
  }
  private cancel() {
    const reframe = !!this.proposal;
    this.stopPreview();
    this.refresh(reframe);
  }

  private inspect(item: Copy & { name?: string }, target?: Copy, at?: number) {
    $('builder-toast').hidden = true;
    this.menu.hidden = true;
    this.inspecting = true;
    this.root.classList.add('viewing');
    $('model-view').hidden = false;
    $('board-view').hidden = true;
    this.hooks.resize();
    this.editor.open(item, target, at);
    this.hooks.redraw();
  }
  private exitViewer(cmd?: Edit) {
    this.studio.close();
    this.inspecting = false;
    this.root.classList.remove('viewing');
    $('model-view').hidden = true;
    $('board-view').hidden = false;
    this.hooks.resize();
    if (cmd) this.commit(cmd);
    else this.refresh(false);
    $('railway').focus({ preventScroll: true });
  }

  private commit(cmd: Edit) {
    const before = this.db.current;
    try {
      this.db.commit(cmd);
    } catch (error) {
      this.toast((error as Error).message);
      return;
    }
    const layout = this.db.current;
    this.proposal = this.intent = undefined;
    this.collection.stop();
    if (cmd.type === 'insert') this.selected = layout.train[cmd.at].id;
    else if (cmd.type === 'remove') {
      const i = before.train.findIndex((c) => c.id === cmd.id);
      this.selected = layout.train[Math.min(i, layout.train.length - 1)].id;
    } else if (cmd.type === 'reset') this.selected = layout.train[0].id;
    else if ('id' in cmd && cmd.type !== 'forget') this.selected = cmd.id;
    this.hooks.show(layout);
    this.refresh(cmd.type !== 'finish' || this.selected !== this.lastFocus);
    const message = {
      move: 'Wagon moved',
      remove: 'Wagon removed',
      insert: 'Wagon added',
      replace: 'Vehicle replaced',
      finish: 'Finish applied',
      forget: 'Variant removed',
      reset: 'Starting layout restored',
      save: 'Variant saved',
    };
    this.toast(message[cmd.type]);
  }
  private history(redo: boolean) {
    if (this.inspecting) {
      this.editor.step(redo);
      return;
    }
    this.stopPreview();
    if (redo) this.db.redo();
    else this.db.undo();
    this.hooks.show(this.db.current);
    this.refresh();
    this.toast(redo ? 'Change redone' : 'Change undone');
  }

  private lastFocus = '';
  private refresh(reframe = true) {
    this.menu.hidden = true;
    const layout = this.proposal?.layout ?? this.db.current;
    const target = this.proposal?.edit;
    const id = target?.type === 'insert' ? layout.train[target.at].id : this.selected;
    const item = [...layout.train, ...layout.scenery].find((s) => s.id === id) ?? layout.train[0];
    if (!this.proposal) this.selected = item.id;
    this.collection.draw(item.id, this.proposal?.choice);
    this.strip.draw(layout.train, item.id, !!this.intent);
    this.actions(item, layout);
    this.sceneSelection.focus(item, reframe);
    this.lastFocus = item.id;
    $<HTMLButtonElement>('undo').disabled = !this.db.canUndo;
    $<HTMLButtonElement>('redo').disabled = !this.db.canRedo;
    this.hooks.redraw();
  }

  private actions(item: Copy, layout: Layout) {
    const bar = this.toolbar;
    const index = layout.train.findIndex((c) => c.id === item.id);
    const name = modelName(item);
    bar.hidden = false;
    const title = '<strong>' + name + '</strong>';
    if (this.intent) {
      const proposal = this.proposal;
      const label = 'replace' in this.intent ? 'Replace' : 'Add wagon';
      bar.innerHTML =
        (proposal ? title : '<strong>Choose from catalog</strong>') +
        (proposal
          ? button('accept', 'done', label, label) + button('preview-edit', 'edit', 'Edit preview')
          : '') +
        button('cancel-edit', 'close', 'Cancel preview', 'Cancel');
      $('cancel-edit').onclick = () => this.cancel();
      if (proposal) {
        $('accept').onclick = () => this.commit(proposal.edit);
        $('preview-edit').onclick = () => {
          const edit = proposal.edit;
          this.inspect(
            proposal.choice,
            edit.type === 'replace' ? this.db.current.train[index] : undefined,
            edit.type === 'insert' ? edit.at : undefined,
          );
        };
      }
    } else {
      bar.innerHTML =
        title +
        (index >= 0 ? button('replace', 'replace', 'Replace', 'Replace') : '') +
        button('edit', 'edit', 'Edit', 'Edit') +
        (index >= 0 ? button('more-actions', 'more', 'More actions') : '');
      $('edit').onclick = () => this.inspect(item, item);
      if (index < 0) return;
      $('replace').onclick = () => this.start({ replace: item.id });
      $('more-actions').onclick = () => {
        if (!this.menu.hidden) {
          this.menu.hidden = true;
          return;
        }
        this.menu.replaceChildren();
        const option = (label: string, image: Icon, action: () => void, disabled = false) => {
          const b = document.createElement('button');
          b.innerHTML = icon(image) + label;
          b.onclick = action;
          b.disabled = disabled;
          this.menu.append(b);
        };
        option('Insert wagon after', 'add', () => this.start({ at: index + 1 }));
        if (index > 0) {
          option('Duplicate wagon', 'copy', () => this.commit({ type: 'insert', item, at: index + 1 }));
          option(
            'Move earlier',
            'back',
            () => this.commit({ type: 'move', id: item.id, to: index - 1 }),
            index === 1,
          );
          option(
            'Move later',
            'forward',
            () => this.commit({ type: 'move', id: item.id, to: index + 1 }),
            index === layout.train.length - 1,
          );
          option('Remove from train', 'delete', () => this.commit({ type: 'remove', id: item.id }));
        }
        this.menu.hidden = false;
        this.positionMenu();
        this.menu.querySelector('button')!.focus({ preventScroll: true });
      };
    }
  }
  private positionMenu() {
    const box = this.toolbar.getBoundingClientRect(),
      area = this.viewport.getBoundingClientRect();
    this.menu.style.left = Math.max(6, box.right - area.x - this.menu.offsetWidth) + 'px';
    this.menu.style.top =
      Math.max(6, Math.min(box.bottom - area.top + 7, area.height - this.menu.offsetHeight - 6)) + 'px';
  }
  update() {
    if (this.inspecting) return;
    this.sceneSelection.place(this.toolbar);
  }
  resize(w: number, h: number) {
    if (this.inspecting) {
      this.studio.resize(w, h);
      this.editor.resize();
    } else {
      this.sceneSelection.resize();
      if (!this.menu.hidden) this.positionMenu();
    }
  }
}
