// Sigilforge Duel — the rules. No DOM here: a plain state object plus the
// functions that change it, so the same rules drive the live game, the
// screenshot staging and a headless balance check.
//
// The duel: you and a rival forger each hold a hand of sigil cards. On your
// turn you spend energy to play cards — strikes deal damage, guards raise a
// shield, mends restore life, surges draw cards and refund energy. Playing
// two cards of the same sigil in one turn triggers Resonance: the second card
// gains +2 power. Your shield soaks damage, then fades at the start of your
// next turn. End your turn and the rival answers with cards from its own
// visible hand. Beat all three rivals to win; fall to 0 life and you lose.
import {
  ENERGY_PER_TURN,
  HAND_SIZE,
  PLAYER_DECK,
  PLAYER_MAX_HP,
  RESONANCE_BONUS,
  RIVAL_CARDS,
  RIVALS,
  ROUND_CLEAR_HEAL,
} from './config.js';
import { buildDeck, discardCard, drawCards, drawUpTo } from './deck.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_CLEAR = 'round-clear';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

let floaterId = 1;

/** A fresh duel, waiting on the title screen. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    phase: 'player',
    turn: 0,
    rivalIndex: 0,
    rival: RIVALS[0],
    rivalHp: RIVALS[0].hp,
    rivalMaxHp: RIVALS[0].hp,
    rivalShield: 0,
    playerHp: PLAYER_MAX_HP,
    playerMaxHp: PLAYER_MAX_HP,
    playerShield: 0,
    energy: ENERGY_PER_TURN,
    maxEnergy: ENERGY_PER_TURN,
    playerDeck: buildDeck(PLAYER_DECK, random),
    rivalDeck: null,
    score: 0,
    damageDealt: 0,
    cardsPlayed: 0,
    lastSigil: null,
    rivalIntent: null,
    enemyPlan: null,
    lastPlayed: null,
    floaters: [],
    log: [],
  };
}

function log(state, message) {
  state.log.unshift(message);
  if (state.log.length > 4) state.log.length = 4;
}

function floater(state, target, text, kind) {
  state.floaters.push({ id: floaterId++, target, text, kind, at: Date.now() });
  if (state.floaters.length > 6) state.floaters.shift();
}

/** Shield soaks what it can; the rest hits life. Returns the life damage dealt. */
function dealDamage(state, target, amount) {
  const isPlayer = target === 'player';
  const shield = isPlayer ? state.playerShield : state.rivalShield;
  const soaked = Math.min(shield, amount);
  const through = amount - soaked;
  if (isPlayer) {
    state.playerShield -= soaked;
    state.playerHp = Math.max(0, state.playerHp - through);
  } else {
    state.rivalShield -= soaked;
    state.rivalHp = Math.max(0, state.rivalHp - through);
  }
  return through;
}

/** The power of a card once Resonance is counted in. */
function effectivePower(state, card) {
  return card.power + (state.lastSigil === card.sigil ? RESONANCE_BONUS : 0);
}

/** Apply one card's effect for `side` ('player' or 'rival'). Returns a log line. */
function applyCard(state, side, card) {
  const isPlayer = side === 'player';
  const power = effectivePower(state, card);
  const resonance = state.lastSigil === card.sigil;
  const who = isPlayer ? 'You' : state.rival.name;
  state.lastSigil = card.sigil;
  state.lastPlayed = { card: { ...card, power }, side, resonance };
  state.cardsPlayed += 1;
  if (card.kind === 'strike') {
    const hurt = dealDamage(state, isPlayer ? 'rival' : 'player', power);
    floater(state, isPlayer ? 'rival' : 'player', `-${power}`, 'damage');
    if (isPlayer) {
      state.score += hurt;
      state.damageDealt += hurt;
    }
    return `${who} played ${card.name} — ${power} damage${resonance ? ' (Resonance +2!)' : ''}.`;
  }
  if (card.kind === 'guard') {
    if (isPlayer) state.playerShield += power;
    else state.rivalShield += power;
    floater(state, side, `+${power} shield`, 'shield');
    return `${who} played ${card.name} — +${power} shield${resonance ? ' (Resonance +2!)' : ''}.`;
  }
  if (card.kind === 'mend') {
    if (isPlayer) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + power);
    else state.rivalHp = Math.min(state.rivalMaxHp, state.rivalHp + power);
    floater(state, side, `+${power} life`, 'heal');
    return `${who} played ${card.name} — restored ${power} life${resonance ? ' (Resonance +2!)' : ''}.`;
  }
  // surge: energy back and fresh cards.
  if (isPlayer) {
    state.energy = Math.min(state.maxEnergy + 2, state.energy + 2);
    drawCards(state.playerDeck, card.id === 'gale-surge' ? 2 : 1);
  } else {
    drawCards(state.rivalDeck, card.id === 'r-surge' ? 1 : 1);
  }
  return `${who} played ${card.name} — fresh cards surge in${resonance ? ' (Resonance!)' : ''}.`;
}

