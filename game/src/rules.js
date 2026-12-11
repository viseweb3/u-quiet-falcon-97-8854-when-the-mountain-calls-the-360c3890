// rules.js — turn rules: telegraphed foe intents, gear-priced verbs, quest, changed return, death.
import { generatePass, neighbour, spawnFoe, W, H, inBounds } from './world.js';
import { GEAR, FOES } from './data.js';
import { makeRng, randInt } from './rng.js';

const idx = (x, y) => y * W + x;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Start a run: one @ adventurer, seeded pass, starting kit, quest + true clue. */
export function createRun(seed) {
  const pass = generatePass(seed);
  const run = {
    ...pass, region: 0, turn: 0, phase: 'out', // out -> return -> won | dead
    player: { x: 3, y: Math.floor(H / 2), hp: 24, maxHp: 24, gear: [], rations: 2, stones: 3, braced: false },
    log: [], kills: 0, flareCooldown: 0, salt: 0, rng: makeRng(`run:${seed}`),
  };
  run.regions[0].visited = true;
  say(run, `Seed ${run.seed}. ${run.quest.verb}.`);
  say(run, run.clue);
  say(run, 'Arrows/WASD move (bump = strike). Every foe telegraphs its intent — answer it your way.');
  planIntents(run);
  return run;
}

/** Append to the event log shown under the map. */
export function say(run, text) { run.log.push(text); if (run.log.length > 60) run.log.shift(); }

/** Current region object. */
export const here = (run) => run.regions[run.region];

/** Terrain glyph at a tile in the current region. */
export const tileAt = (run, x, y) => (inBounds(x, y) ? here(run).grid[idx(x, y)] : '#');

/** Foe standing at a tile, if any. */
export const foeAt = (run, x, y) => here(run).foes.find((f) => f.x === x && f.y === y && f.hp > 0);

/** Does the player carry a piece of gear? */
export const has = (run, gear) => run.player.gear.includes(gear);

/** Strike damage right now: base + weapon + high ground. Gear prices the fight. */
export function strikeDamage(run) {
  let dmg = 3;
  if (has(run, 'sword')) dmg += 2;
  if (tileAt(run, run.player.x, run.player.y) === '+') dmg += 1;
  return dmg;
}

/** Can the player step onto this tile (gates check the gear you carry)? */
export function passable(run, x, y) {
  const t = tileAt(run, x, y);
  if ('#^R'.includes(t)) return false;
  if (t === '=') return has(run, 'crampons');
  if (t === '%') return has(run, 'rope');
  if (t === '&') return false;
  return true;
}

/** Why a tile refuses you, naming the gear that opens it. */
export function gateRefusal(run, x, y) {
  const t = tileAt(run, x, y);
  if (t === '=') return 'Icefall wall. Without CRAMPONS your boots skate off — find them in the low regions.';
  if (t === '%') return 'Chasm. Without ROPE & PITONS there is no crossing — find them before Region 6.';
  return null;
}

/**
 * Telegraph: every foe declares its next intent and the tile it will hit,
 * so an ordinary encounter is a choice, not a dice roll.
 */
export function planIntents(run) {
  const p = run.player;
  const dark = run.region === 6 && !has(run, 'lantern');
  for (const foe of here(run).foes) {
    if (foe.hp <= 0) continue;
    const base = FOES[foe.kind];
    foe.intent = base.intent;
    foe.intentTile = { x: p.x, y: p.y };
    foe.hidden = dark;
    if (foe.kind === 'bandit' && foe.x !== p.x && foe.y !== p.y) foe.intent = 'ADVANCE';
    if (dist(foe, p) > 7) { foe.intent = 'PROWL'; foe.intentTile = null; }
    if (foe.stunned > 0) foe.intent = 'STUNNED';
    if (foe.blind > 0) foe.intent = 'BLINDED';
    if (foe.baited) foe.intent = 'EATING BAIT';
  }
}

/** Nearest living foe within range, for the encounter panel and thrown stones. */
export function nearestFoe(run, range = 7) {
  let best = null;
  for (const foe of here(run).foes) {
    if (foe.hp <= 0) continue;
    const d = dist(foe, run.player);
    if (d <= range && (!best || d < dist(best, run.player))) best = foe;
  }
  return best;
}

