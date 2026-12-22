import { buildingShelf, catalog, peopleShelf, type Category } from '../railway/catalog.ts';
import type { Copy, Workshop } from '../railway/layout.ts';
import type { Portraits } from '../render/portraits.ts';
import { choiceList, catalogKey, modelDescription, type Choice } from '../railway/choices.ts';
import { icon } from './icons.ts';
import { $ } from './workspace.ts';

interface Hooks {
  choose: (choice: Choice) => void;
  navigate: (kind: Category) => void;
  resize: () => void;
  drag: (el: HTMLElement, choice: Choice) => void;
}

export class SceneryShelf {
  readonly root = $('scenery-shelf');
  private list = $('place-items');
  private search = $<HTMLInputElement>('find-scenery');
  private tabs = $('shelf-categories');
  private db: Workshop;
  private pictures: Portraits;
  private hooks: Hooks;
  private category: Category = 'Buildings';
  private active?: string;
  constructor(db: Workshop, pictures: Portraits, hooks: Hooks) {
    this.db = db;
    this.pictures = pictures;
    this.hooks = hooks;
    for (const node of this.tabs.querySelectorAll('button')) {
      const kind = node.dataset.kind as Category;
      node.onclick = () => {
        if (kind === 'Locomotives' || kind === 'Wagons') hooks.navigate(kind);
        else {
          this.category = kind;
          this.search.value = '';
          this.collapse(false);
          this.draw(true);
        }
      };
    }
    $('search-shelf').onclick = () => this.filter($('plot-filter').hidden);
    this.search.oninput = () => this.draw(true);
    this.search.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.filter(false);
        $('search-shelf').focus();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.list.querySelector('button')?.click();
      }
    };
    $('collapse-shelf').onclick = () => this.collapse(!this.root.classList.contains('closed'));
    $('prev-sites').onclick = () => this.page(-1);
    $('next-sites').onclick = () => this.page(1);
    this.list.onscroll = () => this.arrows();
    this.list.addEventListener(
      'wheel',
      (e) => {
        if (
          !e.deltaY ||
          Math.abs(e.deltaY) < Math.abs(e.deltaX) ||
          e.ctrlKey ||
          this.list.scrollWidth <= this.list.clientWidth
        )
          return;
        e.preventDefault();
        this.list.scrollLeft += e.deltaY;
      },
      { passive: false },
    );
  }
  private arrows() {
    $('prev-sites').hidden = this.list.scrollLeft <= 3;
    $('next-sites').hidden = this.list.scrollWidth <= this.list.clientWidth + this.list.scrollLeft + 3;
  }
  private page(dir: number) {
    this.list.scrollBy({
      left: this.list.clientWidth * 0.91 * dir,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  private collapse(close: boolean) {
    const wasClosed = this.root.classList.contains('closed');
    this.root.classList.toggle('closed', close);
    if (wasClosed && !close) this.draw();
    const button = $('collapse-shelf');
    button.innerHTML = icon(close ? 'chevronUp' : 'down');
    button.title = close ? 'Expand catalog' : 'Collapse catalog';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-expanded', String(!close));
    this.hooks.resize();
    this.arrows();
  }
  filter(open: boolean) {
    $('plot-filter').hidden = !open;
    this.tabs.hidden = open;
    const search = $('search-shelf');
    search.innerHTML = icon(open ? 'close' : 'search');
    search.title = open ? 'Close search' : 'Search catalog';
    search.setAttribute('aria-label', search.title);
    this.search.value = '';
    if (open) {
      this.collapse(false);
      this.search.focus();
    }
    this.draw(true);
  }
  open(item?: Copy) {
    this.category = item ? catalog[item.model].kind : 'Buildings';
    this.active = undefined;
    this.root.classList.remove('closed');
    this.filter(false);
    this.collapse(false);
  }
  mark(item?: Copy, variant?: string) {
    const kind = item && catalog[item.model].kind;
    this.active = variant ?? (item ? catalogKey(item) : undefined);
    if (kind && kind !== this.category) {
      this.category = kind;
      this.draw(true);
    }
    for (const b of this.list.querySelectorAll('button[data-entry]')) {
      const active = b.getAttribute('data-entry') === this.active;
      b.setAttribute('aria-pressed', String(active));
      if (active) {
        const edge = b.getBoundingClientRect(),
          area = this.list.getBoundingClientRect();
        if (edge.left < area.left) this.list.scrollLeft += edge.left - area.left;
        if (edge.right > area.right) this.list.scrollLeft += edge.right - area.right;
      }
    }
    this.arrows();
  }
  draw(reset = false) {
    for (const button of this.tabs.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(button.dataset.kind === this.category));
    const query = this.search.value.toLowerCase().trim().split(/\s+/);
    const entries = choiceList(this.db, [...buildingShelf, ...peopleShelf]);
    const old = this.list.scrollLeft;
    this.list.replaceChildren();
    for (const entry of entries) {
      const spec = catalog[entry.model];
      if ($('plot-filter').hidden && spec.kind !== this.category) continue;
      if (
        !query.every((term) =>
          (entry.name + ' ' + spec.name + ' ' + spec.kind + ' ' + modelDescription(entry))
            .toLowerCase()
            .includes(term),
        )
      )
        continue;
      const button = document.createElement('button');
      button.dataset.entry = entry.id;
      button.title = 'Place ' + entry.name;
      button.setAttribute('aria-pressed', String(this.active === entry.id));
      const image = new Image();
      image.alt = '';
      image.draggable = false;
      const stand = document.createElement('span'),
        label = document.createElement('span');
      stand.className = 'case';
      stand.append(image);
      label.className = 'name';
      label.textContent = entry.name;
      button.append(stand, label);
      button.onclick = () => this.hooks.choose(entry);
      this.hooks.drag(button, entry);
      this.list.append(button);
      this.pictures.fill(image, entry);
    }
    if (!this.list.childElementCount) {
      const empty = document.createElement('div');
      empty.className = 'no-scenery';
      empty.textContent = 'No matching scenery';
      const clear = document.createElement('button');
      clear.textContent = 'Clear search';
      clear.onclick = () => {
        this.search.value = '';
        this.draw(true);
        this.search.focus();
      };
      empty.append(clear);
      this.list.append(empty);
    }
    this.list.scrollLeft = reset ? 0 : old;
    this.arrows();
  }
  resize() {
    this.arrows();
  }
}
