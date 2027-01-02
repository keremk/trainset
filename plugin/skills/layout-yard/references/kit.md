# The kit

Every file exports `default function (kit)`. `landscape.js` gets everything on this page. A file in
`models/` gets the tools up to "Landscape only" and draws one thing at 0, 0, 0. Files can import each other
(`import { eaves } from '../shared/roofs.js'`) and nothing else. There is no network, page or storage.
The check reports build time for reference. It can take longer behind other windows. The sandbox stops runaway code. `Math.random` gives the same numbers every time. What you write with `console.log` comes
back in the notes of `check_scenery`. A project has room for 100 files, 40 of them models, and one file for 120,000 characters.

Units are metres of the real place. y is up. Colors are numbers (`0xc8401f`), CSS strings, or `[r, g, b]` from
`kit.blend`. Angles are radians. A `turn` of 0 means the front faces +z, towards the person at the table, and
a positive turn is counterclockwise seen from above.

## Numbers and colors

`kit.clamp(v, low, high)`, `kit.smooth(from, to, v)` (0 to 1, and `from` may be the larger), `kit.mix(a, b, share)` for
numbers, `kit.blend(a, b, share)` for colors, `kit.random(seed)` returns a function, `kit.noise(x, z)` gives
smooth hills from 0 to 1, one hill about every 2 units, so multiply x and z first. `kit.PI`, `kit.TAU`, `kit.T` (three.js r180).

## Batch: many shapes, few meshes

`const b = kit.batch('House')` collects shapes and joins those with the same finish. Use it for nearly everything.
Positions and sizes are `[x, y, z]`, and positions are the middle of a shape.

```js
b.box(color, at, size, finish, turn)          // turn: [rx, ry, rz]
b.round(color, at, size, radius, finish, turn) // box with beveled edges
b.ball(color, at, radii, finish, turn)
b.cyl(color, at, radius, height, 'x' | 'y' | 'z', finish, sides, topRadius)
b.rod(color, from, to, radius, finish, sides)
b.pipe(color, [points], radius, finish)
b.ring(color, at, radius, thickness, 'x' | 'y' | 'z', finish)
b.stone(color, at, radii, finish, turn)
b.plane(color, at, width, height, finish, turn) // faces +z
b.add(geometry, color, at, scale, finish, turn) // any three.js geometry
b.stamp(at, turn, scale, () => { … })           // draw a group elsewhere, turned and scaled. turn and scale can be left out
b.move({ does: 'turn', at, axis, seconds }, () => { … }) // a part that moves. See the topic motion
```

For a silhouette that reads close up, taper the shape itself. Reserve small cylinders and fasteners for details
the lens can see. These helpers use the same batch and finishes as the shapes above.

- `kit.sections(b, color, [[y, xRadius, zRadius, xOffset, zOffset], …], sides, finish)` joins elliptical slices from
  bottom to top. The offsets default to zero. Use it for fitted jackets, boots and domes. Start and end with zero radii
  for a closed tip. For folds, add a final function `(point, angle, row) => { … }` that tweaks each point in place.
- `kit.turned(b, color, at, [[distance, radius], …], axis, finish, sides)` spins a profile around x, y or z.
  Work along the axis. Return to zero radius to close the end. Include steps for a rim, boiler band or hub in one profile.
  Use 8 to 12 sides on small fittings and more where a large curve meets the sky.
- `kit.rivets(b, at, step, count, axis, sign, color, radius, finish)` places a row of domed heads.
  `step` is a vector in metres. Use 1 or -1 for `sign` to face out of the panel.

## Finishes

`kit.finish.` `matte`, `satin`, `enamel`, `metal`, `blackIron`, `steel`, `chrome`, `casting`, `paint` (vehicle bodies), `lining`,
`brick`, `stone`, `plaster`, `facade`, `tiles`, `boards`, `glass` and `curtains` (light up in the evening), `tinted` (vehicle glass),
`warm` (always lit). They take the color of each shape, except glass and `warm`. `tinted` stays dark in the evening, so use `glass` for
windows that light up, in trains too. For a small contact shadow under a stationary object, use a dark horizontal
`b.plane` just above the ground with `kit.finish.shadow`. Check slopes so it stays close to the floor.

