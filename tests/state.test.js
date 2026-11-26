import test from 'node:test';
import assert from 'node:assert/strict';

import {
  advanceTurn,
  createFreshPersistedState,
  createRound,
  submitStationAnswer,
} from '../src/state.js';
import { frac } from '../src/math.js';

globalThis.window = {
  localStorage: {
    _data: new Map(),
    getItem(k) {
      return this._data.has(k) ? this._data.get(k) : null;
    },
    setItem(k, v) {
      this._data.set(k, String(v));
    },
  },
};

test('turn-based Co-op round completes, scores, and unlocks bonus ingredients', () => {
  const persisted = createFreshPersistedState();
  persisted.settings.roundOrders = 2;
  persisted.familyStars = 3;

  const round = createRound(persisted);
  assert.ok(round.station);
  assert.equal(round.station.playerId, 'p1');

  const ans1 = round.station.problem.answer;
  const r1 = submitStationAnswer(round, persisted, ans1);
  assert.equal(r1.outcome, 'correct');
  assert.equal(round.completedOrders.length, 1);

  const adv1 = advanceTurn(round, persisted);
  assert.equal(adv1.finished, false);
  assert.equal(round.station.playerId, 'p2');

  const ans2 = round.station.problem.answer;
  const r2 = submitStationAnswer(round, persisted, ans2);
  assert.equal(r2.outcome, 'correct');
  assert.equal(round.completedOrders.length, 2);

  const adv2 = advanceTurn(round, persisted);
  assert.equal(adv2.finished, true);
  assert.equal(round.finished, true);
  assert.equal(persisted.familyStars, 8);
  assert.ok(round.newlyUnlocked.some((i) => i.id === 'meatball'));
  assert.ok(round.newlyUnlocked.some((i) => i.id === 'gyoza'));
});

test('auto-reveals solution and Show Work after 2 misses when configured', () => {
  const persisted = createFreshPersistedState();
  persisted.settings.showSolution = 'after2';
  persisted.settings.roundOrders = 4;

  const round = createRound(persisted);
  const wrongFrac = frac(999, 1000);

  const w1 = submitStationAnswer(round, persisted, wrongFrac);
  assert.equal(w1.outcome, 'wrong');
  assert.equal(round.station.solved, false);

  const w2 = submitStationAnswer(round, persisted, wrongFrac);
  assert.equal(w2.outcome, 'revealed');
  assert.equal(round.station.solved, true);
  assert.equal(round.station.solutionRevealed, true);
  assert.equal(round.station.showWorkOpen, true);
});
