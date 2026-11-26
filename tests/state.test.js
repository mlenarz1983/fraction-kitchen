import test from 'node:test';
import assert from 'node:assert/strict';

import {
  advanceStation,
  createFreshPersistedState,
  createRound,
  finishRound,
  submitStationAnswer,
} from '../src/state.js';
import { frac } from '../src/math.js';

// Provide minimal localStorage stub for Node test runtime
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

test('turn-based Co-op round completes, scores, and unlocks silly ingredients', () => {
  const persisted = createFreshPersistedState();
  persisted.settings.roundOrders = 2;
  persisted.settings.layout = 'turn';
  persisted.familyStars = 3; // Next unlock is at 5 stars (Meatball & Gyoza)

  const round = createRound(persisted);
  assert.equal(round.layout, 'turn');
  assert.ok(round.stations.main);

  // Solve order 1 correctly on first try
  const ans1 = round.stations.main.problem.answer;
  const r1 = submitStationAnswer(round, persisted, 'main', ans1);
  assert.equal(r1.outcome, 'correct');
  assert.equal(round.completedOrders.length, 1);

  // Advance to player 2
  const adv1 = advanceStation(round, persisted, 'main');
  assert.equal(adv1.finished, false);
  assert.equal(round.stations.main.playerId, 'p2');

  // Solve order 2 correctly
  const ans2 = round.stations.main.problem.answer;
  const r2 = submitStationAnswer(round, persisted, 'main', ans2);
  assert.equal(r2.outcome, 'correct');
  assert.equal(round.completedOrders.length, 2);

  // Advance triggers finishRound -> earns 5 stars -> total 8 -> unlocks 5-star ingredients!
  const adv2 = advanceStation(round, persisted, 'main');
  assert.equal(adv2.finished, true);
  assert.equal(round.finished, true);
  assert.equal(persisted.familyStars, 8);
  assert.ok(round.newlyUnlocked.some((i) => i.id === 'meatball'));
  assert.ok(round.newlyUnlocked.some((i) => i.id === 'gyoza'));
});

test('split-screen creates two simultaneous stations and auto-reveals after 2 misses', () => {
  const persisted = createFreshPersistedState();
  persisted.settings.layout = 'split';
  persisted.settings.showSolution = 'after2';
  persisted.settings.roundOrders = 4;

  const round = createRound(persisted);
  assert.equal(round.layout, 'split');
  assert.ok(round.stations.left);
  assert.ok(round.stations.right);
  assert.notEqual(round.stations.left.playerId, round.stations.right.playerId);

  // Submit two guaranteed-wrong answers on left station
  const wrongFrac = frac(999, 1000);
  const w1 = submitStationAnswer(round, persisted, 'left', wrongFrac);
  assert.equal(w1.outcome, 'wrong');
  assert.equal(round.stations.left.solved, false);

  const w2 = submitStationAnswer(round, persisted, 'left', wrongFrac);
  assert.equal(w2.outcome, 'revealed');
  assert.equal(round.stations.left.solved, true);
  assert.equal(round.stations.left.solutionRevealed, true);
  assert.equal(round.stations.left.showWorkOpen, true);
});