`kit.material({ roughness, metalness, side, dress })` makes your own. `dress` adds detail with GLSL that keeps the
app's light, shadow and evening. This is what makes a surface look real up close:

```js
const thatch = kit.material({
  roughness: 0.95,
  dress: {
    color: 'diffuseColor.rgb *= .7 + .5 * kFbm(kPos.xz * vec2(9., 1.4)) + .2 * (kNoise(kPos.xy * 40.) - .5) * kSeen(.03);',
    normal: 'normal = kBump(normal, kNoise(kPos.xy * vec2(38., 6.)) * .02 * kSeen(.04), 1.);',
  },
});
```

- Hooks: `color` changes `diffuseColor.rgb`, `rough` changes `roughnessFactor`, `normal` changes `normal`, `glow` adds to
  `totalEmissiveRadiance`, `light` changes `reflectedLight.directDiffuse` and `.indirectDiffuse` (the sky), `vertex` changes `transformed`. `common` holds functions. `uniforms` takes numbers, colors,
  vectors and textures.
- Available: `kPos` (position in metres: in the scene for `landscape.js`, in the model for a model), `kUp` (a vec3, the direction that the
  surface faces, so `kUp.y` is 1 on flat ground), `kTime`, `kWind` (0 when the owner wants no motion, else 1), `kNear(vec2)` (metres to the
  nearest train), `kNight` (0 day, 1 evening), `kHash(vec2)`,
  `kNoise(vec2)`, `kFbm(vec2)`, `kSeen(size)` (1 while a pattern of that size in metres is large enough to show, so multiply
  fine detail by it), `kBump(normal, height, strength)`.
- Write numbers in GLSL with a point: `2.` and not `2`.
- Seasons: the owner can switch the table to autumn, snow or rain. Ground, water, trees, grass and roofs follow by themselves, and snow only lies
  where the sky is open. Tell the app about anything special with `season` in `kit.material`: `'melts'` for snow and icicles that you built yourself,
  `'plant'` for crops and reeds that turn to straw, `'flowers'` for what is gone after the summer, `'blossom'` for leaves you made, bare in winter.
- Speed: a `dress` runs for every pixel. On the land it runs for most of the picture, so 10 to 15 calls of `kNoise` are plenty there (a `kFbm`
  counts as several). Put detail for close up inside `if(kSeen(.05)>0.){ … }`, and rock, sand or fields inside an `if` for their own area.
  `check_scenery` times large surfaces and tells you when one is slow.

`kit.glow(color, evening, day, { flicker, twinkle })` shines, `kit.texture(w, h, (c) => { … })` paints on a canvas for `map`, `kit.lettering(text, ink, back)`
is a printed sign. Also `kit.granules(seed)`, `kit.masonry()`, `kit.pebbles()` and `kit.timber()` textures.

## Building parts

All take a batch first.

- `kit.wall(b, color, at, size, finish)`: a box whose brick, stone or boards keep their real size.
- `kit.window(b, at, [w, h], { turn, frame, panes: [2, 3], shutters, sill, curtains })` and
  `kit.door(b, at, [w, h], { turn, color, double, glazed })`. Put them on the wall's surface. A door's `at` is on the ground.
- `kit.gableRoof(b, wish)` and `kit.hipRoof(b, wish)`: `{ at, width, depth, rise, over: 0.6, gableOver, color, skin, thick, flare, ribs, gable, gableSkin, snow, turn }`.
  `at` is the middle of the building at the top of the walls. The ridge runs along `width`. `flare` lifts the corners as in East
  Asia, `ribs` adds rows of tiles, and `gable` closes the triangle under the ridge in that color.
