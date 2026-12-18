// Boot and the one loop: the title screen idles, a click or Enter starts the
// duel, cards are played by click or keys 1–5, and End Turn hands the table
// to the rival, whose planned cards resolve one at a time so each one lands.
//
// ?seed=N fixes the deal. ?shot=title|play|combat|victory (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  SCREEN_DEFEAT,
  SCREEN_PLAY,
  SCREEN_ROUND_CLEAR,
  SCREEN_TITLE,
  SCREEN_VICTORY,
  afterEnemyTurn,
  applyEnemyCard,
  checkEndNow,
  createGame,
  endTurn,
  nextRival,
  playCard,
  startGame,
} from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const app = document.getElementById('app');
const status = document.getElementById('status');
const renderer = createRenderer(app);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, createRandom(seed));
  const best = readBest();
  let painted = 0;
  function paint() {
    renderer.draw(scene.state, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const state = createGame(createRandom(seed));
  let best = readBest();
  let floaterTimer = 0;

  function announce(message) {
    status.textContent = message;
  }

  function draw() {
    renderer.draw(state, best);
    if (state.floaters.length > 0) {
      window.clearTimeout(floaterTimer);
      floaterTimer = window.setTimeout(() => {
        if (state.floaters.length > 0) {
          state.floaters = [];
          renderer.draw(state, best);
        }
      }, 1200);
    }
  }

  function refreshBest() {
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
  }

  /** The rival's planned cards, one every 750 ms so each one lands visibly. */
  function resolveEnemyTurn(plan) {
    let index = 0;
    function step() {
      if (index >= plan.length || state.screen !== SCREEN_PLAY) {
        finishEnemyTurn();
        return;
      }
      applyEnemyCard(state, plan[index]);
      index += 1;
      checkEndNow(state);
      refreshBest();
      draw();
      if (state.screen !== SCREEN_PLAY) {
        announce(state.screen === SCREEN_DEFEAT ? `Defeat. Score ${state.score}.` : 'Rival defeated!');
        return;
      }
      window.setTimeout(step, 750);
    }
    window.setTimeout(step, 500);
  }

  function finishEnemyTurn() {
    if (state.screen !== SCREEN_PLAY) return;
    afterEnemyTurn(state);
    draw();
    announce(`Turn ${state.turn}. ${state.energy} energy. ${state.rivalIntent}`);
  }

  function handleAction(action) {
    if (action === 'start') {
      startGame(state);
      draw();
      announce('The duel begins. Play a card or end your turn.');
    } else if (action === 'next-rival') {
      nextRival(state);
      draw();
      announce(`${state.rival.name} steps up.`);
    } else if (action === 'confirm') {
      if (state.screen === SCREEN_TITLE || state.screen === SCREEN_VICTORY || state.screen === SCREEN_DEFEAT) {
        startGame(state);
        draw();
      } else if (state.screen === SCREEN_ROUND_CLEAR) {
        nextRival(state);
        draw();
      }
    } else if (action === 'end-turn') {
      if (state.screen !== SCREEN_PLAY || state.phase !== 'player') return;
      const plan = endTurn(state);
      draw();
      announce(`${state.rival.name} answers…`);
      resolveEnemyTurn(plan);
    }
  }

  function handlePlayCard(uid) {
    const result = playCard(state, uid);
    if (!result.ok) {
      announce(result.reason);
      return;
    }
    refreshBest();
    draw();
    if (state.screen === SCREEN_VICTORY) announce(`Victory! Final score ${state.score}.`);
    else if (state.screen === SCREEN_DEFEAT) announce(`Defeat. Score ${state.score}.`);
    else if (state.screen === SCREEN_ROUND_CLEAR) announce('Rival defeated! +100 score.');
    else announce(state.log[0] ?? '');
  }

  createInput(app, {
    onAction: handleAction,
    onPlayCard: handlePlayCard,
    onPlayCardIndex(index) {
      const card = state.playerDeck.hand[index];
      if (card) handlePlayCard(card.uid);
    },
  });

  announce('Sigilforge Duel. Press Enter or click Start to play.');
  draw();
}

if (shot) runShot(shot);
else runGame();
