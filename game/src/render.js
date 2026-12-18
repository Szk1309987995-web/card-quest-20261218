// Sigilforge Duel — the table. Pure DOM: the renderer rebuilds the visible
// zones from the state, and CSS keyframes give the cards their deal, play and
// hit animations. Nothing here changes the rules; it only shows them.
import { SIGILS } from './config.js';
import {
  SCREEN_DEFEAT,
  SCREEN_PLAY,
  SCREEN_ROUND_CLEAR,
  SCREEN_TITLE,
  SCREEN_VICTORY,
} from './state.js';

function hpBar(hp, max, shield) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  const shieldTag = shield > 0 ? `<span class="shield-badge">🛡 ${shield}</span>` : '';
  return `<div class="hpbar"><div class="hpbar-fill" style="width:${pct}%"></div><span class="hpbar-text">${hp} / ${max}</span></div>${shieldTag}`;
}

function energyPips(energy, max) {
  let pips = '';
  for (let i = 0; i < max + 2; i += 1) {
    pips += `<span class="pip${i < energy ? ' on' : ''}">${i < energy ? '◆' : '◇'}</span>`;
  }
  return `<div class="energy" title="Energy — refills to ${max} each turn">${pips}<span class="energy-label">${energy} energy</span></div>`;
}

/** One card, face up, with its cost, sigil, power and text all readable at a glance. */
export function cardElement(card, options = {}) {
  const sigil = SIGILS[card.sigil];
  const classes = ['card', `sigil-${card.sigil}`];
  if (options.small) classes.push('card-small');
  if (options.arena) classes.push('card-arena');
  if (options.playable) classes.push('playable');
  if (options.unaffordable) classes.push('unaffordable');
  if (options.planned) classes.push('planned');
  if (options.fresh) classes.push('fresh');
  const keyHint = options.keyHint ? `<div class="card-key">${options.keyHint}</div>` : '';
  const plannedTag = options.planned ? '<div class="planned-tag">PLANNED</div>' : '';
  const resonanceTag = options.resonance ? '<div class="resonance-tag">RESONANCE +2</div>' : '';
  return `<div class="${classes.join(' ')}" data-uid="${card.uid}" style="--sigil:${sigil.color};--sigil-dark:${sigil.dark};--sigil-text:${sigil.text};--i:${options.index ?? 0}">
    <div class="card-cost" title="Energy cost">${card.cost}</div>
    <div class="card-glyph" title="${sigil.name} sigil">${sigil.emoji}<span>${sigil.glyph}</span></div>
    <div class="card-power" title="Power">${card.power}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-kind">${card.kind.toUpperCase()} · ${sigil.name.toUpperCase()}</div>
    <div class="card-text">${card.text}</div>
    ${keyHint}${plannedTag}${resonanceTag}
  </div>`;
}

function handHtml(state) {
  return state.playerDeck.hand
    .map((card, index) => {
      const playable = state.phase === 'player' && card.cost <= state.energy;
      const resonance = state.lastSigil === card.sigil;
      return cardElement(card, { playable, unaffordable: !playable, resonance, keyHint: String(index + 1), index, fresh: true });
    })
    .join('');
}

function rivalHandHtml(state) {
  const planned = new Set((state.enemyPlan ?? []).map((card) => card.uid));
  return state.rivalDeck.hand
    .map((card, index) => cardElement(card, { small: true, planned: planned.has(card.uid), index }))
    .join('');
}

function floatersHtml(state) {
  // Floaters of one side share one anchor, so show at most the last two of
  // each side and spread them sideways so their texts never overlap.
  const shown = { rival: [], player: [] };
  for (const f of state.floaters) {
    shown[f.target].push(f);
    if (shown[f.target].length > 2) shown[f.target].shift();
  }
  return ['rival', 'player']
    .flatMap((target) =>
      shown[target].map((f, slot) => {
        const dx = (slot - (shown[target].length - 1) / 2) * 132;
        return `<div class="floater ${f.kind} floater-${f.target}" data-fid="${f.id}" style="margin-left:${dx}px">${f.text}</div>`;
      }),
    )
    .join('');
}

function logHtml(state) {
  return state.log.map((line) => `<div class="log-line">${line}</div>`).join('');
}