- `kit.sign(b, text, at, [w, h], { ink, back, turn, both })`: `back: 'none'` gives letters only.
- `kit.loft(rings, paint)`: joins rings of points into a smooth skin for a train's nose, boat, dome or bell. Returns a geometry for
  `b.add(geometry, color, at, size, finish)` or `kit.mesh(geometry, material, name)`. `paint` is a color or
  `(ring, corner, [x, y, z]) => color`. Rings may run either way round. In a batch, its colors multiply the one you give there, so use 0xffffff to keep them.
- `kit.hull(b, color, [[y, back, front, halfWidth, radius], …], finish)`: a vehicle body from slices, bottom to top.
- `kit.figure({ pose: 'passenger' | 'master' | 'porter', coat, trousers, hat, skin, hair, height, skirt, prop })`: a person in the file `models/<name>.js`.
- `kit.face(b, chin, { skin, hair, jaw, nose, moustache, woman, focused })` gives a custom figure a sculpted, painted head facing +z.
  Colors are numbers. Try `jaw: 0.06`, `nose: 1` or leave the options out. Use `focused: true` for a serious expression. Add the neck to the torso. Draw the hair accessories or
  hat inside the same head turn. The head is about 0.21 m tall. Use `b.stamp` to place it on a rider or inside a cab.
- `kit.coachRoof(b, x, y, length, width, rise, color)` and `kit.roofEnd(b, x, y, width, rise, color)` make a curved
  roof and the panel under the curve at each end.
- `kit.windowPanel(b, at, turn, width, height, centres, w, h, color, open, trim)` makes real openings, glass and trim.
  `centres` lists horizontal offsets in metres, `w` and `h` size each window, `open` is the index to leave unglazed
  (default -1), and `trim` is the frame color. Save this for windows near the camera.
- `kit.pantograph(b, x, y, 1 | -1, raised)`.
- `kit.add(object, name)` and `kit.mesh(geometry, material, name)` for your own three.js objects. No lights, cameras or sprites.

## Motion

The topic `motion` explains everything that moves: `b.move`, `kit.smoke`, `kit.sparks` and `kit.falling` for models too, and
`kit.whirl`, `kit.snowfall`, `kit.barriers` and walks for the landscape.

## Models

```js
export const info = {
  kind: 'building',            // building, person, locomotive or wagon
  type: 'home',                // where the owner finds it in the catalog, see below
  name: 'Machiya townhouse',   // shown to the owner
  about: 'Narrow wooden house with a shop',
  color: 0x5b3f2c,             // the owner can repaint every part in this color
  shades: [0x4a3323],          // lighter and darker versions, which change with it
  paints: [{ name: 'Roof', color: 0x3d444c }], // up to 3 more
};
```

The owner browses the catalog and the models of the layout by `type`:

| kind | type |
| --- | --- |
| locomotive | `steam`, `diesel`, `electric`, or `unit` for the front of a train set |
| wagon | `coach`, `freight`, `unit` (part of a train set) or `service` (tender, caboose, crane) |
| building | `station`, `railway` (sheds, signal boxes, water towers), `home`, `town` (shops, inns, offices), `worship`, `work` (farms, mills, mines), `fun` (sights, fairs) or `wagon` (carts and parked wagons without rails) |
| person | `staff`, `traveler`, `local`, `sport`, `festive` or `animal` |

The app measures the floor from what you draw up to 2 m above the ground. Eaves may reach over it.
Use `info.footprint: [width, depth]` to reserve a minimum space for a moving part or to preserve the plot of a published
building or person when refining it. Geometry that extends further still counts.

