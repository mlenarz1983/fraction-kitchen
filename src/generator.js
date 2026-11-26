/**
 * Pedagogical problem generator for Levels L1–L9,
 * with realistic multiple-choice distractors and structured Show Work steps.
 */

import {
  add,
  compare,
  div,
  equals,
  formatPlain,
  frac,
  fracKey,
  fromMixed,
  gcd,
  lcm,
  lcmMany,
  mul,
  reduce,
  sub,
  toMixed,
} from './math.js';

let problemSeq = 1;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pieceWords(dish) {
  return dish === 'bento'
    ? { container: 'bento box', containers: 'bento boxes', piece: 'slot', pieces: 'slots' }
    : { container: 'pizza', containers: 'pizzas', piece: 'slice', pieces: 'slices' };
}

/**
 * Generate 4 unique, plausible multiple-choice options including the exact answer.
 */
function buildChoices(answer, rawAnswer, terms, level) {
  const correctRed = reduce(answer);
  const candidates = [];
  const seen = new Set([fracKey(correctRed)]);

  function tryAdd(f) {
    if (!f || f.d <= 0 || f.n <= 0) return;
    const r = reduce(f);
    if (r.n <= 0 || r.d > 250) return;
    const key = fracKey(r);
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push(r);
  }

  // Common kid misconception: adding/subtracting denominators directly!
  if (terms.length === 2 && (terms[1].op === '+' || terms[1].op === '-')) {
    const a = terms[0].frac;
    const b = terms[1].frac;
    if (terms[1].op === '+') {
      tryAdd(frac(a.n + b.n, a.d + b.d));
    } else if (a.n > b.n && a.d > b.d) {
      tryAdd(frac(a.n - b.n, a.d - b.d));
    }
    // Misconception: keep larger denominator without scaling numerator
    const maxD = Math.max(a.d, b.d);
    if (terms[1].op === '+') {
      tryAdd(frac(a.n + b.n, maxD));
    } else if (a.n > b.n) {
      tryAdd(frac(a.n - b.n, maxD));
    }
  }

  // Near-miss numerators at rawAnswer denominator
  const baseD = rawAnswer ? rawAnswer.d : correctRed.d;
  const baseN = rawAnswer ? rawAnswer.n : correctRed.n;
  for (const delta of [1, -1, 2, -2, 3, -3]) {
    if (baseN + delta > 0) {
      tryAdd(frac(baseN + delta, baseD));
    }
  }

  // Near-miss denominators
  for (const dd of [-1, 1, 2, -2]) {
    if (correctRed.d + dd >= 2) {
      tryAdd(frac(correctRed.n, correctRed.d + dd));
    }
  }

  // Off-by-1 whole for mixed numbers
  if (correctRed.n > correctRed.d) {
    tryAdd(frac(correctRed.n + correctRed.d, correctRed.d));
    if (correctRed.n - correctRed.d > 0) {
      tryAdd(frac(correctRed.n - correctRed.d, correctRed.d));
    }
  }

  // Complementary fraction (1 - answer) for L1–L2
  if (level <= 2 && correctRed.n < correctRed.d) {
    tryAdd(frac(correctRed.d - correctRed.n, correctRed.d));
  }

  // Fallback random nearby fractions if still < 3 distractors
  let guard = 0;
  while (candidates.length < 3 && guard < 60) {
    guard++;
    const d = Math.max(2, Math.min(24, correctRed.d + randInt(-3, 4)));
    const approxN = Math.max(1, Math.round((correctRed.n / correctRed.d) * d) + randInt(-2, 2));
    tryAdd(frac(approxN, d));
  }

  const distractors = shuffle(candidates).slice(0, 3);
  const all = shuffle([
    { frac: correctRed, isCorrect: true },
    ...distractors.map((f) => ({ frac: f, isCorrect: false })),
  ]);

  return all.map((opt) => ({
    ...opt,
    label: formatPlain(opt.frac, { preferMixed: true, reduced: true }),
  }));
}

/**
 * Build standard Show Work steps for binary add/sub problems.
 */
function buildBinaryWorkSteps(a, op, b, commonDen, rawAns, redAns, dish) {
  const w = pieceWords(dish);
  const steps = [];
  const scaleA = commonDen / a.d;
  const scaleB = commonDen / b.d;
  const aScaled = frac(a.n * scaleA, commonDen);
  const bScaled = frac(b.n * scaleB, commonDen);
  const needsReslice = a.d !== b.d;

  if (needsReslice) {
    const pieces = [];
    if (scaleA > 1) {
      pieces.push({
        from: a,
        to: aScaled,
        factor: scaleA,
      });
    }
    if (scaleB > 1) {
      pieces.push({
        from: b,
        to: bScaled,
        factor: scaleB,
      });
    }
    const onlyOne = pieces.length === 1;
    steps.push({
      type: 'reslice',
      title: onlyOne ? `Cut 1 ${w.container} to match` : `Cut both ${w.containers} to match`,
      explanation: onlyOne
        ? `Cut each ${w.piece} of ${formatPlain(pieces[0].from)} into ${pieces[0].factor} smaller ${w.pieces} so both ${w.containers} have ${commonDen} equal ${w.pieces}.`
        : `Find a shared cut size: both ${a.d} and ${b.d} divide evenly into ${commonDen} ${w.pieces}!`,
      conversions: pieces,
      commonDen,
      leftBefore: a,
      rightBefore: b,
      leftAfter: aScaled,
      rightAfter: bScaled,
      op,
    });
  } else {
    steps.push({
      type: 'already_matched',
      title: `Slices already match!`,
      explanation: `Both ${w.containers} are already cut into ${commonDen} equal ${w.pieces}.`,
      commonDen,
      leftAfter: aScaled,
      rightAfter: bScaled,
      op,
    });
  }

  // Combine step
  const opVerb = op === '+' ? 'Add' : 'Subtract';
  steps.push({
    type: 'combine',
    title: `${opVerb} the top numbers`,
    explanation:
      op === '+'
        ? `${aScaled.n} + ${bScaled.n} = ${rawAns.n}, keeping ${commonDen} as the ${w.piece} size.`
        : `${aScaled.n} − ${bScaled.n} = ${rawAns.n}, keeping ${commonDen} as the ${w.piece} size.`,
    left: aScaled,
    right: bScaled,
    op,
    rawResult: rawAns,
    commonDen,
  });

  // Mixed / Simplify step if needed
  const needsSimplify = gcd(Math.abs(rawAns.n), rawAns.d) > 1;
  const isOverOne = rawAns.n >= rawAns.d;

  if (needsSimplify || isOverOne) {
    const parts = [];
    if (needsSimplify) {
      const g = gcd(rawAns.n, rawAns.d);
      parts.push(`Divide top and bottom by ${g} to make bigger, simpler ${w.pieces}.`);
    }
    if (isOverOne && redAns.d > 1) {
      const m = toMixed(redAns, true);
      parts.push(
        `${redAns.n}/${redAns.d} fills ${m.whole} whole ${m.whole === 1 ? w.container : w.containers} with ${m.num}/${m.den} left over.`
      );
    } else if (redAns.d === 1) {
      parts.push(
        `${rawAns.n}/${rawAns.d} fills ${redAns.n} complete ${redAns.n === 1 ? w.container : w.containers}!`
      );
    }

    steps.push({
      type: 'simplify',
      title: needsSimplify ? 'Simplify the answer' : 'Make whole pies!',
      explanation: parts.join(' '),
      rawResult: rawAns,
      finalResult: redAns,
    });
  }

  return steps;
}

