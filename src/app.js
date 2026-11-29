/**
 * Fraction Kitchen — Kitchen Order Ticket Edition
 * Single-stage Turn-Based family game (1–4 chefs), zero UI emojis,
 * spartan editorial layout with cascading per-player preferences.
 */

import {
  DISH_TYPES,
  INPUT_MODES,
  LEVELS,
  getIngredient,
  getIngredientsForDish,
  getLevel,
  resolvePlayerSettings,
} from './catalog.js';
import { renderAnswerInputHTML } from './input.js';
import { formatFractionHTML, frac, parseKeypadEntry } from './math.js';
import { renderShowWorkPanelHTML } from './showWork.js';
import {
  advanceTurn,
  computeRoundAwards,
  createRound,
  getWarmthState,
  loadPersistedState,
  pickDefaultIngredient,
  savePersistedState,
  submitStationAnswer,
} from './state.js';
import {
  renderCounterDishHTML,
  renderDishFractionHTML,
  renderIngredientBadgeSVG,
} from './visuals.js';

const appEl = document.getElementById('app');

let persisted = loadPersistedState();
let view = 'lobby'; // 'lobby' | 'play' | 'summary'
let round = null;
let expandedChefId = null; // Expand one chef's topping + overrides drawer at a time to keep lobby crisp
let openLevelInfoId = null; // Currently pinned Level Guide tooltip (for touch screens)
let activeModal = null; // 'help' | 'install' | null
let deferredInstallPrompt = null;
let warmthTimerId = null;

function isStandaloneMode() {
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
}

function getPlatformHint() {
  const ua = window.navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|CriOS|FxiOS/.test(ua);
  const isMac = /Macintosh|Mac OS X/.test(ua) && !isIOS;
  return { isIOS, isSafari, isMac };
}

function shouldShowInstallButton() {
  if (isStandaloneMode()) return false;
  if (deferredInstallPrompt) return true;
  const { isIOS, isSafari } = getPlatformHint();
  return isIOS || isSafari;
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (view === 'lobby') render();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  if (activeModal === 'install') activeModal = null;
  render();
});

function getPlayer(id) {
  return persisted.players.find((p) => p.id === id);
}

