// Sigilforge Duel — constants: the four sigils, the card pool and the three rivals.
// Every card is an original design: a sigil (colour + shape), a cost in energy,
// a power value and one of four actions (strike, guard, mend, surge).
export const SIGILS = {
  ember: { name: 'Ember', glyph: '▲', emoji: '🔥', color: '#e8543a', dark: '#8f2413', text: '#ffd9cf' },
  tide: { name: 'Tide', glyph: '●', emoji: '💧', color: '#3a9be8', dark: '#123f6b', text: '#d3e9ff' },
  gale: { name: 'Gale', glyph: '◆', emoji: '🍃', color: '#43b581', dark: '#14532f', text: '#d6f5e3' },
  stone: { name: 'Stone', glyph: '■', emoji: '🪨', color: '#d9a441', dark: '#6b4d10', text: '#ffedc2' },
};

export const SIGIL_ORDER = ['ember', 'tide', 'gale', 'stone'];

/** The player's starting deck: 12 cards, three of each sigil. */
export const PLAYER_DECK = [
  { id: 'ember-slash', sigil: 'ember', kind: 'strike', cost: 1, power: 6, name: 'Ember Slash', text: 'Deal 6 damage.' },
  { id: 'ember-slash', sigil: 'ember', kind: 'strike', cost: 1, power: 6, name: 'Ember Slash', text: 'Deal 6 damage.' },
  { id: 'tide-cut', sigil: 'tide', kind: 'strike', cost: 1, power: 5, name: 'Tide Cut', text: 'Deal 5 damage.' },
  { id: 'gale-slice', sigil: 'gale', kind: 'strike', cost: 2, power: 9, name: 'Gale Slice', text: 'Deal 9 damage.' },
  { id: 'stone-crush', sigil: 'stone', kind: 'strike', cost: 2, power: 8, name: 'Stone Crush', text: 'Deal 8 damage.' },
  { id: 'ember-ward', sigil: 'ember', kind: 'guard', cost: 1, power: 6, name: 'Ember Ward', text: 'Gain 6 shield.' },
  { id: 'tide-ward', sigil: 'tide', kind: 'guard', cost: 1, power: 5, name: 'Tide Ward', text: 'Gain 5 shield.' },
  { id: 'stone-wall', sigil: 'stone', kind: 'guard', cost: 2, power: 10, name: 'Stone Wall', text: 'Gain 10 shield.' },
  { id: 'tide-mend', sigil: 'tide', kind: 'mend', cost: 1, power: 6, name: 'Tide Mend', text: 'Restore 6 life.' },
  { id: 'gale-mend', sigil: 'gale', kind: 'mend', cost: 2, power: 9, name: 'Gale Mend', text: 'Restore 9 life.' },
  { id: 'ember-surge', sigil: 'ember', kind: 'surge', cost: 1, power: 0, name: 'Ember Surge', text: '+2 energy. Draw 1.' },
  { id: 'gale-surge', sigil: 'gale', kind: 'surge', cost: 0, power: 0, name: 'Gale Surge', text: 'Draw 2 cards.' },
];

/** Cards the rivals draw from. Each rival gets a bigger, meaner slice of this pool. */
export const RIVAL_CARDS = [
  { id: 'r-ember', sigil: 'ember', kind: 'strike', cost: 1, power: 5, name: 'Cinder Jab', text: 'Deal 5 damage.' },
  { id: 'r-tide', sigil: 'tide', kind: 'strike', cost: 1, power: 4, name: 'Spray Shot', text: 'Deal 4 damage.' },
  { id: 'r-gale', sigil: 'gale', kind: 'strike', cost: 2, power: 8, name: 'Howling Cut', text: 'Deal 8 damage.' },
  { id: 'r-stone', sigil: 'stone', kind: 'strike', cost: 2, power: 7, name: 'Pebble Slam', text: 'Deal 7 damage.' },
  { id: 'r-ward', sigil: 'stone', kind: 'guard', cost: 1, power: 6, name: 'Dust Ward', text: 'Gain 6 shield.' },
  { id: 'r-mend', sigil: 'tide', kind: 'mend', cost: 1, power: 5, name: 'Spring Sip', text: 'Restore 5 life.' },
  { id: 'r-surge', sigil: 'ember', kind: 'surge', cost: 1, power: 0, name: 'Kindle', text: 'Gain 2 energy. Draw 1 card.' },
];

/** The three rivals, in order. Each duel is one level; beat all three to win. */
export const RIVALS = [
  { name: 'Pip the Tinkerer', title: 'Rival I — Apprentice Forger', hp: 32, handSize: 3, plays: 1, aggression: 0.55, color: '#c98a4b', glyph: '⚙' },
  { name: 'Mara the Stormcaller', title: 'Rival II — Storm Forger', hp: 42, handSize: 3, plays: 2, aggression: 0.7, color: '#5aa9e6', glyph: '☂' },
  { name: 'The Grand Forger', title: 'Rival III — Master of the Forge', hp: 54, handSize: 4, plays: 2, aggression: 0.85, color: '#b388eb', glyph: '♛' },
];

export const PLAYER_MAX_HP = 30;
export const HAND_SIZE = 5;
export const ENERGY_PER_TURN = 3;
export const RESONANCE_BONUS = 2;
export const ROUND_CLEAR_HEAL = 8;
export const BEST_KEY = 'sigilforge-duel-best';
