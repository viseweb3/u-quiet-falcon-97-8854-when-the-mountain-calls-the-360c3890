// main.js — boot: seed from URL, wire input, draw map + HUD + log + outcome.
import { createRun } from './rules.js';
import { renderMap, renderHud, renderLog, renderOutcome, renderLegend } from './render.js';
import { bindKeyboard, bindMouse } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || '20261211';
const shot = params.get('shot');
let run = shot ? stageShot(shot, seed) : createRun(seed);

const mapEl = document.getElementById('map');
const hudEl = document.getElementById('hud');
const logEl = document.getElementById('log');
const outcomeEl = document.getElementById('outcome');
document.getElementById('legend').innerHTML = renderLegend();

/** Redraw every panel from the current run state. */
function redraw() {
  mapEl.innerHTML = renderMap(run);
  hudEl.innerHTML = renderHud(run);
  logEl.innerHTML = renderLog(run);
  outcomeEl.innerHTML = renderOutcome(run);
}

/** Restart with a seed (same seed = same pass, same quest, same clue). */
function restart(nextSeed) {
  run = createRun(nextSeed);
  redraw();
}

bindKeyboard(() => run, redraw, restart);
bindMouse(() => run, redraw, mapEl);
redraw();