/**
 * L01: Dough Beginner (2nd grade friendly — real fraction thinking, zero trivial counting!)
 * Four engaging archetypes:
 *  1) equiv_build: Serve 1/2 (or 1/3, 2/3, 1/4, 3/4) on a pan cut into MORE slices (4, 6, 8)
 *  2) make_whole:  Given n/d on the pan, find the complement to finish 1 whole
 *  3) compare_bigger: Which order gives MORE (e.g. 1/3 vs 1/4) — builds denominator intuition
 *  4) simple_add:  Small visual same-denominator addition (e.g. 1/4 + 2/4)
 */
function generateL1(dish, inputMode) {
  const w = pieceWords(dish);
  const archetypes =
    inputMode === 'builder'
      ? ['equiv_build', 'equiv_build', 'make_whole', 'compare_bigger', 'simple_add']
      : ['make_whole', 'compare_bigger', 'compare_bigger', 'simple_add', 'equiv_choice'];
  const kind = pick(archetypes);

  if (kind === 'equiv_build' || kind === 'equiv_choice') {
    const specs = [
      { target: frac(1, 2), cutDen: 4 },
      { target: frac(1, 2), cutDen: 6 },
      { target: frac(1, 2), cutDen: 8 },
      { target: frac(1, 3), cutDen: 6 },
      { target: frac(2, 3), cutDen: 6 },
      { target: frac(1, 4), cutDen: 8 },
      { target: frac(3, 4), cutDen: 8 },
    ];
    const { target, cutDen } = pick(specs);
    const factor = cutDen / target.d;
    const eqNum = target.n * factor;
    const eqFrac = frac(eqNum, cutDen);
    const ans = reduce(target);

    if (kind === 'equiv_build') {
      return {
        id: `prob-${problemSeq++}`,
        level: 1,
        kind: 'equiv_build',
        dish,
        targetFrac: target,
        cutDen,
        promptText: `Order calls for ${formatPlain(target)} of a ${w.container}, but this ${w.container} is cut into ${cutDen} ${w.pieces}.`,
        terms: [{ frac: target, op: '' }],
        commonDen: cutDen,
        answer: ans,
        rawAnswer: eqFrac,
        needsReslice: true,
        builderConfig: {
          den: cutDen,
          maxPans: 1,
          prefilled: 0,
          allowDenSwitch: false,
        },
        choices: buildChoices(ans, eqFrac, [{ frac: target, op: '' }], 1),
        workSteps: [
          {
            type: 'reslice',
            title: `Match ${target.d}ths to ${cutDen}ths`,
            explanation: `Each ${w.piece} of ${formatPlain(target)} splits into ${factor} smaller ${w.pieces}: ${target.n} × ${factor} = ${eqNum} out of ${cutDen} ${w.pieces}.`,
            conversions: [{ from: target, to: eqFrac, factor }],
            commonDen: cutDen,
            leftBefore: target,
            leftAfter: eqFrac,
            op: '',
          },
          {
            type: 'identify_step',
            title: `Serve ${eqNum} of the ${cutDen} ${w.pieces}`,
            explanation: `${eqNum}/${cutDen} covers the exact same amount as ${formatPlain(target)}.`,
            target: eqFrac,
            finalResult: eqFrac,
          },
        ],
        nightmareNote: null,
      };
    }

    // equiv_choice: visual eqFrac shown, ask which simpler fraction matches it!
    return {
      id: `prob-${problemSeq++}`,
      level: 1,
      kind: 'equiv_choice',
      dish,
      shownFrac: eqFrac,
      targetFrac: target,
      promptText: `This ${w.container} shows ${eqNum}/${cutDen}. Which simpler fraction is the exact same amount?`,
      terms: [{ frac: eqFrac, op: '' }],
      commonDen: cutDen,
      answer: ans,
      rawAnswer: eqFrac,
      needsReslice: false,
      builderConfig: null,
      choices: buildChoices(ans, target, [{ frac: target, op: '' }], 1),
      workSteps: [
        {
          type: 'reslice',
          title: `Group every ${factor} ${w.pieces} together`,
          explanation: `${eqNum}/${cutDen} is cut into ${factor}× as many ${w.pieces} as ${formatPlain(ans)}. Grouping them shows ${eqNum}/${cutDen} = ${formatPlain(ans)}.`,
          conversions: [{ from: ans, to: eqFrac, factor }],
          commonDen: cutDen,
          leftBefore: ans,
          leftAfter: eqFrac,
          op: '',
        },
      ],
      nightmareNote: null,
    };
  }

  if (kind === 'compare_bigger') {
    const pairs = [
      [frac(1, 2), frac(1, 4)],
      [frac(1, 3), frac(1, 4)],
      [frac(1, 3), frac(1, 6)],
      [frac(1, 2), frac(1, 3)],
      [frac(1, 4), frac(1, 6)],
      [frac(1, 4), frac(1, 8)],
      [frac(1, 3), frac(1, 5)],
      [frac(2, 3), frac(2, 5)],
      [frac(2, 4), frac(2, 6)],
    ];
    const [a, b] = shuffle(pick(pairs));
    const larger = compare(a, b) > 0 ? a : b;
    const smaller = compare(a, b) > 0 ? b : a;
    const ans = reduce(larger);

    return {
      id: `prob-${problemSeq++}`,
      level: 1,
      kind: 'compare_bigger',
      dish,
      compareOptions: [a, b],
      promptText: `Which order gives you MORE ${w.container}?`,
      terms: [
        { frac: a, op: '' },
        { frac: b, op: '' },
      ],
      commonDen: lcm(a.d, b.d),
      answer: ans,
      rawAnswer: larger,
      needsReslice: false,
      builderConfig: null,
      choices: buildChoices(ans, larger, [{ frac: larger, op: '' }], 1),
      workSteps: [
        {
          type: 'compare_step',
          title: `Fewer cuts = bigger ${w.pieces}!`,
          explanation: `Cutting a ${w.container} into ${larger.d} equal ${w.pieces} makes bigger ${w.pieces} than cutting it into ${smaller.d}. So ${formatPlain(larger)} is more than ${formatPlain(smaller)}.`,
          left: a,
          right: b,
          larger,
          finalResult: ans,
        },
      ],
      nightmareNote: null,
    };
  }

  if (kind === 'simple_add') {
    const den = pick([3, 4, 4, 6]);
    const aNum = randInt(1, den - 2);
    const bNum = randInt(1, den - aNum);
    const a = frac(aNum, den);
    const b = frac(bNum, den);
    const rawAns = frac(aNum + bNum, den);
    const ans = reduce(rawAns);
    const terms = [
      { frac: a, op: '' },
      { frac: b, op: '+' },
    ];
    return {
      id: `prob-${problemSeq++}`,
      level: 1,
      kind: 'binary',
      dish,
      promptText: `Combine both orders onto one ${w.container}:`,
      terms,
      commonDen: den,
      answer: ans,
      rawAnswer: rawAns,
      needsReslice: false,
      builderConfig: {
        den,
        maxPans: 1,
        prefilled: 0,
        allowDenSwitch: false,
      },
      choices: buildChoices(ans, rawAns, terms, 1),
      workSteps: buildBinaryWorkSteps(a, '+', b, den, rawAns, ans, dish),
      nightmareNote: null,
    };
  }

  // make_whole: complement to 1 whole
  const den = pick([3, 4, 4, 5, 6, 8]);
  const num = randInt(1, den - 1);
  const given = frac(num, den);
  const missing = frac(den - num, den);
  const ans = reduce(missing);
  const terms = [
    { frac: frac(den, den), op: '' },
    { frac: given, op: '-' },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 1,
    kind: 'make_whole',
    dish,
    givenFrac: given,
    promptText: `There is ${formatPlain(given)} on the ${w.container}. How much more finishes 1 whole?`,
    terms: [{ frac: given, op: '' }],
    commonDen: den,
    answer: ans,
    rawAnswer: missing,
    needsReslice: false,
    builderConfig: {
      den,
      maxPans: 1,
      prefilled: 0,
      allowDenSwitch: false,
    },
    choices: buildChoices(ans, missing, terms, 1),
    workSteps: [
      {
        type: 'make_whole_step',
        title: `Find the missing ${w.pieces} to make 1 whole`,
        explanation: `1 whole ${w.container} has ${den} ${w.pieces}. Subtract the ${num} already filled: ${den} − ${num} = ${den - num} ${w.pieces} left (${den - num}/${den}).`,
        given,
        missing,
        finalResult: ans,
      },
    ],
    nightmareNote: null,
  };
}

