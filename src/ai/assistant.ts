// Ask AI in Build: from the request to what stays on the table. The conversation itself is a Session.
// Here its changes meet the bench and the table, and the owner decides what happens to them.
import { track } from '../analytics/analytics.ts';
import { creations } from '../catalog/creations.ts';
import { drafted, homeOf } from '../catalog/sets.ts';
import { keepModel, needed } from '../catalog/shop.ts';
import { filesOf } from '../catalog/texts.ts';
import type { ModelEditor } from '../interface/model-editor.ts';
import { rememberApp } from '../project/connected.ts';
import type { Settled } from '../project/bench.ts';
import type { Answer, Look } from '../project/messages.ts';
import { catalog, isVehicle, type ModelId } from '../railway/catalog.ts';
import { modelName, type Choice } from '../railway/choices.ts';
import { sameFinish } from '../railway/finish.ts';
import { allCars, copyItem, original, trainOf, type Copy, type Edit, type Formation, type Item, type Layout, type LayoutRules } from '../railway/layout.ts';
import { thingOf, weatheringFor } from '../railway/wishes.ts';
import { online, openBeside } from './apps.ts';
import { AskDialog, ideasFor, tableIdeas, trainIdeas, type Choice as Reach, type Started } from './ask.ts';
import { handOver, savedFor, Session, type Made, type Piece, type Subject } from './session.ts';
import { Strip, type Act, type Words } from './strip.ts';

export interface Host {
  root: HTMLElement;
  // The name that this layout has in the browser's storage. A starter gets another one with the first change.
  key: () => string;
  rules: LayoutRules;
  about: { layout: string; place?: string; era?: string };
  // The model files of a layout that an AI app made
  files?: Record<string, string>;
  editor: ModelEditor;
  current: () => Layout;
  // Every train and what it's called
  trains: () => readonly { id: string; name: string }[];
  active: () => boolean;
  // The bench is open, or open it with this model. Without a copy the model isn't on the table.
  benched: () => boolean;
  bench: (item: Item, target?: Copy) => void;
  leaveBench: () => void;
  // Draw the table again, and show where something is new
  show: () => void;
  news: (ids: readonly string[]) => void;
  commit: (edit: Edit) => boolean;
  put: (item: Item) => void;
  // A new model for this layout goes into the hand.
  bring: (choice: Choice) => void;
  say: (text: string, acts?: { label: string; run: () => void }[], time?: number) => void;
  resize: () => void;
  settle: () => void;
  picture: (wish: Look, item?: Item) => Promise<Answer>;
  faults: (item: Item) => Promise<string[]>;
}
// Someone who hasn't sent the request after this long may be stuck.
const patience = 45_000;

export class Assistant {
  private host: Host;
  private strip: Strip;
  private dialog: AskDialog;
  private session?: Session;
  // The model on the bench is the one that the AI app has.
  private mine = false;
  // The owner looks at how it was.
  private past = false;
  private version = 0;
  private slow = 0;
  private stuck = false;
  private away = false;

  constructor(host: Host) {
    this.host = host;
    this.strip = new Strip(host.root);
    this.dialog = new AskDialog(host.root, (subject, wish) => this.launch(subject, wish));
    // The window of the AI app covers a part of this one while the owner is over there.
    window.addEventListener('blur', () => this.step(true));
    window.addEventListener('focus', () => this.step(false));
    const saved = savedFor(host.key());
    if (saved) this.begin(new Session(saved, this.listener));
  }
  private step(away: boolean) {
    if (away === this.away) return;
    this.away = away;
    this.aside();
  }
  // How much of the window is hidden now
  get covered() {
    return this.away && this.session ? this.session.saved.covered : 0;
  }
  private aside() {
    const { root } = this.host,
      now = this.covered + 'px';
    if ((root.style.getPropertyValue('--covered') || '0px') === now) return;
    root.style.setProperty('--covered', now);
    root.classList.toggle('beside', this.covered > 0);
    if (this.host.active()) this.host.resize();
  }

