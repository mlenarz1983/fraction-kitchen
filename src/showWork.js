/**
 * Interactive visual Show Work & "Cut to Match" step walkthrough renderer.
 * Styled in clean Kitchen Order Ticket monochrome + stamp-red ink.
 */

import { formatFractionHTML } from './math.js';
import { renderDishFractionHTML } from './visuals.js';

function renderOperator(op) {
  const sym = op === '-' ? '−' : op;
  return `<span class="work-op">${sym}</span>`;
}

export function renderShowWorkPanelHTML({ station, player, settings }) {
  if (!settings.showWork || !station.showWorkOpen) return '';

  const { problem, solved, solutionRevealed } = station;
  const canShowAnswer = solved || solutionRevealed;
  const canRevealManually = !canShowAnswer && settings.showSolution === 'always';
  const dish = player.dish;
  const ingredient = player.ingredient;
  const miniSize = 84;

  const visibleSteps = problem.workSteps.filter((step) => {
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
    const stepNum = String(idx + 1).padStart(2, '0');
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
                <span class="work-factor-tag">×${c.factor}</span>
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
    } else if (step.type === 'compare_step') {
      visualBody = `
        <div class="work-conversions-row">
          <div class="work-conversion-card">
            <div class="work-before-after">
              <div class="work-dish-mini">
                ${renderDishFractionHTML(step.left, { dish, ingredient, size: miniSize })}
                ${formatFractionHTML(step.left, { preferMixed: false, size: 'sm' })}
              </div>
              <span class="work-vs-label">vs</span>
              <div class="work-dish-mini">
                ${renderDishFractionHTML(step.right, { dish, ingredient, size: miniSize })}
                ${formatFractionHTML(step.right, { preferMixed: false, size: 'sm' })}
              </div>
            </div>
          </div>
        </div>`;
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
          <span class="work-expr-box">${step.before}</span>
          <span class="work-arrow-glyph">→</span>
          <span class="work-expr-box work-expr-accent">${step.after}</span>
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
          <span class="work-final-stamp">${formatFractionHTML(step.finalResult, { preferMixed: true, reduced: true, size: 'md' })}</span>
        </div>`;
    } else if (step.type === 'make_whole_step' || step.type === 'identify_step') {
      visualBody = `
        <div class="work-equation-strip">
          <span class="work-final-stamp">${formatFractionHTML(step.finalResult, { preferMixed: true, reduced: true, size: 'md' })}</span>
        </div>`;
    }

    return `
      <div class="work-step-row">
        <div class="work-step-head">
          <span class="work-step-num">${stepNum}</span>
          <strong>${step.title}</strong>
        </div>
        <p class="work-step-text">${step.explanation}</p>
        ${visualBody}
      </div>`;
  });

  const hintOnlyNote =
    !canShowAnswer && stepCards.length === 0
      ? problem.kind === 'compare_bigger'
        ? `<p class="work-step-text">Think about sharing 1 ${dish === 'bento' ? 'bento box' : 'pizza'}: fewer cuts means each piece is bigger.</p>`
        : `<p class="work-step-text">Compare how many pieces make 1 whole with how many are already filled.</p>`
      : '';

  const answerSection = canShowAnswer
    ? `<div class="work-answer-bar">
        <span class="mono-label">FINAL ANSWER</span>
        <strong>${formatFractionHTML(problem.answer, { preferMixed: true, reduced: true, size: 'md' })}</strong>
      </div>`
    : canRevealManually
      ? `<div class="work-reveal-row">
          <span class="work-note">Need the final number?</span>
          <button type="button" class="btn btn-outline btn-sm" data-action="reveal-solution">
            Show Solution
          </button>
        </div>`
      : settings.showSolution === 'after2'
        ? `<p class="work-note">Full solution unlocks automatically after 2 tries.</p>`
        : `<p class="work-note">Show Solution is set to Off.</p>`;

  const nightmareBanner = problem.nightmareNote
    ? `<div class="nightmare-strip">KITCHEN NOTE — ${problem.nightmareNote}</div>`
    : '';

  return `
    <div class="work-drawer" id="work-drawer">
      <div class="work-drawer-head">
        <span class="mono-label">WORKSHEET / STEPS</span>
        <button type="button" class="btn-text-close" data-action="toggle-work" aria-label="Close worksheet">CLOSE ×</button>
      </div>
      ${nightmareBanner}
      <div class="work-steps-list">
        ${stepCards.join('')}
        ${hintOnlyNote}
      </div>
      ${answerSection}
    </div>`;
}
