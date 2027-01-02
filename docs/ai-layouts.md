# Designing a layout with an AI app

Someone draws a track on paper, tells Claude, ChatGPT or Codex where and when it should be, and gets a finished layout in Layout Yard. This page explains how the pieces work together and where to change them. The [track guide](../plugin/skills/layout-yard/references/track.md), [scenery guide](../plugin/skills/layout-yard/references/scenery.md) and [kit reference](../plugin/skills/layout-yard/references/kit.md) are written for the AI model. So is the [motion guide](../plugin/skills/layout-yard/references/motion.md), about everything that moves.

## From a drawing to a landscape

1. The owner says what to build on [the start page](../src/start/design.ts) and carries on in their AI app, which opens with that request filled in. An app that isn't connected yet is connected on the way, once. The browser [remembers](../src/project/connected.ts) which apps are.
2. The model opens a project, gives the owner a link and asks a few questions: how large the table is, and what else the drawing leaves open. The owner's page connects to that project and stays connected.
3. The model reads the drawing and sends lines, stations and bridges in millimetres. The [solver](../src/track/design.ts) turns them into Märklin C Track pieces that close, adds ramps for overpasses and explains what doesn't fit. The model gets a picture of the result to compare with the drawing.
4. The owner sees the track in the conversation, and in Layout Yard on a wooden table with suggested trains, buildings and people. They answer in the conversation. A yes there starts the scenery, and the app has no button for it.
5. The model writes scenery code: the land, its own buildings, people and vehicles, lamps and planting. The owner's page builds it and sends back a check and pictures, so the model can correct what it sees.
6. The finished layout opens in Play, Build and Plan like the starters. The owner can move and repaint everything, and the [parts list](../src/parts) in Plan shows what to order and what it costs.

```text
AI app ── MCP ──→ connector ←── WebSocket ──→ the owner's page
                 (draft, limits)               solver · renderer · browser storage
                                                     │ scenery files
                                                     ▼
                                               the box: a worker without
                                               network, storage or page
```

## One format for every layout

A [project](../src/project/format.ts) holds the track, setting, colors, cameras, light and opening train as plain data. The six starters use it too. A [draft](../src/project/draft.ts) is a project in the making. It keeps what the model asked for, and `compose()` works out the rest: positions, gaps, counts, contrast and camera limits. A design tool therefore can't send a track that doesn't close or text nobody can read.

| Layer | Contents | Who decides |
| --- | --- | --- |
| Design | Lines, places and heights in millimetres | The model, from the drawing |
| Piece plan | Catalog pieces, joints, turnouts, routes | The solver |
| Setting | Era, place, five colors, light, trains, views and ambience | The model, within limits |
| Scenery files | `landscape.js`, `models/*.js`, `shared/*.js` | The model |
| Optional recordings | MP3 clips for the landscape, engine, wheels and horn | The model, with the owner's agreement |
| Layout | Train, moved and repainted copies | The owner, in Build |

The browser keeps drafts in [IndexedDB](../src/project/store.ts). The start page labels them **My layout**, with **Export layout** and **Delete** beside it.

**Export layout** saves [one zip](../src/project/transfer.ts) with a `.layout.json` file in it. The file holds the latest draft with its track, scenery code and recordings, the owner's arrangement with the baseline it was made from, and the start page pictures. If the latest scenery doesn't work, the last scenery that worked on the same approved track goes along. The connection key, comparison drawing and graphics preference stay in the browser. A copy of a starter exports the same way. Its file names the starter and holds its track, land and trains, while the models come from the catalog. **Import a layout** takes the zip, or the file inside it, because Safari unpacks downloads. Each import gets a fresh local ID, so opening the original chat link leaves it alone.

Painted models added to a layout travel with it. Their finishes appear in **Build** on the imported layout and stay out of the receiving browser’s **My creations**. The first exports carried that paint with the train. Some later exports included only a number from the original browser’s catalog. Those numbers have no meaning on another device, so the game keeps the paint on the placed models and skips any shortcut it can’t restore.

Paint options can change independently of the layout format. [The finish reader](../src/railway/finish.ts) displays the settings it understands. For example, a wagon with an unfamiliar weathering effect keeps its body color and trim. Moving or turning it preserves the original finish for the next export. Repainting it replaces that finish. When changing how an effect works, translate older settings in the finish reader so players can still use their trains.