Vehicles stand on the rail at y = 0 and drive towards +x. Add `length` over buffers, `pivots` (distance between bogies),
`axles: 2` or `4`, `axleSpan`, `wheel` (radius), `cab: [x, y, z, 0]` (the driver's eyes), `headlight` (x) and, for steam, `chimney: [x, y]`.
Give each locomotive an `info.sound` of `steam`, `freight` (heavy steam), `diesel`, `electric` or `express` (high-speed electric).
If omitted, an engine with a chimney gets steam and the rest get electric. The app plays the sounds outside the scenery box.
Put the eyes where the track ahead can be seen, because Cab view shows the picture from there: just behind the windscreen,
or for steam beside the boiler, just ahead of the cab. If the engine itself is in the way, the app moves them.
The app draws and turns the wheels and bogies. With `gear: false` you draw them yourself. Stay within 3.4 m width and 4.6 m height.

Wheels and rods of your own turn with the distance driven. `kit.moving({ x, y, radius })` returns a batch that you draw around 0, 0, 0,
the middle of the axle. `x` and `y` are where the axle sits and `radius` is the wheel's. Use one for each axle, with both of its wheels:

```js
const axle = { x: 1.2, y: 0.8, radius: 0.8 }, crank = 0.32;
const w = kit.moving(axle, 'Driving wheels');                        // turns
for (const z of [-0.78, 0.78]) w.ring(0x8c1f1a, [0, 0, z], 0.74, 0.12, 'z'); // and spokes, hub, crank pin at [crank, 0, z]
kit.moving({ ...axle, does: 'circle', crank }, 'Coupling rod');      // stays level. 0, 0, 0 is the crank pin
kit.moving({ ...axle, does: 'link', crank, length: 2.4 }, 'Main rod'); // from the pin at 0, 0, 0 to the piston at 2.4, 0, 0
kit.moving({ ...axle, does: 'slide', crank, length: 2.4 }, 'Piston'); // slides. Draw it where it is in the middle of its way
```

When the cylinder lies higher than the axle, give `link` and `slide` a `rise`, in metres. A negative `length` puts the piston behind the axle.
Rods of the other side run a quarter turn ahead: add `phase: kit.PI / 2` and turn that side's crank pin with it.

An engine that bends in the middle, such as a Crocodile, has its wheels, rods and hoods on two trucks. Add `truck: 1` (in front) or `-1` (behind):
`kit.batch('Front hood', { truck: 1 })` and `kit.moving({ ...axle, truck: 1 })`. Draw them where they are on the straight engine.
They swivel around `pivots / 2` in curves, so leave a little room between them and the cab. Use it with `gear: false`.

A vehicle can't be turned round in a train. For a rear end write a second file and share the drawing code.

## Landscape only

`kit.table`: `x`, `z` (half the size), `outline`, `edge(x, z)` (metres to the edge, negative outside).

`kit.track.lines` and `.routes`: `{ id, length, closed, at(s), beside(s, offset) }`, each point `{ x, y, z, turn, dx, dz, slope }`. y is the
top of the rail. `kit.track.near(x, z)` gives `{ distance, x, y, z, line, at }`.

`kit.places` and `kit.place(id)`: `{ x, y, z, turn, length, dx, dz, room: { left, right } }`, the straight stretches from the design.
`room` is the free width beside the track, seen along `dx, dz`. Only this function gives it, not `get_status`.

`kit.turntable(id)`: `{ x, y, z, pit, radius, tracks, at(metres, track or angle) }`, a turntable of the track. x, z is the pivot, `pit` the wall and
`radius` the outer edge of the paving, in metres from it. Each track has `{ number, line, name, angle, turn, dx, dz, from, straight, stall }`: `angle` points away
from the pivot, `turn` is for a model whose +x end points there, `from` is where its rails begin, `straight` how far they run straight, and `stall` says that it
ends at a buffer stop. See Turntable and roundhouse below.

Trains need 1.9 m free on each side of a track's middle, up to 4.9 m above the rail. `lines` holds every track once. `routes` holds
the ways that a train can take, so the same track can be in several of them.

### Land

`kit.ground({ height, color, level, tunnels, … })`, once, before anything stands on it.

- `height: (x, z) => metres`, from -3.4 to 60. The app joins it to the track with cuttings and embankments, so don't model those.
- `color: (x, z, { y, slope, rail }) => color`. `rail` is the distance to the nearest track, up to 40. Steep slopes turn to stone in the
  color `rock` (or `false`).
- `level: [plots and paths]` makes room for buildings and roads. Plots that touch need the same `y`, or the land between them is steep.
  Near water, keep a plot 3 m behind the bank or raise it with `y`.
- `tunnels: [{ near: [x, z], length, color }]` covers the track where your height is above it, and adds portals.
- `fill` (4.5): higher than this above your land, the track stands on piers. `grain`, `relief`: strength of the surface.
  `skin`: your own material. `edge`: color of the cut earth.

**Winter**: write `kit.winter = true` before `kit.ground`. Snow then covers the ground, rocks and trees, and steep stone stays bare. `color` is what lies
under it. `snow` in `kit.ground` sets how much, from 0 to 1. Give your own roofs `snow: 0.2`.

`kit.path(points, width, closed)` is a smooth line for rivers, roads and hedges. `path.near(x, z)` gives `{ distance, s, side }`.
`kit.y(x, z)` is the finished height. `kit.plot(model, x, z, turn, { y, margin, color })` reserves a floor: pass it to `level` and later to `kit.put`.
`kit.size(model)` gives `[width, depth]`.

### What stands on it

- `kit.put(plot)` or `kit.put('model', { x, z, turn, color, paints })`: your model's file name, or an id from the topic `models`. The owner can
  choose, move, repaint and remove it. **Everything the owner would want to pick up goes on the table this way**: houses, people, animals,
  carts. What you draw in `landscape.js` is part of the land and can't be chosen. Copies share the model and its draw calls. Each visible copy still costs its own triangles. `paints: { Roof: 0x7a3b2e }` colors its other parts by their names in `info.paints`. Feet follow the land,
  roads and decks. Give `y` for anything else, such as a bridge that you drew. Buildings need 2.55 m from the middle of a track, people 1.83 m. A person with `walk: path` and `speed` goes there and back.
- `kit.platform(place, { side: 'left' | 'right', length, width, height, color, edge, line })` returns `{ at(along, inward), turn, toTrack }`.
  Between two tracks add `island: true`: it fills the space and has an edge on both sides. `side` is where the other track lies.
  `inward` is the distance from the edge at `place`, and `depth` its width.
  `line: false` leaves out the white line. Heights: 0.38 country, 0.55 modern, 1.1 high speed. Call it after the ground.
- `kit.deck({ x, z, y, width, depth, turn })` tells the app about a platform, quay or square that you draw yourself. People and buildings then stand on it.
- `kit.road(path, { color, edge, line })`: also draws planks where it crosses a track. Call `kit.foot(x, z)` after building the roads
  to put tyres or feet at the actual surface height, including the crown of the road. `line` is the color of the line in the middle, none by default.
- `kit.water(path or outline, { y, color, shallow, ripples, flow })`. `shallow` is the color near the bank, `ripples` is 1 by default
  and `flow` is `[x, z]` in metres per second. Dig the bed with `height`: the bank is where the land rises through `y`.
- `kit.barriers(path, { reach, seconds, lights, colors })`, after `kit.road`: barriers and lamps that close each level crossing of that road for a train.
- `kit.fence(path or points, { style: 'post' | 'picket' | 'wall' | 'hedge' | 'railing', height, color })`.
- `kit.wires({ height, spacing, style: 'pole' | 'lattice', lines, color })`: overhead line on every track.
- `kit.lamp([x, y, z], { color, halo, pool })`: lights up in the evening, 64 at most. Draw the lamp itself too.
- `kit.repeat(name, spots, (b) => { … })`: copies of one small thing at `[{ x, z, y, turn, size, color }]`. Use it for anything that appears
  more than ten times and isn't a model. Draw rarer things in one shared batch with `b.stamp`: that costs no extra draw call.
- `kit.rocks(spots, color)`.
- `kit.rails({ ballast, sleepers, deck, piers: 'stone' | 'concrete' | 'none' })`: colors of the track bed and its bridges.
- `kit.rails({ turntable: { lining: 'stone' | 'brick' | 'concrete', walls, floor, bridge, planks, cabin, gantry } })`: the look of every turntable. `walls`,
  `floor`, `bridge` (its steel), `planks` and `cabin` are colors. `cabin: false` leaves out the driver's hut, and `gantry: true` adds an arch over the middle.
- `kit.block(x, z, radius)` keeps a spot free from `kit.scatter`. Things from `kit.repeat` and your own batches don't do that by themselves, so
  block their spots before you scatter rocks and plants.

### Turntable and roundhouse

A turntable comes with the track. The app draws its pit, the bridge that turns and the rails, levels the yard around it, and keeps the engines real: the
owner drives them. You choose how it looks and what stands around it. Don't draw a pit, a bridge or an engine there yourself.

`kit.roundhouse(id, wish)` builds the shed over its stalls, after `kit.ground`. It always fits the tracks, with a number over each door like the one on the owner's dial. Make it
belong to the place and time:

```js
const stalls = kit.roundhouse('shed', {
  tracks: 'stall',          // a group from the design, or a list such as ['stall 2', 'stall 3']. Without it, every track that ends at a buffer stop
  roof: 'ridge',            // 'ridge', 'lean', 'gables' (a row of small roofs), 'monitor' (a lantern with windows), 'barrel' or 'flat'
  walls: 0x8a4b38, wallSkin: kit.finish.brick, base: 0x8b8579, trim: 0xa39a88,
  roofColor: 0x4b4845, roofSkin: kit.finish.tiles,   // or a kit.material of your own
  doors: 'open', doorColor: 0x3c4a3e,     // or 'none'. Doors stand open, because engines come and go
  arched: false, windows: true, frames: 0xd8d0bd, skylights: true, vents: true, numbers: true, lights: true, floor: 0x77716a,
  height: 5.9, rise: 2.3,   // walls above the rails, and the roof above the walls
  front: 21.5, back: 46,    // metres from the pivot. Without back, the shed ends just behind the longest track, and it never ends before it
  // roofless: ['stall 4'],   a ruin, or a shed under repair
  // snow: 0.2,               metres of snow on the roof, for a layout in winter
});
```

It returns `[{ number, line, x, y, z, turn, front, back, roof(metres) }]`, one for each stall, to add your own things: a sign, tools, a lantern roof, broken beams. x, z is
the middle of the stall. For a shed of your own, leave `kit.roundhouse` out and draw it from `const table = kit.turntable(id)`: for each track of `table.tracks`, `b.stamp([table.x, table.y, table.z], track.turn, () => { … })`,
where +x runs along the track. Posts belong half way between two tracks. Neighbors are 4.4 m apart at 21 m from the pivot, and nothing may stand nearer than 1.9 m to a track or lower than 4.9 m above it,
so the doors can't be closer to the pivot than 20.5 m.

Good starts: Prussian brick with `gables` and `arched`; an American shed with `lean`, boards and tall `vents`; Swiss plaster with `monitor`; a modern depot with
`flat`, `concrete` and `doors: 'none'`; a Japanese shed with `gables`, dark boards and grey tiles; a mine or a harbor with one or two stalls and `barrel`. Outside belong coal, ash and
sand, a water crane between two open tracks, lamps, a workshop, spare wheels, and people who watch. Keep them off the paving: `kit.turntable(id).radius` plus 1 m.

### Plants

`kit.scatter(count, { where, clear: 3.2, gap, seed, edge })` finds free spots: away from tracks (`clear`), buildings, roads, platforms and
water. `where(x, z, { y, slope, rail })` returns true, false or a chance from 0 to 1. Each spot is `{ x, y, z, slope, rail, turn, size }`.

`kit.trees([{ x, z, kind, h, w, color, light }])`. Kinds: `spruce` 11 m, `broadleaf` 8.5, `blossom` 6, `bush` 1.6, `shrub` 1.1. Near the track the app lowers
them so that they don't hide the train, unless `tall: true`.

`kit.grass({ amount, height, color, where })`: up to 12 tufts per square metre, 7 by default. It takes the color of the land.

Call `kit.trees`, `kit.rocks` and `kit.grass` as often as you like. Trees and grass are joined before drawing. Each call of `kit.rocks` is
drawn by itself, so prefer a few large lists to many short ones.
