import * as T from 'three';
import { backwards, consist, facingBack, mirrored, offsets, railTop, track, type Frame, type Path } from '../railway/line.ts';
import { catalog, originalTrain, type Car } from '../railway/catalog.ts';
import { leadOf, vehicles, type Vehicle } from '../railway/layout.ts';
import { Batch } from '../render/kit.ts';
import { Exhaust } from './exhaust.ts';
import { blued } from './finishes.ts';
import { guests, ModelLibrary, type RunningModel } from './library.ts';
import { clearSeat, type Seat } from './sight.ts';

function drawbar() {
  const b = new Batch();
  b.box(0x28251e, [0, 0, 0], [1, 0.071, 0.085], blued);
  for (const s of [-1, 1]) {
    b.box(0x514839, [s * 0.377, 0, 0], [0.212, 0.079, 0.119], blued);
    b.cyl(0x806143, [s * 0.426, 0, 0], 0.056, 0.13, 'y', blued, 8);
  }

  return b.build(new T.Group(), 'Drawbar');
}

const here = new T.Vector3(),
  there = new T.Vector3(),
  ahead = new T.Vector3(1, 0, 0),
  around = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
type Engine = Extract<Car, { kind: 'Locomotives' }>;

export class Train {
  private scene: T.Scene;
  private library: ModelLibrary;
  private models: RunningModel[] = [];
  private template = drawbar();
  cars: T.Group[] = [];
  // Seen in the direction of the train. The wheels of a turned vehicle lie the other way round.
  stock: Car[] = [];
  offsets: number[] = [];
  items: Vehicle[] = [];
  // Where every vehicle is, looking to the front of the train
  frames: Frame[] = [];
  path?: Path;
  // The engine with the driver, or -1
  lead = -1;
  private back?: { of?: Path; path: Path };
  // One plume for every chimney
  private plumes: Exhaust[] = [];
  private chimneys: { car: number; at: readonly [number, number] }[] = [];
  private couplers: T.Group[] = [];
  private seats = new Map<string, Seat>();

  constructor(scene: T.Scene, library = new ModelLibrary([]), items = vehicles(originalTrain)) {
    this.scene = scene;
    this.library = library;
    this.configure(items);
  }

  get engine(): Engine | undefined {
    return this.lead < 0 ? undefined : (catalog[this.items[this.lead].model] as Engine);
  }
  // Which way a vehicle looks itself
  private own(i: number) {
    const frame = this.frames[i];
    return this.items[i].turned ? facingBack(frame) : frame;
  }
  // The headlights of the engine with the driver
  get lamp() {
    const { engine, lead } = this;
    return engine && { frame: this.own(lead), headlight: engine.headlight };
  }

  // The driver's eyes, and the frame of the vehicle that they are in. Built-in engines have a good
  // place already. Others are looked at once. Without an engine you sit on the roof of the first car.
  get cab(): { seat: Seat; frame: Frame; offset: number; way: 1 | -1 } {
    const { engine, lead } = this,
      car = Math.max(0, lead),
      place = { frame: this.own(car), offset: this.offsets[car], way: this.items[car].turned ? (-1 as const) : (1 as const) };
    if (!engine) return { seat: [this.stock[0].length * 0.3, 5.3, 0, 0], ...place };
    const { model } = this.items[lead];
    let seat = guests.has(model) ? this.seats.get(model) : (engine.cab as Seat);
    if (!seat) {
      seat = clearSeat(this.models[lead].root, engine.cab as Seat, engine.length, 'chimney' in engine);
      this.seats.set(model, seat);
    }
    return { seat, ...place };
  }

