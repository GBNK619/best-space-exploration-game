// galaxy.js: the seeded galaxy of STARFALL SURVEYOR.
// One job: build the same 512-sector galaxy on every load (mulberry32, fixed seed),
// with 9 planet classes, 3 anomaly types, 14 stations and exactly 25 lost relics.

export const GALAXY_SEED = 20261204;
export const GALAXY_COLS = 32;
export const GALAXY_ROWS = 16;
export const SECTOR_COUNT = GALAXY_COLS * GALAXY_ROWS;
export const RELIC_COUNT = 25;
export const STATION_COUNT = 14;

export const PLANET_CLASSES = [
  { name: 'Ember World', color: '#ff7847', ring: false, samples: 6 },
  { name: 'Ocean World', color: '#3fa7ff', ring: false, samples: 5 },
  { name: 'Verdant World', color: '#58d68a', ring: false, samples: 5 },
  { name: 'Barren Rock', color: '#b8a88f', ring: false, samples: 3 },
  { name: 'Crystal World', color: '#c792ff', ring: false, samples: 8 },
  { name: 'Gas Giant', color: '#ffb84d', ring: true, samples: 4 },
  { name: 'Ice World', color: '#bfe9ff', ring: false, samples: 4 },
  { name: 'Jungle World', color: '#2fae5f', ring: false, samples: 6 },
  { name: 'Ancient Ruin World', color: '#ffd94d', ring: true, samples: 10 },
];

export const ANOMALY_TYPES = [
  { id: 'ion-storm', name: 'Ion Storm', color: '#ff4d6d' },
  { id: 'gravity-well', name: 'Gravity Well', color: '#b388ff' },
  { id: 'pirate-signal', name: 'Pirate Signal', color: '#ff9f1c' },
];

const NAME_A = ['Ke', 'Ve', 'An', 'Tor', 'Mi', 'Sa', 'Or', 'Bel', 'Cas', 'Rho', 'Nu', 'Ze'];
const NAME_B = ['strel', 'ga', 'dor', 'mir', 'nos', 'lia', 'phar', 'tis', 'gon', 'rex', 'une', 'ara'];

/** A small deterministic RNG: the same seed always yields the same galaxy. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sectorIndex(col, row) {
  return row * GALAXY_COLS + col;
}

export function sectorCol(id) {
  return id % GALAXY_COLS;
}

export function sectorRow(id) {
  return Math.floor(id / GALAXY_COLS);
}

/** Straight-line sector distance, the number jump fuel is priced from. */
export function sectorDistance(a, b) {
  const dx = sectorCol(a) - sectorCol(b);
  const dy = sectorRow(a) - sectorRow(b);
  return Math.sqrt(dx * dx + dy * dy);
}

function starName(rng, id) {
  const a = NAME_A[Math.floor(rng() * NAME_A.length)];
  const b = NAME_B[Math.floor(rng() * NAME_B.length)];
  return `${a}${b} ${id + 1}`;
}

/**
 * Build the galaxy. Sector 136 (col 8, row 4) is Port Meridian, the home station:
 * always safe, always a station, never an anomaly. Relics sit only on planets,
 * spread at least 3 sectors apart so the survey must cross the whole map.
 */
export function generateGalaxy(seed = GALAXY_SEED) {
  const rng = mulberry32(seed);
  const sectors = [];
  for (let id = 0; id < SECTOR_COUNT; id++) {
    const hasPlanet = rng() < 0.58;
    sectors.push({
      id,
      name: starName(rng, id),
      hasPlanet,
      planetClass: hasPlanet ? Math.floor(rng() * PLANET_CLASSES.length) : -1,
      fuelCache: rng() < 0.16 ? 20 + Math.floor(rng() * 16) : 0,
      anomaly: rng() < 0.13 ? Math.floor(rng() * ANOMALY_TYPES.length) : -1,
      hasRelic: false,
      relicTaken: false,
      isStation: false,
      scanned: false,
      surveyed: false,
    });
  }

  const home = sectors[sectorIndex(8, 4)];
  home.isStation = true;
  home.anomaly = -1;
  home.hasPlanet = true;
  home.planetClass = 1;

  let stations = 1;
  while (stations < STATION_COUNT) {
    const pick = sectors[Math.floor(rng() * SECTOR_COUNT)];
    if (pick.isStation || pick.anomaly >= 0) continue;
    pick.isStation = true;
    pick.anomaly = -1;
    stations++;
  }

  let relics = 0;
  let guard = 0;
  while (relics < RELIC_COUNT && guard < 4000) {
    guard++;
    const pick = sectors[Math.floor(rng() * SECTOR_COUNT)];
    if (!pick.hasPlanet || pick.hasRelic || pick.isStation) continue;
    let clear = true;
    for (const other of sectors) {
      if (other.hasRelic && sectorDistance(pick.id, other.id) < 3) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    pick.hasRelic = true;
    relics++;
  }
  return sectors;
}
