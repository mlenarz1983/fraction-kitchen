/**
 * Main Fraction Kitchen application controller:
 * Lobby (cascading preferences + saved roster), Turn-Based & Split-Screen Kitchen,
 * live Show Work / Show Solution controls, and Round Summary celebration.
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
  advanceStation,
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
let expandedCustomizeIds = new Set();
let warmthTimerId = null;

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

  const playerCards = persisted.players
    .map((player) => renderPlayerSetupCardHTML(player))
    .join('');

  const splitEligible = activePlayers.length >= 2;
  const splitNote =
    settings.layout === 'split'
      ? splitEligible
        ? `<p class="setting-hint">Left station: <strong>${escapeHTML(activePlayers[0].name)}</strong> · Right station: <strong>${escapeHTML(activePlayers[1].name)}</strong>${activePlayers.length > 2 ? ' (first 2 active chefs play simultaneously)' : ''}</p>`
        : `<p class="setting-hint setting-hint-warn">Select at least 2 chefs above to enable Split-Screen (falls back to Turn-Based with 1 chef).</p>`
      : '';

  return `
    <div class="screen screen-lobby">
      <header class="hero-header">
        <div class="brand-block">
          <div class="brand-mark" aria-hidden="true">🍕🍱</div>
          <div>
            <h1 class="brand-title">Fraction Kitchen</h1>
            <p class="brand-sub">Pizza &amp; Bento fraction cooking for 2nd graders to brave parents</p>
          </div>
        </div>
        <div class="star-jar-pill" title="Earn Family Stars together to unlock silly toppings and fillings!">
          <span class="star-jar-icon">★</span>
          <div class="star-jar-meta">
            <strong>${persisted.familyStars} Family Star${persisted.familyStars === 1 ? '' : 's'}</strong>
            <span>${nextUnlock ? `${nextUnlock.remaining}★ to unlock ${nextUnlock.items.map((i) => i.name).join(' & ')}` : 'All silly ingredients unlocked!'}</span>
          </div>
        </div>
      </header>

      <main class="lobby-grid">
        <section class="panel panel-roster" aria-labelledby="heading-roster">
          <div class="panel-head">
            <div>
              <h2 id="heading-roster">1. Choose Your Chefs</h2>
              <p class="panel-desc">Saved automatically on this device. Pick a level &amp; dish — defaults cascade below!</p>
            </div>
            ${
              persisted.players.length < 6
                ? `<button type="button" class="btn btn-soft btn-sm" data-action="add-player" id="btn-add-player">+ Add Chef</button>`
                : ''
            }
          </div>

          <div class="roster-list">
            ${playerCards}
          </div>
        </section>

        <section class="panel panel-settings" aria-labelledby="heading-settings">
          <div class="panel-head">
            <div>
              <h2 id="heading-settings">2. Kitchen Rules</h2>
              <p class="panel-desc">Co-op by default so everyone wins together.</p>
            </div>
          </div>

          <div class="settings-stack">
            <div class="setting-group">
              <span class="setting-label">Game Mode</span>
              <div class="seg-control">
                <button type="button" class="seg-btn ${settings.mode === 'coop' ? 'is-active' : ''}" data-action="set-setting" data-key="mode" data-val="coop">
                  🤝 Co-op Family Kitchen
                </button>
                <button type="button" class="seg-btn ${settings.mode === 'cookoff' ? 'is-active' : ''}" data-action="set-setting" data-key="mode" data-val="cookoff">
                  🏆 Friendly Cook-Off
                </button>
              </div>
              <p class="setting-hint">
                ${
                  settings.mode === 'coop'
                    ? 'Everyone contributes dishes to one shared Family Serving Counter & Star Jar.'
                    : 'Fair scoring: every level earns the same base points so kids and parents compete head-to-head!'
                }
              </p>
            </div>

            <div class="setting-group">
              <span class="setting-label">Tablet Layout</span>
              <div class="seg-control">
                <button type="button" class="seg-btn ${settings.layout === 'turn' ? 'is-active' : ''}" data-action="set-setting" data-key="layout" data-val="turn">
                  🔄 Turn-Based (1–4P)
                </button>
                <button type="button" class="seg-btn ${settings.layout === 'split' ? 'is-active' : ''}" data-action="set-setting" data-key="layout" data-val="split">
                  ⚡ Split-Screen (2P)
                </button>
              </div>
              ${splitNote}
            </div>

            <div class="setting-group">
              <span class="setting-label">Orders Per Round</span>
              <div class="seg-control seg-three">
                ${[6, 8, 12]
                  .map(
                    (n) => `<button type="button" class="seg-btn ${settings.roundOrders === n ? 'is-active' : ''}" data-action="set-setting" data-key="roundOrders" data-val="${n}">${n} Orders</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="setting-group">
              <span class="setting-label">Show Work (Cut-to-Match Hint &amp; Steps)</span>
              <div class="seg-control">
                <button type="button" class="seg-btn ${settings.showWork ? 'is-active' : ''}" data-action="set-setting" data-key="showWork" data-val="true">
                  📖 On
                </button>
                <button type="button" class="seg-btn ${!settings.showWork ? 'is-active' : ''}" data-action="set-setting" data-key="showWork" data-val="false">
                  Off
                </button>
              </div>
            </div>

            <div class="setting-group">
              <span class="setting-label">Show Solution</span>
              <div class="seg-control seg-three">
                <button type="button" class="seg-btn ${settings.showSolution === 'after2' ? 'is-active' : ''}" data-action="set-setting" data-key="showSolution" data-val="after2">
                  After 2 Tries
                </button>
                <button type="button" class="seg-btn ${settings.showSolution === 'always' ? 'is-active' : ''}" data-action="set-setting" data-key="showSolution" data-val="always">
                  On Demand
                </button>
                <button type="button" class="seg-btn ${settings.showSolution === 'off' ? 'is-active' : ''}" data-action="set-setting" data-key="showSolution" data-val="off">
                  Off
                </button>
              </div>
            </div>
          </div>

          <div class="start-cta-box">
            <button type="button" class="btn btn-primary btn-xl" data-action="start-round" id="btn-start-cooking">
              Start Cooking! (${activePlayers.length} Chef${activePlayers.length === 1 ? '' : 's'})
            </button>
          </div>
        </section>
      </main>
    </div>`;
}

function renderPlayerSetupCardHTML(player) {
  const resolved = resolvePlayerSettings(player);
  const lvl = resolved.levelObj;
  const ingredients = getIngredientsForDish(player.dish);
  const isCustomOpen = expandedCustomizeIds.has(player.id);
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
          class="ing-chip ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}"
          data-action="set-player-ingredient"
          data-player="${player.id}"
          data-ingredient="${item.id}"
          title="${locked ? `Unlock at ${item.unlockStars} Family Stars` : item.name}"
          ${locked ? 'disabled' : ''}
        >
          ${renderIngredientBadgeSVG(player.dish, item.id, 28)}
          <span class="ing-chip-name">${locked ? `${item.unlockStars}★` : item.name}</span>
        </button>`;
    })
    .join('');

  const activeCount = persisted.players.filter((p) => p.active).length;

  return `
    <article class="chef-card ${player.active ? 'is-active' : 'is-inactive'}" data-player-card="${player.id}">
      <div class="chef-card-top">
        <label class="chef-active-toggle">
          <input
            type="checkbox"
            data-action="toggle-player-active"
            data-player="${player.id}"
            ${player.active ? 'checked' : ''}
            ${player.active && activeCount <= 1 ? 'disabled' : ''}
          />
          <span class="chef-check-box" aria-hidden="true">✓</span>
        </label>

        <div class="chef-avatar-badge">
          ${renderIngredientBadgeSVG(player.dish, player.ingredient, 34)}
        </div>

        <input
          type="text"
          class="chef-name-input"
          value="${escapeHTML(player.name)}"
          maxlength="16"
          aria-label="Chef name"
          data-action="rename-player"
          data-player="${player.id}"
        />

        <span class="level-code-pill" style="background:${lvl.accent}">${lvl.code}</span>

        ${
          persisted.players.length > 2
            ? `<button type="button" class="btn-icon-subtle" data-action="remove-player" data-player="${player.id}" title="Remove chef" aria-label="Remove ${escapeHTML(player.name)}">✕</button>`
            : ''
        }
      </div>

      ${
        player.active
          ? `
        <div class="chef-card-body">
          <!-- Step 1: Level (drives cascading defaults) -->
          <div class="chef-row">
            <label class="chef-field-label" for="lvl-${player.id}">Level</label>
            <div class="chef-level-wrap">
              <select class="chef-select" id="lvl-${player.id}" data-action="set-player-level" data-player="${player.id}">
                ${levelOptions}
              </select>
              <span class="chef-level-tagline">${lvl.tagline}</span>
            </div>
          </div>

          <!-- Step 2: Dish style (per-person Pizza vs Bento Box) -->
          <div class="chef-row">
            <span class="chef-field-label">Dish</span>
            <div class="seg-control seg-compact">
              ${DISH_TYPES.map(
                (d) => `
                  <button type="button" class="seg-btn ${player.dish === d.id ? 'is-active' : ''}" data-action="set-player-dish" data-player="${player.id}" data-dish="${d.id}">
                    ${d.emoji} ${d.label}
                  </button>`
              ).join('')}
            </div>
          </div>

          <!-- Step 3: Signature Topping / Filling (cascades from Dish) -->
          <div class="chef-row chef-row-stack">
            <span class="chef-field-label">${player.dish === 'bento' ? 'Signature Filling' : 'Signature Topping'}</span>
            <div class="ing-strip">
              ${ingredientButtons}
            </div>
          </div>

          <!-- Step 4: Smart Default Summary + Optional Overrides Drawer -->
          <div class="chef-defaults-bar">
            <span class="defaults-summary">
              ${inputLabel} · ${resolved.showVisuals ? 'Visual Dish' : 'Numbers First'} · ${resolved.requireSimplified ? 'Must Simplify' : 'Equiv OK'}
              ${resolved.hasOverrides ? ' <em>(custom)</em>' : ''}
            </span>
            <button type="button" class="btn-link" data-action="toggle-customize" data-player="${player.id}">
              ${isCustomOpen ? 'Hide options ▴' : 'Customize ▾'}
            </button>
          </div>

          ${
            isCustomOpen
              ? `
            <div class="chef-customize-panel">
              <div class="custom-opt">
                <span class="custom-opt-label">Answer Input</span>
                <div class="seg-control seg-compact seg-three">
                  ${INPUT_MODES.map((m) => {
                    const disabled = m.id === 'builder' && !lvl.allowBuilder;
                    return `<button type="button" class="seg-btn ${resolved.inputMode === m.id ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="inputMode" data-oval="${m.id}" ${disabled ? 'disabled title="Tap Slices is available for L1–L5"' : ''}>${m.short}</button>`;
                  }).join('')}
                </div>
              </div>
              <div class="custom-opt">
                <span class="custom-opt-label">Dish Visuals</span>
                <div class="seg-control seg-compact">
                  <button type="button" class="seg-btn ${resolved.showVisuals ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="showVisuals" data-oval="true">Show Dish</button>
                  <button type="button" class="seg-btn ${!resolved.showVisuals ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="showVisuals" data-oval="false">Numbers Only</button>
                </div>
              </div>
              <div class="custom-opt">
                <span class="custom-opt-label">Simplification</span>
                <div class="seg-control seg-compact">
                  <button type="button" class="seg-btn ${!resolved.requireSimplified ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="requireSimplified" data-oval="false">Accept Equiv</button>
                  <button type="button" class="seg-btn ${resolved.requireSimplified ? 'is-active' : ''}" data-action="set-override" data-player="${player.id}" data-okey="requireSimplified" data-oval="true">Must Simplify</button>
                </div>
              </div>
              ${
                resolved.hasOverrides
                  ? `<button type="button" class="btn-link btn-reset-defaults" data-action="reset-overrides" data-player="${player.id}">Reset to ${lvl.code} smart defaults</button>`
                  : ''
              }
            </div>`
              : ''
          }
        </div>`
          : `<p class="chef-resting-note">Sitting this round out — check the box to join!</p>`
      }
    </article>`;
}

/* ===========================
   RENDERING: ACTIVE KITCHEN
   =========================== */

