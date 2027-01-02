import { along, nowhere, type Travel } from '../motion/motions.ts';

// The camera and the model use the same path. Sample one frame's change
// at 30 Hz, including the seam of a closed circuit. Do this only when
// checking the scenery, never in the render loop.
export function checkPaths(paths: Travel[], notes: Set<string>, problems: string[]) {
  const tags = new Set<string>();
  for (const t of paths) {
    if (t.tag) {
      if (tags.has(t.tag)) problems.push(`More than one path has tag "${t.tag}". A camera needs a unique travel or walk tag.`);
      tags.add(t.tag);
    }
    const speed = Math.abs(t.speed);
    if (!t.face || (!t.lean && speed < 6)) continue;
    const frame = speed / 30,
      samples = Math.min(600, Math.ceil(t.length / frame)),
      a = { ...nowhere }, b = { ...nowhere };
    let peak = 0, where = '';
    for (let i = 0; i < samples; i++) {
      const s = i * t.length / samples;
      // A turn at the end of an open way is intentional.
      if (t.ends !== 'round' && s + frame > t.length) break;
      along(t, s, a);
      along(t, s + frame, b);
      for (const key of ['yaw', 'pitch', 'roll'] as const) {
        const d = b[key] - a[key];
        const change = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180 / Math.PI;
        if (change > peak) {
          peak = change;
          where = `${key} near x ${Math.round(a.x)}, z ${Math.round(a.z)}`;
        }
      }
    }
    if (peak > 8)
      notes.add(`Sharp ${where}${t.tag ? ' on "' + t.tag + '"' : ''}. Up to ${Math.round(peak)}° in one frame at 30 fps. Use a rounder path, more points on bends or a longer look in metres.`);
  }
  if (tags.size) notes.add('Camera subjects for views[].follow: ' + [...tags].slice(0, 24).join(', ') + '.');
}
