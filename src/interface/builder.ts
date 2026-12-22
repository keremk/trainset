import type * as T from 'three';
import { isEngine, isScenery } from '../railway/catalog.ts';
import { Placement } from './placement.ts';
import type { Plots } from '../world/plots.ts';
import type { Copy, Edit, Layout, Workshop } from '../railway/layout.ts';
import type { Navigation } from '../render/navigation.ts';
import type { Train } from '../vehicles/train.ts';
import type { ModelLibrary } from '../vehicles/library.ts';
import { Studio } from '../render/studio.ts';
import { Portraits } from '../render/portraits.ts';
import { Selection } from '../render/selection.ts';
import { Collection } from './collection.ts';
import { TrainStrip } from './train-strip.ts';
import { firstBuilding } from '../railway/projects.ts';
import { choiceList } from '../railway/choices.ts';
import { ModelEditor } from './model-editor.ts';
import { modelName, type Choice } from '../railway/choices.ts';
import { $, button, workspace } from './workspace.ts';
import { icon, type Icon } from './icons.ts';

interface Actions {
  resize: () => void;
  run: (selected: string) => void;
  show: (layout: Layout, invalid?: string) => void;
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
  private placement: Placement;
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
    return $(this.inspecting ? 'model-window' : this.placement.active ? 'place-view' : 'board-window');
  }

  constructor(
    db: Workshop,
    scene: T.Scene,
    renderer: T.WebGLRenderer,
    nav: Navigation,
    train: Train,
    library: ModelLibrary,
    plots: Plots,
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
    this.placement = new Placement(db, plots, scene, renderer.domElement, nav, library, portraits, {
      enter: () => {
        if (this.intent) this.stopPreview();
        this.menu.hidden = true;
        this.sceneSelection.clear();
        this.sceneSelection.locked = true;
        $('builder-toast').hidden = true;
        hooks.resize();
      },
      exit: (id, kind) => {
        this.sceneSelection.locked = false;
        if (id) this.selected = id;
        hooks.resize();
        this.refresh(!!id);
        if (kind) this.collection.browse(false, kind);
      },
      commit: (cmd) => this.commit(cmd),
      edit: (item) => {
        this.selected = item.id;
        this.inspect(item, item);
      },
      redraw: hooks.redraw,
      show: (scenery, invalid) => hooks.show({ ...db.current, scenery }, invalid),
      canDrop: () => this.active && !this.inspecting && !this.intent,
    });
    this.collection = new Collection(db, portraits, this.strip, {
      select: (id) => this.select(id),
      choose: (c) => this.choose(c),
      cancel: () => this.cancel(),
      drag: (node, item) => this.placement.draggable(node, item),
      quick: (choice) => {
        if (isScenery(choice.model)) this.placement.add(choice);
        else if (isEngine(choice.model)) {
          this.selected = db.current.train[0].id;
          this.start({ replace: this.selected });
          this.choose(choice);
        } else this.commit({ type: 'insert', at: db.current.train.length, item: choice });
      },
    });
    this.editor = new ModelEditor(db, this.studio, portraits, {
      close: (edit) => this.exitViewer(edit),
      place: (item) => {
        this.exitViewer();
        this.placement.add(item);
      },
      redraw: hooks.redraw,
      toast: (s) => this.toast(s),
    });
    $('run-tab').onclick = () => this.leave();
    $('build-tab').onclick = () =>
      this.placement.active && !this.inspecting ? this.placement.close() : this.back();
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
  open(id?: string, modelId?: string | null, placeId?: string | null) {
    this.root.hidden = false;
    this.selected = id ?? (this.db.current.train[1] ?? this.db.current.train[0]).id;
    this.hooks.resize();
    this.warning();
    this.refresh();
    const model = modelId && choiceList(this.db).find((c) => c.id === modelId);
    if (model) this.inspect(model);
    else if (placeId != null) {
      const entry = choiceList(this.db).find((c) => c.id === (placeId || firstBuilding(this.db.rules)));
      if (entry && isScenery(entry.model)) this.placement.add(entry);
    }
  }
  beforeSwitch(action: () => void) {
    const proceed = () => {
      if (this.inspecting) this.exitViewer();
      if (this.placement.previewing) this.placement.cancel();
      if (this.intent) this.cancel();
      action();
    };
    if (this.inspecting) this.editor.leave(proceed);
    else proceed();
  }
  private leave() {
    const run = () => {
      if (this.inspecting) this.exitViewer();
      if (this.placement.active) this.placement.close();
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
    else if (this.placement.active) {
      if (this.placement.previewing) this.placement.cancel();
      else this.placement.close();
    } else if (this.intent) this.cancel();
    else this.select(this.selected);
  }
  private hotkeys(e: KeyboardEvent) {
    if (e.defaultPrevented || !this.active || document.querySelector('dialog[open]')) return;
    if (this.placement.active && !this.inspecting && !e.metaKey && !e.ctrlKey && !e.altKey) {
      this.placement.key(e);
      if (e.defaultPrevented) return;
    }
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
    else if (!this.inspecting && !this.intent && !this.placement.active) {
      const car = this.db.current.train.findIndex((c) => c.id === this.selected);
      const site = this.db.current.scenery.find((c) => c.id === this.selected && c.pose);
      if (e.code === 'KeyP' && !e.repeat) $('enter-placement').click();
      if (e.code === 'KeyR' && site && !e.repeat) this.placement.start(site, true);
      if (e.key === 'Delete' && (car > 0 || site) && !e.repeat)
        this.commit({ type: 'remove', id: this.selected });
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
    if (this.placement.active) this.root.classList.remove('placing');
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
    $('board-view').hidden = this.placement.active;
    if (this.placement.active) this.root.classList.add('placing');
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
    else if (cmd.type === 'place') this.selected = layout.scenery.at(-1)!.id;
    else if (cmd.type === 'remove') {
      const i = before.train.findIndex((c) => c.id === cmd.id);
      this.selected = layout.train[Math.max(0, Math.min(i, layout.train.length - 1))].id;
    } else if (cmd.type === 'reset') this.selected = layout.train[0].id;
    else if ('id' in cmd && cmd.type !== 'forget') this.selected = cmd.id;
    this.hooks.show(layout);
    this.refresh(cmd.type !== 'finish' || this.selected !== this.lastFocus);
    const message = {
      move: 'Wagon moved',
      remove: before.scenery.some((s) => cmd.type === 'remove' && s.id === cmd.id)
        ? 'Removed from layout'
        : 'Wagon removed',
      place: 'Placed on layout',
      relocate: 'Position saved',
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
    if (redo ? !this.db.canRedo : !this.db.canUndo) return;
    const before = this.db.current.scenery;
    if (redo) this.db.redo();
    else this.db.undo();
    const layout = this.db.current;
    this.hooks.show(layout);
    // Keep an undone move or restored piece selected, even after a deletion.
    const changed = layout.scenery.filter((s) => s.pose && !before.includes(s));
    if (changed.length === 1) this.selected = changed[0].id;
    else if (this.placement.active) this.selected = this.placement.selectedId ?? this.selected;
    if (
      !layout.scenery.some((s) => s.id === this.selected) &&
      !layout.train.some((c) => c.id === this.selected)
    )
      this.selected = layout.train[0].id;
    this.refresh();
    this.toast(redo ? 'Change redone' : 'Change undone');
  }

  private lastFocus = '';
  private refresh(reframe = true) {
    this.menu.hidden = true;
    if (this.placement.active) {
      this.placement.sync(this.selected);
      $<HTMLButtonElement>('undo').disabled = !this.db.canUndo;
      $<HTMLButtonElement>('redo').disabled = !this.db.canRedo;
      this.hooks.redraw();
      return;
    }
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
        (index >= 0
          ? button('replace', 'replace', 'Replace', 'Replace')
          : item.pose
            ? button('move-piece', 'move', 'Move', 'Move')
            : '') +
        button('edit', 'edit', 'Edit', 'Edit') +
        (index >= 0 || item.pose ? button('more-actions', 'more', 'More actions') : '');
      $('edit').onclick = () => this.inspect(item, item);
      if (index < 0 && !item.pose) return;
      if (item.pose) $('move-piece').onclick = () => this.placement.start(item);
      else $('replace').onclick = () => this.start({ replace: item.id });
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
        if (item.pose) {
          option('Rotate', 'rotate', () => this.placement.start(item, true));
          option('Duplicate', 'copy', () => this.placement.duplicate(item));
          option('Remove from layout', 'delete', () => this.commit({ type: 'remove', id: item.id }));
        } else option('Insert wagon after', 'add', () => this.start({ at: index + 1 }));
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
    if (this.placement.active) this.placement.update();
    else this.sceneSelection.place(this.toolbar);
  }
  resize(w: number, h: number) {
    if (this.inspecting) {
      this.studio.resize(w, h);
      this.editor.resize();
    } else if (this.placement.active) this.placement.resize();
    else {
      this.sceneSelection.resize();
      if (!this.menu.hidden) this.positionMenu();
    }
  }
}
