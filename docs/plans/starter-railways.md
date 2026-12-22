# Starter railways · Track studies

[Back to the iteration proposal](README.md)

These are **centreline studies** for three independent track plans. Combine each with any location, era or compatible train. They let us budget space, count candidate pieces and design running tests. A track centreline excludes the width of the roadbed and the space swept by a turning coach. Physical fit, electrical operation and purchase quantities remain unverified.

![Each table is scaled separately. The dashed siding on the original is scenic. Gold paths give a choice of route.](starter-routes.png)

## 1 · Single Loop

[Preview Single Loop](http://127.0.0.1:5187/?layout=falkenried&track) or [run Falkenried](http://127.0.0.1:5187/?layout=falkenried&view=follow). At 1∶87 the [current railway](../../src/railway/line.ts) represents a table about 1,839 × 1,057 mm with a continuous oval of roughly 379.3 mm radius. The short siding behind the station is decorative. The original oval stays a continuous path in both views. A physical conversion would be a separate project with a visible comparison.

## 2 · High Crossing

[Preview the track](http://127.0.0.1:5187/?layout=bernina&track) · [Run Bernina Pass](http://127.0.0.1:5187/?layout=bernina&view=follow) · [Run the freight study](http://127.0.0.1:5187/tools/track-study/) · [Inspect the geometry and data model](high-crossing.md)

A 2,200 × 1,610 mm L-shaped table carries a climbing railway with two station roads, two terminating sidings and a viaduct. The proposed station crossover lets a train switch lines. At the X in the middle the high siding passes over the lower return route. Test how a selection distinguishes the two even though both use the same product number.

The main app and separate study share a nominal reconstruction, a proposed extra crossover and illustrative elevations. The fit notes preserve an unresolved closure gap and a difference between the reference drawing and its inventory. The diagram shows our proposed network.

## 3 · Twin Circuit

Two parallel circuits follow offset curves. The S-bends shift the right-hand return curves about 222 mm closer to the front of the table. A train can stay on one circuit or take both crossovers in sequence to return to its original track. For example, a clockwise train on the outer circuit can move to the inner line at the back and return to the outer line at the front. Show the next available change in the direction of travel.

- **Table** 2,800 × 1,400 mm. R2 and R3 radii differ by 77.5 mm. The outer centreline spans about 2,594.2 × 1,251.8 mm. Check the narrowest 74 mm centreline margin at the table edge.
- **Ends** Each end has six 24230 on the inside and six 24330 on the outside.
- **Long sides** Read left to right. At the rear, each track follows 24188 → S-bend → 24188 → 360 mm connection → 24188. At the front, swap the order of the connection and the S-bend. Both sides advance about 1,564.2 mm and shift towards the front by 221.8 mm.
- **S-bends** Each uses a 30° turn towards the front, a 24188 straight and a 30° turn back to the original heading. The outer rear track uses 24330 then 24230. Its neighbour uses 24230 then 24330. Reverse those assignments at the front. Check that adjacent cars clear each other and that long coaches can reverse through these bends.
- **Connections** Pair two 24611 facing opposite ways at the front, each with a 24172 to complete its straight run. Mirror this with two 24612 and two 24172 at the rear. Operate both switches of a crossover together. Test each through route and the alternating route in both directions.

## Smaller test case · Pine Junction

The original second proposal remains useful as a flat passing-loop test. It is not a fourth catalog entry.

The two switches let the whole train take either station track and rejoin the main line. Start with one train so we can test the choice of route before introducing other traffic.

- **Table** 2,400 × 1,200 mm. An R2 oval with a second station track 77.5 mm inside the front straight.
- **Ends** Six 24230 curves make each half-circle. Both straight runs span 1,284.9 mm.
- **Rear** Five 24188 and two 24172 straights.
- **Front, from left to right** 24611 → 24172 → three 24188 → 24172 → 24612. On the alternative path the same two switches lead through 24224 → three 24188 → 24224.
- **Fit to test** The outer centreline spans 2,159.9 × 875 mm. The parallel middle section is 564.9 mm long. The [current train](../../src/railway/catalog.ts) including its [coupling gaps](../../src/railway/line.ts) scales to about 490 mm. That leaves only 75 mm in total on the straight. Check where the tail clears the first switch and the nose stays clear of the second, including overhang and stopping margin. Use a short freight service first.

## Candidate pieces for the two flat designs

| Märklin H0 C Track | Published size | Pine Junction test | Twin Circuit |
| --- | --- | ---: | ---: |
| [24188 straight](https://www.marklin.com/products/details/article/24188) | 188.3 mm | 11 | 16 |
| [24172 straight](https://www.marklin.com/products/details/article/24172) | 171.7 mm | 4 | 4 |
| [24230 curve](https://www.marklin.com/products/details/article/24230) | R2, 437.5 mm, 30° | 12 | 16 |
| [24330 curve](https://www.marklin.com/products/details/article/24330) | R3, 515 mm, 30° | 0 | 16 |
| [24224 curve](https://www.marklin.com/products/details/article/24224) | R2, 437.5 mm, 24.3° | 2 | 0 |
| [24611 left turnout](https://www.marklin.com/products/details/article/24611) | 188.3 mm straight | 1 | 2 |
| [24612 right turnout](https://www.marklin.com/products/details/article/24612) | 188.3 mm straight | 1 | 2 |
| **Total track pieces** | | **31** | **56** |

**Why the geometry needs a test.** [Märklin’s connection diagrams](https://static.maerklin.de/damcontent/30/2e/302ec7d7d64afb232492c7b878381e661493729997.pdf#page=58) show a nominal 360 mm run and 77.5 mm offset. A pair of opposite 437.5 mm arcs calculated from the displayed 24.3° angle gives about 360.075 mm and 77.522 mm. Check the actual connector positions and directions against the manufacturer pattern. Retain the source and uncertainty of each dimension. Never stretch a piece to hide a gap.

## Checks before adding a track plan to the main app

1. **Keep saves separate.** A starter has an ID and version. Make a personal copy for edits. Import the [existing browser save](../../src/railway/layout.ts) into a Falkenried project without overwriting the original. Switch tables, reload and verify that train order, finishes, variants and placed scenery survive. Reset only the current copy.
2. **Use one track description.** Store physical pieces in model millimetres, their connectors and legal paths through switches. Convert once to the scene's full-size metres. Give each scene its own station and landscape anchored to named stretches. Keep the train-start and camera references stable across locations and periods. The track, placement checks, train, cab and route map must all use the same paths.
3. **Prove the movement.** Retain the path the train actually took until its last wheels clear the switch. Try changing route while a coach straddles it, stop, reverse and resume. Queue a new route for the next safe opportunity. Test turns, coupled gaps and long-coach overhang against both rails, adjacent structures and table edges. A newly added long wagon should trigger a fresh fit check.
4. **Preserve speed and detail.** Use small catalog previews and build only the active scene. Keep route solving out of the rendering loop. Compare first interaction time, memory after repeated table changes, moving frame times and close-up quality against [the existing review](../vertical-slice.md#performance-record). Verify the starter trains still run without an agent connection.
