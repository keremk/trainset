// "Ask AI": say what should change and on what, then carry on in the AI app with that request filled in.
// The app opens beside this window. An app that isn't connected yet is connected on the way, once.
import { track } from '../analytics/analytics.ts';
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { connectedApps, rememberApp, type App } from '../project/connected.ts';
import { aiApps, appOf, online, openBeside } from './apps.ts';
import type { Subject } from './session.ts';

export interface Choice {
  // On the button: "This boxcar"
  name: string;
  subject: () => Subject;
  ideas: readonly (readonly [name: string, text: string])[];
}
export interface Started {
  app: App;
  request: string;
  opened: boolean;
  covered: number;
}
type Launch = (subject: Subject, wish: (code: string) => string) => Promise<{ request: string; done: (started: Started) => void }>;

export class AskDialog {
  private dialog: UiDialogElement;
  private choices: Choice[] = [];
  private choice = 0;
  private app = aiApps[0];
  private busy = false;
  private launch: Launch;
  private wish: HTMLTextAreaElement;
  private $ = <E extends HTMLElement>(q: string) => this.dialog.querySelector<E>(q)!;
  private every = <E extends HTMLElement>(q: string) => this.dialog.querySelectorAll<E>(q);

  constructor(root: HTMLElement, launch: Launch) {
    this.launch = launch;
    root.insertAdjacentHTML(
      'beforeend',
      modal(
        'ask',
        modalHead('Ask AI', 'close-ask', 'Close') +
          `<section data-step="wish">
            <div class="segments reach" role="group" aria-label="What should change"></div>
            <textarea id="ask-wish" rows="3" maxlength="1500" aria-label="What should change?"></textarea>
            <div class="ideas"></div>
            <div class="segments apps" role="group" aria-label="AI app">${aiApps.map((a) => `<button type="button" data-app="${a.id}">${a.name}</button>`).join('')}</div>
            <button type="button" class="primary" data-go></button>
          </section>
          <section data-step="connect">
            ${aiApps.map((a) => `<div data-connect="${a.id}">${a.connect}</div>`).join('')}
            <div class="actions"><button type="button" class="plain" data-back>Back</button><button type="button" class="primary" data-open></button></div>
          </section>
          <p id="ask-status" role="status"></p>`,
        matchMedia('(hover: hover)').matches ? '#ask-wish' : 'content',
      ),
    );
    this.dialog = root.querySelector<UiDialogElement>('#ask')!;
    const { $, every } = this;
    this.wish = $('#ask-wish');
    this.wish.onkeydown = (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('[data-go]').click();
    };
    for (const b of every('[data-app]')) b.onclick = () => this.choose(b.dataset.app as App);
    $('[data-go]').onclick = () => (connectedApps().includes(this.app.id) ? void this.go() : this.connect());
    $('[data-open]').onclick = () => void this.go();
    $('[data-back]').onclick = () => this.step('wish');
    for (const b of every('[data-copy]'))
      b.onclick = async () => {
        const done = await navigator.clipboard.writeText(b.dataset.copy!).then(
          () => true,
          () => false,
        );
        this.say(done ? 'Copied' : 'Select the text and copy it.');
      };
  }
  open(choices: Choice[], first = 0) {
    this.choices = choices;
    this.say('');
    this.reach(first);
    this.choose(connectedApps()[0] ?? this.app.id);
    this.step('wish');
    this.dialog.open = true;
    track('ask_opened', { what: choices[first].subject().scope });
  }
  // The steps to connect an app, for someone whose app doesn't find Layout Yard
  connect(app = this.app.id) {
    this.choose(app);
    this.step('connect');
    this.dialog.open = true;
    track('connect_opened', { app });
  }
  private say(text: string) {
    this.$('#ask-status').textContent = text;
  }
  private reach(at: number) {
    this.choice = at;
    const group = this.$('.reach'),
      { ideas } = this.choices[at];
    group.hidden = this.choices.length < 2;
    group.replaceChildren(
      ...this.choices.map(({ name }, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = name;
        b.setAttribute('aria-pressed', String(i === at));
        b.onclick = () => this.reach(i);
        return b;
      }),
    );
    this.wish.placeholder = ideas[0][1];
    this.$('.ideas').replaceChildren(
      ...ideas.map(([name, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = name;
        b.onclick = () => {
          // Never lose what the owner wrote.
          const own = this.wish.value.trim() && !this.choices.some((c) => c.ideas.some(([, idea]) => idea === this.wish.value.trim()));
          this.wish.value = own ? this.wish.value.trimEnd() + ' ' + text : text;
          this.wish.focus();
        };
        return b;
      }),
    );
  }
  private choose(id: App) {
    this.app = appOf(id);
    for (const b of this.every('[data-app]')) b.setAttribute('aria-pressed', String(b.dataset.app === id));
    for (const how of this.every('[data-connect]')) how.hidden = how.dataset.connect !== id;
    this.label();
  }
  private label() {
    const open = this.busy ? 'Opening…' : 'Open in ' + this.app.name,
      go = this.$<HTMLButtonElement>('[data-go]'),
      on = this.$<HTMLButtonElement>('[data-open]');
    go.textContent = connectedApps().includes(this.app.id) ? open : 'Connect ' + this.app.name;
    on.textContent = open;
    go.disabled = on.disabled = this.busy;
    // Without something to change there's only the way to connect.
    on.hidden = !this.choices.length;
  }
  private step(step: 'wish' | 'connect') {
    for (const section of this.every('[data-step]')) section.hidden = section.dataset.step !== step;
    this.$('ui-dialog-title').textContent = step === 'wish' ? 'What should change?' : 'Connect ' + this.app.name;
    this.label();
  }
  private async go() {
    if (this.busy) return;
    const { app } = this,
      subject = this.choices[this.choice].subject(),
      text = this.wish.value.trim(),
      // Right now, while the click still counts
      beside = online(app) ? openBeside(app.name) : undefined;
    this.busy = true;
    this.say('');
    this.label();
    try {
      const { request, done } = await this.launch(
        subject,
        (code) =>
          `Use the Layout Yard connector. Call get_status with the project ${code} to see ${subject.label}.\n\n` +
          (text || 'Then ask me what I would like to change.'),
      );
      // Closed in the meantime
      if (!this.dialog.open) return beside?.close();
      rememberApp(app.id);
      track('ask_sent', { app: app.id, what: subject.scope });
      const url = app.open + encodeURIComponent(request);
      if (beside) beside.go(url);
      else if (!online(app)) location.assign(url);
      this.dialog.open = false;
      this.wish.value = '';
      done({ app: app.id, request, opened: !!beside || !online(app), covered: beside?.covered ?? 0 });
    } catch (e) {
      console.warn(e);
      beside?.close();
      this.say(navigator.onLine ? 'That didn’t work. Try again in a moment.' : 'You are offline.');
    } finally {
      this.busy = false;
      this.label();
    }
  }
}

// ---- Things to ask for
const vehicle = [
  ['Years in a siding', 'It has stood in a siding for years: faded paint, rust along the edges and a little moss.'],
  ['A small railway', 'Paint it for a small private railway: dark green with cream lines, well kept but not new.'],
] as const;
const house = [
  ['Nobody lives here', 'Nobody has lived here for a long time: damp walls, fallen plaster and moss on the roof.'],
  ['Freshly painted', 'Freshly painted in warm colors that suit the place, with a darker roof.'],
] as const;
const person = [
  ['Sunday best', 'Dressed for Sunday, in colors of the time.'],
  ['After work', 'After a long day of work: a faded jacket and dusty boots.'],
] as const;
export const ideasFor = (kind: string, rebuild: boolean) =>
  kind === 'People'
    ? person
    : kind === 'Buildings'
      ? ([...house, ...(rebuild ? ([['A café', 'Turn it into a café with an awning, two tables in front and a sign.']] as const) : [])] as const)
      : ([...vehicle, ...(rebuild && kind === 'Wagons' ? ([['A place to live', 'Turn it into a bunkhouse for the track crew, with windows, a stove pipe and steps.']] as const) : [])] as const);
export const trainIdeas = [
  ['A working train', 'Weather it like a train that works every day. The engine is the oldest, and one wagon has just come from the workshop.'],
  ['One railway', 'Give all of them the colors of one railway, so that they belong together.'],
] as const;
export const tableIdeas = [
  ['Ten years later', 'Show the whole layout ten years later. Houses beside the track get soot, those at the edge moss, and the trains road dust.'],
  ['Fresh for summer', 'Everything has been painted for the summer season. Muted, friendly colors, and hardly any dirt.'],
  ['Something new', 'Make a kiosk that sells pretzels, for the station.'],
] as const;
