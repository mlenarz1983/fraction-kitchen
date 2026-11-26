/**
 * Application state, scoring logic, and localStorage persistence.
 * Single-stage Turn-Based Kitchen (1–4 chefs), structured cleanly
 * around explicit state transitions.
 */

import {
  BENTO_FILLINGS,
  CUSTOMERS,
  DEFAULT_PLAYERS,
  PIZZA_TOPPINGS,
  getIngredientsForDish,
  getLevel,
  getUnlockedIngredients,
  resolvePlayerSettings,
} from './catalog.js';
import { generateProblem } from './generator.js';
import { evaluateAnswer, formatPlain } from './math.js';

const STORAGE_KEY = 'fraction_kitchen_v1';

export const DEFAULT_SETTINGS = {
  mode: 'coop',           // 'coop' | 'cookoff'
  roundOrders: 8,         // 6 | 8 | 12
  showWork: true,         // true | false
  showSolution: 'after2', // 'always' | 'after2' | 'off'
};

export function loadPersistedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshPersistedState();
    const parsed = JSON.parse(raw);
    const players =
      Array.isArray(parsed.players) && parsed.players.length > 0
        ? parsed.players.map((p, idx) => ({
            id: p.id || `p${idx + 1}`,
            name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : `Chef ${idx + 1}`,
            active: Boolean(p.active),
            level: Math.min(9, Math.max(1, Number(p.level) || 1)),
            dish: p.dish === 'bento' ? 'bento' : 'pizza',
            ingredient: p.ingredient || (p.dish === 'bento' ? 'onigiri' : 'pepperoni'),
            overrides: p.overrides && typeof p.overrides === 'object' ? p.overrides : {},
          }))
        : structuredClone(DEFAULT_PLAYERS);

    if (!players.some((p) => p.active)) {
      players[0].active = true;
    }

    const savedSettings = parsed.settings || {};
    return {
      players,
      settings: {
        mode: savedSettings.mode === 'cookoff' ? 'cookoff' : 'coop',
        roundOrders: [6, 8, 12].includes(Number(savedSettings.roundOrders))
          ? Number(savedSettings.roundOrders)
          : 8,
        showWork: typeof savedSettings.showWork === 'boolean' ? savedSettings.showWork : true,
        showSolution: ['always', 'after2', 'off'].includes(savedSettings.showSolution)
          ? savedSettings.showSolution
          : 'after2',
      },
      familyStars: Math.max(0, Number(parsed.familyStars) || 0),
      roundsPlayed: Math.max(0, Number(parsed.roundsPlayed) || 0),
    };
  } catch {
    return createFreshPersistedState();
  }
}

export function createFreshPersistedState() {
  return {
    players: structuredClone(DEFAULT_PLAYERS),
    settings: { ...DEFAULT_SETTINGS },
    familyStars: 0,
    roundsPlayed: 0,
  };
}

export function savePersistedState(persisted) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function pickDefaultIngredient(dish, players, familyStars, excludePlayerId = null) {
  const unlocked = getUnlockedIngredients(dish, familyStars);
  const used = new Set(
    players
      .filter((p) => p.id !== excludePlayerId && p.dish === dish)
      .map((p) => p.ingredient)
  );
  const unused = unlocked.find((item) => !used.has(item.id));
  return (unused || unlocked[0]).id;
}

function randomCustomer(excludeId = null) {
  const pool = CUSTOMERS.filter((c) => c.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)] || CUSTOMERS[0];
}

export function createStationForPlayer(player, orderNumber = 1, prevCustomerId = null) {
  const resolved = resolvePlayerSettings(player);
  const problem = generateProblem(player.level, player.dish, resolved.inputMode);
  const customer = randomCustomer(prevCustomerId);

  return {
    orderNumber,
    playerId: player.id,
    problem,
    customer,
    startedAt: Date.now(),
    tries: 0,
    reslicedHint: false,
    showWorkOpen: false,
    solutionRevealed: false,
    solved: false,
    feedback: null, // { type: 'success' | 'nudge' | 'error' | 'revealed', title, detail }
    lastAward: null,
    selectedSlices: [],
    keypad: {
      whole: '',
      num: '',
      den: '',
      activeField: 'num',
    },
  };
}

/**
 * Correctness ALWAYS grants full base points (100); speed only adds bonus.
 */