/**
 * L2: Slice Siblings — Same denominator (2, 3, 4, 6, 8), answers <= 1
 */
function generateL2(dish) {
  const w = pieceWords(dish);
  const den = pick([3, 4, 4, 6, 6, 8, 8]);
  const isAdd = Math.random() < 0.55;
  let aNum, bNum, op, rawN;

  if (isAdd) {
    op = '+';
    aNum = randInt(1, den - 2);
    bNum = randInt(1, den - aNum);
    rawN = aNum + bNum;
  } else {
    op = '-';
    aNum = randInt(2, den);
    bNum = randInt(1, aNum - 1);
    rawN = aNum - bNum;
  }

  const a = frac(aNum, den);
  const b = frac(bNum, den);
  const rawAns = frac(rawN, den);
  const ans = reduce(rawAns);
  const terms = [
    { frac: a, op: '' },
    { frac: b, op },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 2,
    kind: 'binary',
    dish,
    promptText:
      op === '+'
        ? `Put these ${w.pieces} together on one ${w.container}:`
        : `Take away the extra ${w.pieces}:`,
    terms,
    commonDen: den,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: false,
    builderConfig: {
      den,
      maxPans: 1,
      prefilled: 0,
      allowDenSwitch: false,
    },
    choices: buildChoices(ans, rawAns, terms, 2),
    workSteps: buildBinaryWorkSteps(a, op, b, den, rawAns, ans, dish),
    nightmareNote: null,
  };
}

