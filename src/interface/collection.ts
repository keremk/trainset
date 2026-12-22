import { catalog, isEngine, isVehicle, type Category } from '../railway/catalog.ts';
import type { Workshop } from '../railway/layout.ts';
import type { Portraits } from '../render/portraits.ts';
import { choiceList } from '../railway/choices.ts';
import { catalogKey, modelDescription, modelName, type Choice } from '../railway/choices.ts';
import type { TrainStrip } from './train-strip.ts';
import { $ } from './workspace.ts';
import { icon } from './icons.ts';

interface Hooks {
  select: (id: string) => void;
  choose: (choice: Choice) => void;
  quick: (choice: Choice) => void;
  cancel: () => void;
  drag: (node: HTMLElement, item: Choice) => void;
}

export class Collection {
  private db: Workshop;
  private pictures: Portraits;
  private strip: TrainStrip;
  private hooks: Hooks;
  private query = $<HTMLInputElement>('find-model');
  private filter = $<HTMLSelectElement>('category');
  private grid = $('collection');
  private onLayout = false;
  private selected = '';
  private candidate?: Choice;
  private context?: { category: Category; label: string };
  private lastBrowse?: { text: string; filter: string; onLayout: boolean; scroll: number };
  private restoreScroll?: number;
  private lazy: IntersectionObserver;
  private thumbnails = new WeakMap<HTMLImageElement, { choice: Choice; site?: string }>();

