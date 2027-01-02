import { PI, O } from './shapes.js';

// Keep the lens recessed, with a hood for travelling under blackout.
export function light(kit, b, at, r, color, m, hood = false) {
  const f = kit.finish;
  b.stamp(at, 0, r, () => {
    kit.turned(b, color, O, [[-1.28, 0.18], [-0.87, 0.88], [-0.49, 1.17], [0.19, 1.17],
      [0.28, 1.08], [0.28, 0.86]], 'x', m, 12);
    b.cyl(0x282620, [0.21, 0, 0], 0.936, 0.044, 'x', f.satin, 12);
    if (hood) b.box(0xdac997, [0.243, -0.07, 0], [0.06, 0.196, 1.41], f.satin);
    else {
      b.cyl(0xe4cc90, [0.248, 0, 0], 0.79, 0.036, 'x', f.satin, 12);
      b.box(color, [0.49, 0.22, 0], [0.68, 0.088, 2.12], m);
    }
    b.box(color, [-0.43, -1.32, 0], [0.49, 0.88, 0.46], m);
  });
}

// U-shaped handholds and ties. Local +y is away from the surface.
export function handle(b, at, span, color, m, turn = 0, h = 0.081) {
  b.stamp(at, turn, () => {
    for (const x of [-span / 2, span / 2]) b.box(color, [x, h / 2, 0], [0.032, h, 0.039], m);
    b.box(color, [0, h, 0], [span + 0.032, 0.033, 0.039], m);
  });
}

// A canvas roll secured with two broad straps.
export function roll(kit, b, at, len, r, col, turn = 0) {
  b.stamp(at, turn, () => {
    kit.turned(b, col, O, [[-len / 2, 0], [-len / 2, r * 0.79], [0.07 - len / 2, r], [len / 2 - 0.07, r],
      [len / 2, 0.82 * r], [len / 2, 0]], 'z', kit.finish.matte, 10);
    for (const s of [-1, 1]) {
      b.cyl(0x523b2b, [0, 0, s * len * 0.297], r * 1.04, 0.045, 'z', kit.finish.matte, 10);
      b.box(0xb39c64, [0.009, r, s * len * 0.297], [0.057, 0.023, 0.05], kit.finish.satin);
    }
  });
}

export function can(kit, b, at, color, m, turn = 0) {
  b.stamp(at, turn, () => {
    b.round(color, O, [0.143, 0.39, 0.297], 0.026, m);
    handle(b, [0, 0.19, 0.047], 0.132, color, m, PI / 2, 0.044);
    b.cyl(0x383931, [0, 0.207, -0.093], 0.039, 0.035, 'y', kit.finish.satin, 7);
    for (const s of [-1, 1]) b.box(color, [0.073, 0, 0], [0.016, 0.347, 0.02], m, [s * 0.675, 0, 0]);
    b.box(0x53432c, [0.083, -0.031, 0], [0.012, 0.032, 0.29]);
  });
}

// Radiator inset, polished top and bottom lips and vertical protection bars.
export function grille(kit, b, at, width, height, count, color, m, slope = 0) {
  b.stamp(at, [0, 0, slope], () => {
    b.box(0x1d201f, O, [0.103, height, width], kit.finish.satin);
    for (let i = 0; i < count; i++) {
      const z = width * ((i + 0.5) / count - 0.5);
      b.box(color, [0.059, 0, z], [0.024, height, width / (2.8 * count)], m);
    }
    for (const s of [-1, 1]) {
      b.box(color, [0.04, s * height / 2, 0], [0.106, 0.046, width + 0.071], m);
      b.box(color, [0.04, 0, s * width / 2], [0.12, height, 0.046], m);
    }
  });
}

export function tow(b, x, y, z, c, m) {
  b.box(c, [x, y, z], [0.19, 0.139, 0.092], m);
  b.ring(0x4d483e, [x + Math.sign(x) * 0.136, y - 0.042, z], 0.073, 0.02, 'z', m, 9);
}

// Reinforced wooden ammunition or tool chest.
export function chest(kit, b, at, yaw, color = 0x586047) {
  const { matte, steel } = kit.finish;
  b.stamp(at, yaw, () => {
    b.box(color, [0, 0.166, 0], [0.703, 0.331, 0.404], matte);
    b.box(0x342f23, [0, 0.333, 0], [0.696, 0.016, 0.397], matte);
    b.box(color, [0, 0.371, 0], [0.722, 0.067, 0.412], matte);
    for (const s of [-1, 1]) {
      b.box(0x353931, [0.244*s, 0.207, 0], [0.043, 0.416, 0.418], steel);
      b.box(0x8c7953, [0.244*s, 0.303, 0.211], [0.062, 0.088, 0.019], steel);
      b.box(0x353931, [0.355*s, 0.265, 0], [0.046, 0.048, 0.168], steel);
    }
    for (const y of [0.195, 0.237]) b.box(0xe4cf99, [0, y, 0.201], [y*0.92, 0.019, 0.01], matte);
  });
}
