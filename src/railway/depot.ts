// A roundhouse with the signals on Automatic. Its engines go out over the turntable by themselves, one after another: out
// of the stall, onto the bridge, to the track that leads to the main line and back in again.
import type { Bridge } from '../play/bridge.ts';
import type { Dispatcher, Runner } from '../play/dispatcher.ts';
import { fouling, pitMargin, type Way } from '../play/yard.ts';
import type { Connection } from '../track/network.ts';
import { SharedTrain } from './timetable.ts';

// Whoever drives across a yard takes care, and leaves the speed control some room.
export const yardSpeed = 15;

export class YardTrain extends SharedTrain {
  depot!: Depot;
  // The stall that it comes back to
  home?: Connection;
  // It goes on in the direction that its next track lies in.
  get direction(): number {
    return this.runner.gear;
  }
  set direction(_way) {}
  get together() {
    return false;
  }
  // It has a job to finish, and only the bridge takes it from one track to another.
  readonly bound = 'This engine goes out over the turntable and back to its stall.';
  seek() {
    return false;
  }
  get note() {
    if (!this.running) return '';
    if (this.depot.bridge.moving && this.runner.berth) return 'On the turntable';
    return this.now ? '' : this.depot.busy === this ? 'In the yard' : 'Waits its turn';
  }
}

interface Job {
  who: YardTrain;
  to: Connection;
  leg: 'call' | 'on' | 'swing' | 'off' | 'rest';
  // Seconds until the next leg
  wait: number;
}

export class Depot {
  readonly bridge: Bridge;
  readonly crew: YardTrain[];
  private box: Dispatcher;
  // Tracks that lead on to the rest of the railway
  private outlets: Connection[];
  private job?: Job;
  private turn = 0;
  // What the player wants the bridge to do as soon as no engine needs it. Then it waits for a while.
  private wish?: () => boolean;
  private quiet = 0;

  constructor(box: Dispatcher, bridge: Bridge, crew: YardTrain[], outlets: Connection[], homes: ReadonlyMap<string, string>, idOf: (who: YardTrain) => string) {
    this.box = box;
    this.bridge = bridge;
    this.crew = crew;
    this.outlets = outlets;
    const taken = new Set<Connection>();
    // Who stands in a stall lives there. Then the others get what is left.
    for (const pass of ['same', 'here', 'free'] as const)
      for (const who of crew) {
        who.depot = this;
        if (who.home) continue;
        const { tracks } = bridge.table,
          known = tracks.find((t) => t.run.id === homes.get(idOf(who))),
          here = this.trackOf(who.runner);
        const home =
          pass === 'same' ? known : pass === 'here' ? here && !outlets.includes(here) ? here : undefined : tracks.find((t) => !outlets.includes(t) && this.empty(t) && this.fits(who, t) && !taken.has(t));
        if (!home || taken.has(home)) continue;
        who.home = home;
        taken.add(home);
      }
  }
  // The driver whose turn it is
  get busy() {
    return this.job?.who;
  }
  private trackOf = ({ chain }: Runner) => this.bridge.table.tracks.find((t) => chain.some(({ run }) => run === t.run));
  private empty = (track: Connection, but?: Runner) => !this.box.runners.some((r) => r !== but && r.chain.some(({ run }) => run === track.run));
  // Where the front stops on a track that leads on to points
  private stop({ run, way }: Connection) {
    const { yard } = this.box,
      points = way > 0 ? yard.fork(run.line.to, -1) ?? yard.fork(run.line.to, 1) : yard.fork(run.line.from, 1) ?? yard.fork(run.line.from, -1),
      clear = points ? fouling + 25 : yard.margin(run, way);
    return way > 0 ? run.length - clear : clear;
  }
  private fits({ runner }: YardTrain, track: Connection) {
    const stop = this.stop(track);
    return (track.way > 0 ? stop : track.run.length - stop) >= runner.size + pitMargin;
  }

