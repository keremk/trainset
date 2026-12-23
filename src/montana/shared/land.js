// The shape of the country: a bluff for the town, a creek canyon, a valley and the Rockies.
export const TOWN = 7.4; // street level on the bluff
export const TUNNEL = { near: [-146, -71.8], length: 62 };

// Distances are looked up in a grid of one metre, so that the land is quick to build.
function grid(kit, points, far) {
  const W = Math.ceil(kit.table.x) + 4, D = Math.ceil(kit.table.z) + 4, nx = 2 * W + 1, nz = 2 * D + 1;
  const dist = new Float32Array(nx * nz).fill(far), level = new Float32Array(nx * nz);
  const reach = Math.ceil(far);
  for (const p of points) {
    const px = Math.round(p.x) + W, pz = Math.round(p.z) + D;
    for (let j = Math.max(0, pz - reach); j <= Math.min(nz - 1, pz + reach); j++)
      for (let i = Math.max(0, px - reach); i <= Math.min(nx - 1, px + reach); i++) {
        const d = Math.hypot(i - W - p.x, j - D - p.z), k = j * nx + i;
        if (d < dist[k]) { dist[k] = d; level[k] = p.y || 0; }
      }
  }
  const read = (list, x, z) => {
    const u = Math.min(nx - 1.001, Math.max(0, x + W)), v = Math.min(nz - 1.001, Math.max(0, z + D));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i;
    return (list[k] * (1 - a) + list[k + 1] * a) * (1 - b) + (list[k + nx] * (1 - a) + list[k + nx + 1] * a) * b;
  };
  return { distance: (x, z) => read(dist, x, z), y: (x, z) => read(level, x, z) };
}

// Skin of the land. Up close the ground has grain, and steep places are bedded rock with ledges and cracks.
export function skin(kit) {
  return kit.material({
    roughness: 0.97,
    dress: {
      common: `
        float landGrain(vec3 p){ return .42 * kNoise(p.xz * 1.9) + .42 * kNoise(p.xz * 6.7 + 3.) * kSeen(.1) + .36 * kNoise(p.xz * 17. + 8.) * kSeen(.045) + .4 * kNoise(p.xz * 43.) * kSeen(.02); }
        float landFace(vec3 p, float u, float cut){
          float bend = p.y + 2.4 * kNoise(p.xz * .09) + .7 * kNoise(p.xz * .43);
          float beds = kNoise(vec2(bend * 1.15, u * .05));
          float thin = kNoise(vec2(bend * 3.9, u * .28 + 7.));
          float lump = kNoise(vec2(u * .8 + 4. * kNoise(vec2(bend * .7, 2.)), bend * .75));
          float crack = smoothstep(.07, .0, abs(kNoise(vec2(u * .42 + 9., bend * .2)) - .5));
          float fine = kNoise(vec2(u * 6., bend * 9.)) * kSeen(.12);
          return .36 * beds + .24 * thin + .26 * lump + .16 * fine - cut * crack;
        }
        float landRock(vec3 p, vec3 up){
          float side = smoothstep(.38, .62, abs(up.x) / (abs(up.x) + abs(up.z) + .0001)), cut = .2 * smoothstep(.6, .36, up.y);
          float a = side < 1. ? landFace(p, p.x + p.z * .3, cut) : 0.;
          float b = side > 0. ? landFace(p, p.z + p.x * .3, cut) : 0.;
          return mix(a, b, side);
        }`,
      color: `
        float rocky = smoothstep(.79, .62, kUp.y);
        if (rocky < 1.) diffuseColor.rgb *= mix(.72 + .52 * landGrain(kPos), 1., rocky);
        if (rocky > 0.) diffuseColor.rgb *= mix(1., .5 + 1.05 * landRock(kPos, kUp), rocky);`,
      normal: `
        float ledge = smoothstep(.79, .62, kUp.y);
        if (ledge > 0.) normal = kBump(normal, landRock(kPos, kUp) * .55 * ledge, 1.);
        else normal = kBump(normal, landGrain(kPos) * .06 * kSeen(.06), 1.);`,
    },
  });
}

