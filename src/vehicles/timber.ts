import { Batch, PI, numberPlate, random } from '../render/kit.ts';
import { catalog } from '../railway/catalog.ts';
import { black, blued, bright, timberGrain, iron, nickel, paint, sides, steel } from './finishes.ts';
import { rivets } from './parts.ts';

// Stack the logs in a triangular packing so each layer sits in the hollows below.
export function timber(b: Batch) {
  const c = catalog.timber.color,
    rng = random(995);
  for (let i = 0; i < 13; i++) {
    b.box(i % 2 ? 0x67452b : 0x765034, [0, 1.336, (i - 6) * 0.202], [8.46, 0.092, 0.196], timberGrain);
  }
  for (const s of sides) {
    b.round(c, [0, 1.436, s * 1.301], [8.546, 0.241, 0.077], 0.015, paint);
    for (const x of [-3.45, -1.23, 1.23, 3.45]) {
      b.round(c, [x, 2.179, s * 1.324], [0.123, 2.136, 0.119], 0.017, paint);
      b.box(iron, [x, 1.369, s * 1.354], [0.232, 0.52, 0.163], blued);
      b.box(steel, [x, 1.525, s * 1.444], [0.051, 0.051, 0.041], bright);
      b.box(steel, [x, 1.212, s * 1.444], [0.051, 0.051, 0.041], bright);
      b.round(iron, [x, 3.224, s * 1.324], [0.135, 0.056, 0.134], 0.01, blued);
      b.ring(nickel, [x, 1.133, s * 1.422], 0.068, 0.011, 'z', bright, 12);
    }
    for (const y of [1.357, 1.513])
      rivets(b, [-4.12, y, s * 1.348], [0.258, 0, 0], 33, 'z', s, steel, 0.016);
    b.box(black, [3.199, 1.422, s * 1.376], [1.14, 0.344, 0.045], blued);
    b.plane(
      0xffffff,
      [3.199, 1.422, s * 1.402],
      1.103,
      0.308,
      numberPlate(catalog.timber.number, '#f3d09a', '#262321'),
      [0, s < 0 ? PI : 0, 0],
    );
  }
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 5 - (row % 2); i++) {
      const z = (i - (row % 2 ? 1.5 : 2)) * 0.493;
      const y = 1.621 + row * 0.427,
        l = 7.66 + rng() * 0.568,
        x = (rng() - 0.5) * 0.216;
      const bark = [0x563623, 0x68412a, 0x492c1b, 0x7d5032][Math.floor(rng() * 4)];
      b.cyl(bark, [x, y, z], 0.245, l, 'x', timberGrain, 20);
      for (let k = 0; k < 15; k++) {
        const a = rng() * 2 * PI;
        b.cyl(
          k % 2 ? 0x422316 : 0x96623d,
          [(rng() - 0.5) * 5.82, y + 0.244 * Math.sin(a), z + 0.244 * Math.cos(a)],
          0.005 + rng() * 0.004,
          0.5 + 1.23 * rng(),
          'x',
          timberGrain,
          5,
        );
      }
      for (const s of sides) {
        const end = x + s * (l / 2 + 0.006);
        b.cyl(rng() > 0.45 ? 0xd4a76f : 0xbd935e, [end, y, z], 0.213, 0.014, 'x', timberGrain, 24);
        for (const r of [0.083, 0.143, 0.169, 0.193])
          b.ring(0x98683d, [end + s * 0.009, y + 0.009, z - 0.004], r, 0.003, 'x', timberGrain, 18);
        const a = rng() * 2 * PI;
        b.rod(
          0x5b3621,
          [end + s * 0.013, y, z],
          [end + s * 0.013, y + 0.196 * Math.sin(a), z + 0.196 * Math.cos(a)],
          0.007,
          timberGrain,
          5,
        );
      }
    }
  for (const x of [-2.67, 2.67]) {
    for (const s of sides) {
      b.rod(iron, [x, 1.284, 1.315 * s], [x, 2.977, 1.008 * s], 0.022, blued);
      b.rod(iron, [x, 2.977, 1.008 * s], [x, 3.156, 0.778 * s], 0.021, blued);
      b.cyl(nickel, [x, 1.527, 1.298 * s], 0.041, 0.216, 'y', bright, 10);
    }
    b.cyl(iron, [x, 3.156, 0], 0.021, 1.596, 'z', blued, 8);
  }
}
