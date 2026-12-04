// Sector generation: planets, drifting asteroids, alien signal anomalies
// and the background starfield. Nothing here knows about input or drawing.
import { CONFIG } from './config.js';
import { mulberry32, pick, range, intRange } from './random.js';

const PLANET_NAMES = ['TALOS', 'MIRELL', 'OSTRAN', 'VELKHA', 'SARN', 'IBYSS'];
const RESOURCES = [
  { name: 'Ferrite ore', value: 420, color: '#c98a5a' },
  { name: 'Xenon gas', value: 560, color: '#7dd7ff' },
  { name: 'Cryo ice', value: 480, color: '#bfe9ff' },
  { name: 'Auric ore', value: 1150, color: '#ffd34d' },
  { name: 'Bio spores', value: 780, color: '#7dff9b' },
  { name: 'Relic shards', value: 980, color: '#c58cff' },
];
const PLANET_COLORS = ['#d96b4f', '#4f9fd8', '#7fb069', '#c9a227', '#8e6fc0', '#4fd8c2'];
const ANOMALY_NAMES = ['Signal K-7', 'Signal V-3', 'Signal R-9'];

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const shuffled = [...RESOURCES].sort(() => rand() - 0.5);

  const planets = PLANET_NAMES.map((name, i) => {
    const resource = shuffled[i % shuffled.length];
    return {
      id: i,
      name,
      x: 150 + (i % 3) * 390 + range(rand, -20, 20),
      y: i < 3 ? 250 + range(rand, -30, 30) : 520 + range(rand, -30, 30),
      radius: intRange(rand, 34, 48),
      color: PLANET_COLORS[i % PLANET_COLORS.length],
      resource,
      scanned: false,
      harvested: false,
      scanProgress: 0,
      ring: range(rand, 0, Math.PI * 2),
    };
  });

  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    asteroids.push({
      x: range(rand, 80, CONFIG.width - 80),
      y: range(rand, 170, CONFIG.height - 90),
      vx: range(rand, -14, 14),
      vy: range(rand, -10, 10),
      radius: intRange(rand, 8, 16),
      spin: range(rand, -1, 1),
      angle: range(rand, 0, Math.PI * 2),
    });
  }

  const anomalies = ANOMALY_NAMES.map((name, i) => ({
    id: i,
    name,
    x: 280 + i * 240 + range(rand, -20, 20),
    y: i === 0 ? 170 + range(rand, -10, 10) : 385 + range(rand, -15, 15),
    radius: 16,
    resolved: false,
    outcome: null,
    pulse: range(rand, 0, Math.PI * 2),
  }));

  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({
      x: rand() * CONFIG.width,
      y: rand() * CONFIG.height,
      size: range(rand, 0.6, 2.2),
      twinkle: range(rand, 0, Math.PI * 2),
      bright: rand() > 0.85,
    });
  }

  const nebulas = [];
  for (let i = 0; i < 4; i++) {
    nebulas.push({
      x: rand() * CONFIG.width,
      y: range(rand, 120, CONFIG.height - 80),
      radius: range(rand, 150, 260),
      color: pick(rand, ['rgba(64, 80, 180, 0.10)', 'rgba(120, 60, 160, 0.09)', 'rgba(30, 120, 140, 0.09)']),
    });
  }

  return { seed, planets, asteroids, anomalies, stars, nebulas, rand };
}

export function planetsSurveyed(world) {
  return world.planets.filter((p) => p.scanned).length;
}

export function allPlanetsSurveyed(world) {
  return world.planets.every((p) => p.scanned);
}
