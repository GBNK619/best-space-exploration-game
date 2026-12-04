// Scripted demo states for the screenshots. These are real states of the
// real game, reached by setting the same fields a player would change by
// playing: scans, harvests, log lines, fuel, credits and time. Log lines
// are built from the sector's actual resources, so the log always agrees
// with the labels on the planets. The game loop keeps drawing them, so
// each shot is a live render, not a mock.
import { addLogEntry } from './log.js';

function setLog(state, lines) {
  state.log.entries = [];
  for (let i = lines.length - 1; i >= 0; i--) {
    addLogEntry(state.log, lines[i]);
  }
}

function scanPlanet(state, index, harvested) {
  const planet = state.world.planets[index];
  planet.scanned = true;
  planet.harvested = !!harvested;
}

function surveyedLine(planet) {
  return planet.name + ' surveyed: ' + planet.resource.name + ' worth ' + planet.resource.value + ' credits. Click it to harvest.';
}

function harvestedLine(planet) {
  return 'Harvested ' + planet.resource.value + ' credits of ' + planet.resource.name + ' from ' + planet.name + '.';
}

function placeShipNear(state, planet, dx, dy) {
  state.ship.x = planet.x + dx;
  state.ship.y = planet.y + dy;
  state.ship.angle = Math.atan2(planet.y - state.ship.y, planet.x - state.ship.x);
  state.ship.vx = 40;
  state.ship.vy = -20;
  state.ship.thrusting = true;
}

export function applyShot(state, name) {
  const world = state.world;
  const p = world.planets;
  if (name === 'cover') {
    state.credits = 1240;
    state.ship.fuel = 72;
    state.timeLeft = 284;
    scanPlanet(state, 0, false);
    scanPlanet(state, 1, true);
    const ostran = p[2];
    state.ship.x = 400;
    state.ship.y = 330;
    state.ship.angle = Math.atan2(p[1].y - state.ship.y, p[1].x - state.ship.x);
    state.ship.vx = 40;
    state.ship.vy = -20;
    state.ship.thrusting = true;
    state.scanning = { planet: ostran, progress: 0.45 };
    world.anomalies[0].resolved = true;
    world.anomalies[0].outcome = 'bonus';
    setLog(state, [
      'Scanning OSTRAN... (8 fuel)',
      surveyedLine(p[1]),
      harvestedLine(p[1]),
      'Signal K-7 answered: friendly chart shared. +250 credits.',
      surveyedLine(p[0]),
    ]);
  } else if (name === 'scan') {
    state.credits = 860;
    state.ship.fuel = 64;
    state.timeLeft = 231;
    scanPlanet(state, 4, true);
    const velkha = p[3];
    placeShipNear(state, velkha, 150, -90);
    state.scanning = { planet: velkha, progress: 0.62 };
    setLog(state, [
      'Scanning VELKHA... (8 fuel)',
      surveyedLine(p[4]),
      harvestedLine(p[4]),
      'Signal V-3 answered: the signal siphoned power. -10 fuel.',
    ]);
  } else if (name === 'discovery') {
    state.credits = 4860;
    state.ship.fuel = 34;
    state.timeLeft = 96;
    scanPlanet(state, 0, true);
    scanPlanet(state, 1, true);
    scanPlanet(state, 2, true);
    scanPlanet(state, 3, true);
    scanPlanet(state, 4, false);
    scanPlanet(state, 5, true);
    world.anomalies[0].resolved = true;
    world.anomalies[0].outcome = 'cache';
    world.anomalies[1].resolved = true;
    world.anomalies[1].outcome = 'bonus';
    const ibyss = p[5];
    state.ship.x = ibyss.x - 150;
    state.ship.y = ibyss.y - 100;
    state.ship.angle = Math.atan2(ibyss.y - state.ship.y, ibyss.x - state.ship.x);
    state.ship.thrusting = false;
    setLog(state, [
      surveyedLine(p[5]),
      'Signal R-9 answered: a hidden cache revealed. +600 credits.',
      harvestedLine(p[0]),
      surveyedLine(p[3]),
      'Signal K-7 answered: friendly chart shared. +250 credits.',
      harvestedLine(p[1]),
      surveyedLine(p[2]),
      'Mission start: survey 6 planets or reach 5000 credits.',
    ]);
  }
}
