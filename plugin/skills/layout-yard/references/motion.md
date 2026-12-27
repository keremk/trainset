# Motion: what lives on the table

A layout with a train that runs through a frozen village looks like a photograph. Give every layout 8 to 15 things that move, and at
least two that notice the train. You describe a motion in a few words, and the app does the rest: it is smooth at any speed of the
computer, costs almost nothing, stops when the owner chooses less animation, and goes on while a train is paused.

Choose what belongs to this place, and spread it over the table so that every view has something:

- **Notices the train**: barriers that close, cattle that look up, a stationmaster who raises a disc, children who wave, a dog or a
  rider who races along the fence, petals, leaves or snow that the train whirls up.
- **Works**: windmill, water wheel, crane, mine lift, cable car, saw, carousel, clock, ferry, plow team.
- **Goes somewhere**: people on the paths, a cyclist, a cart, a boat, skaters, gulls.
- **Wind and weather**: flags, washing, sails, smoke, snow, falling leaves. Trees and grass sway by themselves, and water flows.

Most motion is slow and small. A flag that beats like a wing or a sign that swings through half a circle looks broken.

## Move a part

`b.move(wish, () => { … })` works on every batch, in models and in `landscape.js`. Everything drawn inside moves as one part. Moves can
be inside each other, and inside `b.stamp` and `kit.repeat`, where each copy moves in its own time.

```js
b.move({ does: 'turn', at: [0, 9, 1.6], axis: 'z', seconds: 14 }, () => { … });            // sails around their axle
b.move({ does: 'pose', at: [0, 1.2, 0.5], axis: 'x', angle: -0.9, when: 'train' }, () => { … }); // a head that lifts
```

| `does` | what happens | its words |
|---|---|---|
| `turn` | turns round and round | `seconds` for one turn, below 0 the other way |
| `swing` | to and fro, evenly: a sign, a pendulum, a swing | `angle` to each side (0.35), `seconds` for both ways (2) |
| `sway` | irregular, as wind or breath: branches, lanterns, tails, a grazing head | `angle` (0.05), `seconds` (4) |
| `bob` | up and down, or along `by`: boats, buoys | `by: [0, 0.06, 0]`, `seconds` (3) |
| `wave` | cloth: a flag, washing, a sail | `at` where it is held, `along` away from there, `axis` the way it blows out, `angle` (0.32), `wave` length in metres (1.3), `seconds` |
| `pose` | goes to another pose while the condition holds, and back after | `when`, `angle` and/or `by: [x, y, z]`, `seconds` for the change |
| `blink` | on and off | `seconds`, `start: 0.5` for the other lamp of a pair |
| `travel` | goes along a path. See below | `path`, `speed` … |
| `step` | legs, arms and wheels of what travels | `joint`, `side` … |

- `at` is the hinge and `axis` its direction: `'x'`, `'y'`, `'z'` or `[x, y, z]`. A positive `angle` about x tips the top towards +z.
- `start`, from 0 to 1, shifts a motion so that neighbors don't move together.
- `when: 'train'` or `when: 'no train'` works with all of them. `reach` is the distance in metres at which it notices a train (34).
  `spot: [x, z]` is the place it looks out from, if that isn't `at`.
- Draw a part in its resting pose. That is also how it stands without animation, in Build and in the shadows.
- Cloth bends only where it has corners: use a `kit.T.PlaneGeometry(2, 1.2, 12, 6)` and not a box.
- Shadows are drawn once. A part that turns far from its place, such as a barrier, leaves none. Decide otherwise with `shadow: true` or `false`.

## Things that go somewhere

People walk with one word more. The app moves their legs, and the check tells you where a walk comes too close to a track, a wall or water:

```js
const way = kit.path([[-30, 24], [-8, 27], [16, 23]], 2.4);
kit.put('farmer', { walk: way, speed: 1.2 });                    // there and back, with a rest at each end
kit.put('nurse', { walk: { path: way, right: 0.5 }, start: 0.6 }); // starts further along, and keeps to the right
```

`farmer` can be a figure from `kit.figure({ stance: [0.1, 0, 0] })` with nothing in the hands, or `passenger` from the app.

Skaters, riders and animals walk like this too: any `person` model whose moving parts use `step`. The owner can choose and move all of them,
and they take their way along.

Anything else travels with `does: 'travel'` in a batch of `landscape.js`. Draw it around 0, 0, 0, with its front towards +z:

