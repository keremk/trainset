import * as T from 'three';
import { consist, stock, railTop, type Frame } from '../railway/line.ts';
import { Batch, PI, shadow } from '../render/kit.ts';
import { Exhaust } from './exhaust.ts';
import { blued } from './finishes.ts';
import { locomotive } from './locomotive.ts';
import { wagon } from './wagons.ts';

export class Train {
  cars: T.Group[] = [];
  spin: ((s: number, frame: Frame) => void)[] = [];
  frames: Frame[] = [];
  steam: Exhaust;
  couplers: T.Group[] = [];
  constructor(scene: T.Scene) {
    stock.forEach((car, i) => {
      const root = new T.Group();
      root.name = car.id;
      root.userData.vehicle = i;
      scene.add(root);
      this.cars.push(root);
      this.spin.push(i === 0 ? locomotive(root) : wagon(root, car, i));
      const b = new Batch();
      b.plane(0x000000, [0, -0.045, 0], car.length * 1.35, 4.7, shadow, [-PI / 2, 0, 0]);
      b.build(root, 'Contact', false, false);
    });
    for (let i = 1; i < stock.length; i++) {
      const b = new Batch();
      b.box(0x28251e, [0, 0, 0], [1, 0.071, 0.085], blued);
      for (const s of [-1, 1]) {
        b.box(0x514839, [s * 0.377, 0, 0], [0.212, 0.079, 0.119], blued);
        b.cyl(0x806143, [s * 0.426, 0, 0], 0.056, 0.13, 'y', blued, 8);
      }
      this.couplers.push(b.build(scene, 'Drawbar'));
    }
    this.steam = new Exhaust(scene);
  }
  update(s: number, time: number, dt: number) {
    this.frames = consist(s);
    this.frames.forEach(({ x, z, dx, dz }, i) => {
      const root = this.cars[i];
      root.position.set(x, railTop, z);
      root.rotation.y = -Math.atan2(dz, dx);
      this.spin[i](s, this.frames[i]);
    });
    // Each end stays pinned to its own chassis as the cars turn through different angles.
    this.couplers.forEach((bar, i) => {
      const a = this.frames[i],
        b = this.frames[i + 1];
      const u = stock[i].length / 2 - 0.181,
        v = stock[i + 1].length / 2 - 0.181;
      const x = a.x - u * a.dx,
        z = a.z - u * a.dz;
      const dx = b.x + v * b.dx - x,
        dz = b.z + v * b.dz - z;
      bar.position.set(x + dx * 0.5, railTop + 1.084, z + dz * 0.5);
      bar.scale.x = Math.hypot(dx, dz);
      bar.rotation.y = -Math.atan2(dz, dx);
    });
    this.steam.update(this.frames[0], time, dt);
  }
}
