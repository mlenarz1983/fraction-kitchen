/**
 * Answer input renderers for Tablet & Desktop:
 * 1. Interactive Slice/Slot Builder (tap directly on Pizza or Bento Box)
 * 2. Multiple Choice (4 tactile cards)
 * 3. Custom Tablet Fraction Keypad (Whole / Top / Bottom slots + 0-9 pad)
 */

import { formatFractionHTML, frac, parseKeypadEntry } from './math.js';
import { renderDishFractionHTML, renderSingleBentoSVG, renderSinglePizzaSVG } from './visuals.js';

export function renderAnswerInputHTML({
  station,
  player,
  resolved,
  stationKey,
  compact = false,
}) {
  if (station.solved) {
    return `
      <div class="served-next-bar">
        <button type="button" class="btn btn-primary btn-lg" data-action="next-order" data-station="${stationKey}" id="btn-next-${stationKey}">
          Next Order →
        </button>
      </div>`;
  }

  const mode = resolved.inputMode;
  if (mode === 'builder' && station.problem.builderConfig) {
    return renderBuilderInput({ station, player, stationKey, compact });
  }
  if (mode === 'choices') {
    return renderChoicesInput({ station, player, resolved, stationKey, compact });
  }
  return renderKeypadInput({ station, player, stationKey, compact });
}

function renderBuilderInput({ station, player, stationKey, compact }) {
  const cfg = station.problem.builderConfig;
  const den = cfg.den;
  const maxPans = cfg.maxPans || 1;
  const selectedSet = new Set(station.selectedSlices);
  const count = selectedSet.size;
  const renderer = player.dish === 'bento' ? renderSingleBentoSVG : renderSinglePizzaSVG;
  const panSize = compact ? (maxPans > 1 ? 104 : 124) : maxPans > 1 ? 142 : 176;
  const pieceWord = player.dish === 'bento' ? 'slots' : 'slices';

  const pans = [];
  for (let p = 0; p < maxPans; p++) {
    pans.push(`
      <div class="builder-pan-wrap" data-builder-station="${stationKey}">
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
    <div class="input-builder" data-station="${stationKey}">
      <div class="builder-instruction">
        Tap ${pieceWord} on your ${player.dish === 'bento' ? 'bento box' : 'pizza'} to build your answer:
      </div>
      <div class="builder-pans-row ${maxPans > 1 ? 'is-double' : ''}">
        ${pans.join('')}
      </div>
      <div class="builder-footer">
        <div class="builder-readout">
          <span class="builder-readout-label">Your dish:</span>
          ${formatFractionHTML(liveFrac, { preferMixed: maxPans > 1, size: 'md' })}
        </div>
        <div class="builder-actions">
          <button type="button" class="btn btn-soft" data-action="builder-clear" data-station="${stationKey}" ${count === 0 ? 'disabled' : ''}>
            Clear
          </button>
          <button type="button" class="btn btn-primary" data-action="builder-submit" data-station="${stationKey}" id="btn-serve-${stationKey}" ${count === 0 ? 'disabled' : ''}>
            Serve Order!
          </button>
        </div>
      </div>
    </div>`;
}

function renderChoicesInput({ station, player, resolved, stationKey, compact }) {
  const { problem } = station;
  // Show mini dish previews on choices for L2–L4 when visuals enabled and not compact
  const showMiniDishes =
    resolved.showVisuals &&
    !compact &&
    problem.level >= 2 &&
    problem.level <= 4 &&
    problem.kind !== 'identify';

  const cards = problem.choices
    .map((choice, idx) => {
      const miniDish =
        showMiniDishes && choice.frac.d <= 12 && choice.frac.n <= choice.frac.d * 2
          ? `<div class="choice-mini-dish">${renderDishFractionHTML(choice.frac, {
              dish: player.dish,
              ingredient: player.ingredient,
              size: 56,
            })}</div>`
          : '';

      return `
        <button
          type="button"
          class="choice-card"
          data-action="pick-choice"
          data-station="${stationKey}"
          data-choice-idx="${idx}"
          id="choice-${stationKey}-${idx}"
        >
          ${miniDish}
          <span class="choice-frac">${formatFractionHTML(choice.frac, { preferMixed: true, reduced: true, size: compact ? 'md' : 'lg' })}</span>
        </button>`;
    })
    .join('');

  return `<div class="choices-grid ${compact ? 'is-compact' : ''}">${cards}</div>`;
}

function renderKeypadInput({ station, stationKey, compact }) {
  const kp = station.keypad;
  const parsed = parseKeypadEntry(kp);
  const canSubmit = Boolean(parsed && parsed.frac.n > 0);
  const showWholeSlot = station.problem.level >= 3 || kp.whole !== '';

  const digitButtons = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
    .map(
      (d) =>
        `<button type="button" class="kp-key" data-action="kp-digit" data-station="${stationKey}" data-digit="${d}">${d}</button>`
    )
    .join('');

  return `
    <div class="keypad-wrap ${compact ? 'is-compact' : ''}" data-station="${stationKey}">
      <div class="keypad-display-row">
        <div class="keypad-fraction-slots">
          ${
            showWholeSlot
              ? `<button type="button" class="kp-slot kp-slot-whole ${kp.activeField === 'whole' ? 'is-active' : ''}" data-action="kp-focus" data-station="${stationKey}" data-field="whole" aria-label="Whole number">
                  <span class="kp-slot-hint">whole</span>
                  <span class="kp-slot-val">${kp.whole || '·'}</span>
                </button>`
              : ''
          }
          <div class="kp-stack">
            <button type="button" class="kp-slot kp-slot-num ${kp.activeField === 'num' ? 'is-active' : ''}" data-action="kp-focus" data-station="${stationKey}" data-field="num" aria-label="Numerator (top)">
              <span class="kp-slot-hint">top</span>
              <span class="kp-slot-val">${kp.num || '?'}</span>
            </button>
            <div class="kp-bar"></div>
            <button type="button" class="kp-slot kp-slot-den ${kp.activeField === 'den' ? 'is-active' : ''}" data-action="kp-focus" data-station="${stationKey}" data-field="den" aria-label="Denominator (bottom)">
              <span class="kp-slot-hint">bottom</span>
              <span class="kp-slot-val">${kp.den || '?'}</span>
            </button>
          </div>
        </div>
        <div class="keypad-quick-controls">
          <button type="button" class="btn btn-soft btn-sm" data-action="kp-next" data-station="${stationKey}">Next Box ⇥</button>
          <button type="button" class="btn btn-soft btn-sm" data-action="kp-backspace" data-station="${stationKey}">⌫</button>
          <button type="button" class="btn btn-soft btn-sm" data-action="kp-clear" data-station="${stationKey}">Clear</button>
        </div>
      </div>
      <div class="keypad-grid">
        ${digitButtons}
        <button type="button" class="kp-key kp-key-submit" data-action="kp-submit" data-station="${stationKey}" id="btn-serve-${stationKey}" ${canSubmit ? '' : 'disabled'}>
          Serve!
        </button>
      </div>
    </div>`;
}
