// Allow short spikes from camera changes and shader compilation. Sustained slow
// frames lower the moving render resolution in steps. Paused inspection always
// uses the full pixel budget, and no UI text is ever scaled.
export class Resolution {
  private step = 0;
  private intervals = 0;
  private slow = 0;
  private fastWindows = 0;
  private warmup = 16;
  private readonly scales = [1, 0.865, 0.75, 0.645];

  observe(dt: number) {
    if (dt <= 0 || dt > 0.09) return;
    if (this.warmup > 0) {
      this.warmup--;
      return;
    }
    if (dt > 0.022) this.slow++;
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

  ratio(width: number, height: number, dpr: number, full: boolean) {
    const area = Math.max(1, width * height);
    const cap = Math.min(dpr, 1.8, Math.sqrt(2190000 / area));
    const minimum = Math.min(cap * 0.82, Math.sqrt(840000 / area));
    return full ? cap : Math.max(minimum, cap * this.scales[this.step]);
  }
}
