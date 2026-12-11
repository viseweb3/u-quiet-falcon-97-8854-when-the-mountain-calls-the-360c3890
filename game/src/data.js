// data.js — the pass in tables: nine regions, three quests, gear, foes and their intents.

/** The nine connected regions of the pass, laid out 3x3 (index 0 = south-west trailhead). */
export const REGIONS = [
  { n: 1, name: 'Trailhead Pines', glyph: 'T', ground: '.', hazard: 'brush', foe: 'wolf' },
  { n: 2, name: 'Scree Shelf', glyph: ':', ground: ':', hazard: 'scree', foe: 'goat' },
  { n: 3, name: 'Goat Ledge', glyph: '^', ground: '.', hazard: 'ledge', foe: 'goat' },
  { n: 4, name: 'Mist Hollow', glyph: '~', ground: ',', hazard: 'mist', foe: 'raven' },
  { n: 5, name: 'Icefall Gate', glyph: '*', ground: '*', hazard: 'ice', foe: 'wolf' },
  { n: 6, name: 'Chasm Bridge', glyph: '%', ground: '.', hazard: 'chasm', foe: 'bandit' },
  { n: 7, name: 'Ember Caves', glyph: '&', ground: '.', hazard: 'dark', foe: 'bat' },
  { n: 8, name: 'Summit Shrine', glyph: '+', ground: '.', hazard: 'shrine', foe: 'wraith' },
  { n: 9, name: 'The Far Hollow', glyph: '!', ground: '.', hazard: 'hollow', foe: 'wraith' },
];

/** The seed's one quest: recover a relic, break a curse, or drive out a beast. */
export const QUESTS = {
  relic: {
    id: 'relic', verb: 'RECOVER THE RELIC', glyph: 'Ω', targetRegion: 9,
    objective: 'Take Sun Relic Ω (R9), return home (R1).',
    done: 'Relic in your pack. The pass knows. Get home.',
  },
  curse: {
    id: 'curse', verb: 'BREAK THE CURSE', glyph: '§', targetRegion: 8,
    objective: 'Break curse-stone § (R8) — salt/iron — return home.',
    done: 'The curse-stone cracks. The pass shudders. Get home.',
  },
  beast: {
    id: 'beast', verb: 'DRIVE OUT THE BEAST', glyph: 'B', targetRegion: 9,
    objective: 'Wound Hollow Beast B (R9) till it flees, return home.',
    done: 'The Beast flees the pass. The pass answers. Get home.',
  },
};

/** Gear is the decision: each piece opens a gate, answers an intent, or prices a fight. */
export const GEAR = {
  crampons: { glyph: 'c', name: 'Crampons', use: 'cross icefall (R5), no ice-slide' },
  rope: { glyph: 'r', name: 'Rope & pitons', use: 'cross chasm (R6), shove +1 tile' },
  lantern: { glyph: 'l', name: 'Storm lantern', use: 'see intents in dark caves; [1] flare' },
  sword: { glyph: '/', name: 'Iron sword', use: 'strike +2; breaks curse-stone' },
  spear: { glyph: '|', name: 'Ash spear', use: 'strike reach 2 tiles' },
  shield: { glyph: 'o', name: 'Hide shield', use: 'brace blocks all; -1 vs lunge' },
  salt: { glyph: 's', name: 'Salt pouch', use: '[2] salt: wraiths recoil; breaks curse' },
  cloak: { glyph: 'k', name: 'Mist cloak', use: 'ravens cannot steal; brush hides you' },
};

/** Ordinary foes, each with a telegraphed intent the player can answer several ways. */
export const FOES = {
  wolf: { glyph: 'w', name: 'pass wolf', hp: 6, dmg: 3, intent: 'LUNGE', blurb: 'lunges at the marked tile for 3' },
  goat: { glyph: 'g', name: 'ledge goat', hp: 5, dmg: 2, intent: 'HEADBUTT', blurb: 'headbutts: 2 dmg + knockback' },
  raven: { glyph: 'r', name: 'thief raven', hp: 3, dmg: 1, intent: 'STEAL', blurb: 'steals a ration or stone' },
  bandit: { glyph: 'b', name: 'toll bandit', hp: 8, dmg: 3, intent: 'SHOOT', blurb: 'shoots along its row/column for 3' },
  bat: { glyph: 'v', name: 'ember bat', hp: 4, dmg: 2, intent: 'SWOOP', blurb: 'swoops at the marked tile for 2' },
  wraith: { glyph: 'W', name: 'ice wraith', hp: 9, dmg: 4, intent: 'DRAIN', blurb: 'drains 4 unless salted or braced' },
  beast: { glyph: 'B', name: 'Hollow Beast', hp: 16, dmg: 5, intent: 'MAUL', blurb: 'mauls the marked tile for 5; flees when wounded' },
};

/** Terrain glyphs and what standing on them means. */
export const TERRAIN = {
  '#': 'rock wall', '^': 'peak (impassable)', 'T': 'pine (cover: -1 dmg taken)',
  '"': 'brush (hide: foes lose your trail)', '+': 'high ground (strike +1)',
  ':': 'scree (shoved foes take +2)', '*': 'ice (slide without crampons)',
  '~': 'meltwater (slow: foes cannot lunge through)', '%': 'chasm (needs rope)',
  '=': 'icefall wall (needs crampons)', '&': 'ember vent (2 dmg if shoved in)',
  'R': 'storm rockfall (new on the way back)', '.': 'trail', ',': 'misty ground',
};

/** Compass words for the true clue, from Region 1 toward the quest target. */
export const COMPASS = { '1,1': 'north-east', '0,1': 'north', '1,0': 'east', '1,2': 'far north-east' };
