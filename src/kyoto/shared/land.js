// The shape of the land and where everything stands: river, hill, streets, fields. Used by landscape.js.
export function land(kit) {
  const { x: W, z: D } = kit.table, { noise, smooth, mix, clamp } = kit;
  const river = kit.path([[45, -D - 9], [48.5, -74], [52.6, -62.6], [59.6, -50], [65.5, -36], [68, -20], [66, -6], [60.8, 6], [56, 18], [55.4, 31], [59.4, 45.4], [58.2, 58.3], [54.5, 70], [52, D + 9]], 14);
  const bank = (x, z) => river.near(x, z).distance;
  // Ways
  const street = kit.path([[-19.5, 8.2], [-12, 11.8], [0, 16.6], [16, 17.6], [32, 13.8], [45.6, 8.9]], 6.4);
  const steps = kit.path([[-21, 7.6], [-26, 5], [-31, 0.5], [-36, -5], [-40, -9.5]], 4.2);
  const lane = kit.path([[19, 20.5], [19.6, 28], [17, 36.2], [4, 37.8], [-14, 37.6]], 3.6);
  const hanami = kit.path([[-18, 37.6], [-36, 35.6], [-54, 34.6], [-72, 31.6], [-86, 23], [-93.5, 10], [-95, -6], [-91, -22]], 3.8);
  const cloister = kit.path([[-12.5, 7.6], [-10.5, 0], [-6.5, -7.5], [2, -10.5], [18, -10.8], [27, -9.5], [44, -6]], 3);
  const east = kit.path([[69.2, 19.6], [77, 20.5], [84, 17.2]], 4.6);
  const inari = kit.path([[82.2, 11.5], [80.4, 4], [82.4, -4], [88, -9.5], [94, -12], [97.6, -17], [95, -23]], 2.6);
  const frontRoad = kit.path([[-W - 4, 77.4], [-90, 77.4], [-60, 77.6], [-10, 77.6], [44, 77.4]], 3.8);
  const eastRoad = kit.path([[68, 77.2], [90, 77.4], [W + 4, 77.4]], 3.8);
  const plaza = kit.path([[-11, 69], [16, 69], [43, 69]], 13.4);
  const court = { x: 8, z: -13.5, w: 34, d: 8.5 };
  const pond = [37, -23.5];
  const pondAt = (x, z) => { const a = Math.atan2(z - pond[1], x - pond[0]); return Math.hypot((x - pond[0]) / 11.5, (z - pond[1]) / 8) * (1 + 0.14 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5)); };
  const hill = [-49, -10], shrineHill = [95, -15];
  const hillAt = (x, z) => { const dx = (x - hill[0]) / 35, dz = (z - hill[1]) / 28.5, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) * (1 + 0.09 * Math.sin(a * 3 + 1.2) + 0.16 * (noise(x * 0.06 + 4, z * 0.06) - 0.5)); };
  const shrineAt = (x, z) => Math.hypot((x - shrineHill[0]) / 15.5, (z - shrineHill[1]) / 21) * (1 + 0.24 * (noise(x * 0.08 + 9, z * 0.08) - 0.5));
  // Tea rows in the south-east, vegetable plots in the west
  const tea = (x, z) => smooth(77, 79, x) * smooth(101, 98, x) * smooth(23.5, 25, z) * smooth(36.5, 34.5, z + Math.max(0, x - 88) * 0.5);
  const field = (x, z) => smooth(-82, -80, x) * smooth(-24, -26, x) * smooth(-47, -45.5, z) * smooth(-37.5, -39, z);
  const height = (x, z) => {
    let y = 2.3 + 0.34 * (noise(x * 0.045, z * 0.045) - 0.5) + 0.12 * (noise(x * 0.17, z * 0.17) - 0.5);
    y = mix(y, 2.75, smooth(59.5, 62, z));
    const r = hillAt(x, z);
    y += 12.6 * smooth(1, 0.27, r) + 2 * smooth(0.95, 0.7, r) * smooth(0.28, 0.5, r) * (noise(x * 0.15, z * 0.15) - 0.5) * 2;
    const e = shrineAt(x, z);
    y += 8.6 * smooth(1, 0.16, e) + 1.2 * smooth(0.95, 0.6, e) * smooth(0.2, 0.5, e) * (noise(x * 0.2, z * 0.2) - 0.5) * 2;
    // Eastern mountains behind the line
    const b = bank(x, z), back = smooth(-66.5, -78.5, z) * smooth(13, 30, b);
    y += back * (7.5 + 10.5 * noise(x * 0.034 + 3, 1.7) + 3 * (noise(x * 0.12, z * 0.12) - 0.5) + 5 * Math.exp(-(((x + 28) / 17) ** 2)));
    // Garden pond
    y = mix(0.9, y, smooth(0.8, 1.08, pondAt(x, z)));
    // Stone-lined river with a lower path on both sides
    const q = b + 0.9 * (noise(x * 0.12 + 5, z * 0.12) - 0.5);
    if (b < 13.4) { const low = 0.42 + 0.14 * noise(x * 0.3, z * 0.3); y = b < 10 && q < 7.8 ? mix(-2.5, low, smooth(4.4, 7.8, q)) : mix(low, y, smooth(11.9, 13, b)); }
    // Grassy shoal in the shallow water
    y = Math.max(y, -2.5 + 2.12 * smooth(1.3, 0.75, Math.hypot((x - 58 - 1.1 * Math.sin(z * 0.45)) / 3, (z - 32) / 9.5)) + 0.16 * (noise(x * 0.7, z * 0.7) - 0.5));
    return clamp(y, -3.3, 40);
  };
  const along = (way, step, first = step / 2, off = 0) => { const out = []; let next = first, s = 0; const P = way.points; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); while (s + l >= next) { const u = (next - s) / l, dx = (P[i].x - P[i - 1].x) / l, dz = (P[i].z - P[i - 1].z) / l; out.push({ x: mix(P[i - 1].x, P[i].x, u) - dz * off, z: mix(P[i - 1].z, P[i].z, u) + dx * off, dx, dz, turn: Math.atan2(dx, dz), i: out.length }); next += step; } s += l; } return out; };
  // Footpaths along the top of both banks. West is +, east is -
  const walk = (off, z0, z1) => kit.path(along(river, 7, 2, off).filter((p) => p.z > z0 && p.z < z1).map((p) => [p.x, p.z]), 2.3);
  const westWalk = walk(15.8, -45, -9), westWalk2 = walk(15.8, 15, 42), eastWalk = walk(-15.8, -45, 42);
  // A row of houses along one side of a way
  const row = (way, side, start, list, set = 0, gap = 0.55) => {
    const P = way.points, len = [0];
    for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
    const at = (s) => { let i = len.findIndex((l) => l >= s); if (i < 1) i = i < 0 ? P.length - 1 : 1; const u = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return { x: mix(P[i - 1].x, P[i].x, u), z: mix(P[i - 1].z, P[i].z, u), dx: (P[i].x - P[i - 1].x) / (len[i] - len[i - 1] || 1), dz: (P[i].z - P[i - 1].z) / (len[i] - len[i - 1] || 1) }; };
    let s = start; const out = [];
    for (const item of list) {
      if (typeof item === 'number') { s += item; continue; }
      const [model, opt = {}] = Array.isArray(item) ? item : [item], [w, d] = kit.size(model), p = at(s + w / 2), nx = -p.dz * side, nz = p.dx * side, off = 3.35 + set + d / 2 + (opt.back ?? 0);
      out.push(kit.plot(model, p.x + nx * off, p.z + nz * off, Math.atan2(-nx, -nz) + (opt.turn ?? 0), { y: opt.y, margin: 0.3, color: opt.color }));
      s += w + gap;
    }
    return out;
  };
  return { W, D, river, bank, street, steps, lane, hanami, cloister, east, inari, westWalk, westWalk2, eastWalk, frontRoad, eastRoad, plaza, court, pond, pondAt, hill, hillAt, shrineHill, shrineAt, tea, field, height, row, along };
}
