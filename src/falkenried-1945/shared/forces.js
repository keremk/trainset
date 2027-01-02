// Who stands where. Turns: E looks right (the defenders), W looks left (the attackers), N to the back, 0 to the front
const PI = Math.PI, E = PI / 2, W = -PI / 2, N = PI;

export const VEHICLES = [
  // ---- German: street, square, river ----
  ['panzer', 86.5, 15.8, E, 2.8], ['panzer', 91, 53.5, E + 0.2, 2.8], ['panzer-wreck', 107.5, 1.5, E + 0.3],
  ['pak', 98.8, 20.4, E], ['pak', 88.6, -9, E, 2.8],
  ['mg-nest', 101.5, 6.4, E], ['mg-nest', 97.6, 56.6, E + 0.3], ['mg-nest', 50, 4.6, E, 2.88], ['mg-nest', -61, 79, E],
  ['hanomag', 25, 8.8, E + 0.25, 2.88], ['hanomag', 72, -7.4, E, 2.8],
  ['kubel', 43.6, 6.8, -2.2, 2.88], ['kubel', 21.8, -0.4, 0.1, 2.88], ['kubel', -147.6, 92.2, W],
  ['opel', -30.5, 13.4, E, 2.8], ['opel', -75, 11, W], ['opel', -84.5, 12, W + 0.1], ['opel', -140.2, 87.4, E], ['opel', 25, -57, W - 0.2], ['opel', -121, 20, W],
  ['flak', -81, 27, E], ['flak', -88, -23, E - 0.3], ['flak', -128, -13, E],
  // ---- US: field in front of the town ----
  ['sherman', 112.5, -27, W], ['sherman', 119, 38.5, W - 0.1], ['sherman', 128.5, 18.6, W + 0.08],
  ['sherman-wreck', 112.5, 23, W + 0.5], ['sherman-wreck', 124, -18.5, W - 0.5],
  ['halftrack', 138.6, -1.2, W], ['halftrack', 138.8, 20.6, W + 0.05], ['halftrack', 133, 36.6, W],
  // Guns and supplies between the two lines
  ['howitzer', 165, -31, W], ['howitzer', 167, -20.5, W], ['howitzer', 165, -10, W],
  ['gmc', 175.4, -27, 0], ['gmc', 175.6, -15.5, 0.05], ['gmc', 170, 23, 0.1], ['jeep', 166, 32, W + 0.3], ['jeep', 171.5, 14.6, W],
  // Second attack across the railway at the front
  ['sherman', 63, 76, N - 0.1], ['sherman', 88, 76, N + 0.15], ['halftrack', 74.5, 77, N],
  ['jeep', 163, 77.6, W + 0.5], ['halftrack', 187.5, 75.5, W], ['gmc', 197.5, 74, 0.1],
  ['gmc', -5, 77.4, W + 0.1], ['jeep', -13.5, 77.6, W - 0.2],
];

// Tanks that push forward, wait and pull back: [kind, points, seconds of rest, start]
export const LANES = [
  ['sherman', [[140, -8], [128, -7.4], [115.6, -9.1]], 7, 0.1],
  ['sherman', [[142, 30.5], [130, 28.8], [118, 29.6]], 9, 0.45],
  ['sherman', [[130, 44.6], [122, 46], [111, 46.5]], 8, 0.8],
  ['panzer', [[55.5, 12], [66, 12], [74.5, 12.1]], 8, 0.3],
];

