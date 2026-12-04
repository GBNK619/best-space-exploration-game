// The survey ship: position, thrust with drift and inertia, fuel use,
// braking, and asteroid collisions. No rendering here, only movement.
import { CONFIG } from './config.js';

export function createShip() {
  return {
    x: CONFIG.width / 2 - 220,
    y: 460,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: CONFIG.startFuel,
    thrusting: false,
    shieldFlash: 0,
  };
}

export function updateShip(ship, input, dt) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;

  ship.thrusting = ax !== 0 || ay !== 0;
  if (ship.thrusting && ship.fuel > 0) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * CONFIG.thrustAccel * dt;
    ship.vy += (ay / len) * CONFIG.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - CONFIG.thrustFuelPerSecond * dt);
  }

  if (input.brake) {
    ship.vx *= Math.pow(0.02, dt);
    ship.vy *= Math.pow(0.02, dt);
  } else {
    const drag = Math.exp(-CONFIG.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(CONFIG.width - 24, ship.x));
  ship.y = Math.max(120, Math.min(CONFIG.height - 70, ship.y));
  if (ship.x <= 24 || ship.x >= CONFIG.width - 24) ship.vx *= -0.4;
  if (ship.y <= 120 || ship.y >= CONFIG.height - 70) ship.vy *= -0.4;
  if (ship.shieldFlash > 0) ship.shieldFlash -= dt;
}

export function checkAsteroidHits(ship, asteroids, onHit) {
  for (const rock of asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    if (dist < rock.radius + 16 && ship.shieldFlash <= 0) {
      ship.fuel = Math.max(0, ship.fuel - CONFIG.collisionFuelLoss);
      ship.shieldFlash = 1.2;
      const push = 140 / (dist || 1);
      ship.vx += dx * push;
      ship.vy += dy * push;
      onHit(rock);
    }
  }
}