/**
 * L3: Double Decker — Same denominator, crossing 1 whole!
 */
function generateL3(dish) {
  const w = pieceWords(dish);
  const den = pick([3, 4, 5, 6, 8]);
  const isAdd = Math.random() < 0.65;
  let a, b, op, rawAns;

  if (isAdd) {
    op = '+';
    const aNum = randInt(Math.ceil(den / 2), den - 1);
    const minB = den - aNum + 1;
    const bNum = randInt(minB, den - 1);
    a = frac(aNum, den);
    b = frac(bNum, den);
    rawAns = frac(aNum + bNum, den);
  } else {
    op = '-';
    // Start between 1 + 1/d and 1 + (d-2)/d, subtract across 1 whole
    const extra = randInt(1, den - 2);
    const aNum = den + extra;
    const bNum = randInt(extra + 1, den - 1);
    a = frac(aNum, den);
    b = frac(bNum, den);
    rawAns = frac(aNum - bNum, den);
  }

  const ans = reduce(rawAns);
  const terms = [
    { frac: a, op: '' },
    { frac: b, op },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 3,
    kind: 'binary',
    dish,
    promptText:
      op === '+'
        ? `Double-decker order! Combine into ${w.containers}:`
        : `Serve part of this double-decker order:`,
    terms,
    commonDen: den,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: false,
    builderConfig: {
      den,
      maxPans: 2,
      prefilled: 0,
      allowDenSwitch: false,
    },
    choices: buildChoices(ans, rawAns, terms, 3),
    workSteps: buildBinaryWorkSteps(a, op, b, den, rawAns, ans, dish),
    nightmareNote: null,
  };
}

/**
 * L4: Easy Splits — One denominator divides the other!
 */
function generateL4(dish) {
  const w = pieceWords(dish);
  const pairs = [
    [2, 4],
    [2, 6],
    [2, 8],
    [3, 6],
    [3, 9],
    [4, 8],
    [2, 10],
    [5, 10],
    [4, 12],
    [6, 12],
    [3, 12],
  ];
  const [smallD, bigD] = pick(pairs);
  const flip = Math.random() < 0.5;
  const d1 = flip ? bigD : smallD;
  const d2 = flip ? smallD : bigD;

  const isAdd = Math.random() < 0.6;
  let a, b, op, rawAns;

  for (let tries = 0; tries < 40; tries++) {
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    // Avoid trivial equivalent of already matching fraction (e.g., 2/4 + 1/2 where 2/4 wasn't reduced)
    if (gcd(n1, d1) > 1 && Math.random() < 0.7) continue;
    if (gcd(n2, d2) > 1 && Math.random() < 0.7) continue;

    const f1 = frac(n1, d1);
    const f2 = frac(n2, d2);
    if (isAdd) {
      op = '+';
      a = f1;
      b = f2;
      rawAns = frac(a.n * (bigD / a.d) + b.n * (bigD / b.d), bigD);
      break;
    } else {
      op = '-';
      if (compare(f1, f2) === 0) continue;
      if (compare(f1, f2) > 0) {
        a = f1;
        b = f2;
      } else {
        a = f2;
        b = f1;
      }
      rawAns = frac(a.n * (bigD / a.d) - b.n * (bigD / b.d), bigD);
      if (rawAns.n > 0) break;
    }
  }

  if (!a || !b || !rawAns || rawAns.n <= 0) {
    a = frac(1, 2);
    b = frac(1, 4);
    op = '+';
    rawAns = frac(3, 4);
  }

  const commonDen = lcm(a.d, b.d);
  const ans = reduce(rawAns);
  const terms = [
    { frac: a, op: '' },
    { frac: b, op },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 4,
    kind: 'binary',
    dish,
    promptText: `One ${w.container} needs smaller ${w.pieces} to match!`,
    terms,
    commonDen,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: true,
    builderConfig: {
      den: commonDen,
      maxPans: rawAns.n > commonDen ? 2 : 1,
      prefilled: 0,
      allowDenSwitch: false,
    },
    choices: buildChoices(ans, rawAns, terms, 4),
    workSteps: buildBinaryWorkSteps(a, op, b, commonDen, rawAns, ans, dish),
    nightmareNote: null,
  };
}

/**
 * L5: Cross-Cut Chef — Unlike denominators with small LCM <= 12
 */
function generateL5(dish) {
  const w = pieceWords(dish);
  const pairs = [
    [2, 3],
    [3, 4],
    [2, 5],
    [4, 6],
    [3, 4],
    [2, 3],
  ];
  const [rawD1, rawD2] = pick(pairs);
  const flip = Math.random() < 0.5;
  const d1 = flip ? rawD2 : rawD1;
  const d2 = flip ? rawD1 : rawD2;
  const commonDen = lcm(d1, d2);
  const isAdd = Math.random() < 0.6;

  let a, b, op, rawAns;
  for (let tries = 0; tries < 50; tries++) {
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    if (gcd(n1, d1) > 1 || gcd(n2, d2) > 1) continue;
    const f1 = frac(n1, d1);
    const f2 = frac(n2, d2);
    if (isAdd) {
      op = '+';
      a = f1;
      b = f2;
      rawAns = frac(a.n * (commonDen / a.d) + b.n * (commonDen / b.d), commonDen);
      break;
    } else {
      op = '-';
      if (compare(f1, f2) === 0) continue;
      [a, b] = compare(f1, f2) > 0 ? [f1, f2] : [f2, f1];
      rawAns = frac(a.n * (commonDen / a.d) - b.n * (commonDen / b.d), commonDen);
      if (rawAns.n > 0) break;
    }
  }

  if (!a || !b || !rawAns || rawAns.n <= 0) {
    a = frac(1, 2);
    b = frac(1, 3);
    op = '+';
    rawAns = frac(5, 6);
  }

  const ans = reduce(rawAns);
  const terms = [
    { frac: a, op: '' },
    { frac: b, op },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 5,
    kind: 'binary',
    dish,
    promptText: `Re-cut both ${w.containers} to find a shared ${w.piece} size!`,
    terms,
    commonDen,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: true,
    builderConfig: {
      den: commonDen,
      maxPans: rawAns.n > commonDen ? 2 : 1,
      prefilled: 0,
      allowDenSwitch: false,
    },
    choices: buildChoices(ans, rawAns, terms, 5),
    workSteps: buildBinaryWorkSteps(a, op, b, commonDen, rawAns, ans, dish),
    nightmareNote: null,
  };
}