/** Set up the current rival: fresh deck, a visible opening hand, full life. */
function setupRival(state) {
  const rival = RIVALS[state.rivalIndex];
  state.rival = rival;
  state.rivalHp = rival.hp;
  state.rivalMaxHp = rival.hp;
  state.rivalShield = 0;
  const pool = [];
  for (let i = 0; i < rival.handSize + 3; i += 1) pool.push(RIVAL_CARDS[state.random.int(RIVAL_CARDS.length)]);
  if (state.rivalIndex >= 1) pool.push(RIVAL_CARDS[2], RIVAL_CARDS[3]);
  if (state.rivalIndex >= 2) pool.push(RIVAL_CARDS[2], RIVAL_CARDS[3], RIVAL_CARDS[4]);
  state.rivalDeck = buildDeck(pool, state.random);
  drawUpTo(state.rivalDeck, rival.handSize);
}

/** Begin a new duel from the title screen. */
export function startGame(state) {
  state.rivalIndex = 0;
  state.playerHp = PLAYER_MAX_HP;
  state.playerShield = 0;
  state.score = 0;
  state.damageDealt = 0;
  state.cardsPlayed = 0;
  state.turn = 0;
  state.playerDeck = buildDeck(PLAYER_DECK, state.random);
  state.floaters = [];
  state.log = [];
  setupRival(state);
  state.screen = SCREEN_PLAY;
  startPlayerTurn(state);
  log(state, `${state.rival.name} steps up to the forge. Your move.`);
}

/** The start of a player turn: fresh energy, shield fades, draw to five, read the rival's intent. */
export function startPlayerTurn(state) {
  state.phase = 'player';
  state.turn += 1;
  state.playerShield = 0;
  state.energy = ENERGY_PER_TURN;
  state.lastSigil = null;
  state.lastPlayed = null;
  drawUpTo(state.playerDeck, HAND_SIZE);
  state.enemyPlan = planEnemyTurn(state);
  state.rivalIntent = readIntent(state);
}

/** What the rival's hand says it will do next — the telegraph the player can counter. */
function readIntent(state) {
  const plan = state.enemyPlan ?? [];
  if (plan.length === 0) return 'The rival holds its cards close…';
  const first = plan[0];
  const verb = first.kind === 'strike' ? `Strike for ${first.power}` : first.kind === 'guard' ? `Guard for ${first.power}` : first.kind === 'mend' ? `Mend for ${first.power}` : 'Surge for cards';
  return `${state.rival.name} plans: ${first.name} — ${verb}.`;
}

/**
 * The rival's brain: score every card in its hand for the current board and
 * pick the best ones, up to its plays-per-turn. The plan is made once, at the
 * start of the player's turn, so the telegraphed intent is the plan it plays.
 */
