// Any number of free-standing models in rows under headings. Every model takes the room it needs, so
// long coaches and small people stand side by side. Only the rows in view are in the page: a catalog
// of thousands scrolls like one of ten.
import type { Entry } from './facets.ts';

export interface Band {
  key: string;
  // A heading, or a block with a drawing of its own
  head?: { height: number; draw: () => HTMLElement };
  entries: readonly Entry[];
  // One row that scrolls sideways
  strip?: boolean;
}
interface Row {
  key: string;
  y: number;
  height: number;
  draw: () => HTMLElement;
  // Where the middle of each model is
  spots: { id: string; x: number }[];
}
export interface Cell {
  // The height of the pictures, and the width of one model with its name
  high: () => number;
  width: (entry: Entry, high: number) => number;
  draw: (entry: Entry, high: number) => HTMLElement;
}
// Two lines of a name, and the room to the next row
const words = 50,
  below = 26;

export class Wall {
  private list = document.createElement('div');
  private rows: Row[] = [];
  private shown = new Map<string, HTMLElement>();
  private places = new Map<string, number>();
  private bands: readonly Band[] = [];
  private width = 0;
  private scroller: HTMLElement;
  private cell: Cell;

  constructor(scroller: HTMLElement, cell: Cell) {
    this.scroller = scroller;
    this.cell = cell;
    this.list.className = 'wall';
    scroller.append(this.list);
    scroller.addEventListener('scroll', () => this.fill(), { passive: true });
    new ResizeObserver(() => {
      if (!this.list.clientWidth || this.list.clientWidth === this.width) return;
      const first = this.first();
      this.lay();
      if (first) this.reveal(first, 'start');
    }).observe(this.list);
    scroller.addEventListener('keydown', (e) => this.walk(e));
  }
  set(bands: readonly Band[], top = true) {
    this.bands = bands;
    if (top) this.scroller.scrollTop = 0;
    this.lay();
  }
  // The pictures have another size. What was in view stays there.
  lay() {
    const width = (this.width = this.list.clientWidth);
    if (!width) return;
    const { cell } = this,
      high = cell.high(),
      gap = width < 700 ? 22 : 40,
      tall = high + words + below;
    this.rows = [];
    this.places.clear();
    let y = 0;
    const row = (key: string, height: number, draw: () => HTMLElement, spots: Row['spots'] = []) => {
      for (const { id } of spots) if (!this.places.has(id)) this.places.set(id, this.rows.length);
      this.rows.push({ key, y, height, draw, spots });
      y += height;
    };
    for (const { key, head, entries, strip } of this.bands) {
      if (head) row(key + ':head', head.height, head.draw);
      let line: Entry[] = [],
        spots: Row['spots'] = [],
        x = 0,
        n = 0;
      const put = () => {
        const models = line;
        if (models.length)
          row(
            `${key}:${n++}`,
            tall,
            () => {
              const root = document.createElement('div');
              root.className = strip ? 'line strip' : 'line';
              root.append(...models.map((e) => cell.draw(e, high)));
              return root;
            },
            spots,
          );
        [line, spots, x] = [[], [], 0];
      };
      for (const e of entries) {
        const w = cell.width(e, high);
        if (!strip && line.length && x + w > width) put();
        line.push(e);
        spots.push({ id: e.id, x: x + w / 2 });
        x += w + gap;
      }
      put();
    }
    this.list.style.height = y + 'px';
    this.redraw();
  }
  // Draw the same rows again, for example after a model was added to the layout
  redraw() {
    for (const node of this.shown.values()) node.remove();
    this.shown.clear();
    this.fill();
  }
  private fill() {
    const top = this.scroller.scrollTop - this.list.offsetTop - 500,
      bottom = top + this.scroller.clientHeight + 1000;
    // The first row that reaches into view
    let low = 0,
      high = this.rows.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (this.rows[mid].y + this.rows[mid].height < top) low = mid + 1;
      else high = mid;
    }
    const wanted = new Set<string>();
    for (let i = low; i < this.rows.length && this.rows[i].y < bottom; i++) {
      const { key, y, height, draw } = this.rows[i];
      wanted.add(key);
      if (this.shown.has(key)) continue;
      const node = draw();
      Object.assign(node.style, { position: 'absolute', top: y + 'px', height: height + 'px' });
      this.shown.set(key, node);
      // Keep the order of the page for screen readers and the Tab key.
      const next = [...this.shown].filter(([k, n]) => k !== key && parseFloat(n.style.top) > y).sort(([, a], [, b]) => parseFloat(a.style.top) - parseFloat(b.style.top))[0];
      this.list.insertBefore(node, next?.[1] ?? null);
    }
    for (const [key, node] of this.shown)
      if (!wanted.has(key) && !node.contains(document.activeElement)) {
        node.remove();
        this.shown.delete(key);
      }
  }
  private first() {
    const top = this.scroller.scrollTop - this.list.offsetTop;
    if (top <= 0) return;
    return this.rows.find((r) => r.y >= top && r.spots.length)?.spots[0].id;
  }
  // The size of the pictures changed: keep the same models in view.
  resize() {
    const first = this.first();
    this.lay();
    if (first) this.reveal(first, 'start');
  }
  reveal(id: string, block: 'start' | 'nearest' | 'center' = 'nearest') {
    const row = this.rows[this.places.get(id) ?? -1];
    if (!row) return;
    // The tools above the models stay in sight.
    const room = 84,
      y = row.y + this.list.offsetTop,
      view = this.scroller.clientHeight,
      now = this.scroller.scrollTop;
    if (block === 'start') this.scroller.scrollTop = y - room;
    else if (block === 'center') this.scroller.scrollTop = y - (view - row.height) / 2;
    else if (y < now + room) this.scroller.scrollTop = y - room;
    else if (y + row.height > now + view) this.scroller.scrollTop = y + row.height - view;
    this.fill();
  }
  tile(id: string) {
    return this.list.querySelector<HTMLElement>(`[data-entry="${CSS.escape(id)}"]`);
  }
  tiles() {
    return [...this.list.querySelectorAll<HTMLElement>('[data-entry]')];
  }
  // The arrow keys walk from model to model.
  private walk(e: KeyboardEvent) {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-entry]')?.dataset.entry,
      at = id === undefined ? undefined : this.places.get(id);
    if (at === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    const { spots } = this.rows[at],
      i = spots.findIndex((s) => s.id === id),
      by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!by) return;
    const across = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
    let to = across ? spots[i + by] : undefined;
    if (!to) {
      let next = at + by;
      while (this.rows[next] && !this.rows[next].spots.length) next += by;
      const other = this.rows[next]?.spots;
      if (!other) return;
      to = across ? other.at(by > 0 ? 0 : -1) : other.reduce((best, s) => (Math.abs(s.x - spots[i].x) < Math.abs(best.x - spots[i].x) ? s : best));
    }
    e.preventDefault();
    this.reveal(to!.id);
    this.tile(to!.id)?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }
}
