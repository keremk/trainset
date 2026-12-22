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

// The catalog is one list in groups. The buttons above it jump to a group.
type Group = Category | 'My variants';
const groups: Array<[Group, string]> = [
  ['Locomotives', 'Locos'],
  ['Wagons', 'Wagons'],
  ['Buildings', 'Buildings'],
  ['People', 'People'],
  ['My variants', 'Mine'],
];

export class Collection {
  private db: Workshop;
  private pictures: Portraits;
  private strip: TrainStrip;
  private hooks: Hooks;
  private query = $<HTMLInputElement>('find-model');
  private kinds = $('kinds');
  private grid = $('collection');
  private onLayout = false;
  private selected = '';
  private candidate?: Choice;
  private context?: { category: Category; label: string };
  private lastBrowse?: { text: string; onLayout: boolean; scroll: number };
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
    this.query.oninput = () => {
      this.grid.scrollTop = 0;
      this.draw(this.selected, this.candidate);
    };
    this.grid.onscroll = () => this.mark();
    $('catalog-tab').onclick = () => this.browse(false);
    $('layout-tab').onclick = () => this.browse(true);
    $('stop-intent').onclick = hooks.cancel;
  }
  browse(onLayout: boolean, kind?: Category) {
    if (this.context) this.hooks.cancel();
    this.onLayout = onLayout;
    this.query.value = '';
    this.grid.scrollTop = 0;
    this.draw(this.selected);
    if (kind) this.jump(kind, 'instant');
  }
  private jump(kind: Group, behavior: ScrollBehavior = 'smooth') {
    const section = this.grid.querySelector<HTMLElement>('[data-group="' + kind + '"]');
    if (!section) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) behavior = 'instant';
    this.grid.scrollTo({ top: section.offsetTop, behavior });
    this.mark();
  }
  // Light up the group at the top of the list while it scrolls.
  private mark() {
    const sections = [...this.grid.querySelectorAll<HTMLElement>('[data-group]')];
    const current =
      sections.filter((section) => section.offsetTop <= this.grid.scrollTop + 60).at(-1) ?? sections[0];
    for (const b of this.kinds.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.kind === current?.dataset.group));
  }
  chooseFor(category: Category, label: string) {
    this.lastBrowse ??= {
      text: this.query.value,
      onLayout: this.onLayout,
      scroll: this.grid.scrollTop,
    };
    this.onLayout = false;
    this.query.value = '';
    this.grid.scrollTop = 0;
    this.context = { category, label };
  }
  stop() {
    this.context = undefined;
    this.candidate = undefined;
    if (this.lastBrowse) {
      const last = this.lastBrowse;
      this.query.value = last.text;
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
    this.grid.classList.toggle('found', !!this.query.value || !!this.context);
    const shelves = new Map<Group, HTMLElement>();
    const shelf = (kind: Group) => {
      if (!shelves.has(kind)) {
        const section = document.createElement('section'),
          title = document.createElement('h3'),
          tiles = document.createElement('div');
        section.dataset.group = title.textContent = kind;
        tiles.className = 'products';
        section.append(title, tiles);
        shelves.set(kind, tiles);
      }
      return shelves.get(kind)!;
    };
    for (const choice of list) {
      const spec = catalog[choice.model];
      const saved = choice.id.startsWith('variant-');
      if (this.context && this.context.category !== spec.kind) continue;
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
      const stand = document.createElement('span'),
        name = document.createElement('span');
      stand.className = 'case';
      stand.append(img);
      name.className = 'name';
      name.textContent = choice.name;
      b.append(stand, name);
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
          stand.append(label);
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
      shelf(saved && !this.context ? 'My variants' : spec.kind).append(tile);
    }
    const shown = groups.filter(([kind]) => shelves.has(kind));
    this.grid.append(...shown.map(([kind]) => shelves.get(kind)!.parentElement!));
    this.kinds.hidden = !!this.context || shown.length < 2;
    this.kinds.replaceChildren(
      ...shown.map(([kind, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.kind = kind;
        b.textContent = label;
        b.title = kind;
        b.onclick = () => this.jump(kind);
        return b;
      }),
    );
    if (!shown.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML = '<strong>No matching models</strong><p>Try a model name or running number.</p>';
      const clear = document.createElement('button');
      clear.className = 'plain';
      clear.textContent = 'Clear search';
      clear.onclick = () => {
        this.query.value = '';
        this.draw(selected, candidate);
      };
      empty.append(clear);
      this.grid.append(empty);
    }
    this.grid.scrollTop = scroll;
    this.mark();
  }
}
