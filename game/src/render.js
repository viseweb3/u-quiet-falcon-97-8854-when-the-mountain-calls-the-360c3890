// render.js — ASCII map + HUD: quest, true clue, gear, minimap, priced encounter options.
import { W, H, regionXY } from './world.js';
import { GEAR, TERRAIN } from './data.js';
import { here, tileAt, foeAt, encounterOptions, has, strikeDamage } from './rules.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const GLYPH_CLASS = {
  '@': 'g-player', '#': 'g-rock', '^': 'g-peak', 'T': 'g-pine', '"': 'g-brush', '+': 'g-high',
  ':': 'g-scree', '*': 'g-ice', '~': 'g-water', '%': 'g-chasm', '=': 'g-icefall', '&': 'g-ember',
  'R': 'g-rockfall', '>': 'g-exit', '<': 'g-home', 'Ω': 'g-quest', '§': 'g-quest',
  'w': 'g-foe', 'g': 'g-foe', 'r': 'g-foe', 'b': 'g-foe', 'v': 'g-foe', 'W': 'g-wraith', 'B': 'g-beast',
};

/** One map cell: terrain, loot, foe (with intent marker), or @ on top. */
function cellHtml(run, x, y) {
  const p = run.player;
  const region = here(run);
  const marked = region.foes.some((f) => f.hp > 0 && !f.hidden && f.intentTile
    && f.intentTile.x === x && f.intentTile.y === y
    && !['PROWL', 'STUNNED', 'BLINDED', 'EATING BAIT', 'ADVANCE'].includes(f.intent));
  if (x === p.x && y === p.y) return `<span class="cell g-player${marked ? ' marked' : ''}">@</span>`;
  const foe = foeAt(run, x, y);
  if (foe) return `<span class="cell ${GLYPH_CLASS[foe.glyph] || 'g-foe'}" title="${esc(foe.name)}">${foe.glyph}</span>`;
  const loot = region.loot.find((l) => l.x === x && l.y === y);
  if (loot) {
    const glyph = loot.item === 'ration' ? '!' : loot.item === 'stones' ? 'o' : GEAR[loot.item].glyph;
    const cls = loot.item === 'ration' || loot.item === 'stones' ? 'g-food' : 'g-gear';
    return `<span class="cell ${cls}">${glyph}</span>`;
  }
  const t = tileAt(run, x, y);
  return `<span class="cell ${GLYPH_CLASS[t] || 'g-ground'}${marked ? ' marked' : ''}">${esc(t)}</span>`;
}

/** The ASCII region map, readable at a glance, marked intent tiles in red. */
export function renderMap(run) {
  const rows = [];
  for (let y = 0; y < H; y += 1) {
    let row = '';
    for (let x = 0; x < W; x += 1) row += cellHtml(run, x, y);
    rows.push(`<div class="map-row">${row}</div>`);
  }
  return rows.join('');
}

/** 3x3 minimap of the nine connected regions: @ here, ! quest, ✓ visited. */
export function renderMinimap(run) {
  const cells = [];
  for (let gy = 2; gy >= 0; gy -= 1) {
    for (let gx = 0; gx < 3; gx += 1) {
      const i = gy * 3 + gx;
      const r = run.regions[i];
      const mark = i === run.region ? '@' : r.meta.n === run.quest.targetRegion ? '!' : r.visited ? '✓' : '·';
      cells.push(`<span class="mini${i === run.region ? ' mini-here' : ''}${r.meta.n === run.quest.targetRegion ? ' mini-quest' : ''}">${r.meta.n}${mark}</span>`);
    }
  }
  return `<div class="minimap">${cells.join('')}</div>`;
}

/** HP bar as ASCII blocks. */
function hpBar(run) {
  const p = run.player;
  const filled = Math.round((p.hp / p.maxHp) * 16);
  return `<span class="hp">${'█'.repeat(filled)}${'░'.repeat(16 - filled)}</span> ${p.hp}/${p.maxHp}`;
}

/** Gear pack line: what you carry and what it opens or answers. */
function gearHtml(run) {
  const p = run.player;
  if (!p.gear.length) return '<div class="gear-none">Pack: empty — gear lies in the low regions (letters on the map).</div>';
  return p.gear.map((g) => `<div class="gear-row"><b>${GEAR[g].glyph} ${GEAR[g].name}</b> — ${esc(GEAR[g].use)}</div>`).join('');
}

