// What an AI app is doing, and what the owner can do about it. One strip, over the bench or the table.
import { icon, type Icon } from '../interface/icons.ts';

export interface Act {
  label: string;
  title?: string;
  image?: Icon;
  main?: boolean;
  run?: () => void;
  // As long as the button is held down
  hold?: (on: boolean) => void;
}
export interface Words {
  text: string;
  note?: string;
  // Something is being worked on
  busy?: boolean;
  wrong?: boolean;
  acts?: Act[];
  close?: { label: string; run: () => void };
}
export class Strip {
  readonly root = document.createElement('div');
  private shown = '';
  private held?: (on: boolean) => void;
  constructor(host: HTMLElement) {
    this.root.id = 'ask-strip';
    this.root.hidden = true;
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', 'AI app');
    host.append(this.root);
    // Wherever the pointer is by then
    for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, () => this.release());
  }
  private release() {
    this.held?.(false);
    this.held = undefined;
  }
  show(words?: Words) {
    const { root } = this;
    if (!words) {
      this.shown = '';
      root.hidden = true;
      return;
    }
    const { text, note = '', busy, wrong, acts = [], close } = words,
      now = JSON.stringify([text, note, busy, wrong, acts.map((a) => [a.label, a.main, a.image]), close?.label]);
    // Someone may be about to press one of the buttons.
    if (now === this.shown && !root.hidden) return;
    this.shown = now;
    root.hidden = false;
    root.classList.toggle('busy', !!busy);
    root.classList.toggle('wrong', !!wrong);
    const line = document.createElement('div'),
      say = document.createElement('p'),
      row = document.createElement('div');
    line.className = 'says';
    row.className = 'acts';
    line.innerHTML = icon('spark');
    say.setAttribute('role', 'status');
    say.append(Object.assign(document.createElement('b'), { textContent: text }));
    if (note) say.append(Object.assign(document.createElement('span'), { textContent: note }));
    line.append(say);
    row.append(...acts.map((act) => this.button(act)));
    // A button with the focus keeps it, if it's still there.
    const focus = root.contains(document.activeElement) ? document.activeElement?.textContent : undefined;
    root.replaceChildren(line, ...(acts.length ? [row] : []), ...(close ? [this.button({ label: close.label, image: 'close', run: close.run }, true)] : []));
    if (focus) [...root.querySelectorAll('button')].find((b) => b.textContent === focus)?.focus();
  }
  private button({ label, title, image, main, run, hold }: Act, bare = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = main ? 'primary' : bare ? 'bare' : 'plain';
    if (image) b.innerHTML = icon(image);
    if (bare) {
      b.title = label;
      b.setAttribute('aria-label', label);
    } else b.append(Object.assign(document.createElement('span'), { textContent: label }));
    if (title) b.title = title;
    if (run) b.onclick = run;
    if (hold) {
      const press = () => {
        this.release();
        this.held = (on) => {
          b.setAttribute('aria-pressed', String(on));
          hold(on);
        };
        this.held(true);
      };
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        press();
      });
      b.addEventListener('keydown', (e) => {
        if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
        e.preventDefault();
        press();
      });
      b.addEventListener('keyup', () => this.release());
      b.addEventListener('blur', () => this.release());
      // A long press on a phone would open a menu.
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    return b;
  }
}
