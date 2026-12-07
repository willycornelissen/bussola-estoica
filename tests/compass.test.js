import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PHILOSOPHERS } from '../src/philosophers.js';
import {
  computeNextSpin,
  normalizeAngle,
  resolvePhilosopherByAngle,
} from '../src/compass.js';

describe('PHILOSOPHERS cardinal layout', () => {
  it('places the four stoic philosophers at the exact cardinal directions', () => {
    const byDirection = Object.fromEntries(
      PHILOSOPHERS.map((p) => [p.direction, p])
    );

    assert.equal(byDirection.Norte.name, 'Marco Aurélio');
    assert.equal(byDirection.Norte.angle, 0);
    assert.equal(byDirection.Norte.csvFile, 'marco-aurelio.csv');

    assert.equal(byDirection.Leste.name, 'Epíteto');
    assert.equal(byDirection.Leste.angle, 90);
    assert.equal(byDirection.Leste.csvFile, 'epiteto.csv');

    assert.equal(byDirection.Sul.name, 'Zenão');
    assert.equal(byDirection.Sul.angle, 180);
    assert.equal(byDirection.Sul.csvFile, 'zenon.csv');

    assert.equal(byDirection.Oeste.name, 'Sêneca');
    assert.equal(byDirection.Oeste.angle, 270);
    assert.equal(byDirection.Oeste.csvFile, 'seneca.csv');
  });
});

describe('normalizeAngle', () => {
  it('normalizes positive, negative, and overflow angles into [0, 360)', () => {
    assert.equal(normalizeAngle(0), 0);
    assert.equal(normalizeAngle(360), 0);
    assert.equal(normalizeAngle(725), 5);
    assert.equal(normalizeAngle(-90), 270);
    assert.equal(normalizeAngle(-450), 270);
  });
});

describe('resolvePhilosopherByAngle', () => {
  it('maps quadrant angles and boundaries accurately', () => {
    assert.equal(resolvePhilosopherByAngle(0).id, 'marco-aurelio');
    assert.equal(resolvePhilosopherByAngle(315).id, 'marco-aurelio');
    assert.equal(resolvePhilosopherByAngle(44.99).id, 'marco-aurelio');

    assert.equal(resolvePhilosopherByAngle(45).id, 'epiteto');
    assert.equal(resolvePhilosopherByAngle(90).id, 'epiteto');
    assert.equal(resolvePhilosopherByAngle(134.99).id, 'epiteto');

    assert.equal(resolvePhilosopherByAngle(135).id, 'zenao');
    assert.equal(resolvePhilosopherByAngle(180).id, 'zenao');
    assert.equal(resolvePhilosopherByAngle(224.99).id, 'zenao');

    assert.equal(resolvePhilosopherByAngle(225).id, 'seneca');
    assert.equal(resolvePhilosopherByAngle(270).id, 'seneca');
    assert.equal(resolvePhilosopherByAngle(314.99).id, 'seneca');
  });
});

describe('computeNextSpin', () => {
  it('produces monotonic clockwise rotation >= 1080 deg, jitter within +-12 deg, and consistent philosopher', () => {
    let seed = 42;
    const seededRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    let currentAngle = 0;
    for (let i = 0; i < 40; i += 1) {
      const result = computeNextSpin(currentAngle, seededRng);
      assert.ok(result.turns >= 3 && result.turns <= 6);
      assert.ok(result.jitter >= -12 && result.jitter <= 12);
      assert.ok(result.targetAngle - currentAngle >= 1080);
      assert.equal(
        resolvePhilosopherByAngle(result.targetAngle).id,
        result.philosopher.id
      );
      assert.equal(
        normalizeAngle(result.targetAngle),
        result.finalNormalizedAngle
      );
      currentAngle = result.targetAngle;
    }
  });

  it('respects extreme RNG values near 0 and 1 without crossing quadrant bounds', () => {
    const low = computeNextSpin(100, () => 0);
    assert.equal(low.philosopher.id, 'marco-aurelio');
    assert.equal(low.turns, 3);
    assert.equal(low.jitter, -12);
    assert.equal(resolvePhilosopherByAngle(low.targetAngle).id, 'marco-aurelio');

    const high = computeNextSpin(100, () => 0.999999);
    assert.equal(high.philosopher.id, 'seneca');
    assert.equal(high.turns, 6);
    assert.ok(high.jitter <= 12 && high.jitter > 11.9);
    assert.equal(resolvePhilosopherByAngle(high.targetAngle).id, 'seneca');
  });
});