/**
 * The encounter panel's priced options: what each verb would do right now,
 * given this foe's telegraphed intent, your gear and the ground you stand on.
 */
export function encounterOptions(run) {
  const foe = nearestFoe(run);
  if (!foe) return null;
  const p = run.player;
  const dmg = strikeDamage(run);
  const reach = has(run, 'spear') ? 2 : 1;
  const incoming = foe.intentTile && foe.intentTile.x === p.x && foe.intentTile.y === p.y
    && !['PROWL', 'STUNNED', 'BLINDED', 'EATING BAIT', 'ADVANCE'].includes(foe.intent)
    ? Math.max(0, foe.dmg - (has(run, 'shield') && foe.intent === 'LUNGE' ? 1 : 0)
      - (tileAt(run, p.x, p.y) === 'T' ? 1 : 0)) : 0;
  const opts = [];
  opts.push({ key: 'move', label: `Step off red tile — ${foe.intent} misses (0 dmg)` });
  if (dist(foe, p) <= reach) {
    opts.push({ key: 'F', label: `Strike ${dmg} dmg${has(run, 'sword') ? ' (sword)' : ''}${tileAt(run, p.x, p.y) === '+' ? ' (+1 high)' : ''} — ${foe.hp <= dmg ? `${foe.name} falls, no ${foe.intent}` : `left at ${foe.hp - dmg} HP, still ${foe.intent}s`}` });
    opts.push({ key: 'G', label: `Shove ${has(run, 'rope') ? '2 tiles (rope)' : '1 tile'} — hazard tiles add dmg; breaks ${foe.intent}` });
  }
  if (p.stones > 0) opts.push({ key: 'T', label: `Throw stone (${p.stones}) — stuns, cancels ${foe.intent}, no HP cost` });
  if (p.rations > 0 && ['wolf', 'goat', 'beast', 'bat'].includes(foe.kind)) {
    opts.push({ key: 'B', label: `Bait ration (${p.rations}) — it eats instead of ${foe.intent}; slip past` });
  }
  if (has(run, 'lantern') && run.flareCooldown === 0) opts.push({ key: '1', label: 'Lantern flare — blinds all foes here 2 turns' });
  if (has(run, 'salt') && foe.kind === 'wraith') opts.push({ key: '2', label: 'Throw salt — wraith recoils 4 dmg and loses its DRAIN' });
  opts.push({ key: '.', label: `Brace — take ${has(run, 'shield') ? 0 : Math.ceil(incoming / 2)} of ${incoming} dmg${has(run, 'shield') ? ' (shield blocks all)' : ''}, hold ground` });
  return { foe, incoming, opts };
}

/** Move / bump-strike one keyboard turn. Crossing an exit enters the next region. */
export function movePlayer(run, dx, dy) {
  if (run.phase === 'won' || run.phase === 'dead') return;
  const p = run.player;
  const nx = p.x + dx; const ny = p.y + dy;
  const foe = foeAt(run, nx, ny);
  if (foe) { strike(run, foe); return endTurn(run); }
  const refusal = gateRefusal(run, nx, ny);
  if (refusal && !passable(run, nx, ny)) { say(run, refusal); return; }
  if (!passable(run, nx, ny)) { say(run, 'Rock. The pass says no.'); return; }
  p.x = nx; p.y = ny;
  // Ice slides you one extra tile without crampons — gear changes movement itself.
  if (tileAt(run, p.x, p.y) === '*' && !has(run, 'crampons') && passable(run, p.x + dx, p.y + dy) && !foeAt(run, p.x + dx, p.y + dy)) {
    p.x += dx; p.y += dy; say(run, 'Ice! You slide a tile — crampons would bite here.');
  }
  if (tileAt(run, p.x, p.y) === '>') return crossExit(run, dx, dy);
  pickup(run);
  objectiveCheck(run);
  endTurn(run);
}

