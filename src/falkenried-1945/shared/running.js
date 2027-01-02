// Distances in metres, from the runner's hip. These are also the joints
// of the sculpt, so fitting the boots does not stretch either leg.
export const leg = { hip: [0.88, 0], knee: [0.467, 0.047], ankle: [0.08, -0.003] };
const stride = 2.06, sole = 0.07, heel = -0.098, toe = 0.196;
const pitch = [
  -0.167, -0.056, 0, 0, 0, 0.04, 0.157, 0.326, 0.52, 0.656, 0.775, 0.87,
  0.92, 0.91, 0.821, 0.632, 0.443, 0.233, 0.061, -0.084, -0.2, -0.276, -0.293, -0.248,
];
// Ankle [forward, height] after pushing off, through recovery to the next heel strike.
const swing = [
  [-0.422, 0.213], [-0.454, 0.282], [-0.46, 0.356], [-0.437, 0.42], [-0.38, 0.46],
  [-0.294, 0.456], [-0.174, 0.409], [-0.024, 0.345], [0.118, 0.282], [0.242, 0.225],
  [0.329, 0.195], [0.38, 0.179], [0.392, 0.164], [0.37, 0.146], [0.308, 0.113],
];
const parts = {
  pelvis: { by: [0, 0.1, 0], keys: [] },
  shoulders: { angle: 0.155, axis: 'y', keys: [] },
  hip: { angle: 1.1, keys: [] },
  knee: { angle: 2, keys: [] },
  ankle: { angle: 1, keys: [] },
};

// Solve two rigid links once when building the model. During contact
// the planted point goes back exactly as far as the body goes forward.
// The boot rolls from the heel to the toe, then the heel lifts behind.
function fit() {
  const segment = ([y, z], [y1, z1]) => ({ length: Math.hypot(y - y1, z1 - z), rest: Math.atan2(z - z1, y - y1) });
  const upper = segment(leg.hip, leg.knee), lower = segment(leg.knee, leg.ankle);
  const a = upper.length, b = lower.length;
  for (const [i, angle] of pitch.entries()) {
    const u = i / pitch.length, height = 0.82 + 0.036 * Math.cos(4 * Math.PI * (u - 10 / 24));
    const pivot = angle < 0 ? heel : toe;
    const [z, y] = i <= 8 ? [
      0.247 - stride * u + pivot * (1 - Math.cos(angle)) + sole * Math.sin(angle),
      sole * Math.cos(angle) + pivot * Math.sin(angle),
    ] : swing[i - 9];
    const d = Math.hypot(z, height - y), down = -Math.atan2(z, height - y);
    const thigh = down - Math.acos((a * a + d * d - b * b) / (2 * a * d)) - upper.rest;
    const shin = down + Math.acos((b * b + d * d - a * a) / (2 * b * d)) - lower.rest;
    parts.pelvis.keys.push((height - leg.hip[0]) / parts.pelvis.by[1]);
    parts.shoulders.keys.push(Math.cos(2 * Math.PI * (u + 0.04)));
    parts.hip.keys.push(thigh / parts.hip.angle);
    parts.knee.keys.push((shin - thigh) / parts.knee.angle);
    parts.ankle.keys.push((angle - shin) / parts.ankle.angle);
  }
}
fit();

export function runningStep(part, at, side = 1) {
  return { does: 'step', joint: 'cycle', ...parts[part], at, side, stride };
}