function overlayHtml(state, best) {
  if (state.screen === SCREEN_TITLE) {
    return `<div class="overlay title-screen">
      <div class="sigil-row">${['ember', 'tide', 'gale', 'stone'].map((s) => `<span class="sigil-chip" style="--sigil:${SIGILS[s].color}">${SIGILS[s].emoji} ${SIGILS[s].glyph}</span>`).join('')}</div>
      <h1 class="game-title">SIGILFORGE<br>DUEL</h1>
      <p class="tagline">An original deck-battler. Forge sigil cards, outplay three rivals, take the forge.</p>
      <button class="big-button" data-action="start">⚔ &nbsp;START THE DUEL</button>
      <p class="hint">Click a card or press 1–5 to play it · E or Space ends your turn</p>
      <div class="howto">
        <b>How to play</b>
        <span>Each turn you get 3 energy. Cards cost energy and strike, guard, mend or surge.</span>
        <span>Play two cards of the same sigil in one turn for <b>Resonance +2 power</b>.</span>
        <span>Watch the rival's hand — its planned card is marked, and its intent is telegraphed.</span>
        <span>Beat Pip, Mara and the Grand Forger. Your shield fades at the start of your turn.</span>
      </div>
      ${best > 0 ? `<p class="best-line">Best score: ${best}</p>` : ''}
    </div>`;
  }
  if (state.screen === SCREEN_ROUND_CLEAR) {
    return `<div class="overlay round-clear">
      <h1 class="end-title win">RIVAL DEFEATED!</h1>
      <p class="end-sub">${state.rival.name} yields. <b>+100 score.</b> You recover 8 life.</p>
      <p class="end-score">Score: ${state.score}</p>
      <button class="big-button" data-action="next-rival">FACE THE NEXT RIVAL →</button>
    </div>`;
  }
  if (state.screen === SCREEN_VICTORY) {
    return `<div class="overlay victory">
      <h1 class="end-title win">🏆 VICTORY!</h1>
      <p class="end-sub">You out-forged the Grand Forger. The forge is yours!</p>
      <p class="end-score">Final score: ${state.score}</p>
      <p class="end-stats">${state.damageDealt} damage dealt · ${state.cardsPlayed} cards played · ${state.turn} turns</p>
      <button class="big-button" data-action="start">PLAY AGAIN</button>
    </div>`;
  }
  if (state.screen === SCREEN_DEFEAT) {
    return `<div class="overlay defeat">
      <h1 class="end-title lose">DEFEAT</h1>
      <p class="end-sub">Your sigils scatter across the table… ${state.rival.name} takes the forge.</p>
      <p class="end-score">Score: ${state.score}</p>
      <p class="end-stats">${state.damageDealt} damage dealt · ${state.cardsPlayed} cards played · ${state.turn} turns</p>
      <button class="big-button" data-action="start">TRY AGAIN</button>
    </div>`;
  }
  return '';
}

/** Paint the whole table from the state. Called after every state change. */
export function createRenderer(app) {
  function draw(state, best) {
    const inPlay = state.screen === SCREEN_PLAY || state.screen === SCREEN_ROUND_CLEAR;
    const rivalDots = [0, 1, 2]
      .map((i) => `<span class="rival-dot${i < state.rivalIndex ? ' done' : ''}${i === state.rivalIndex ? ' current' : ''}">${i < state.rivalIndex ? '✓' : i + 1}</span>`)
      .join('');
    app.innerHTML = `
    <header class="topbar">
      <div class="brand">SIGILFORGE <span>DUEL</span></div>
      <div class="rival-dots" title="Rivals beaten">${rivalDots}</div>
      <div class="top-stats">
        <span class="stat">SCORE <b>${state.score}</b></span>
        <span class="stat">TURN <b>${Math.max(1, state.turn)}</b></span>
        <span class="stat">BEST <b>${Math.max(best, state.score)}</b></span>
      </div>
    </header>
    <section class="rival-zone">
      <div class="portrait" style="--rival:${state.rival.color}">
        <span class="portrait-glyph">${state.rival.glyph}</span>
        <span class="portrait-level">${state.rival.title}</span>
      </div>
      <div class="rival-info">
        <div class="rival-name">${state.rival.name}</div>
        ${hpBar(state.rivalHp, state.rivalMaxHp, state.rivalShield)}
        <div class="intent">${state.rivalIntent ?? ''}</div>
      </div>
      <div class="rival-hand">${inPlay ? rivalHandHtml(state) : ''}</div>
    </section>
    <section class="arena">
      <div class="arena-center">
        ${state.lastPlayed ? `<div class="played-wrap"><div class="played-label">${state.lastPlayed.side === 'player' ? 'You played' : `${state.rival.name} played`}${state.lastPlayed.resonance ? ' — RESONANCE!' : ''}</div>${cardElement(state.lastPlayed.card, { arena: true, resonance: state.lastPlayed.resonance })}</div>` : '<div class="arena-empty">The forge awaits your first card…</div>'}
      </div>
      <div class="floaters">${floatersHtml(state)}</div>
      <div class="log">${logHtml(state)}</div>
    </section>
    <section class="player-zone">
      <div class="player-info">
        <div class="player-name">You — the Challenger</div>
        ${hpBar(state.playerHp, state.playerMaxHp, state.playerShield)}
        ${energyPips(state.energy, state.maxEnergy)}
        <div class="deck-counts">Deck ${state.playerDeck.draw.length} · Discard ${state.playerDeck.discard.length}</div>
      </div>
      <div class="hand">${inPlay ? handHtml(state) : ''}</div>
      <button class="end-turn${state.phase === 'player' && state.screen === SCREEN_PLAY ? '' : ' disabled'}" data-action="end-turn">END TURN ⏎</button>
    </section>
    ${overlayHtml(state, best)}
    `;
  }
  return { draw };
}