// [model, x, z, turn, how high above the ground]
export const PEOPLE = [
  // Trench north of the road, on the fire step
  ['ger-aim', 96.2, -30, E, 0.55], ['ger-aim', 94.6, -26, E + 0.2, 0.55], ['ger-kneel', 96.6, -22, E, 0.8], ['ger-aim', 98.4, -18, E - 0.1, 0.55], ['ger-mg', 96.6, -14.2, E, 0.8], ['ger-aim', 96.4, -5.6, E, 0.55], ['ger-faust', 97.7, -1.8, E, 0.6],
  // Trench south of the road
  ['ger-aim', 97.6, 28, E, 0.55], ['ger-mg', 99.2, 32, E, 0.8], ['ger-aim', 97.4, 36, E - 0.1, 0.55], ['ger-kneel', 95.6, 40, E, 0.8], ['ger-aim', 97, 45, E, 0.55],
  // Barricade, street and houses
  ['ger-aim', 94.6, 11.8, E], ['ger-faust', 90.8, 11.8, E - 0.1], ['ger-officer', 82, 12.2, E], ['ger-kneel', 84.4, 11.8, E + 0.1], ['ger-aim', 68, 17, E],
  ['ger-kneel', 56.6, 16.6, E], ['ger-aim', 52.2, 9.4, E], ['ger-aim', 38.4, 27, 0.3], ['ger-kneel', 39.2, 32, 0.2], ['ger-officer', 22.6, 5, 1.2], ['ger-officer', 41, 4.6, -1], 
  ['ger-kneel', 34, 3.64, E], ['ger-aim', 26.6, 5.4, E], ['ger-aim', 92, -14.6, E + 0.1], ['ger-kneel', 84, -26, E], ['ger-aim', 86.8, -17, E], ['ger-mg', 71.4, -26, E],
  // Station against the second attack
  ['ger-aim', 17.4, 60, 0.2], ['ger-kneel', 15, 61.6, 0.1], ['ger-officer', 17.6, 57.4, 0.6], ['ger-aim', 56, 60.6, 0.4], ['ger-faust', 58.2, 60.2, 0.3], ['ger-mg', 72, 58.6, 0.1], ['ger-aim', 76, 59.4, 0.1], ['ger-kneel', 84, 59.8, 0.2],
  // River, flak and roundhouse
  ['ger-aim', -40, 5.4, E], ['ger-kneel', -40.4, -3.8, E], ['ger-officer', -73, 6, E], ['ger-aim', -78.6, -4, E], ['ger-aim', -58.6, 83.4, E], ['ger-kneel', -62, 86.6, E], ['ger-officer', -87, 20.6, 0.4], ['ger-aim', -139.4, 83.6, E], ['ger-officer', -144.6, 88.2, -0.6], ['ger-aim', 21.8, -52.6, E],
  // ---- US infantry in the field ----
  ['gi-prone', 109, -13.6, W], ['gi-prone', 110, -17.2, W], ['gi-prone', 109.6, -20.4, W - 0.1], ['gi-kneel', 118, -23.8, W], ['gi-aim', 118, -30.2, W], ['gi-lead', 119.6, -26.8, W], ['gi-bazooka', 113, -4.8, W], ['gi-kneel', 114.8, -5.8, W],
  ['gi-prone', 109.6, 6.4, W], ['gi-kneel', 114.8, 4.2, W], ['gi-aim', 118.6, 4.6, W], ['gi-kneel', 128, -20.4, W], ['gi-aim', 131.4, -16.9, W], ['gi-prone', 108.4, 28, W], ['gi-prone', 107.6, 31, W + 0.1], ['gi-bazooka', 110.4, 33.8, W], ['gi-kneel', 111.6, 36.8, W],
  ['gi-aim', 123.8, 37, W], ['gi-kneel', 125.2, 40.47, W], ['gi-aim', 133.4, 22, W], ['gi-lead', 135, 14.2, W], ['gi-prone', 108.2, 52, W], ['gi-prone', 109.2, 55, W - 0.1], ['gi-kneel', 137, 34.2, W], ['gi-aim', 137.4, 39, W], ['gi-lead', 143, 4, W + 0.2], ['gi-kneel', 144.2, -3.4, W],
  // Gun line, aid post, command post
  ['gi-lead', 161, -25, W], ['gi-lead', 171.4, -10.6, W], ['gi-lead', 164, 27.6, 2.2], ['gi-kneel', 163.6, 38.6, 1], ['gi-lead', 168.4, 80.4, -1.2], ['gi-aim', 161.4, 80.6, W], ['gi-kneel', 184.6, 79.6, W], ['gi-lead', 192.6, 79.4, -1],
  // Along the railway bank
  ['gi-prone', 57.4, 71, N], ['gi-prone', 60, 71.2, N + 0.1], ['gi-kneel', 67.4, 73.4, N], ['gi-aim', 69.2, 74.2, N], ['gi-prone', 72.6, 71, N - 0.1], ['gi-bazooka', 77.8, 72.6, N], ['gi-kneel', 79.6, 73.2, N], ['gi-prone', 82.4, 71, N], ['gi-lead', 84.2, 79.2, N], ['gi-aim', 92.4, 73.8, N], ['gi-prone', 95, 71.2, N + 0.1], ['gi-prone', 98.4, 71, N], ['gi-kneel', 101, 72.4, N],
  ['gi-prone', 45, 71.2, N], ['gi-kneel', 42.6, 72.6, N], ['gi-aim', 36.4, 73.6, N], ['gi-lead', 39, 76, N], ['gi-aim', 120.4, 76, N, 0.55], ['gi-aim', 124, 78, N, 0.55], ['gi-kneel', 128, 76.4, N, 0.8], ['gi-aim', 131.4, 75.2, N, 0.55], ['gi-aim', 135, 76.8, N, 0.55],
  // At the blown bridge
  ['gi-lead', -13.8, 82, W], ['gi-kneel', -17.4, 80, W], ['gi-aim', -16.2, 89.2, W], ['gi-prone', -20, 78, W],
];

// [model, points, speed, [right, start] for each]
export const RUNNERS = [
  ['gi-run', [[143, -13], [131, -12.6], [118, -14], [111.6, -15.4]], 3.4, [[0, 0], [1.08, 0.06], [-1.35, 0.13], [0.4, 0.5]]],
  ['gi-run', [[141.6, 24.6], [130, 24.4], [120, 25], [115.4, 26.1]], 3.3, [[0, 0.2], [1.2, 0.27], [-1.2, 0.34]]],
  ['gi-run', [[140.4, 40.7], [132, 41.26], [127, 42.32], [115, 42.6]], 3.4, [[0, 0.4], [0.71, 0.46], [-0.72, 0.52]]],
  ['gi-run', [[141, 72.8], [131, 71.9], [117, 70.99], [106, 74.6], [99, 76]], 3.5, [[0, 0], [0.68, 0.05], [-0.67, 0.1], [0.48, 0.55]]],
  ['gi-run', [[20, 76.8], [34, 78], [50, 77.4], [55, 74.4]], 3.2, [[0, 0.1], [1, 0.17]]],
  ['ger-run', [[27, 16.8], [38, 16.8], [48, 15], [64, 15]], 3.2, [[0, 0], [0.8, 0.08]]],
  ['ger-run', [[33.6, 22], [33.4, 32], [33.6, 43]], 3, [[0, 0.3], [0.8, 0.42]]],
  ['ger-run', [[62, 34.4], [76, 34.8], [92, 34.6]], 3.2, [[0, 0.1], [0.9, 0.2], [0, 0.6]]],
  ['ger-run', [[-37, 9.6], [-28, 10.6], [-15, 13.42]], 3, [[0, 0.5], [0.9, 0.62]]],
];

// Farms outside the town
export const FARMS = [
  ['timber-house', 176, 74.4, 0, 0xc4b594], ['collapsed-house', 151, 75.5, 0.18, 0xa99c84],
  ['timber-house', -124, 34.5, E, 0xcdbf9f], ['timber-house', -126.5, -36, 0.3, 0xc4b594],
];
