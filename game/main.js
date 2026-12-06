// main.js: wires STARFALL SURVEYOR together.
// One job: own the live game state, feed mouse and keyboard input into ship.js,
// and keep ui.js drawing. The galaxy is seeded, so the first frame is always
// the same dense 512-sector map the cover screenshot needs.

import { GALAXY_COLS, GALAXY_ROWS, generateGalaxy, mulberry32, sectorCol, sectorIndex, sectorRow } from './galaxy.js';
import {
  HOME_SECTOR,
  buyUpgrade,
  createShip,
  harvestFuel,
  refuelAtStation,
  repairAtStation,
  scanCurrentSector,
  travelTo,
} from './ship.js';
import { buttonAtPoint, draw, sectorAtPoint, stationButtons } from './ui.js';

const EVENT_SEED = 777001;

function newSurvey() {
  const galaxy = generateGalaxy();
  galaxy[HOME_SECTOR].surveyed = true;
  return {
    galaxy,
    ship: createShip(),
    log: [
      'Survey ship Kestrel launched from Port Meridian.',
      '512 sectors charted. 25 relic signatures lost in the dark.',
      'Scan planets, bank samples, spend them at stations. Watch the fuel.',
    ],
  };
}

let state = newSurvey();
let eventRng = mulberry32(EVENT_SEED);
let hoverId = -1;
let frame = 0;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function pointerSector(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  return { x, y, id: sectorAtPoint(x, y) };
}

canvas.addEventListener('mousemove', (event) => {
  hoverId = pointerSector(event).id;
});

canvas.addEventListener('click', (event) => {
  const { x, y, id } = pointerSector(event);
  const button = buttonAtPoint(stationButtons(state), x, y);
  if (button === 'refuel') refuelAtStation(state);
  else if (button === 'repair') repairAtStation(state);
  else if (button === 'engine' || button === 'scanner' || button === 'shields') buyUpgrade(state, button);
  else if (id >= 0) travelTo(state, id, eventRng);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'r') {
    state = newSurvey();
    eventRng = mulberry32(EVENT_SEED);
    return;
  }
  if (key === 's') {
    scanCurrentSector(state);
    return;
  }
  if (key === 'f') {
    harvestFuel(state);
    return;
  }
  const col = sectorCol(state.ship.sectorId);
  const row = sectorRow(state.ship.sectorId);
  let nextCol = col;
  let nextRow = row;
  if (key === 'arrowleft' || key === 'a') nextCol--;
  else if (key === 'arrowright' || key === 'd') nextCol++;
  else if (key === 'arrowup' || key === 'w') nextRow--;
  else if (key === 'arrowdown') nextRow++;
  else return;
  event.preventDefault();
  if (nextCol < 0 || nextCol >= GALAXY_COLS || nextRow < 0 || nextRow >= GALAXY_ROWS) return;
  travelTo(state, sectorIndex(nextCol, nextRow), eventRng);
});

function loop() {
  frame++;
  draw(ctx, state, hoverId, frame);
  requestAnimationFrame(loop);
}

window.STARFALL = state;
requestAnimationFrame(loop);