/** Cross an exit gap into the connected neighbouring region. */
function crossExit(run, dx, dy) {
  const from = run.region;
  const to = neighbour(from, dx, -dy); // screen north is pass north
  if (to < 0) return;
  run.region = to;
  const region = here(run);
  region.visited = true;
  const p = run.player;
  // Enter at the opposite exit, then step inward to free ground.
  const entry = dx === 1 ? region.exits.west : dx === -1 ? region.exits.east
    : dy === -1 ? region.exits.south : region.exits.north;
  p.x = entry.x; p.y = entry.y;
  for (let r = 1; r < 6 && !passable(run, p.x, p.y) || foeAt(run, p.x, p.y); r += 1) {
    const cand = [[entry.x + dx * r, entry.y + dy * r], [entry.x + dy * r, entry.y + dx * r], [entry.x - dy * r, entry.y - dx * r]];
    const free = cand.find(([x, y]) => passable(run, x, y) && !foeAt(run, x, y) && tileAt(run, x, y) !== '>');
    if (free) { [p.x, p.y] = free; break; }
  }
  if (tileAt(run, p.x, p.y) === '>') { p.x += dx; p.y += dy; }
  say(run, `Region ${region.meta.n} of 9 — ${region.meta.name}. ${region.gate ? region.gate.label + '.' : ''}`);
  if (run.phase === 'return') say(run, 'The storm has changed this region: rockfalls, hungrier foes.');
  pickup(run);
  planIntents(run);
}

/** Pick up whatever lies under @: gear goes to the pack, rations and stones stack. */
function pickup(run) {
  const region = here(run); const p = run.player;
  const i = region.loot.findIndex((l) => l.x === p.x && l.y === p.y);
  if (i < 0) return;
  const { item } = region.loot.splice(i, 1)[0];
  if (item === 'ration') { p.rations += 1; say(run, `Picked up a ration (${p.rations}). [H] eat +7 HP, [B] bait a beast.`); }
  else if (item === 'stones') { p.stones += 2; say(run, `Picked up throwing stones (${p.stones}). [T] stun a foe.`); }
  else if (!has(run, item)) {
    p.gear.push(item);
    say(run, `GEAR: ${GEAR[item].name} ${GEAR[item].glyph} — ${GEAR[item].use}`);
  }
}

/** Strike a foe (bump or [F]); the Beast flees wounded instead of dying. */
export function strike(run, foe) {
  const dmg = strikeDamage(run);
  foe.hp -= dmg;
  say(run, `You strike the ${foe.name} for ${dmg}. (${Math.max(0, foe.hp)}/${foe.maxHp} HP)`);
  foeDown(run, foe);
}

/** Resolve a foe at 0 HP — or the Beast driven out, which completes its quest. */
function foeDown(run, foe) {
  if (foe.kind === 'beast' && foe.hp <= 5 && run.phase === 'out') {
    foe.hp = 0; run.kills += 1;
    say(run, 'Wounded, the Hollow Beast crashes away out of the pass — DRIVEN OUT, not slain.');
    completeObjective(run);
    return;
  }
  if (foe.hp > 0) return;
  run.kills += 1;
  say(run, `The ${foe.name} falls.`);
  if (run.rng() < 0.4) here(run).loot.push({ item: run.rng() < 0.5 ? 'ration' : 'stones', x: foe.x, y: foe.y });
}

/** Standing on the objective: relic taken, curse broken with salt/iron, home reached. */
function objectiveCheck(run) {
  const p = run.player; const t = tileAt(run, p.x, p.y);
  if (run.phase === 'out' && t === 'Ω') {
    here(run).grid[idx(p.x, p.y)] = '.';
    say(run, 'You lift the Sun Relic Ω. It is heavier than it looks.');
    completeObjective(run);
  }
  if (run.phase === 'out' && t === '§') {
    if (has(run, 'salt') || has(run, 'sword')) {
      here(run).grid[idx(p.x, p.y)] = '.';
      say(run, `You break the curse-stone § with ${has(run, 'salt') ? 'salt' : 'iron'}.`);
      completeObjective(run);
    } else say(run, 'The curse-stone § shrugs off bare hands — salt or iron breaks it (see the clue).');
  }
  if (run.phase === 'return' && run.region === 0 && t === '<') {
    run.phase = 'won';
    say(run, 'Home. The trailhead, the pines, your own footprints — and the pass changed behind you.');
  }
}

/**
 * Objective done: the pass changes for the way back — storm rockfalls block
 * old trails, ice spreads, hungrier foes prowl every region.
 */