function escapeHTML(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function nextUnlockInfo(familyStars) {
  const all = [
    ...getIngredientsForDish('pizza').map((i) => ({ ...i, dish: 'pizza' })),
    ...getIngredientsForDish('bento').map((i) => ({ ...i, dish: 'bento' })),
  ].filter((i) => i.unlockStars > familyStars);
  if (all.length === 0) return null;
  const minStars = Math.min(...all.map((i) => i.unlockStars));
  const batch = all.filter((i) => i.unlockStars === minStars);
  return { starsNeeded: minStars, remaining: minStars - familyStars, items: batch };
}

/* ===========================
   RENDERING: LOBBY
   =========================== */

function renderLobbyHTML() {
  const activePlayers = persisted.players.filter((p) => p.active);
  const nextUnlock = nextUnlockInfo(persisted.familyStars);
  const { settings } = persisted;
  const showInstall = shouldShowInstallButton();

  const chefRows = persisted.players.map((p) => renderChefRowHTML(p)).join('');

  return `
    <div class="screen screen-lobby">
      <header class="masthead">
        <div class="masthead-left">
          <span class="mono-kicker">1–4 PLAYERS · LEVELS L01–L09</span>
          <h1 class="masthead-title">Fraction Kitchen</h1>
        </div>
        <div class="masthead-right">
          <div class="masthead-actions">
            ${
              showInstall
                ? `<button type="button" class="btn btn-outline btn-sm" data-action="trigger-install" id="btn-install-app">Install App</button>`
                : ''
            }
            <button type="button" class="btn-help-sq" data-action="open-help" id="btn-open-help" aria-label="How to Play" title="How to Play">?</button>
          </div>
          <div class="star-ledger">
            <span class="mono-label">KITCHEN STARS</span>
            <strong class="star-count">${persisted.familyStars}</strong>
          </div>
          <span class="star-unlock-note">
            ${nextUnlock ? `${nextUnlock.remaining} more to unlock ${nextUnlock.items.map((i) => i.name).join(' & ')}` : 'All bonus ingredients unlocked'}
          </span>
        </div>
      </header>

      <main class="lobby-body">
        <section class="section-block" aria-labelledby="heading-roster">
          <div class="section-head">
            <div>
              <h2 id="heading-roster">Chefs</h2>
              <p class="section-sub">Saved automatically on this device. Each chef sets their own level and dish.</p>
            </div>
            ${
              persisted.players.length < 6
                ? `<button type="button" class="btn btn-outline btn-sm" data-action="add-player" id="btn-add-player">+ Add Chef</button>`
                : ''
            }
          </div>

          <div class="roster-table">
            ${chefRows}
          </div>
        </section>

        <section class="section-block rules-block" aria-labelledby="heading-rules">
          <div class="section-head">
            <div>
              <h2 id="heading-rules">Service Rules</h2>
              <p class="section-sub">Turn-based on one screen so everyone sees each other's orders.</p>
            </div>
          </div>

          <div class="rules-grid">
            <div class="rule-item">
              <span class="mono-label">MODE</span>
              <div class="seg-bar">
                <button type="button" class="seg-btn ${settings.mode === 'coop' ? 'is-active' : ''}" data-action="set-setting" data-key="mode" data-val="coop">Co-op</button>
                <button type="button" class="seg-btn ${settings.mode === 'cookoff' ? 'is-active' : ''}" data-action="set-setting" data-key="mode" data-val="cookoff">Cook-Off</button>
              </div>
              <span class="rule-note">${settings.mode === 'coop' ? 'Shared order rail & team streak.' : 'Level-fair scoring across all tiers.'}</span>
            </div>

            <div class="rule-item">
              <span class="mono-label">TICKETS PER ROUND</span>
              <div class="seg-bar seg-3">
                ${[6, 8, 12]
                  .map(
                    (n) => `<button type="button" class="seg-btn ${settings.roundOrders === n ? 'is-active' : ''}" data-action="set-setting" data-key="roundOrders" data-val="${n}">${n}</button>`
                  )
                  .join('')}
              </div>
              <span class="rule-note">Short 5–10 minute rounds.</span>
            </div>

            <div class="rule-item">
              <span class="mono-label">SHOW WORK</span>
              <div class="seg-bar">
                <button type="button" class="seg-btn ${settings.showWork ? 'is-active' : ''}" data-action="set-setting" data-key="showWork" data-val="true">On</button>
                <button type="button" class="seg-btn ${!settings.showWork ? 'is-active' : ''}" data-action="set-setting" data-key="showWork" data-val="false">Off</button>
              </div>
              <span class="rule-note">Cut-to-Match hints &amp; step worksheet.</span>
            </div>

            <div class="rule-item">
              <span class="mono-label">SHOW SOLUTION</span>
              <div class="seg-bar seg-3">
                <button type="button" class="seg-btn ${settings.showSolution === 'after2' ? 'is-active' : ''}" data-action="set-setting" data-key="showSolution" data-val="after2">After 2</button>
                <button type="button" class="seg-btn ${settings.showSolution === 'always' ? 'is-active' : ''}" data-action="set-setting" data-key="showSolution" data-val="always">On Demand</button>
                <button type="button" class="seg-btn ${settings.showSolution === 'off' ? 'is-active' : ''}" data-action="set-setting" data-key="showSolution" data-val="off">Off</button>
              </div>
              <span class="rule-note">Controls when final answer reveals.</span>
            </div>
          </div>

          <div class="start-bar">
            <div class="start-summary mono-label">
              ${activePlayers.length} CHEF${activePlayers.length === 1 ? '' : 'S'} READY · ${settings.mode === 'coop' ? 'CO-OP' : 'COOK-OFF'} · ${settings.roundOrders} TICKETS
            </div>
            <button type="button" class="btn btn-primary btn-lg" data-action="start-round" id="btn-start-cooking">
              Start Service →
            </button>
          </div>
        </section>
      </main>
    </div>`;
}

function renderChefRowHTML(player) {
  const resolved = resolvePlayerSettings(player);
  const lvl = resolved.levelObj;
  const ing = getIngredient(player.dish, player.ingredient);
  const ingredients = getIngredientsForDish(player.dish);
  const isOpen = expandedChefId === player.id && player.active;
  const activeCount = persisted.players.filter((p) => p.active).length;
  const inputLabel = INPUT_MODES.find((m) => m.id === resolved.inputMode)?.short || 'Choices';

  const levelOptions = LEVELS.map(
    (l) =>
      `<option value="${l.id}" ${l.id === player.level ? 'selected' : ''}>${l.code} · ${l.name} (${l.audience})</option>`
  ).join('');

  const ingredientButtons = ingredients
    .map((item) => {
      const locked = item.unlockStars > persisted.familyStars;
      const selected = item.id === player.ingredient;
      return `
        <button
          type="button"
          class="ing-btn ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}"
          data-action="set-player-ingredient"
          data-player="${player.id}"
          data-ingredient="${item.id}"
          title="${locked ? `Unlock at ${item.unlockStars} Kitchen Stars` : item.name}"
          ${locked ? 'disabled' : ''}
        >
          ${renderIngredientBadgeSVG(player.dish, item.id, 24)}
          <span>${locked ? `${item.unlockStars}★` : item.name}</span>
        </button>`;
    })
    .join('');

  const isInfoOpen = openLevelInfoId === player.id;
  const levelGuideRows = LEVELS.map(
    (l) => `
      <div class="level-tip-row ${l.id === player.level ? 'is-current' : ''}">
        <dt>${l.code} · ${l.name}</dt>
        <dd>${l.tagline}</dd>
      </div>`
  ).join('');

  return `
    <div class="chef-row-block ${player.active ? 'is-active' : 'is-inactive'}" data-player-card="${player.id}">
      <div class="chef-row-main">
        <label class="check-wrap" title="Include in this round">
          <input
            type="checkbox"
            data-action="toggle-player-active"
            data-player="${player.id}"
            ${player.active ? 'checked' : ''}
            ${player.active && activeCount <= 1 ? 'disabled' : ''}
          />
          <span class="check-box" aria-hidden="true">✓</span>
        </label>

        <input
          type="text"
          class="chef-name-field"
          value="${escapeHTML(player.name)}"
          maxlength="16"
          aria-label="Chef name"
          data-action="rename-player"
          data-player="${player.id}"
        />

        ${
          player.active
            ? `
          <div class="chef-level-cell">
            <select class="level-select" id="lvl-${player.id}" data-action="set-player-level" data-player="${player.id}" aria-label="Difficulty level for ${escapeHTML(player.name)}">
              ${levelOptions}
            </select>
            <div class="level-info-wrap ${isInfoOpen ? 'is-open' : ''}">
              <button
                type="button"
                class="level-info-btn ${isInfoOpen ? 'is-open' : ''}"
                data-action="toggle-level-info"
                data-player="${player.id}"
                aria-label="Explain all levels"
                aria-expanded="${isInfoOpen}"
              >i</button>
              <div class="level-tooltip ${isInfoOpen ? 'is-open' : ''}" role="tooltip">
                <div class="level-tooltip-head">
                  <span class="mono-label">LEVEL GUIDE</span>
                  <button type="button" class="btn-text-close" data-action="close-level-info" aria-label="Close level guide">×</button>
                </div>
                <dl class="level-tooltip-list">${levelGuideRows}</dl>
              </div>
            </div>
          </div>

          <div class="seg-bar seg-mini chef-dish-cell">
            ${DISH_TYPES.map(
              (d) => `<button type="button" class="seg-btn ${player.dish === d.id ? 'is-active' : ''}" data-action="set-player-dish" data-player="${player.id}" data-dish="${d.id}">${d.label}</button>`
            ).join('')}
          </div>

          <button type="button" class="chef-ing-trigger ${isOpen ? 'is-open' : ''}" data-action="toggle-customize" data-player="${player.id}" title="Change topping &amp; options">
            ${renderIngredientBadgeSVG(player.dish, player.ingredient, 24)}
            <span class="chef-ing-meta">
              <strong>${ing.name}</strong>
              <span>${inputLabel}${resolved.hasOverrides ? ' · Custom' : ''}</span>
            </span>
            <span class="caret">${isOpen ? '−' : '+'}</span>
          </button>`
            : `<span class="chef-off-label">Sitting out — check box to play</span>`
        }

        ${
          persisted.players.length > 2
            ? `<button type="button" class="btn-remove" data-action="remove-player" data-player="${player.id}" title="Remove chef" aria-label="Remove ${escapeHTML(player.name)}">×</button>`
            : `<span class="remove-spacer"></span>`
        }
      </div>

      ${
        isOpen
          ? `
        <div class="chef-drawer">
          <div class="drawer-section">
            <span class="mono-label">${player.dish === 'bento' ? 'SIGNATURE FILLING' : 'SIGNATURE TOPPING'}</span>
            <div class="ing-grid">${ingredientButtons}</div>
          </div>

          <div class="drawer-overrides">
            <div class="override-col">
              <span class="mono-label">ANSWER INPUT</span>
              <div class="seg-bar seg-3 seg-mini">
                ${INPUT_MODES.map((m) => {
                  const disabled = m.id === 'builder' && !lvl.allowBuilder;
                  return `<button type="button" class="seg-btn ${resolved.inputMode === m.id ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="inputMode" data-oval="${m.id}" ${disabled ? 'disabled title="Tap Slices is available for L01–L05"' : ''}>${m.short}</button>`;
                }).join('')}
              </div>
            </div>

            <div class="override-col">
              <span class="mono-label">VISUAL DISH</span>
              <div class="seg-bar seg-mini">
                <button type="button" class="seg-btn ${resolved.showVisuals ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="showVisuals" data-oval="true">Show</button>
                <button type="button" class="seg-btn ${!resolved.showVisuals ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="showVisuals" data-oval="false">Numbers</button>
              </div>
            </div>

            <div class="override-col">
              <span class="mono-label">SIMPLIFY</span>
              <div class="seg-bar seg-mini">
                <button type="button" class="seg-btn ${!resolved.requireSimplified ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="requireSimplified" data-oval="false">Equiv OK</button>
                <button type="button" class="seg-btn ${resolved.requireSimplified ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="requireSimplified" data-oval="true">Strict</button>
              </div>
            </div>
          </div>

          ${
            resolved.hasOverrides
              ? `<button type="button" class="btn-text-link" data-action="reset-overrides" data-player="${player.id}">Reset to ${lvl.code} defaults</button>`
              : ''
          }
        </div>`
          : ''
      }
    </div>`;
}

/* ===========================
   RENDERING: ACTIVE KITCHEN
   =========================== */

function renderPlayHTML() {
  const { settings } = persisted;
  const station = round.station;
  const player = getPlayer(station.playerId);
  const resolved = resolvePlayerSettings(player);
  const lvl = resolved.levelObj;
  const ing = getIngredient(player.dish, player.ingredient);
  const warmth = getWarmthState(station.startedAt, player.level);
  const { problem } = station;

  const doneCount = round.completedOrders.length;
  const pct = Math.min(100, Math.round((doneCount / round.targetOrders) * 100));
  const ticketNum = String(station.orderNumber).padStart(2, '0');
  const totalNum = String(round.targetOrders).padStart(2, '0');

  const scoreStrip =
    round.mode === 'cookoff'
      ? round.activePlayerIds
          .map((id) => {
            const p = getPlayer(id);
            const sc = round.scores[id];
            const isCur = id === player.id;
            return `<span class="hud-stat ${isCur ? 'is-current' : ''}">${escapeHTML(p.name)} <strong>${sc.points}</strong></span>`;
          })
          .join('')
      : `<span class="hud-stat">STREAK <strong>${round.coopStreak}</strong></span>`;

  const solLabel =
    settings.showSolution === 'after2'
      ? 'AFTER 2'
      : settings.showSolution === 'always'
        ? 'ON'
        : 'OFF';

  const counterDishes =
    round.completedOrders.length > 0
      ? round.completedOrders.map((o) => renderCounterDishHTML(o)).join('')
      : `<span class="rail-empty">Completed orders appear on the pass</span>`;

  const showVisualStage =
    resolved.showVisuals ||
    station.reslicedHint ||
    problem.kind === 'equiv_choice' ||
    (problem.kind === 'compare_bigger' && station.solved);

  const expressionHTML = renderProblemStageHTML({
    problem,
    player,
    station,
    showVisualStage,
  });

  const helperButtons = [];
  if (settings.showWork && !station.solved) {
    if (problem.needsReslice) {
      helperButtons.push(`
        <button type="button" class="btn btn-outline btn-sm ${station.reslicedHint ? 'is-toggled' : ''}" data-action="toggle-reslice" id="btn-reslice">
          ${station.reslicedHint ? 'Cut Lines: On' : 'Cut to Match'}
        </button>`);
    }
    helperButtons.push(`
      <button type="button" class="btn btn-outline btn-sm ${station.showWorkOpen ? 'is-toggled' : ''}" data-action="toggle-work" id="btn-work">
        ${station.showWorkOpen ? 'Hide Work' : 'Show Work'}
      </button>`);
  } else if (settings.showWork && station.solved) {
    helperButtons.push(`
      <button type="button" class="btn btn-outline btn-sm ${station.showWorkOpen ? 'is-toggled' : ''}" data-action="toggle-work" id="btn-work">
        ${station.showWorkOpen ? 'Hide Steps' : 'Show Steps'}
      </button>`);
  }

  const feedbackHTML = station.feedback
    ? `<div class="stamp-banner stamp-${station.feedback.type}" role="status">
        <strong>${escapeHTML(station.feedback.title)}</strong>
        <span>${escapeHTML(station.feedback.detail)}</span>
      </div>`
    : '';

  return `
    <div class="screen screen-play">
      <header class="top-bar">
        <div class="top-bar-left">
          <button type="button" class="btn btn-outline btn-sm" data-action="go-lobby" id="btn-back-lobby">← Setup</button>
          <span class="top-progress-text mono-label">TICKET ${ticketNum} / ${totalNum}</span>
          <div class="top-progress-track" aria-hidden="true">
            <div class="top-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="hud-stats">${scoreStrip}</div>
        </div>

        <div class="top-bar-right">
          <button type="button" class="hud-switch ${settings.showWork ? 'is-on' : ''}" data-action="live-toggle-work">
            WORK: ${settings.showWork ? 'ON' : 'OFF'}
          </button>
          <button type="button" class="hud-switch ${settings.showSolution !== 'off' ? 'is-on' : ''}" data-action="live-cycle-solution">
            SOL: ${solLabel}
          </button>
          <button type="button" class="btn-help-sq" data-action="open-help" aria-label="How to Play" title="How to Play">?</button>
        </div>
      </header>

      <section class="order-rail" aria-label="Completed orders">
        <span class="mono-label rail-title">PASS</span>
        <div class="rail-items">${counterDishes}</div>
      </section>

      <main class="ticket-stage">
        <article class="order-ticket ${player.level === 9 ? 'is-nightmare' : ''} ${station.solved ? 'is-solved' : ''}" id="active-ticket">
          <div class="ticket-meta-bar">
            <div class="ticket-chef-block">
              ${renderIngredientBadgeSVG(player.dish, player.ingredient, 34)}
              <div>
                <div class="ticket-chef-line">
                  <h1 class="ticket-chef-name">${escapeHTML(player.name)}</h1>
                  <span class="level-stamp ${player.level === 9 ? 'is-nightmare' : ''}">${lvl.code} · ${lvl.name.toUpperCase()}</span>
                </div>
                <div class="ticket-sub-line mono-label">
                  ${station.customer.seat} (${station.customer.name.toUpperCase()}) · ${player.dish.toUpperCase()} · ${ing.name.toUpperCase()}
                </div>
              </div>
            </div>

            <div class="warmth-meter warmth-${warmth.tier}" id="warmth-meter">
              <div class="warmth-top">
                <span class="warmth-label">${station.solved ? 'SERVED' : `${warmth.label} +${warmth.bonus}`}</span>
              </div>
              <div class="warmth-track">
                <div class="warmth-fill" style="width:${station.solved ? 100 : warmth.pct}%"></div>
              </div>
            </div>
          </div>

          <div class="ticket-body">
            <p class="ticket-prompt">${escapeHTML(problem.promptText)}</p>

            <div class="problem-stage">
              ${expressionHTML}
            </div>

            ${
              helperButtons.length > 0
                ? `<div class="helper-row">${helperButtons.join('')}</div>`
                : ''
            }
          </div>

          ${feedbackHTML}

          ${renderShowWorkPanelHTML({ station, player, settings })}

          <div class="ticket-input-zone">
            ${renderAnswerInputHTML({ station, player, resolved })}
          </div>
        </article>
      </main>
    </div>`;
}

function renderProblemStageHTML({ problem, player, station, showVisualStage }) {
  const dish = player.dish;
  const ingredient = player.ingredient;
  const dishSize = problem.terms.length >= 3 ? 112 : 144;

  // L01 Equivalent Cut Build: show target fraction card + optional resliced preview when hint is on
  if (problem.kind === 'equiv_build') {
    const preview = station.reslicedHint
      ? `<div class="expr-term">
          ${renderDishFractionHTML(problem.targetFrac, {
            dish,
            ingredient,
            resliceDen: problem.cutDen,
            size: dishSize,
          })}
        </div>`
      : '';
    return `
      <div class="expr-row">
        <div class="expr-order-box">
          <span class="mono-label">ORDER</span>
          ${formatFractionHTML(problem.targetFrac, { preferMixed: false, size: 'xl' })}
        </div>
        ${preview}
      </div>`;
  }

  // L01 Equivalent Choice: show visual dish cut into eqNum/cutDen
  if (problem.kind === 'equiv_choice') {
    return `
      <div class="expr-row">
        <div class="expr-term">
          ${renderDishFractionHTML(problem.shownFrac, { dish, ingredient, size: dishSize + 18 })}
          <div class="expr-frac-caption">
            ${formatFractionHTML(problem.shownFrac, { preferMixed: false, size: 'lg' })}
          </div>
        </div>
        <span class="expr-op">=</span>
        <span class="expr-mystery">?</span>
      </div>`;
  }

  // L01 Compare Bigger: show fractions cleanly before answer, reveal visual dishes side-by-side after answering!
  if (problem.kind === 'compare_bigger') {
    const [a, b] = problem.compareOptions;
    if (station.solved) {
      return `
        <div class="expr-row">
          <div class="expr-term">
            ${renderDishFractionHTML(a, { dish, ingredient, size: dishSize })}
            <div class="expr-frac-caption">${formatFractionHTML(a, { preferMixed: false, size: 'lg' })}</div>
          </div>
          <span class="expr-vs mono-label">VS</span>
          <div class="expr-term">
            ${renderDishFractionHTML(b, { dish, ingredient, size: dishSize })}
            <div class="expr-frac-caption">${formatFractionHTML(b, { preferMixed: false, size: 'lg' })}</div>
          </div>
        </div>`;
    }
    return `
      <div class="expr-row expr-compare-prompt">
        <span class="mono-label">PICK THE LARGER SHARE BELOW</span>
      </div>`;
  }

  // L01 Make Whole
  if (problem.kind === 'make_whole') {
    return `
      <div class="expr-row">
        <div class="expr-term">
          ${renderDishFractionHTML(problem.givenFrac, { dish, ingredient, size: dishSize })}
          <div class="expr-frac-caption">${formatFractionHTML(problem.givenFrac, { preferMixed: false, size: 'lg' })}</div>
        </div>
        <span class="expr-op">+</span>
        <span class="expr-mystery">?</span>
        <span class="expr-op">=</span>
        <span class="expr-whole-goal">1 WHOLE</span>
      </div>`;
  }

  // Binary, Triple, Scale (×), Divide (÷)
  const items = problem.terms.map((term) => {
    const opHTML = term.op
      ? `<span class="expr-op">${term.op === '-' ? '−' : term.op}</span>`
      : '';

    const canResliceThis =
      station.reslicedHint &&
      problem.commonDen &&
      term.frac.d !== problem.commonDen &&
      term.frac.d < problem.commonDen;

    const scaledFrac = canResliceThis
      ? frac(term.frac.n * (problem.commonDen / term.frac.d), problem.commonDen)
      : null;

    const showTermDish =
      showVisualStage &&
      problem.kind !== 'scale' &&
      problem.kind !== 'divide' &&
      (problem.level <= 7 || station.reslicedHint);

    const visualHTML = showTermDish
      ? renderDishFractionHTML(term.frac, {
          dish,
          ingredient,
          resliceDen: station.reslicedHint ? problem.commonDen : null,
          size: dishSize,
        })
      : '';

    const convertedTag =
      canResliceThis && scaledFrac
        ? `<div class="reslice-equiv-tag">= ${formatFractionHTML(scaledFrac, { preferMixed: problem.level === 7, size: 'sm', highlightDen: true })}</div>`
        : '';

    return `
      ${opHTML}
      <div class="expr-term">
        ${visualHTML}
        <div class="expr-frac-caption">
          ${formatFractionHTML(term.frac, { preferMixed: true, size: 'lg' })}
          ${convertedTag}
        </div>
      </div>`;
  });

  return `
    <div class="expr-row">
      ${items.join('')}
      <span class="expr-op">=</span>
      <span class="expr-mystery">?</span>
    </div>`;
}

/* ===========================
   RENDERING: SUMMARY RECEIPT
   =========================== */

function renderSummaryHTML() {
  const awards = computeRoundAwards(round, persisted);
  const totalPoints = Object.values(round.scores).reduce((sum, s) => sum + s.points, 0);
  const firstTryTotal = Object.values(round.scores).reduce((sum, s) => sum + s.firstTry, 0);

  const sortedPlayers = [...round.activePlayerIds]
    .map((id) => ({ player: getPlayer(id), stats: round.scores[id] }))
    .sort((a, b) => b.stats.points - a.stats.points);

  const unlocksHTML =
    round.newlyUnlocked.length > 0
      ? `<div class="unlock-box">
          <span class="mono-label">NEW INGREDIENTS UNLOCKED</span>
          <div class="unlock-list">
            ${round.newlyUnlocked
              .map(
                (item) => `
                <div class="unlock-item">
                  ${renderIngredientBadgeSVG(item.dish, item.id, 34)}
                  <div>
                    <strong>${item.name}</strong>
                    <span>${item.dish === 'bento' ? 'Bento Filling' : 'Pizza Topping'}</span>
                  </div>
                </div>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  return `
    <div class="screen screen-summary">
      <div class="receipt-card">
        <div class="receipt-head">
          <span class="mono-label">SERVICE COMPLETE · +${round.starsEarnedThisRound} KITCHEN STARS (TOTAL ${persisted.familyStars})</span>
          <h1>${round.mode === 'coop' ? 'Kitchen Cleared' : 'Cook-Off Final Check'}</h1>
          <p class="receipt-sub">
            ${round.completedOrders.length} tickets served · ${firstTryTotal} first-try accuracy
          </p>
        </div>

        ${unlocksHTML}

        <div class="receipt-section">
          <span class="mono-label">COMPLETED ORDERS</span>
          <div class="receipt-gallery">
            ${round.completedOrders.map((o) => renderCounterDishHTML(o)).join('')}
          </div>
        </div>

        <div class="receipt-section">
          <div class="receipt-sec-head">
            <span class="mono-label">${round.mode === 'coop' ? 'TEAM LEDGER' : 'STANDINGS (LEVEL-FAIR)'}</span>
            <span class="mono-label">TOTAL ${totalPoints} PTS</span>
          </div>
          <div class="ledger-rows">
            ${sortedPlayers
              .map(({ player, stats }, idx) => {
                const lvl = getLevel(player.level);
                return `
                  <div class="ledger-row ${round.mode === 'cookoff' && idx === 0 ? 'is-top' : ''}">
                    <div class="ledger-left">
                      ${round.mode === 'cookoff' ? `<span class="rank-num">#${idx + 1}</span>` : ''}
                      ${renderIngredientBadgeSVG(player.dish, player.ingredient, 28)}
                      <div>
                        <strong>${escapeHTML(player.name)}</strong>
                        <span class="ledger-meta">${lvl.code} ${lvl.name} · ${stats.solved} served · ${stats.firstTry} first-try</span>
                      </div>
                    </div>
                    <span class="ledger-pts">${stats.points}</span>
                  </div>`;
              })
              .join('')}
          </div>
        </div>

        ${
          awards.length > 0
            ? `<div class="receipt-section">
                <span class="mono-label">NOTES</span>
                <div class="awards-row">
                  ${awards
                    .map(
                      (a) => `
                    <div class="award-box">
                      <span class="mono-label">${a.tag}</span>
                      <strong>${escapeHTML(a.winner)}</strong>
                      <span>${a.title} — ${a.detail}</span>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div class="receipt-actions">
          <button type="button" class="btn btn-outline btn-lg" data-action="go-lobby">Edit Setup</button>
          <button type="button" class="btn btn-primary btn-lg" data-action="start-round" id="btn-play-again">New Service →</button>
        </div>
      </div>
    </div>`;
}

function renderModalHTML() {
  if (!activeModal) return '';

  if (activeModal === 'help') {
    return `
      <div class="modal-backdrop" data-action="close-modal" role="dialog" aria-modal="true" aria-labelledby="modal-help-title">
        <div class="modal-card" data-modal-body="true">
          <div class="modal-head">
            <span class="mono-label">HOW TO PLAY</span>
            <button type="button" class="btn-text-close" data-action="close-modal" aria-label="Close help">CLOSE ×</button>
          </div>
          <h2 id="modal-help-title" class="modal-title">Fraction Kitchen</h2>
          <ol class="help-list">
            <li><strong>Pick 1–4 Chefs:</strong> Check who is playing, rename anyone inline, and give each player their own level (<code>L01</code>–<code>L09</code>) and dish (Pizza or Bento). Tap <code>i</code> next to any level for the full guide.</li>
            <li><strong>Serve Orders on Your Turn:</strong> Getting the answer right always serves the ticket (no harsh timeouts). Fast first-try answers earn a <strong>HOT +50</strong> speed bonus.</li>
            <li><strong>See the Math Visually:</strong> Tap <strong>Cut to Match</strong> to slice dishes into common denominators, or <strong>Show Work</strong> for step-by-step visual walkthroughs.</li>
            <li><strong>Co-op or Cook-Off:</strong> Play together toward a shared Order Pass &amp; Kitchen Stars (unlocking bonus toppings/fillings), or switch to level-fair Cook-Off scoring.</li>
          </ol>
          <div class="help-meta">
            <div><span class="mono-label">KEYBOARD (DESKTOP)</span><p>Type <code>0–9</code>, press <code>/</code> or <code>Tab</code> to move between numerator and denominator, and <code>Enter</code> to serve.</p></div>
            <div><span class="mono-label">AUDIO &amp; PRIVACY</span><p>Silent by design (no sound). All player profiles and stars stay locally in your browser — zero accounts or tracking.</p></div>
          </div>
        </div>
      </div>`;
  }

  if (activeModal === 'install') {
    const { isIOS, isMac } = getPlatformHint();
    return `
      <div class="modal-backdrop" data-action="close-modal" role="dialog" aria-modal="true" aria-labelledby="modal-install-title">
        <div class="modal-card" data-modal-body="true">
          <div class="modal-head">
            <span class="mono-label">INSTALL APP</span>
            <button type="button" class="btn-text-close" data-action="close-modal" aria-label="Close install instructions">CLOSE ×</button>
          </div>
          <h2 id="modal-install-title" class="modal-title">Add to Home Screen or Dock</h2>
          <p class="modal-intro">Fraction Kitchen runs full-screen offline and updates automatically whenever you are online.</p>
          <div class="install-steps">
            <div class="install-row ${isIOS ? 'is-highlighted' : ''}">
              <span class="mono-label">IPHONE / IPAD (SAFARI)</span>
              <p>Tap the <strong>Share</strong> button, then tap <strong>Add to Home Screen</strong>.</p>
            </div>
            <div class="install-row ${isMac ? 'is-highlighted' : ''}">
              <span class="mono-label">MAC (SAFARI)</span>
              <p>In the menu bar, choose <strong>File → Add to Dock</strong>.</p>
            </div>
            <div class="install-row">
              <span class="mono-label">ANDROID / WINDOWS / CHROME / EDGE</span>
              <p>Open the browser menu (<strong>⋮</strong>) and choose <strong>Add to Home screen → Install</strong> or <strong>Install Fraction Kitchen</strong>.</p>
            </div>
          </div>
        </div>
      </div>`;
  }

  return '';
}

/* ===========================
   RENDER LOOP & WARMTH TICKER
   =========================== */

function render() {
  let screenHTML = '';
  if (view === 'lobby') {
    stopWarmthTicker();
    screenHTML = renderLobbyHTML();
  } else if (view === 'play') {
    screenHTML = renderPlayHTML();
    startWarmthTicker();
  } else {
    stopWarmthTicker();
    screenHTML = renderSummaryHTML();
  }
  appEl.innerHTML = screenHTML + renderModalHTML();
}

function startWarmthTicker() {
  if (warmthTimerId) return;
  warmthTimerId = window.setInterval(() => {
    if (view !== 'play' || !round || !round.station || round.station.solved) return;
    const el = document.getElementById('warmth-meter');
    if (!el) return;
    const player = getPlayer(round.station.playerId);
    const w = getWarmthState(round.station.startedAt, player.level);
    el.className = `warmth-meter warmth-${w.tier}`;
    const labelEl = el.querySelector('.warmth-label');
    const fillEl = el.querySelector('.warmth-fill');
    if (labelEl) labelEl.textContent = `${w.label} +${w.bonus}`;
    if (fillEl) fillEl.style.width = `${w.pct}%`;
  }, 500);
}

function stopWarmthTicker() {
  if (warmthTimerId) {
    window.clearInterval(warmthTimerId);
    warmthTimerId = null;
  }
}

/* ===========================
   EVENTS & KEYBOARD
   =========================== */

function triggerTicketShake() {
  const card = document.getElementById('active-ticket');
  if (!card) return;
  card.classList.remove('shake-anim');
  void card.offsetWidth;
  card.classList.add('shake-anim');
}

function handleKeypadDigit(station, digit) {
  const kp = station.keypad;
  const current = kp[kp.activeField] || '';
  const maxLen = kp.activeField === 'whole' ? 2 : 3;
  if (current.length >= maxLen) return;
  kp[kp.activeField] = current + String(digit);
}

function handleKeypadNext(station) {
  const kp = station.keypad;
  const showWhole = station.problem.level >= 3 || kp.whole !== '';
  if (kp.activeField === 'whole') kp.activeField = 'num';
  else if (kp.activeField === 'num') kp.activeField = 'den';
  else kp.activeField = showWhole ? 'whole' : 'num';
}

function handleKeypadBackspace(station) {
  const kp = station.keypad;
  const cur = kp[kp.activeField] || '';
  kp[kp.activeField] = cur.slice(0, -1);
}

appEl.addEventListener('click', (e) => {
  // Interactive SVG slice / slot click
  const pieceEl = e.target.closest('[data-slice-idx]');
  if (pieceEl && view === 'play' && round?.station && !round.station.solved) {
    const idx = Number(pieceEl.dataset.sliceIdx);
    const pos = round.station.selectedSlices.indexOf(idx);
    if (pos >= 0) round.station.selectedSlices.splice(pos, 1);
    else round.station.selectedSlices.push(idx);
    render();
    return;
  }

  const target = e.target.closest('[data-action]');
  if (!target) {
    if (openLevelInfoId && !e.target.closest('.level-info-wrap')) {
      openLevelInfoId = null;
      render();
    }
    return;
  }
  const action = target.dataset.action;

  if (action === 'close-modal') {
    if (target.classList.contains('modal-backdrop') && e.target.closest('[data-modal-body]')) {
      return;
    }
    activeModal = null;
    render();
    return;
  }

  if (action === 'open-help') {
    openLevelInfoId = null;
    activeModal = 'help';
    render();
    return;
  }

  if (action === 'trigger-install') {
    openLevelInfoId = null;
    if (deferredInstallPrompt) {
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      promptEvent.prompt();
      promptEvent.userChoice.finally(() => render());
      return;
    }
    activeModal = 'install';
    render();
    return;
  }

  if (action === 'toggle-level-info') {
    const id = target.dataset.player;
    openLevelInfoId = openLevelInfoId === id ? null : id;
    render();
    return;
  }

  if (action === 'close-level-info') {
    openLevelInfoId = null;
    render();
    return;
  }

  // Close open tooltip when taking any other lobby/game action
  if (openLevelInfoId) {
    openLevelInfoId = null;
  }

  // --- LOBBY ---
  if (action === 'add-player') {
    const nextIdx = persisted.players.length + 1;
    const dish = nextIdx % 2 === 0 ? 'bento' : 'pizza';
    const newId = `p${Date.now().toString(36)}`;
    persisted.players.push({
      id: newId,
      name: `Chef ${nextIdx}`,
      active: true,
      level: 2,
      dish,
      ingredient: pickDefaultIngredient(dish, persisted.players, persisted.familyStars),
      overrides: {},
    });
    savePersistedState(persisted);
    render();
    return;
  }

  if (action === 'remove-player') {
    const id = target.dataset.player;
    persisted.players = persisted.players.filter((p) => p.id !== id);
    if (expandedChefId === id) expandedChefId = null;
    if (!persisted.players.some((p) => p.active) && persisted.players.length > 0) {
      persisted.players[0].active = true;
    }
    savePersistedState(persisted);
    render();
    return;
  }

  if (action === 'set-player-dish') {
    const player = getPlayer(target.dataset.player);
    const dish = target.dataset.dish;
    if (player && player.dish !== dish) {
      player.dish = dish;
      player.ingredient = pickDefaultIngredient(dish, persisted.players, persisted.familyStars, player.id);
      savePersistedState(persisted);
      render();
    }
    return;
  }

  if (action === 'set-player-ingredient') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.ingredient = target.dataset.ingredient;
      savePersistedState(persisted);
      render();
    }
    return;
  }

  if (action === 'toggle-customize') {
    const id = target.dataset.player;
    expandedChefId = expandedChefId === id ? null : id;
    render();
    return;
  }

  if (action === 'set-override') {
    const player = getPlayer(target.dataset.player);
    const key = target.dataset.okey;
    const rawVal = target.dataset.oval;
    if (player) {
      const val = rawVal === 'true' ? true : rawVal === 'false' ? false : rawVal;
      player.overrides = { ...(player.overrides || {}), [key]: val };
      savePersistedState(persisted);
      render();
    }
    return;
  }

  if (action === 'reset-overrides') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.overrides = {};
      savePersistedState(persisted);
      render();
    }
    return;
  }

  if (action === 'set-setting') {
    const key = target.dataset.key;
    const rawVal = target.dataset.val;
    let val = rawVal;
    if (rawVal === 'true') val = true;
    else if (rawVal === 'false') val = false;
    else if (key === 'roundOrders') val = Number(rawVal);
    persisted.settings[key] = val;
    savePersistedState(persisted);
    render();
    return;
  }

  if (action === 'start-round') {
    round = createRound(persisted);
    view = 'play';
    render();
    return;
  }

  if (action === 'go-lobby') {
    view = 'lobby';
    render();
    return;
  }

  // --- LIVE TOGGLES ---
  if (action === 'live-toggle-work') {
    persisted.settings.showWork = !persisted.settings.showWork;
    if (!persisted.settings.showWork && round?.station) {
      round.station.showWorkOpen = false;
    }
    savePersistedState(persisted);
    render();
    return;
  }

  if (action === 'live-cycle-solution') {
    const order = ['after2', 'always', 'off'];
    const curIdx = order.indexOf(persisted.settings.showSolution);
    persisted.settings.showSolution = order[(curIdx + 1) % order.length];
    savePersistedState(persisted);
    render();
    return;
  }

  // --- TICKET ACTIONS ---
  if (!round?.station) return;
  const station = round.station;

  if (action === 'toggle-reslice') {
    station.reslicedHint = !station.reslicedHint;
    render();
    return;
  }

  if (action === 'toggle-work') {
    station.showWorkOpen = !station.showWorkOpen;
    if (station.showWorkOpen && station.problem.needsReslice) {
      station.reslicedHint = true;
    }
    render();
    return;
  }

  if (action === 'reveal-solution') {
    station.solutionRevealed = true;
    station.showWorkOpen = true;
    render();
    return;
  }

  if (action === 'pick-compare') {
    const idx = Number(target.dataset.compareIdx);
    const chosen = station.problem.compareOptions?.[idx];
    if (!chosen) return;
    const res = submitStationAnswer(round, persisted, chosen);
    render();
    if (res && res.outcome === 'wrong') triggerTicketShake();
    return;
  }

  if (action === 'pick-choice') {
    const idx = Number(target.dataset.choiceIdx);
    const choice = station.problem.choices[idx];
    if (!choice) return;
    const res = submitStationAnswer(round, persisted, choice.frac);
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerTicketShake();
    }
    return;
  }

  if (action === 'builder-clear') {
    station.selectedSlices = [];
    render();
    return;
  }

  if (action === 'builder-submit') {
    const den = station.problem.builderConfig.den;
    const count = station.selectedSlices.length;
    if (count <= 0) return;
    const res = submitStationAnswer(round, persisted, frac(count, den));
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerTicketShake();
    }
    return;
  }

  if (action === 'kp-focus') {
    station.keypad.activeField = target.dataset.field;
    render();
    return;
  }

  if (action === 'kp-digit') {
    handleKeypadDigit(station, target.dataset.digit);
    render();
    return;
  }

  if (action === 'kp-next') {
    handleKeypadNext(station);
    render();
    return;
  }

  if (action === 'kp-backspace') {
    handleKeypadBackspace(station);
    render();
    return;
  }

  if (action === 'kp-clear') {
    station.keypad.whole = '';
    station.keypad.num = '';
    station.keypad.den = '';
    station.keypad.activeField = 'num';
    render();
    return;
  }

  if (action === 'kp-submit') {
    const parsed = parseKeypadEntry(station.keypad);
    if (!parsed || parsed.frac.n <= 0) return;
    const res = submitStationAnswer(round, persisted, parsed.frac);
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerTicketShake();
    }
    return;
  }

  if (action === 'next-order') {
    const out = advanceTurn(round, persisted);
    if (out.finished) view = 'summary';
    render();
  }
});

