import * as T from 'three';
import { consist, stock, railTop, type Frame } from '../railway/line.ts';
import { Batch, PI, shadow, texture, random } from '../render/kit.ts';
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

// A fixed-size ring of soft, irregular steam puffs. Positions are in world space so they linger.
class Exhaust {
  puffs: { sprite: T.Sprite; age: number; seed: number }[] = [];
  timer = 0;
  next = 0;
  constructor(scene: T.Scene) {
    const rng = random(992);
    const alpha = texture(128, 128, (c) => {
      for (let j = 0; j < 90; j++) {
        const a = rng() * 2 * PI,
          r = rng() * 37,
          x = 64 + Math.sin(a) * r,
          y = 64 + Math.cos(a) * r;
        const g = c.createRadialGradient(x, y, 0, x, y, 8 + rng() * 18);
        g.addColorStop(0, 'rgba(255,255,255,.23)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }
    });
    for (let i = 0; i < 26; i++) {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: alpha,
          color: 0xfff9f2,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          rotation: rng() * 6.28,
        }),
      );
      sprite.visible = false;
      scene.add(sprite);
      this.puffs.push({ sprite, age: 10, seed: rng() });
    }
  }
  reset() {
    for (const p of this.puffs) p.sprite.visible = false;
    this.timer = 0;
  }
  update(engine: Frame, time: number, dt: number) {
    if (dt <= 0) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      const p = this.puffs[this.next++ % this.puffs.length];
      this.timer = 0.084 + 0.015 * Math.sin(time * 16);
      p.age = 0;
      p.sprite.visible = true;
      p.sprite.position.set(engine.x + 3.23 * engine.dx, railTop + 4.347, engine.z + 3.23 * engine.dz);
    }
    for (const puff of this.puffs) {
      const { sprite, seed } = puff;
      if (!sprite.visible) continue;
      puff.age += dt;
      const t = puff.age / 2.13;
      if (t >= 1) {
        sprite.visible = false;
        continue;
      }
      const h = dt * (1.9 + seed * 1.34 + 2.6 * (1 - t) ** 5);
      sprite.position.y += h;
      sprite.position.x += dt * (0.74 + 1.01 * Math.sin(time * 1.9 + seed));
      sprite.position.z += dt * (0.82 * Math.cos(4 * time + seed * 12) - 0.59);
      sprite.material.rotation += dt * (seed - 0.5);
      sprite.material.opacity = (0.216 + seed * 0.246) * (1 - t) ** 2;
      sprite.scale.setScalar(0.977 + Math.sqrt(t) * (3.02 + seed * 2.7));
    }
  }
}
