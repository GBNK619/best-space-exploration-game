// ui.js: every pixel of STARFALL SURVEYOR.
// One job: draw the game on a 1280x800 canvas. The first screen is the product:
// a dense 512-sector star map filling the frame, the giant hero figure
// "512 SECTORS", and a HUD whose counters stay legible at thumbnail size.

import {
  ANOMALY_TYPES,
  GALAXY_COLS,
  GALAXY_ROWS,
  PLANET_CLASSES,
  RELIC_COUNT,
  mulberry32,
  sectorCol,
  sectorDistance,
  sectorRow,
} from './galaxy.js';
import { jumpCost, jumpRange } from './ship.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const MAP_X = 16;
const MAP_Y = 116;
const MAP_W = 920;
const MAP_H = 568;
const CELL_W = MAP_W / GALAXY_COLS;
const CELL_H = MAP_H / GALAXY_ROWS;

const HUD_X = 952;
const HUD_W = 312;
const LOG_Y = 696;

const INK = '#eaf6ff';
const DIM = '#9fd8ff';
const AMBER = '#ffd94d';
const PANEL = '#0a1626';
const PANEL_EDGE = '#1e3a55';

export function sectorCenter(id) {
  return {
    x: MAP_X + (sectorCol(id) + 0.5) * CELL_W,
    y: MAP_Y + (sectorRow(id) + 0.5) * CELL_H,
  };
}

export function sectorAtPoint(x, y) {
  if (x < MAP_X || x >= MAP_X + MAP_W || y < MAP_Y || y >= MAP_Y + MAP_H) return -1;
  const col = Math.floor((x - MAP_X) / CELL_W);
  const row = Math.floor((y - MAP_Y) / CELL_H);
  return row * GALAXY_COLS + col;
}

/** The station buttons currently on the HUD, with their click rectangles. */
export function stationButtons(state) {
  const { ship, galaxy } = state;
  if (!galaxy[ship.sectorId].isStation || ship.over || ship.won) return [];
  const defs = [
    { id: 'refuel', label: 'REFUEL (FREE)' },
    { id: 'repair', label: 'REPAIR HULL (5 SAMPLES)' },
    { id: 'engine', label: 'UPGRADE ENGINE' },
    { id: 'scanner', label: 'UPGRADE SCANNER' },
    { id: 'shields', label: 'UPGRADE SHIELDS' },
  ];
  return defs.map((d, i) => ({
    ...d,
    x: HUD_X + 12,
    y: 452 + i * 46,
    w: HUD_W - 24,
    h: 38,
  }));
}

export function buttonAtPoint(buttons, x, y) {
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx, frame) {
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const nebula = mulberry32(7);
  const tints = ['rgba(46,92,180,0.13)', 'rgba(120,52,180,0.10)', 'rgba(16,120,130,0.10)'];
  for (let i = 0; i < 14; i++) {
    const x = nebula() * VIEW_W;
    const y = nebula() * VIEW_H;
    const r = 90 + nebula() * 200;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, tints[i % tints.length]);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const stars = mulberry32(99);
  for (let i = 0; i < 300; i++) {
    const x = stars() * VIEW_W;
    const y = stars() * VIEW_H;
    const tw = 0.45 + 0.35 * Math.sin(frame * 0.04 + i * 1.7);
    ctx.fillStyle = `rgba(255,255,255,${(0.25 + tw * 0.5).toFixed(3)})`;
    const s = stars() < 0.12 ? 2 : 1;
    ctx.fillRect(x, y, s, s);
  }
}