appEl.addEventListener('change', (e) => {
  const target = e.target;
  const action = target.dataset.action;
  if (!action) return;

  if (action === 'toggle-player-active') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.active = target.checked;
      if (!player.active && expandedChefId === player.id) expandedChefId = null;
      savePersistedState(persisted);
      render();
    }
    return;
  }

  if (action === 'set-player-level') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.level = Number(target.value);
      player.overrides = {};
      savePersistedState(persisted);
      render();
    }
  }
});

appEl.addEventListener('input', (e) => {
  const target = e.target;
  if (target.dataset.action === 'rename-player') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.name = target.value.trim() || 'Chef';
      savePersistedState(persisted);
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (activeModal || openLevelInfoId) {
      activeModal = null;
      openLevelInfoId = null;
      render();
      return;
    }
  }
  if (activeModal) return;
  if (view !== 'play' || !round?.station) return;
  if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    return;
  }

  const station = round.station;
  const player = getPlayer(station.playerId);
  const resolved = resolvePlayerSettings(player);

  if (station.solved) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const out = advanceTurn(round, persisted);
      if (out.finished) view = 'summary';
      render();
    }
    return;
  }

  if (resolved.inputMode !== 'keypad' || station.problem.kind === 'compare_bigger') return;

  if (/^[0-9]$/.test(e.key)) {
    e.preventDefault();
    handleKeypadDigit(station, e.key);
    render();
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    handleKeypadBackspace(station);
    render();
  } else if (e.key === '/' || e.key === 'Tab' || e.key === ' ') {
    e.preventDefault();
    handleKeypadNext(station);
    render();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const parsed = parseKeypadEntry(station.keypad);
    if (!parsed || parsed.frac.n <= 0) return;
    const res = submitStationAnswer(round, persisted, parsed.frac);
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerTicketShake();
    }
  }
});

render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
      })
      .catch(() => {});
  });
}