export function completeObjective(run) {
  if (run.phase !== 'out') return;
  run.phase = 'return';
  say(run, run.quest.done);
  say(run, 'THE PASS HAS CHANGED: storm rockfalls (R), spreading ice, storm-wolves. Return to Region 1 (<).');
  const rng = makeRng(`storm:${run.seed}`);
  for (const region of run.regions) {
    for (let i = 0; i < 7; i += 1) {
      const x = randInt(rng, 2, W - 3); const y = randInt(rng, 2, H - 3);
      const t = region.grid[idx(x, y)];
      if (t === '.' || t === ',') region.grid[idx(x, y)] = rng() < 0.6 ? 'R' : '*';
    }
    for (const foe of region.foes) if (foe.hp > 0) { foe.dmg += 1; foe.hp += 2; foe.maxHp += 2; }
    if (region.index !== run.region) spawnFoe(rng, region, 'wolf');
  }
}

/** Player verbs beyond movement: throw, bait, shove, brace, flare, salt, eat. */
export function useVerb(run, verb) {
  if (run.phase === 'won' || run.phase === 'dead') return;
  const p = run.player;
  const foe = nearestFoe(run, verb === 'F' && has(run, 'spear') ? 2 : 7);
  if (verb === 'F') {
    const reach = has(run, 'spear') ? 2 : 1;
    if (foe && dist(foe, p) <= reach) { strike(run, foe); return endTurn(run); }
    say(run, `Nothing within ${reach} tile${reach > 1 ? 's (spear reach)' : ''} to strike.`); return;
  }
  if (verb === 'T') {
    if (!foe || p.stones <= 0) { say(run, p.stones <= 0 ? 'No stones left.' : 'No foe in throwing range.'); return; }
    p.stones -= 1; foe.stunned = 2; foe.hp -= 1;
    say(run, `Stone cracks the ${foe.name} — STUNNED, its ${foe.intent} cancelled. (${p.stones} stones left)`);
    foeDown(run, foe); return endTurn(run);
  }
  if (verb === 'B') {
    if (!foe || p.rations <= 0) { say(run, 'No ration to bait with, or no beast near.'); return; }
    p.rations -= 1; foe.baited = true;
    say(run, `You toss a ration. The ${foe.name} turns to eat — slip past it now.`);
    return endTurn(run);
  }
  if (verb === 'G') {
    const adj = here(run).foes.find((f) => f.hp > 0 && dist(f, p) === 1);
    if (!adj) { say(run, 'No foe beside you to shove.'); return; }
    const dx = Math.sign(adj.x - p.x); const dy = Math.sign(adj.y - p.y);
    const steps = has(run, 'rope') ? 2 : 1;
    for (let s = 0; s < steps; s += 1) {
      const nx = adj.x + dx; const ny = adj.y + dy;
      if (!inBounds(nx, ny) || '#^'.includes(tileAt(run, nx, ny)) || foeAt(run, nx, ny)) break;
      adj.x = nx; adj.y = ny;
      const t = tileAt(run, nx, ny);
      if (t === ':') { adj.hp -= 2; say(run, `Shoved onto scree — the ${adj.name} tumbles for 2.`); }
      if (t === '&' || t === '%') { adj.hp -= 4; say(run, `Shoved into the ${t === '&' ? 'ember vent' : 'chasm edge'} — 4 dmg!`); }
    }
    adj.stunned = Math.max(adj.stunned, 1);
    say(run, `You shove the ${adj.name}${has(run, 'rope') ? ' 2 tiles (rope leverage)' : ''}; its intent breaks.`);
    foeDown(run, adj); return endTurn(run);
  }
  if (verb === '1') {
    if (!has(run, 'lantern') || run.flareCooldown > 0) { say(run, 'No lantern flare ready.'); return; }
    run.flareCooldown = 6;
    for (const f of here(run).foes) if (f.hp > 0) f.blind = 2;
    say(run, 'Lantern flare! Every foe here is BLINDED for 2 turns.');
    return endTurn(run);
  }
  if (verb === '2') {
    if (!has(run, 'salt') || !foe) { say(run, 'No salt, or no foe to salt.'); return; }
    foe.hp -= foe.kind === 'wraith' ? 4 : 1; foe.stunned = 2;
    say(run, `Salt in its face — the ${foe.name} recoils, intent broken.`);
    foeDown(run, foe); return endTurn(run);
  }
  if (verb === 'H') {
    if (p.rations <= 0 || p.hp >= p.maxHp) { say(run, 'No ration, or already full.'); return; }
    p.rations -= 1; p.hp = Math.min(p.maxHp, p.hp + 7);
    say(run, `You eat a ration. HP ${p.hp}/${p.maxHp}.`);
    return endTurn(run);
  }
  if (verb === '.') { p.braced = true; say(run, has(run, 'shield') ? 'You brace behind the hide shield.' : 'You brace for the blow.'); return endTurn(run); }
}

