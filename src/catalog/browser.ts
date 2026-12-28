// The catalog of everything there is, in the colors of the app. It opens as a page of its own and
// over a layout in Build. An index of words on the left leads to the models of a kind, a maker or a
// layout. From here, models join the ones that are at hand for one layout.
import { icon } from '../interface/icons.ts';
import type { Category } from '../railway/catalog.ts';
import { catalogChoices, type Choice } from '../railway/choices.ts';
import { setTitle } from '../railway/projects.ts';
import { ModelCard, type Action } from './card.ts';
import { arrange, entryOf, facetLabel, find, kinds, noFilter, options, type Entry, type Facet, type Filter } from './facets.ts';
import { creations, isCreation } from './creations.ts';
import type { LayoutModels } from './layout-models.ts';
import { brandAbout, brandName, makers, mine, setOf, starterSets } from './sets.ts';
import { HEIGHTS, pickSize, picture, scaleOf, size, sizeButtons, tile, widthOf, type Draw } from './tile.ts';
import { Wall, type Band } from './wall.ts';

export interface Target {
  title: string;
  models: LayoutModels;
}
export interface Hooks {
  // The layout that gets the models. The page has none until the visitor picks one.
  target: () => Target | undefined;
  ask: () => Promise<boolean>;
  // The layout has another model, or one less.
  changed: () => void;
  // What else can be done with a model here, such as placing it
  use: (choice: Choice) => { label: string; run: () => void };
  opened?: (choice?: Choice) => void;
  // Draws a model that has no finished picture
  draw: Draw;
}
const escaped = (text: string) => new Option(text).innerHTML;
const number = (n: number) => n.toLocaleString('en');
const few = 9;
// A few models that say at once what a kind is: how far they stand from the middle, how high, and
// how large among each other
const doors: Record<Category, [id: string, x: number, y: number, k: number][]> = {
  Locomotives: [
    ['montana/tenwheeler', 0, 40, 0.74],
    ['maerklin/br-89', -46, 0, 0.98],
  ],
  Wagons: [
    ['maerklin/bilevel', -110, 38, 0.8],
    ['timber', -86, 0, 0.95],
  ],
  Buildings: [
    ['kyoto/pagoda', -92, 10, 1.05],
    ['cottage', -14, 0, 1],
  ],
  People: [
    ['kyoto/maiko', -84, 4, 1.15],
    ['lapland/santa', -26, 0, 1.1],
    ['master', 40, 4, 1.1],
  ],
};

export class CatalogBrowser {
  readonly root = document.createElement('div');
  // The page puts the field into its header.
  readonly field = document.createElement('label');
  private search = document.createElement('input');
  private hooks: Hooks;
  private entries: Entry[] = [];
  private filter: Filter = noFilter();
  // Long lists of makers or layouts that the visitor has opened
  private unfolded = new Set<Facet>();
  private card: ModelCard;
  private wall: Wall;
  private toastTimer = 0;

