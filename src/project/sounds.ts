// Only names cross the scenery sandbox. Recordings come from the app or the draft itself.
export const ambiences = ['meadow', 'alpine', 'river', 'prairie', 'none'] as const;
export type Ambience = (typeof ambiences)[number];
export const engines = ['steam', 'freight', 'diesel', 'electric', 'express'] as const;
export type EngineSound = (typeof engines)[number];
export const engineSound = (value: unknown) => engines.find((id) => id === value);

// One optional recording per part of the mix. Like scenery, it has a revision so an open
// page only needs to receive the bytes once. The connector keeps its usual file history.
export const slots = ['ambience', 'engine', 'wheels', 'horn'] as const;
export type SoundSlot = (typeof slots)[number];
export type Recordings = Partial<Record<SoundSlot, { text: string; revision: number }>>;
export const soundPath = (slot: SoundSlot) => 'sounds/' + slot + '.mp3';
export const slotOf = (name: string) => slots.find((slot) => soundPath(slot) === name);
// 420 kB in base64 leaves room inside a single connector request.
export const encodedLimit = 560_000;

// An attachment is plain base64, never a URL, a filename to fetch or part of a JS module.
// Check the first MP3 frame after an optional ID3v2 tag. The player decodes it before use.
export function isRecording(text: unknown): text is string {
  if (
    typeof text !== 'string' ||
    text.length < 128 ||
    text.length > encodedLimit ||
    text.length % 4 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(text)
  )
    return false;
  // Only decode the header. Scenery edits often reuse the same four recordings.
  const header = atob(text.slice(0, 16));
  let start = 0;
  if (header.startsWith('ID3')) {
    let size = 0;
    for (let i = 6; i < 10; i++) {
      const b = header.charCodeAt(i);
      if (b > 127) return false;
      size = size * 128 + b;
    }
    start = 10 + size;
  }
  const from = Math.floor(start / 3) * 4;
  const frame = atob(text.slice(from, from + 8));
  const i = start % 3;
  const format = frame.charCodeAt(i + 1),
    rate = frame.charCodeAt(i + 2);
  // MPEG frame sync, Layer III and valid version, bit rate and sample rate fields.
  return (
    frame.length >= i + 4 &&
    frame.charCodeAt(i) === 255 &&
    (format & 0xe6) === 0xe2 &&
    (format & 0x18) !== 0x08 &&
    (rate & 0xf0) !== 0xf0 &&
    (rate & 0x0c) !== 0x0c
  );
}

export function readRecordings(value: unknown): Recordings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid layout sounds.');
  const sounds: Recordings = {};
  for (const [name, file] of Object.entries(value)) {
    const slot = slots.find((s) => s === name);
    if (!slot || !isRecording(file?.text) || !Number.isSafeInteger(file.revision) || file.revision < 1)
      throw Error('This layout has an invalid or oversized sound effect.');
    sounds[slot] = { text: file.text, revision: file.revision };
  }
  return sounds;
}