function drawSector(ctx, state, sector, frame) {
  const { ship } = state;
  const c = sectorCenter(sector.id);
  const inRange = sectorDistance(ship.sectorId, sector.id) <= jumpRange(ship);
  if (sector.hasPlanet) {
    const planet = PLANET_CLASSES[sector.planetClass];
    const r = 6 + (sector.planetClass % 4);
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fillStyle = planet.color;
    ctx.globalAlpha = sector.scanned || inRange ? 1 : 0.75;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (planet.ring) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, r + 5, (r + 5) * 0.38, -0.4, 0, Math.PI * 2);
      ctx.strokeStyle = planet.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    if (sector.hasRelic && !sector.relicTaken) {
      const d = r + 8 + Math.sin(frame * 0.06 + sector.id) * 1.2;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - d);
      ctx.lineTo(c.x + d, c.y);
      ctx.lineTo(c.x, c.y + d);
      ctx.lineTo(c.x - d, c.y);
      ctx.closePath();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(160,200,255,0.5)';
    ctx.fillRect(c.x - 1, c.y - 1, 2, 2);
  }
  if (sector.isStation) {
    ctx.strokeStyle = '#37e0ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - 10, c.y - 10, 20, 20);
    ctx.beginPath();
    ctx.moveTo(c.x - 5, c.y);
    ctx.lineTo(c.x + 5, c.y);
    ctx.moveTo(c.x, c.y - 5);
    ctx.lineTo(c.x, c.y + 5);
    ctx.stroke();
  }
  if (sector.anomaly >= 0 && (sector.surveyed || inRange)) {
    ctx.beginPath();
    ctx.moveTo(c.x + 9, c.y - 11);
    ctx.lineTo(c.x + 14, c.y - 3);
    ctx.lineTo(c.x + 4, c.y - 3);
    ctx.closePath();
    ctx.fillStyle = ANOMALY_TYPES[sector.anomaly].color;
    ctx.fill();
  }
  if (sector.fuelCache > 0 && sector.surveyed) {
    ctx.fillStyle = '#5dff8f';
    ctx.fillRect(c.x - 9, c.y + 7, 4, 4);
  }
}

function drawShip(ctx, state, frame) {
  const { ship } = state;
  const c = sectorCenter(ship.sectorId);
  const range = jumpRange(ship);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, range * CELL_W, range * CELL_H, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(55,224,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 15 + Math.sin(frame * 0.08) * 3;
  ctx.beginPath();
  ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(55,224,255,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c.x + 11, c.y);
  ctx.lineTo(c.x - 8, c.y - 8);
  ctx.lineTo(c.x - 4, c.y);
  ctx.lineTo(c.x - 8, c.y + 8);
  ctx.closePath();
  ctx.fillStyle = '#37e0ff';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawHeader(ctx) {
  ctx.fillStyle = INK;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('STARFALL SURVEYOR', MAP_X, 40);
  ctx.fillStyle = AMBER;
  ctx.font = '800 58px system-ui, sans-serif';
  ctx.fillText('512 SECTORS', MAP_X, 100);
  ctx.fillStyle = DIM;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('9 PLANET CLASSES - 25 RELICS - 3 ANOMALIES - 14 STATIONS', 420, 96);
}

function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = '#12283f';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 12);
}

