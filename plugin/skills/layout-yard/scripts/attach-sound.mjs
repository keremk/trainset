// Feed the private project value on stdin. The MP3 goes directly from disk to the
// Layout Yard connector, without copying its contents into the conversation.
import { readFileSync } from 'node:fs';

export async function attachSound(project, slot, file, origin = 'https://layoutyard.com') {
  if (origin !== 'https://layoutyard.com' && !/^http:\/\/localhost:\d+$/.test(origin))
    throw Error('Use the Layout Yard connector.');
  if (!/^[a-z0-9-]{3,64}\.[\w-]{16,64}$/.test(project))
    throw Error('Use the private project value from open_project.');
  if (!['ambience', 'engine', 'wheels', 'horn'].includes(slot))
    throw Error('Choose ambience, engine, wheels or horn.');
  const audio = readFileSync(file);
  if (!file.endsWith('.mp3') || audio.length > 420_000) throw Error('Use a .mp3 of at most 420 kB.');
  const version = '2026-07-28';
  const response = await fetch(origin + '/mcp', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': version,
      'Mcp-Method': 'tools/call',
      'Mcp-Name': 'write_sound',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'write_sound',
        arguments: { project, slot, mp3: audio.toString('base64') },
        _meta: {
          'io.modelcontextprotocol/protocolVersion': version,
          'io.modelcontextprotocol/clientInfo': { name: 'layout-yard-sound', version: '1.0.0' },
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    }),
  });
  if (!response.ok) throw Error('Layout Yard returned HTTP ' + response.status + '. Check get_status.');
  const text = await response.text();
  const reply = response.headers.get('content-type')?.includes('text/event-stream')
    ? text
        .split(/\r?\n/)
        .filter((line) => /^data:\s*\{/.test(line))
        .map((line) => JSON.parse(line.slice(5)))
        .find((r) => r.id === 1)
    : JSON.parse(text);
  const result = reply?.result;
  if (!result || result.isError)
    throw Error('The recording could not be attached. Check the MP3 and get_status.');
  const saved = JSON.parse(result.content[0].text);
  if (!saved.attached || saved.file !== 'sounds/' + slot + '.mp3')
    throw Error('Check get_status before continuing.');
  return saved;
}

if (import.meta.main) {
  if (process.stdin.isTTY || process.argv.length !== 4)
    throw Error('Pass the slot and MP3 path as arguments and the project value on stdin.');
  const saved = await attachSound(readFileSync(0, 'utf8').trim(), process.argv[2], process.argv[3]);
  console.log('Attached', saved.file, 'in revision', saved.revision);
}
