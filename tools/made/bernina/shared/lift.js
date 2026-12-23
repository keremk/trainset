const red = 0xc50c26, white = 0xe6edf3, rubber = 0x20272f, steel = 0x56636b;
export function gondola(kit, b) {
  const { satin, enamel, blackIron, metal, matte } = kit.finish;
  b.round(red, [0, 0.411, 0], [1.874, 0.822, 1.682], 0.29, enamel);
  b.round(0x16283a, [0, 1.226, 0], [1.895, 1.229, 1.71], 0.262, satin);
  b.round(red, [0, 1.913, 0], [1.842, 0.369, 1.656], 0.142, enamel);
  b.round(rubber, [0, 0.128, 0], [1.762, 0.166, 1.516], 0.078);
  b.round(white, [0, 2.073, 0], [1.558, 0.114, 1.37], 0.053);
  for (const d of [-1, 1]) {
    b.round(0x293f4c, [0, 1.214, d * 0.854], [1.472, 0.944, 0.039], 0.017, satin);
    b.box(white, [0, 1.627, d * 0.879], [1.276, 0.033, 0.011], satin);
    b.box(rubber, [d * 0.917, 1.203, 0], [0.063, 1.246, 0.086]);
    b.box(white, [d * 0.936, 0.573, 0], [0.023, 0.053, 1.187]);
    for (const s of [-1, 1]) {
      b.box(rubber, [s * 0.731, 1.203, d * 0.809], [0.075, 1.121, 0.076], matte, [0, 0.54 * s * d, 0]);
      b.round(0x2d4556, [d * 0.946, 1.211, s * 0.32], [0.021, 0.914, 0.512], 0.009, satin);
    }
    b.box(white, [0, 0.444, d * 0.845], [0.276, 0.093, 0.017]);
    b.box(white, [0, 0.444, d * 0.845], [0.093, 0.276, 0.018]);
  }
  b.box(rubber, [0, 2.133, 0], [0.24, 0.088, 0.831], blackIron);
  b.pipe(steel, [[0, 2.122, 0], [0.24, 2.315, 0], [0.24, 2.97, 0], [0, 3.374, 0]], 0.064, metal);
  b.cyl(rubber, [0, 3.374, 0], 0.086, 0.468, 'z', blackIron);
}
export function cableway(kit) {
  const { satin, enamel, blackIron, metal, matte } = kit.finish;
  const b = kit.batch('Cableway'), x = -61.338, span = 1.491;
  const towers = [[15.98, 27.5], [33.51, 22.8], [52.282, 16.226]];
  towers.forEach(([z, y], n) => {
    const h = kit.y(x, z), end = n !== 1;
    kit.block(x, z, end ? 1.626 : 0.467);
    b.cyl(0x8e8782, [x, h + 0.29, z], 0.579, 1.46, 'y', matte, 8);
    b.cyl(steel, [x, h + (y - h - 0.543) / 2, z], 0.337, y - h - 0.537, 'y', satin, 10, 0.175);
    b.box(steel, [x, y - 0.669, z], [3.52, 0.279, 0.424], satin);
    if (end) {
      b.cyl(rubber, [x, y, z], span, 0.19, 'y', blackIron, 32);
      b.round(red, [x, y + 0.284, z], [3.328, 0.655, 3.526], 0.265, enamel);
      b.round(white, [x, y + 0.602, z], [3.206, 0.185, 3.376], 0.086);
      kit.sign(b, 'BERNINA', [x, y + 0.284, z + 1.775], [1.998, 0.424], { ink: '#fafafa', back: 'none' });
    }
    for (const d of [-1, 1]) {
      const a = x + d * span;
      b.rod(steel, [x, y - 1.566, z], [a, y - 0.63, z], 0.087, satin);
      b.box(rubber, [a, y - 0.344, z], [0.188, 0.286, 1.31]);
      for (const e of [-0.516, -0.168, 0.168, 0.516]) {
        b.cyl(0x292931, [a, y - 0.157, z + e], 0.166, 0.218, 'x', blackIron, 12);
        b.cyl(0x89949c, [a, y - 0.157, z + e], 0.098, 0.246, 'x', metal, 10);
      }
    }
  });
  for (const s of [-1, 1])
    for (let i = 1; i < towers.length; i++) {
      const [a, u] = towers[i - 1], [c, v] = towers[i];
      const at = (t) => [x + s * span, u + (v - u) * t - t * (1 - t) * 1.624, a + (c - a) * t];
      for (let j = 0; j < 14; j++) b.rod(rubber, at(j / 14), at((j + 1) / 14), 0.029, matte, 6);
      const [p, y, z] = at(s === 1 ? 0.622 : 0.352);
      b.stamp([p, y - 3.374, z], s < 0 ? kit.PI : 0, [1, 1, 1], () => gondola(kit, b));
    }
}
