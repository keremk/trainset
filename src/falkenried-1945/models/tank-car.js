import { panzer } from '../shared/armour.js';
import { PI, planks, profile, ONE } from '../shared/shapes.js';
import { deck } from '../shared/gear.js';
import { iron } from '../shared/rail.js';
import { chest, roll, tow } from '../shared/fittings.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Heavy flat wagon with Panzer', about: 'Four-axle flat wagon with a chained Panzer IV', color: 0x4a2b22,
  length: 12.4, pivots: 7.4, axles: 4, axleSpan: 1.8, wheel: 0.47, gear: false,
};
export default function (kit) {
  const b = kit.batch('Tank wagon'), boards = planks(kit), { steel, casting } = kit.finish;
  deck(kit, b, info, boards, 'SSyms  Köln  4 612');
  const T = kit.T, link = new T.TorusGeometry(1, 0.214, 4, 8);
  const tie = (a, end) => {
    const start = new T.Vector3(...a), dir = new T.Vector3(...end).sub(start);
    const count = Math.ceil(dir.length() / 0.115), length = dir.length() / count;
    const axis = new T.Vector3(1, 0, 0);
    const flat = new T.Quaternion().setFromUnitVectors(axis, dir.normalize());
    const edge = flat.clone().multiply(new T.Quaternion().setFromAxisAngle(axis, PI / 2));
    for (let i = 0; i < count; i++) {
      const centre = start.clone().addScaledVector(dir, (i+0.5)*length);
      b.add(link, i%3 ? 0x554f43 : 0x756755, centre.toArray(), [length*0.655, 0.042, 0.052], steel, i%2 ? edge : flat);
    }
  };
  b.stamp([-0.3, 1.24, 0], 0, 0.92, () => {
    panzer(kit, b);
    for (const s of [-1, 1]) tow(b, -2.874, 0.816, 0.69*s, iron, steel);
  });
  const chock = profile(kit, [[-0.284, 0], [0.257, 0], [0.262, 0.32], [0.147, 0.32]], 0.463);
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const x = k*4.449, z = 1.174*s;
    b.box(iron, [x, 1.258, z], [0.296, 0.032, 0.209], casting);
    b.ring(iron, [x, 1.317, z], 0.086, 0.023, 'z', steel, 10);
    // Attach to the actual eyes on the scaled hull, clear of the tracks.
    tie([x, 1.369, z], [-0.3 + 0.92*(k > 0 ? 2.898 : -3.01), 1.24 + 0.92*0.774, 0.92*0.69*s]);
    const cx = k > 0 ? 1.753 : -2.586;
    b.add(chock, 0x8c6841, [cx, 1.24, 1.072*s], ONE, boards, [0, k > 0 ? 0 : PI, 0]);
    b.box(iron, [cx+0.26*k, 1.317, 1.072*s], [0.068, 0.15, 0.416], steel);
  }
  chest(kit, b, [-4.94, 1.24, -0.429], PI/2);
  chest(kit, b, [-4.94, 1.24, 0.429], PI/2);
  roll(kit, b, [4.951, 1.462, 0], 1.847, 0.224, 0x72654b);
}