export function planEnemyTurn(state) {
  const rival = state.rival;
  const hand = [...state.rivalDeck.hand];
  const chosen = [];
  let energy = ENERGY_PER_TURN;
  let lastSigil = null;
  for (let pick = 0; pick < rival.plays; pick += 1) {
    let best = null;
    let bestScore = -Infinity;
    for (const card of hand) {
      if (card.cost > energy) continue;
      const power = card.power + (lastSigil === card.sigil ? RESONANCE_BONUS : 0);
      let score = 0;
      if (card.kind === 'strike') {
        score = power * 2 + (state.playerHp <= power ? 12 : 0) + (state.playerShield === 0 ? 2 : 0);
        score += rival.aggression * 4;
      } else if (card.kind === 'guard') {
        score = state.rivalHp < state.rivalMaxHp * 0.5 ? power * 1.6 : power * 0.4;
      } else if (card.kind === 'mend') {
        score = state.rivalHp < state.rivalMaxHp * 0.6 ? power * 1.8 : power * 0.2;
      } else {
        score = hand.length <= 2 ? 6 : 2;
      }
      score += state.random.next() * 1.5;
      if (score > bestScore) {
        bestScore = score;
        best = card;
      }
    }
    if (!best) break;
    chosen.push(best);
    hand.splice(hand.indexOf(best), 1);
    energy -= best.cost;
    lastSigil = best.sigil;
  }
  return chosen;
}

/** Play one of the rival's planned cards, for real. */
export function applyEnemyCard(state, card) {
  discardCard(state.rivalDeck, card.uid);
  const line = applyCard(state, 'rival', card);
  log(state, line);
  drawUpTo(state.rivalDeck, state.rival.handSize);
}

/** The player plays the card with this uid from their hand. Returns { ok, reason }. */
export function playCard(state, uid) {
  if (state.screen !== SCREEN_PLAY || state.phase !== 'player') return { ok: false, reason: 'Not your turn.' };
  const card = state.playerDeck.hand.find((c) => c.uid === uid);
  if (!card) return { ok: false, reason: 'Card not in hand.' };
  if (card.cost > state.energy) return { ok: false, reason: `Needs ${card.cost} energy — you have ${state.energy}.` };
  state.energy -= card.cost;
  discardCard(state.playerDeck, uid);
  const line = applyCard(state, 'player', card);
  log(state, line);
  checkEnd(state);
  return { ok: true };
}

/** End the player's turn: the rival answers, then a fresh player turn begins. */
export function endTurn(state) {
  if (state.screen !== SCREEN_PLAY || state.phase !== 'player') return [];
  state.phase = 'enemy';
  return state.enemyPlan ?? [];
}

/** After the rival's cards resolve, begin the next player turn (unless the duel ended). */
export function afterEnemyTurn(state) {
  if (state.screen !== SCREEN_PLAY) return;
  state.rivalShield = 0;
  startPlayerTurn(state);
}

/** A rival falls: score, heal, and either the next rival or the victory screen. */
function checkEnd(state) {
  if (state.rivalHp <= 0 && state.screen === SCREEN_PLAY) {
    state.score += 100;
    if (state.rivalIndex >= RIVALS.length - 1) {
      state.score += state.playerHp * 10;
      state.screen = SCREEN_VICTORY;
      log(state, 'The Grand Forger yields. The forge is yours!');
    } else {
      state.screen = SCREEN_ROUND_CLEAR;
      log(state, `${state.rival.name} is beaten! +100 score.`);
    }
  } else if (state.playerHp <= 0 && state.screen === SCREEN_PLAY) {
    state.screen = SCREEN_DEFEAT;
    log(state, 'Your sigils scatter across the table…');
  }
}

/** From the round-clear screen, step up to the next rival. */
export function nextRival(state) {
  if (state.screen !== SCREEN_ROUND_CLEAR) return;
  state.rivalIndex += 1;
  state.playerHp = Math.min(state.playerMaxHp, state.playerHp + ROUND_CLEAR_HEAL);
  state.playerDeck.hand.splice(0).forEach((card) => state.playerDeck.discard.push(card));
  setupRival(state);
  state.screen = SCREEN_PLAY;
  startPlayerTurn(state);
  log(state, `${state.rival.name} steps up. You recover ${ROUND_CLEAR_HEAL} life.`);
}

/** Re-check the end state (used after the rival's cards resolve). */
export function checkEndNow(state) {
  checkEnd(state);
}
