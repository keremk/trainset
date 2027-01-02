# Colors, light, views, train and suggestions

Send these with `update_project`. The page's bar, buttons, panels and start page take them on.

## Colors

`bar` runs across the top of the page and `accent` marks the main buttons. Take both from the place:
the paint of its trains, its roofs, its season. Pick a strong, fairly dark `bar`. The app adjusts text and
panels until they are easy to read. `panel` sets the dark color of the panels, and `backdrop` the room
behind the table. Avoid a pastel bar, two similar hues, and the red and black of the Bernina layout or
the green of Falkenried unless the place calls for them.

## Light

`from` is where the sun stands: 0 behind the table, 90 to its right, 180 in front, 270 to its left.
From 100 to 150 or 210 to 260 gives long, readable shadows. `height` 25 to 35 is a low winter or evening
sun, 45 to 60 a summer day. `day` and `evening` each take `sun`, `sky`, `bounce` and `haze` colors with
`strength`, `mist` and `brightness`. Leave out what you don't want to change. Good starts:

- Spring: sun #ffe9d2, sky #cfe0ff, bounce #d8c8b4, haze #dfe3ea, mist 0.15
- Snow: sun #ffe6cd, sky #afceff, bounce #cdd1da, haze #b5c9e0, mist 0.12
- Hot south: sun #fff0cf, strength 1.15, sky #bcdcff, bounce #d9b98a, haze #e6dcc6
- Rain or fog: sun #dfe6ee, strength 0.6, sky #c4d2de, haze #aebcc6, mist 0.5

## Train

`train` lists vehicles from front to back. Use ids from the topic `models`, or `made/<name>` for a vehicle that
you write yourself. Vehicles of your own can be written only after the owner has agreed to the track. Until then send the closest ones the app has,
and describe the real ones in `suggestions`. The whole train must be shorter than the "Longest train" fact. It looks best when it also fits
the platform and covers no more than a third of its loop. A 17 m coach is about 200 mm on the table.

`others` sets the trains on loops that the first train can't reach. Without it they get the same train, running the other way round.

It also puts engines around a turntable: `{"track": "stall 4", "train": ["shunter"], "backwards": true}`. `track` is one of the ids that the track's answer lists. One engine with its
tender fits, up to 25 m. `backwards: true` lets it look out to the bridge. Give two thirds of the stalls an engine of this place and time, and leave one or two empty, so that
the owner can bring others in. Vary them, and write one or two of your own with `made/<name>`. Without `others` a single engine stands there.

Set `ambience` to `meadow`, `alpine`, `river`, `prairie` or `none`. Every app can use the built-in recordings.
See [sounds](sounds.md) if the owner wants a new recording.

## Views

Three to six named views. `look` is the point in the middle of the picture and `from` is the camera,
both in scene metres. Stand low and close: 2 to 6 m above the ground and 15 to 45 m away. A picture from
eye height looks like a real place, one from high above looks like a toy. Put a building or tree at the
edge of the view for depth. The camera stays half a metre above the land under it, and may look up at a tower.
Give a turntable a view of its own: from above the approach track, 25 m high and 40 m away, into the stalls.
`look` is also where the picture is sharpest, so put it on the main thing and not on empty ground behind it. `blur`, from 0 to 1, sets how
soft everything nearer and farther gets, 0.4 by default. Check every view with `look`.

For a moving subject, use its unique `travel` or `walk` tag from `check_scenery` as `follow`.
For example, include this entry in the `views` of `update_project` to follow the gull in the motion guide.

```json
{ "id": "patrol", "name": "Over the water", "follow": "gull", "from": [-3, 1.8, 3], "look": [0, 0, 0.2], "angle": 42, "blur": 0.25 }
```

In this view the offsets use +z forward and +y up, measured from the moving subject. A negative z in `from`
puts the camera behind it. The view id is the one to send to `look`. Try several moments to see a turn.

## Suggestions

What you plan to build, for the owner to see beside the track: the engine and cars, 3 to 6 buildings,
the people and the scenery. Use names a person would say, such as "Machiya townhouse". Add `model` when
the app already has it. Give an `article` number only for a real product that you are sure of, and
never invent one.
