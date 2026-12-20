// Default to a steady pixel budget in motion and at rest. Adaptive scaling
// is opt-in. It ignores shader compilation and short spikes after camera changes.
export type RenderMode = 'fixed' | 'adaptive' | 'fullres';
export class Resolution {
  private step = 0;
  private intervals = 0;
  private slow = 0;
  private fastWindows = 0;
  private warmup = 16;
  private readonly scales = [1, 0.9, 0.8, 0.72];

  constructor(mode: RenderMode = 'fixed') {
    this.mode = mode;
  }

  private readonly mode: RenderMode;

  observe(dt: number) {
    if (this.mode !== 'adaptive' || dt <= 0 || dt > 0.09) return;
    if (this.warmup > 0) {
      this.warmup--;
      return;
    }
    if (dt > 0.026) this.slow++;
    if (++this.intervals < 48) return;
    if (this.slow > 10 && this.step < this.scales.length - 1) {
      this.step++;
      this.warmup = 12;
    } else if (this.step > 0 && this.slow < 2 && this.fastWindows >= 13) {
      this.step--;
      this.warmup = 12;
    }
    this.fastWindows = this.slow < 2 && !this.warmup ? this.fastWindows + 1 : 0;
    this.intervals = 0;
    this.slow = 0;
  }

  resize() {
    this.intervals = this.slow = this.fastWindows = this.step = 0;
    this.warmup = 16;
  }

  ratio(width: number, height: number, dpr: number, paused: boolean) {
    const area = Math.max(1, width * height);
    // A little supersampling helps thin wire and lettering on 1x displays.
    const maxPixels = this.mode === 'fullres' ? 3900000 : 2350000;
    const target = this.mode === 'fullres' ? 2 : Math.max(1.25, dpr);
    const cap = Math.min(target, 2, Math.sqrt(maxPixels / area));
    if (paused || this.mode !== 'adaptive') return cap;
    const minimum = Math.min(cap, 1, Math.sqrt(1060000 / area));
    return Math.max(minimum, cap * this.scales[this.step]);
  }
}
