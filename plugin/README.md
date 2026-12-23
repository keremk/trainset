# Layout Yard plugin

Design a model railway with Claude, ChatGPT or Codex, and watch it appear at [layoutyard.com](https://layoutyard.com).

You give a drawing, a photo or a wish, such as "a Shinkansen line through Kyoto in spring". The plugin builds the track from real
Märklin H0 C Track, with a parts list and prices. It asks about your table first and shows you the track in the chat. Say yes there, and
it adds the landscape, buildings, people and trains in 3D. You can go on changing them yourself.

It holds one skill and the address of the Layout Yard connector, `https://layoutyard.com/mcp`. No account or sign-in is needed.
A project is a private link. The connector keeps it for 30 days after the last change, and your browser keeps its own copy.

The same folder works in Claude and Claude Code (`.claude-plugin/plugin.json`, `.mcp.json`) and in ChatGPT and Codex (`plugin.json`,
`mcp.json`). The connector also works without the plugin, because it can hand out the same guides.