  // ---- Asking

  // Something waits for an answer, and a new request would lose it.
  private waiting() {
    const { session } = this;
    if (!session?.changes.length || session.aside) return false;
    this.host.say(`Keep or discard what ${session.who} has changed, then ask again.`, session.scope === 'model' && !this.mine ? [{ label: 'Show it', run: () => this.showModel() }] : [], 6000);
    return true;
  }
  // From the bench, with the model as it is there
  askBench(item: Item, target?: Copy) {
    if (this.waiting()) return;
    this.dialog.open([this.oneModel(item, target)]);
  }
  // From the tag of what is chosen on the table
  askCopy(copy: Copy) {
    if (this.waiting()) return;
    const train = trainOf(this.host.current(), copy.id);
    this.dialog.open([this.oneModel(this.over(copy), copy), ...(train && train.cars.length > 1 ? [this.oneTrain(train)] : []), this.everything()]);
  }
  // From the header, for the whole table or the train that is in front
  askTable(train?: Formation) {
    if (this.waiting()) return;
    this.dialog.open([this.everything(), ...(train && train.cars.length > 1 ? [this.oneTrain(train)] : [])]);
  }
  askChoice(choice: Choice) {
    if (this.waiting()) return;
    this.dialog.open([this.oneModel(choice)]);
  }
  private oneModel(item: Item & { name?: string }, target?: Copy): Reach {
    const name = item.name ?? modelName(item),
      { kind } = catalog[item.model];
    return {
      name: 'This ' + nounOf(item.model),
      ideas: ideasFor(kind, item.model.includes('/')),
      subject: () => ({ scope: 'model', label: `“${name}” from my layout`, target: target?.id, pieces: [{ id: 'model', item: copyItem(item), name }] }),
    };
  }
  private oneTrain({ id, cars }: Formation): Reach {
    const name = this.host.trains().find((t) => t.id === id)?.name ?? 'Train';
    return {
      name: 'The whole train',
      ideas: trainIdeas,
      subject: () => ({ scope: 'train', label: `the train “${name}” on my layout`, target: id, pieces: this.piecesOf(this.host.current().trains.find((t) => t.id === id)?.cars ?? cars) }),
    };
  }
  private everything(): Reach {
    return { name: 'Everything', ideas: tableIdeas, subject: () => ({ scope: 'table', label: 'everything on my layout', pieces: this.allPieces() }) };
  }
  private piecesOf(items: readonly Copy[]): Piece[] {
    return items.map((c) => ({ id: c.id, item: copyItem(c), name: modelName(c), ...(c.pose ? { at: [c.pose.x, c.pose.z] as [number, number] } : {}) }));
  }
  private allPieces() {
    const { scenery, trains } = this.host.current(),
      names = this.host.trains();
    return [
      ...trains.flatMap((t) => this.piecesOf(t.cars).map((p, i) => ({ ...p, train: `${names.find((n) => n.id === t.id)?.name ?? 'Train'}, ${i + 1}` }))),
      ...this.piecesOf(scenery),
    ];
  }