The importer checks that the track opens before saving. A bad picture, an unusable starting table or a damaged record of earlier scenery can be left out. A ZIP with several layouts asks the player to choose the file they want after unzipping. If the browser runs out of space, the player can retry with the same file.

The browser compresses the data with `CompressionStream`, and [zip.ts](../src/project/zip.ts) writes the zip format around it, so no library or server is involved. Chrome and Edge ask for a folder with [`showSaveFilePicker`](https://developer.mozilla.org/en-US/docs/Web/API/Window/showSaveFilePicker), starting in Downloads. Safari and Firefox have no such dialog for a page, so the zip goes to their usual download folder.

The browser keeps the last scenery that reached a frame on the same track. A broken draft stays available for repair while the player sees that previous scenery. Bare tables and failed previews cannot overwrite the [owner's edits](../src/made/reconcile.ts) or their baseline. Deleting a layout removes both, closes its other local tabs and leaves the online draft to expire.

A loop that the main train can't reach gets a train of its own. The owner can [change all trains and add more](builder.md#assemble-trains). Engines can stand anywhere in the list of a train. One at the back faces back and pushes.

Christmas in Lapland, Kyoto in Spring, Montana Steam, 1905 and Falkenried 1945 are starters that Claude designed through the connector. Each has a project ([Lapland](../src/project/lapland.ts), [Kyoto](../src/project/kyoto.ts), [Montana](../src/project/montana.ts), [Falkenried 1945](../src/project/falkenried-1945.ts)), which is the finished draft as plain data, and files ([Lapland](../src/lapland), [Kyoto](../src/kyoto), [Montana](../src/montana), [Falkenried 1945](../src/falkenried-1945)), which are the scenery code that the box builds when someone opens it. They load only then. To turn another draft into a starter, export it and run [the import](../tools/starter.mjs), which writes both. Then list the project in [projects.ts](../src/railway/projects.ts), which also sets the order on the start page, reserve its name in `draft.ts`, set the crop of its window in `start.ts`, add its models to the catalog with `pnpm catalog <id>`, choose the scene of its clip in [start-media.mjs](../tools/start-media.mjs) and make its pictures. The tests and `pnpm check:starters` name whatever is missing.

### Turntables

A design can end a spur at a turntable, with groups of tracks that fan out from it. The [solver](../src/track/design.ts) puts the pivot near the last point of the spur, fits the tracks to its 12-degree grid and numbers them clockwise, so that `stall 4` in the design, 4 on the dial and the 4 over the door are the same track. It reports a pit without room, stalls that run into other tracks and an approach that is too short for an engine to wait on. `others` in the setting puts engines in the stalls. Without it one engine stands there.

The guides for AI apps say that a turntable is never a model, and list the styles of `kit.roundhouse`. `pnpm check:made` builds the example of the guide with all six roofs and looks for anything in the way of trains.

### Adding a track system or scale

Piece geometry is in [parts.ts](../src/track/parts.ts), prices and pack sizes in [shopping.ts](../src/track/shopping.ts). The plan names its system, currently always `maerklin-c`. A second system needs its own straights, curves and turnouts there, a choice in the design and a review of the solver's clearances, which use H0 dimensions. The prices are Märklin's list prices with the date they were read. They age, so the parts list shows that date.

## Sound effects

All AI apps can choose a background with `update_project` and give a custom locomotive an `info.sound` from the [library](../src/sound/media). Old layouts get meadow sounds and an engine voice automatically. Choose `none` for a quiet background. For a new recording, Codex can use the Sound plugin when available. Claude and Claude Code may only have the built-in options. A layout works without any audio service.

After `start_scenery`, the [sounds guide](../plugin/skills/layout-yard/references/sounds.md) and its file helper explain how to attach an MP3 with `write_sound`. The four optional slots are `ambience`, `engine`, `wheels` and `horn`. Each holds up to 420 kB. The browser checks that a loop is between 0.1 and 30 seconds or a signal between 0.1 and 6 seconds. If decoding or playback validation fails, it uses the built-in sound. Changing the lead locomotive in Build gives it its own engine and signal.

The connector keeps the clips with its temporary draft. It sends a separate list of sound revisions and only the missing bytes. `get_status` lists the filenames, and `detail` for a filename lists its earlier revisions. A recording never goes through the scenery worker. An open Run page picks up a new clip without rebuilding the landscape.

The browser stores `draft.sounds` as base64 MP3 data in the same IndexedDB record as the rendered pictures. Each save merges just the changed fields, so a late picture cannot replace a new sound. The recordings stay available after the link expires. Exporting the layout includes the recordings, and deleting the local layout removes its copy. Clearing this site's browser data also clears the local copy, so export it before switching devices.

When a layout becomes a starter, [the import](../tools/starter.mjs) writes attached MP3s to `src/sound/media/<id>-<slot>.mp3`. They ship as cacheable assets online and are embedded in the portable file.

## How scenery code runs

Scenery is real code, since that is what gives the built-in layouts their detail. It comes from outside, so it never runs in the page.

- [The box](../public/box.html) is an iframe with an address of its own that nobody else shares. Its [headers](../public/_headers) allow no network at all. The code runs in a [worker](../src/box/worker.ts) inside it, without a page, storage or the site's address.
- It uses [the kit](../src/box/kit.ts), which wraps the same batches, finishes, leaves and grass as the starters. Its own materials change a standard one at [fixed places](../src/box/dress.ts), so the app's light, shadows and evening keep working.
- Only [plain data](../src/box/wire.ts) comes back. The page [validates the scene](../src/made/unpack.ts) before drawing. The sandbox timeout is two minutes, up to four when the browser runs slowly. Geometry, memory and message safety checks remain in place. The report lists build time, draw calls, triangles and estimated memory for performance tuning.
- Finished meshes go through the normal renderer, shadow cache and lens, at the same speed as built-in scenery.

- The wire format stores bounded normals and linear colors as normalized 16-bit components. A per-vertex motion index with no cloth coordinates also fits in 16 bits. Positions, extended colors and cloth offsets keep their precision. Read components through the geometry attribute's accessors, including in the paint tools.
- What moves in the scenery is described as data in the [motion kit](../src/motion/motions.ts), never as code that runs in the page. The page checks every number and [plays it](architecture.md#motion-in-the-scenery), so an AI app's own animations get the owner's Animation setting, pause, clearance check and speed of the starters. The `look` tool returns several moments on one sheet, because a single picture doesn't show whether a motion is right.
- A path in `landscape.js` can carry a unique `tag`. Set `views[].follow` to that tag in `update_project` to frame a moving subject. The `from` and `look` vectors are local offsets in metres, with +z forward and +y up. `check_scenery` reports duplicate or missing subjects and [sudden changes of direction](../src/box/paths.ts). Ask `look` for several moments of that view to inspect a turn.
- Wheels and rods that a vehicle brings along are marked in that data and [turned by the app](../src/vehicles/library.ts) with the distance driven.

A model could still write a shader that is slow. When the AI app asks for a check, the page [times large surfaces](../src/made/cost.ts) on the owner's graphics card, compares them with the app's own ground and names the slow ones. The box adds which parts need the most draw calls and triangles. Neither says how a weaker device will do.

Scenery is built again each time the layout opens, which takes 3 to 4 seconds for a full one on an M-series Mac. A layout that no AI app can reach skips the search for faults.

## The connector

[A small Worker](../connector/index.ts) answers at `layoutyard.com/mcp` with [its tools](../connector/tools.ts) and passes messages to the owner's page. One Durable Object holds each draft for 30 days after creation or its last saved change. The website stays a set of static files and keeps working without the connector.

Each project has two secrets: one in the value the AI app uses, one in the owner's link. The room stores only their hashes. The second follows from the first, so the AI app can repeat the link at any time. Keep the original chat link private. It lets anyone holding it view the temporary draft. The browser saves a new key only after receiving an authenticated draft and forgets an invalid or expired key while keeping the local layout.

The owner's yes is a step in the work and not a lock. `start_scenery` records it, and `write_scenery` refuses to work before that, so that a model which forgets to ask is stopped. But the connector can't hear the conversation and relies on the model to report it. A wrong report costs some scenery code in one draft, never the owner's other layouts, their account or anything they have to pay for.

### Working while the owner is away

After a single track approval in chat, the agent can generate scenery, check it, request pictures and make repairs without further Layout Yard prompts. Keep the page open. Each file change, restore or removal [appends a revision](../connector/room.ts). A separate cleanup runs a day after the first edit and keeps up to 20 earlier versions per file, with separate history budgets for scenery and recordings. A late check or picture retries once against the latest revision. Continued edits leave the new revision unchecked.

Before a connector release, run one build in each of Claude and Codex with the page open. Approve the track once and verify that an edit, retry, check and picture all finish unattended. The local test checks the tool annotations and page behavior. Only the host can establish which prompts the player sees.

AI apps refresh their list of tools only now and then. After a release, the connector still accepts scenery and status calls in their earlier form, so a build that is under way goes on.

Every change also comes with one plain sentence about what it does. An AI app that does ask shows it beside the code, and the owner's page shows it as progress.

### Ask AI on the bench

**Ask AI** in Build uses the same connector and the same kind of room, for models in place of a layout. The page sends what the owner chose to `/connect/bench` and gets back a request for the AI app. Of the rest of the layout only its name, place and era go along.

1. [The dialog](../src/ai/ask.ts) takes the wish. [The handover](../src/project/bench.ts) has the name, paint, weather and place of each model and the code of the one on the bench, if it has any.
2. The request holds a project value with a code that works once, within 30 minutes. `get_status` answers with a [description](../connector/bench.ts) of the models and their parts, and with the value for the calls after it.
3. The AI app reads the topic [bench](../plugin/skills/layout-yard/references/bench.md). `paint_models` sets colors, sheen, numbers, stories and layers. `write_scenery` changes the code of a model or adds one.
4. [The session](../src/ai/session.ts) in the page keeps the models as they were and as they are now, apart from the layout. The bench or the table shows the changes at once. `look` takes pictures of them, and the AI app compares those with the wish.
5. The owner keeps or discards. Only then does the layout change, with one edit. A model with another shape goes into [the owner's own set](../src/catalog/shop.ts) in this browser, also when it began as one from the catalog.

Paint and weather never go into code, so that the owner can still move every slider. The room is deleted 7 days after the last change. Limits are 1500 of these a day for the whole service and 200 from one address.

`pnpm check:ask` goes through all of it with [the connector on this computer](../tools/local-connector.mjs).

### Cards in the conversation

`ask_owner` and `propose_track` show [a card](../connector/card/card.ts) in chats with Claude and ChatGPT, by the [MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) standard that both share. The [bundler](../tools/card.mjs) puts its script and styles into one HTML text, and it loads nothing from outside. A button in a card writes a message for the owner to send, so the conversation always holds what they decided. The card also saves the answers in the room, to show them when the conversation is opened again.

Terminals and Claude Code, also [in the cloud](https://claude.com/docs/connectors/building/mcp-apps/quickstart#see-the-ui-render-in-claude), show no cards. The result of each tool holds the same data as text, and tells the model to ask the questions itself there.

[Limits](../connector/limits.ts) bound the cost: 300 new projects a day for the whole service and at most 100 from one address, 600 calls a day for each project, plus limits per minute, on sizes and on processor time. The key is checked before anything else happens. Working out a track counts its steps, stops at a fixed number and has a daily total for each project.

Text from the model or a layout file is cleaned in `readDraft()` and shown as text.

## Working on it

```sh
pnpm dev
pnpm exec vite --config connector/vite.config.ts
```

The app runs at port 5187 and the connector at 5188. Links from the local connector open `http://localhost:5187`. Browser storage belongs to one address, so a draft at `localhost` isn't visible at `127.0.0.1`.

`pnpm check:made` runs landscapes, the example of the motion guide, common mistakes and forged data through the box.

`pnpm check:connector` exercises the Claude client-name path locally. `pnpm check:connector --codex` exercises the Codex path. Both use a test client and a [simulated conversation](../tools/chat.mjs). Each run builds the example from the guides with one approval, requests checks and pictures, then breaks and restores the scenery. It verifies the repaint survives, the broken source stays available for repair and no browser dialog interrupts the work. It also checks the sandbox, sound revisions, wrong keys, expiry, deletion across tabs and independent file imports. Pictures go to `.local/connector/`.

The guides are the connector's instructions and part of the [plugin](../plugin/README.md) for Claude and Codex. When you change the kit, solver or a tool, change the guide in the same commit.

## Known limits

- A turntable has one track that leads to it. Turntables follow Märklin's 263 mm bridge. A transfer table isn't supported.
- Curved places aren't supported. A station needs straight rails.
- Tracks that cross at the same height become an overpass, because the solver has no crossing piece.
- The parts list covers track, turnouts, their motors and decoders, and control sets. It leaves out bridge supports, wiring, wood and scenery material.
- Clearances follow NEM 102 and own slope limits: a note above 3.5% and an error above 5%.
- Suggested real products come from the model's knowledge. The app doesn't check that they are in stock.
