// Scanning and harvesting. A scan costs fuel and takes time, and only a
// planet in range can be scanned. Harvest turns a revealed resource into
// credits. The gamble is the point: you pay before you know the value.
import { CONFIG } from './config.js';

export function nearestPlanetInRange(ship, planets) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of planets) {
    const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
    if (dist < CONFIG.scanRange && dist < bestDist) {
      best = planet;
      bestDist = dist;
    }
  }
  return best;
}

export function planetAtPoint(planets, x, y) {
  for (const planet of planets) {
    if (Math.hypot(planet.x - x, planet.y - y) < planet.radius + 26) return planet;
  }
  return null;
}

export function startScan(state, planet) {
  if (!planet || planet.scanned || state.scanning) return false;
  if (state.ship.fuel < CONFIG.scanFuelCost) {
    state.log.add('SCAN DENIED: not enough fuel to scan ' + planet.name + '.');
    return false;
  }
  state.ship.fuel -= CONFIG.scanFuelCost;
  state.scanning = { planet, progress: 0 };
  state.log.add('Scanning ' + planet.name + '... (' + CONFIG.scanFuelCost + ' fuel)');
  state.audio.blip(660, 0.08);
  return true;
}

export function updateScan(state, dt) {
  if (!state.scanning) return;
  const scan = state.scanning;
  scan.progress += dt / CONFIG.scanSeconds;
  if (scan.progress >= 1) {
    scan.planet.scanned = true;
    scan.planet.scanProgress = 1;
    state.log.add(
      scan.planet.name + ' surveyed: ' + scan.planet.resource.name +
      ' worth ' + scan.planet.resource.value + ' credits. Click it to harvest.',
    );
    state.audio.blip(880, 0.12);
    state.scanning = null;
  }
}

export function harvest(state, planet) {
  if (!planet || !planet.scanned || planet.harvested) return false;
  const dist = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y) - planet.radius;
  if (dist > CONFIG.scanRange) {
    state.log.add('Too far to harvest ' + planet.name + '. Fly closer.');
    return false;
  }
  planet.harvested = true;
  state.credits += planet.resource.value;
  state.log.add('Harvested ' + planet.resource.value + ' credits of ' + planet.resource.name + ' from ' + planet.name + '.');
  state.audio.blip(520, 0.15);
  return true;
}
