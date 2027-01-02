# Scenery: from a track to a finished world

Build a place, not a set of props. The built-in layouts set the bar: every wall has a texture, every platform has people,
every hillside has rock, grass and paths, and lights come on in the evening. Expect to write 8 to 20 model files and a
`landscape.js` of 150 to 400 lines.

## Plan first

Write yourself a short plan before any code, from what you know of the real place, its time and its season:

1. One main feature that you see from everywhere: a castle, pagoda, harbor, viaduct, mill or mountain.
2. Three to five zones with a mood of their own, such as station quarter, old town, river bank, fields and forest. Leave quiet
   land between them.
3. What only this place has. List ten things: roof shape and color, wall material, fences, crops, trees, signs, boats, lanterns, lamp
   posts, vehicles. These matter more than the number of buildings.
4. Five colors for the land and walls, all muted, and one or two strong accents.
5. The scene where the train passes: what stands left and right of it in each quarter of its way.
6. What moves: 8 to 15 things that belong here, two or more of them because a train comes. The topic `motion` has ideas and the way to do it.

Use `get_status` with `detail: "path"` for the track's positions and places. For the free width beside a place, write
`console.log(kit.place('station').room)` in `landscape.js` and read it in the notes of the check.

## Order of work

1. `landscape.js` with only `kit.ground` and water. Check, then look at `table`. Get the big shapes right first.
2. Models, one file each. Look at each one alone before you place it.
3. Place platforms, roads, buildings, then people.
4. Trees, grass and rocks.
5. Small things along the track, streets and water. This step turns a model into a place, so don't skip it.
6. What moves. Look at it with `moments`.
7. Lamps, windows and glow for the evening.
8. Own vehicles, if the app has none that fit the place and time.
9. `update_project` with colors, light, train and views. Look again, and fix.

Files stay on the owner's page, so they see each step as you write it. `about` is the line they read there, so say what they will see.
Send small changes with `replace`. If a change made things worse, `restore` brings back the file from an earlier revision.

## The land

- The height is one function of x and z. Add shapes: a broad slope, `kit.noise(x * .02, z * .02)` for hills, and a third of that at
  `.07` for bumps. Use `kit.smooth` to blend from one area to the next.
- High land belongs behind the track and at the back of the table. Keep the front low, since that is where people look from. Where a
  mountain stands in front of the track, send the track through it with a tunnel.
- The lowest rails are at y = 3. Look at `y` on the path for lines that climb. Keep the land beside a level line at y = 2 to 2.6, and at
  2.6 to 3 around a station, so that its building and street meet the platform. Lower land puts the line on a bank.
- For water, let the height drop to -2.5 in the bed and set the water at about y = -0.6. Where a track crosses, set `fill: 1.4`,
  so that it stands on a bridge and not on a dam.
- Every building needs its plot in `level`. On a slope give plots of a street the same `y`, or step them.
- Vary `color` with noise at two sizes, and by `slope` and `rail`. Fields, gravel and yards are areas with their own color.

## Models

- Start with real sizes: a door is 2.1 m high, a floor 2.8 to 3.2 m, a town house 8 to 11 m to the eaves, a person 1.75 m.
- Build in layers: plinth, wall, frame, openings, roof with overhang, ridge, chimney, gutter, then things people left there.
  60 to 300 shapes for a building is normal, and cheap in one batch.
- Give each finish its own texture or `dress`. Flat `matte` is for small parts only.
- Vary copies with `color` and `paints` in `kit.put`. Better, write a shared function with options and two or three files that call it.
- People, animals and carts are models too, so that the owner can move them. Draw each around the middle of its floor.
- Small things that nobody would pick up, such as lanterns, crates and bicycles, are drawn in `landscape.js` with `kit.repeat`.
- A turntable and the engines around it are part of the track, never models. `kit.roundhouse` builds the shed. See the topic `kit`.

## A complete small example

A fishing village on a fjord, for the design "Station loop" in the topic `track`. It is short on purpose. Yours
should have more of everything.

