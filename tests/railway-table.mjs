// A railway without a picture: the trains, points and signals of a starter, for tests of the traffic
import { projects, openingLayout } from '../src/railway/projects.ts';
import { Traffic } from '../src/railway/traffic.ts';
import { Yard, placeSignals } from '../src/play/yard.ts';
import { RouteService, placed } from '../src/track/running.ts';
import { Movement, consist, mirrored, offsets } from '../src/railway/line.ts';
import { catalog } from '../src/railway/catalog.ts';
import { leadOf, preview, vehicles } from '../src/railway/layout.ts';

// A model as it comes out of the catalog
export const itemOf = (model) => vehicles([model])[0];
// A train that is drawn nowhere
export class PlainTrain {
  constructor(items) {
    this.configure(items);
  }
  configure(items) {
    this.items = items;
    this.stock = items.map((c) => (c.turned ? mirrored(catalog[c.model]) : catalog[c.model]));
    this.offsets = offsets(this.stock);
    this.lead = leadOf(items);
    this.frames = [];
  }
  get engine() {
    return this.lead < 0 ? undefined : catalog[this.items[this.lead].model];
  }
  update(s) {
    this.frames = consist(s, this.stock, this.offsets, this.path);
  }
  rest() {}
  remove() {
    this.removed = true;
  }
}

export function railway(id, { still = false, search = '' } = {}) {
  const project = projects[id],
    { line, rules } = project,
    base = openingLayout(project),
    service = line.single ? undefined : new RouteService(base.trains[0].cars, new URLSearchParams(search), line, project.speed),
    motion = service ?? new Movement(),
    yard = new Yard(line),
    table = { still };
  if (!service) motion.speed = project.speed;
  placeSignals(yard, () => 1);
  const traffic = new Traffic(project, base, table, motion, service, yard, placed(line), (cars) => new PlainTrain(cars));
  let next = 100;
  const api = {
    project,
    line,
    base,
    traffic,
    table,
    yard,
    layout: base,
    // The rails of the timetable, and every loop with trains of its own
    parties: [...new Set(Object.values(rules.tracks).map((t) => t.share))],
    edit(edit) {
      api.layout = preview(api.layout, edit, base, (next += 10), rules, next);
      traffic.sync(api.layout.trains);
      traffic.draw();
      return api.layout;
    },
    room: (models, party) => traffic.room(vehicles(models), (on) => !party || rules.tracks[on].share === party),
    // Put a train on free track, at a part of all the places where it could stand.
    add(models, party, part = 0.4) {
      const berths = api.room(models, party);
      if (!berths.length) return;
      const { stand } = berths[Math.floor(berths.length * part)],
        [first, ...rest] = models;
      api.edit({ type: 'add', item: itemOf(first), stand });
      const { id } = api.layout.trains.at(-1);
      rest.forEach((model, i) => api.edit({ type: 'insert', train: id, at: i + 1, item: itemOf(model) }));
      return id;
    },
    run(seconds, each) {
      for (let t = 0; t < seconds; t += 1 / 30) {
        if (!table.still) traffic.step(1 / 30, t);
        each?.(t);
      }
    },
    // Two trains that stand in each other, or nothing
    contact() {
      const { box } = traffic,
        { runners } = box;
      for (const r of runners) r.look();
      for (const [i, a] of runners.entries())
        for (const b of runners.slice(i + 1)) if (box.contact(a, b)) return [traffic.drivers[i].name, traffic.drivers[runners.indexOf(b)].name];
      return;
    },
    // How far every train goes in this time, in scene metres
    moved(seconds) {
      const far = traffic.drivers.map(() => 0);
      api.run(seconds, () => traffic.drivers.forEach((d, i) => (far[i] += d.now / 3.6 / 30)));
      return far;
    },
  };
  traffic.sync(base.trains);
  traffic.draw();
  return api;
}