- `path`: from `kit.path`, or a list of `[x, y, z]`. With `[x, z]` it follows the ground. `closed: true` for a circle.
- `speed` in metres per second: a walker 1.2, a cyclist 4, a trotting horse 3.5, a boat 1.5, a gull 7.
- `ends`: `'round'` for circles, `'back'` to turn round and return, `'again'` to vanish at the end and start anew, such as behind a hill.
- `wait` seconds at the ends, `ease: true` to brake gently, `start` 0 to 1 along the path, `right` metres beside it.
- `tilt: true` follows slopes, `lean: 1` leans into curves, `face: false` keeps its direction, as for a cable car.
- `when: 'train'` with `ends: 'back'` waits at the start, goes out when a train comes, and returns by itself. `pace: 'train'` adds: beside
  a slower train it stays level with it, so that `speed` is only the most it can do.

Inside it, `step` keeps feet and wheels on the ground, whatever the speed:

- `joint: 'hip'`, `'knee'` and `'arm'` with `at` the joint and `side: 1` or `-1`. Put the knee inside its hip. The length of a step follows
  from the height of the hips and `angle` (0.44). An animal's front legs are two more hips with `start: 0.25`.
- `joint: 'body'` rocks the rest a little, with `by` and `angle`. `stride` in metres makes a gallop.
- `joint: 'wheel'` with `at` the hub, at the height of its radius. It turns with the distance.

## Air

- `kit.smoke([x, y, z], { size, height, drift, seconds, puffs, gusts, color })`: chimneys, kettles, hot springs. Defaults suit a house: 0.7, 5, 2.6, 7, 26.
  In a model's file it stays with the building when the owner moves it.
- `kit.sparks([x, y, z], { height, amount })` over a fire.
- `kit.falling([[x, y, z, down], …], { color, size, seconds, drift, gusts })`: petals, leaves, snow from a roof. `down` is how far they fall.
- `kit.whirl({ color, amount, size, height, where })`: petals, leaves or dry snow along the track that every train lifts.
- `kit.snowfall({ amount })`: snow over the whole table.
- `kit.glow(color, evening, day, { flicker: 0.6 })` is a fire, `{ twinkle: 0.5 }` a string of lights.
- `kit.barriers(road, { reach, seconds, lights, colors })` after `kit.road`: barriers and red lamps on every level crossing of that road.
  It returns how many crossings it found.
- In a `dress`, `kTime` is the clock, `kWind` is 0 when the owner wants no motion, so multiply by it, and `kNear(kPos.xz)` is the
  distance to the nearest train in metres. In `vertex` you can bend corn or reeds with them.

## A small example

```js
// models/mill.js
export const info = { kind: 'building', name: 'Windmill', about: 'White tower mill that grinds in the wind', color: 0xe9e2d0 };
export default function (kit) {
  const b = kit.batch('Mill'),
    { plaster, boards, matte, blackIron } = kit.finish;
  b.cyl(0xe9e2d0, [0, 4, 0], 3, 8, 'y', plaster, 24, 2.1);
  b.cyl(0x6b4a33, [0, 9.1, 0], 2.45, 2.2, 'y', boards, 24, 0.3);
  kit.door(b, [0, 0, 2.98], [1.2, 2.2], { color: 0x3f5b45 });
  b.rod(0x3a3029, [0, 8.6, 1.2], [0, 8.6, 3.4], 0.16, blackIron);
  b.move({ does: 'turn', at: [0, 8.6, 3.3], axis: 'z', seconds: -15 }, () => {
    for (let i = 0; i < 4; i++)
      b.stamp([0, 8.6, 3.3], [0, 0, (i * kit.PI) / 2 + 0.4], () => {
        b.box(0x5b4330, [0, 3.1, 0], [0.16, 6.2, 0.12], matte);
        for (let k = 0; k < 12; k++) b.box(0x7b6148, [0.55, 1.2 + k * 0.42, 0.03], [1.1, 0.05, 0.05], matte);
        b.add(new kit.T.PlaneGeometry(1.05, 4.7), 0xf3ecdb, [0.56, 3.5, 0], [1, 1, 1], kit.material({ roughness: 0.9, side: kit.T.DoubleSide }));
      });
  });
}
```

```js
// models/walker.js
export const info = { kind: 'person', name: 'Miller', about: 'On the way to the village', color: 0x6d7f8d };
export default function (kit) {
  kit.figure({ pose: 'passenger', coat: 0x6d7f8d, hat: 0xd9cfb4, trousers: 0x4c4338, stance: [0.1, 0, 0] });
}
```