```js
// models/boathouse.js
export const info = {
  kind: 'building',
  name: 'Boathouse',
  about: 'Red timber store with a hoist and drying fish',
  color: 0x8e2f22,
  paints: [{ name: 'Trim', color: 0xe9e4d6 }],
};
export default function (kit) {
  const b = kit.batch('Boathouse'),
    { boards, stone, matte, satin, blackIron } = kit.finish;
  const red = 0x8e2f22,
    white = 0xe9e4d6,
    [w, h, d] = [6.4, 4.2, 9];
  // Slate with thin courses and a little moss
  const slate = kit.material({
    roughness: 0.8,
    dress: {
      color: `float row = floor(kPos.y * 5.), stone = kHash(vec2(floor(kPos.z * 3. + row * .5), row));
        diffuseColor.rgb *= .62 + .6 * stone;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .15, .05), .5 * smoothstep(.55, .8, kFbm(kPos.xz * .9)));`,
      normal: 'normal = kBump(normal, fract(kPos.y * 5.) * .05 * kSeen(.2), 1.);',
    },
  });
  kit.wall(b, 0x8d8a82, [0, 0.35, 0], [w + 0.3, 0.7, d + 0.3], stone);
  kit.wall(b, red, [0, 0.7 + h / 2, 0], [w, h, d], boards);
  // Battens cast the fine shadows that make boards look real.
  for (let i = 0; i <= 14; i++)
    for (const s of [-1, 1]) b.box(red, [(i / 14 - 0.5) * w, 0.7 + h / 2, (s * d) / 2], [0.07, h, 0.08], matte);
  for (let i = 0; i <= 20; i++)
    for (const s of [-1, 1]) b.box(red, [(s * w) / 2, 0.7 + h / 2, (i / 20 - 0.5) * d], [0.08, h, 0.07], matte);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) b.box(white, [(x * w) / 2, 0.7 + h / 2, (z * d) / 2], [0.24, h, 0.24], satin);
  kit.gableRoof(b, {
    at: [0, 0.7 + h, 0], width: d, depth: w, rise: 2.9, over: 0.5, turn: kit.PI / 2,
    color: 0x4a4f55, skin: slate, gable: red, gableSkin: boards,
  });
  // Barge boards, chimney and hoist
  for (const s of [-1, 1])
    b.rod(white, [s * (w / 2 + 0.45), 0.7 + h - 0.35, d / 2 + 0.55], [0, 0.7 + h + 2.95, d / 2 + 0.55], 0.09, satin, 4);
  kit.wall(b, 0x7c5a49, [1.4, h + 3, -2], [0.7, 2.2, 0.7], kit.finish.brick);
  kit.smoke([1.4, h + 4.15, -2], { size: 0.6 });
  b.box(0x5a4a3a, [0, h + 2.2, d / 2 + 0.7], [0.2, 0.2, 1.7], matte);
  // The hook swings in the wind.
  b.move({ does: 'sway', at: [0, h + 2.1, d / 2 + 1.4], axis: 'x', angle: 0.07 }, () => {
    b.rod(0x2c2a27, [0, h + 2.1, d / 2 + 1.4], [0, h - 0.4, d / 2 + 1.4], 0.02, blackIron, 5);
    b.ring(0x2c2a27, [0, h - 0.5, d / 2 + 1.4], 0.1, 0.025, 'z', blackIron);
  });
  kit.door(b, [0, 0.7, d / 2 + 0.04], [2.4, 2.6], { double: true, color: 0x3f5148, frame: white });
  kit.window(b, [0, 0.7 + h + 0.9, d / 2 + 0.05], [0.9, 1], { panes: [2, 2], frame: white, curtains: true });
  for (const s of [-1, 1])
    for (const z of [-2.4, 0.6, 3])
      kit.window(b, [s * (w / 2 + 0.05), 2.7, z], [0.95, 1.25], { turn: (s * kit.PI) / 2, panes: [2, 3], frame: white, curtains: z < 0 });
  // What people left here
  const r = kit.random(5);
  for (let i = 0; i < 6; i++)
    b.box(0x9b7c52, [-w / 2 - 0.6 + r() * 0.2, 0.25 + 0.42 * (i % 3), 1.2 + 0.9 * Math.floor(i / 3)], [0.75, 0.4, 0.7], boards, [0, r() * 0.3, 0]);
  for (let i = 0; i < 3; i++) b.cyl(0x7a5b38, [w / 2 + 0.55, 0.45, -1.4 + i * 0.9], 0.34, 0.9, 'y', matte, 12, 0.29);
  b.ring(0xd9d2c0, [w / 2 + 0.12, 1.9, -3.6], 0.36, 0.08, 'x', satin);
}
```

