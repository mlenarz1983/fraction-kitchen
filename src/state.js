/**
 * Application state, scoring logic, and localStorage persistence.
 * Structured cleanly around explicit state transitions so future
 * WebRTC/multi-device host sync can dispatch the same actions.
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
  mode: 'coop',          // 'coop' | 'cookoff'
  layout: 'turn',        // 'turn' | 'split'
  roundOrders: 8,        // 6 | 8 | 12
  showWork: true,        // true | false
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

    // Ensure at least 1 active player
    if (!players.some((p) => p.active)) {
      players[0].active = true;
    }

    return {
      players,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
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
    // Ignore storage quota / private-mode errors gracefully
  }
}

/**
 * Pick a unique unlocked ingredient for a dish that other players aren't already using.
 */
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

export function createStationForPlayer(player, prevCustomerId = null) {
  const resolved = resolvePlayerSettings(player);
  const problem = generateProblem(player.level, player.dish, resolved.inputMode);
  const customer = randomCustomer(prevCustomerId);

  return {
    playerId: player.id,
    problem,
    customer,
    startedAt: Date.now(),
    tries: 0,
    reslicedHint: false,
    showWorkOpen: false,
    solutionRevealed: false,
    solved: false,
    skippedToNext: false,
    feedback: null, // { type: 'success' | 'nudge' | 'error' | 'revealed', title, detail }
    lastAward: null,
    // Interactive builder state (array of selected slice indices across pan 0 / pan 1)
    selectedSlices: [],
    // Custom keypad state
    keypad: {
      whole: '',
      num: '',
      den: '',
      activeField: 'num', // 'whole' | 'num' | 'den'
    },
  };
}

/**
 * Compute warmth / freshness bonus based on elapsed seconds vs level's generous time window.
 * Correctness ALWAYS grants full base points (100); speed only adds bonus!
 */
export function getWarmthState(startedAt, levelId, now = Date.now()) {
  const lvl = getLevel(levelId);
  const elapsedSec = Math.max(0, (now - startedAt) / 1000);
  const ratio = Math.max(0, 1 - elapsedSec / lvl.warmthSeconds);

  if (ratio >= 0.55) {
    return { tier: 'hot', label: 'Piping Hot!', bonus: 50, pct: Math.round(ratio * 100) };
  }
  if (ratio >= 0.2) {
    return { tier: 'warm', label: 'Warm & Fresh', bonus: 25, pct: Math.round(ratio * 100) };
  }
  return { tier: 'ready', label: 'Freshly Baked', bonus: 10, pct: Math.max(8, Math.round(ratio * 100)) };
}

export function createRound(persisted) {
  const activePlayers = persisted.players.filter((p) => p.active);
  const chosenPlayers = activePlayers.length > 0 ? activePlayers : [persisted.players[0]];

  // Split-screen uses 2 players side-by-side; fall back to turn-based if only 1 player active
  const effectiveLayout =
    persisted.settings.layout === 'split' && chosenPlayers.length >= 2 ? 'split' : 'turn';
  const participants =
    effectiveLayout === 'split' ? chosenPlayers.slice(0, 2) : chosenPlayers.slice(0, 4);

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

  const stations = {};
  if (effectiveLayout === 'split') {
    stations.left = createStationForPlayer(participants[0]);
    stations.right = createStationForPlayer(participants[1], stations.left.customer.id);
  } else {
    stations.main = createStationForPlayer(participants[0]);
  }

  return {
    activePlayerIds: participants.map((p) => p.id),
    mode: persisted.settings.mode,
    layout: effectiveLayout,
    targetOrders: persisted.settings.roundOrders,
    completedOrders: [],
    coopStreak: 0,
    bestCoopStreak: 0,
    turnIndex: 0,
    stations,
    scores,
    finished: false,
    starsEarnedThisRound: 0,
    newlyUnlocked: [],
  };
}

/**
 * Evaluate a player's submitted answer on a given station ('main' | 'left' | 'right').
 */