  // Let the player have the bridge. It turns at once if it can.
  ask(wish: () => boolean): 'now' | 'soon' {
    this.quiet = 14;
    if (this.idle && wish()) return 'now';
    this.wish = wish;
    return 'soon';
  }
  // Nobody needs the bridge right now, or the driver at work was told to stop.
  private get idle() {
    const { job } = this;
    return !job || job.leg === 'rest' || (!job.who.running && !job.who.runner.speed);
  }
  private plan(): Job | undefined {
    const { crew, bridge, box } = this,
      ready = crew.filter((who) => who.running && who.home);
    const job = (who: YardTrain, to: Connection, leg: Job['leg'] = 'call'): Job => ({ who, to, leg, wait: 0 });
    const on = box.runners.find((r) => r.chain.some(({ run }) => run === bridge.deck));
    if (on) {
      // Somebody has to clear the bridge first.
      const who = ready.find((w) => w.runner === on);
      if (who && !on.speed && !box.aboard(on, bridge)) {
        // Whichever way it came from, on to the middle
        const { at, run } = on.chain.find((part) => part.run === bridge.deck)!;
        on.gear = (((on.low + on.high) / 2 - at < run.length / 2 ? 1 : -1) * on.facing) as Way;
      }
      return who && job(who, this.empty(who.home!, on) ? who.home! : (this.way(who) ?? who.home!), box.aboard(on, bridge) ? 'swing' : 'on');
    }
    // An engine that is out goes home before the next one leaves.
    const out = ready.find((w) => this.outlets.includes(this.trackOf(w.runner)!) && this.empty(w.home!, w.runner));
    if (out) return job(out, out.home!);
    for (let i = 0; i < crew.length; i++) {
      const who = crew[(this.turn + i) % crew.length];
      if (!ready.includes(who) || this.trackOf(who.runner) !== who.home) continue;
      this.turn = (this.turn + i + 1) % crew.length;
      // With nowhere to go it is turned round and comes straight back.
      return job(who, this.way(who) ?? who.home!);
    }
    return;
  }
  private way = (who: YardTrain) => this.outlets.find((t) => this.empty(t, who.runner) && this.fits(who, t));

  step(dt: number) {
    const { box, bridge, crew } = this;
    for (const { runner } of crew) {
      runner.running = false;
      runner.until = undefined;
    }
    this.quiet = Math.max(0, this.quiet - dt);
    if (this.wish && this.idle && !bridge.moving && !box.holds(bridge)) {
      this.wish();
      this.wish = undefined;
    }
    let { job } = this;
    if (job && !job.who.running) {
      // Its driver was told to stop. Unless it blocks the bridge, the others can go on.
      if (job.who.runner.speed) return;
      if (job.who.runner.chain.some(({ run }) => run === bridge.deck)) {
        if (job.leg === 'off') job.leg = 'swing';
        return;
      }
      job = this.job = undefined;
    }
    if (!job) {
      if (this.quiet || bridge.moving) return;
      job = this.job = this.plan();
      if (!job) return;
    }
    if ((job.wait -= dt) > 0 || (bridge.moving && job.leg !== 'rest')) return;
    const { who, to } = job,
      { runner } = who;
    const next = (leg: Job['leg'], wait = 0) => Object.assign(job, { leg, wait });
    // Drive towards the bridge (-1) or away from it (1), as seen from this track.
    const drive = (track: Connection, away: 1 | -1) => {
      runner.gear = (away * track.way * runner.facing) as Way;
      runner.running = true;
      runner.target = who.speed;
    };
    if (job.leg === 'call') {
      const from = this.trackOf(runner);
      if (!from) return void (this.job = undefined);
      if (bridge.faces(from.position)) next('on');
      else if (!box.send(bridge, from.position)) return;
    } else if (job.leg === 'on') {
      if (runner.berth === bridge && !runner.speed) return next('swing', 0.9);
      const from = this.trackOf(runner);
      if (from && !runner.chain.some(({ run }) => run === bridge.deck)) drive(from, -1);
      runner.running = true;
      runner.target = who.speed;
    } else if (job.leg === 'swing') {
      // It leaves over the end that it would have gone on to.
      const ahead = bridge.track((runner.facing * runner.gear) as Way);
      if (ahead === to) next('off', 0.7);
      else box.send(bridge, to.position);
    } else if (job.leg === 'off') {
      runner.running = true;
      runner.target = who.speed;
      if (this.outlets.includes(to)) runner.until = { run: to.run, s: this.stop(to) };
      if (!runner.speed && runner.state === 'buffers' && !runner.chain.some(({ run }) => run === bridge.deck)) next('rest', this.outlets.includes(to) ? 7 : 9);
    } else this.job = undefined;
    return;
  }
}