  constructor(hooks: Hooks) {
    this.hooks = hooks;
    const { root, field, search } = this;
    root.className = 'hall';
    root.innerHTML = `<nav id="index" aria-label="Index of the catalog"></nav><main id="results"><div class="lead"></div><div class="doors"></div></main><div class="note-bar" role="status" hidden></div>`;
    field.className = 'find';
    field.innerHTML = icon('search');
    Object.assign(search, { type: 'search', placeholder: 'Steam engine, temple, Märklin…', autocomplete: 'off' });
    search.setAttribute('aria-label', 'Search the catalog');
    field.append(search);
    this.wall = new Wall(this.$('#results'), {
      high: () => HEIGHTS[size()] * (innerWidth < 760 ? 0.62 : 1),
      width: ({ choice }, high) => widthOf(choice, high),
      draw: (entry, high) => this.tile(entry, high),
    });
    this.card = new ModelCard(root, hooks.draw, {
      actions: (choice) => this.actions(choice),
      closed: () => this.closed(),
    });
    // A new search looks through the whole catalog. The index then shows where the finds are.
    search.oninput = () => this.change({ ...(this.filter.text.trim() ? {} : noFilter()), text: search.value });
    search.onkeydown = (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'Enter') return;
      e.preventDefault();
      this.wall.tiles()[0]?.querySelector('button')?.focus();
    };
    this.$('#index').onclick = (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      const { facet, value = '', more } = b.dataset;
      if (more) {
        if (!this.unfolded.delete(more as Facet)) this.unfolded.add(more as Facet);
        this.index();
      } else if (facet) this.pick(facet as Facet, value);
    };
    this.$('.lead').onclick = (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      if (b.dataset.size) {
        pickSize(+b.dataset.size);
        this.lead(this.found.length);
        this.wall.resize();
      } else this.show();
    };
    // On a phone the doors have less room.
    let small = innerWidth < 760;
    window.addEventListener('resize', () => {
      if (small === innerWidth < 760) return;
      small = !small;
      this.enter();
    });
  }
  private $<E extends HTMLElement = HTMLElement>(q: string) {
    return this.root.querySelector<E>(q)!;
  }

  // Read the catalog again: at the start, and when models of the owner's layouts arrive
  read() {
    this.entries = [...catalogChoices(), ...creations.list(this.hooks.target()?.models.rules)].map(entryOf);
    this.enter();
    this.draw(false);
  }
  show(filter: Partial<Filter> = {}) {
    this.card.close();
    this.filter = { ...noFilter(), ...filter };
    this.search.value = this.filter.text;
    this.draw();
  }
  focus() {
    this.search.focus();
  }
  // Escape closes what is open, the innermost first. Says if there was anything.
  back() {
    if (this.card.active) this.card.close();
    else if (!this.home) this.show();
    else return false;
    return true;
  }
  // The models of the layout were changed here or elsewhere, or it's another layout.
  update() {
    this.wall.redraw();
    this.card.write();
  }
  toast(message: string, undo?: () => void) {
    const bar = this.$('.note-bar');
    bar.textContent = message;
    if (undo) {
      const back = document.createElement('button');
      Object.assign(back, { type: 'button', textContent: 'Undo', onclick: undo });
      bar.append(' ', back);
    }
    bar.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (bar.hidden = true), undo ? 6000 : 3200);
  }
  // The catalog closes. What was looked for stays for the next time.
  dispose() {
    this.card.close();
  }

  // ---- Looking for something

  private found: Entry[] = [];
  private get home() {
    const { text, ...rest } = this.filter;
    return !text.trim() && Object.values(rest).every((value) => !value);
  }
  private change(change: Partial<Filter>) {
    this.card.close();
    this.filter = { ...this.filter, ...change };
    this.draw();
  }
  // A second click takes the choice away again.
  private pick(facet: Facet, value: string) {
    const same = this.filter[facet] === value;
    if (facet === 'kind') this.change({ kind: same ? '' : value, type: '' });
    else this.change({ [facet]: same ? '' : value });
  }
  private draw(top = true) {
    const { filter, entries, home } = this,
      found = (this.found = find(entries, filter));
    this.index();
    this.lead(found.length);
    this.$('.lead').hidden = home;
    this.$('.doors').hidden = !home;
    if (home) return this.wall.set(this.front(), top);
    if (!found.length) return this.wall.set([{ key: 'none', entries: [], head: { height: 260, draw: () => this.nothing() } }], top);
    const groups = arrange(found, filter.text);
    // A handful of models needs no headings.
    if (groups.length === 1 || found.length <= 14) return this.wall.set([{ key: 'all', entries: groups.flatMap((g) => g.entries) }], top);
    this.wall.set(
      groups.map(({ key, title, entries }) => ({ key, entries, head: this.heading(title, entries.length) })),
      top,
    );
  }
  private index() {
    const { entries, filter } = this,
      nav = this.$('#index'),
      focused = document.activeElement instanceof HTMLElement && nav.contains(document.activeElement) ? document.activeElement.dataset : undefined;
    const item = (facet: Facet, { value, count, label }: { value: string; count: number; label: string }, name = '') =>
      `<button type="button" class="${name}" data-facet="${facet}" data-value="${escaped(value)}" aria-pressed="${filter[facet] === value}"${count || filter[facet] === value ? '' : ' disabled'}><span>${escaped(label)}</span><small>${number(count)}</small></button>`;
    const list = (facet: 'brand' | 'set', title: string) => {
      const all = options(entries, filter, facet),
        open = this.unfolded.has(facet) || all.length <= few + 1,
        // The larger ones first when there are many. What is picked is always in sight.
        largest = open ? all : all.filter((o) => o.value === filter[facet] || [...all].sort((a, b) => b.count - a.count).slice(0, few).includes(o));
      return all.length < 2 && !filter[facet]
        ? ''
        : `<h3>${title}</h3>${largest.map((o) => item(facet, o)).join('')}${
            all.length > few + 1 ? `<button type="button" class="more" data-more="${facet}">${open ? 'Fewer' : `All ${all.length}`}</button>` : ''
          }`;
    };
    nav.innerHTML =
      options(entries, filter, 'kind')
        .map((kind) => {
          const own = kind.value === filter.kind;
          return (
            item('kind', kind, 'k') +
            (own
              ? options(
                  entries.filter((e) => e.kind === kind.value),
                  filter,
                  'type',
                )
                  .map((type) => item('type', type, 'sub'))
                  .join('')
              : '')
          );
        })
        .join('') +
      list('brand', 'Maker') +
      list('set', 'Made for');
    if (focused) nav.querySelector<HTMLElement>(focused.more ? `[data-more="${focused.more}"]` : `[data-facet="${focused.facet}"][data-value="${CSS.escape(focused.value ?? '')}"]`)?.focus();
  }
  private lead(count: number) {
    const { kind, type, brand, set, text } = this.filter,
      what = type ? facetLabel('type', type) : kind;
    const title = text.trim()
      ? `“${text.trim()}”${what ? ' in ' + what : ''}`
      : what
        ? what + (brand ? ' by ' + brandName(brand) : '') + (set ? ' for ' + setTitle(set) : '')
        : set
          ? 'Made for ' + setTitle(set)
          : brandName(brand);
    this.$('.lead').innerHTML = `<h2>${escaped(title)}</h2><span class="count" role="status">${number(count)} ${count === 1 ? 'model' : 'models'}</span><span class="gap"></span>${sizeButtons()}<button type="button" class="pill rim">Show all</button>`;
  }
  private heading(title: string, count: number, more?: () => void, about = '') {
    return {
      height: 74,
      draw: () => {
        const head = document.createElement('div');
        head.className = 'band';
        head.innerHTML = `<h2>${escaped(title)}</h2><small>${number(count)}</small>${about ? `<p>${escaped(about)}</p>` : ''}`;
        if (more) {
          const all = document.createElement('button');
          all.type = 'button';
          all.textContent = 'See all';
          all.setAttribute('aria-label', 'See all of ' + title);
          all.onclick = more;
          head.append(all);
        }
        return head;
      },
    };
  }
  // The way in: the four kinds, then a row from every maker and for every layout
  private enter() {
    const small = innerWidth < 760,
      high = small ? 84 : 128,
      root = this.$('.doors');
    root.replaceChildren(
      ...kinds.map((kind) => {
        const door = document.createElement('button'),
          stand = document.createElement('i'),
          count = this.entries.filter((e) => e.kind === kind);
        door.type = 'button';
        door.className = 'door';
        const parts = doors[kind].flatMap(([id, x, y, k]) => {
          const choice = count.find((e) => e.id === id)?.choice;
          if (!choice) return [];
          let w = 0;
          const node = picture(choice, (frame) => scaleOf(choice, frame, high) * k, this.hooks.draw, { lazy: false, sized: (wide) => (w = wide) }),
            at = x * (high / 128);
          return [{ node, at, y: y * (high / 128), end: at + w }];
        });
        const left = Math.min(...parts.map((p) => p.at)),
          right = Math.max(...parts.map((p) => p.end));
        for (const { node, at, y } of parts) {
          Object.assign(node.style, { position: 'absolute', left: `calc(50% + ${(at - (left + right) / 2).toFixed(1)}px)`, bottom: y.toFixed(0) + 'px' });
          stand.append(node);
        }
        const name = document.createElement('b'),
          n = document.createElement('small');
        name.textContent = kind;
        n.textContent = number(count.length);
        door.append(stand, name, n);
        door.onclick = () => this.show({ kind });
        return door;
      }),
    );
  }
  private front(): Band[] {
    const own = this.hooks.target()?.models.own,
      of = (facet: 'brand' | 'set', value: string) => this.entries.filter((e) => e.values[facet] === value);
    const strip = (facet: 'brand' | 'set', value: string): Band[] => {
      const all = of(facet, value);
      if (!all.length) return [];
      const title = facet === 'brand' ? brandName(value) : setTitle(value);
      return [
        {
          key: facet + ':' + value,
          entries: mixed(all),
          strip: true,
          head: this.heading(title, all.length, () => this.show({ [facet]: value }), facet === 'brand' ? brandAbout(value) : ''),
        },
      ];
    };
    return [
      ...Object.keys(makers).flatMap((maker) => strip('brand', maker)),
      ...strip('brand', mine),
      // What was made for this layout stands in front of its table already.
      ...starterSets.filter((set) => set !== own).flatMap((set) => strip('set', set)),
    ];
  }
  private nothing() {
    const empty = document.createElement('div');
    empty.className = 'nothing';
    const { kind, type, brand, set, text } = this.filter,
      wider = kind || type || brand || set ? find(this.entries, { ...noFilter(), text }).length : 0;
    empty.append(text.trim() ? `Nothing here matches “${text.trim()}”.` : 'There is nothing like this yet.');
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'pill rim';
    all.textContent = wider && text.trim() ? `Look in the whole catalog (${number(wider)})` : 'Show all models';
    all.onclick = () => this.show(wider ? { text } : {});
    empty.append(all);
    return empty;
  }

  // ---- One model

  private tile({ choice, id }: Entry, high: number) {
    const root = tile(choice, high, this.hooks.draw),
      target = this.hooks.target(),
      on = !!target?.models.has(id),
      put = document.createElement('button');
    root.querySelector('button')!.onclick = () => this.open(choice);
    put.type = 'button';
    put.className = 'add';
    put.innerHTML = icon(on ? 'done' : 'add');
    put.setAttribute('aria-pressed', String(on));
    put.title = on ? 'At hand for ' + target!.title : 'Add to ' + (target?.title ?? 'a layout');
    put.setAttribute('aria-label', `${choice.name}: ${put.title}`);
    put.onclick = () => void this.put(choice);
    root.append(put);
    return root;
  }
  // Add a model to the layout, or take it out again
  private async put(choice: Choice) {
    if (!this.hooks.target() && !(await this.hooks.ask())) return;
    const { models, title } = this.hooks.target()!;
    if (!models.has(choice.id)) {
      if (!models.add(choice.id)) this.toast('Browser storage is full. The model stays for this visit.');
    } else if (!models.remove(choice.id)) {
      const n = models.copies(choice.id);
      return this.toast(`${n === 1 ? 'One' : n} of these ${n === 1 ? 'is' : 'are'} on ${title}, so it stays`);
    }
    this.hooks.changed();
    this.update();
    if (!this.card.active) this.wall.tile(choice.id)?.querySelector<HTMLElement>('.add')?.focus({ preventScroll: true });
  }
  private actions(choice: Choice): Action[] {
    const target = this.hooks.target(),
      { label, run } = this.hooks.use(choice);
    const drop: Action[] = isCreation(choice.id) ? [{ label: 'Delete this painted model', quiet: true, run: () => this.forget(choice) }] : [];
    if (!target) return [{ label: 'Add to a layout', main: true, run: () => void this.put(choice) }, ...drop];
    if (!target.models.has(choice.id))
      return [
        { label: 'Add to ' + target.title, main: true, run: () => void this.put(choice) },
        { label, run },
        ...drop,
      ];
    return [
      { label, main: true, run },
      ...(target.models.copies(choice.id) || setOf(choice.model) === target.models.own
        ? []
        : [{ label: 'Remove from ' + target.title, quiet: true, run: () => void this.put(choice) }]),
      ...drop,
    ];
  }
  // A finish that the owner saved leaves the catalog. What is painted that way keeps its paint.
  private forget(choice: Choice) {
    try {
      const restore = creations.forget(choice.id);
      this.last = undefined;
      this.card.close();
      this.read();
      if (restore)
        this.toast(`“${choice.name}” was deleted`, () => {
          restore();
          this.read();
          this.toast('It’s back');
        });
    } catch (error) {
      this.toast((error as Error).message);
    }
  }
  open(choice: Choice) {
    this.last = choice.id;
    this.card.open(choice);
    this.hooks.opened?.(choice);
  }
  openById(id: string) {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) return false;
    this.open(entry.choice);
    return true;
  }
  private last?: string;
  private closed() {
    this.hooks.opened?.();
    if (!this.last) return;
    this.wall.tile(this.last)?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    this.last = undefined;
  }
}
// Something of every kind, instead of the start of a list
function mixed(entries: readonly Entry[]) {
  const queues = kinds.map((kind) => entries.filter((e) => e.kind === kind)),
    all: Entry[] = [];
  for (let i = 0; all.length < Math.min(entries.length, 18); i++) for (const q of queues) if (q[i]) all.push(q[i]);
  return all;
}