/**
 * L6: Master Reducer — Larger denominators (up to 16, LCM <= 24), simplifying required!
 */
function generateL6(dish) {
  const w = pieceWords(dish);
  const pairs = [
    [4, 6],
    [6, 8],
    [6, 9],
    [8, 12],
    [4, 10],
    [5, 10],
    [6, 12],
    [8, 16],
    [3, 15],
    [4, 12],
    [9, 12],
    [6, 15],
  ];

  let best = null;
  for (let tries = 0; tries < 60; tries++) {
    const [rawD1, rawD2] = pick(pairs);
    const flip = Math.random() < 0.5;
    const d1 = flip ? rawD2 : rawD1;
    const d2 = flip ? rawD1 : rawD2;
    const commonDen = lcm(d1, d2);
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    if (gcd(n1, d1) > 1 || gcd(n2, d2) > 1) continue;

    const isAdd = Math.random() < 0.55;
    const f1 = frac(n1, d1);
    const f2 = frac(n2, d2);
    let a, b, op, rawAns;
    if (isAdd) {
      op = '+';
      a = f1;
      b = f2;
      rawAns = frac(a.n * (commonDen / a.d) + b.n * (commonDen / b.d), commonDen);
    } else {
      op = '-';
      if (compare(f1, f2) === 0) continue;
      [a, b] = compare(f1, f2) > 0 ? [f1, f2] : [f2, f1];
      rawAns = frac(a.n * (commonDen / a.d) - b.n * (commonDen / b.d), commonDen);
    }

    const simplifies = gcd(rawAns.n, rawAns.d) > 1;
    best = { a, b, op, commonDen, rawAns };
    // Strongly prefer answers that genuinely simplify!
    if (simplifies) break;
  }

  const { a, b, op, commonDen, rawAns } = best;
  const ans = reduce(rawAns);
  const terms = [
    { frac: a, op: '' },
    { frac: b, op },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 6,
    kind: 'binary',
    dish,
    promptText: `Solve and serve in simplest form!`,
    terms,
    commonDen,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: a.d !== b.d,
    builderConfig: null,
    choices: buildChoices(ans, rawAns, terms, 6),
    workSteps: buildBinaryWorkSteps(a, op, b, commonDen, rawAns, ans, dish),
    nightmareNote: null,
  };
}

/**
 * L7: Mixed-Up Orders — Mixed numbers with carrying & borrowing!
 */