function renderPlayHTML() {
  const { settings } = persisted;
  const doneCount = round.completedOrders.length;
  const pct = Math.min(100, Math.round((doneCount / round.targetOrders) * 100));
  const isSplit = round.layout === 'split';

  const scorePills =
    round.mode === 'cookoff'
      ? round.activePlayerIds
          .map((id) => {
            const p = getPlayer(id);
            const sc = round.scores[id];
            return `<span class="hud-score-pill">${renderIngredientBadgeSVG(p.dish, p.ingredient, 20)} <strong>${escapeHTML(p.name)}</strong> ${sc.points}</span>`;
          })
          .join('')
      : `<span class="hud-coop-pill">🤝 Team Streak: <strong>${round.coopStreak}</strong></span>`;

  const counterDishes =
    round.completedOrders.length > 0
      ? round.completedOrders.map((o) => renderCounterDishHTML(o)).join('')
      : `<span class="counter-empty">Served pizzas &amp; bento boxes appear here!</span>`;

  const solLabel =
    settings.showSolution === 'after2'
      ? 'Sol: After 2'
      : settings.showSolution === 'always'
        ? 'Sol: On'
        : 'Sol: Off';

  const stationsHTML = isSplit
    ? `<div class="split-arena">
        ${renderStationHTML('left', true)}
        ${renderStationHTML('right', true)}
      </div>`
    : `<div class="turn-arena">
        ${renderStationHTML('main', false)}
      </div>`;

  return `
    <div class="screen screen-play ${isSplit ? 'layout-split' : 'layout-turn'}">
      <header class="kitchen-hud">
        <div class="hud-left">
          <button type="button" class="btn btn-soft btn-sm" data-action="go-lobby" id="btn-back-lobby">← Setup</button>
          <div class="hud-progress-wrap">
            <div class="hud-progress-meta">
              <span>Orders Served: <strong>${doneCount} / ${round.targetOrders}</strong></span>
              ${scorePills}
            </div>
            <div class="hud-progress-bar">
              <div class="hud-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </div>

        <div class="hud-toggles">
          <button type="button" class="hud-toggle-pill ${settings.showWork ? 'is-on' : ''}" data-action="live-toggle-work" title="Toggle Show Work & Cut-to-Match hints">
            📖 Work: ${settings.showWork ? 'On' : 'Off'}
          </button>
          <button type="button" class="hud-toggle-pill ${settings.showSolution !== 'off' ? 'is-on' : ''}" data-action="live-cycle-solution" title="Cycle Show Solution setting">
            💡 ${solLabel}
          </button>
        </div>
      </header>

      <section class="serving-counter" aria-label="Serving counter">
        <span class="counter-label">Serving Counter</span>
        <div class="counter-tray">${counterDishes}</div>
      </section>

      <main class="kitchen-stage">
        ${stationsHTML}
      </main>
    </div>`;
}

