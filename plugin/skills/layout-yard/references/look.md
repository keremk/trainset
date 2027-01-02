# Judge your pictures

`check_scenery` finds errors. Only `look` tells you whether the place is worth visiting. Take pictures from the first
build on, and again after each change. Ten to twenty pictures for a layout are normal.

## Every round

1. `table`: does the whole read as one place? Is there a clear main feature, and calm areas around it?
2. `follow`: this is what the owner sees most. Is the train clear of trees and walls? What is in the first 20 metres? Then `cab`: do you see the track ahead?
3. The view of each station, where the train stands at the platform. `train` parks it at a place in any other picture. Then each named view, and two cameras of your own at eye height, about 2 m above the ground, beside the station and beside
   the main feature.
4. A close look at every model you wrote, with `model`. It shows the front and the back by day. Add `from` and `look`, in the model's
   own metres, for a detail such as a door or a roof edge.
   A turntable is a view, too: use its id. Check that the shed belongs to this place, and that engines stand in it.
5. The best view with `evening: true`.
6. What moves: a sheet with `moments: 4` or more for each thing that moves, with `train: 'here'` where it notices the train. The topic `motion` says how.
   Follow a tagged path with a named view. Use short intervals in a bend and longer ones to see the return trip.

Say what is wrong before you say what is good. Fix the worst thing first, then look again.

## What to look for

| in the picture | do this |
|---|---|
| A building looks like a box with a roof | Add depth: posts, sills, eaves with rafters, a plinth, steps, a chimney, gutters, a sign, things leaning on the wall. |
| A large surface in one flat color | Give it a `dress`, a textured finish, or more variation in `color`. |
| Buildings float or sink | Put their plot in `level`. |
| Trees stand in an even grid, or all alike | Raise and lower the chance in `where` with `kit.noise`, mix kinds and heights, leave clearings. |
| The town is a row of the same house | Vary color, turn, gap and model. Write three kinds, not one. |
| Bare strip along the track | Grass, ballast color, signs, cable troughs, a fence, bushes that stay low. |
| The hill looks like a smooth dome | Add smaller noise on top, rock on steep parts, a ledge or a gully. |
| The river looks like a road | Give it a bed below y, uneven banks, rocks, reeds, and a bend. |
| Empty platform | People in groups of one to three, benches, lamps, a clock, the name of the station, luggage. |
| Everything is equally bright and saturated | Lower the saturation of the land, keep strong color for the train and one or two accents. |
| It could be anywhere | Add what only this place has: its roofs, trees, signs, fields, fences, vehicles and light. |
| A colored evening light turns the colors muddy | Keep `sun` and `sky` of the evening pale. Pink blossom under a strong blue light looks purple. |
| Nothing differs between two moments | Only the train lives. Add motion from the topic `motion`, near the train first. |
| A motion looks like a machine | Make it slower and smaller, use `sway` and not `swing`, and give neighbors another `start`. |
| A fast turn looks jerky | Read the sharp turns in `check_scenery`. Round the bends, sample more points and check the loop join. |
| A model looks like a box at eye height | Check the outline, then the openings. Recess glass, overlap eaves, break up a flat side with rails or springs, and give faces and hands a pose. |
| A wheel slides | Check its radius, circumference (`stride`), direction and contact height. Check again in reverse and while stopped. |
| Evening is dark | Lamps along platform and streets, `glass` or `curtains` windows, `kit.glow` lanterns. |

## Numbers

The check reports draw calls, triangles, memory and the busiest parts of the scene. These measurements help diagnose
slowdowns. Keep the detail the owner asked for. The browser adjusts rendering during playback and the owner can
choose Smoother or More detail in Controls. Optimize expensive parts if motion suffers or the owner asks.

| costs | about |
|---|---|
| a placed model | copies can share a draw call per finish, often 8 to 20 for a building. Triangles count for every visible copy |
| `kit.repeat` | one draw call for each finish, or more when its copies are spread over the table |
| `b.ball` | 170 triangles. A `b.stone` has 20 and is enough for anything smaller than a hand |
| `b.box` | 12 triangles, `b.round` many times more |

To save draw calls, share finishes and materials between the parts of a model, and draw a row of houses that never change as one
model. The owner can then move or repaint the row only as a whole. To save triangles, give small things fewer sides.

Compare `check_scenery` before and after the detail pass. Keep draw calls, triangles, memory and build time alongside the
same close view. Share one material for repeated wood, canvas or paint. Paint small marks on a shared texture. Reuse geometry
for a whole row of wheels. Keep large terrain callbacks cheap by checking distance only to features nearby.
For a crowd, improve the shared head, hands and stance first. Check one figure from both sides in `look`, then the group.

You are done when a stranger can name the place and the season from one picture at eye height, no picture from the list above shows
a fault, and the check returns no problems.