function generateL7(dish) {
  const w = pieceWords(dish);
  const pairs = [
    [2, 3],
    [2, 4],
    [3, 4],
    [3, 6],
    [4, 6],
    [4, 8],
    [2, 5],
    [5, 6],
  ];

  const isAdd = Math.random() < 0.5;
  let a, b, op, commonDen, rawAns;

  for (let tries = 0; tries < 60; tries++) {
    const [d1, d2] = pick(pairs);
    const cDen = lcm(d1, d2);
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    if (gcd(n1, d1) > 1 || gcd(n2, d2) > 1) continue;

    if (isAdd) {
      // Force carrying: n1/d1 + n2/d2 > 1
      if (n1 * d2 + n2 * d1 <= d1 * d2) continue;
      const w1 = randInt(1, 2);
      const w2 = randInt(1, 2);
      a = fromMixed(w1, n1, d1);
      b = fromMixed(w2, n2, d2);
      op = '+';
      commonDen = cDen;
      rawAns = frac(a.n * (cDen / a.d) + b.n * (cDen / b.d), cDen);
      break;
    } else {
      // Force borrowing: fractional part of a < fractional part of b, while whole of a > whole of b
      if (n1 * d2 >= n2 * d1) continue;
      const w2 = randInt(0, 1);
      const w1 = w2 + randInt(1, 2);
      a = fromMixed(w1, n1, d1);
      b = fromMixed(w2, n2, d2);
      op = '-';
      commonDen = cDen;
      rawAns = frac(a.n * (cDen / a.d) - b.n * (cDen / b.d), cDen);
      if (rawAns.n > 0) break;
    }
  }

  if (!a || !b || !rawAns) {
    a = fromMixed(2, 1, 4);
    b = fromMixed(0, 3, 4);
    op = '-';
    commonDen = 4;
    rawAns = frac(6, 4);
  }

  const ans = reduce(rawAns);
  const terms = [
    { frac: a, op: '' },
    { frac: b, op },
  ];

  // Rich mixed-number Show Work steps
  const mA = toMixed(a, false);
  const mB = toMixed(b, false);
  const aScaledNum = mA.num * (commonDen / mA.den);
  const bScaledNum = mB.num * (commonDen / mB.den);
  const steps = [];

  if (a.d !== b.d) {
    steps.push({
      type: 'reslice',
      title: `Match the slice sizes (common cut: ${commonDen})`,
      explanation: `Keep the whole ${w.containers} as they are, and re-slice the leftover parts into ${commonDen}ths: ${formatPlain(a)} = ${mA.whole} ${aScaledNum}/${commonDen}, and ${formatPlain(b)} = ${mB.whole > 0 ? `${mB.whole} ` : ''}${bScaledNum}/${commonDen}.`,
      conversions: [
        ...(commonDen / mA.den > 1
          ? [{ from: frac(mA.num, mA.den), to: frac(aScaledNum, commonDen), factor: commonDen / mA.den }]
          : []),
        ...(commonDen / mB.den > 1
          ? [{ from: frac(mB.num, mB.den), to: frac(bScaledNum, commonDen), factor: commonDen / mB.den }]
          : []),
      ],
      commonDen,
      leftBefore: frac(mA.num, mA.den),
      rightBefore: frac(mB.num, mB.den),
      leftAfter: frac(aScaledNum, commonDen),
      rightAfter: frac(bScaledNum, commonDen),
      op,
    });
  }

  if (op === '-') {
    const borrowedWhole = mA.whole - 1;
    const borrowedNum = aScaledNum + commonDen;
    steps.push({
      type: 'borrow',
      title: `Borrow 1 whole ${w.container}!`,
      explanation: `Since ${aScaledNum}/${commonDen} is smaller than ${bScaledNum}/${commonDen}, slice up 1 whole ${w.container} into ${commonDen}/${commonDen}: ${mA.whole} ${aScaledNum}/${commonDen} becomes ${borrowedWhole > 0 ? `${borrowedWhole} ` : ''}${borrowedNum}/${commonDen}.`,
      before: `${mA.whole} ${aScaledNum}/${commonDen}`,
      after: `${borrowedWhole > 0 ? `${borrowedWhole} ` : ''}${borrowedNum}/${commonDen}`,
      commonDen,
    });
    steps.push({
      type: 'combine',
      title: `Subtract wholes and slices`,
      explanation: `Wholes: ${borrowedWhole} − ${mB.whole} = ${borrowedWhole - mB.whole}. Slices: ${borrowedNum} − ${bScaledNum} = ${borrowedNum - bScaledNum} (${commonDen}ths).`,
      left: frac(a.n * (commonDen / a.d), commonDen),
      right: frac(b.n * (commonDen / b.d), commonDen),
      op: '-',
      rawResult: rawAns,
      commonDen,
    });
  } else {
    steps.push({
      type: 'combine',
      title: `Add wholes and slices, then carry!`,
      explanation: `Wholes: ${mA.whole} + ${mB.whole} = ${mA.whole + mB.whole}. Slices: ${aScaledNum} + ${bScaledNum} = ${aScaledNum + bScaledNum}/${commonDen} — that's 1 extra whole ${w.container} plus ${(aScaledNum + bScaledNum) - commonDen}/${commonDen}!`,
      left: frac(a.n * (commonDen / a.d), commonDen),
      right: frac(b.n * (commonDen / b.d), commonDen),
      op: '+',
      rawResult: rawAns,
      commonDen,
    });
  }

  if (gcd(rawAns.n, rawAns.d) > 1 || rawAns.n >= rawAns.d) {
    steps.push({
      type: 'simplify',
      title: `Final simplified order`,
      explanation: `Write the final answer in simplest mixed form: ${formatPlain(ans, { preferMixed: true, reduced: true })}.`,
      rawResult: rawAns,
      finalResult: ans,
    });
  }

  return {
    id: `prob-${problemSeq++}`,
    level: 7,
    kind: 'binary',
    dish,
    promptText:
      op === '+'
        ? `Combine these mixed-number orders (watch the carry!):`
        : `Subtract carefully (you'll need to borrow a whole ${w.container}!):`,
    terms,
    commonDen,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: a.d !== b.d,
    builderConfig: null,
    choices: buildChoices(ans, rawAns, terms, 7),
    workSteps: steps,
    nightmareNote: null,
  };
}

/**
 * L8: Head Chef — 3-fraction combos OR recipe scaling (multiplication)
 */
