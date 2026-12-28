// The recordings are ordinary cacheable assets online and inline in the portable file.
// Nothing opens an audio device or requests a sample until the owner turns sound on.
import type { Camera } from 'three';
import type { Recordings, SoundSlot } from '../project/sounds.ts';
import { slots } from '../project/sounds.ts';
import { originOf, type OpenProject } from '../railway/projects.ts';
import type { Driver } from '../railway/driver.ts';
import { isEngine } from '../railway/catalog.ts';
import { crashSounds, type CrashSound } from './crash.ts';
import { joinLoop, matchLevel, pace, position, rolling, signalFor } from './mix.ts';

const media = import.meta.glob<string>('./media/*.mp3', {
  query: '?url',
  import: 'default',
  eager: true,
});
const builtIn = (name: string) => media['./media/' + name + '.mp3'];
const unpack = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
async function readAsset(url: string) {
  // Vite embeds short recordings and every asset in the portable file.
  if (url.startsWith('data:')) return unpack(url.slice(url.indexOf(',') + 1));
  const response = await fetch(url);
  if (!response.ok) throw Error('Missing sound effect.');
  return response.arrayBuffer();
}

interface Sample {
  buffer: AudioBuffer;
  start: number;
}
type Ready = Promise<Sample | undefined>;

// On iPhone the default Web Audio session follows the ringer's Silent Mode.
// Only request media playback while the railway is actually playing.
function setSessionType(type: string) {
  try {
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    if (!audioSession) return;
    const previous = audioSession.type;
    audioSession.type = type;
    return previous;
  } catch {
    // Browsers that disallow changing the session can still play Web Audio.
  }
}

// Each voice has its own level, placement and playback speed, even when two trains
// use the same decoded recording.
function voice(context: AudioContext, output: AudioNode, sample: Ready, loop: boolean, offset = 0) {
  const volume = context.createGain(),
    pan = context.createStereoPanner();
  volume.gain.value = 0;
  volume.connect(pan).connect(output);
  let source: AudioBufferSourceNode | undefined,
    rate = 1,
    level = 0,
    side = 0,
    stopped = false;
  function release() {
    stopped = true;
    source?.disconnect();
    source = undefined;
    volume.disconnect();
    pan.disconnect();
  }
  void sample.then((clip) => {
    if (stopped) return;
    if (!clip) return release();
    source = context.createBufferSource();
    source.buffer = clip.buffer;
    source.loop = loop;
    source.loopStart = clip.start;
    source.playbackRate.value = rate;
    source.connect(volume);
    source.onended = release;
    source.start(0, clip.start + (offset % (clip.buffer.duration - clip.start)));
  });
  return {
    mix(gain: number, panTo: number, speed = 1) {
      if (stopped) return;
      const now = context.currentTime;
      if (level !== gain) volume.gain.setTargetAtTime(gain, now, 0.04);
      if (side !== panTo) pan.pan.setTargetAtTime(panTo, now, 0.045);
      if (rate !== speed && source) source.playbackRate.setTargetAtTime(speed, now, 0.085);
      level = gain;
      side = panTo;
      rate = speed;
    },
    stop() {
      if (stopped) return;
      if (!source) return release();
      stopped = true;
      volume.gain.setTargetAtTime(0, context.currentTime, 0.012);
      source.stop(context.currentTime + 0.075);
    },
  };
}

