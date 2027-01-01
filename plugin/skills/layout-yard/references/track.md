# Track: from a drawing to a design

You describe where tracks run. The app picks every Märklin C Track piece, closes loops, adds
turnouts, slopes and bridges, and checks clearance. Never list rails yourself.

## Read the drawing

1. Say to yourself what is drawn, before any numbers: how many separate loops, which tracks start
   and end on another track, which end in nothing, where lines cross, where a station, bridge or
   tunnel is marked, and any size written on it.
   In a photo taken at an angle, straighten the sheet in your mind first: far things are drawn too small.
2. Trace each line as points. Pick a scale so that the whole drawing fits the table. Its size comes from
   the owner's answers. Suggest about 2.4 × 1.2 m for a simple loop and 3 × 1.5 m for several tracks. If they
   left the size to you, leave out `width` and `depth` and set only `margins`.
3. Points are corners, not dense samples. The app rounds every corner. An oval needs 4 points: the
   corners of its bounding box. Use 6 to 12 points for a winding loop.
4. Two lines that run close together all the way are one `loop` and one `parallel`. Two that split
   and meet again are a `siding`. Do not trace the second line. If a platform, river or street lies between
   two loops, draw both as a `loop`, 155 mm or more apart.
5. Where lines cross in the drawing, decide which is on top. If the drawing doesn't show it, choose
   the one with more room for ramps, or leave it to the app.

## Coordinates

Millimetres seen from above. x goes right, z goes down the page, towards the person in front of the
table. Any origin works, since the app centres the result. Trains start forwards, in the order of the points. That
decides which side is left or right on a line, and which way a spur's turnout faces.

Findings point at places in your coordinates. `scene` in the answer uses the scenery's units: full-size metres from
the middle of the table, where 1 m is 11.49 mm on the table. So 100 mm are 8.7 m.

## Kinds of track

| kind | use it for | fields |
|---|---|---|
| `loop` | a closed line. The first track is where the train starts. | `points` |
| `line` | from buffer stop to buffer stop | `points` |
| `parallel` | a second track all the way round | `beside`, `side` |
| `siding` | leaves a track, runs beside it, rejoins it: platforms, passing loops | `beside`, `side`, `near` (its middle), `length` or `until` |
| `spur` | leaves a track and ends at a buffer stop, or at a turntable | `from`, `near`, then `side` and `length`, or `points` |
| `link` | leaves one track and joins another, or the same one further on | `from`, `near`, `to`, `end`, `points` on the way |

`side` is `inside` or `outside` on a loop. On a line it is `left` or `right` in the direction of its
points. A siding can itself have a siding or a spur.

`crossovers` connect a track with its `parallel` or `siding`, 77.5 mm beside it. `both: true` adds one in each direction.

A second loop that isn't connected to the first gets a train of its own. With crossovers in both directions the first
train uses both loops instead.

`crossings` say which track is on top at a point. Where a track crosses itself, `over` is `first` or
`second` for the pass that comes first or second along its points.

`places` reserve a straight and level stretch: a `station` for its platforms, a `bridge` where the line crosses water or
a valley, without piers in the way. Give every station in the drawing a place, and every river that a line crosses. A straight is made of whole
rails, so a place can lie up to 60 mm from where you drew it. A note says so if it is more. Stations of 360, 550 or 720 mm fit
two, three or four coaches. On one side of a loop, a station, a bridge and a turnout (360 mm for a siding's, 190 mm for a spur's)
add up, so spread them out.

Where a track passes over another, that is already a bridge. Say which one is on top with `crossings`. A `bridge` place there only
gives it a name. Keep stations, turnouts and heights 1.5 m of track away from a crossing, so that the ramps fit.

`heights` lift a track to a height in millimetres above the lowest one. A climb needs length: 60 mm
takes about 2 m of track each way.

## Turntables and roundhouses

An engine shed, roundhouse, depot or turntable in the drawing or the wish is part of the railway, not a building. Put it in
`turntables`. Then the owner can turn the bridge, drive engines over it, and select every engine in its stall. In Play the engines come out
over the bridge by themselves. Never draw a turntable or its engines as a model: nobody could use them.

```json
"tracks": [ …, {"id": "depot", "name": "Shed track", "kind": "spur", "from": "main", "near": [2500,1650], "points": [[1900,1350],[1250,1000]]}],
"turntables": [{"id": "shed", "name": "Turntable", "track": "depot", "fans": [
  {"id": "stall", "name": "Stall", "tracks": 5, "towards": [700,500]},
  {"id": "open", "name": "Open track", "tracks": 2, "towards": [1300,300], "length": 440}]}]
```

- `track` is a spur that leads to it and to nothing else. It needs `points`, and **its last point is the middle of the turntable**. Let the spur leave
  in the direction in which trains run there, bend away from the main track, and run straight for the last 300 mm.
- `fans` are groups of tracks around the bridge. The middle of a group points `towards` a place on the table. Use one group for the stalls of the
  shed, and others for tracks in the open: coal, water, a workshop, engines on show.
- Its tracks lie on a grid of 12°, up to 30 with the spur. `apart: 2` leaves every second place free. Three to nine stalls look like a
  real depot. A full circle needs a table of its own size around it.
- The app numbers the tracks clockwise. The spur is 1. So the group `stall` becomes `stall 2`, `stall 3` and so on. The answer lists them
  with their angles. Use these ids for `others` in `update_project` and for scenery.
- `length` is from the pit to the buffer stop. The default of 365 mm holds any engine that fits the bridge, which is up to 291 mm or 25 m with its tender.