export function submitStationAnswer(round, persisted, stationKey, submittedFrac) {
  const station = round.stations[stationKey];
  if (!station || station.solved) return null;

  const player = persisted.players.find((p) => p.id === station.playerId);
  const resolved = resolvePlayerSettings(player);
  const result = evaluateAnswer(submittedFrac, station.problem.answer, {
    requireSimplified: resolved.requireSimplified,
  });

  if (result.status === 'correct') {
    const now = Date.now();
    const warmth = getWarmthState(station.startedAt, player.level, now);
    // Speed bonus only applies on first try without revealing answer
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
      ? ` Spot on — that's also ${result.equivalentHint}!`
      : '';

    station.feedback = {
      type: 'success',
      title: speedBonus >= 50 ? `Piping Hot! +${totalEarned} pts` : `Order Served! +${totalEarned} pts`,
      detail: `${station.customer.name} loves your ${player.dish === 'bento' ? 'bento box' : 'pizza'}!${equivNote}`,
    };

    return { outcome: 'correct', award: station.lastAward };
  }

  if (result.status === 'needs_simplify') {
    // Helpful nudge without counting a harsh miss on first simplify reminder
    station.feedback = {
      type: 'nudge',
      title: 'Right amount — simplify it!',
      detail: `Your fraction equals the right amount, Chef! Reduce it to simplest form to serve.`,
    };
    return { outcome: 'needs_simplify' };
  }

  // Wrong answer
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
      title: `Let's look at how it works!`,
      detail: `The answer is ${formatPlain(station.problem.answer, { preferMixed: true, reduced: true })}. Check the steps below, then serve the next order!`,
    };
    return { outcome: 'revealed' };
  }

  // Encouraging retry hint
  let hintTip = 'Double-check your slices and try again!';
  if (station.problem.needsReslice && !station.reslicedHint && persisted.settings.showWork) {
    hintTip = 'Tip: Tap "Cut to Match" to see matching slice sizes!';
  } else if (station.problem.level === 7) {
    hintTip = 'Tip: Check if you need to carry or borrow 1 whole!';
  } else if (station.problem.level === 9) {
    hintTip = 'Kitchen Nightmare strikes! Try Show Work if you want a peek.';
  }

  station.feedback = {
    type: 'error',
    title: 'Not quite yet — give it another try!',
    detail: hintTip,
  };
  return { outcome: 'wrong' };
}

/**
 * Advance a station to the next order (or finish the round if targetOrders reached).
 */
export function advanceStation(round, persisted, stationKey) {
  if (round.completedOrders.length >= round.targetOrders) {
    return finishRound(round, persisted);
  }

  const prevCustomerId = round.stations[stationKey]?.customer?.id || null;

  if (round.layout === 'turn') {
    round.turnIndex = (round.turnIndex + 1) % round.activePlayerIds.length;
    const nextPlayerId = round.activePlayerIds[round.turnIndex];
    const nextPlayer = persisted.players.find((p) => p.id === nextPlayerId);
    round.stations.main = createStationForPlayer(nextPlayer, prevCustomerId);
  } else {
    // Split-screen: same player gets a fresh order at their station!
    const playerId = round.stations[stationKey].playerId;
    const player = persisted.players.find((p) => p.id === playerId);
    round.stations[stationKey] = createStationForPlayer(player, prevCustomerId);
  }

  return { finished: false };
}

/**
 * Finalize a completed round, award Family Stars, and detect newly unlocked toppings/fillings!
 */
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

/**
 * Build upbeat family awards for the end-of-round summary.
 */
export function computeRoundAwards(round, persisted) {
  const players = round.activePlayerIds.map((id) => ({
    player: persisted.players.find((p) => p.id === id),
    stats: round.scores[id],
  }));

  const awards = [];
  if (players.length === 0) return awards;

  // Accuracy Star
  const bestAcc = [...players].sort((a, b) => b.stats.firstTry - a.stats.firstTry)[0];
  if (bestAcc && bestAcc.stats.firstTry > 0) {
    awards.push({
      icon: '🎯',
      title: 'Precision Chef',
      winner: bestAcc.player.name,
      detail: `${bestAcc.stats.firstTry} first-try order${bestAcc.stats.firstTry === 1 ? '' : 's'}`,
    });
  }

  // Hot & Fresh Speed Star
  const fastest = [...players].sort((a, b) => b.stats.hotBonuses - a.stats.hotBonuses)[0];
  if (fastest && fastest.stats.hotBonuses > 0) {
    awards.push({
      icon: '🔥',
      title: 'Piping Hot Whisk',
      winner: fastest.player.name,
      detail: `${fastest.stats.hotBonuses} piping-hot bonuse${fastest.stats.hotBonuses === 1 ? '' : 's'}`,
    });
  }

  // Bravest Level
  const highestLvl = [...players].sort((a, b) => b.player.level - a.player.level)[0];
  if (highestLvl && players.length > 1) {
    const lvl = getLevel(highestLvl.player.level);
    awards.push({
      icon: '👨‍🍳',
      title: 'Boldest Kitchen',
      winner: highestLvl.player.name,
      detail: `Tackled ${lvl.code} · ${lvl.name}`,
    });
  }

  return awards;
}

export function getIngredientMeta(dish, ingredientId) {
  const list = getIngredientsForDish(dish);
  return list.find((i) => i.id === ingredientId) || list[0];
}