function generateL8(dish) {
  const w = pieceWords(dish);
  const doTriple = Math.random() < 0.58;

  if (doTriple) {
    const triples = [
      [2, 3, 6],
      [2, 4, 6],
      [3, 4, 6],
      [2, 3, 4],
      [3, 4, 12],
      [4, 6, 8],
      [2, 5, 10],
      [3, 6, 8],
    ];

    for (let tries = 0; tries < 50; tries++) {
      const [d1, d2, d3] = shuffle(pick(triples));
      const cDen = lcmMany([d1, d2, d3]);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const n3 = randInt(1, d3 - 1);
      if (gcd(n1, d1) > 1 || gcd(n2, d2) > 1 || gcd(n3, d3) > 1) continue;

      const op2 = pick(['+', '-']);
      const op3 = op2 === '-' ? '+' : pick(['+', '-']);

      const s1 = n1 * (cDen / d1);
      const s2 = n2 * (cDen / d2);
      const s3 = n3 * (cDen / d3);

      const totalN = s1 + (op2 === '+' ? s2 : -s2) + (op3 === '+' ? s3 : -s3);
      if (totalN <= 0) continue;

      const f1 = frac(n1, d1);
      const f2 = frac(n2, d2);
      const f3 = frac(n3, d3);
      const rawAns = frac(totalN, cDen);
      const ans = reduce(rawAns);
      const terms = [
        { frac: f1, op: '' },
        { frac: f2, op: op2 },
        { frac: f3, op: op3 },
      ];

      const workSteps = [
        {
          type: 'multi_reslice',
          title: `Find one common slice size for all 3 (${cDen})`,
          explanation: `The smallest number divisible by ${d1}, ${d2}, and ${d3} is ${cDen}. Convert each fraction to ${cDen}ths.`,
          commonDen: cDen,
          convertedTerms: [
            { from: f1, to: frac(s1, cDen), op: '' },
            { from: f2, to: frac(s2, cDen), op: op2 },
            { from: f3, to: frac(s3, cDen), op: op3 },
          ],
        },
        {
          type: 'multi_combine',
          title: `Combine the top numbers left to right`,
          explanation: `${s1} ${op2 === '+' ? '+' : '−'} ${s2} ${op3 === '+' ? '+' : '−'} ${s3} = ${totalN}, giving ${totalN}/${cDen}.`,
          rawResult: rawAns,
          commonDen: cDen,
        },
      ];

      if (gcd(rawAns.n, rawAns.d) > 1 || rawAns.n >= rawAns.d) {
        workSteps.push({
          type: 'simplify',
          title: `Simplify to Head Chef standards`,
          explanation: `${totalN}/${cDen} simplifies to ${formatPlain(ans, { preferMixed: true, reduced: true })}.`,
          rawResult: rawAns,
          finalResult: ans,
        });
      }

      return {
        id: `prob-${problemSeq++}`,
        level: 8,
        kind: 'triple',
        dish,
        promptText: `Triple-ticket combo! Put all three fractions together:`,
        terms,
        commonDen: cDen,
        answer: ans,
        rawAnswer: rawAns,
        needsReslice: true,
        builderConfig: null,
        choices: buildChoices(ans, rawAns, terms, 8),
        workSteps,
        nightmareNote: null,
      };
    }
  }

  // Recipe Scaling (Multiplication of fractions / mixed numbers)
  const d1 = pick([3, 4, 5, 6, 8]);
  const d2 = pick([2, 3, 4, 5, 6]);
  let n1 = randInt(1, d1 - 1);
  while (gcd(n1, d1) > 1) n1 = randInt(1, d1 - 1);
  const useMixed = Math.random() < 0.45;
  let n2 = randInt(1, d2 - 1);
  while (gcd(n2, d2) > 1) n2 = randInt(1, d2 - 1);
  const f1 = frac(n1, d1);
  const f2 = useMixed ? fromMixed(1, n2, d2) : frac(n2, d2);

  const rawAns = frac(f1.n * f2.n, f1.d * f2.d);
  const ans = reduce(rawAns);
  const terms = [
    { frac: f1, op: '' },
    { frac: f2, op: '×' },
  ];

  const workSteps = [];
  if (useMixed) {
    workSteps.push({
      type: 'convert_improper',
      title: `Turn mixed numbers into improper fractions`,
      explanation: `${formatPlain(f2)} = ${f2.n}/${f2.d} (that's 1×${f2.d} + ${n2} slices).`,
      from: f2,
      to: f2,
    });
  }
  workSteps.push({
    type: 'multiply_step',
    title: `Multiply straight across!`,
    explanation: `Top × top: ${f1.n} × ${f2.n} = ${rawAns.n}. Bottom × bottom: ${f1.d} × ${f2.d} = ${rawAns.d}.`,
    left: f1,
    right: f2,
    rawResult: rawAns,
  });
  if (gcd(rawAns.n, rawAns.d) > 1 || rawAns.n >= rawAns.d) {
    workSteps.push({
      type: 'simplify',
      title: `Simplify the result`,
      explanation: `${rawAns.n}/${rawAns.d} reduces to ${formatPlain(ans, { preferMixed: true, reduced: true })}.`,
      rawResult: rawAns,
      finalResult: ans,
    });
  }

  return {
    id: `prob-${problemSeq++}`,
    level: 8,
    kind: 'scale',
    dish,
    promptText: `Recipe scaling! Make ${formatPlain(f1)} of a ${formatPlain(f2)} ${w.container} order:`,
    terms,
    commonDen: null,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: false,
    builderConfig: null,
    choices: buildChoices(ans, rawAns, terms, 8),
    workSteps,
    nightmareNote: null,
  };
}

/**
 * L9: Kitchen Nightmare — Humble the Parents!
 * Archetypes:
 *  1) Ugly co-prime denominators (e.g. 7/13 + 5/11)
 *  2) 3-term mixed borrowing chaos (e.g. 3 2/7 - 1 8/9 + 1/3)
 *  3) Mixed-number fraction division (e.g. 2 3/7 ÷ 1 5/11)
 */