It needs room: the pit is 278 mm wide, and with stalls of the default length the depot reaches 500 mm from its middle. Behind the shed leave another 40 mm.
Keep other tracks 200 mm from the middle. Between the last turnout and the pit the spur should be 640 mm long, so that an engine that came out
can wait there. Inside a loop of 3.2 × 1.6 m there is room for five to seven stalls. `heights` on the spur lift the whole depot with it.

It is the Märklin C Track turntable with its add-on tracks, and the parts list counts both. Tell the owner two things: it can cost as much as
the rest of the track, and it works only with a digital controller. If that is too much, offer a plain engine shed on spurs.

The lowest rail lies 34 mm above the table top, 3 m in the scene. Land can go down to 3.4 m below the table top. So a river or
canyon under a level line has up to 6 m of depth without raising anything.

## Land for scenery

`board` sets the table's `width` and `depth`. Its `margins` keep land between the outermost track and the edge, in millimetres. Without
them there are only 85 mm, which is 7 m in the scene. Think of the place now, because scenery is built around the track:

- A platform with a station building beside the outer track: 230 mm on that side. Or put the building inside the loop.
- A platform between two tracks: 2.8 m wide between tracks side by side, and about 9 m between two loops 155 mm apart. The
  building then stands in front of the outer track.
- A mountain or a street behind the line: 200 to 300 mm at the back.
- A tunnel needs a stretch of line without turnouts, at the back or in a corner.

## Limits

- C Track has fixed curves: R1 360 mm, R2 437.5, R3 515, R4 579.3, R5 643.6, R9 1114.6. A loop is
  never narrower than about 850 mm. Long coaches look better with `curves: "medium"` or `"wide"`.
- Side by side tracks are 77.5 mm apart.
- An overpass needs 57 mm above the rail, or 65 mm with overhead wire. The app keeps to it.
- Crossings on one level are not supported. They become overpasses. Tell the owner if they drew one.
- At most nine places where tracks cross, and 24 tracks. Tracks around a turntable don't count. At most four turntables.

## Answers

An `error` means nothing was saved. Its text says what is in the way, and `at` where. Change the
drawing there and send it again: move the feature, shorten a siding, spread two turnouts, or give the
ramp more track. A `warning` is saved, but fix it if you can without leaving the drawing.

Always compare the returned picture with the drawing: the number of loops, what lies inside what,
the side each siding is on, where a turntable lies and which way its stalls point, and what passes over what. If it differs, change the design before you
show it. Three tries are normal. Use `try_track` for them, which saves nothing, and send the one you want with `propose_track`.

The board size is a limit, not a target. If the track does not fit, the app shrinks it. Say so.

## Examples

Station loop:

```json
{"title": "Station loop", "board": {"margins": {"front": 230, "back": 200}},
 "tracks": [
  {"id": "main", "name": "Main line", "kind": "loop", "points": [[0,0],[2400,0],[2400,1100],[0,1100]]},
  {"id": "p2", "name": "Platform 2", "kind": "siding", "beside": "main", "side": "inside", "near": [1200,1100]}],
 "places": [{"id": "station", "name": "Station", "kind": "station", "track": "main", "near": [1200,1100], "length": 700}]}
```

Double track with two crossovers:

```json
{"title": "Double track",
 "tracks": [
  {"id": "outer", "name": "Outer line", "kind": "loop", "points": [[0,0],[2900,0],[2900,1200],[0,1200]]},
  {"id": "inner", "name": "Inner line", "kind": "parallel", "beside": "outer", "side": "inside"}],
 "crossovers": [
  {"from": "outer", "to": "inner", "near": [900,0]},
  {"from": "inner", "to": "outer", "near": [2000,0]}]}
```

Figure eight, where the line passes over itself:

```json
{"title": "Figure eight",
 "tracks": [{"id": "main", "name": "Main line", "kind": "loop",
  "points": [[0,100],[500,0],[1000,0],[2200,1100],[2700,1100],[3200,900],[3200,200],[2700,0],[2200,0],[1000,1100],[500,1100],[0,900]]}]}
```

A mountain line that leaves the valley loop, climbs and comes back:

```json
{"title": "Mountain loop",
 "tracks": [
  {"id": "main", "name": "Valley line", "kind": "loop", "points": [[0,0],[3400,0],[3400,1800],[0,1800]]},
  {"id": "pass", "name": "Mountain line", "kind": "link", "from": "main", "near": [600,0], "to": "main", "end": [600,1800],
   "points": [[1500,500],[2700,500],[2700,1200],[1500,1350]]}],
 "places": [{"id": "station", "name": "Valley station", "kind": "station", "track": "main", "near": [2200,1800]}],
 "heights": [{"track": "pass", "near": [2700,850], "height": 70}]}
```

An engine depot inside a loop, with a roundhouse for five engines and two tracks in the open:

```json
{"title": "Engine depot",
 "tracks": [
  {"id": "main", "name": "Main line", "kind": "loop", "points": [[0,0],[3200,0],[3200,1650],[0,1650]]},
  {"id": "depot", "name": "Shed track", "kind": "spur", "from": "main", "near": [2500,1650], "points": [[1900,1350],[1250,1000]]}],
 "turntables": [{"id": "shed", "name": "Turntable", "track": "depot", "fans": [
  {"id": "stall", "name": "Stall", "tracks": 5, "towards": [700,500]},
  {"id": "open", "name": "Open track", "tracks": 2, "towards": [1300,300], "length": 440}]}]}
```

A shelf from end to end, with a passing loop:

```json
{"title": "Shelf line", "board": {"width": 3600},
 "tracks": [
  {"id": "main", "name": "Main line", "kind": "line", "points": [[0,0],[1600,0],[2400,300],[3500,300]]},
  {"id": "pass", "name": "Passing loop", "kind": "siding", "beside": "main", "side": "right", "near": [800,0], "length": 1100}]}
```
