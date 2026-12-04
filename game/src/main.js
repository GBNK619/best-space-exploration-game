// Game loop and state for STARFALL SURVEYOR. Owns the clock, the win
// and lose checks, and wiring input to scanning, harvesting and anomalies.
// Rendering lives in render.js, movement in ship.js, rules in scan.js.
import { CONFIG } from './config.js';
import { createWorld, allPlanetsSurveyed } from './world.js';
import { createShip, updateShip, checkAsteroidHits } from './ship.js';
import { nearestPlanetInRange, planetAtPoint, startScan, updateScan, harvest } from './scan.js';
import { nearestAnomalyInRange, answerAnomaly, updateAnomalies } from './anomalies.js';
import { createLog, addLogEntry } from './log.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const shotName = params.get('shot');
const shotMode = shotName === 'cover' || shotName === 'scan' || shotName === 'discovery';

function newState(seed) {
  const world = createWorld(seed);
  const log = createLog();
  const state = {
    world,
    ship: createShip(),
    log,
    audio: createAudio(),
    credits: 0,
    timeLeft: CONFIG.missionSeconds,
    status: 'playing',
    winReason: '',
    loseReason: '',
    scanning: null,
    nearPlanet: null,
    nearAnomaly: null,
  };
  state.log.add = (text) => addLogEntry(state.log, text);
  addLogEntry(log, 'Mission start: survey 6 planets or reach 5000 credits.');
  addLogEntry(log, 'Tip: scanning costs 8 fuel. Only scan what is worth it.');
  return state;
}

let seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 100000) + 1;
let state = newState(seed);
const input = createInput(canvas);

if (shotMode) {
  applyShot(state, shotName);
}

function restart() {
  seed = Math.floor(Math.random() * 100000) + 1;
  state = newState(seed);
  if (shotMode) applyShot(state, shotName);
}

function handleClick(click) {
  if (state.status !== 'playing') return;
  const planet = planetAtPoint(state.world.planets, click.x, click.y);
  if (planet) {
    if (!planet.scanned) {
      const dist = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y) - planet.radius;
      if (dist <= CONFIG.scanRange) startScan(state, planet);
      else state.log.add('Too far to scan ' + planet.name + '. Fly within range.');
    } else {
      harvest(state, planet);
    }
    return;
  }
  for (const anomaly of state.world.anomalies) {
    if (!anomaly.resolved && Math.hypot(anomaly.x - click.x, anomaly.y - click.y) < 46) {
      const dist = Math.hypot(anomaly.x - state.ship.x, anomaly.y - state.ship.y);
      if (dist < 200) answerAnomaly(state, anomaly);
      else state.log.add('Too far to answer ' + anomaly.name + '. Fly closer.');
      return;
    }
  }
}

let last = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  if (input.muteKey) {
    input.muteKey = false;
    const muted = state.audio.toggleMute();
    state.log.add(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.restartKey) {
    input.restartKey = false;
    restart();
  }

  if (state.status === 'playing' && !shotMode) {
    state.timeLeft -= dt;
    updateShip(state.ship, input, dt);
    checkAsteroidHits(state.ship, state.world.asteroids, (rock) => {
      state.log.add('Asteroid hit! Hull scraped, -3 fuel.');
      state.audio.blip(160, 0.2);
    });
    updateAnomalies(state.world, dt);
    updateScan(state, dt);

    state.nearPlanet = nearestPlanetInRange(state.ship, state.world.planets);
    state.nearAnomaly = nearestAnomalyInRange(state.ship, state.world.anomalies);

    if (input.scanKey) {
      input.scanKey = false;
      if (state.nearPlanet) startScan(state, state.nearPlanet);
      else if (state.nearAnomaly) answerAnomaly(state, state.nearAnomaly);
    }
    if (input.harvestKey) {
      input.harvestKey = false;
      if (state.nearPlanet) harvest(state, state.nearPlanet);
    }
    if (input.click) {
      const click = input.click;
      input.click = null;
      state.audio.ensure();
      handleClick(click);
    }

    if (state.credits >= CONFIG.creditTarget) {
      state.status = 'won';
      state.winReason = 'Credit target reached: ' + state.credits + ' credits banked.';
      state.audio.blip(880, 0.3);
    } else if (allPlanetsSurveyed(state.world)) {
      state.status = 'won';
      state.winReason = 'All 6 planets surveyed. The sector map is complete.';
      state.audio.blip(880, 0.3);
    } else if (state.ship.fuel <= 0) {
      state.status = 'lost';
      state.loseReason = 'Fuel exhausted, drifting in the dark. The survey is over.';
    } else if (state.timeLeft <= 0) {
      state.status = 'lost';
      state.loseReason = 'Mission clock expired before the survey finished.';
    }
  } else if (shotMode) {
    updateAnomalies(state.world, dt);
    if (state.scanning) {
      state.scanning.progress = Math.min(1, state.scanning.progress + dt * 0.12);
    }
    state.nearPlanet = null;
    state.nearAnomaly = null;
    input.click = null;
    input.scanKey = false;
    input.harvestKey = false;
  }

  render(ctx, state, elapsed);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
window.__starfallReady = true;
