// ship.js: the survey ship and every rule that moves it.
// One job: own the ship state and the actions (jump, scan, harvest, upgrade),
// including anomaly outcomes and the win and loss checks. No drawing here.

import {
  ANOMALY_TYPES,
  PLANET_CLASSES,
  RELIC_COUNT,
  sectorDistance,
  sectorIndex,
} from './galaxy.js';

export const HOME_SECTOR = sectorIndex(8, 4);
export const UPGRADE_COSTS = { engine: 12, scanner: 10, shields: 10 };
export const UPGRADE_MAX = 3;

export function createShip() {
  return {
    sectorId: HOME_SECTOR,
    fuel: 120,
    fuelMax: 120,
    hull: 100,
    hullMax: 100,
    samples: 0,
    surveyed: 1,
    relics: 0,
    upgrades: { engine: 0, scanner: 0, shields: 0 },
    over: false,
    won: false,
    lostReason: '',
  };
}

export function jumpRange(ship) {
  return 3 + ship.upgrades.engine;
}

export function jumpCost(ship, fromId, toId) {
  if (fromId === toId) return 0;
  return Math.max(1, Math.round(sectorDistance(fromId, toId) * 2));
}

export function scanCost(ship) {
  return ship.upgrades.scanner >= 2 ? 0 : 3;
}

function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}

/** Resolve the anomaly waiting in a sector the ship just entered. */
function resolveAnomaly(state, sector, rng) {
  const { ship } = state;
  if (sector.anomaly < 0) return;
  const kind = ANOMALY_TYPES[sector.anomaly].id;
  if (kind === 'ion-storm') {
    const raw = 8 + Math.floor(rng() * 8);
    const damage = Math.max(2, raw - ship.upgrades.shields * 3);
    ship.hull -= damage;
    pushLog(state, `Ion storm in ${sector.name}: hull -${damage}.`);
  } else if (kind === 'gravity-well') {
    const drag = 4 + Math.floor(rng() * 5);
    ship.fuel = Math.max(0, ship.fuel - drag);
    pushLog(state, `Gravity well in ${sector.name}: burned ${drag} extra fuel escaping.`);
  } else {
    const stolen = Math.min(ship.samples, 3 + Math.floor(rng() * 5));
    ship.samples -= stolen;
    pushLog(state, `Pirate signal in ${sector.name}: raiders took ${stolen} samples.`);
  }
  sector.anomaly = -1;
}

/** Jump the ship to a sector. Returns false and logs why when the jump is illegal. */
export function travelTo(state, targetId, rng) {
  const { ship, galaxy } = state;
  if (ship.over || ship.won) return false;
  if (targetId === ship.sectorId) return false;
  const dist = sectorDistance(ship.sectorId, targetId);
  if (dist > jumpRange(ship)) {
    pushLog(state, 'Too far: that sector is outside jump range.');
    return false;
  }
  const cost = jumpCost(ship, ship.sectorId, targetId);
  if (cost > ship.fuel) {
    pushLog(state, `Not enough fuel: the jump needs ${cost}, tanks hold ${ship.fuel}.`);
    return false;
  }
  ship.fuel -= cost;
  ship.sectorId = targetId;
  const sector = galaxy[targetId];
  if (!sector.surveyed) {
    sector.surveyed = true;
    ship.surveyed++;
  }
  pushLog(state, `Jumped to ${sector.name}. Fuel -${cost}.`);
  resolveAnomaly(state, sector, rng);
  checkEnd(state);
  return true;
}

/** Scan the planet in the current sector: samples, and a relic when one is buried there. */
export function scanCurrentSector(state) {
  const { ship, galaxy } = state;
  if (ship.over || ship.won) return false;
  const sector = galaxy[ship.sectorId];
  if (!sector.hasPlanet) {
    pushLog(state, `${sector.name} holds no planet to scan.`);
    return false;
  }
  if (sector.scanned) {
    pushLog(state, `${sector.name} is already scanned.`);
    return false;
  }
  const cost = scanCost(ship);
  if (cost > ship.fuel) {
    pushLog(state, 'Not enough fuel to run the scanner.');
    return false;
  }
  ship.fuel -= cost;
  sector.scanned = true;
  const planet = PLANET_CLASSES[sector.planetClass];
  ship.samples += planet.samples;
  pushLog(state, `Scanned ${planet.name} at ${sector.name}: +${planet.samples} samples.`);
  if (sector.hasRelic && !sector.relicTaken) {
    sector.relicTaken = true;
    ship.relics++;
    pushLog(state, `RELIC RECOVERED at ${sector.name}: ${ship.relics} of ${RELIC_COUNT}.`);
  }
  checkEnd(state);
  return true;
}

/** Take the fuel cache in the current sector, if one is still there. */
export function harvestFuel(state) {
  const { ship, galaxy } = state;
  if (ship.over || ship.won) return false;
  const sector = galaxy[ship.sectorId];
  if (sector.fuelCache <= 0) {
    pushLog(state, `No fuel cache left in ${sector.name}.`);
    return false;
  }
  const taken = Math.min(sector.fuelCache, ship.fuelMax - ship.fuel);
  sector.fuelCache -= taken;
  ship.fuel += taken;
  pushLog(state, `Harvested ${taken} fuel from the cache in ${sector.name}.`);
  return true;
}

/** Refuel at a station: free, back to full tanks. */
export function refuelAtStation(state) {
  const { ship, galaxy } = state;
  if (!galaxy[ship.sectorId].isStation || ship.over) return false;
  const added = ship.fuelMax - ship.fuel;
  ship.fuel = ship.fuelMax;
  pushLog(state, `Station refuel complete: +${added} fuel.`);
  return true;
}

/** Repair at a station: 5 samples buy back 25 hull. */
export function repairAtStation(state) {
  const { ship, galaxy } = state;
  if (!galaxy[ship.sectorId].isStation || ship.over) return false;
  if (ship.samples < 5) {
    pushLog(state, 'Repairs cost 5 samples.');
    return false;
  }
  if (ship.hull >= ship.hullMax) {
    pushLog(state, 'Hull is already whole.');
    return false;
  }
  ship.samples -= 5;
  ship.hull = Math.min(ship.hullMax, ship.hull + 25);
  pushLog(state, 'Station crews patched the hull: +25.');
  return true;
}

/** Buy one upgrade level at a station: engine, scanner or shields. */
export function buyUpgrade(state, kind) {
  const { ship, galaxy } = state;
  if (!galaxy[ship.sectorId].isStation || ship.over) return false;
  const level = ship.upgrades[kind];
  if (level >= UPGRADE_MAX) {
    pushLog(state, `${kind} is already at maximum level.`);
    return false;
  }
  const cost = UPGRADE_COSTS[kind] * (level + 1);
  if (ship.samples < cost) {
    pushLog(state, `The ${kind} upgrade needs ${cost} samples.`);
    return false;
  }
  ship.samples -= cost;
  ship.upgrades[kind]++;
  pushLog(state, `Installed ${kind} level ${ship.upgrades[kind]}.`);
  return true;
}

function checkEnd(state) {
  const { ship } = state;
  if (ship.relics >= RELIC_COUNT) {
    ship.won = true;
    pushLog(state, 'All 25 relics recovered. The survey is complete.');
    return;
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
    ship.over = true;
    ship.lostReason = 'The hull gave way under anomaly damage.';
  } else if (ship.fuel <= 0) {
    ship.fuel = 0;
    ship.over = true;
    ship.lostReason = 'The tanks ran dry between the stars.';
  }
}
