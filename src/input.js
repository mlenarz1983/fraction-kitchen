/**
 * Answer input renderers (Kitchen Order Ticket style):
 * 1. Compare Bigger (L01 2-choice share comparison)
 * 2. Interactive Slice/Slot Builder (tap directly on Pizza or Bento Box)
 * 3. Multiple Choice (4 sharp tactile ticket buttons)
 * 4. Custom Tablet Fraction Keypad (Whole / Top / Bottom slots + 0-9 mechanical pad)
 */

import { formatFractionHTML, frac, parseKeypadEntry } from './math.js';
import { renderDishFractionHTML, renderSingleBentoSVG, renderSinglePizzaSVG } from './visuals.js';

export function renderAnswerInputHTML({ station, player, resolved }) {
  if (station.solved) {
    return `
      <div class="served-next-bar">
        <button type="button" class="btn btn-primary btn-lg" data-action="next-order" id="btn-next-order">
          Next Order →
        </button>
      </div>`;
  }

  // L01 "Which is more?" always uses the clean 2-option comparison picker
  if (station.problem.kind === 'compare_bigger') {
    return renderCompareInput({ station });
  }

  const mode = resolved.inputMode;
  if (mode === 'builder' && station.problem.builderConfig) {
    return renderBuilderInput({ station, player });
  }
  if (mode === 'choices') {
    return renderChoicesInput({ station, player, resolved });
  }
  return renderKeypadInput({ station });
}

function renderCompareInput({ station }) {
  const opts = station.problem.compareOptions;
  return `
    <div class="compare-grid">
      ${opts
        .map(
          (f, idx) => `
          <button
            type="button"
            class="choice-key compare-key"
            data-action="pick-compare"
            data-compare-idx="${idx}"
            id="compare-opt-${idx}"
          >
            <span class="mono-label">OPTION ${idx === 0 ? 'A' : 'B'}</span>
            <span class="choice-frac">${formatFractionHTML(f, { preferMixed: false, size: 'xl' })}</span>
          </button>`
        )
        .join('')}
    </div>`;
}

function renderBuilderInput({ station, player }) {
  const cfg = station.problem.builderConfig;
  const den = cfg.den;
  const maxPans = cfg.maxPans || 1;
  const selectedSet = new Set(station.selectedSlices);
  const count = selectedSet.size;
  const renderer = player.dish === 'bento' ? renderSingleBentoSVG : renderSinglePizzaSVG;
  const panSize = maxPans > 1 ? 136 : 154;
  const pieceWord = player.dish === 'bento' ? 'slots' : 'slices';

  const pans = [];
  for (let p = 0; p < maxPans; p++) {
    pans.push(`
      <div class="builder-pan-wrap">
        ${renderer({
          den,
          filledSet: selectedSet,
          ingredient: player.ingredient,
          size: panSize,
          interactive: true,
          panIndex: p,
        })}
      </div>`);
  }

  const liveFrac = count > 0 ? frac(count, den) : frac(0, 1);

  return `
    <div class="input-builder">
      <div class="builder-instruction mono-label">
        TAP ${pieceWord.toUpperCase()} ON THE ${den}-${pieceWord.slice(0, -1).toUpperCase()} ${player.dish === 'bento' ? 'BENTO' : 'PAN'}
      </div>
      <div class="builder-pans-row ${maxPans > 1 ? 'is-double' : ''}">
        ${pans.join('')}
      </div>
      <div class="builder-footer">
        <div class="builder-readout">
          <span class="mono-label">BUILT</span>
          ${formatFractionHTML(liveFrac, { preferMixed: maxPans > 1, size: 'md' })}
        </div>
        <div class="builder-actions">
          <button type="button" class="btn btn-outline" data-action="builder-clear" ${count === 0 ? 'disabled' : ''}>
            Clear
          </button>
          <button type="button" class="btn btn-primary" data-action="builder-submit" id="btn-serve-order" ${count === 0 ? 'disabled' : ''}>
            Serve Order
          </button>
        </div>
      </div>
    </div>`;
}

function renderChoicesInput({ station, player, resolved }) {
  const { problem } = station;
  const showMiniDishes =
    resolved.showVisuals &&
    problem.level >= 2 &&
    problem.level <= 4 &&
    problem.kind !== 'equiv_choice';

  const cards = problem.choices
    .map((choice, idx) => {
      const miniDish =
        showMiniDishes && choice.frac.d <= 12 && choice.frac.n <= choice.frac.d * 2
          ? `<div class="choice-mini-dish">${renderDishFractionHTML(choice.frac, {
              dish: player.dish,
              ingredient: player.ingredient,
              size: 54,
            })}</div>`
          : '';

      return `
        <button
          type="button"
          class="choice-key"
          data-action="pick-choice"
          data-choice-idx="${idx}"
          id="choice-${idx}"
        >
          ${miniDish}
          <span class="choice-frac">${formatFractionHTML(choice.frac, { preferMixed: true, reduced: true, size: 'lg' })}</span>
        </button>`;
    })
    .join('');

  return `<div class="choices-grid">${cards}</div>`;
}

function renderKeypadInput({ station }) {
  const kp = station.keypad;
  const parsed = parseKeypadEntry(kp);
  const canSubmit = Boolean(parsed && parsed.frac.n > 0);
  const showWholeSlot = station.problem.level >= 3 || kp.whole !== '';

  const digitButtons = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
    .map(
      (d) =>
        `<button type="button" class="kp-key" data-action="kp-digit" data-digit="${d}">${d}</button>`
    )
    .join('');

  return `
    <div class="keypad-wrap">
      <div class="keypad-display-row">
        <div class="keypad-fraction-slots">
          ${
            showWholeSlot
              ? `<button type="button" class="kp-slot kp-slot-whole ${kp.activeField === 'whole' ? 'is-active' : ''}" data-action="kp-focus" data-field="whole" aria-label="Whole number">
                  <span class="kp-slot-hint">WHOLE</span>
                  <span class="kp-slot-val">${kp.whole || '—'}</span>
                </button>`
              : ''
          }
          <div class="kp-stack">
            <button type="button" class="kp-slot kp-slot-num ${kp.activeField === 'num' ? 'is-active' : ''}" data-action="kp-focus" data-field="num" aria-label="Numerator (top)">
              <span class="kp-slot-hint">TOP</span>
              <span class="kp-slot-val">${kp.num || '?'}</span>
            </button>
            <div class="kp-bar"></div>
            <button type="button" class="kp-slot kp-slot-den ${kp.activeField === 'den' ? 'is-active' : ''}" data-action="kp-focus" data-field="den" aria-label="Denominator (bottom)">
              <span class="kp-slot-hint">BOTTOM</span>
              <span class="kp-slot-val">${kp.den || '?'}</span>
            </button>
          </div>
        </div>
        <div class="keypad-quick-controls">
          <button type="button" class="btn btn-outline btn-sm" data-action="kp-next">Next Field ⇥</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="kp-backspace">Delete</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="kp-clear">Clear</button>
        </div>
      </div>
      <div class="keypad-grid">
        ${digitButtons}
        <button type="button" class="kp-key kp-key-submit" data-action="kp-submit" id="btn-serve-order" ${canSubmit ? '' : 'disabled'}>
          SERVE
        </button>
      </div>
    </div>`;
}