// What the sound follows
export interface Traffic {
  readonly drivers: readonly Driver[];
  readonly selected: number;
  // The whole table stands still. A train that only pauses is quiet by itself.
  readonly still: boolean;
  // The train that stands at a buffer stop until it turns back, or -1
  readonly waiting: number;
}
export function railwaySound(
  project: OpenProject,
  traffic: Traffic,
  camera: Camera,
  recordings?: Recordings,
) {
  let context: AudioContext | undefined;
  let previousSessionType: string | undefined;
  let playing: ReturnType<typeof start> | undefined;
  let enabled = false,
    hidden = document.hidden,
    suspend = 0;
  const cache = new Map<string, Ready>();

  function sample(ctx: AudioContext, name: string, slot?: SoundSlot): Ready {
    const custom = slot && recordings?.[slot];
    const asset = slot && builtIn(originOf(project) + '-' + slot);
    const key = slot && (custom || asset) ? slot + '/' + name : name;
    const existing = cache.get(key);
    if (existing) return existing;
    const load = async () => {
      const bytes = custom ? unpack(custom.text) : await readAsset(asset || builtIn(name));
      const buffer = await ctx.decodeAudioData(bytes);
      const signal = ['brake', 'whistle', 'western', 'horn'].includes(name);
      if (buffer.duration < 0.1 || buffer.duration > (signal ? 6 : 30)) throw Error();
      const start = signal ? 0 : joinLoop(buffer, slot === 'ambience' ? 1.2 : 0.14);
      if (custom || asset) matchLevel(buffer);
      return { buffer, start };
    };
    const ready = load().catch(() => {
      if (slot && (custom || asset)) {
        api.notice('Couldn’t play the custom ' + slot + '. Using the built-in sound.');
        return name === 'none' ? undefined : sample(ctx, name);
      }
      api.notice('A sound effect couldn’t load. The train can still run.');
      return undefined;
    });
    cache.set(key, ready);
    return ready;
  }

  function start(ctx: AudioContext) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 19000;
    filter.connect(ctx.destination);
    const { ambience } = project;
    const { drivers } = traffic,
      // The recordings of a layout belong to the engine that it came with.
      own = project.service.find((model) => isEngine(model)),
      { lead, items } = drivers[0].train,
      original = lead >= 0 && items[lead].model === own;
    const landscape = () =>
      ambience !== 'none' || recordings?.ambience || builtIn(originOf(project) + '-ambience')
        ? voice(ctx, filter, sample(ctx, ambience, 'ambience'), true)
        : undefined;
    const engineOf = (i: number) => drivers[i].train.engine;
    // Cars without an engine have no motor and no horn.
    const motor = (i: number) => {
      const engine = engineOf(i);
      return voice(
        ctx,
        filter,
        engine ? sample(ctx, engine.sound, !i && original ? 'engine' : undefined) : Promise.resolve(undefined),
        true,
        i * 1.71,
      );
    };
    const wheels = (i: number) => voice(ctx, filter, sample(ctx, 'wheels', 'wheels'), true, i * 2.37);
    const whistle = (i: number): Ready => {
      const engine = engineOf(i);
      return engine ? sample(ctx, signalFor(engine.sound), !i && original ? 'horn' : undefined) : Promise.resolve(undefined);
    };
    let background = landscape();
    const trains = drivers.map((driver, i) => ({
      driver,
      motor: motor(i),
      wheels: wheels(i),
      direction: driver.direction,
      running: driver.running,
    }));
    // Load the first one before anybody asks for it.
    void whistle(0);
    const brake = sample(ctx, 'brake'),
      effects = crashSounds(ctx, filter);
    let horn: ReturnType<typeof voice> | undefined, air: ReturnType<typeof voice> | undefined;
    let blowing = 0,
      braking = 0,
      waiting = traffic.waiting,
      inside = false;

    function update(cab: boolean) {
      if (inside !== cab) {
        inside = cab;
        filter.frequency.setTargetAtTime(cab ? 3100 : 19000, ctx.currentTime, 0.09);
      }
      background?.mix(api.scenery * (cab ? 0.1 : 0.36), 0);
      trains.forEach((t, i) => {
        const { driver, motor, wheels } = t,
          { train } = driver;
        // A shuttle reverses automatically after its stop. Play the brake only on arrival.
        const turns = t.direction !== driver.direction && driver.now > 1,
          stops = t.running && !driver.running && driver.now > 9;
        if (waiting !== i && (turns || stops || traffic.waiting === i)) {
          air?.stop();
          air = voice(ctx, filter, brake, false);
          braking = i;
        }
        t.direction = driver.direction;
        t.running = driver.running;
        const { motor: rate, wheels: clack, effort } = pace(train.engine?.sound ?? 'electric', driver.now);
        const head = position(camera, train.frames[Math.max(0, train.lead)]);
        const cars = rolling(camera, train.frames);
        // The train that the player drives is the loudest.
        const level = api.trains * (i === traffic.selected ? 1 : 0.58 / Math.sqrt(trains.length - 1));
        const seat = cab && i === traffic.selected;
        motor.mix(0.95 * level * effort * head.level, seat ? 0 : head.pan, rate);
        wheels.mix(0.5 * level * effort * cars.level, cars.pan, clack);
        if (i === blowing) horn?.mix(0.84 * api.trains * Math.sqrt(head.level), head.pan);
        if (i === braking) air?.mix(0.68 * level * head.level, head.pan);
      });
      waiting = traffic.waiting;
    }
    return {
      update,
      // Changing a whistle in a live layout shouldn't restart the engines or the scenery.
      replace(changed: SoundSlot[]) {
        if (changed.includes('ambience')) {
          background?.stop();
          background = landscape();
        }
        if (changed.includes('wheels')) {
          trains.forEach((t, i) => {
            t.wheels.stop();
            t.wheels = wheels(i);
          });
        }
        if (original && changed.includes('engine')) {
          trains[0].motor.stop();
          trains[0].motor = motor(0);
        }
        update(inside);
      },
      signal() {
        horn?.stop();
        blowing = Math.min(traffic.selected, trains.length - 1);
        horn = voice(ctx, filter, whistle(blowing), false);
        update(inside);
      },
      effect(name: CrashSound, strength: number, at: { x: number; y: number; z: number }) {
        const { level, pan } = position(camera, { ...at, dx: 1, dz: 0 });
        effects(name, strength, api.trains * Math.sqrt(level), pan);
      },
      stop() {
        for (const { motor, wheels } of trains) {
          motor.stop();
          wheels.stop();
        }
        background?.stop();
        horn?.stop();
        air?.stop();
        window.setTimeout(() => filter.disconnect(), 100);
      },
    };
  }

  function unavailable() {
    if (!enabled) return;
    enabled = false;
    silence();
    api.notice('Sound is unavailable in this browser.');
  }
  function silence() {
    playing?.stop();
    playing = undefined;
    if (previousSessionType !== undefined) {
      setSessionType(previousSessionType);
      previousSessionType = undefined;
    }
    clearTimeout(suspend);
    suspend = window.setTimeout(() => {
      if (!playing) void context?.suspend().catch(() => {});
    }, 100);
  }
  function visibility(off: boolean) {
    hidden = off;
    if (hidden) silence();
  }
  document.addEventListener('visibilitychange', () => visibility(document.hidden));
  window.addEventListener('pagehide', () => visibility(true));
  window.addEventListener('pageshow', () => visibility(document.hidden));

  function resume() {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(unavailable);
    return context;
  }

  // A horn press can arrive before the first animation frame after unmuting.
  // Keep the railway running even on browsers missing part of the Web Audio API.
  function playback() {
    if (!enabled || hidden || traffic.still) return;
    if (!playing) {
      clearTimeout(suspend);
      try {
        previousSessionType = setSessionType('playback');
        playing = start(resume());
      } catch {
        unavailable();
      }
    }
    return playing;
  }

  const api = {
    notice: (_message: string) => {},
    trains: 0.8,
    scenery: 0.55,
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (!enabled) return silence();
      if (!traffic.still) {
        playback();
        return;
      }
      // Unlock Web Audio during the tap, but wait for a train to start before taking playback.
      try {
        resume();
        silence();
      } catch {
        unavailable();
      }
    },
    signal() {
      playback()?.signal();
    },
    // Points, couplings and collisions, made on the spot
    effect(name: CrashSound, strength: number, at: { x: number; y: number; z: number }) {
      playback()?.effect(name, strength, at);
    },
    replace(next?: Recordings) {
      const changed = slots.filter((slot) => recordings?.[slot]?.revision !== next?.[slot]?.revision);
      if (!changed.length) return;
      recordings = next;
      for (const key of cache.keys()) {
        if (changed.some((slot) => key.startsWith(slot + '/'))) cache.delete(key);
      }
      playing?.replace(changed);
    },
    update(cab: boolean) {
      if (traffic.still && playing) silence();
      else if (enabled) playback()?.update(cab);
    },
    silence,
  };
  return api;
}
export type RailwaySound = ReturnType<typeof railwaySound>;
