/**
 * Interactive visual Show Work & "Cut to Match" step walkthrough renderer.
 * Respects Show Work (on/off) and Show Solution ('always' | 'after2' | 'off') settings.
 */

import { formatFractionHTML, formatPlain } from './math.js';
import { renderDishFractionHTML } from './visuals.js';

function renderOperator(op) {
  const sym = op === '-' ? '−' : op;
  return `<span class="work-op">${sym}</span>`;
}

/**
 * Render the step-by-step Show Work panel for a station.
 */
export function renderShowWorkPanelHTML({
  station,
  player,
  settings,
  stationKey,
  compact = false,
}) {
  if (!settings.showWork || !station.showWorkOpen) return '';

  const { problem, solved, solutionRevealed } = station;
  const canShowAnswer = solved || solutionRevealed;
  const canRevealManually = !canShowAnswer && settings.showSolution === 'always';
  const dish = player.dish;
  const ingredient = player.ingredient;
  const miniSize = compact ? 66 : 82;

  const visibleSteps = problem.workSteps.filter((step) => {
    // Before solving/revealing, only show setup/reslice/convert steps (never spoil final answer!)
    if (canShowAnswer) return true;
    return (
      step.type === 'reslice' ||
      step.type === 'already_matched' ||
      step.type === 'multi_reslice' ||
      step.type === 'convert_improper' ||
      step.type === 'borrow'
    );
  });

  const stepCards = visibleSteps.map((step, idx) => {
    const stepNum = idx + 1;
    let visualBody = '';

    if (step.type === 'reslice') {
      const convPills = step.conversions
        .map(
          (c) => `
          <div class="work-conversion-card">
            <div class="work-before-after">
              <div class="work-dish-mini">
                ${renderDishFractionHTML(c.from, { dish, ingredient, resliceDen: step.commonDen, size: miniSize })}
                ${formatFractionHTML(c.from, { preferMixed: false, size: 'sm' })}
              </div>
              <div class="work-cut-arrow">
                <span class="work-factor-pill">×${c.factor}</span>
                <span class="work-arrow-glyph">→</span>
              </div>
              <div class="work-dish-mini">
                ${renderDishFractionHTML(c.to, { dish, ingredient, size: miniSize })}
                ${formatFractionHTML(c.to, { preferMixed: false, size: 'sm', highlightDen: true })}
              </div>
            </div>
          </div>`
        )
        .join('');

      visualBody = `<div class="work-conversions-row">${convPills}</div>`;
    } else if (step.type === 'already_matched') {
      visualBody = `
        <div class="work-equation-strip">
          ${formatFractionHTML(step.leftAfter, { preferMixed: false, size: 'sm', highlightDen: true })}
          ${renderOperator(step.op)}
          ${formatFractionHTML(step.rightAfter, { preferMixed: false, size: 'sm', highlightDen: true })}
        </div>`;
    } else if (step.type === 'multi_reslice') {
      const items = step.convertedTerms
        .map(
          (t) =>
            `${t.op ? renderOperator(t.op) : ''}${formatFractionHTML(t.to, { preferMixed: false, size: 'sm', highlightDen: true })}`
        )
        .join('');
      visualBody = `<div class="work-equation-strip">${items}</div>`;
    } else if (step.type === 'borrow') {
      visualBody = `
        <div class="work-equation-strip">
          <span class="work-pill-expr">${step.before}</span>
          <span class="work-arrow-glyph">→</span>
          <span class="work-pill-expr work-pill-accent">${step.after}</span>
        </div>`;
    } else if (step.type === 'combine') {
      visualBody = `
        <div class="work-equation-strip">
          ${formatFractionHTML(step.left, { preferMixed: false, size: 'sm', highlightDen: true })}
          ${renderOperator(step.op)}
          ${formatFractionHTML(step.right, { preferMixed: false, size: 'sm', highlightDen: true })}
          <span class="work-op">=</span>
          ${formatFractionHTML(step.rawResult, { preferMixed: false, size: 'sm', highlightDen: true })}
        </div>`;
    } else if (step.type === 'multi_combine') {
      visualBody = `
        <div class="work-equation-strip">
          <span class="work-op">=</span>
          ${formatFractionHTML(step.rawResult, { preferMixed: false, size: 'sm', highlightDen: true })}
        </div>`;
    } else if (step.type === 'multiply_step') {
      visualBody = `
        <div class="work-equation-strip">
          ${formatFractionHTML(step.left, { preferMixed: false, size: 'sm' })}
          <span class="work-op">×</span>
          ${formatFractionHTML(step.right, { preferMixed: false, size: 'sm' })}
          <span class="work-op">=</span>
          ${formatFractionHTML(step.rawResult, { preferMixed: false, size: 'sm' })}
        </div>`;
    } else if (step.type === 'simplify') {
      visualBody = `
        <div class="work-equation-strip">
          ${formatFractionHTML(step.rawResult, { preferMixed: false, size: 'sm' })}
          <span class="work-arrow-glyph">→</span>
          <span class="work-final-badge">${formatFractionHTML(step.finalResult, { preferMixed: true, reduced: true, size: 'md' })}</span>
        </div>`;
    } else if (step.type === 'make_whole_step' || step.type === 'identify_step') {
      visualBody = `
        <div class="work-equation-strip">
          <span class="work-final-badge">${formatFractionHTML(step.finalResult, { preferMixed: true, reduced: true, size: 'md' })}</span>
        </div>`;
    }

    return `
      <div class="work-step-card">
        <div class="work-step-head">
          <span class="work-step-num">${stepNum}</span>
          <strong>${step.title}</strong>
        </div>
        <p class="work-step-text">${step.explanation}</p>
        ${visualBody}
      </div>`;
  });

  // If no setup steps exist yet before solving (e.g. L1 identify)
  const hintOnlyNote =
    !canShowAnswer && stepCards.length === 0
      ? `<p class="work-step-text">Count the equal ${dish === 'bento' ? 'slots' : 'slices'} in 1 whole for the bottom number, and the topped ones for the top number!</p>`
      : '';

  const answerSection = canShowAnswer
    ? `<div class="work-answer-banner">
        <span>Final Answer:</span>
        <strong>${formatFractionHTML(problem.answer, { preferMixed: true, reduced: true, size: 'md' })}</strong>
      </div>`
    : canRevealManually
      ? `<div class="work-reveal-row">
          <span class="work-reveal-note">Still stuck?</span>
          <button type="button" class="btn btn-soft btn-sm" data-action="reveal-solution" data-station="${stationKey}">
            Show Final Solution
          </button>
        </div>`
      : settings.showSolution === 'after2'
        ? `<p class="work-locked-note">Answer unlocks automatically with full steps after 2 tries — give it a shot first!</p>`
        : `<p class="work-locked-note">Show Solution is currently Off — you've got this, Chef!</p>`;

  const nightmareBanner = problem.nightmareNote
    ? `<div class="nightmare-callout">🔥 ${problem.nightmareNote}</div>`
    : '';

  return `
    <div class="show-work-drawer" id="work-drawer-${stationKey}">
      <div class="show-work-header">
        <span class="show-work-title">📖 Kitchen Walkthrough</span>
        <button type="button" class="btn-icon-close" data-action="toggle-work" data-station="${stationKey}" aria-label="Close walkthrough">✕</button>
      </div>
      ${nightmareBanner}
      <div class="work-steps-list">
        ${stepCards.join('')}
        ${hintOnlyNote}
      </div>
      ${answerSection}
    </div>`;
}
