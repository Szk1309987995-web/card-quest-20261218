// The screenshot scenes behind ?shot=title|play|combat|victory (with &seed=N).
// Each one plays the real rules forward from a fresh duel with a simple
// autopilot, so the frame is what a real game looks like and the same seed
// always gives the same frame. No timers, no animation: the renderer paints
// the staged state and main.js sets window.__shotReady.
import { RIVALS } from './config.js';
import {
  applyEnemyCard,
  checkEndNow,
  createGame,
  endTurn,
  afterEnemyTurn,
  nextRival,
  playCard,
  startGame,
  SCREEN_PLAY,
} from './state.js';

/** The autopilot's taste: strikes first (lethal most of all), guards and mends when hurt, surges to dig. */
function pickCard(state) {
  let best = null;
  let bestScore = -Infinity;
  for (const card of state.playerDeck.hand) {
    if (card.cost > state.energy) continue;
    const resonance = state.lastSigil === card.sigil ? 4 : 0;
    let score = 0;
    if (card.kind === 'strike') {
      score = card.power * 2 + resonance + (state.rivalHp <= card.power ? 30 : 0);
    } else if (card.kind === 'guard') {
      score = state.playerHp < 15 ? card.power * 1.6 : card.power * 0.3;
    } else if (card.kind === 'mend') {
      score = state.playerHp < 20 ? card.power * 1.6 : 0.2;
    } else {
      score = state.playerDeck.hand.length <= 3 ? 5 : 2.5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  return bestScore > 0.5 ? best : null;
}

/** Play the autopilot's picks until it passes, then resolve the rival's answer instantly. */
function autopilotTurn(state) {
  let guard = 0;
  while (state.screen === SCREEN_PLAY && state.phase === 'player' && guard++ < 12) {
    const card = pickCard(state);
    if (!card) break;
    playCard(state, card.uid);
  }
  if (state.screen !== SCREEN_PLAY || state.phase !== 'player') return;
  const plan = endTurn(state);
  for (const card of plan) {
    applyEnemyCard(state, card);
    checkEndNow(state);
    if (state.screen !== SCREEN_PLAY) return;
  }
  afterEnemyTurn(state);
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, random) {
  const state = createGame(random);
  if (name !== 'play' && name !== 'combat' && name !== 'victory') {
    return { state, screen: 'title' };
  }
  startGame(state);
  if (name === 'play') {
    // Three real turns in, mid-duel: step past a round-clear into the next
    // rival rather than freezing on its overlay, so the frame is the table.
    let played = 0;
    let guard = 0;
    while (played < 3 && guard++ < 12 && state.screen !== 'victory' && state.screen !== 'defeat') {
      if (state.screen === 'round-clear') {
        nextRival(state);
        continue;
      }
      autopilotTurn(state);
      if (state.screen === SCREEN_PLAY) played += 1;
    }
    // Open the frame with a card already in the arena, so the table reads as mid-play.
    if (state.screen === SCREEN_PLAY) {
      const safe = state.playerDeck.hand.filter((card) => {
        if (card.cost > state.energy) return false;
        if (card.kind !== 'strike') return true;
        const power = card.power + (state.lastSigil === card.sigil ? 2 : 0);
        return power < state.rivalHp;
      });
      const opener = safe.sort((a, b) => b.power - a.power)[0];
      if (opener) playCard(state, opener.uid);
    }
    return { state, screen: state.screen };
  }
  if (name === 'combat') {
    // Hunt for a Resonance turn: two playable cards of one sigil, then play
    // them back to back and freeze on the second card's impact.
    for (let turn = 0; turn < 14 && state.screen === SCREEN_PLAY; turn += 1) {
      const bySigil = {};
      for (const card of state.playerDeck.hand) {
        (bySigil[card.sigil] ??= []).push(card);
      }
      const pairs = Object.values(bySigil).filter(
        (cards) => cards.length >= 2 && cards[0].cost + cards[1].cost <= state.energy,
      );
      // A strike pair shows the combat best; any same-sigil pair still shows Resonance.
      const pair = pairs.find((cards) => cards[0].kind === 'strike' && cards[1].kind === 'strike') ?? pairs[0];
      if (pair) {
        playCard(state, pair[0].uid);
        playCard(state, pair[1].uid);
        return { state, screen: state.screen };
      }
      autopilotTurn(state);
    }
    if (state.screen !== SCREEN_PLAY) {
      // The autopilot finished the duel before any Resonance turn: restart
      // once from the continuing random stream and take the strongest strike.
      const retry = createGame(random);
      startGame(retry);
      for (let turn = 0; turn < 6 && retry.screen === SCREEN_PLAY; turn += 1) autopilotTurn(retry);
      if (retry.screen === SCREEN_PLAY) {
        const strike = [...retry.playerDeck.hand]
          .filter((c) => c.kind === 'strike' && c.cost <= retry.energy)
          .sort((a, b) => b.power - a.power)[0];
        if (strike) playCard(retry, strike.uid);
        return { state: retry, screen: retry.screen };
      }
      return { state: retry, screen: retry.screen };
    }
    // No pair turned up: play the strongest strike and freeze on its impact.
    const strike = [...state.playerDeck.hand]
      .filter((c) => c.kind === 'strike' && c.cost <= state.energy)
      .sort((a, b) => b.power - a.power)[0];
    if (strike) playCard(state, strike.uid);
    return { state, screen: state.screen };
  }
  // victory: play the whole duel out. If the autopilot stalls, set up a real
  // lethal blow instead: the Grand Forger at 1 life, a strike in hand, played
  // through the same playCard the player uses.
  for (let turn = 0; turn < 80 && state.screen === SCREEN_PLAY; turn += 1) autopilotTurn(state);
  if (state.screen !== 'victory') {
    while (state.screen === 'round-clear') {
      nextRival(state);
      for (let turn = 0; turn < 40 && state.screen === SCREEN_PLAY; turn += 1) autopilotTurn(state);
    }
  }
  if (state.screen !== 'victory') {
    state.rivalIndex = 2;
    state.rivalHp = 1;
    state.rivalMaxHp = RIVALS[2].hp;
    state.rival = RIVALS[2];
    state.playerHp = state.playerMaxHp;
    state.playerShield = 0;
    state.playerDeck.hand.push({
      id: 'ember-slash', sigil: 'ember', kind: 'strike', cost: 1, power: 6,
      name: 'Ember Slash', text: 'Deal 6 damage.', uid: 900001,
    });
    state.energy = 3;
    state.phase = 'player';
    state.screen = SCREEN_PLAY;
    playCard(state, 900001);
  }
  return { state, screen: state.screen };
}
