import { PI, planks } from '../shared/shapes.js';
import { deck } from '../shared/gear.js';
import { iron, soot, buff, line, steps, transfers, plate } from '../shared/rail.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Covered goods wagon G10', about: 'Reichsbahn wagon with brakeman’s cab, branches on the roof', color: 0x5e3024,
  paints: [{ name: 'Roof', color: 0x55534c }],
  length: 10, pivots: 4.8, axles: 2, axleSpan: 4.8, wheel: 0.5, gear: false,
};
export default function (kit) {
  const b = kit.batch('G10'), boards = planks(kit), { steel, chrome, casting, matte } = kit.finish;
  transfers(kit, b, 4);
  const body = info.color, roof = info.paints[0].color, r = kit.random(4);
  deck(kit, b, info, boards, 'G 10   München  18 457');
  // Individual boards at the ends. Narrow reveals and edge highlights
  // on the long sides keep the plank pattern readable from the platform.
  b.box(soot, [0.35, 2.238, 0], [7.831, 2.07, 2.623], casting);
  for (let j = 0; j < 13; j++) {
    const y = 1.314 + j*0.157;
    kit.wall(b, body, [0.35, y, 0], [7.882, 0.151, 2.688], boards);
  }
  kit.coachRoof(b, 0.35, 3.275, 8.112, 2.903, 0.374, roof);
  for (const x of [-3.61, 4.31]) {
    kit.roofEnd(b, x, 3.275, 2.717, 0.374, body);
    for (const z of [-1.297, -0.624, 0.624, 1.297])
      b.box(iron, [x, 2.249, z], [0.096, 2.103, 0.099], casting);
    b.box(iron, [x, 3.273, 0], [0.114, 0.065, 2.697], steel);
  }
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? 0 : PI;
    for (const x of [-3.547, -2.332, -1.165, 1.871, 3.034, 4.245]) {
      b.box(iron, [x, 2.25, 1.373*s], [0.089, 2.086, 0.074], casting);
      kit.rivets(b, [x, 1.352, s*1.41], [0, 0.465, 0], 5, 'z', s, 0x91816a, 0.021);
    }
    for (const [x, angle] of [[-2.951, -0.515], [3.657, 0.515]]) {
      b.box(iron, [x, 2.25, 1.379*s], [0.087, 2.307, 0.053], casting, [0, 0, angle]);
    }
    for (const y of [1.271, 3.24]) b.box(iron, [0.35, y, s*1.373], [7.956, 0.082, 0.091], steel);
    // Vents with angled slats.
    for (const x of [-1.762, 2.46]) {
      b.box(soot, [x, 2.875, s*1.373], [0.879, 0.467, 0.047], steel);
      for (let j = 0; j < 5; j++) b.box(0x743c26, [x, 2.692 + j*0.09, s*1.415], [0.772, 0.072, 0.051], casting, [s*-0.62, 0, 0]);
      b.box(iron, [x, 3.121, 1.396*s], [0.943, 0.073, 0.13], casting);
    }
    // Sliding door, hanging rollers, latch and footboard.
    kit.wall(b, body, [0.35, 2.226, s*1.389], [2.148, 1.945, 0.073], boards);
    for (const y of [1.293, 2.026, 3.132]) b.box(iron, [0.35, y, s*1.447], [2.16, 0.068, 0.047], casting);
    for (const x of [-0.705, 1.405]) {
      b.box(iron, [x, 2.229, s*1.439], [0.085, 1.94, 0.079], casting);
      kit.rivets(b, [x, 1.313, s*1.479], [0, 0.302, 0], 7, 'z', s, buff, 0.018);
      b.cyl(buff, [x, 3.191, s*1.494], 0.065, 0.043, 'z', chrome, 10);
    }
    b.box(iron, [0.09, 3.246, s*1.471], [4.625, 0.067, 0.093], steel);
    b.box(iron, [0.35, 1.265, s*1.484], [2.622, 0.081, 0.047], steel);
    for (const y of [1.747, 2.288]) b.box(buff, [-0.602, y, 1.47*s], [0.08, 0.079, 0.092], steel);
    b.rod(buff, [-0.602, 1.71, 1.518*s], [-0.602, 2.315, 1.518*s], 0.026, chrome, 7);
    b.box(iron, [-0.806, 2.019, s*1.489], [0.748, 0.065, 0.062], steel);
    b.box(0xb1884a, [-0.962, 1.935, s*1.519], [0.11, 0.142, 0.048], chrome);
    steps(kit, b, 0.35, s*1.331, iron, 1, 0.618, 1.137);
    plate(kit, b, 'München', [-1.761, 2.382, 1.371*s], 0.954, 0.183, yaw, 0x756955);
    plate(kit, b, '18 457 G', [-1.761, 2.081, 1.371*s], 0.954, 0.159, yaw, 0x756955);
    plate(kit, b, '15,0 t', [2.459, 1.579, 1.371*s], 0.639, 0.182, yaw, 0x756955);
    // A few splintered, blackened edges in the wood by the door.
    for (let i = 0; i < 10; i++) {
      const x = -0.332 + i*0.14, y = 2.368 + i*0.044 + r()*0.16;
      b.stone(0x996949, [x, y, 1.426*s], [0.072, 0.027, 0.013], matte, [0, 0, r()*0.4]);
      b.stone(soot, [x, y, 1.434*s], [0.023, 0.02, 0.009], matte);
    }
  }

  // Elevated brakeman's cabin with a glazed lookout on three sides.
  kit.wall(b, body, [-4.036, 2.208, 0], [0.706, 1.309, 1.31], boards);
  b.box(iron, [-4.03, 1.463, 0], [0.842, 0.413, 1.418], steel);
  kit.coachRoof(b, -4.074, 3.616, 1.014, 1.552, 0.143, roof);
  kit.roofEnd(b, -4.405, 3.616, 1.373, 0.126, body);
  kit.windowPanel(b, [-4.404, 3.224, 0], -PI/2, 1.36, 0.809, [0], 0.762, 0.451, body, -1, 0x564738);
  for (const s of [-1, 1]) {
    kit.windowPanel(b, [-4.036, 3.224, s*0.637], s > 0 ? 0 : PI, 0.757, 0.809, [0], 0.423, 0.451, body, -1, 0x564738);
    for (const x of [-4.401, -3.702]) {
      b.box(iron, [x, 2.636, s*0.652], [0.051, 1.97, 0.085], steel);
      line(kit, b, buff, [[x, 1.823, 0.658*s], [x, 1.848, 0.75*s],
        [x, 2.658, 0.75*s], [x, 2.717, 0.658*s]], 0.023, chrome);
    }
    steps(kit, b, -4.052, s*1.204, iron, 3, 1.224, 0.527);
    b.box(iron, [-4.046, 1.52, s*0.796], [0.682, 0.072, 0.373], steel);
  }
  // Camouflage cuttings follow the curve of the roof. Each twig and
  // tuft grows from its branch instead of hovering over the eaves.
  for (let i = 0; i < 14; i++) {
    const x = -3.058 + r()*6.67, z = (r()-0.5)*2.071;
    b.stamp([x, 3.715-0.177*z*z, z], [0.33*z, r()*PI, 0.071], () => {
      b.rod(0x503824, [-0.461, 0.027, 0], [0.492, 0.084, 0], 0.022, matte, 5);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
        const u = -0.291+j*0.237;
        b.rod(0x654e29, [u, 0.049, 0], [u+0.236, 0.084, s*0.139], 0.011, matte, 4);
        b.stone([0x4c562e, 0x666233, 0x3f4a27][(i+j)%3], [u+0.177, 0.067, s*0.109], [0.173, 0.062, 0.078], matte, [0, -s*0.573, r()*0.16]);
      }
    });
  }
}
