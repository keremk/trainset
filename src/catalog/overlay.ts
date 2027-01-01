// The catalog over a layout in Build. The layout stays as it is below, with its history of changes,
// and every model that is added here stands in front of its table afterwards.
import { icon } from '../interface/icons.ts';
import type { Choice } from '../railway/choices.ts';
import { CatalogBrowser, type Target } from './browser.ts';
import css from './catalog.css?inline';
import type { Filter } from './facets.ts';
import type { Draw } from './tile.ts';

export interface Host {
  target: Target;
  // How many models came to the layout since the catalog opened
  added: () => number;
  use: (choice: Choice) => { label: string; run: () => void };
  draw: Draw;
  closed: () => void;
}
const escaped = (text: string) => new Option(text).innerHTML;

export class CatalogOverlay {
  private root = document.createElement('dialog');
  private browser: CatalogBrowser;
  private host: Host;
  constructor(host: Host) {
    this.host = host;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    const { root } = this;
    root.className = 'yard';
    root.id = 'catalog';
    root.dataset.livery = 'yard';
    root.setAttribute('aria-label', 'Catalog');
    root.innerHTML = `<header class="finder">
      <h1>Catalog</h1>
      <span class="goal" role="status"></span>
      <button type="button" class="pill full leave" title="Back to ${escaped(host.target.title)}">${icon('back')}<span>Back to ${escaped(host.target.title)}</span></button>
    </header>`;
    this.browser = new CatalogBrowser({
      target: () => host.target,
      ask: async () => true,
      changed: () => this.count(),
      use: (choice) => {
        const { label, run } = host.use(choice);
        return {
          label,
          run: () => {
            host.target.models.add(choice.id);
            this.close();
            run();
          },
        };
      },
      draw: host.draw,
    });
    root.querySelector('h1')!.after(this.browser.field);
    root.append(this.browser.root);
    document.body.append(root);
    root.querySelector<HTMLElement>('.leave')!.onclick = () => this.close();
    // Escape first closes what is open in the catalog.
    root.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (!this.browser.back()) this.close();
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        this.browser.focus();
      }
    });
    window.addEventListener('catalogchange', () => this.root.open && this.browser.read());
    window.addEventListener('popstate', () => this.root.open && this.shut());
  }
  get active() {
    return this.root.open;
  }
  open({ id, ...filter }: Partial<Filter> & { id?: string } = {}) {
    this.root.showModal();
    // The browser's own back button closes the catalog, not the layout.
    history.pushState({ catalog: true }, '');
    this.browser.read();
    this.browser.show(filter);
    if (id) this.browser.openById(id);
    // On a touch screen that would bring up the keyboard.
    else if (matchMedia('(hover: hover)').matches) this.browser.focus();
    this.count();
  }
  update() {
    if (!this.active) return;
    this.count();
    this.browser.update();
  }
  private count() {
    const n = this.host.added(),
      { title } = this.host.target;
    this.root.querySelector('.goal')!.textContent = n ? `${n} added to ${title}` : 'Adding to ' + title;
  }
  close() {
    if (!this.active) return;
    this.shut();
    if (history.state?.catalog) history.back();
  }
  private shut() {
    this.browser.dispose();
    this.root.close();
    this.host.closed();
  }
}
