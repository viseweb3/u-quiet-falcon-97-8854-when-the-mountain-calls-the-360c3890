// input.js — keyboard turns (arrows/WASD/vi-keys + verbs) and mouse steps/inspect.
import { movePlayer, useVerb, say, foeAt, tileAt } from './rules.js';
import { TERRAIN } from './data.js';

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
const VERBS = { f: 'F', t: 'T', g: 'G', 1: '1', 2: '2', '.': '.', ' ': '.' };

/** Bind keyboard: movement is a turn, verbs answer telegraphed intents, R/N restart. */
export function bindKeyboard(getRun, redraw, restart) {
  window.addEventListener('keydown', (event) => {
    const run = getRun();
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === 'r' && (run.phase === 'won' || run.phase === 'dead')) { restart(run.seed); return; }
    if (key === 'n' && (run.phase === 'won' || run.phase === 'dead')) { restart(String(Math.floor(Math.random() * 99999))); return; }
    if (key === 'e') { useVerb(run, 'H'); redraw(); return; } // eat (H is vi-left)
    if (MOVES[key] && !(key === 'b' && event.shiftKey)) {
      // B (shift-b) baits; plain b is vi down-left. H eats via E to keep vi-keys.
      event.preventDefault();
      movePlayer(run, MOVES[key][0], MOVES[key][1]);
      redraw();
      return;
    }
    if (event.key === 'B') { useVerb(run, 'B'); redraw(); return; }
    if (VERBS[key]) { event.preventDefault(); useVerb(run, VERBS[key]); redraw(); }
  });
}

/** Bind mouse: click an adjacent tile to step/strike, click anything to inspect it. */
export function bindMouse(getRun, redraw, mapEl) {
  mapEl.addEventListener('click', (event) => {
    const run = getRun();
    const cell = event.target.closest('.cell');
    if (!cell) return;
    const rows = [...mapEl.querySelectorAll('.map-row')];
    const row = cell.parentElement;
    const y = rows.indexOf(row);
    const x = [...row.children].indexOf(cell);
    const p = run.player;
    if (Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1 && (x !== p.x || y !== p.y)) {
      movePlayer(run, Math.sign(x - p.x), Math.sign(y - p.y));
    } else {
      const foe = foeAt(run, x, y);
      if (foe) say(run, `${foe.glyph} ${foe.name}: ${foe.hp}/${foe.maxHp} HP, will ${foe.intent}.`);
      else say(run, `${tileAt(run, x, y)} — ${TERRAIN[tileAt(run, x, y)] || 'trail'}.`);
    }
    redraw();
  });
}