```js
// shared/gull.js
export function gull(kit, b, start) {
  const { matte } = kit.finish, white = 0xf2eee6;
  b.ball(white, [0, 0, 0], [0.087, 0.097, 0.274], matte);
  b.ball(white, [0, 0.064, 0.229], [0.073, 0.078, 0.094], matte);
  b.cyl(0xdb9239, [0, 0.052, 0.347], 0.026, 0.117, 'z', matte, 8, 0.007);
  for (const s of [-1, 1]) {
    b.stone(0x191c20, [0.059 * s, 0.078, 0.274], [0.012, 0.012, 0.012], matte);
    b.ball(white, [s * 0.049, 0.018, -0.293], [0.061, 0.018, 0.143], matte, [0.1, -s * 0.21, 0]);
    // The wing arches at the elbow, then sweeps back to dark tips.
    const rings = [[0.052, 0.025, 0, 0.128], [0.29, 0.125, -0.028, 0.143], [0.46, 0.113, 0.035, 0.102],
      [0.58, 0.08, 0.01, 0.084], [0.63, 0.071, -0.014, 0.073], [0.78, 0.025, -0.135, 0]];
    const wing = kit.loft(rings.map(([x, y, z, r]) => [
      [s*x, y, z+r], [s*x, y+r*0.21, z+r*0.24], [s*x, y-r*0.11, z-r], [s*x, y-r*0.075, z+r*0.24],
    ]), (i) => i >= 4 ? 0x323640 : 0xb4bfcb);
    b.move({ does: 'swing', at: [s*0.052, 0.025, 0], axis: 'z', angle: 0.37*s, seconds: 1.17, start },
      () => b.add(wing, 0xffffff, [0, 0, 0], [1, 1, 1], matte));
  }
}
```