  constructor(db: Workshop, pictures: Portraits, strip: TrainStrip, hooks: Hooks) {
    this.db = db;
    this.pictures = pictures;
    this.strip = strip;
    this.hooks = hooks;
    // Generate only visible thumbnails and a little headroom for scrolling.
    // The catalog can contain many saved liveries without instantiating each one.
    this.lazy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const img = entry.target as HTMLImageElement;
          const data = this.thumbnails.get(img);
          if (data && img.isConnected) this.pictures.fill(img, data.choice, false, data.site);
          this.lazy.unobserve(img);
        }
      },
      { root: this.grid, rootMargin: '150px 0px' },
    );
    this.query.oninput = this.filter.onchange = () => {
      this.grid.scrollTop = 0;
      this.draw(this.selected, this.candidate);
    };
    $('catalog-tab').onclick = () => this.browse(false);
    $('layout-tab').onclick = () => this.browse(true);
    $('stop-intent').onclick = hooks.cancel;
  }
  browse(onLayout: boolean, kind?: Category) {
    if (this.context) this.hooks.cancel();
    this.onLayout = onLayout;
    this.query.value = '';
    this.filter.selectedIndex = 0;
    if (kind) this.filter.value = kind;
    this.grid.scrollTop = 0;
    this.draw(this.selected);
  }
  chooseFor(category: Category, label: string) {
    this.lastBrowse ??= {
      text: this.query.value,
      filter: this.filter.value,
      onLayout: this.onLayout,
      scroll: this.grid.scrollTop,
    };
    this.onLayout = false;
    this.query.value = '';
    this.filter.value = category;
    this.grid.scrollTop = 0;
    this.context = { category, label };
  }
  stop() {
    this.context = undefined;
    this.candidate = undefined;
    if (this.lastBrowse) {
      const last = this.lastBrowse;
      this.query.value = last.text;
      this.filter.value = last.filter;
      this.onLayout = last.onLayout;
      this.restoreScroll = last.scroll;
      this.lastBrowse = undefined;
    }
  }

  draw(selected: string, candidate?: Choice) {
    this.selected = selected;
    this.candidate = candidate;
    const { train, scenery } = this.db.current;
    $('catalog-tab').setAttribute('aria-pressed', String(!this.onLayout));
    $('layout-tab').setAttribute('aria-pressed', String(this.onLayout));
    $('intent').hidden = !this.context;
    if (this.context) $('intent').querySelector('span')!.textContent = this.context.label;
    this.filter.disabled = !!this.context;
    this.filter.options[5].hidden = this.onLayout;
    this.filter.closest('label')!.hidden = !!this.context;
    const list: Choice[] = this.onLayout
      ? [...train, ...scenery].map((c) => ({ ...c, name: modelName(c) }))
      : choiceList(this.db);
    const chosen = [...train, ...scenery].find((c) => c.id === selected);
    const query = this.query.value.toLocaleLowerCase().trim().split(/\s+/);
    const scroll = this.restoreScroll ?? this.grid.scrollTop;
    this.restoreScroll = undefined;
    this.lazy.disconnect();
    this.grid.replaceChildren();
    this.grid.classList.toggle('on-board', this.onLayout);
    for (const choice of list) {
      const spec = catalog[choice.model];
      const saved = choice.id.startsWith('variant-');
      if (this.context && this.context.category !== spec.kind) continue;
      if (
        this.filter.value === 'My variants'
          ? !saved
          : this.filter.selectedIndex > 0 && this.filter.value !== spec.kind
      )
        continue;
      const text = [
        choice.name,
        spec.name,
        spec.kind,
        modelDescription(choice),
        choice.number,
        saved ? 'variant' : '',
      ]
        .join(' ')
        .toLocaleLowerCase();
      if (!query.every((term) => text.includes(term))) continue;
      const tile = document.createElement('div'),
        b = document.createElement('button');
      tile.className = 'product';
      b.className = 'tile';
      b.dataset.entry = choice.id;
      b.dataset.model = choice.model;
      const active = this.onLayout
        ? selected === choice.id
        : candidate
          ? choice.id === candidate.id
          : !!chosen && choice.id === catalogKey(chosen);
      b.setAttribute('aria-pressed', String(active));
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      const name = document.createElement('span');
      name.textContent = choice.name;
      b.append(img, name);
      if (this.onLayout || saved) {
        const caption = document.createElement('small');
        const i = train.findIndex((c) => c.id === choice.id);
        const same = scenery.filter((c) => catalogKey(c) === catalogKey(choice));
        const num = same.findIndex((c) => c.id === choice.id) + 1;
        caption.textContent = saved
          ? 'My variant'
          : i >= 0
            ? (choice.number ? 'No. ' + choice.number + ' · ' : '') + (i === 0 ? 'Lead' : 'Car ' + i)
            : choice.id === 'siding-1'
              ? 'Siding'
              : (choice.pose?.y === 1.026
                  ? 'Platform'
                  : choice.pose?.y === 1.186 || choice.pose?.y === 1.192
                    ? 'Loading dock'
                    : 'On layout') + (same.length > 1 ? ' · ' + num : '');
        name.append(caption);
      }
      b.title = (this.onLayout ? 'Find ' : this.context ? 'Preview ' : 'Inspect ') + choice.name;
      b.onclick = () => (this.onLayout ? this.hooks.select(choice.id) : this.hooks.choose(choice));
      const count = [...train, ...scenery].filter((c) => catalogKey(c) === choice.id).length;
      if (!this.onLayout && !saved && !this.context && count) {
        b.title += ' · ' + count + ' on layout';
        if (count > 1) {
          const label = document.createElement('small');
          label.className = 'quantity';
          label.textContent = '×' + count;
          label.setAttribute('aria-label', count + ' on layout');
          b.append(label);
        }
      }
      this.thumbnails.set(img, { choice, site: this.onLayout ? choice.id : undefined });
      this.lazy.observe(img);
      if (!this.onLayout && !this.context) {
        const scenery = !isVehicle(choice.model);
        if (scenery) this.hooks.drag(b, choice);
        else this.strip.draggable(b, choice);
        const quick = document.createElement('button');
        const engine = isEngine(choice.model);
        quick.className = 'quick';
        quick.title =
          (scenery ? 'Place on layout · ' : engine ? 'Preview replacement · ' : 'Add to train · ') +
          choice.name;
        quick.setAttribute('aria-label', quick.title);
        quick.innerHTML = icon(engine ? 'replace' : 'add');
        quick.onclick = () => this.hooks.quick(choice);
        tile.append(b, quick);
      } else tile.append(b);
      this.grid.append(tile);
    }
    if (!this.grid.childElementCount) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML =
        this.filter.value === 'My variants' && !this.query.value
          ? '<strong>No saved variants yet</strong><p>Open a model and choose Save as variant to keep your finish here.</p>'
          : '<strong>No matching models</strong><p>Try a model name or running number.</p>';
      const clear = document.createElement('button');
      clear.textContent = 'Clear filters';
      clear.onclick = () => {
        this.query.value = '';
        if (!this.context) this.filter.selectedIndex = 0;
        this.draw(selected, candidate);
      };
      empty.append(clear);
      this.grid.append(empty);
    }
    this.grid.scrollTop = scroll;
  }
}
