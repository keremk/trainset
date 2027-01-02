import { along, arch, ONE, O, PI } from '../shared/shapes.js';
import { gear } from '../shared/gear.js';
import { endGear, transfers, plate, line, steps, iron, soot, buff, brass } from '../shared/rail.js';
export const info = {
  kind: 'wagon', type: 'service', name: 'Tub tender', about: 'Round-bellied tender of the class 52, full of coal', color: 0x3b3f3e,
  length: 9.2, pivots: 4.6, axles: 4, axleSpan: 1.8, wheel: 0.5, gear: false,
};
export default function (kit) {
  const b = kit.batch('Tender'), { paint, casting, steel, chrome, matte, warm } = kit.finish;
  transfers(kit, b, 4);
  const body = info.color, r = kit.random(3);
  gear(kit, info);
  endGear(kit, b, info.length, iron);
  const tub = (w, height, d) => along(kit, [...arch(w, -height, 20, 1.955),
    [-w, 2.691], [-w+0.312, 3.046], [w-0.312, 3.046], [w, 2.691]], d);
  b.add(tub(1.42, 1.104, 7.748), body, O, ONE, paint);
  const band = tub(1.438, 1.12, 0.063);
  for (const x of [-3.821, -2.206, -1.032, 1.032, 2.206, 3.821]) b.add(band, iron, [x, 0, 0], ONE, steel);
  b.box(iron, [0, 0.987, 0], [8.013, 0.203, 0.886], casting);
  for (const x of [-3.73, 3.73]) b.box(iron, [x, 1.239, 0], [0.596, 0.127, 2.727], casting);
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? 0 : PI;
    for (const y of [1.961, 2.686]) b.box(iron, [0, y, 1.422*s], [7.78, 0.057, 0.074], casting);
    // Stiffening straps on the curved tank and the coal bunker above it.
    for (const x of [-3.8, -2.205, -1.034, 1.034, 2.205, 3.8])
      kit.rivets(b, [x, 2.033, 1.437*s], [0, 0.147, 0], 5, 'z', s, 0x7f7d71, 0.02);
    plate(kit, b, 'Deutsche Reichsbahn', [0, 2.489, 1.432*s], 1.728, 0.161, yaw);
    plate(kit, b, 'Bw Falkenried', [0, 2.163, 1.432*s], 1.278, 0.141, yaw, 0x6d6959);
    plate(kit, b, '2′2′ T 30', [2.979, 2.308, 1.432*s], 1.064, 0.194, yaw, 0x6d6959);
    b.box(body, [0.6, 3.307, s*1.14], [5.606, 0.647, 0.074], paint);
    for (const y of [3.04, 3.631]) b.box(iron, [0.6, y, s*1.142], [5.731, 0.072, 0.158], steel);
    for (const x of [-2.149, -0.786, 0.6, 1.986, 3.349]) {
      b.box(iron, [x, 3.323, s*1.184], [0.099, 0.617, 0.08], casting);
      kit.rivets(b, [x, 3.112, s*1.223], [0, 0.211, 0], 3, 'z', s, buff, 0.021);
    }
    for (const x of [-3.734, -3.251]) {
      b.rod(iron, [x, 0.845, s*1.456], [x, 2.79, s*1.456], 0.033, steel, 8);
      line(kit, b, buff, [[x, 2.698, s*1.456], [x, 3.183, s*1.429], [x, 3.309, s*1.24], [x, 3.039, s*1.025]], 0.023, chrome);
    }
    for (let i = 0; i < 6; i++) b.rod(buff, [-3.734, 0.905 + i*0.352, s*1.456], [-3.251, 0.905 + i*0.352, s*1.456], 0.027, steel, 7);
    steps(kit, b, 3.701, s*1.319, iron, 2, 0.938);
    b.rod(buff, [3.709, 1.274, s*1.449], [3.709, 2.703, s*1.449], 0.022, chrome, 7);
    b.cyl(iron, [-3.924, 1.915, s*0.947], 0.157, 0.194, 'x', steel, 14);
    b.cyl(0xef6038, [-4.028, 1.915, s*0.947], 0.105, 0.036, 'x', warm, 14);
  }
  for (const x of [-2.207, 3.407]) b.box(body, [x, 3.316, 0], [0.067, 0.629, 2.361], paint);
  plate(kit, b, '52 7415', [-3.887, 2.463, 0], 1.192, 0.273, -PI/2);

  // The heap under the angular lumps keeps the bunker dark even between
  // stones. Sharing a low-poly shape leaves room for more varied sizes.
  const heap = (x, z) => 3.539 + 0.404*Math.sqrt(Math.max(0, 1 - x*x - z*z));
  b.box(0x171719, [0.6, 3.31, 0], [5.511, 0.468, 2.172], matte);
  b.ball(0x131314, [0.6, 3.531, 0], [2.671, 0.383, 1.076], matte);
  for (let i = 0; i < 162; i++) {
    const u = r()*2-1, v = r()*2-1, q = 0.094 + r()*0.119;
    b.stone([0x171718, 0x28272a, 0x333333, 0x212122][i%4], [0.6+u*2.589, heap(u,v), v*0.963],
      [1.338*q, 0.742*q, q], matte, [r()*6, r()*6, r()*6]);
  }
  // Lid, hinge, latch and water filler on the back deck.
  kit.turned(b, iron, [-3.01, 3.038, 0], [[0, 0.479], [0.079, 0.456], [0.096, 0.482], [0.15, 0.47], [0.169, 0.42], [0.175, 0]], 'y', casting, 22);
  b.cyl(buff, [-3.422, 3.201, 0], 0.043, 0.491, 'z', chrome, 9);
  b.box(brass, [-2.572, 3.205, 0], [0.208, 0.057, 0.111], chrome);
  for (const z of [-0.111, 0.111]) b.cyl(iron, [-3.012, 3.25, z], 0.023, 0.103, 'y', steel, 7);
  b.cyl(buff, [-3.012, 3.306, 0], 0.026, 0.253, 'z', chrome, 8);
}
