import * as T from 'three';
import { consist, offsets, railTop, type Frame, type Path } from '../railway/line.ts';
import { catalog, type Car } from '../railway/catalog.ts';
import { initialLayout, type Vehicle } from '../railway/layout.ts';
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
  ahead = new T.Vector3(1, 0, 0);

export class Train {
  private scene: T.Scene;
  private library: ModelLibrary;
  private models: RunningModel[] = [];
  private template = drawbar();
  cars: T.Group[] = [];
  stock: Car[] = [];
  offsets: number[] = [];
  items: Vehicle[] = [];
  frames: Frame[] = [];
  steam: Exhaust;
  path?: Path;
  private couplers: T.Group[] = [];
  private seats = new Map<string, Seat>();

  constructor(scene: T.Scene, library = new ModelLibrary([]), items = initialLayout().train) {
    this.scene = scene;
    this.library = library;
    this.steam = new Exhaust(scene);
    this.configure(items);
  }

  get engine() {
    const first = this.stock[0];
    if (first.kind !== 'Locomotives') throw Error('Missing locomotive');
    return first;
  }

  // The driver's eyes. Built-in engines have a good place already. Others are looked at once.
  get seat(): Seat {
    const { model } = this.items[0],
      engine = this.engine;
    if (!guests.has(model)) return engine.cab as Seat;
    let seat = this.seats.get(model);
    if (!seat) {
      seat = clearSeat(this.models[0].root, engine.cab as Seat, engine.length, 'chimney' in engine);
      this.seats.set(model, seat);
    }
    return seat;
  }

  configure(items: Vehicle[]) {
    if (this.items[0]?.model !== items[0].model) this.steam.reset();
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
    this.stock = items.map((item) => catalog[item.model]);
    this.offsets = offsets(this.stock);
    this.models = items.map((item, i) => {
      const m = reuse.get(item.id) ?? this.library.running(item);
      m.root.userData.vehicle = i;
      if (!m.root.parent) this.scene.add(m.root);
      return m;
    });
    this.cars = this.models.map((m) => m.root);
    while (this.couplers.length > items.length - 1) this.scene.remove(this.couplers.pop()!);
    while (this.couplers.length < items.length - 1) {
      const bar = this.template.clone();
      this.couplers.push(bar);
      this.scene.add(bar);
    }
  }

  get parts(): T.Object3D[] {
    return [...this.cars, ...this.couplers];
  }
  // Take the whole train off the table, or put it back.
  show(on: boolean) {
    for (const part of this.parts) part.visible = on;
    if (!on) this.steam.reset();
  }
  // Cars that left the rails can lie at any angle. A coupling holds as long as it can reach.
  lie(frames: Frame[]) {
    this.frames = frames;
    this.couplers.forEach((bar, i) => {
      const u = this.stock[i].length / 2 - 0.181,
        v = this.stock[i + 1].length / 2 - 0.181;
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
    this.frames.forEach(({ x, z, dx, dz }, i) => {
      const root = this.cars[i];
      const f = this.frames[i];
      root.position.set(x, f.y ?? railTop, z);
      root.rotation.set(0, -Math.atan2(dz, dx), f.pitch ?? 0, 'YXZ');
      this.models[i].spin(s - this.offsets[i], f);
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
    if ('chimney' in this.engine) this.steam.update(this.frames[0], time, dt, this.engine.chimney);
  }
}
