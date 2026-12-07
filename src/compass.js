import { PHILOSOPHERS } from './philosophers.js';

const MIN_TURNS = 3;
const MAX_TURNS = 6;
const MAX_JITTER_DEGREES = 12;

/**
 * Normalizes any degree measurement into the half-open interval [0, 360).
 * @param {number} degrees
 * @returns {number}
 */
export function normalizeAngle(degrees) {
  const mod = degrees % 360;
  return mod < 0 ? mod + 360 : mod === 0 ? 0 : mod;
}

/**
 * Maps an angle (0 = North clockwise) to the nearest cardinal philosopher quadrant.
 * @param {number} degrees
 * @returns {Readonly<{id: string, name: string, direction: string, shortDirection: string, angle: number}>}
 */
export function resolvePhilosopherByAngle(degrees) {
  const angle = normalizeAngle(degrees);

  if (angle >= 45 && angle < 135) {
    return PHILOSOPHERS[1];
  }
  if (angle >= 135 && angle < 225) {
    return PHILOSOPHERS[2];
  }
  if (angle >= 225 && angle < 315) {
    return PHILOSOPHERS[3];
  }
  return PHILOSOPHERS[0];
}

/**
 * Computes the next monotonic clockwise compass spin landing near a random philosopher.
 * @param {number} currentAngle
 * @param {() => number} [rng]
 * @returns {{
 *   targetAngle: number,
 *   finalNormalizedAngle: number,
 *   turns: number,
 *   jitter: number,
 *   philosopher: Readonly<{id: string, name: string, direction: string, shortDirection: string, angle: number}>
 * }}
 */
export function computeNextSpin(currentAngle, rng = Math.random) {
  const philosopherIndex = Math.min(
    PHILOSOPHERS.length - 1,
    Math.floor(rng() * PHILOSOPHERS.length)
  );
  const philosopher = PHILOSOPHERS[philosopherIndex];

  const turnSpan = MAX_TURNS - MIN_TURNS + 1;
  const turns = MIN_TURNS + Math.min(turnSpan - 1, Math.floor(rng() * turnSpan));

  const jitter = (rng() * 2 - 1) * MAX_JITTER_DEGREES;
  const finalNormalizedAngle = normalizeAngle(philosopher.angle + jitter);
  const forwardDelta = normalizeAngle(
    finalNormalizedAngle - normalizeAngle(currentAngle)
  );
  const targetAngle = currentAngle + turns * 360 + forwardDelta;

  return {
    targetAngle,
    finalNormalizedAngle,
    turns,
    jitter,
    philosopher,
  };
}
