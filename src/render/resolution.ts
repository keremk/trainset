export type Graphics = 'auto' | 'smoother' | 'detail';
const preference = 'layoutyard.graphics';

export function graphics(query: URLSearchParams): Graphics {
  // Temporary overrides for bookmarked views and render comparisons.
  if (query.has('fullres')) return 'detail';
  if (!query.has('adaptive')) {
    try {
      const mode = localStorage.getItem(preference);
      if (mode === 'smoother' || mode === 'detail') return mode;
    } catch { /* Storage is optional. */ }
  }
  return 'auto';
}

export class Resolution {
  private step = 0;
  private intervals = 0;
  private slow = 0;
  private fastWindows = 0;
  private warmup = 16;

  mode: Graphics;
  constructor(mode: Graphics = 'auto') {
    this.mode = mode;
  }

  choose(mode: Graphics) {
    this.mode = mode;
    this.resize();
    try {
      localStorage.setItem(preference, mode);
    } catch { /* Keep this choice for the current page. */ }
  }

  // Sample only visible playback. A few spikes after switching cameras should
  // have little effect, but a device taking 100 ms on every frame needs help.
  observe(dt: number) {
    if (this.mode !== 'auto' || dt <= 0) return;
    if (this.warmup > 0) {
      this.warmup--;
      return;
    }
    if (dt > 0.026) this.slow++;
    if (++this.intervals < 48) return;
    this.fastWindows = this.slow < 2 ? this.fastWindows + 1 : 0;
    if (this.slow > 10 && this.step > -3) {
      this.step--;
      this.warmup = 12;
    } else if (this.fastWindows >= 10 && this.step < 3) {
      this.step++;
      this.fastWindows = 0;
      this.warmup = 12;
    }
    this.intervals = this.slow = 0;
  }

  // Steps of detail that Auto gave up so far to keep the motion smooth
  get behind() {
    return this.mode === 'auto' ? Math.max(0, -this.step) : 0;
  }

  resize() {
    this.intervals = this.slow = this.fastWindows = this.step = 0;
    this.warmup = 16;
  }

  private level(paused: boolean) {
    if (this.mode !== 'auto') return this.mode === 'detail' ? 1 : -1;
    return (paused ? Math.max(0, this.step) : this.step) / 3;
  }

  distance(paused: boolean) {
    return 1 + this.level(paused) * 0.3;
  }

  ratio(width: number, height: number, dpr: number, paused: boolean) {
    const area = Math.max(1, width * height);
    // Start from the screen, then use measured frame times for this scene.
    const normal = Math.min(Math.max(1.25, dpr), 2, Math.sqrt(2350000 / area));
    const level = this.level(paused);
    const smooth = Math.min(1, normal * 0.72);
    const sharp = Math.min(2, Math.max(1, Math.sqrt(3900000 / area)));
    return normal + Math.abs(level) * ((level < 0 ? smooth : sharp) - normal);
  }
}