/** Encounter panel: the foe's telegraphed intent and every priced answer to it. */
export function renderEncounter(run) {
  const enc = encounterOptions(run);
  if (!enc) return '<div class="enc-none">No foe near. The pass is quiet — for now. Follow the clue north-east.</div>';
  const { foe, opts } = enc;
  const intent = foe.hidden
    ? `<span class="intent-hidden">intent hidden — dark caves, no lantern!</span>`
    : `<span class="intent">will ${foe.intent}${foe.intentTile ? ' red tile' : ''} (${foe.dmg} dmg)</span>`;
  const rows = opts.map((o) => `<div class="opt"><kbd>${esc(o.key)}</kbd> ${esc(o.label)}</div>`).join('');
  return `<div class="enc-head">${foe.glyph} <b>${esc(foe.name)}</b> ${foe.hp}/${foe.maxHp} HP — ${intent}</div>${rows}`;
}

/** Full HUD: seed, region, quest, true clue, HP, gear, supplies, minimap. */
export function renderHud(run) {
  const region = here(run);
  const p = run.player;
  const phase = run.phase === 'return' ? '<span class="phase-return">RETURN — pass changed!</span>'
    : run.phase === 'won' ? '<span class="phase-won">QUEST COMPLETE</span>'
    : run.phase === 'dead' ? '<span class="phase-dead">DEAD — run ended</span>' : 'OUTBOUND';
  return `
  <div class="hud-title">WHEN THE MOUNTAIN CALLS</div>
  <div class="hud-sub">seed <b>${esc(run.seed)}</b> · turn ${run.turn} · ${phase} · 9 regions · 1 quest</div>
  <div class="hud-region">Region ${region.meta.n} of 9 — ${esc(region.meta.name)}${region.gate ? ` <span class="gate">${esc(region.gate.label)}</span>` : ''}</div>
  ${renderMinimap(run)}
  <div class="quest">QUEST: ${esc(run.quest.verb)}<br><span>${esc(run.phase === 'return' || run.phase === 'won' ? run.quest.done : run.quest.objective)}</span></div>
  <div class="clue">${esc(run.clue)}</div>
  <div class="vitals">HP ${hpBar(run)} · strike ${strikeDamage(run)}${has(run, 'spear') ? ' (reach 2)' : ''}<br>
  rations ! ×${p.rations} [E eat +7 · B bait] · stones o ×${p.stones} [T stun]</div>
  <div class="gear-head">GEAR — decisions you carry</div>
  ${gearHtml(run)}
  <div class="enc-head2">ENCOUNTER — foe intent telegraphed, choose your answer</div>
  ${renderEncounter(run)}`;
}

/** Event log, newest last, under the map. */
export function renderLog(run) {
  return run.log.slice(-4).map((l) => `<div>${esc(l)}</div>`).join('');
}

/** End-of-run outcome overlay: victory or death, with the run's story in numbers. */
export function renderOutcome(run) {
  if (run.phase !== 'won' && run.phase !== 'dead') return '';
  const won = run.phase === 'won';
  const visited = run.regions.filter((r) => r.visited).length;
  return `<div class="outcome ${won ? 'outcome-won' : 'outcome-dead'}">
    <div class="outcome-title">${won ? '★ QUEST COMPLETE — HOME AGAIN ★' : '† DEATH ENDS THE RUN †'}</div>
    <div>${won
      ? `${esc(run.quest.verb)} done, and back through the changed pass: storm rockfalls, spreading ice, hungrier foes.`
      : `The mountain keeps another @. ${esc(run.quest.verb)} unfinished.`}</div>
    <div class="outcome-stats">seed ${esc(run.seed)} · ${run.turn} turns · ${visited}/9 regions seen · ${run.kills} foes felled/driven · HP ${run.player.hp}/${run.player.maxHp} · gear: ${run.player.gear.map((g) => GEAR[g].name).join(', ') || 'none'}</div>
    <div><kbd>R</kbd> retry this seed &nbsp; <kbd>N</kbd> new seed</div>
  </div>`;
}

/** Legend of map glyphs, so the map reads at a glance. */
export function renderLegend() {
  const items = [['@', 'you'], ['>', 'exit'], ['<', 'home'], ['Ω/§/B', 'quest'], ['w g r b v W', 'foes'],
    ['=', 'icefall (crampons)'], ['%', 'chasm (rope)'], ['+', 'high ground'], ['"', 'brush hide'], ['R', 'rockfall']];
  return items.map(([g, l]) => `<span><b>${esc(g)}</b> ${l}</span>`).join(' · ');
}

export { TERRAIN, regionXY };
