/**
 * Exact integer fraction arithmetic and formatting utilities.
 * Zero floating-point math ensures complete accuracy across L1–L9.
 */

export function gcd(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a, b) {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function lcmMany(values) {
  return values.reduce((acc, v) => lcm(acc, v), 1);
}

/**
 * Create a raw (unreduced) fraction object { n, d }.
 */
export function frac(n, d = 1) {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) {
    throw new Error(`Invalid fraction: ${n}/${d}`);
  }
  if (d < 0) return { n: -n, d: -d };
  return { n, d };
}

export function fromMixed(whole, num, den) {
  const sign = whole < 0 ? -1 : 1;
  const absWhole = Math.abs(whole);
  return frac(sign * (absWhole * den + num), den);
}

export function reduce(f) {
  if (f.n === 0) return { n: 0, d: 1 };
  const g = gcd(f.n, f.d);
  const d = f.d < 0 ? -f.d : f.d;
  const n = f.d < 0 ? -f.n : f.n;
  return { n: n / g, d: d / g };
}

export function toMixed(f, shouldReduce = true) {
  const r = shouldReduce ? reduce(f) : frac(f.n, f.d);
  const sign = r.n < 0 ? -1 : 1;
  const absN = Math.abs(r.n);
  const whole = Math.floor(absN / r.d);
  const num = absN % r.d;
  return { sign, whole, num, den: r.d };
}

export function add(a, b) {
  return reduce({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
}

export function sub(a, b) {
  return reduce({ n: a.n * b.d - b.n * a.d, d: a.d * b.d });
}

export function mul(a, b) {
  return reduce({ n: a.n * b.n, d: a.d * b.d });
}

export function div(a, b) {
  if (b.n === 0) throw new Error('Division by zero fraction');
  return reduce({ n: a.n * b.d, d: a.d * b.n });
}

export function equals(a, b) {
  return a.n * b.d === b.n * a.d;
}

export function compare(a, b) {
  const diff = a.n * b.d - b.n * a.d;
  return diff < 0 ? -1 : diff > 0 ? 1 : 0;
}

export function isSimplified(f) {
  if (f.n === 0) return f.d === 1;
  return gcd(Math.abs(f.n), f.d) === 1;
}

export function fracKey(f) {
  const r = reduce(f);
  return `${r.n}/${r.d}`;
}

export function rawKey(f) {
  return `${f.n}/${f.d}`;
}

/**
 * Plain-text representation (for aria labels, tests, hints).
 */
export function formatPlain(f, { preferMixed = true, reduced = false } = {}) {
  const val = reduced ? reduce(f) : f;
  if (val.n === 0) return '0';
  if (val.d === 1) return String(val.n);
  if (preferMixed && Math.abs(val.n) >= val.d) {
    const m = toMixed(val, false);
    const prefix = m.sign < 0 ? '-' : '';
    if (m.num === 0) return `${prefix}${m.whole}`;
    return `${prefix}${m.whole} ${m.num}/${m.den}`;
  }
  return `${val.n}/${val.d}`;
}

/**
 * Stacked HTML math fraction for crystal-clear display.
 */
export function formatFractionHTML(
  f,
  { preferMixed = true, reduced = false, size = 'md', highlightDen = false } = {}
) {
  const val = reduced ? reduce(f) : f;
  const sizeClass = `frac-size-${size}`;
  if (val.n === 0) {
    return `<span class="math-frac ${sizeClass}"><span class="frac-whole">0</span></span>`;
  }
  if (val.d === 1) {
    return `<span class="math-frac ${sizeClass}"><span class="frac-whole">${val.n}</span></span>`;
  }
  const denClass = highlightDen ? 'frac-den frac-den-highlight' : 'frac-den';
  if (preferMixed && Math.abs(val.n) >= val.d) {
    const m = toMixed(val, false);
    const signStr = m.sign < 0 ? '−' : '';
    if (m.num === 0) {
      return `<span class="math-frac ${sizeClass}"><span class="frac-whole">${signStr}${m.whole}</span></span>`;
    }
    return `<span class="math-frac ${sizeClass}"><span class="frac-whole">${signStr}${m.whole}</span><span class="frac-stack"><span class="frac-num">${m.num}</span><span class="frac-bar"></span><span class="${denClass}">${m.den}</span></span></span>`;
  }
  const signStr = val.n < 0 ? '−' : '';
  const absN = Math.abs(val.n);
  return `<span class="math-frac ${sizeClass}">${signStr ? `<span class="frac-sign">${signStr}</span>` : ''}<span class="frac-stack"><span class="frac-num">${absN}</span><span class="frac-bar"></span><span class="${denClass}">${val.d}</span></span></span>`;
}

/**
 * Build a fraction from user keypad fields { whole, num, den }.
 * Returns null if incomplete or invalid.
 */
export function parseKeypadEntry({ whole, num, den }) {
  const wStr = String(whole ?? '').trim();
  const nStr = String(num ?? '').trim();
  const dStr = String(den ?? '').trim();

  if (!wStr && !nStr && !dStr) return null;

  // Whole-number only (e.g. "2")
  if (wStr && !nStr && !dStr) {
    const w = Number.parseInt(wStr, 10);
    if (!Number.isInteger(w) || w < 0) return null;
    return { frac: frac(w, 1), enteredMixed: true, rawWhole: w, rawNum: 0, rawDen: 1 };
  }

  // Must have both numerator and denominator if either is filled
  if (!nStr || !dStr) return null;
  const w = wStr ? Number.parseInt(wStr, 10) : 0;
  const n = Number.parseInt(nStr, 10);
  const d = Number.parseInt(dStr, 10);

  if (!Number.isInteger(w) || !Number.isInteger(n) || !Number.isInteger(d)) return null;
  if (w < 0 || n < 0 || d <= 0) return null;
  if (w === 0 && n === 0) return { frac: frac(0, 1), enteredMixed: false, rawWhole: 0, rawNum: 0, rawDen: d };

  return {
    frac: frac(w * d + n, d),
    enteredMixed: w > 0,
    rawWhole: w,
    rawNum: n,
    rawDen: d,
  };
}

/**
 * Evaluate a submitted fraction against the expected reduced answer.
 *
 * Returns:
 * - { status: 'correct', equivalentHint: string | null }
 * - { status: 'needs_simplify', simplifiedText: string }
 * - { status: 'wrong' }
 */
export function evaluateAnswer(submitted, expected, { requireSimplified = false } = {}) {
  if (!submitted || !expected) return { status: 'wrong' };
  const expRed = reduce(expected);
  if (!equals(submitted, expRed)) {
    return { status: 'wrong' };
  }

  const subIsReduced = isSimplified(submitted);
  const isWholeAsFraction = submitted.d > 1 && submitted.n % submitted.d === 0;

  if (!subIsReduced || isWholeAsFraction) {
    const simplifiedText = formatPlain(expRed, { preferMixed: true, reduced: true });
    if (requireSimplified) {
      return {
        status: 'needs_simplify',
        simplifiedText,
      };
    }
    return {
      status: 'correct',
      equivalentHint: simplifiedText,
    };
  }

  // Even if reduced as an improper fraction like 5/4, accept it cleanly;
  // if > 1 whole and improper, show a gentle mixed-number note if helpful.
  return {
    status: 'correct',
    equivalentHint: null,
  };
}