  configure(items: Vehicle[]) {
    // Release customized paint before reusing a rig or removing a copy.
    const reuse = new Map<string, RunningModel>();
    this.models.forEach((m, i) => {
      const item = this.items[i];
      if (items.includes(item)) reuse.set(item.id, m);
      else {
        this.scene.remove(m.root);
        m.finish.dispose();
      }
    });
    this.items = items;
    this.stock = items.map((item) => (item.turned ? mirrored(catalog[item.model]) : catalog[item.model]));
    this.offsets = offsets(this.stock);
    this.lead = leadOf(items);
    this.models = items.map((item, i) => {
      const m = reuse.get(item.id) ?? this.library.running(item);
      m.root.userData.vehicle = i;
      m.root.userData.train = this;
      if (!m.root.parent) this.scene.add(m.root);
      return m;
    });
    this.cars = this.models.map((m) => m.root);
    while (this.couplers.length > items.length - 1) this.scene.remove(this.couplers.pop()!);
    while (this.couplers.length < items.length - 1) {
      const bar = this.template.clone();
      bar.userData.train = this;
      this.couplers.push(bar);
      this.scene.add(bar);
    }
    const chimneys = items.flatMap(({ model }, car) => {
      const engine = catalog[model];
      return 'chimney' in engine ? [{ car, at: engine.chimney as readonly [number, number] }] : [];
    });
    const key = (list: Train['chimneys']) => list.map(({ car, at }) => [car, ...at].join()).join('/');
    if (key(chimneys) !== key(this.chimneys)) this.rest();
    this.chimneys = chimneys;
    while (this.plumes.length > chimneys.length) this.plumes.pop()!.remove();
    while (this.plumes.length < chimneys.length) this.plumes.push(new Exhaust(this.scene));
  }

  get parts(): T.Object3D[] {
    return [...this.cars, ...this.couplers];
  }
  // Take the whole train off the table, or put it back.
  show(on: boolean) {
    for (const part of this.parts) part.visible = on;
    if (!on) this.rest();
  }
  // Clear away the steam, after the train was somewhere else.
  rest() {
    for (const plume of this.plumes) plume.reset();
  }
  // This train will not come back.
  remove() {
    this.scene.remove(...this.parts);
    for (const { finish } of this.models) finish.dispose();
    for (const plume of this.plumes) plume.remove();
    this.models = [];
    this.plumes = [];
  }
  // Turn a vehicle around where it lies.
  face(i: number) {
    if (this.items[i].turned) this.cars[i].quaternion.multiply(around);
  }
  // Cars that left the rails can lie at any angle. A coupling holds as long as it can reach.
  lie(frames: Frame[]) {
    this.frames = frames;
    this.couplers.forEach((bar, i) => {
      const u = (this.items[i].turned ? -1 : 1) * (this.stock[i].length / 2 - 0.181),
        v = (this.items[i + 1].turned ? -1 : 1) * (this.stock[i + 1].length / 2 - 0.181);
      this.cars[i].updateMatrix();
      this.cars[i + 1].updateMatrix();
      const a = here.set(-u, 1.084, 0).applyMatrix4(this.cars[i].matrix),
        b = there.set(v, 1.084, 0).applyMatrix4(this.cars[i + 1].matrix),
        long = a.distanceTo(b);
      bar.visible = long < 2.1 && this.cars[i].visible;
      bar.position.addVectors(a, b).multiplyScalar(0.5);
      bar.scale.x = long;
      bar.quaternion.setFromUnitVectors(ahead, b.sub(a).normalize());
    });
  }

  update(s: number, time: number, dt: number) {
    this.frames = consist(s, this.stock, this.offsets, this.path);
    this.frames.forEach((there, i) => {
      const { turned } = this.items[i],
        at = s - this.offsets[i];
      let f = there;
      if (turned) {
        if (!this.back || this.back.of !== this.path) this.back = { of: this.path, path: backwards(this.path ?? track) };
        f = { ...facingBack(there), line: this.back.path };
      }
      const root = this.cars[i];
      root.position.set(f.x, f.y ?? railTop, f.z);
      root.rotation.set(0, -Math.atan2(f.dz, f.dx), f.pitch ?? 0, 'YXZ');
      this.models[i].spin(turned ? -at : at, f);
    });
    // Each end stays pinned to its own chassis as the cars turn through different angles.
    this.couplers.forEach((bar, i) => {
      const a = this.frames[i],
        b = this.frames[i + 1];
      const u = this.stock[i].length / 2 - 0.181,
        v = this.stock[i + 1].length / 2 - 0.181;
      const x = a.x - u * a.dx,
        z = a.z - u * a.dz;
      const dx = b.x + v * b.dx - x,
        dz = b.z + v * b.dz - z;
      const y = (a.y ?? railTop) - u * Math.sin(a.pitch ?? 0),
        dy = (b.y ?? railTop) + v * Math.sin(b.pitch ?? 0) - y;
      bar.position.set(x + dx * 0.5, y + dy * 0.5 + 1.084, z + dz * 0.5);
      bar.scale.x = Math.hypot(dx, dz, dy);
      bar.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), 'YXZ');
    });
    this.chimneys.forEach(({ car, at }, i) => this.plumes[i].update(this.own(car), time, dt, at));
  }
}