/** Truncate text with an ellipsis so it never exceeds maxWidth at the current font. */
function truncateToFit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}...`).width > maxWidth) t = t.slice(0, -1);
  return `${t}...`;
}

/** Set the font, shrinking the size down from startSize until text fits maxWidth. */
function shrinkFontToFit(ctx, text, weight, startSize, maxWidth) {
  let size = startSize;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  while (size > 9 && ctx.measureText(text).width > maxWidth) {
    size -= 0.5;
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  }
}

function drawHud(ctx, state, hoverId) {
  const { ship, galaxy } = state;
  ctx.fillStyle = PANEL;
  roundRect(ctx, HUD_X, 16, HUD_W, 664, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  const x = HUD_X + 16;
  let y = 52;
  ctx.fillStyle = INK;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('SURVEY SHIP KESTREL', x, y);
  y += 40;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('FUEL', x, y);
  ctx.fillStyle = INK;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`${ship.fuel}`, x + 70, y + 2);
  bar(ctx, x, y + 10, HUD_W - 32, ship.fuel / ship.fuelMax, ship.fuel > 30 ? '#5dff8f' : '#ff4d6d');
  y += 48;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('HULL', x, y);
  ctx.fillStyle = INK;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`${ship.hull}`, x + 70, y + 2);
  bar(ctx, x, y + 10, HUD_W - 32, ship.hull / ship.hullMax, ship.hull > 30 ? '#37e0ff' : '#ff4d6d');
  y += 54;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('SAMPLES', x, y);
  ctx.fillText('SURVEYED', x + 150, y);
  ctx.fillStyle = INK;
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(`${ship.samples}`, x, y + 38);
  ctx.fillText(`${ship.surveyed} / 512`, x + 150, y + 38);
  y += 66;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('RELICS RECOVERED', x, y);
  ctx.fillStyle = AMBER;
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(`${ship.relics} / ${RELIC_COUNT}`, x, y + 38);
  for (let i = 0; i < RELIC_COUNT; i++) {
    const px = x + (i % 13) * 21;
    const py = y + 56 + Math.floor(i / 13) * 16;
    ctx.beginPath();
    ctx.moveTo(px + 6, py);
    ctx.lineTo(px + 12, py + 6);
    ctx.lineTo(px + 6, py + 12);
    ctx.lineTo(px, py + 6);
    ctx.closePath();
    if (i < ship.relics) {
      ctx.fillStyle = AMBER;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,217,77,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  y += 98;
  ctx.fillStyle = DIM;
  const upgradesLine = `ENGINE LV ${ship.upgrades.engine}  SCANNER LV ${ship.upgrades.scanner}  SHIELDS LV ${ship.upgrades.shields}`;
  shrinkFontToFit(ctx, upgradesLine, 600, 13, HUD_W - 32);
  ctx.fillText(upgradesLine, x, y);
  y += 26;
  const focus = galaxy[hoverId >= 0 ? hoverId : ship.sectorId];
  ctx.fillStyle = INK;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(focus.name.toUpperCase(), x, y);
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  let line = 'NO PLANET';
  if (focus.hasPlanet) {
    line = focus.scanned ? PLANET_CLASSES[focus.planetClass].name.toUpperCase() : 'UNSCANNED PLANET (PRESS S)';
  }
  if (focus.isStation) line += '  -  STATION';
  if (focus.hasRelic && !focus.relicTaken) line += '  -  RELIC SIGNATURE';
  ctx.fillText(truncateToFit(ctx, line, HUD_W - 32), x, y + 21);
  const cost = jumpCost(ship, ship.sectorId, focus.id);
  const dist = sectorDistance(ship.sectorId, focus.id);
  ctx.fillText(
    focus.id === ship.sectorId ? 'YOU ARE HERE' : dist <= jumpRange(ship) ? `JUMP COST ${cost} FUEL` : 'OUT OF JUMP RANGE',
    x,
    y + 41,
  );
  const buttons = stationButtons(state);
  if (buttons.length > 0) {
    ctx.fillStyle = DIM;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('STATION SERVICES', x, 446);
    for (const b of buttons) {
      ctx.fillStyle = '#123252';
      roundRect(ctx, b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#37e0ff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(b.label, b.x + 12, b.y + 25);
    }
  } else if (!ship.over && !ship.won) {
    ctx.fillStyle = DIM;
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText('CLICK a sector in range to jump', x, 470);
    ctx.fillText('ARROWS / WASD: step one sector', x, 496);
    ctx.fillText('S: scan planet    F: harvest fuel', x, 522);
    ctx.fillText('R: restart the survey', x, 548);
  }
}

function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(6,16,30,0.94)';
  roundRect(ctx, MAP_X, LOG_Y, VIEW_W - 32, 88, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('SURVEY LOG', MAP_X + 14, LOG_Y + 22);
  ctx.fillStyle = '#cfe9ff';
  ctx.font = '500 17px system-ui, sans-serif';
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    ctx.fillText(line, MAP_X + 14, LOG_Y + 46 + i * 20);
  });
}

function drawEndBanner(ctx, state) {
  const { ship } = state;
  if (!ship.won && !ship.over) return;
  ctx.fillStyle = 'rgba(2,6,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = ship.won ? AMBER : '#ff4d6d';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(ship.won ? 'ALL 25 RELICS RECOVERED' : 'THE SURVEY IS LOST', VIEW_W / 2, 380);
  ctx.fillStyle = INK;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText(
    ship.won
      ? `${ship.surveyed} sectors surveyed, ${ship.samples} samples banked.`
      : `${ship.lostReason} ${ship.relics} of 25 relics were recovered.`,
    VIEW_W / 2,
    424,
  );
  ctx.fillStyle = DIM;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_W / 2, 466);
  ctx.textAlign = 'left';
}

/** Draw one full frame: backdrop, map, ship, header, HUD, log, end banner. */
export function draw(ctx, state, hoverId, frame) {
  drawBackdrop(ctx, frame);
  for (const sector of state.galaxy) drawSector(ctx, state, sector, frame);
  drawShip(ctx, state, frame);
  if (hoverId >= 0 && hoverId !== state.ship.sectorId) {
    const c = sectorCenter(hoverId);
    ctx.beginPath();
    ctx.arc(c.x, c.y, 14, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawHeader(ctx);
  drawHud(ctx, state, hoverId);
  drawLog(ctx, state);
  drawEndBanner(ctx, state);
}