  private async launch(subject: Subject, wish: (code: string) => string) {
    const { host } = this,
      { scope, pieces } = subject,
      { model } = pieces[0].item,
      first = `models/${model.slice(model.indexOf('/') + 1)}.js`,
      texts = scope !== 'model' || !model.includes('/') ? {} : homeOf(model) === drafted ? (host.files ?? {}) : await filesOf(homeOf(model)),
      own = texts[first] !== undefined;
    const opened = await handOver(
      {
        scope,
        ...host.about,
        things: pieces.map((p) => thingOf(p.item, p.id, p.name, p.at, p.train)),
        weathering: weatheringFor(pieces.map((p) => p.item.model)),
        ...(own ? { file: first } : {}),
      },
      own ? needed(texts, first) : {},
    );
    const request = wish(opened.handoff);
    return {
      request,
      done: ({ app, opened: shown, covered }: Started) => {
        this.close(true);
        this.begin(Session.start(opened, subject, app, host.key(), request, { opened: shown, covered }, this.listener));
        if (scope !== 'model') return this.draw();
        if (host.benched()) this.join();
        else this.showModel();
      },
    };
  }
  private get listener() {
    return {
      changed: (news: Map<string, readonly string[] | undefined>) => this.changed(news),
      update: () => this.draw(),
      picture: (wish: Look, item?: Item) => this.host.picture(wish, item),
      faults: (item: Item) => this.host.faults(item),
    };
  }
  private begin(session: Session) {
    this.session = session;
    this.version++;
    this.stuck = false;
    clearTimeout(this.slow);
    this.slow = window.setTimeout(() => {
      this.stuck = true;
      this.draw();
    }, patience);
    this.away = !document.hasFocus();
    this.aside();
  }
  close(quiet = false) {
    const { session, host } = this;
    if (!session) return;
    const open = session.changes.length > 0;
    session.close();
    this.session = undefined;
    clearTimeout(this.slow);
    this.past = false;
    this.version++;
    this.aside();
    this.release();
    if (quiet) return;
    if (open && session.scope !== 'model') host.show();
    this.draw();
  }

  // ---- On the bench

  // The bench is about to open with a copy from the table. If the AI app has it, it's shown as it is by now.
  joinedItem(item: Item, target?: Copy): Item | undefined {
    const { session } = this;
    this.release();
    if (session?.scope !== 'model' || !target || session.saved.target !== target.id || !sameFinish(item, target)) return;
    session.follow([{ ...session.before.get('model')!, item: copyItem(target) }]);
    this.join();
    return session.now.get('model')!.item;
  }
  private join() {
    this.mine = true;
    // On the bench it takes the place of the other models, so that nothing covers this one.
    this.host.root.querySelector('.alternatives')!.append(this.strip.root);
    this.host.editor.asking = true;
    this.host.root.classList.add('asking');
    this.draw();
  }
  private release() {
    if (this.mine) this.host.root.append(this.strip.root);
    this.mine = false;
    this.past = false;
    this.host.editor.asking = false;
    this.host.root.classList.remove('asking');
  }
  benchClosed() {
    if (this.mine && this.session?.aside) this.session.back();
    this.release();
    this.draw();
  }
  private get copy() {
    const id = this.session?.saved.target,
      { scenery, trains } = this.host.current();
    return id ? [...scenery, ...trains.flatMap((t) => t.cars)].find((c) => c.id === id) : undefined;
  }
  private showModel() {
    const { session, copy, host } = this;
    if (!session) return;
    if (session.saved.target && !copy) delete session.saved.target;
    if (copy) return host.bench(copy, copy);
    host.bench(session.now.get('model')!.item);
    this.join();
  }
  // The owner has changed the model on the bench.
  edited(item: Item) {
    if (this.mine) {
      this.session?.set('model', item);
      this.draw();
    }
  }

  // ---- On the table

