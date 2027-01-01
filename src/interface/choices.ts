// What the View menu sets. The header has it from the start, and the scene follows once it is there.
import { animation, remember, type Animation } from '../motion/level.ts';
import { graphics, type Graphics } from '../render/resolution.ts';

export interface Choice {
  dusk: boolean;
  // Sharp in the middle and soft around it, as a photo of something small
  focus: boolean;
  graphics: Graphics;
  animation: Animation;
  // Volumes from 0 to 100
  trains: number;
  scenery: number;
}
const volumes = { trains: 80, scenery: 55 };
const isVolume = (name: string): name is keyof typeof volumes => Object.hasOwn(volumes, name);
const keyOf = (name: string) => 'layoutyard.volume.' + name;
function volume(name: keyof typeof volumes) {
  try {
    const saved = localStorage.getItem(keyOf(name));
    if (saved !== null && Number(saved) >= 0 && Number(saved) <= 100) return Number(saved);
  } catch {
    /* The mix still works without storage. */
  }
  return volumes[name];
}

export class Choices {
  readonly now: Choice;
  private followers = new Set<(name: keyof Choice) => void>();
  constructor(query: URLSearchParams) {
    this.now = {
      dusk: query.has('dusk'),
      focus: true,
      graphics: graphics(query),
      animation: animation(query),
      trains: volume('trains'),
      scenery: volume('scenery'),
    };
  }
  set<K extends keyof Choice>(name: K, value: Choice[K]) {
    if (this.now[name] === value) return;
    this.now[name] = value;
    if (name === 'animation') remember(value as Animation);
    if (isVolume(name))
      try {
        localStorage.setItem(keyOf(name), String(value));
      } catch {
        /* Keep the volume for this session. */
      }
    for (const follow of this.followers) follow(name);
  }
  follow(follower: (name: keyof Choice) => void) {
    this.followers.add(follower);
  }
}
