// shots.js — screenshot scenes (?shot=cover|start|gate|end): real runs staged through the real rules.
import { createRun, movePlayer, useVerb, planIntents, completeObjective, say } from './rules.js';
import { W, H } from './world.js';

/** Walk @ to a tile in the current region along clear ground (staging helper). */
function walkTo(run, tx, ty) {
  for (let guard = 0; guard < 200 && (run.player.x !== tx || run.player.y !== ty); guard += 1) {
    const dx = Math.sign(tx - run.player.x); const dy = Math.sign(ty - run.player.y);
    const before = `${run.player.x},${run.player.y},${run.region}`;
    if (dx) movePlayer(run, dx, 0);
    if (`${run.player.x},${run.player.y},${run.region}` === before && dy) movePlayer(run, 0, dy);
    if (`${run.player.x},${run.player.y},${run.region}` === before) break;
    if (run.phase === 'dead') break;
  }
}

/** Grant gear the honest way for staging: as if picked up in the low regions. */
function carry(run, ...gear) {
  for (const g of gear) if (!run.player.gear.includes(g)) run.player.gear.push(g);
}

/** Teleport-stage into a region for a screenshot scene (render/rules stay real). */
function enterRegion(run, index, x, y) {
  run.region = index;
  run.regions[index].visited = true;
  run.player.x = x; run.player.y = y;
  planIntents(run);
}

/**
 * Stage a named screenshot scene and return the run to render.
 * cover: mid-pass encounter, intent telegraphed, priced options, full HUD.
 * start: Region 1, quest + true clue fresh. gate: chasm + rope gear decision.
 * end: quest complete at home, changed pass behind, outcome shown.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'start') {
    walkTo(run, 9, Math.floor(H / 2) - 2);
    say(run, 'The cairn repeats the clue. Gear in the low regions opens the high pass.');
    planIntents(run);
    return run;
  }
  if (name === 'gate') {
    carry(run, 'crampons', 'rope', 'lantern', 'spear');
    run.player.rations = 3; run.player.stones = 4;
    enterRegion(run, 5, 12, Math.floor(H / 2));
    // Step onto the chasm itself: rope makes the crossing real.
    walkTo(run, 15, Math.floor(H / 2));
    say(run, 'On the rope over the chasm (Region 6): without ROPE & PITONS this tile refuses you.');
    planIntents(run);
    return run;
  }
  if (name === 'end') {
    carry(run, 'crampons', 'rope', 'lantern', 'sword', 'shield');
    run.regions.forEach((r) => { r.visited = true; });
    run.region = 8; run.turn = 148; run.kills = 7;
    completeObjective(run); // storm changes every region
    enterRegion(run, 0, 2, Math.floor(H / 2)); // home tile <
    run.phase = 'won';
    say(run, 'Home through the changed pass. The mountain called; you answered.');
    planIntents(run);
    return run;
  }
  // cover (default): Region 5 icefall, geared, a wolf's lunge telegraphed on @.
  carry(run, 'crampons', 'sword', 'shield', 'lantern');
  run.player.rations = 3; run.player.stones = 4; run.player.hp = 19;
  run.regions[0].visited = run.regions[1].visited = run.regions[3].visited = true;
  enterRegion(run, 4, 17, Math.floor(H / 2));
  // Bring the region's wolf next to @ so its LUNGE intent marks the player tile.
  const wolf = run.regions[4].foes.find((f) => f.kind === 'wolf') || run.regions[4].foes[0];
  if (wolf) { wolf.x = run.player.x + 1; wolf.y = run.player.y; wolf.hp = 6; wolf.maxHp = 6; }
  run.turn = 63;
  say(run, 'Region 5 of 9 — Icefall Gate. Crampons bite; the wolf has declared its lunge.');
  planIntents(run);
  return run;
}

export { W, H, useVerb };
