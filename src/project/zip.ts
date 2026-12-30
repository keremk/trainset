// A zip file with one text file in it, for layouts. The browser compresses and expands the data
// (https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream), but it has nothing for the
// zip format around it. Section 4.3 of https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT
// describes that.
const marks = { descriptor: 0x08074b50, file: 0x04034b50, entry: 0x02014b50, end: 0x06054b50 };
const utf8 = 1 << 11,
  deflated = 8;

const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function checksum(bytes: Uint8Array) {
  let c = ~0;
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
// Numbers with the lowest byte first
function numbers(...fields: [bytes: 2 | 4, value: number][]) {
  const out = new Uint8Array(fields.reduce((sum, [bytes]) => sum + bytes, 0)),
    view = new DataView(out.buffer);
  let at = 0;
  for (const [bytes, value] of fields) {
    if (bytes === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += bytes;
  }
  return out;
}

export async function zip(name: string, text: string) {
  const title = new TextEncoder().encode(name),
    data = new TextEncoder().encode(text);
  const packed = await new Response(
    new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw')),
  ).arrayBuffer();
  const now = new Date();
  // The same in front of the file and in the list at the end
  const about = numbers(
    [2, 20],
    [2, utf8],
    [2, deflated],
    [2, (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)],
    [2, ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()],
    [4, checksum(data)],
    [4, packed.byteLength],
    [4, data.length],
    [2, title.length],
    [2, 0],
  );
  const file = [numbers([4, marks.file]), about, title, packed];
  const list = [numbers([4, marks.entry], [2, 20]), about, numbers([2, 0], [2, 0], [2, 0], [4, 0], [4, 0]), title];
  const size = (parts: { byteLength: number }[]) => parts.reduce((sum, part) => sum + part.byteLength, 0);
  const end = numbers([4, marks.end], [2, 0], [2, 0], [2, 1], [2, 1], [4, size(list)], [4, size(file)], [2, 0]);
  return new Blob([...file, ...list, end], { type: 'application/zip' });
}

export const isZip = (data: Uint8Array) => data[0] === 0x50 && data[1] === 0x4b;

// Allow folders and unrelated files when a zip has been repacked. Don't choose between layouts
// by archive order. Read the directory before spending any time expanding the selected file.
export async function unzip(data: Uint8Array<ArrayBuffer>, ending: string, limit: number) {
  const many = Error('This zip has several layouts. Unzip it and choose the layout you want.');
  const unsupported = Error('This zip uses a format we can’t open. Unzip it and choose the layout file inside.');
  try {
    const view = new DataView(data.buffer, data.byteOffset, data.length);
    const short = (at: number) => view.getUint16(at, true),
      long = (at: number) => view.getUint32(at, true);
    // Only a comment can come after the end mark.
    let end = data.length - 22;
    const first = Math.max(0, end - 65535);
    while (end >= first && (long(end) !== marks.end || end + 22 + short(end + 20) !== data.length)) end--;
    if (end < first) throw Error('Missing directory');
    if (long(end + 4) || short(end + 8) !== short(end + 10)) throw unsupported;
    const directory = long(end + 16);
    if (directory + long(end + 12) !== end) throw Error('Wrong directory size');
    let at = directory, selected: number | undefined;
    const decoder = new TextDecoder();
    for (let left = short(end + 10); left; left--) {
      if (at + 46 > end || long(at) !== marks.entry) throw Error('No entry');
      const title = short(at + 28), next = at + 46 + title + short(at + 30) + short(at + 32);
      if (next > end) throw Error('Incomplete entry');
      const name = decoder.decode(data.subarray(at + 46, at + 46 + title));
      if (name.endsWith(ending) && !name.startsWith('__MACOSX/') && !/(^|\/)\._/.test(name)) {
        if (selected !== undefined) throw many;
        selected = at;
      }
      at = next;
    }
    if (at !== end) throw Error('Incomplete file list');
    if (selected === undefined) return;
    at = selected;
    const flags = short(at + 8), method = short(at + 10), check = long(at + 16),
      packed = long(at + 20), size = long(at + 24), title = short(at + 28), from = long(at + 42);
    if (flags & 0x41 || (method !== 0 && method !== deflated) || short(at + 34)) throw unsupported;
    if (size > limit || (method === 0 && packed !== size)) throw Error('Wrong size');
    if (from + 30 > directory || long(from) !== marks.file || short(from + 6) !== flags ||
        short(from + 8) !== method || short(from + 26) !== title) throw Error('Wrong file header');
    const start = from + 30 + title + short(from + 28);
    if (start + packed > directory ||
        !data.subarray(at + 46, at + 46 + title).every((b, i) => b === data[from + 30 + i])) throw Error('Wrong file');
    // Streaming writers may leave these fields empty and put them after the data instead.
    for (const offset of [14, 18, 22]) {
      const local = long(from + offset);
      if (local !== long(at + offset + 2) && !(flags & 8 && local === 0)) throw Error('Conflicting headers');
    }
    if (flags & 8) {
      // Both forms of the data descriptor are common, with and without a signature.
      const after = start + packed;
      const matches = (i: number) => i + 12 <= directory && long(i) === check && long(i + 4) === packed && long(i + 8) === size;
      if (!matches(after) && !(long(after) === marks.descriptor && matches(after + 4))) throw Error('Wrong data descriptor');
    }
    const raw = data.subarray(start, start + packed);
    const out = method === deflated ? await expand(raw, size) : raw;
    if (out.length !== size || checksum(out) !== check) throw Error('Wrong checksum');
    return decoder.decode(out);
  } catch (cause) {
    if (cause === many || cause === unsupported) throw cause;
    throw Error('This zip file looks damaged. Try downloading it again.', { cause });
  }
}
// Stop as soon as there is more than the zip promised, before it fills the memory.
async function expand(raw: Uint8Array<ArrayBuffer>, size: number) {
  const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const out = new Uint8Array(size);
  for (let filled = 0; ; ) {
    const { done, value } = await reader.read();
    if (done) return out.subarray(0, filled);
    if (filled + value.length > size) {
      void reader.cancel().catch(() => {});
      throw Error('Larger than promised');
    }
    out.set(value, filled);
    filled += value.length;
  }
}
