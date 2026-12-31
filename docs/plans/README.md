# Layout Yard · Three track plans, any place and era

**Iteration proposal · Revised 21 December 2026**

A first visit should put a running train within one tap. Someone who already has an idea can describe it in their own words. Once the railway appears, pointing at a particular stretch should make “change this part” precise. Leave part selection, snapping and closing gaps to the software.

**Current state.** Six starter projects are playable in the local [layout chooser](http://127.0.0.1:5187/?layouts). Falkenried uses Single Loop. [Bernina Pass](../bernina.md) pairs High Crossing with the modern Swiss Alps. Christmas in Lapland, Kyoto in Spring, Montana Steam, 1905 and Falkenried 1945 were designed with the [tools for AI apps](../ai-layouts.md). They share the track preview and builder. Each has a separate browser save. Twin Circuit and the place and era selector remain proposed. External agents and sketch input now work through the [connector for AI apps](../ai-layouts.md). See the [track studies](starter-railways.md) for what has been checked.

![Single Loop, High Crossing with two levels and terminating sidings, and Twin Circuit with connected return routes](starter-routes.png)

## First milestone · Three playable track plans

**Keep the second plan ambitious.** The earlier Pine Junction oval would test one passing loop. The diagram of a raised railway with two sidings exposed questions that a flat oval would miss. Use High Crossing to answer them early. Keep the simpler oval as a small engineering test.

| Iteration | What someone can do | What success looks like |
| --- | --- | --- |
| 1A · High Crossing study · playable | Try a high siding, a lower line, a station route, a passing loop and a crossover. Pick the upper or lower track where they overlap. | The entire train follows its route, climbs, stops and reverses. A visual overlap never creates an unintended junction. [Findings and open questions](high-crossing.md) |
| 1B · First two catalog entries · playable | Open Single Loop or High Crossing, try the train and save an independent copy. | A saved Falkenried scene survives switching, resetting and reloading the other table. The main app can reuse the study's track data with its normal train editor, cab and cameras. |
| 1C · Twin Circuit | Follow either of two circuits or take the connections between them. | A train can change circuits and return by a different path in either direction. No need for multiple moving trains yet. |
| 1D · Replay a track elsewhere | Choose the same plan in any place and any era. Try modern Japan, the US in the 1880s and present-day Europe on High Crossing. | The saved track stays identical through all changes. The train, buildings and atmosphere change. Missing artwork or incompatible vehicles are explained separately. |

In 1B, [starter projects](../../src/railway/projects.ts) hold place, era, service, track reference and save key. The catalog offers **Preview track** and **Run scene**. Editing creates a local save on the first committed change. The two landscape builders currently know the geometry of their particular railway. In 1D, expose the independent choices, generate landscape features from named track anchors and support multiple personal copies. The [Swiss example](../bernina.md) gives us the first set of winter assets to reuse.

## Any combination should be possible

A track plan carries no default country, date, service or vehicle. A **project** combines independent choices.

| Choice | Owns |
| --- | --- |
| Track plan and revision | Table outline, track system, physical pieces, connections, allowed paths, slopes, rail heights and clearance volumes |
| Location | Region, language, landscape, station names, local architecture and signs |
| Era | Date or period, suggested stock, clothing, vehicles, signals and building finishes |
| Service | Train composition, selected route, direction, stops and operating rules |
| Scene | Terrain around the track, bridges and portals fitted to the required space, building placements, figures and personal edits |

Keep the suggested combinations as examples, never as filters. Falkenried is a saved scene on Single Loop. The goal is to let a Japanese commuter service, a US timber freight and a European heritage train run on **any** of the plans. Place and time are independent of each other too. A missing model can use a clearly labelled substitute. A vehicle that requires a larger radius or greater headroom gets a fit warning and a compatible suggestion. Preserve the track and let the user review changes to their own scenery and rolling stock.

A useful acceptance test is to record the plan revision, piece IDs, positions, paths and elevations, apply several changes of place and era including an unusual pairing, then compare them byte for byte. A change to the railway itself should need its own preview and approval.

## After the catalog

| Iteration | Experience | First proof |
| --- | --- | --- |
| 2 · Ask for a change | Type directly on the start screen or point at track in 3D and type. Show the selected stretch and a before/after preview. | “Give me a modern Japanese commuter line” combines a matching route, setting and service. “Add a freight siding here and keep the depot” changes just one selected stretch of High Crossing. One Undo restores it. |
| 3 · Connect an agent | Use the same actions from Codex or Claude through the Model Context Protocol (MCP). Keep the in-app conversation available independently. | A connected agent can read an intentionally shared selection, propose a change and send it back for review. A stale proposal cannot overwrite newer work. |
| 4 · Design a new railway | Describe the table, intended train and journey. See one or two runnable alternatives, with the differences explained. | Build a new, flat plan from supported pieces. When a request cannot fit, explain the smallest useful compromise. |
| 5 · Generate advanced track | Reuse the elevation and crossing checks from 1A to plan a new overpass. Add a scissors crossover as a separate capability. | Verify the actual paths and conflicts through a scissors. Show the height profile and measured clearance for an overpass. |
| 6 · Bring a sketch or photo | Jot down a loop and a branch, or bring a photo. Let the planner choose real pieces and fitting curves. | Confirm scale and ambiguous crossings, then compare the fitted route to the original sketch and run it. |

The [conversation and planning notes](conversation.md) describe the first edit, the connection to external agents and how to handle impossible requests. The shared rule is simple. **The agent interprets the request, Layout Yard checks whether it works, and the user decides whether to keep it.**
