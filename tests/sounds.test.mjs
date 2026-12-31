import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { joinLoop, matchLevel, pace, position, rolling, signalFor } from '../src/sound/mix.ts';
import {
  encodedLimit,
  engines,
  engineSound,
  isRecording,
  slots,
  slotOf,
  soundPath,
} from '../src/project/sounds.ts';
import { newDraft, readDraft } from '../src/project/draft.ts';
import { catalog } from '../src/railway/catalog.ts';
import { starters } from '../src/railway/projects.ts';

const mp3 = (name) => readFileSync('src/sound/media/' + name + '.mp3').toString('base64');

test('each starter, locomotive and signal has an actual recording', () => {
  // A layout can choose to have no background.
  const landscapes = Object.values(starters).map((s) => s.ambience).filter((name) => name !== 'none');
  assert.equal(new Set(landscapes).size, 4);
  for (const engine of Object.values(catalog).filter((model) => model.kind === 'Locomotives'))
    assert.ok(engineSound(engine.sound), engine.name);
  for (const name of [...landscapes, ...engines, ...engines.map(signalFor), 'brake', 'wheels'])
    assert.ok(isRecording(mp3(name)), name);
  assert.equal(signalFor('freight'), 'western');
  assert.equal(signalFor('steam'), 'whistle');
  assert.equal(signalFor('express'), 'horn');
});

test('recordings round-trip without the label length cap, URLs, markup, extra fields or scenery code', () => {
  const draft = newDraft('sound-test', 'Local sounds');
  assert.equal(readDraft(draft).sounds, undefined);
  const clip = { text: mp3('alpine'), revision: 3 };
  assert.ok(clip.text.length > 5_000);
  draft.sounds = { ambience: clip, horn: { text: mp3('whistle'), revision: 4 } };
  const again = readDraft(JSON.parse(JSON.stringify(draft)));
  assert.deepEqual(again.sounds, draft.sounds);
  assert.deepEqual(again.files, {});
  for (const slot of slots) assert.equal(slotOf(soundPath(slot)), slot);
  for (const text of [
    'https://example.com/train.mp3',
    'data:audio/mpeg;base64,' + clip.text,
    'A'.repeat(1000),
    clip.text.slice(1),
    'A'.repeat(encodedLimit + 4),
    null,
  ])
    assert.throws(
      () => readDraft({ ...draft, sounds: { engine: { ...clip, text } } }),
      /invalid or oversized/,
    );
  for (const sounds of ['file', [], { '../bad': clip }, { wheels: { ...clip, revision: 0 } }])
    assert.throws(() => readDraft({ ...draft, sounds }), /sound/i);
  assert.throws(() => readDraft({ ...draft, files: { 'sounds/horn.mp3': clip } }), /Unknown scenery/);
  const clean = readDraft({
    ...draft,
    setting: { ambience: 'https://example.com', speed: 40 },
    sounds: { horn: { ...clip, url: 'bad' } },
  });
  assert.equal(clean.setting.ambience, undefined);
  assert.deepEqual(clean.sounds.horn, clip);
  assert.equal(engineSound('https://example.com/engine.mp3'), undefined);
});

test('wheel and motor playback follow real speed in both directions and go quiet at the buffers', () => {
  for (const engine of engines) {
    assert.equal(pace(engine, 0).effort, 0);
    assert.deepEqual(pace(engine, 20), pace(engine, -20));
    const a = pace(engine, 12),
      b = pace(engine, 60);
    assert.ok(a.motor < b.motor && a.wheels < b.wheels && a.effort < b.effort);
    assert.ok(pace(engine, 250).motor <= 1.65 && pace(engine, 1).wheels > 0);
  }
  assert.equal(pace('steam', 20).motor, 1);
  assert.equal(pace('express', 110).motor, 1);
});

test('MP3 headers with and without tags are recognized, and reserved formats are refused', () => {
  const raw = Buffer.from(mp3('whistle'), 'base64');
  const size = raw.subarray(6, 10).reduce((n, byte) => n * 128 + byte, 0);
  const audio = raw.subarray(raw.toString('ascii', 0, 3) === 'ID3' ? size + 10 : 0);
  assert.ok(isRecording(audio.toString('base64')));
  for (const n of [6, 7, 8]) {
    const tag = Buffer.alloc(10 + n);
    tag.write('ID3');
    tag[9] = n;
    assert.ok(isRecording(Buffer.concat([tag, audio]).toString('base64')));
  }
  for (const [index, bits] of [
    [1, 0xeb],
    [2, 0xfc],
  ]) {
    const broken = Buffer.from(audio);
    broken[index] = bits;
    assert.equal(isRecording(broken.toString('base64')), false);
  }
});

test('panning follows the listener, with the closest car carrying the wheel noise', () => {
  const camera = { position: { x: 0, y: 2, z: 0 }, matrix: { elements: [1, 0, 0] } };
  const left = { x: -9, z: 0 },
    right = { x: 90, z: 0 };
  const a = position(camera, left),
    b = position(camera, right);
  assert.ok(a.pan < 0 && b.pan > 0 && a.level > b.level && b.level > 0);
  assert.ok(rolling(camera, [right, left]).pan < 0);
  camera.matrix.elements[0] = -1;
  assert.equal(position(camera, left).pan, -a.pan);
  assert.equal(position(camera, { x: 0, z: 0 }).pan, 0);
});

test('a loop returns to the first unmixed sample in each channel, including on short clips', () => {
  const channels = [new Float32Array(400), new Float32Array(400)];
  channels[0].fill(0.1, 0, 200);
  channels[1].fill(-0.2, 0, 200);
  const start = joinLoop(
    { length: 400, sampleRate: 1000, numberOfChannels: 2, getChannelData: (i) => channels[i] },
    1.2,
  );
  assert.equal(start, 0.1);
  for (const channel of channels) {
    assert.equal(channel[300], 0);
    assert.ok(Math.abs(channel.at(-1) - channel[100]) < 0.0001);
  }
});

test('custom clips match the library while preserving stereo balance and headroom', () => {
  const left = new Float32Array(400),
    right = new Float32Array(400);
  const clip = { length: 400, numberOfChannels: 2, getChannelData: (i) => (i ? right : left) };
  assert.throws(() => matchLevel(clip), /Empty/);
  for (const amplitude of [0.001, 0.9]) {
    left.fill(amplitude);
    right.fill(-amplitude / 2);
    matchLevel(clip);
    assert.ok(Math.abs(Math.hypot(left[0], right[0]) / Math.SQRT2 - 0.07) < 0.00001);
    assert.equal(right[0], -left[0] / 2);
  }
  left.fill(0);
  right.fill(0);
  left[123] = 1;
  matchLevel(clip);
  assert.ok(Math.abs(left[123] - 0.55) < 0.00001);
});
