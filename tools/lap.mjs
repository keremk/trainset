import { length } from '../src/railway/line.ts';

export function stats(ms) {
  const n = ms.length;
  const sorted = [...ms].sort((a, b) => a - b);
  return {
    frames: n,
    fps: +((1000 * n) / ms.reduce((a, b) => a + b)).toFixed(2),
    medianMs: +sorted[Math.floor(n / 2)].toFixed(1),
    p95Ms: +sorted[Math.ceil(n * 0.95) - 1].toFixed(1),
  };
}

// Measure motion in world metres using the same clock, train and map as the UI.
export function measureLap(page, speed = 60, metres = length) {
  return page.evaluate(
    async ({ length, speed }) => {
      const dot = document.getElementById('dot0');
      const read = () => dot.getAttribute('transform').slice(10, -1).trim().split(' ').map(Number);
      // Older builds have a plain range input.
      const slider = document.querySelector('#slider input') ?? document.getElementById('slider');
      const c = document.getElementById('railway');
      const gl = c.getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'Unknown GPU';
      const tick = () => new Promise(requestAnimationFrame);
      for (let i = 0; i < 25; i++) await tick();
      slider.value = String(speed);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      const sizes = new Set();
      const ms = [];
      let last = await tick(),
        prev = read(),
        distance = 0;
      const start = last;
      while (distance < length && last - start < (length * 3600) / speed + 12000) {
        const stamp = await tick(),
          now = read();
        distance += Math.hypot(now[0] - prev[0], now[1] - prev[1]);
        sizes.add(c.width + 'x' + c.height);
        ms.push(stamp - last);
        last = stamp;
        prev = now;
      }
      return {
        gpu,
        distance,
        ms,
        sizes: [...sizes],
        readyMs: Math.round(performance.getEntriesByName('railway-ready')[0].startTime),
        speed: slider.value,
      };
    },
    { length: metres, speed },
  );
}
