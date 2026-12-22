# Designing a railway by conversation

[Iteration proposal](README.md) · [Starter track studies](starter-railways.md)

The editable object should be a railway someone can take for a ride. Talking changes it. Pointing gives the conversation a precise meaning. The optional overhead map helps someone see what is connected. A palette of straights, angles and switches would add work the planner can do.

## 2 · The first conversation

Start with two requests the product can genuinely fulfil.

> Give me a Japanese commuter railway with two lines. My table is 2.8 by 1.4 metres.

Suggest Twin Circuit, Japan, the present day and a commuter service as four independent choices. Keep each choice editable. If the measured space is smaller, give a smaller alternative or explain the limit. Leave the geometry at its actual scale.

> Add a freight siding here. Keep the depot where it is.

1. On any plan, tap a stretch in the 3D view or sweep over it. Highlight the connected section and show its name next to the prompt, for example **Rear straight · west bend to east bend**. A second tap can narrow the range. If a fork makes the route ambiguous, highlight the two choices. At a bridge, distinguish the upper and lower paths. Try **Plan** in [High Crossing](http://127.0.0.1:5187/tools/track-study/), touch the X and choose **Other level**.
2. Keep the same track IDs selected as the camera moves. Bind the request to the current project revision, selected pieces, their end connections and protected scenery. Hold the rest of the table fixed.
3. Try one known pattern. Replace an [188.3 mm straight](https://www.marklin.com/products/details/article/24188) with a [turnout of the same straight length](https://www.marklin.com/products/details/article/24612) facing into free space. Follow the branch with a [reverse curve](https://www.marklin.com/products/details/article/24224), enough straight track for the requested cars and a [buffer stop](https://www.marklin.com/products/details/article/24977). Check the branch, the stopping distance and the unchanged main line.
4. Show the proposed track on the actual table. Offer **Compare**, **Test run**, **Apply** and **Cancel**. Count added and removed pieces. Applying creates one undoable revision. Fine tuning can be as small as choosing the other side of a siding and asking the planner to check it again.

The first follow-up should work without reselecting anything. After “Make it a wagon longer,” the highlight should still refer to the proposed siding. Extend the existing proposal, recheck clearance and preserve the original railway until Apply.

If the branch would hit the depot, show the obstruction. “I can fit two wagons here. For three, I need to start one straight earlier. Include that section?” Keep the original unchanged until the user accepts. Treat this as example copy, with actual counts supplied by the fit check.

## 3 · One set of actions, two ways to ask

**In Layout Yard.** A text field uses an app-hosted assistant. It can read a summary of the railway, identify sections, look up pieces, propose an edit, check it and return a preview. People can also open a starter and run it entirely offline in the portable build.

**In Codex or Claude.** Expose those same actions through an authenticated remote [Model Context Protocol server](https://modelcontextprotocol.io/docs/learn/architecture). MCP gives an external assistant tools to call. The in-app chat still needs its own model connection and cost policy.

- Today [the save lives in the browser](../architecture.md#the-first-editable-layout). **Share with agent** should publish just the chosen revision, the named selection and the context needed for clearance checks. Scope access to this project, let it expire and allow revocation. Keep credentials on the server.
- Give the agent a way to retrieve a project summary, inspect a selection, query the parts catalog and submit a proposed change. Return validation results and a link that opens the preview. Keep final Apply in Layout Yard. If the project has changed, rerun checks against the new revision and show the result again.
- Test [Codex desktop](https://developers.openai.com/codex/mcp/) and [Codex Cloud](https://learn.chatgpt.com/docs/plugins#check-a-plugin-in-an-existing-codex-cloud-chat) separately. Check that the cloud workspace actually enables the integration. Test [Claude Desktop and Claude on the web](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) with a remotely reachable server. Check [Claude Code desktop](https://code.claude.com/docs/en/desktop) and [cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web) separately if offered. These are integration targets. Until a client passes a full preview round trip, offer the in-app prompt.

## 4 · Generate from a description

Start from an empty table internally. Ask for the space if it matters, extract the desired journey, and suggest defaults for the train, place and period. The planner should combine tested arrangements such as a return curve, station loop or crossover using the supported catalog. Check connector alignment, closed routes, train length, minimum curve radius, clearances and table limits. Show what each alternative satisfies and what would have to change. Save the selected pieces and connections so reopening a layout never depends on asking the model again.

## 5 · Generating special track and height

- **Scissors crossover.** Model the four turnouts and central diamond as a group. Test both straight paths and both diagonal paths. Reserve conflicting paths until clear. The central crossing gives no free turn. Verify a real arrangement for the chosen track system and spacing. A [Märklin 24624 double slip](https://www.marklin.com/products/details/article/24624) is a different arrangement. If the [scissors geometry](https://www.transit.dot.gov/sites/fta.dot.gov/files/2020-07/2020%20NTD%20Reporting%20Policy%20Manual_0.pdf#page=190) cannot be built, offer two spaced crossovers like those on Twin Circuit.
- **Elevation.** Use the connection heights, grades and continuous train movement first tested in [High Crossing](high-crossing.md). Check smooth transitions, train capability, bridge structure and clearance above the lower train including any raised pantograph. Illustratively, a 90 mm rise at a chosen 3% grade takes 3,000 mm of horizontal run before allowing for transitions. Coming back down needs its own run. Offer a shallower crossing, a cutting or more table space when the climb cannot fit. These numbers illustrate the calculation, with limits set per project.

## 6 · Sketch, photo or drawing on the table

**A few strokes are enough.** Someone should be able to draw a wonky loop, a line cutting across it and a short spur, then type “station here, climb over the lower track.” A finger on a phone should work as well as a pen. No scale drawing, snapping, part numbers, curve radii, bridge symbols or carefully joined endpoints.

1. Infer the idea first. Keep rough relationships such as “loop on the left,” “branch ends here,” “long side beside the wall” and “this stretch goes over that one.” A short stroke can stand for a dead end. Preserve ambiguous alternatives until the context helps decide.
2. Use the existing table or suggest a footprint. For a buildable plan, confirm the space or one known dimension. A perspective photo can help with character and arrangement even if it hides track.
3. Ask only where the answer would change the railway. At an ambiguous X, show the crossing and ask “Bridge, flat crossing or a connection between the lines?” Skip this if the user already explained it. Show the tentative interpretation over the sketch.
4. Use the same planner as text. Fit available pieces, check gradients and clearances, then highlight deviations. A local scribble or a sentence can revise one part of the preview. Keep the original sketch as optional reference, separate from the accepted railway.

**Test** with the same untidy figure eight once as an overpass and once as a flat crossing. The plans need different vertical clearance and conflict checks. Neither should introduce an unintended turn. Also try a loop with a single stub and no labels, and a one-stroke redraw over an existing approach. No technical drawing should be required.