function generateL9(dish) {
  const w = pieceWords(dish);
  const archetype = pick(['coprime', 'triple_mixed', 'division']);

  if (archetype === 'coprime') {
    const primes = [7, 9, 11, 13, 14, 15, 17];
    let d1 = pick(primes);
    let d2 = pick(primes);
    let guard = 0;
    while ((d1 === d2 || gcd(d1, d2) > 1 || d1 * d2 < 63 || d1 * d2 > 187) && guard < 50) {
      guard++;
      d1 = pick(primes);
      d2 = pick(primes);
    }
    const n1 = randInt(2, d1 - 1);
    const n2 = randInt(2, d2 - 1);
    const isAdd = Math.random() < 0.55;
    const f1 = frac(n1, d1);
    const f2 = frac(n2, d2);
    const commonDen = lcm(d1, d2);

    let a, b, op, rawAns;
    if (isAdd) {
      op = '+';
      a = f1;
      b = f2;
      rawAns = frac(a.n * (commonDen / a.d) + b.n * (commonDen / b.d), commonDen);
    } else {
      op = '-';
      [a, b] = compare(f1, f2) >= 0 ? [f1, f2] : [f2, f1];
      if (equals(a, b)) a = frac(Math.min(a.d - 1, a.n + 1), a.d);
      rawAns = frac(a.n * (commonDen / a.d) - b.n * (commonDen / b.d), commonDen);
    }

    const ans = reduce(rawAns);
    const terms = [
      { frac: a, op: '' },
      { frac: b, op },
    ];

    return {
      id: `prob-${problemSeq++}`,
      level: 9,
      kind: 'binary',
      dish,
      promptText: `NIGHTMARE ORDER! Good luck slicing this into ${commonDen}ths, Chef!`,
      terms,
      commonDen,
      answer: ans,
      rawAnswer: rawAns,
      needsReslice: true,
      builderConfig: null,
      choices: buildChoices(ans, rawAns, terms, 9),
      workSteps: buildBinaryWorkSteps(a, op, b, commonDen, rawAns, ans, dish),
      nightmareNote: `That's ${commonDen} microscopic ${w.pieces} — hope you brought a laser cutter!`,
    };
  }

  if (archetype === 'triple_mixed') {
    const sets = [
      [7, 9, 3],
      [7, 6, 4],
      [8, 9, 6],
      [5, 7, 2],
      [6, 11, 3],
    ];
    const [d1, d2, d3] = pick(sets);
    const cDen = lcmMany([d1, d2, d3]);
    const w2 = randInt(1, 2);
    const w1 = w2 + randInt(1, 2);
    let n1 = randInt(1, d1 - 2);
    while (gcd(n1, d1) > 1) n1 = randInt(1, d1 - 1);
    let n2 = randInt(Math.ceil(d2 / 2), d2 - 1);
    while (gcd(n2, d2) > 1) n2 = randInt(1, d2 - 1);
    let n3 = randInt(1, d3 - 1);
    while (gcd(n3, d3) > 1) n3 = randInt(1, d3 - 1);

    const f1 = fromMixed(w1, n1, d1);
    const f2 = fromMixed(w2, n2, d2);
    const f3 = frac(n3, d3);

    const s1 = f1.n * (cDen / f1.d);
    const s2 = f2.n * (cDen / f2.d);
    const s3 = f3.n * (cDen / f3.d);
    const totalN = s1 - s2 + s3;

    const rawAns = frac(totalN, cDen);
    const ans = reduce(rawAns);
    const terms = [
      { frac: f1, op: '' },
      { frac: f2, op: '-' },
      { frac: f3, op: '+' },
    ];

    const workSteps = [
      {
        type: 'multi_reslice',
        title: `Convert everything to ${cDen}ths`,
        explanation: `Turn mixed numbers into improper fractions and scale every term to the common denominator ${cDen}.`,
        commonDen: cDen,
        convertedTerms: [
          { from: f1, to: frac(s1, cDen), op: '' },
          { from: f2, to: frac(s2, cDen), op: '-' },
          { from: f3, to: frac(s3, cDen), op: '+' },
        ],
      },
      {
        type: 'multi_combine',
        title: `Crunch those numerators!`,
        explanation: `${s1} − ${s2} + ${s3} = ${totalN}, giving ${totalN}/${cDen}.`,
        rawResult: rawAns,
        commonDen: cDen,
      },
      {
        type: 'simplify',
        title: `Survive & simplify`,
        explanation: `${totalN}/${cDen} = ${formatPlain(ans, { preferMixed: true, reduced: true })}.`,
        rawResult: rawAns,
        finalResult: ans,
      },
    ];

    return {
      id: `prob-${problemSeq++}`,
      level: 9,
      kind: 'triple',
      dish,
      promptText: `NIGHTMARE COMBO! Three-way mixed fraction mayhem:`,
      terms,
      commonDen: cDen,
      answer: ans,
      rawAnswer: rawAns,
      needsReslice: true,
      builderConfig: null,
      choices: buildChoices(ans, rawAns, terms, 9),
      workSteps,
      nightmareNote: `${cDen} tiny ${w.pieces} and a borrow! Kids, grab popcorn and watch!`,
    };
  }

  // Mixed-number division (Keep–Change–Flip)
  const d1 = pick([5, 7, 8, 9, 11]);
  const d2 = pick([4, 6, 7, 9, 11]);
  const f1 = fromMixed(randInt(1, 3), randInt(1, d1 - 1), d1);
  const f2 = fromMixed(randInt(1, 2), randInt(1, d2 - 1), d2);
  const flipped = frac(f2.d, f2.n);
  const rawAns = frac(f1.n * flipped.n, f1.d * flipped.d);
  const ans = reduce(rawAns);
  const terms = [
    { frac: f1, op: '' },
    { frac: f2, op: '÷' },
  ];

  const workSteps = [
    {
      type: 'convert_improper',
      title: `Step 1: Convert both to improper fractions`,
      explanation: `${formatPlain(f1)} = ${f1.n}/${f1.d}, and ${formatPlain(f2)} = ${f2.n}/${f2.d}.`,
      from: f1,
      to: f2,
    },
    {
      type: 'multiply_step',
      title: `Step 2: Keep – Change – Flip!`,
      explanation: `Dividing by ${f2.n}/${f2.d} is the same as multiplying by its flip ${flipped.n}/${flipped.d}: (${f1.n} × ${flipped.n}) / (${f1.d} × ${flipped.d}) = ${rawAns.n}/${rawAns.d}.`,
      left: f1,
      right: flipped,
      rawResult: rawAns,
    },
    {
      type: 'simplify',
      title: `Step 3: Reduce to simplest form`,
      explanation: `${rawAns.n}/${rawAns.d} simplifies to ${formatPlain(ans, { preferMixed: true, reduced: true })}.`,
      rawResult: rawAns,
      finalResult: ans,
    },
  ];

  return {
    id: `prob-${problemSeq++}`,
    level: 9,
    kind: 'divide',
    dish,
    promptText: `NIGHTMARE DIVISION! How many ${formatPlain(f2)} servings fit into ${formatPlain(f1)}?`,
    terms,
    commonDen: null,
    answer: ans,
    rawAnswer: rawAns,
    needsReslice: false,
    builderConfig: null,
    choices: buildChoices(ans, rawAns, terms, 9),
    workSteps,
    nightmareNote: `Mixed fraction division — no calculator allowed, Chef!`,
  };
}

/**
 * Main entry point to generate a fresh problem for a given level, dish, and input mode.
 */
export function generateProblem(level, dish = 'pizza', inputMode = 'choices') {
  switch (Number(level)) {
    case 1:
      return generateL1(dish, inputMode);
    case 2:
      return generateL2(dish);
    case 3:
      return generateL3(dish);
    case 4:
      return generateL4(dish);
    case 5:
      return generateL5(dish);
    case 6:
      return generateL6(dish);
    case 7:
      return generateL7(dish);
    case 8:
      return generateL8(dish);
    case 9:
      return generateL9(dish);
    default:
      return generateL1(dish, inputMode);
  }
}
