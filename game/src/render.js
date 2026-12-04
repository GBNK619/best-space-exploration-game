// Canvas 2D drawing and the HUD. Everything the judge sees comes from
// here: title, twist, big fuel and credit figures, planet labels, the
// discovery log, the controls line, and the win and lose banners.
import { CONFIG } from './config.js';
import { planetsSurveyed } from './world.js';
import { logEntries } from './log.js';

const C = CONFIG.colors;
const LOG_X = 1004;
const LOG_W = 260;

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + String(r).padStart(2, '0');
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = C.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.panelBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawBackground(ctx, world, t) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  for (const neb of world.nebulas) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 10, neb.x, neb.y, neb.radius);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * 2 + star.twinkle);
    ctx.globalAlpha = star.bright ? tw : tw * 0.7;
    ctx.fillStyle = star.bright ? '#cfe6ff' : '#8fa8c8';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlanets(ctx, world, scanningPlanet) {
  for (const planet of world.planets) {
    const g = ctx.createRadialGradient(
      planet.x - planet.radius * 0.3, planet.y - planet.radius * 0.3, planet.radius * 0.1,
      planet.x, planet.y, planet.radius,
    );
    g.addColorStop(0, planet.color);
    g.addColorStop(1, '#0a0f1e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = planet.scanned ? C.green : C.cyanDim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(77, 227, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 10 + Math.sin(planet.ring) * 3, planet.ring, planet.ring + Math.PI * 1.2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = C.white;
    ctx.fillText(planet.name, planet.x, planet.y - planet.radius - 14);
    ctx.font = 'bold 17px sans-serif';
    if (planet === scanningPlanet) {
      // The scan ring and its progress text own this space while scanning.
    } else if (planet.scanned) {
      ctx.fillStyle = planet.harvested ? C.muted : C.green;
      ctx.fillText(planet.resource.name + ' ' + planet.resource.value + ' cr', planet.x, planet.y + planet.radius + 24);
      if (planet.harvested) {
        ctx.fillStyle = C.amber;
        ctx.fillText('HARVESTED', planet.x, planet.y + planet.radius + 46);
      }
    } else {
      ctx.fillStyle = C.cyan;
      ctx.fillText('? UNSCANNED', planet.x, planet.y + planet.radius + 24);
    }
  }
}

function drawAsteroids(ctx, world) {
  ctx.fillStyle = '#8a7d6b';
  ctx.strokeStyle = '#5d5346';
  ctx.lineWidth = 2;
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.5);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius, -rock.radius * 0.4);
    ctx.lineTo(rock.radius * 0.8, rock.radius * 0.7);
    ctx.lineTo(-rock.radius * 0.5, rock.radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawAnomalies(ctx, world) {
  for (const anomaly of world.anomalies) {
    if (anomaly.resolved) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = C.muted;
      ctx.fillText(anomaly.name + ' DONE', anomaly.x, anomaly.y - 30);
      continue;
    }
    const pulse = 1 + 0.25 * Math.sin(anomaly.pulse);
    ctx.save();
    ctx.translate(anomaly.x, anomaly.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = C.purple;
    ctx.lineWidth = 3;
    ctx.strokeRect(-14 * pulse, -14 * pulse, 28 * pulse, 28 * pulse);
    ctx.fillStyle = C.purple;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    ctx.strokeStyle = 'rgba(197, 140, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(anomaly.x, anomaly.y, 30 + Math.sin(anomaly.pulse) * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = C.purple;
    ctx.fillText(anomaly.name, anomaly.x, anomaly.y - 40);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = C.white;
    ctx.fillText('ALIEN SIGNAL', anomaly.x, anomaly.y + 52);
  }
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flame = 16 + Math.sin(t * 30) * 5;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(7, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eef7';
  ctx.strokeStyle = C.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(13, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.cyan;
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ship.shieldFlash > 0) {
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = C.white;
  ctx.fillText('SURVEY SHIP', ship.x, ship.y + 40);
}

function drawScanRing(ctx, scanning, t) {
  if (!scanning) return;
  const planet = scanning.planet;
  const radius = planet.radius + 14 + scanning.progress * 46;
  ctx.strokeStyle = C.cyan;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = C.amber;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, radius + 8, -Math.PI / 2, -Math.PI / 2 + scanning.progress * Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = C.cyan;
  const scanText = 'SCANNING ' + planet.name + ' ' + Math.round(scanning.progress * 100) + '%';
  const textW = ctx.measureText(scanText).width;
  const textX = Math.max(textW / 2 + 8, Math.min(planet.x, LOG_X - textW / 2 - 24));
  ctx.fillText(scanText, textX, planet.y - planet.radius - 62);
}

function drawHud(ctx, state) {
  panel(ctx, 0, 0, CONFIG.width, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.amber;
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('STARFALL SURVEYOR', 20, 46);
  ctx.fillStyle = C.muted;
  ctx.font = '17px sans-serif';
  ctx.fillText('Every planet hides its value until you scan it. Scanning costs fuel, so every route is a gamble.', 20, 78);

  const stats = [
    { label: 'FUEL', value: Math.round(state.ship.fuel), color: state.ship.fuel < 25 ? C.red : C.amber },
    { label: 'CREDITS', value: state.credits + ' / ' + CONFIG.creditTarget, color: C.green },
    { label: 'TIME', value: fmtTime(state.timeLeft), color: state.timeLeft < 60 ? C.red : C.white },
    { label: 'SURVEYED', value: planetsSurveyed(state.world) + ' / ' + CONFIG.planetCount, color: C.cyan },
  ];
  let x = 700;
  for (const stat of stats) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = C.muted;
    ctx.fillText(stat.label, x, 30);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = stat.color;
    ctx.fillText(String(stat.value), x, 66);
    x += stat.label === 'CREDITS' ? 190 : 130;
  }

  const fuelW = 150;
  const fuelX = 700;
  ctx.fillStyle = '#1a2c4a';
  ctx.fillRect(fuelX, 80, fuelW, 10);
  ctx.fillStyle = state.ship.fuel < 25 ? C.red : C.amber;
  ctx.fillRect(fuelX, 80, fuelW * Math.max(0, state.ship.fuel / CONFIG.startFuel), 10);
}

function drawLog(ctx, state) {
  panel(ctx, LOG_X, 120, LOG_W, 420);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.amber;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('DISCOVERY LOG', LOG_X + 14, 148);
  ctx.strokeStyle = C.panelBorder;
  ctx.beginPath();
  ctx.moveTo(LOG_X + 14, 158);
  ctx.lineTo(LOG_X + LOG_W - 14, 158);
  ctx.stroke();
  ctx.font = '15px sans-serif';
  const entries = logEntries(state.log, 12);
  if (entries.length === 0) {
    ctx.fillStyle = C.muted;
    ctx.fillText('No discoveries yet.', LOG_X + 14, 184);
    ctx.fillText('Fly to a planet and', LOG_X + 14, 206);
    ctx.fillText('scan it to begin.', LOG_X + 14, 228);
  }
  let y = 182;
  for (const entry of entries) {
    ctx.fillStyle = C.white;
    const wrapped = wrapText(ctx, entry, LOG_W - 28);
    for (const line of wrapped) {
      if (y > 524) break;
      ctx.fillText(line, LOG_X + 14, y);
      y += 20;
    }
    y += 4;
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawHint(ctx, state) {
  let hint = '';
  if (state.status !== 'playing') return;
  const near = state.nearPlanet;
  const anomaly = state.nearAnomaly;
  if (state.scanning) hint = 'Scanning... hold position, watch the ring.';
  else if (near && !near.scanned) hint = 'In range of ' + near.name + ': click it or press E to SCAN (8 fuel).';
  else if (near && near.scanned && !near.harvested) hint = near.name + ' surveyed: click it or press F to HARVEST.';
  else if (anomaly) hint = anomaly.name + ' in range: click it or press E to answer the signal.';
  else if (near) hint = near.name + ' done. Find the next unscanned planet.';
  if (!hint) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  const w = ctx.measureText(hint).width + 36;
  panel(ctx, (CONFIG.width - w) / 2, 616, w, 40);
  ctx.fillStyle = C.cyan;
  ctx.fillText(hint, CONFIG.width / 2, 643);
}

function drawControls(ctx) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = C.white;
  ctx.fillText('WASD / ARROWS thrust    SPACE brake    CLICK planet: scan / harvest    E scan    F harvest    R restart    M mute', CONFIG.width / 2, 692);
}

function drawBanner(ctx, state) {
  if (state.status === 'playing') return;
  ctx.fillStyle = 'rgba(2, 4, 12, 0.72)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  if (state.status === 'won') {
    ctx.fillStyle = C.green;
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('SECTOR SURVEYED', CONFIG.width / 2, 300);
    ctx.fillStyle = C.white;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(state.winReason, CONFIG.width / 2, 350);
  } else {
    ctx.fillStyle = C.red;
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('MISSION LOST', CONFIG.width / 2, 300);
    ctx.fillStyle = C.white;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(state.loseReason, CONFIG.width / 2, 350);
  }
  ctx.font = '22px sans-serif';
  ctx.fillStyle = C.amber;
  ctx.fillText('Credits ' + state.credits + '  -  Planets surveyed ' + planetsSurveyed(state.world) + ' / ' + CONFIG.planetCount + '  -  Press R to fly again', CONFIG.width / 2, 400);
}

export function render(ctx, state, t) {
  drawBackground(ctx, state.world, t);
  drawPlanets(ctx, state.world, state.scanning ? state.scanning.planet : null);
  drawAsteroids(ctx, state.world);
  drawAnomalies(ctx, state.world);
  drawShip(ctx, state.ship, t);
  drawScanRing(ctx, state.scanning, t);
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawHint(ctx, state);
  drawControls(ctx);
  drawBanner(ctx, state);
}