```js
// landscape.js
export default function (kit) {
  const { x: W, z: D } = kit.table;
  const line = kit.track.near(0, D),
    lane = kit.path([[line.x + 6, D - 2], [line.x + 5, line.z], [line.x + 2, line.z - 14], [-W * 0.3, line.z - 18]], 4),
    mill = kit.plot('mill', -W * 0.35, line.z - 27, 0.3);
  kit.ground({ height: (x, z) => 0.4 + 0.8 * kit.noise(x * 0.05, z * 0.05), level: [lane, mill], color: 0x6f8447 });
  kit.road(lane, { color: 0xa39272 });
  kit.barriers(lane);
  kit.put(mill);
  // On the near side of the track, so that nobody walks through the barriers
  kit.put('walker', { walk: { path: kit.path([[line.x + 1, line.z - 15], [-W * 0.27, line.z - 19]], 2), right: 0.6 }, speed: 1.2 });

  const b = kit.batch('On the move'),
    { matte, satin } = kit.finish;
  // Cows that graze, and look up for a train
  const cow = (x, z, turn, start) => {
    const y = kit.y(x, z);
    b.stamp([x, y, z], turn, () => {
      b.ball(0x8a4b2a, [0, 1, 0], [0.36, 0.38, 0.85], matte);
      for (const s of [-1, 1]) for (const k of [-0.5, 0.55]) b.rod(0x7a4226, [s * 0.2, 0.9, k], [s * 0.2, 0, k], 0.08, matte);
      b.move({ does: 'pose', at: [0, 1.15, 0.75], axis: 'x', angle: -1, seconds: 1.1, when: 'train', reach: 30 }, () =>
        b.move({ does: 'sway', at: [0, 1.15, 0.75], axis: 'x', angle: 0.1, seconds: 2.4, start }, () => {
          b.rod(0x8a4b2a, [0, 1.15, 0.7], [0, 0.5, 1.2], 0.16, matte);
          b.ball(0xe9dcc8, [0, 0.35, 1.32], [0.15, 0.17, 0.28], matte, [0.9, 0, 0]);
        }),
      );
      b.move({ does: 'sway', at: [0, 1.25, -0.8], axis: 'z', angle: 0.3, seconds: 1.8, start }, () => b.rod(0x5e321d, [0, 1.25, -0.82], [0, 0.55, -0.95], 0.03, matte));
    });
  };
  const pasture = kit.scatter(60, { gap: 3.4, clear: 5, seed: 2, where: (x, z, { rail }) => rail < 13 && z < line.z && x < line.x - 4 });
  pasture.slice(0, 7).forEach((s, i) => cow(s.x, s.z, s.turn, i * 0.3));

  // A flag beside the mill
  const [fx, fz] = [-W * 0.35 + 7, line.z - 24],
    y = kit.y(fx, fz);
  b.cyl(0xf1eee6, [fx, y + 3, fz], 0.06, 6, 'y', satin);
  b.move({ does: 'wave', at: [fx, y + 5.3, fz], along: [1, 0, 0], axis: 'z', seconds: 1.4 }, () =>
    b.add(new kit.T.PlaneGeometry(2, 1.2, 14, 4), 0xb5322a, [fx + 1.05, y + 5.3, fz], [1, 1, 1], kit.material({ side: kit.T.DoubleSide })),
  );
  // Gulls in a wide circle
  const round = (r, h) => Array.from({ length: 24 }, (_, i) => [r * Math.cos((i * kit.TAU) / 24), h + 2 * Math.sin((i * kit.TAU) / 12), r * 0.6 * Math.sin((i * kit.TAU) / 24)]);
  for (const start of [0, 0.07, 0.5])
    b.move({ does: 'travel', path: round(26 + start * 9, 19), closed: true, speed: 7, lean: 0.8, start }, () => {
      b.ball(0xf4f4f0, [0, 0, 0], [0.12, 0.1, 0.36], satin);
      for (const s of [-1, 1])
        b.move({ does: 'swing', at: [s * 0.08, 0.04, 0], axis: 'z', angle: 0.45 * s, seconds: 0.9 }, () => b.box(0xdfe2e4, [s * 0.6, 0.05, 0], [1.05, 0.03, 0.24], satin));
    });
  kit.whirl({ color: 0xc98a3a, amount: 8 });
}
```

## Look at it

A picture stands still, so ask for several: `look` with `moments: 4` returns four pictures on one sheet, and `seconds` is the time between them.
The train runs meanwhile.

- `{ from, look, train: 'here', moments: 6, seconds: 2 }` lets the train pass where you look, halfway through. Use it for each thing that
  notices the train: before, during and after.
- `{ model: 'mill', moments: 4 }` shows one model alone. From the middle on, a train is near.
- Compare the pictures. If nothing differs, the hinge or the condition is wrong. If a part flies away, `at` is wrong. If feet slide, `hip`
  isn't at the height where the leg begins.

A scenery can hold 2000 moving parts, counting each copy, and 26,000 small pieces in the air. A part inside `kit.repeat` or a batch costs no draw
call of its own. The check reports what is too much and what comes in the way of trains, also on its way.