/** End of the player's turn: telegraphed intents resolve, then new intents are declared. */
export function endTurn(run) {
  if (run.phase === 'won' || run.phase === 'dead') return;
  run.turn += 1;
  if (run.flareCooldown > 0) run.flareCooldown -= 1;
  const p = run.player;
  for (const foe of here(run).foes) {
    if (foe.hp <= 0) continue;
    if (foe.stunned > 0) { foe.stunned -= 1; continue; }
    if (foe.blind > 0) { foe.blind -= 1; continue; }
    if (foe.baited) { foe.baited = false; continue; }
    const d = dist(foe, p);
    const hitsTile = foe.intentTile && foe.intentTile.x === p.x && foe.intentTile.y === p.y;
    if (['LUNGE', 'SWOOP', 'MAUL', 'DRAIN', 'HEADBUTT'].includes(foe.intent) && hitsTile && d <= 2) {
      let dmg = foe.dmg;
      if (tileAt(run, p.x, p.y) === 'T') dmg -= 1;
      if (has(run, 'shield') && foe.intent === 'LUNGE') dmg -= 1;
      if (p.braced) dmg = has(run, 'shield') ? 0 : Math.ceil(dmg / 2);
      dmg = Math.max(0, dmg);
      p.hp -= dmg;
      say(run, `The ${foe.name} ${foe.intent}S — ${dmg} dmg${p.braced ? ' (braced)' : ''}. HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
      if (foe.intent === 'HEADBUTT' && dmg > 0) {
        const kx = p.x + Math.sign(p.x - foe.x); const ky = p.y + Math.sign(p.y - foe.y);
        if (passable(run, kx, ky) && !foeAt(run, kx, ky)) { p.x = kx; p.y = ky; say(run, 'Knocked back a tile!'); }
      }
    } else if (foe.intent === 'SHOOT' && hitsTile && (foe.x === p.x || foe.y === p.y)) {
      let dmg = p.braced ? Math.ceil(foe.dmg / 2) : foe.dmg;
      if (tileAt(run, p.x, p.y) === 'T') dmg -= 1;
      p.hp -= Math.max(0, dmg);
      say(run, `The toll bandit SHOOTS — ${Math.max(0, dmg)} dmg. HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
    } else if (foe.intent === 'STEAL' && d <= 2) {
      if (has(run, 'cloak')) say(run, 'The raven grabs at your mist cloak and gets nothing.');
      else if (p.rations > 0) { p.rations -= 1; say(run, 'The thief raven STEALS a ration!'); }
      else if (p.stones > 0) { p.stones -= 1; say(run, 'The thief raven STEALS a stone!'); }
    } else if (d > 1 && d <= 8 && tileAt(run, p.x, p.y) !== '"') {
      // Prowl/advance one step toward @ (brush hides you: foes lose the trail).
      const dx = Math.sign(p.x - foe.x); const dy = Math.sign(p.y - foe.y);
      const tries = Math.abs(p.x - foe.x) > Math.abs(p.y - foe.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = foe.x + mx; const ny = foe.y + my;
        if (inBounds(nx, ny) && !'#^=%&<>'.includes(tileAt(run, nx, ny)) && !foeAt(run, nx, ny) && !(nx === p.x && ny === p.y)) {
          foe.x = nx; foe.y = ny; break;
        }
      }
    }
    if (p.hp <= 0) {
      p.hp = 0; run.phase = 'dead';
      say(run, `Death ends the run — the ${foe.name} got you in ${here(run).meta.name}, turn ${run.turn}.`);
      return;
    }
  }
  p.braced = false;
  planIntents(run);
}