export function getWarmthState(startedAt, levelId, now = Date.now()) {
  const lvl = getLevel(levelId);
  const elapsedSec = Math.max(0, (now - startedAt) / 1000);
  const ratio = Math.max(0, 1 - elapsedSec / lvl.warmthSeconds);

  if (ratio >= 0.55) {
    return { tier: 'hot', label: 'HOT', bonus: 50, pct: Math.round(ratio * 100) };
  }
  if (ratio >= 0.2) {
    return { tier: 'warm', label: 'WARM', bonus: 25, pct: Math.round(ratio * 100) };
  }
  return { tier: 'ready', label: 'READY', bonus: 10, pct: Math.max(8, Math.round(ratio * 100)) };
}

export function createRound(persisted) {
  const activePlayers = persisted.players.filter((p) => p.active);
  const participants = (activePlayers.length > 0 ? activePlayers : [persisted.players[0]]).slice(0, 4);

  const scores = {};
  for (const p of participants) {
    scores[p.id] = {
      points: 0,
      solved: 0,
      firstTry: 0,
      hotBonuses: 0,
      totalTimeMs: 0,
      streak: 0,
      bestStreak: 0,
    };
  }

  return {
    activePlayerIds: participants.map((p) => p.id),
    mode: persisted.settings.mode,
    targetOrders: persisted.settings.roundOrders,
    completedOrders: [],
    coopStreak: 0,
    bestCoopStreak: 0,
    turnIndex: 0,
    station: createStationForPlayer(participants[0], 1),
    scores,
    finished: false,
    starsEarnedThisRound: 0,
    newlyUnlocked: [],
  };
}

export function submitStationAnswer(round, persisted, submittedFrac) {
  const station = round.station;
  if (!station || station.solved) return null;

  const player = persisted.players.find((p) => p.id === station.playerId);
  const resolved = resolvePlayerSettings(player);
  const result = evaluateAnswer(submittedFrac, station.problem.answer, {
    requireSimplified: resolved.requireSimplified,
  });

  if (result.status === 'correct') {
    const now = Date.now();
    const warmth = getWarmthState(station.startedAt, player.level, now);
    const speedBonus = station.tries === 0 && !station.solutionRevealed ? warmth.bonus : 0;
    const basePoints = station.solutionRevealed ? 40 : 100;
    const totalEarned = basePoints + speedBonus;

    station.solved = true;
    station.lastAward = {
      basePoints,
      speedBonus,
      totalEarned,
      warmthLabel: speedBonus > 0 ? warmth.label : null,
      equivalentHint: result.equivalentHint,
    };

    const pScore = round.scores[player.id];
    pScore.points += totalEarned;
    pScore.solved += 1;
    pScore.totalTimeMs += Math.max(1000, now - station.startedAt);
    if (station.tries === 0 && !station.solutionRevealed) {
      pScore.firstTry += 1;
      pScore.streak += 1;
      pScore.bestStreak = Math.max(pScore.bestStreak, pScore.streak);
      round.coopStreak += 1;
      round.bestCoopStreak = Math.max(round.bestCoopStreak, round.coopStreak);
      if (warmth.tier === 'hot') pScore.hotBonuses += 1;
    } else {
      pScore.streak = 0;
    }

    round.completedOrders.push({
      orderNumber: station.orderNumber,
      playerId: player.id,
      playerName: player.name,
      dish: player.dish,
      ingredient: player.ingredient,
      level: player.level,
      answer: station.problem.answer,
      hotBonus: speedBonus > 0,
      tries: station.tries + 1,
      customer: station.customer,
    });

    const equivNote = result.equivalentHint
      ? ` Also equals ${result.equivalentHint}.`
      : '';

    station.feedback = {
      type: 'success',
      title: speedBonus >= 50 ? `SERVED HOT  +${totalEarned}` : `ORDER SERVED  +${totalEarned}`,
      detail: `${station.customer.seat} (${station.customer.name}) cleared.${equivNote}`,
    };

    return { outcome: 'correct', award: station.lastAward };
  }

  if (result.status === 'needs_simplify') {
    station.feedback = {
      type: 'nudge',
      title: 'REDUCE TO SIMPLEST FORM',
      detail: 'Right value — simplify your fraction to serve.',
    };
    return { outcome: 'needs_simplify' };
  }

  station.tries += 1;
  round.scores[player.id].streak = 0;
  round.coopStreak = 0;

  const showSolutionSetting = persisted.settings.showSolution;
  const shouldAutoReveal = showSolutionSetting === 'after2' && station.tries >= 2;

  if (shouldAutoReveal) {
    station.solutionRevealed = true;
    station.showWorkOpen = true;
    station.solved = true;
    round.completedOrders.push({
      orderNumber: station.orderNumber,
      playerId: player.id,
      playerName: player.name,
      dish: player.dish,
      ingredient: player.ingredient,
      level: player.level,
      answer: station.problem.answer,
      hotBonus: false,
      tries: station.tries,
      customer: station.customer,
      assisted: true,
    });
    station.feedback = {
      type: 'revealed',
      title: `SOLUTION: ${formatPlain(station.problem.answer, { preferMixed: true, reduced: true })}`,
      detail: 'Review the steps below, then move to the next ticket.',
    };
    return { outcome: 'revealed' };
  }

  let hintTip = 'Check your numbers and try again.';
  if (station.problem.needsReslice && !station.reslicedHint && persisted.settings.showWork) {
    hintTip = 'Use "Cut to Match" to align slice sizes.';
  } else if (station.problem.kind === 'compare_bigger') {
    hintTip = 'Remember: more cuts in the same dish means smaller pieces.';
  } else if (station.problem.level === 7) {
    hintTip = 'Check whether you need to carry or borrow 1 whole.';
  } else if (station.problem.level === 9) {
    hintTip = 'Nightmare ticket. Open Show Work if you want the steps.';
  }

  station.feedback = {
    type: 'error',
    title: 'NOT QUITE — TRY AGAIN',
    detail: hintTip,
  };
  return { outcome: 'wrong' };
}