  // What the owner sees: their layout, and over it what the AI app has changed and nobody has decided yet
  private seen?: { from: Layout; version: number; layout: Layout };
  layout(from: Layout): Layout {
    const { session, version } = this;
    if (!session || session.scope === 'model' || this.past) return from;
    const last = this.seen;
    // The trains only move to their places when there is a new list of them.
    if (last?.version === version && last.from.trains === from.trains && last.from.scenery === from.scenery) return last.layout;
    const news = new Map(session.changes.map((p) => [p.id, p.item]));
    const over = <C extends Copy>(c: C): C => {
      const item = news.get(c.id);
      if (!item) return c;
      const { wear: _, paints: __, patina: ___, ...rest } = c;
      return { ...rest, ...copyItem(item), ...(c.style ? { style: c.style } : {}) } as C;
    };
    const layout = !news.size
      ? from
      : {
          ...from,
          scenery: from.scenery.some((c) => news.has(c.id)) ? from.scenery.map(over) : from.scenery,
          trains: allCars(from).some((c) => news.has(c.id)) ? from.trains.map((t) => (t.cars.some((c) => news.has(c.id)) ? { ...t, cars: t.cars.map(over) } : t)) : from.trains,
        };
    this.seen = { from, version, layout };
    return layout;
  }
  // One copy as the owner sees it
  over<C extends Copy>(copy: C): C {
    const { session } = this,
      item = session && session.scope !== 'model' ? session.now.get(copy.id)?.item : undefined;
    return item && item.model === copy.model ? ({ ...copy, wear: undefined, paints: undefined, ...item } as C) : copy;
  }
  // The starter has become the owner's copy.
  renamed() {
    this.session?.belongs(this.host.key());
  }
  // The table has changed by the owner's own hand.
  tableChanged() {
    const { session, host } = this;
    if (!session) return;
    session.belongs(host.key());
    this.version++;
    if (session.scope === 'model') {
      if (session.saved.target && !this.copy) delete session.saved.target;
      return this.draw();
    }
    const pieces = session.scope === 'table' ? this.allPieces() : this.piecesOf(host.current().trains.find((t) => t.id === session.saved.target)?.cars ?? []);
    if (!pieces.length) return this.close();
    session.follow(pieces);
    this.draw();
  }

  // ---- What comes back

  private changed(news: Map<string, readonly string[] | undefined>) {
    const { session, host, mine } = this;
    this.version++;
    if (!session || !host.active()) return;
    if (session.scope === 'model') {
      if (mine && news.has('model')) host.editor.receive(session.now.get('model')!.item, news.get('model'));
      return;
    }
    if (host.benched() || !news.size) return;
    host.show();
    host.news([...news.keys()]);
  }

  // ---- The strip

