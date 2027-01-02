import { crew, soldier } from '../shared/people.js';
import { camo, sandbags, planks, PI, flash, O } from '../shared/shapes.js';
import { deck } from '../shared/gear.js';
import { iron, buff, steps } from '../shared/rail.js';
import { chest, handle } from '../shared/fittings.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Flak wagon', about: 'Quadruple 20 mm guns behind sandbags guard the train', color: 0x5e3024,
  length: 10, pivots: 4.8, axles: 2, axleSpan: 4.8, wheel: 0.5, gear: false,
};
export default function (kit) {
  const b = kit.batch('Flak wagon'), { casting, steel, matte } = kit.finish;
  const boards = planks(kit), m = camo(kit), c = 0xa28f5e;
  deck(kit, b, info, boards, 'Halle  63 029');
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const y = 1.361 + k*0.221;
      kit.wall(b, info.color, [0, y, s*1.372], [8.798, 0.213, 0.071], boards);
      kit.wall(b, info.color, [4.364*s, y, 0], [0.072, 0.213, 2.691], boards);
    }
    for (const x of [-4.322, -2.104, 0, 2.104, 4.322]) {
      b.box(iron, [x, 1.418, s*1.423], [0.099, 0.553, 0.062], casting);
      b.box(iron, [x, 1.274, s*1.463], [0.193, 0.157, 0.067], steel);
      b.cyl(buff, [x, 1.264, s*1.489], 0.035, 0.251, 'x', steel, 8);
      kit.rivets(b, [x, 1.402, s*1.452], [0, 0.187, 0], 2, 'z', s, buff);
    }
    steps(kit, b, -3.49, s*1.331, iron, 2, 0.863, 0.733);
  }
  b.stamp([0, 1.24, 0], 0, () => {
    for (const s of [-1, 1]) {
      sandbags(kit, b, [[-2.3, 1.05*s], [2.3, 1.05*s]], 3, s+4);
      sandbags(kit, b, [[2.4*s, -0.9], [2.4*s, 0.9]], 3, s+5);
    }
    // Turn the sight, seat and controls together. The two diagonal pairs
    // of barrels alternate, each with a short spring return.
    kit.turned(b, c, O, [[0, 0.86], [0.106, 0.86], [0.292, 0.622], [0.367, 0.606], [0.369, 0]], 'y', m, 20);
    b.ring(iron, [0, 0.332, 0], 0.629, 0.034, 'y', steel, 20);
    b.move({ does: 'sway', at: [0, 0.3, 0], axis: 'y', angle: 0.41, seconds: 15 }, () => {
      b.cyl(c, [0, 0.525, 0], 0.469, 0.391, 'y', m, 16);
      b.box(c, [-0.379, 0.533, 0], [1.046, 0.156, 0.591], m);
      for (const s of [-1, 1]) {
        b.box(c, [0, 0.984, s*0.447], [0.644, 0.787, 0.092], m);
        b.cyl(iron, [0.104, 1.209, s*0.446], 0.184, 0.27, 'z', steel, 14);
        b.cyl(c, [0.104, 1.209, s*0.586], 0.127, 0.054, 'z', m, 12);
        b.stamp([0.75, 0.95, 0.68*s], [0, 0.202*s, 0.236], () => {
          b.box(c, O, [0.045, 1.057, 0.562], m);
          for (const z of [-0.25, 0.25]) kit.rivets(b, [0.02, -0.412, z], [0, 0.206, 0], 5, 'x', 1, 0x695032, 0.023);
          b.rod(iron, [-0.021, 0.067, 0], [-0.59, 0.041, -0.237*s], 0.035, steel, 6);
        });
        b.rod(iron, [-0.398, 0.675, s*0.143], [-0.425, 1.026, s*0.143], 0.022, steel, 6);
        b.rod(0x414838, [-0.683, 0.731, s*0.117], [-0.352, 0.675, s*0.135], 0.079, matte, 7);
        b.rod(0x414838, [-0.352, 0.675, s*0.135], [-0.317, 0.335, s*0.139], 0.07, matte, 7);
      }
      const pivot = [0.104, 1.209, 0];
      b.move({ does: 'swing', axis: 'z', at: pivot, seconds: 7.3, angle: 0.176 }, () => {
        b.stamp(pivot, [0, 0, 0.571], () => {
          b.box(c, O, [0.614, 0.371, 0.755], m);
          for (const s of [-1, 1]) {
            const timing = { seconds: 5.29, start: 0.152 + s*0.033 };
            b.move({ ...timing, does: 'pulse', duration: 0.297, by: [-0.106, 0, 0] }, () => {
              for (const q of [-1, 1]) {
                const z = q*0.299, y = q*s*0.157, at = [0, y, z];
                b.box(iron, [0.092, y, z], [0.857, 0.144, 0.138], steel);
                b.box(0x564f37, [-0.133, y, z+q*0.113], [0.297, 0.199, 0.128], casting);
                kit.turned(b, iron, at, [[0.426, 0.061], [0.952, 0.054], [1.012, 0.036],
                  [1.891, 0.033], [1.945, 0.058], [2.049, 0.057], [2.049, 0.026]], 'x', steel, 10);
                b.cyl(buff, [1.008, y, z], 0.057, 0.038, 'x', steel, 8);
                flash(kit, b, at, [2.046, y, z], 0.168, timing);
              }
            });
          }
        });
      });
      b.box(iron, [-0.701, 0.65, 0], [0.373, 0.082, 0.374], steel);
      b.box(iron, [-0.883, 0.844, 0], [0.067, 0.431, 0.371], steel);
      handle(b, [-0.648, 0.979, 0], 0.184, iron, steel, PI / 2);
      crew(kit, b, [-0.692, 1.016, 0], 'de', PI/2, true);
    });
    // The spotter and loader stand behind the arc swept by the barrels.
    b.stamp([-1.623, 0, 0.371], 1.244, () => soldier(kit, b, { side: 'de', pose: 'carry', weapon: 'none' }));
    b.stamp([-2.996, 0, -0.608], 1.774, () => soldier(kit, b, { side: 'de', pose: 'point', weapon: 'none' }));
    b.stamp([-3.628, 0, 0.333], -0.743, () => soldier(kit, b, { side: 'de', pose: 'stand' }));
    for (const z of [0.753, 0.017, -0.753]) chest(kit, b, [3.345, 0, z], z * 0.091);
    chest(kit, b, [3.957, 0, -0.084], PI / 2);
  });
}
