// Alien signal anomalies. Fly close and answer one: the signal either
// shares a star chart (bonus credits) or siphons power (fuel loss).
// The outcome is rolled when the anomaly is answered, never before.
import { CONFIG } from './config.js';

export function nearestAnomalyInRange(ship, anomalies) {
  for (const anomaly of anomalies) {
    if (anomaly.resolved) continue;
    const dist = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
    if (dist < 200) return anomaly;
  }
  return null;
}

export function answerAnomaly(state, anomaly) {
  if (!anomaly || anomaly.resolved) return false;
  anomaly.resolved = true;
  const roll = state.world.rand();
  if (roll < 0.55) {
    anomaly.outcome = 'bonus';
    state.credits += 250;
    state.log.add(anomaly.name + ' answered: friendly chart shared. +250 credits.');
    state.audio.blip(990, 0.2);
  } else if (roll < 0.85) {
    anomaly.outcome = 'fuel';
    state.ship.fuel = Math.max(0, state.ship.fuel - 10);
    state.log.add(anomaly.name + ' answered: the signal siphoned power. -10 fuel.');
    state.audio.blip(220, 0.25);
  } else {
    anomaly.outcome = 'cache';
    state.credits += 600;
    state.log.add(anomaly.name + ' answered: a hidden cache revealed. +600 credits.');
    state.audio.blip(1200, 0.2);
  }
  return true;
}

export function updateAnomalies(world, dt) {
  for (const anomaly of world.anomalies) {
    anomaly.pulse += dt * 2.4;
  }
  for (const planet of world.planets) {
    planet.ring += dt * 0.25;
  }
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 20) rock.x = CONFIG.width - 20;
    if (rock.x > CONFIG.width - 20) rock.x = 20;
    if (rock.y < 130) rock.y = CONFIG.height - 80;
    if (rock.y > CONFIG.height - 80) rock.y = 130;
  }
}