```js
// landscape.js
import { gull } from './shared/gull.js';
export default function (kit) {
  const { x: W, z: D } = kit.table,
    { noise, smooth, mix, blend } = kit;
  // A fjord comes in from the left, inside the loop. The mountain behind it hides the line in a tunnel.
  const fjord = kit.path([[-W - 12, -6], [-W * 0.6, -16], [-W * 0.18, -9], [W * 0.18, -20]], 44);
  const shore = (x, z) => fjord.near(x, z).distance + 5 * noise(x * 0.09, z * 0.09);
  const rear = kit.track.near(-W * 0.05, -D);
  const height = (x, z) => {
    const peak = smooth(rear.z + 24, rear.z - 2, z) * smooth(W * 0.66, W * 0.36, Math.abs(x - rear.x));
    let y = 1.7 + 1.2 * noise(x * 0.03, z * 0.03) + 0.6 * noise(x * 0.11, z * 0.11);
    y += peak * (15 + 17 * noise(x * 0.028 + 7, z * 0.02)) * (0.72 + 0.28 * noise(x * 0.09, z * 0.09));
    return mix(-2.8, y, smooth(15, 25, shore(x, z)));
  };
  const quay = kit.path([[-W * 0.55, 16], [-W * 0.2, 19], [W * 0.12, 13], [W * 0.36, -2]], 5);
  const homes = [-46, -34, -22, -9, 4, 17].map((x, i) =>
    kit.plot('boathouse', x, 27 + (i % 2) * 1.6, kit.PI + (i % 3 - 1) * 0.08, { color: [0x8e2f22, 0xb8892f, 0xd8d4c6][i % 3] }),
  );
  kit.ground({
    height,
    fill: 1.4,
    level: [quay, ...homes],
    tunnels: [{ near: [rear.x, rear.z], length: W * 1.15 }],
    rock: 0x767a80,
    color: (x, z, { y, slope, rail }) => {
      let c = blend(0x5f7340, 0x8a8a4c, noise(x * 0.05, z * 0.05));
      c = blend(c, 0x4c5a35, 0.6 * smooth(6, 16, y) * noise(x * 0.13, z * 0.13));
      c = blend(c, 0x8c8371, smooth(0.35, 0.7, slope) + smooth(0.5, -0.6, y));
      return blend(c, 0x857b6c, 0.7 * smooth(6, 3, rail));
    },
  });
  kit.water(fjord, { y: -0.7, color: 0x1d4650, shallow: 0x4c7a74, ripples: 0.8, flow: [0.1, 0.02] });
  kit.rails({ ballast: 0x8b857b, piers: 'stone' });

  // The station and the people on its platform
  const place = kit.place('station');
  const deck = kit.platform(place, { side: place.room.left > place.room.right ? 'left' : 'right', width: 5, height: 0.38 });
  const house = deck.at(0, 10.5);
  kit.put('station', { x: house.x, z: house.z, turn: deck.toTrack });
  const r = kit.random(12);
  for (const along of [-17, -15.8, -7, 3, 4.1, 16]) {
    const p = deck.at(along, 1.6 + r() * 1.6);
    kit.put('passenger', { x: p.x, z: p.z, turn: deck.toTrack + (r() - 0.5), color: [0x34506b, 0x7c3b2e, 0x59633f][Math.floor(r() * 3)] });
  }
  kit.road(quay, { color: 0x8a8172, edge: 0x6f675a });
  homes.forEach((h) => kit.put(h));

  // Racks of drying fish, boats and lamps
  kit.repeat('Fish racks', [[-40, 21], [-16, 22.5], [10, 20]].map(([x, z]) => ({ x, z, turn: 0.2 })), (b) => {
    for (const x of [-2, 0, 2]) for (const s of [-1, 1]) b.rod(0x8d7a5f, [x, -0.3, s * 0.9], [x, 2.3, 0], 0.05);
    b.rod(0x8d7a5f, [-2.4, 2.25, 0], [2.4, 2.25, 0], 0.05);
    for (let k = 0; k < 4; k++)
      b.move({ does: 'sway', at: [0, 2.2, 0], axis: 'x', angle: 0.12, seconds: 2.6, start: k / 4 }, () => {
        for (let i = k; i < 26; i += 4) b.box(0xc9b48c, [-2.2 + i * 0.176, 1.85, 0], [0.05, 0.66, 0.16], kit.finish.matte, [0.1, i, 0]);
      });
  });
  kit.repeat(
    'Boats',
    kit.scatter(400, { gap: 9, seed: 6, where: (x, z) => shore(x, z) < 15 && x > -W * 0.75 }).slice(0, 9).map((s) => ({ ...s, y: -0.72 })),
    (b) => {
      const ring = (y, half, long) => Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * kit.TAU, c = Math.cos(a);
        return [c * long, y + 0.24 * Math.abs(c) ** 3, Math.sin(a) * half * (1 - 0.5 * Math.abs(c) ** 4)];
      });
      // Boats rise with the water and roll a little.
      b.move({ does: 'bob', by: [0, 0.05, 0], seconds: 3.4 }, () =>
        b.move({ does: 'sway', axis: 'x', angle: 0.05, seconds: 3 }, () => {
          b.add(kit.loft([ring(-0.2, 0.35, 1.7), ring(0.15, 0.75, 2.2), ring(0.5, 0.9, 2.5), ring(0.46, 0.78, 2.35), ring(0.02, 0.5, 1.9)], 0xffffff), 0xe8e4d8, [0, 0, 0], [1, 1, 1], kit.finish.satin);
          for (const x of [-0.9, 0.5]) b.box(0x8a6b45, [x, 0.36, 0], [0.3, 0.05, 1.5], kit.finish.boards);
          b.rod(0x9a7c54, [-1.6, 0.5, 0.5], [1.4, 0.56, 0.6], 0.035);
        }),
      );
    },
  );
  const posts = quay.points.filter((_, i) => i % 14 === 6).map((p) => ({ x: p.x - p.dz * 3, z: p.z + p.dx * 3 }));
  const glass = kit.glow(0xffc98a, 3);
  kit.repeat('Street lamps', posts, (b) => {
    b.cyl(0x23302c, [0, 1.9, 0], 0.06, 3.8, 'y', kit.finish.blackIron, 8, 0.04);
    b.cyl(0x23302c, [0, 4.02, 0], 0.24, 0.12, 'y', kit.finish.blackIron, 8, 0.05);
    b.cyl(0xffffff, [0, 3.82, 0], 0.13, 0.3, 'y', glass, 8, 0.17);
  });
  for (const p of posts) kit.lamp([p.x, kit.y(p.x, p.z) + 3.8, p.z]);

  // Someone walks along the quay, and gulls circle over the fjord.
  kit.put('passenger', { walk: { path: quay, right: 0.9, tag: 'traveler' }, speed: 1.1, start: 0.3, color: 0x6b4a3a });
  const sky = kit.batch('Gulls'),
    circle = Array.from({ length: 192 }, (_, i) => {
      const a = i * kit.TAU / 192;
      return [-W * 0.3 + 24 * Math.cos(a), 17 + 2 * Math.sin(2 * a), 15 * Math.sin(a)];
    });
  for (const start of [0, 0.06, 0.45, 0.62])
    sky.move({ does: 'travel', tag: start === 0 ? 'gull' : undefined, path: circle, closed: true,
      speed: 7, tilt: true, lean: 0.8, start }, () => gull(kit, sky, start));

  // Birch and spruce up the slope, with clearings. Rocks on the shore. Grass everywhere.
  const wood = (x, z, { y, slope }) => slope < 0.85 && y > 0.6 && z < 18 && smooth(0.42, 0.62, noise(x * 0.06 + 3, z * 0.06));
  kit.trees(kit.scatter(620, { gap: 2.8, seed: 3, where: wood }).map((s) => ({ ...s, kind: s.y > 9 || s.size > 0.7 ? 'spruce' : 'broadleaf', h: 4.5 + s.size * 6 })));
  kit.trees(kit.scatter(160, { gap: 2, seed: 8, where: (x, z, l) => l.y > 0.4 && l.slope < 0.6 && noise(x * 0.1, z * 0.1) > 0.5 }).map((s) => ({ ...s, kind: s.size > 0.5 ? 'bush' : 'shrub' })));
  kit.rocks(kit.scatter(170, { seed: 4, clear: 2.6, where: (x, z) => Math.abs(shore(x, z) - 20.5) < 2.6 }).map((s) => ({ ...s, size: 0.3 + s.size ** 2 * 1.3 })), 0x7d8086);
  kit.grass({ amount: 8, height: 0.42, where: (x, z, l) => l.y > 0.1 && 0.35 + noise(x * 0.3, z * 0.3) });
}
```

