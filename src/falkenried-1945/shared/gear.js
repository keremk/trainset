import { PI, O } from './shapes.js';
import { endGear, iron, soot, buff, plate } from './rail.js';

// One rotating batch per axle, including both polished treads, their
// raised inner flanges, the dished wheel centres and reinforcement ribs.
export function gear(kit, info) {
  const { pivots, axles, axleSpan, wheel: R } = info;
  const { steel } = kit.finish;
  const axle = (frame, x, truck) => {
    const w = kit.moving({ x, y: R, radius: R, truck }, 'Wagon axle');
    w.cyl(iron, O, 0.083, 2.049, 'z', steel, 8);
    for (const s of [-1, 1]) {
      const z = s * 0.761;
      w.stamp([0, 0, z], s < 0 ? PI : 0, () => {
        kit.turned(w, buff, O, [[-0.085, R - 0.071], [-0.085, R + 0.024], [-0.065, R + 0.025],
          [-0.047, R], [0.063, R], [0.067, R - 0.06]], 'z', steel, 20);
        kit.turned(w, iron, O, [[0.071, R - 0.056], [0.038, R - 0.087],
          [-0.013, R - 0.183], [0.061, 0.127], [0.098, 0.118], [0.098, 0.058]], 'z', steel, 20);
        for (let i = 0; i < 4; i++) w.box(iron, [0, 0, 0.024], [2*R - 0.099, 0.039, 0.068], steel, [0, 0, i*PI/4]);
      });
      const y = R + 0.271, u = s*1.013;
      frame.box(iron, [x, R, u], [0.317, 0.298, 0.229], steel);
      frame.cyl(0x5c554b, [x, R, 1.143*s], 0.11, 0.061, 'z', steel, 10);
      frame.cyl(buff, [x, R, 1.179*s], 0.047, 0.034, 'z', steel, 6);
      for (let i = 0; i < 4; i++) frame.box(iron, [x, y + 0.044*i, u], [0.716 + 0.209*i, 0.038, 0.144], steel);
      frame.box(0x574b3e, [x, y, u], [0.142, 0.354, 0.193], steel);
      for (const k of [-1, 1]) {
        frame.rod(iron, [x+k*0.609, 0.979, u], [x+k*0.126, R-0.054, u], 0.038, steel, 5);
        frame.cyl(buff, [x+k*0.609, y+0.12, u+s*0.079], 0.041, 0.048, 'z', steel, 6);
      }
    }
  };

  if (axles === 2) {
    const b = kit.batch('Axle boxes');
    for (const x of [-axleSpan / 2, axleSpan / 2]) axle(b, x);
    return;
  }
  for (const truck of [1, -1]) {
    const c = truck * pivots / 2, b = kit.batch('Bogie', { truck });
    for (const k of [-1, 1]) axle(b, c + k*axleSpan/2, truck);
    b.box(iron, [c, R + 0.192, 0], [0.492, 0.244, 2.069], steel);
    b.cyl(iron, [c, R + 0.32, 0], 0.39, 0.321, 'y', steel, 10);
    for (const s of [-1, 1]) {
      const z = s*0.986;
      b.box(iron, [c, R + 0.227, z], [axleSpan + 0.701, 0.098, 0.123], steel);
      b.box(iron, [c, R - 0.173, z], [axleSpan * 0.53, 0.073, 0.161], steel);
      for (const k of [-1, 1]) {
        b.rod(iron, [c + k*axleSpan/2, R + 0.179, z], [c + k*axleSpan*0.232, R - 0.169, z], 0.063, steel, 5);
        const x = c + 0.169*k;
        b.cyl(soot, [x, R + 0.018, z], 0.092, 0.293, 'y', steel, 8);
        for (let j = 0; j < 5; j++) b.cyl(0x5a554a, [x, R - 0.106 + 0.058*j, z], 0.111, 0.028, 'y', steel, 8);
      }
    }
  }
}

// Common timber deck and steel channel frame. The cross braces and
// brake cylinder occupy the space between the wheelsets.
export function deck(kit, b, info, boards, mark) {
  const { steel, casting } = kit.finish, l = info.length - 1.103;
  gear(kit, info);
  endGear(kit, b, info.length, iron);
  b.box(iron, [0, 1.061, 0], [l, 0.194, 2.364], casting);
  const count = Math.round(l / 0.305), step = l/count;
  for (let i = 0; i < count; i++) {
    const x = (0.5 + i) * step - l/2;
    b.box(i % 5 ? 0x7d6146 : 0x6a523b, [x, 1.198, 0], [step - 0.009, 0.084, 2.817], boards);
  }
  for (const s of [-1, 1]) {
    b.box(info.color, [0, 1.039, s*1.37], [l, 0.253, 0.067], casting);
    for (const y of [0.925, 1.155]) b.box(iron, [0, y, 1.337*s], [l, 0.036, 0.21], steel);
    for (let i = 0; i <= 8; i++) {
      const x = (i-4)*(l-0.153)/8;
      b.box(iron, [x, 1.04, s*1.42], [0.082, 0.217, 0.039], steel);
      for (const h of [0.982, 1.098]) b.stone(buff, [x, h, s*1.444], [0.025, 0.022, 0.015], steel);
    }
    const p = info.pivots * 0.5;
    for (const k of [-1, 1]) {
      const x = k*p*0.436;
      b.box(iron, [x, 0.789, s*1.146], [0.069, 0.351, 0.086], steel);
      b.rod(iron, [x, 0.617, s*1.146], [k*p*0.779, 0.941, s*1.146], 0.027, steel, 6);
    }
    b.rod(iron, [-p*0.436, 0.617, s*1.146], [p*0.436, 0.617, s*1.146], 0.029, steel, 6);
    plate(kit, b, mark, [-l*0.219, 1.04, s*1.451], 1.754, 0.169, s > 0 ? 0 : PI, 0x6d6959);
  }
  b.cyl(iron, [-0.618, 0.781, 0.2], 0.181, 1.294, 'x', casting, 12);
  for (const x of [-1.052, -0.162]) b.box(0x534c3e, [x, 0.812, 0.2], [0.072, 0.411, 0.336], steel);
}