function renderStationHTML(stationKey, compact) {
  const station = round.stations[stationKey];
  const player = getPlayer(station.playerId);
  const resolved = resolvePlayerSettings(player);
  const lvl = resolved.levelObj;
  const ing = getIngredient(player.dish, player.ingredient);
  const warmth = getWarmthState(station.startedAt, player.level);
  const { problem } = station;

  const isNightmare = player.level === 9;
  const dishSize = compact ? 92 : problem.terms.length >= 3 ? 104 : 132;
  const showVisualStage = resolved.showVisuals || station.reslicedHint || problem.kind === 'identify';

  const expressionHTML = renderProblemStageHTML({
    problem,
    player,
    showVisualStage,
    reslicedHint: station.reslicedHint,
    dishSize,
    compact,
  });

  const helperButtons = [];
  if (persisted.settings.showWork && !station.solved) {
    if (problem.needsReslice) {
      helperButtons.push(`
        <button type="button" class="btn btn-helper ${station.reslicedHint ? 'is-active' : ''}" data-action="toggle-reslice" data-station="${stationKey}" id="btn-reslice-${stationKey}">
          ✂️ ${station.reslicedHint ? 'Slices Cut to Match!' : 'Cut to Match'}
        </button>`);
    }
    helperButtons.push(`
      <button type="button" class="btn btn-helper ${station.showWorkOpen ? 'is-active' : ''}" data-action="toggle-work" data-station="${stationKey}" id="btn-work-${stationKey}">
        📖 ${station.showWorkOpen ? 'Hide Work' : 'Show Work'}
      </button>`);
  } else if (persisted.settings.showWork && station.solved) {
    helperButtons.push(`
      <button type="button" class="btn btn-helper ${station.showWorkOpen ? 'is-active' : ''}" data-action="toggle-work" data-station="${stationKey}">
        📖 ${station.showWorkOpen ? 'Hide Walkthrough' : 'See How It Worked'}
      </button>`);
  }

  const feedbackHTML = station.feedback
    ? `<div class="feedback-banner feedback-${station.feedback.type}" role="status">
        <strong>${escapeHTML(station.feedback.title)}</strong>
        <span>${escapeHTML(station.feedback.detail)}</span>
      </div>`
    : '';

  return `
    <section class="station-card ${isNightmare ? 'is-nightmare' : ''} ${station.solved ? 'is-solved' : ''}" data-station-card="${stationKey}">
      <div class="station-header">
        <div class="station-chef-info">
          <span class="station-ing-icon">${renderIngredientBadgeSVG(player.dish, player.ingredient, compact ? 30 : 38)}</span>
          <div>
            <div class="station-chef-name-row">
              <h2 class="station-chef-name">${escapeHTML(player.name)}'s Turn</h2>
              <span class="level-code-pill" style="background:${lvl.accent}">${lvl.code} · ${lvl.name}</span>
            </div>
            <div class="station-chef-sub">${player.dish === 'bento' ? '🍱 Bento Station' : '🍕 Pizza Oven'} · ${ing.name}</div>
          </div>
        </div>

        <div class="warmth-badge warmth-${warmth.tier}" data-warmth-station="${stationKey}">
          <span class="warmth-label">${station.solved ? 'Served!' : `${warmth.label} (+${warmth.bonus})`}</span>
          <div class="warmth-bar-track">
            <div class="warmth-bar-fill" style="width:${station.solved ? 100 : warmth.pct}%"></div>
          </div>
        </div>
      </div>

      <div class="order-ticket">
        <div class="customer-row">
          <span class="customer-avatar" aria-hidden="true">${station.customer.emoji}</span>
          <div class="customer-speech">
            <span class="customer-name">${station.customer.name}</span>
            <p class="order-prompt">${escapeHTML(problem.promptText)}</p>
          </div>
        </div>

        <div class="problem-stage ${compact ? 'is-compact' : ''}">
          ${expressionHTML}
        </div>

        ${
          helperButtons.length > 0
            ? `<div class="helper-bar">${helperButtons.join('')}</div>`
            : ''
        }
      </div>

      ${feedbackHTML}

      ${renderShowWorkPanelHTML({
        station,
        player,
        settings: persisted.settings,
        stationKey,
        compact,
      })}

      <div class="station-input-area">
        ${renderAnswerInputHTML({
          station,
          player,
          resolved,
          stationKey,
          compact,
        })}
      </div>
    </section>`;
}

