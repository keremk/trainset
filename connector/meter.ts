import { DurableObject } from 'cloudflare:workers';
import { today } from './limits.ts';
import { digest } from './room.ts';

// Counts new projects for the whole service. Nothing else goes through it.
export class Meter extends DurableObject {
  // The share keeps one address from using up everyone's projects. It is stored as a hash that
  // changes every day.
  async take(limit: number, share: number, address: string) {
    const now = today(),
      who = (await digest(now + ' ' + address)).slice(0, 16);
    const saved = this.ctx.storage.kv.get<{ day: number; count: number; by?: Record<string, number> }>('new');
    const { count, by = {} } = saved?.day === now ? saved : { count: 0 };
    if (count >= limit || (by[who] ?? 0) >= share) return false;
    this.ctx.storage.kv.put('new', { day: now, count: count + 1, by: { ...by, [who]: (by[who] ?? 0) + 1 } });
    return true;
  }
}