  draw() {
    const { strip, host } = this,
      high = this.high;
    strip.show(host.active() ? this.words() : undefined);
    host.root.classList.toggle('stripped', !strip.root.hidden);
    // The table makes room for it.
    if (host.active() && !host.benched() && Math.abs(high - this.high) > 20) host.settle();
  }
  // How far down it reaches over the table
  get high() {
    const { root } = this.strip;
    return root.hidden ? 0 : root.getBoundingClientRect().bottom;
  }
  private words(): Words | undefined {
    const { session, host, mine } = this;
    if (!session) return;
    const { app, who, joined, state, scope } = session,
      // Joined comes a moment before the bench is open.
      bench = mine || host.benched();
    // Another model is on the bench.
    if (bench && !mine) return;
    const changes = session.changes.length,
      // Under the name that it still has on the table
      name = session.before.get('model')?.name ?? '',
      stop = { label: 'Close', run: () => this.stop() },
      show: Act = { label: 'Show it', main: true, run: () => this.showModel() };
    if (state === 'gone') return { text: 'This conversation has ended.', note: changes ? 'You can still keep what changed.' : 'Ask again to start a new one.', acts: this.decisions(), close: stop };
    if (!joined) {
      const { opened, request = '' } = session.saved,
        away = online(app) && opened;
      return {
        text: opened ? `Press send in ${app.name}` : `Your request is ready for ${app.name}`,
        note: this.stuck ? 'Nothing happening? Open it again, or connect Layout Yard once more.' : !opened ? 'The browser kept its window shut.' : plain(app.first) || 'Then the changes appear here.',
        busy: opened,
        acts: [
          { label: away ? 'Open again' : 'Open ' + app.name, main: !opened, run: () => this.again() },
          { label: 'Copy request', image: 'copy', run: () => void navigator.clipboard.writeText(request).then(() => host.say('Copied'), () => host.say('Your browser didn’t allow it.')) },
          ...(this.stuck ? [{ label: 'Connect again', run: () => this.dialog.connect(app.id) }] : []),
        ],
        close: stop,
      };
    }
    const offline = state === 'off' ? 'No connection. Trying again…' : '';
    if (scope === 'model' && !bench && !session.made.length) {
      // Nothing to see here until there is something to decide.
      if ((!changes || session.aside) && !session.building) return;
      return { text: session.building && !changes ? `${who} is building “${name}”` : `${who} has changed “${name}”`, note: offline, busy: session.building, acts: [show], close: stop };
    }
    if (session.mistake)
      return {
        text: 'The new shape doesn’t work yet',
        note: `${who} can see why and correct it.`,
        wrong: true,
        acts: [{ label: 'Copy the error', image: 'copy', run: () => void navigator.clipboard.writeText(session.mistake!).catch(() => {}) }, ...this.decisions()],
        close: stop,
      };
    if (session.building) return { text: session.latest ?? `${who} is building a new shape`, note: offline || 'Building it…', busy: true, acts: this.decisions(), close: stop };
    if (!changes && !session.made.length) {
      const settled = session.saved.settled > 0;
      // On the table there is nothing more to say until something new comes.
      if (settled && !bench) return;
      return { text: settled ? `${who} is still here` : `${who} is looking at ${scope === 'model' ? 'it' : 'your table'}`, note: offline || (settled ? 'Ask for more in its window.' : 'Changes appear here.'), busy: !settled, close: stop };
    }
    if (session.aside && !session.made.length) return { text: 'It’s in My creations now', note: 'The one on your table is as it was.', acts: this.decisions(), close: stop };
    return { text: session.latest ?? `${who} has changed ${changes === 1 ? (scope === 'model' ? 'it' : 'one model') : changes + ' models'}`, note: offline || 'Want more? Ask in its window.', acts: this.decisions(), close: stop };
  }
  private decisions(): Act[] {
    const { session, host } = this;
    if (!session) return [];
    const { scope, changes, made } = session,
      hold: Act = { label: 'Hold to compare', title: 'How it was before', image: 'show', hold: (on) => this.compare(on) },
      discard: Act = { label: 'Discard', run: () => this.discard() },
      place = made.map((m) => ({ label: `Place ${m.name}`, main: !changes.length, run: () => void this.take(m) }));
    if (scope !== 'model')
      return [
        ...place,
        ...(changes.length ? [hold, { label: 'Keep', main: true, run: () => this.keepTable() }, discard] : []),
      ];
    if (!this.mine) return changes.length ? [...place, { label: 'Show it', main: !place.length, run: () => this.showModel() }] : place;
    if (!changes.length) return place;
    const { copy } = this,
      { model } = session.now.get('model')!.item,
      alike = copy ? host.editor.alike.length : 0;
    return [
      ...place,
      hold,
      copy
        ? { label: 'Keep on this one', main: true, run: () => void this.keepModel() }
        : { label: isVehicle(model) ? 'Add to the train' : 'Place on the layout', main: true, run: () => void this.keepModel() },
      ...(alike > 1 ? [{ label: alike === 2 ? 'On both like it' : `On all ${alike} like it`, run: () => void this.keepModel(true) }] : []),
      ...(session.aside ? [] : [{ label: 'As a new model', run: () => host.editor.saveAs() }]),
      discard,
    ];
  }
  private stop() {
    const { session, host } = this;
    if (!session) return;
    const { changes } = session;
    // On the bench the model stays as the owner sees it, and they go on by hand.
    this.close();
    if (changes.length && session.scope !== 'model') host.say(`What ${session.who} changed is gone`);
  }
  private again() {
    const { session } = this;
    if (!session?.saved.request) return;
    const { app, saved } = session,
      url = app.open + encodeURIComponent(saved.request!),
      beside = online(app) ? openBeside(app.name) : undefined;
    if (beside) beside.go(url);
    else if (!online(app)) location.assign(url);
    else return this.host.say('Allow this page to open windows, or copy the request.');
    rememberApp(app.id);
    session.opened(beside?.covered ?? 0);
    this.aside();
    this.draw();
  }
  private compare(on: boolean) {
    const { session, host } = this;
    if (!session || this.past === on) return;
    this.past = on;
    if (session.scope === 'model') host.editor.compare(on ? session.before.get('model')!.item : undefined);
    else host.show();
  }