export function advanceTurn(round, persisted) {
  if (round.completedOrders.length >= round.targetOrders) {
    return finishRound(round, persisted);
  }

  const prevCustomerId = round.station?.customer?.id || null;
  const nextOrderNumber = round.completedOrders.length + 1;
  round.turnIndex = (round.turnIndex + 1) % round.activePlayerIds.length;
  const nextPlayerId = round.activePlayerIds[round.turnIndex];
  const nextPlayer = persisted.players.find((p) => p.id === nextPlayerId);
  round.station = createStationForPlayer(nextPlayer, nextOrderNumber, prevCustomerId);

  return { finished: false };
}

export function finishRound(round, persisted) {
  if (round.finished) return { finished: true };
  round.finished = true;

  const totalServed = round.completedOrders.length;
  const unassisted = round.completedOrders.filter((o) => !o.assisted).length;
  const accuracy = totalServed > 0 ? unassisted / totalServed : 0;

  let stars = 2;
  if (accuracy >= 0.85) stars = 5;
  else if (accuracy >= 0.65) stars = 4;
  else if (accuracy >= 0.4) stars = 3;

  const prevStars = persisted.familyStars;
  const nextStars = prevStars + stars;

  const allIngredients = [
    ...PIZZA_TOPPINGS.map((i) => ({ ...i, dish: 'pizza' })),
    ...BENTO_FILLINGS.map((i) => ({ ...i, dish: 'bento' })),
  ];
  const newlyUnlocked = allIngredients.filter(
    (item) => item.unlockStars > prevStars && item.unlockStars <= nextStars
  );

  persisted.familyStars = nextStars;
  persisted.roundsPlayed += 1;
  round.starsEarnedThisRound = stars;
  round.newlyUnlocked = newlyUnlocked;

  savePersistedState(persisted);
  return { finished: true, stars, newlyUnlocked };
}

export function computeRoundAwards(round, persisted) {
  const players = round.activePlayerIds.map((id) => ({
    player: persisted.players.find((p) => p.id === id),
    stats: round.scores[id],
  }));

  const awards = [];
  if (players.length === 0) return awards;

  const bestAcc = [...players].sort((a, b) => b.stats.firstTry - a.stats.firstTry)[0];
  if (bestAcc && bestAcc.stats.firstTry > 0) {
    awards.push({
      tag: 'ACCURACY',
      title: 'Precision Chef',
      winner: bestAcc.player.name,
      detail: `${bestAcc.stats.firstTry} first-try ticket${bestAcc.stats.firstTry === 1 ? '' : 's'}`,
    });
  }

  const fastest = [...players].sort((a, b) => b.stats.hotBonuses - a.stats.hotBonuses)[0];
  if (fastest && fastest.stats.hotBonuses > 0) {
    awards.push({
      tag: 'SPEED',
      title: 'Fastest Pass',
      winner: fastest.player.name,
      detail: `${fastest.stats.hotBonuses} hot bonus${fastest.stats.hotBonuses === 1 ? '' : 'es'}`,
    });
  }

  const highestLvl = [...players].sort((a, b) => b.player.level - a.player.level)[0];
  if (highestLvl && players.length > 1) {
    const lvl = getLevel(highestLvl.player.level);
    awards.push({
      tag: 'DIFFICULTY',
      title: 'Hardest Menu',
      winner: highestLvl.player.name,
      detail: `${lvl.code} · ${lvl.name}`,
    });
  }

  return awards;
}

export function getIngredientMeta(dish, ingredientId) {
  const list = getIngredientsForDish(dish);
  return list.find((i) => i.id === ingredientId) || list[0];
}
