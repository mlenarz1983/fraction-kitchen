import test from 'node:test';
import assert from 'node:assert/strict';

import {
  add,
  div,
  equals,
  evaluateAnswer,
  formatPlain,
  frac,
  fracKey,
  fromMixed,
  gcd,
  lcm,
  mul,
  parseKeypadEntry,
  reduce,
  sub,
  toMixed,
} from '../src/math.js';
import { LEVELS, DEFAULT_PLAYERS, resolvePlayerSettings } from '../src/catalog.js';
import { generateProblem } from '../src/generator.js';

test('exact integer arithmetic helpers', () => {
  assert.equal(gcd(12, 18), 6);
  assert.equal(lcm(4, 6), 12);
  assert.deepEqual(reduce(frac(4, 8)), { n: 1, d: 2 });
  assert.deepEqual(add(frac(1, 2), frac(1, 3)), { n: 5, d: 6 });
  assert.deepEqual(sub(fromMixed(2, 1, 4), frac(3, 4)), { n: 3, d: 2 });
  assert.deepEqual(mul(frac(3, 4), frac(2, 3)), { n: 1, d: 2 });
  assert.deepEqual(div(fromMixed(1, 1, 2), frac(3, 4)), { n: 2, d: 1 });
  assert.deepEqual(toMixed(frac(5, 4)), { sign: 1, whole: 1, num: 1, den: 4 });
  assert.equal(formatPlain(frac(5, 4), { preferMixed: true }), '1 1/4');
  assert.equal(formatPlain(frac(4, 4), { preferMixed: true, reduced: true }), '1');
});

test('keypad parser and answer evaluator', () => {
  const p1 = parseKeypadEntry({ whole: '1', num: '2', den: '4' });
  assert.ok(p1);
  assert.deepEqual(p1.frac, { n: 6, d: 4 });

  // Equivalent accepted on lower levels
  const e1 = evaluateAnswer(frac(2, 4), frac(1, 2), { requireSimplified: false });
  assert.equal(e1.status, 'correct');
  assert.equal(e1.equivalentHint, '1/2');

  // Must simplify on higher levels
  const e2 = evaluateAnswer(frac(2, 4), frac(1, 2), { requireSimplified: true });
  assert.equal(e2.status, 'needs_simplify');

  // Exact simplified passes
  const e3 = evaluateAnswer(frac(1, 2), frac(1, 2), { requireSimplified: true });
  assert.equal(e3.status, 'correct');
  assert.equal(e3.equivalentHint, null);

  // Whole number as fraction
  const e4 = evaluateAnswer(frac(4, 4), frac(1, 1), { requireSimplified: false });
  assert.equal(e4.status, 'correct');
  assert.equal(e4.equivalentHint, '1');

  // Whole-only entry
  const p2 = parseKeypadEntry({ whole: '2', num: '', den: '' });
  assert.deepEqual(p2.frac, { n: 2, d: 1 });
});

test('cascading player preferences resolve cleanly', () => {
  assert.equal(LEVELS.length, 9);
  const kid1 = resolvePlayerSettings(DEFAULT_PLAYERS[0]);
  assert.equal(kid1.inputMode, 'builder');
  assert.equal(kid1.showVisuals, true);
  assert.equal(kid1.requireSimplified, false);

  const dad = resolvePlayerSettings(DEFAULT_PLAYERS[3]);
  assert.equal(dad.inputMode, 'keypad');
  assert.equal(dad.showVisuals, false);
  assert.equal(dad.requireSimplified, true);

  // Override builder on L8 safely falls back since L8 disallows builder
  const fallback = resolvePlayerSettings({
    ...DEFAULT_PLAYERS[3],
    overrides: { inputMode: 'builder' },
  });
  assert.equal(fallback.inputMode, 'keypad');
});

test('all 9 levels generate 100 valid, mathematically exact problems each', () => {
  for (let level = 1; level <= 9; level++) {
    for (let i = 0; i < 100; i++) {
      const dish = i % 2 === 0 ? 'pizza' : 'bento';
      const inputMode = level <= 2 ? (i % 3 === 0 ? 'builder' : 'choices') : 'keypad';
      const prob = generateProblem(level, dish, inputMode);

      assert.equal(prob.level, level);
      assert.ok(prob.answer.n > 0 && prob.answer.d > 0, `L${level} answer must be positive`);
      assert.ok(prob.rawAnswer.n > 0 && prob.rawAnswer.d > 0, `L${level} rawAnswer must be positive`);
      assert.ok(equals(prob.rawAnswer, prob.answer), `L${level} rawAnswer must equal answer`);

      // Verify arithmetic of terms matches prob.answer
      if (prob.level === 1) {
        assert.notEqual(prob.kind, 'identify', 'L01 must not generate trivial slice-counting questions');
        assert.notEqual(prob.kind, 'build_target', 'L01 must not generate trivial 1-to-1 counting questions');
      }
      if (prob.kind === 'binary') {
        const a = prob.terms[0].frac;
        const b = prob.terms[1].frac;
        const op = prob.terms[1].op;
        const computed = op === '+' ? add(a, b) : sub(a, b);
        assert.ok(equals(computed, prob.answer), `L${level} binary mismatch`);
      } else if (prob.kind === 'triple') {
        let acc = prob.terms[0].frac;
        for (let t = 1; t < prob.terms.length; t++) {
          acc = prob.terms[t].op === '+' ? add(acc, prob.terms[t].frac) : sub(acc, prob.terms[t].frac);
        }
        assert.ok(equals(acc, prob.answer), `L${level} triple mismatch`);
      } else if (prob.kind === 'scale') {
        const computed = mul(prob.terms[0].frac, prob.terms[1].frac);
        assert.ok(equals(computed, prob.answer), `L${level} scale mismatch`);
      } else if (prob.kind === 'divide') {
        const computed = div(prob.terms[0].frac, prob.terms[1].frac);
        assert.ok(equals(computed, prob.answer), `L${level} divide mismatch`);
      } else if (prob.kind === 'make_whole') {
        const computed = add(prob.givenFrac, prob.answer);
        assert.ok(equals(computed, frac(1, 1)), `L${level} make_whole mismatch`);
      } else if (prob.kind === 'equiv_build') {
        assert.ok(prob.cutDen > prob.targetFrac.d, 'L01 equiv_build must cut into strictly more slices than target denominator');
        assert.ok(equals(prob.rawAnswer, prob.targetFrac), 'L01 equiv_build rawAnswer must equal target');
      } else if (prob.kind === 'compare_bigger') {
        const [a, b] = prob.compareOptions;
        const bigger = a.n * b.d > b.n * a.d ? a : b;
        assert.ok(equals(bigger, prob.answer), 'L01 compare_bigger answer must be larger fraction');
      }

      // Verify 4 unique choices with exactly 1 correct
      assert.equal(prob.choices.length, 4, `L${level} must have 4 choices`);
      const correctChoices = prob.choices.filter((c) => c.isCorrect);
      assert.equal(correctChoices.length, 1, `L${level} must have exactly 1 correct choice`);
      assert.ok(equals(correctChoices[0].frac, prob.answer), `L${level} correct choice must match answer`);
      const keys = new Set(prob.choices.map((c) => fracKey(c.frac)));
      assert.equal(keys.size, 4, `L${level} choices must all be distinct values`);

      // Verify workSteps non-empty
      assert.ok(Array.isArray(prob.workSteps) && prob.workSteps.length >= 1, `L${level} must have workSteps`);
    }
  }
});