  // ---- What stays

  madeOf(model: ModelId): Made | undefined {
    return this.session?.madeAs(model);
  }
  private settle(as: Settled) {
    track('ask_settled', { as });
    this.session?.settle(as);
    this.version++;
  }
  private keepTable() {
    const { session, host } = this;
    if (!session?.changes.length) return;
    const items = Object.fromEntries(session.changes.map(({ id, item }) => [id, { item }]));
    // From here on it's the owner's layout, and there is nothing left to lay over it.
    this.settle('kept');
    host.commit({ type: 'remake', items });
  }
  private async keepModel(all = false) {
    const { session, host, copy } = this;
    if (!session) return;
    const { item } = session.now.get('model')!;
    try {
      // Check first whether it fits.
      const edit = copy ? host.editor.remake(all) : undefined,
        made = this.madeOf(item.model);
      if (made) await keepModel(item.model, made.shop, made.info);
      if (!edit) {
        this.settle('kept on this one');
        return host.put(item);
      }
      const { scenery } = host.current(),
        at = scenery.findIndex((c) => c.id === copy!.id);
      this.settle(all ? 'kept on all like it' : 'kept on this one');
      host.leaveBench();
      // A building with another shape is a new piece in the same place.
      if (host.commit(edit) && at >= 0) session.saved.target = host.current().scenery[at]?.id;
      this.tableChanged();
    } catch (e) {
      host.say((e as Error).message, [], 6000);
    }
  }
  // Under a name of its own. The bench asks for that.
  async save(item: Item, name: string) {
    const made = this.madeOf(item.model),
      { rules } = this.host;
    if (!made) {
      const id = creations.save(item, name, rules);
      if (this.mine) this.settle('saved as a new model');
      return id;
    }
    name = name.trim();
    if (!name || name.length > 32) throw Error('Enter a name of up to 32 characters.');
    const plain = sameFinish(item, original(item.model)),
      id = plain ? item.model : creations.save(item, name, rules);
    try {
      // A painted one stands in the catalog as it was painted, and not a second time without its paint.
      await keepModel(item.model, { ...made.shop, title: name, ...(plain ? {} : { hidden: true }) }, { ...made.info, name });
    } catch (e) {
      if (!plain) creations.forget(id);
      throw e;
    }
    if (this.mine) this.settle('saved as a new model');
    return id;
  }
  private async take(made: Made) {
    const { session, host } = this;
    try {
      await keepModel(made.model, made.shop, made.info);
      session?.took(made);
      track('ask_settled', { as: 'saved as a new model' });
      if (host.benched()) host.leaveBench();
      host.bring({ ...original(made.model), id: made.model, name: made.name } as Choice);
      this.draw();
    } catch (e) {
      host.say((e as Error).message, [], 6000);
    }
  }
  private discard() {
    const { session, host, mine } = this;
    if (!session) return;
    this.settle('discarded');
    if (mine) host.editor.receive(session.now.get('model')!.item);
    else host.show();
  }
}

export const nounOf = (model: ModelId) => {
  const { kind } = catalog[model];
  return kind === 'Locomotives' ? 'engine' : kind === 'People' ? 'figure' : kind === 'Buildings' ? 'building' : model === 'coach' ? 'coach' : 'wagon';
};
const plain = (html = '') => html.replace(/<[^>]+>/g, '');