export function country(kit) {
  const { noise, smooth, mix, clamp, blend } = kit;

  // The creek falls out of the mountains and cuts through the bluff to the front edge.
  const creek = kit.path(
    [[-101, -98], [-100, -83], [-95, -62], [-85, -40], [-71, -19], [-66.5, -6], [-69, 13], [-64.5, 34], [-66.5, 55], [-67, 70], [-71, 84], [-74, 95], [-79, 114]],
    9,
  );
  const dense = [];
  creek.points.forEach((p, i) => {
    const q = creek.points[i + 1];
    if (!q) return dense.push({ x: p.x, z: p.z });
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.8));
    for (let k = 0; k < n; k++) dense.push({ x: mix(p.x, q.x, k / n), z: mix(p.z, q.z, k / n) });
  });
  const stream = grid(kit, dense, 34);
  const rails = [];
  for (const line of kit.track.lines) for (let s = 0; s <= line.length; s += 1) rails.push(line.at(s));
  const track = grid(kit, rails, 14);

  // Distance to the raised loop: negative inside, 0 on its rails, positive outside.
  const bluff = (x, z) => Math.hypot(x - clamp(x, -76.7, 82.8), z - 31.1) - 38.1;
  const ridged = (x, z) => 1 - Math.abs(2 * noise(x, z) - 1);
  const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

  // The big peak over the tunnel in the back left corner, a range along the back and foothills on the right.
  const mountain = (x, z) => {
    if (z > -20) return 0;
    const far = Math.hypot((x + 156) * 0.9, (z + 88) * 0.98);
    const corner = Math.hypot(x - 174, (z + 106) * 0.9);
    const back = smooth(-86.5, -105, z + 4 * (noise(x * 0.09, 4) - 0.5));
    if (far > 60 && corner > 46 && back <= 0) return 0;
    const crest = ridged(x * 0.05 + 3, z * 0.055), chip = noise(x * 0.16, z * 0.16), spur = ridged(x * 0.11 + 20, z * 0.04);
    const rough = 0.5 + 0.46 * crest + 0.22 * chip + 0.14 * spur;
    let y = 56 * Math.pow(smooth(59, 1, far), 1.15) * rough;
    // A low pass behind the cattle pens (x 76) lets people look in from the back
    const range = 9 + 24 * bell(x, 6, 26) + 15 * bell(x, -52, 18) + 5 * bell(x, 44, 12) + 12 * bell(x, 124, 18) - 3.5 * bell(x, 78, 24);
    const gully = ridged(x * 0.085 + 11, z * 0.03 + 2), scree = noise(x * 0.33, z * 0.33);
    y = Math.max(y, range * Math.pow(back, 0.72 + 0.7 * gully) * (0.62 + 0.3 * gully + 0.22 * crest + 0.2 * chip + 0.14 * scree));
    return Math.max(y, 24 * Math.pow(smooth(46, 6, corner), 1.05) * rough);
  };

  const valley = (x, z) =>
    2.2 + 2 * smooth(-55, 120, x) * smooth(-85, 85, z) + 1.1 * (noise(x * 0.035, z * 0.035) - 0.4) + 0.4 * (noise(x * 0.12, z * 0.12) - 0.5);

  const shore = (x, z) => {
    const d = stream.distance(x, z);
    return d >= 33 ? d : d + 2.4 * (noise(x * 0.13, z * 0.13) - 0.5);
  };

  const height = (x, z) => {
    let y = valley(x, z);
    // The bluff, with an uneven rim
    const off = bluff(x, z);
    if (off < 18) {
      const rim = off + 3 * (noise(x * 0.08 + 9, z * 0.08) - 0.5);
      y = mix(y, TOWN, smooth(13.5, 3.5, rim));
    }
    // Land follows the lines, so that they run on low banks
    const d = shore(x, z), near = track.distance(x, z);
    if (near < 9) y = mix(y, track.y(x, z) - 0.55, smooth(8.5, 2.6, near) * smooth(14, 19, d));
    y += mountain(x, z);
    if (d > 21) return y;
    // Steep walls through the bluff, wider where the loop crosses on its trestles
    const deep = smooth(4, 9, y);
    const flare = Math.max(smooth(15, 5, Math.abs(z + 7)), smooth(15, 5, Math.abs(z - 69.2))) * smooth(10, 3, Math.abs(off));
    return mix(-2.7, y, smooth(4.6, mix(mix(12.5, 9.8, deep), 18, flare), d));
  };

  const field = (x, z) => x > 126.5 && x < 150 - 0.35 * Math.max(0, z - 60) && z > 61 && z < 81 - 0.45 * Math.max(0, x - 134);
  const trail = kit.path([[-136, 24], [-125, 44], [-120, 66], [-104, 82], [-86, 87.5], [-80.5, 87]], 2.4);
  // The hillside slopes down behind the tunnel mouths. There it is kept black, so that the arches look into the dark.
  const line = kit.track.routes.find((r) => r.id === 'main'), mouths = [];
  let mid = 0;
  for (let s = 0, best = 1e9; s < line.length; s += 0.5) { const p = line.at(s), d = Math.hypot(p.x - TUNNEL.near[0], p.z - TUNNEL.near[1]); if (d < best) { best = d; mid = s; } }
  for (const k of [-1, 1]) {
    const at = (d) => line.at(mid + k * (TUNNEL.length / 2 - d)), a = at(0), q = at(1), l = Math.hypot(q.x - a.x, q.z - a.z);
    mouths.push({ x: a.x, z: a.z, y: a.y, dx: (q.x - a.x) / l, dz: (q.z - a.z) / l, inside: Array.from({ length: 16 }, (_, i) => at(i * 0.8)) });
  }
  const dark = (x, z, y) => {
    if (z > -36 || x > -108) return false;
    for (const m of mouths) {
      if (Math.hypot(x - m.x, z - m.z) > 14 || y > m.y + 6.4 || (x - m.x) * m.dx + (z - m.z) * m.dz < 0.25) continue;
      for (const p of m.inside) if (Math.hypot(x - p.x, z - p.z) < 3.3) return true;
    }
    return false;
  };
  // Bedded rock: thick and thin layers that rise and fall, cracks, lichen. Warmer where the creek cuts the bluff.
  const stone = (x, z, y) => {
    const bend = y + 3.4 * noise(x * 0.05 + 9, z * 0.05) + 1.2 * noise(x * 0.21, z * 0.21);
    let c = blend(0x655b4f, 0x9a8c76, noise(bend * 0.62, 3.3));
    c = blend(c, 0x51483f, 0.5 * smooth(0.6, 0.8, noise(bend * 2.1, 8.1)));
    c = blend(c, 0x453e36, 0.5 * smooth(0.9, 0.985, ridged(x * 0.19 + 40, z * 0.19)));
    c = blend(c, 0x76744f, 0.4 * smooth(0.6, 0.82, noise(x * 0.3 + 3, z * 0.3)));
    return z > -26 ? blend(c, 0xa06a44, 0.08 + 0.36 * smooth(24, 15, shore(x, z))) : c;
  };
  const color = (x, z, { y, slope, rail }) => {
    if (dark(x, z, y)) return 0x030303;
    const wide = noise(x * 0.045, z * 0.045), fine = noise(x * 0.19 + 5, z * 0.19), d = shore(x, z), off = bluff(x, z);
    let c = blend(0xa38c54, 0x857c4c, wide); // summer grass, gone to gold
    c = blend(c, 0x777a5c, 0.6 * smooth(0.5, 0.78, fine)); // sage
    c = blend(c, 0xb89c66, 0.5 * smooth(0.55, 0.8, noise(x * 0.09 - 7, z * 0.09)));
    c = blend(c, 0x927650, 0.4 * smooth(0.6, 0.85, noise(x * 0.07 + 31, z * 0.07 + 8))); // bare red earth
    c = blend(c, 0x6b7346, 0.5 * smooth(0.55, 0.8, noise(x * 0.028 + 17, z * 0.028 - 5))); // greener swales
    // A homesteader's fields in the south-east and old wagon ruts
    if (field(x, z)) c = z > 71.5 ? blend(0x6a4c36, 0x7d5c42, 0.5 + 0.5 * Math.sin((x * 0.3 + z) * 5.2)) : blend(0xc9a44c, 0xb8923f, fine);
    const rut = trail.near(x, z).distance;
    if (rut < 2) c = blend(c, 0x9a7c58, 0.75 * smooth(0.75, 0.3, Math.abs(rut - 0.8)));
    c = blend(c, 0x66733b, 0.8 * smooth(20, 8, d) * smooth(-0.4, 1.4, y)); // green along the creek
    if (z < -30) {
      c = blend(c, 0x565c3c, 0.85 * smooth(4.6, 8, y)); // forest floor
      c = blend(c, 0x7c7365, 0.8 * smooth(17, 25, y + 5 * (fine - 0.5)));
    }
    const steep = smooth(0.72, 1.2, slope + 0.35 * (noise(x * 0.4, z * 0.4) - 0.5));
    if (steep > 0) c = blend(c, stone(x, z, y), steep);
    if (z < -30) c = blend(c, 0xeef1f4, smooth(27, 33, y + 8 * (fine - 0.5)) * smooth(2.6, 1.3, slope)); // late snow
    c = blend(c, 0x85745b, smooth(0.6, -0.4, y)); // gravel bed
    // Packed earth in town and at the pens, cinders in the yard
    const street = smooth(-3, -12, off) * smooth(-50, -40, x) * smooth(108, 92, x) * smooth(4, 14, z);
    c = blend(c, blend(0x9c8059, 0xaf9269, fine), 0.85 * street * (0.55 + 0.45 * wide));
    const yard = smooth(-74, -60, x) * smooth(66, 48, x) * smooth(-90, -84, z) * smooth(-14, -24, z) * smooth(9, 5, y);
    c = blend(c, blend(0x554d43, 0x6e6252, fine), 0.88 * yard * (0.55 + 0.45 * smooth(14, 5, rail)));
    const pens = smooth(60, 68, x) * smooth(112, 104, x) * smooth(-86, -82, z) * smooth(-48, -56, z);
    c = blend(c, 0x7d6852, 0.78 * pens);
    return blend(c, 0x887d6a, 0.55 * smooth(5, 2.8, rail));
  };

  return { creek, bluff, mountain, shore, height, color, track, field, mouths };
}