## A vehicle

A small railcar. It drives towards +x, and the app adds the wheels.

```js
// models/railcar.js
export const info = {
  kind: 'locomotive', name: 'Fjord railcar', about: 'Red and cream diesel railcar', color: 0x9c2b22,
  paints: [{ name: 'Upper body', color: 0xe6dcc2 }],
  length: 15.4, pivots: 10, axles: 4, axleSpan: 2, wheel: 0.44, cab: [6.4, 2.75, 0, 0], headlight: 7.6, number: '86.12',
};
export default function (kit) {
  const b = kit.batch('Railcar'),
    { paint, tinted, chrome, blackIron, satin } = kit.finish;
  const long = 7.5, wide = 1.42;
  // Slices from the sole bar to the roof: height, back, front, half width, corner radius
  kit.hull(b, 0x9c2b22, [[0.62, -long, long, wide, 0.5], [0.7, -long - 0.05, long + 0.05, wide + 0.03, 0.52], [1.72, -long - 0.05, long + 0.05, wide + 0.03, 0.52]], paint);
  kit.hull(b, 0xe6dcc2, [[1.72, -long - 0.05, long + 0.05, wide + 0.03, 0.52], [1.8, -long - 0.03, long + 0.03, wide + 0.02, 0.52], [2.85, -long + 0.22, long - 0.22, wide - 0.02, 0.6]], paint);
  kit.hull(b, 0x8d9190, [[2.85, -long + 0.2, long - 0.2, wide, 0.6], [3.2, -long + 0.45, long - 0.45, wide - 0.22, 0.6], [3.42, -long + 0.9, long - 0.9, wide - 0.72, 0.5]], satin);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = -4.55 + i * 1.3;
      b.round(0x1c2024, [x, 2.3, s * (wide + 0.005)], [1.06, 0.74, 0.05], 0.02, satin);
      b.round(0xffffff, [x, 2.3, s * (wide + 0.015)], [0.94, 0.62, 0.05], 0.02, tinted);
    }
    for (const x of [-6.1, 6.1]) {
      b.box(0x7d2019, [x, 1.72, s * (wide + 0.03)], [0.86, 1.95, 0.04], paint);
      b.round(0xffffff, [x, 2.32, s * (wide + 0.045)], [0.56, 0.66, 0.04], 0.02, tinted);
      b.rod(0xd8d8d2, [x - 0.52, 1.1, s * (wide + 0.1)], [x - 0.52, 2.1, s * (wide + 0.1)], 0.018, chrome);
    }
    b.box(0xe6dcc2, [0, 1.3, s * (wide + 0.035)], [11, 0.05, 0.02], paint);
    // Both ends: windscreens, lamps, buffers
    for (const y of [-0.62, 0.62]) {
      b.round(0xffffff, [s * (long - 0.1), 2.32, y], [0.08, 0.68, 0.92], 0.03, tinted, [0, 0, s * 0.24]);
      b.cyl(0xf6edcf, [s * (long + 0.08), 1.32, y * 1.45], 0.13, 0.07, 'x', kit.finish.warm, 16);
      b.cyl(0x2a2c2e, [s * (long + 0.2), 1.02, y * 1.4], 0.09, 0.4, 'x', blackIron, 12);
      b.cyl(0x3a3d3f, [s * (long + 0.42), 1.02, y * 1.4], 0.2, 0.06, 'x', satin, 18);
    }
  }
  b.box(0x26282a, [0, 0.62, 0], [6.6, 0.5, 2.1], blackIron);
  for (const x of [-2.4, 0.4, 2.8]) b.round(0x6d7271, [x, 3.45, 0], [1.1, 0.16, 0.7], 0.05, satin);
}
```

## When the check complains

- "is in the way of trains": move it, or make it lower than 0.2 m above the rail.
- "stands on a slope": add its plot to `level`, or give the plot a `y`. If it is there already, a neighbor at another height or the bank of
  a track shapes the land under it.
- "is in the way of the bridge of turntable": nothing may stand in the pit or reach over it. The app draws all that belongs there.
- "Slow surface": your `dress` takes long on a large area. See Speed in the topic `kit`.
- "timeout": the page is still building. Try again, up to three times.
- "took longer than … seconds": look for an endless loop, then build less.
- "overlap" and "stands in the water": move one of them. Positions in the message are scene metres.
- An error with a file and line comes from your code. Shader errors name the `dress` hook.
- "page isn't open": ask the owner to open the link again. Everything is saved.