function renderProblemStageHTML({
  problem,
  player,
  showVisualStage,
  reslicedHint,
  dishSize,
  compact,
}) {
  const dish = player.dish;
  const ingredient = player.ingredient;

  // L1 Identify: show ONLY the visual dish (no fraction number!)
  if (problem.kind === 'identify') {
    return `
      <div class="expr-row">
        <div class="expr-term">
          ${renderDishFractionHTML(problem.targetFrac, { dish, ingredient, size: dishSize + 24 })}
        </div>
      </div>`;
  }

  // L1 Build Target (in Tap Slices builder mode): show crisp target fraction card
  if (problem.kind === 'build_target') {
    return `
      <div class="expr-row">
        <div class="expr-target-pill">
          <span class="expr-target-label">Order:</span>
          ${formatFractionHTML(problem.targetFrac, { preferMixed: false, size: 'xl' })}
        </div>
      </div>`;
  }

  // L1 Make Whole: show partially filled dish + "?" = 1 whole
  if (problem.kind === 'make_whole') {
    return `
      <div class="expr-row">
        <div class="expr-term">
          ${renderDishFractionHTML(problem.givenFrac, { dish, ingredient, size: dishSize + 10 })}
          <div class="expr-frac-caption">${formatFractionHTML(problem.givenFrac, { preferMixed: false, size: 'lg' })}</div>
        </div>
        <span class="expr-op">+</span>
        <span class="expr-mystery">?</span>
        <span class="expr-op">=</span>
        <span class="expr-whole-goal">1 whole</span>
      </div>`;
  }

  // Binary, Triple, Scale (×), Divide (÷)
  const items = problem.terms.map((term) => {
    const opHTML = term.op
      ? `<span class="expr-op">${term.op === '-' ? '−' : term.op}</span>`
      : '';

    const canResliceThis =
      reslicedHint && problem.commonDen && term.frac.d !== problem.commonDen && term.frac.d < problem.commonDen;

    const scaledNum = canResliceThis ? term.frac.n * (problem.commonDen / term.frac.d) : null;
    const scaledFrac = canResliceThis ? frac(scaledNum, problem.commonDen) : null;

    // For multiplication/division or L8/L9 when visuals are off, keep expression sleek and numeric
    const showTermDish =
      showVisualStage &&
      problem.kind !== 'scale' &&
      problem.kind !== 'divide' &&
      (problem.level <= 7 || reslicedHint);

    const visualHTML = showTermDish
      ? renderDishFractionHTML(term.frac, {
          dish,
          ingredient,
          resliceDen: reslicedHint ? problem.commonDen : null,
          size: dishSize,
        })
      : '';

    const convertedTag =
      canResliceThis && scaledFrac
        ? `<div class="reslice-equiv-tag">= ${formatFractionHTML(scaledFrac, { preferMixed: problem.level === 7, size: 'sm', highlightDen: true })}</div>`
        : '';

    return `
      ${opHTML}
      <div class="expr-term ${canResliceThis ? 'is-resliced' : ''}">
        ${visualHTML}
        <div class="expr-frac-caption">
          ${formatFractionHTML(term.frac, { preferMixed: true, size: compact ? 'md' : 'lg' })}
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
   RENDERING: SUMMARY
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
      ? `<div class="unlock-celebration">
          <h3>🎉 New Silly Ingredients Unlocked!</h3>
          <div class="unlock-list">
            ${round.newlyUnlocked
              .map(
                (item) => `
                <div class="unlock-card">
                  ${renderIngredientBadgeSVG(item.dish, item.id, 46)}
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
      <div class="summary-card">
        <div class="summary-hero">
          <div class="summary-stars-burst">
            ${'★'.repeat(round.starsEarnedThisRound)}
          </div>
          <h1>${round.mode === 'coop' ? 'Family Kitchen Victory!' : 'Cook-Off Complete!'}</h1>
          <p class="summary-sub">
            ${round.completedOrders.length} orders served · ${firstTryTotal} first-try bullseyes · +${round.starsEarnedThisRound} Family Stars! (Total: ${persisted.familyStars}★)
          </p>
        </div>

        ${unlocksHTML}

        <div class="summary-section">
          <h2>Completed Dishes</h2>
          <div class="summary-counter-gallery">
            ${round.completedOrders.map((o) => renderCounterDishHTML(o)).join('')}
          </div>
        </div>

        <div class="summary-section">
          <h2>${round.mode === 'coop' ? `Team Contributions (${totalPoints} pts together!)` : 'Cook-Off Leaderboard (Level-Fair Scoring)'}</h2>
          <div class="summary-scores-grid">
            ${sortedPlayers
              .map(({ player, stats }, idx) => {
                const lvl = getLevel(player.level);
                return `
                  <div class="summary-player-row ${round.mode === 'cookoff' && idx === 0 ? 'is-leader' : ''}">
                    <div class="summary-player-left">
                      ${round.mode === 'cookoff' ? `<span class="rank-pill">#${idx + 1}</span>` : ''}
                      ${renderIngredientBadgeSVG(player.dish, player.ingredient, 34)}
                      <div>
                        <strong>${escapeHTML(player.name)}</strong>
                        <span class="summary-player-meta">${lvl.code} · ${lvl.name} · ${stats.solved} served · ${stats.firstTry} first-try</span>
                      </div>
                    </div>
                    <span class="summary-points">${stats.points} pts</span>
                  </div>`;
              })
              .join('')}
          </div>
        </div>

        ${
          awards.length > 0
            ? `<div class="summary-section">
                <h2>Kitchen Awards</h2>
                <div class="awards-grid">
                  ${awards
                    .map(
                      (a) => `
                    <div class="award-card">
                      <span class="award-icon">${a.icon}</span>
                      <strong>${a.title}</strong>
                      <span class="award-winner">${escapeHTML(a.winner)}</span>
                      <span class="award-detail">${a.detail}</span>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div class="summary-actions">
          <button type="button" class="btn btn-soft btn-lg" data-action="go-lobby">Back to Setup</button>
          <button type="button" class="btn btn-primary btn-lg" data-action="start-round" id="btn-play-again">Cook Another Round!</button>
        </div>
      </div>
    </div>`;
}

/* ===========================
   RENDER LOOP & WARMTH TICKER
   =========================== */

function render() {
  if (view === 'lobby') {
    stopWarmthTicker();
    appEl.innerHTML = renderLobbyHTML();
  } else if (view === 'play') {
    appEl.innerHTML = renderPlayHTML();
    startWarmthTicker();
  } else {
    stopWarmthTicker();
    appEl.innerHTML = renderSummaryHTML();
  }
}

function startWarmthTicker() {
  if (warmthTimerId) return;
  warmthTimerId = window.setInterval(() => {
    if (view !== 'play' || !round) return;
    for (const [stationKey, station] of Object.entries(round.stations)) {
      if (station.solved) continue;
      const el = document.querySelector(`[data-warmth-station="${stationKey}"]`);
      if (!el) continue;
      const player = getPlayer(station.playerId);
      const w = getWarmthState(station.startedAt, player.level);
      el.className = `warmth-badge warmth-${w.tier}`;
      const labelEl = el.querySelector('.warmth-label');
      const fillEl = el.querySelector('.warmth-bar-fill');
      if (labelEl) labelEl.textContent = `${w.label} (+${w.bonus})`;
      if (fillEl) fillEl.style.width = `${w.pct}%`;
    }
  }, 500);
}

function stopWarmthTicker() {
  if (warmthTimerId) {
    window.clearInterval(warmthTimerId);
    warmthTimerId = null;
  }
}

/* ===========================
   EVENT DELEGATION
   =========================== */

function triggerStationShake(stationKey) {
  const card = document.querySelector(`[data-station-card="${stationKey}"]`);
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
  if (pieceEl && view === 'play' && round) {
    const panWrap = pieceEl.closest('[data-builder-station]');
    if (!panWrap) return;
    const stationKey = panWrap.dataset.builderStation;
    const station = round.stations[stationKey];
    if (!station || station.solved) return;
    const idx = Number(pieceEl.dataset.sliceIdx);
    const pos = station.selectedSlices.indexOf(idx);
    if (pos >= 0) station.selectedSlices.splice(pos, 1);
    else station.selectedSlices.push(idx);
    render();
    return;
  }

  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  // --- LOBBY ACTIONS ---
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
      // Cascade smart unique default ingredient for the new dish!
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
    if (expandedCustomizeIds.has(id)) expandedCustomizeIds.delete(id);
    else expandedCustomizeIds.add(id);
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

  // --- LIVE KITCHEN TOGGLES ---
  if (action === 'live-toggle-work') {
    persisted.settings.showWork = !persisted.settings.showWork;
    if (!persisted.settings.showWork && round) {
      for (const st of Object.values(round.stations)) {
        st.showWorkOpen = false;
      }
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

  // --- STATION ACTIONS ---
  if (!round) return;
  const stationKey = target.dataset.station;
  const station = stationKey ? round.stations[stationKey] : null;
  if (!station) return;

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

  if (action === 'pick-choice') {
    const idx = Number(target.dataset.choiceIdx);
    const choice = station.problem.choices[idx];
    if (!choice) return;
    const res = submitStationAnswer(round, persisted, stationKey, choice.frac);
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerStationShake(stationKey);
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
    const res = submitStationAnswer(round, persisted, stationKey, frac(count, den));
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerStationShake(stationKey);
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
    const res = submitStationAnswer(round, persisted, stationKey, parsed.frac);
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerStationShake(stationKey);
    }
    return;
  }

  if (action === 'next-order') {
    const out = advanceStation(round, persisted, stationKey);
    if (out.finished) {
      view = 'summary';
    }
    render();
  }
});

// Change events (checkboxes & level dropdowns)
appEl.addEventListener('change', (e) => {
  const target = e.target;
  const action = target.dataset.action;
  if (!action) return;

  if (action === 'toggle-player-active') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.active = target.checked;
      savePersistedState(persisted);
      render();
    }
    return;
  }

  if (action === 'set-player-level') {
    const player = getPlayer(target.dataset.player);
    if (player) {
      player.level = Number(target.value);
      // Cascade cleanly: clear overrides when picking a new level so smart defaults take effect!
      player.overrides = {};
      savePersistedState(persisted);
      render();
    }
  }
});

// Live inline name editing without losing input focus!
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

// Keyboard accessibility for Turn-Based mode (desktop/laptop play!)
window.addEventListener('keydown', (e) => {
  if (view !== 'play' || !round || round.layout !== 'turn') return;
  if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    return;
  }

  const station = round.stations.main;
  if (!station) return;
  const player = getPlayer(station.playerId);
  const resolved = resolvePlayerSettings(player);

  if (station.solved) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const out = advanceStation(round, persisted, 'main');
      if (out.finished) view = 'summary';
      render();
    }
    return;
  }

  if (resolved.inputMode !== 'keypad') return;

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
    const res = submitStationAnswer(round, persisted, 'main', parsed.frac);
    render();
    if (res && (res.outcome === 'wrong' || res.outcome === 'needs_simplify')) {
      triggerStationShake('main');
    }
  }
});

// Initial boot
render();
