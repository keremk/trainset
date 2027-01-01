# Sounds for a railway

Every layout can play engine, wheel, brake and background recordings. The owner turns them on with the speaker or **M** in Play. **T** plays the whistle or horn. Volume controls are in the **View** menu.

## Start with the built-in sounds

Use `update_project` to set `ambience` to `meadow` (birds and leaves), `alpine` (mountain wind), `river` (water and spring birds), `prairie` (grass in the breeze) or `none`. For example, choose `"ambience": "river"` for a village by a stream.

The built-in engines already sound right. For a locomotive in your own scenery, set `info.sound` to `steam` (a light tank engine), `freight` (heavy American steam), `diesel`, `electric` or `express` (high-speed electric). With no choice, a chimney gives steam and other engines get electric. Choose separately for every model, including engines on other loops. The app handles changes in speed, distance, direction and camera.

## Optional custom recordings

If the owner wants a new recording, use Codex with the Sound plugin when available. Claude and Claude Code may lack this tool. If you cannot generate audio or attach a file, say so briefly and finish the layout with built-in effects. Never require another audio provider, a sign-up or a key. The connector only attaches recordings. Never claim that choosing a built-in effect generated a recording.

After the owner agrees and you call `start_scenery`, attach only the sounds the setting needs. A harbor might call for gulls instead of meadow birds. Use a short isolated effect with no music or speech. Ask Sound for a steady loop with matching ends and no fade. Keep a horn short with room for its decay. Listen for interruptions and trim silence. Save a clean MP3 of at most 420 kB for each slot.

| Slot | Where it plays | Length |
| --- | --- | --- |
| `ambience` | Background across the layout | 10–25 s loop |
| `engine` | Opening locomotive, recorded at its normal speed | 6–12 s loop |
| `wheels` | Rolling noise on the rails | 6–12 s loop |
| `horn` | Opening locomotive's whistle or horn, once per press | 0.5–5 s |

The browser crossfades loops. A replacement engine in Build uses its own sound. Custom recordings are private to the draft and its copies. The connector saves them like scenery, and the owner's browser keeps them with its layout after the link expires.

## Attach from a file

A compact export for an existing recording can be made with `ffmpeg -n -i effect.wav -map_metadata -1 -ar 44100 -b:a 112k effect.mp3`. Reduce the level of a very loud clip first. Keep the original with its continuation file in your workspace.

With Node.js 24, run `node scripts/attach-sound.mjs ambience effect.mp3` from the skill folder. Supply the private project value on standard input through a pipe. Never put that value in an argument, a public link or a message. The helper calls `write_sound` with the project, slot and base64 MP3. If you only have the connector, the same helper follows this guide. Keep the bytes out of the conversation. Never send a URL, a Sound task ID, a continuation file or JavaScript as audio.

Verify that `get_status` lists `sounds/ambience.mp3` or the corresponding slot before reporting success. On an uncertain result, check the listing first. For revisions, use the filename as `detail`. To bring one back call `write_sound` with `slot` and `restore` set to the revision. Use `remove: true` to return to the built-in effect.
