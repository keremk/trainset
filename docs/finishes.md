# Finishing a miniature

**Paint, weathering and seasons · 30 December 2026**

Try [the tank engine](http://127.0.0.1:5187/?model=engine), [the village house](http://127.0.0.1:5187/?model=house), or [the Visitor](http://127.0.0.1:5187/?model=visitor) after starting `pnpm dev`. These links open the editor directly. You can also browse all 24 entries in the portable file.

![A tank wagon on the paint bench with the story Forgotten at 65 years: pale paint, running rust and its layers below the age.](images/finish-editor.webp)

## Start with the part you want to change

The first inspector repainted one family of shades on each model. That was a useful way to keep the brass, glass and printed numbers intact on a locomotive. It left the house with just one wall color. The editor now exposes three or four groups on each miniature. The group boundaries follow things a model maker might paint separately.

1. Click or tap a part, or choose its name in **Parts**. Double-click or double-tap to zoom and turn around that detail. Shift-drag or use two fingers to pan. Home resets the view.
2. Pick a swatch, open the palette, or enter a three- or six-digit hex color. The first swatch restores the original color of that part. **Auto** keeps its original sheen. Try **Matte** on walls and fabric, **Satin** on painted boards, or **Gloss** on a polished locomotive.
3. **Presets** shows three previews of the actual model. Each preset is one undoable edit. You can adjust any part afterward. Presets keep vehicle numbers and skin tones.
4. Say what happened to it. A **story** such as **Forgotten** puts several layers of weather on the model, and **Age** says how long ago that was. The layers and their amounts stand below. [More on layers](#stories-age-and-layers).
5. Toggle **Show original** and **Show edits** at the same camera angle. **Reset all** restores the factory colors, lettering and finish. You can undo it. **Save as variant** keeps a reusable model in **My creations**, for all layouts. **Apply** changes the selected copy on the table.

| Model | Independent controls on an example | Presets | Stories |
| --- | --- | --- | --- |
| Locomotives | Tank engine body, roof, running gear, brass | Exhibition blue, Branch service, Freight duty | Daily service, Dirt road, Forgotten, By the sea |
| Wagons | Tank, bands, ironwork, walkway | Ivory and pine, Oxide red, Siding blue | Daily service, Dirt road, Forgotten, By the sea |
| Buildings | Walls, roof, woodwork, shutters | Terracotta, Alpine blue, Woodland | Lived in, By the tracks, Abandoned, Forest edge |
| People | Coat, trousers or skirt, hat, skin tone | Sunday best, Railway green, Working blues | Working day, Old coat |

### Stories, age and layers

![The same tank wagon, Forgotten at 0, 35, 65 and 100.](images/ages.webp)

Weather comes in layers that lie on top of each other: Fading, Chips, Rust, Rain, Damp, Moss, Soot, Dust, Mud and Oil. A [story](../src/railway/stories.ts) knows which of them belong together and when each begins. In a siding the paint goes pale first, then rain marks and chips appear, rust runs down from them, and moss comes last. So one slider is enough for most models.

- Click a layer to change it alone, or **Add a layer** for another one. Those that you set by hand stay when you move the age.
- Chips show what is below the paint: metal, wood, or the bricks of a house with plaster. Rust starts there and spares the timber load and wooden siding. The printed number stays legible.
- **New stains** gives the same layers another pattern. Every copy on the table has its own already.
- **Weather** also reaches the rest of the train, the street or everything of that kind. The others get the same story and never quite the same age. A house next to a forgotten wagon becomes an abandoned house. Their paint stays.

Finishes that were saved before there were layers look as they did. They become layers when you change their weather.

### Try a different building finish

![The previous and updated house above, Alpine blue and Woodland below.](images/house-finishes.webp)

The upper row compares the previous house and the new factory finish. Look for side windows, curtains, timber braces, the tiled roof and its ridge. The lower row shows **Alpine blue** and **Woodland**. Try the latter, then reduce **Moss** to 15% for a lightly aged roof. Some other structures use different groups, such as the spire on the chapel or stone on the water tower.

### Compare the people at one scale

![The original Visitor in profile, the revised pose at the same angle and the new three-quarter view.](images/visitor.webp)

The original Visitor on the left had his free hand behind his elbow. The middle image shows the new forward bend, a narrower shoulder and a sleeve that follows the whole arm. The right view shows the cane in his right hand and the other hand resting just in front of his left thigh.

On the [local review page](http://127.0.0.1:5187/tools/figures.html), switch between **Waiting**, **With luggage** and **Station staff**. Drag horizontally, choose a fixed view or rotate all three together. Choose **Side** to check which way an elbow bends. **Edit** opens a model on the paint bench and **Place** takes it in the hand over the layout.

![The Visitor, Commuter, Traveler, Passenger, Porter, Stationmaster and Attendant in the model inspector.](images/figures.webp)

The seven static figures include a stationmaster checking his watch, a commuter reading the local paper and an attendant carrying a lantern. Their clothes and accessories stay attached as you move or rotate them. Skin can be recolored. It is protected from weathering and has no gloss control.

### Check the collar in profile

Open [With luggage at 65°](http://127.0.0.1:5187/tools/figures.html?set=luggage&angle=-65). The Passenger on the left below shows the earlier shirt front. It projected beyond his chest, with the tie knot sitting low and forward. On the right, the collar folds over the shirt, the knot sits between the collar points and the tie follows the curve of the chest.

![Passenger at the same angle before and after fitting the collar and tie.](images/neckline.webp)

Choose **Side** to see [the change in profile](images/neckline-side.webp). Drag past the shoulder to check the band around the neck. The editor, catalog and layout all use the same fitted figures.

### Check a figure looking down

Open the [Commuter reading his newspaper](http://127.0.0.1:5187/tools/figures.html?set=waiting&angle=90) or the [Stationmaster checking his watch](http://127.0.0.1:5187/tools/figures.html?set=staff&angle=90). Each stands in the middle of the group. Turn the figures slowly past the shoulder and follow the outline from the collar to the hairline.

![Commuter and Stationmaster in profile. The ledge behind each head on the left is gone on the right.](images/neck-fit.webp)

In the left column the neck stayed upright as the head tipped forward, exposing a flat edge. On the right, the neck and head share a continuous surface. Its base stays inside the shirt and its upper end curves into the jaw and the back of the head. Both views use the same head angles.

## The season of the table

![Falkenried in autumn, in the snow and after rain, and Bernina Pass without its snow.](images/seasons.jpg)

The season is one choice for the whole table, in the bar of Build: **Dry**, **Autumn**, **Snow** or **Just rained**. It isn't a layer of a model, so a wagon keeps its rust when the snow goes. It's an edit like any other: it can be undone, makes your own copy of a starter, and goes along when you export the layout.

| | Trees and ground | Models |
| --- | --- | --- |
| Autumn | Leaf trees turn, larches too. Turf turns to straw, flowers go. | Fallen leaves on roofs, platforms and sleepers |
| Snow | Leaf trees are bare, firs are white, water carries floes of ice. | Snow on everything that faces the sky. Trains keep the rails free. |
| Just rained | Paths have puddles, turf doesn't. | Dark, glossy roofs and wet platforms |

Nothing lies below a bridge, in a tunnel or under the roof of a platform. Bernina Pass and Christmas in Lapland were built in the snow. There **Dry** brings out the ground below it. The ski run and the ice rink stay. The paint bench, the models in front and the catalog are indoors and always dry.

Add `season=autumn`, `snow`, `wet` or `dry` to an address to look at a layout that way, for example [Kyoto in autumn](http://127.0.0.1:5187/?layout=kyoto&season=autumn).

[season.ts](../src/render/season.ts) explains how it's drawn, and the [architecture notes](architecture.md#seasons) what it costs.

## Motion and performance

The inspector and distant layout now use depth information to reuse matching pixels during a turn. Newly revealed surfaces and the area around a moving train use the current frame. The camera also adapts its near clipping distance so overlapping details are less likely to compete for the same depth. See the [rendering notes](architecture.md#reducing-shimmer-during-a-turn).

The tests use the previous portable build at `3bab90f` as a baseline. To repeat them, keep the previous portable file at `.local/finishes/before.html` before rebuilding the project. Run the two comparisons separately on the same display.

```sh
pnpm check:orbit --before .local/finishes/before.html --views tank,engine,master,cottage,house,layout,far --timing --shots
pnpm check:landscape --before .local/finishes/before.html --passes 2 --views follow,cab,layout
```

### What the turn test measures

In Chrome 159 on an Apple M2, the test recorded the center of the WebGL canvas while the editor turned a model or the camera orbited a running train. It skipped six frames, then sampled twenty at a fixed time step. A pixel counts as a jump if its brightness differs by more than 12 on a 0–255 scale from the average of its immediate neighbors in time. Counts below are per million pixel comparisons. A real edge crossing a pixel can trigger the same test. Changes to the models themselves affect the results too, especially on the people and houses.

| View | Previous | Updated | Fewer jumps during a turn | Fewer during a very slow turn |
| --- | ---: | ---: | ---: | ---: |
| Tank wagon | 40,772 | 19,813 | 51% | 91% |
| Tank engine | 60,320 | 28,448 | 53% | 95% |
| Stationmaster | 953 | 499 | 48% | 71% |
| Cottage | 9,574 | 2,307 | 76% | 94% |
| Village house | 11,067 | 4,085 | 63% | 92% |
| Running layout | 134,169 | 62,631 | 53% | 97% |
| Zoomed farther out | 38,117 | 6,488 | 83% | 99% |

A regular editor turn uses the built-in Rotate speed at 16.67 ms per frame. The layout camera moves one CSS pixel per frame. The slow passes use 0.45 ms and 0.035 CSS pixels respectively. The inspector canvas was 1200 × 751 and the layout canvas was 1600 × 1050 in both builds.

The strongest smoothing softened the engine's running number and brass lining in motion. Comparing the moving cab with a settled eight-sample still at the same angle showed that the lighter inspector filter kept edge contrast closer to the still image. The full-table camera keeps the stronger smoothing. Some fine edges can still shimmer in motion.

### Frame rate and loading

The timing pass runs separately from image capture. It skips 30 frames and times the following 300 using the browser's real clock. Both builds reached 60 fps in all seven views. The 95th percentile frame interval was 16.7–16.8 ms. The display caps these tests at 60 fps, so they cannot show how much graphics capacity is left. Slower phones still need hardware testing.

For the lap test the train ran at 60 km/h, with a 1600 × 1000 render target. Each build completed two circuits in each of Follow, Cab and Layout. The test alternated which build went first. All twelve laps reached 60 fps, with 95th percentile frame times at or below 16.8 ms. A separate lap with nine extra buildings and nine extra figures also reached 60 fps. The builder test ran a six-vehicle train at 60 fps at 1817 × 1293.

There is a loading cost. Median time from opening the local portable file to submitting the first scene rose from **803 ms to 863 ms** across six starts per build. The individual results ranged from 772 to 891 ms before and 851 to 953 ms after. This measurement excludes the network and ends before the browser presents the image. Generating the shared tile profile once and reusing identical bevels within a model reduced repeated work at startup.

The portable file grew from 878 to 931 kB with the editor changes, then to 934 kB with the fitted clothing and 935 kB with the continuous neck. The corresponding compressed sizes are 261, 282, 283 and 284 kB. The normal static site totals about 285 kB compressed across its HTML, CSS and JavaScript. The new assets still use Three.js as the only runtime package. The comparison page and these screenshots stay outside the deployed bundle.

### Cost of the fitted collars

The clothing fits to the chest once when each figure is built. The changes added 619 triangles per person, including the closed underside of the chin. They use the existing materials and add no draw calls. A separate comparison of the two figure builds on the same M2 measured the following.

- All seven people turned at 60 fps in the editor before and after the change. The 95th percentile frame interval stayed at or below 16.8 ms. The brightness jump count fell slightly on six figures and rose by 0.3% on the Commuter at normal speed.
- A full lap with nine extra people and nine extra buildings ran at 60 fps at 1600 × 1000. The 95th percentile frame interval was 16.7 ms.
- Across six alternating local starts per build, the median time to submit the first frame was 820 ms before and 833 ms after. The ranges overlapped substantially at 791–898 ms and 800–875 ms, so the difference is too small to separate from run-to-run variation here.

### Cost of the continuous neck

The neck is shaped once when building the head. Compared with the fitted-collar version, each figure gained 608 triangles and 290 vertices. The neck uses the existing portrait material and adds no draw calls. The compressed portable file grew by 470 bytes.

All seven figures still turned at 60 fps on the M2. The 95th percentile frame interval was at most 16.8 ms. At normal speed the brightness jump counts changed by less than 0.5% for every figure. The lap with nine extra figures and nine extra buildings held 60 fps at 1600 × 1000.

Across six alternating local starts per build the median time to submit the first frame was 837 ms before and 831 ms after. The ranges overlapped at 797–840 ms and 812–851 ms, so the results show no clear change in startup time.
