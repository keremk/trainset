// The recordings are ordinary cacheable assets online and inline in the portable file.
// Nothing opens an audio device or requests a sample until the owner turns sound on.
import type { Camera } from 'three';
import type { Recordings, SoundSlot } from '../project/sounds.ts';
import { slots } from '../project/sounds.ts';
import type { Movement } from '../railway/line.ts';
import type { OpenProject } from '../railway/projects.ts';
import { RouteService, unit } from '../track/running.ts';
import type { Other } from '../vehicles/others.ts';
import type { Train } from '../vehicles/train.ts';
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

export function railwaySound(
  project: OpenProject,
  train: Train,
  others: Other[],
  motion: Movement,
  camera: Camera,
  recordings?: Recordings,
) {
  let context: AudioContext | undefined;
  let previousSessionType: string | undefined;
  let playing: ReturnType<typeof start> | undefined;
  let enabled = false,
    hidden = document.hidden,
    suspend = 0;
  const drive = motion instanceof RouteService ? motion.drive : undefined;
  const cache = new Map<string, Ready>();

  function sample(ctx: AudioContext, name: string, slot?: SoundSlot): Ready {
    const custom = slot && recordings?.[slot];
    const asset = slot && builtIn(project.id + '-' + slot);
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
    const original = train.items[0].model === project.service[0];
    const landscape = () =>
      ambience !== 'none' || recordings?.ambience || builtIn(project.id + '-ambience')
        ? voice(ctx, filter, sample(ctx, ambience, 'ambience'), true)
        : undefined;
    const motor = (t: Train, i: number) =>
      voice(
        ctx,
        filter,
        sample(ctx, t.engine.sound, !i && original ? 'engine' : undefined),
        true,
        i * 1.71,
      );
    const wheels = (i: number) => voice(ctx, filter, sample(ctx, 'wheels', 'wheels'), true, i * 2.37);
    const whistle = () => sample(ctx, signalFor(train.engine.sound), original ? 'horn' : undefined);
    let background = landscape();
    const trains = [train, ...others.map((other) => other.train)].map((t, i) => ({
      train: t,
      motor: motor(t, i),
      wheels: wheels(i),
    }));
    let signal = whistle();
    const brake = sample(ctx, 'brake');
    let horn: ReturnType<typeof voice> | undefined, air: ReturnType<typeof voice> | undefined;
    let direction = motion.direction,
      waiting = !!drive?.wait,
      inside = false;

    function update(cab: boolean) {
      if (inside !== cab) {
        inside = cab;
        filter.frequency.setTargetAtTime(cab ? 3100 : 19000, ctx.currentTime, 0.09);
      }
      background?.mix(api.scenery * (cab ? 0.1 : 0.36), 0);
      // A shuttle reverses automatically after its stop. Play the brake only on arrival.
      if (!waiting && (direction !== motion.direction || drive?.wait)) {
        air?.stop();
        air = voice(ctx, filter, brake, false);
      }
      direction = motion.direction;
      waiting = !!drive?.wait;
      const mainSpeed = drive ? drive.speed * unit * 3.6 : motion.speed;
      trains.forEach(({ train: t, motor, wheels }, i) => {
        const speed = i ? (others[i - 1].speed * motion.speed) / project.speed : mainSpeed;
        const { motor: rate, wheels: clack, effort } = pace(t.engine.sound, speed);
        const head = position(camera, t.frames[0]);
        const cars = rolling(camera, t.frames);
        const level = api.trains * (i ? 0.58 / Math.sqrt(others.length) : 1);
        motor.mix(0.95 * level * effort * head.level, cab && !i ? 0 : head.pan, rate);
        wheels.mix(0.5 * level * effort * cars.level, cars.pan, clack);
        if (!i) {
          horn?.mix(0.84 * level * Math.sqrt(head.level), head.pan);
          air?.mix(0.68 * level * head.level, head.pan);
        }
      });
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
          trains[0].motor = motor(train, 0);
        }
        if (original && changed.includes('horn')) signal = whistle();
        update(inside);
      },
      signal() {
        horn?.stop();
        horn = voice(ctx, filter, signal, false);
        update(inside);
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
    if (!enabled || hidden || motion.paused) return;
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
      if (!motion.paused) {
        playback();
        return;
      }
      // Unlock Web Audio during the tap, but wait for the train to run before taking playback.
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
      if (motion.paused && playing) silence();
      else if (enabled) playback()?.update(cab);
    },
    silence,
  };
  return api;
}
export type RailwaySound = ReturnType<typeof railwaySound>;
