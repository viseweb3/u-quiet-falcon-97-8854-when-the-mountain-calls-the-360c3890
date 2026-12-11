// world.js — seeded generation of the nine-region pass, its gates, gear and true clue.
import { makeRng, randInt, pick, shuffled } from './rng.js';
import { REGIONS, QUESTS, GEAR, FOES } from './data.js';

export const W = 30;
export const H = 17;

/** Region index (0-8) to its 3x3 pass coordinates; region 1 is south-west. */
export function regionXY(index) { return { x: index % 3, y: Math.floor(index / 3) }; }

/** Neighbouring region index in a compass direction, or -1 at the edge of the pass. */
export function neighbour(index, dx, dy) {
  const { x, y } = regionXY(index);
  const nx = x + dx; const ny = y + dy;
  if (nx < 0 || ny < 0 || nx > 2 || ny > 2) return -1;
  return ny * 3 + nx;
}

const idx = (x, y) => y * W + x;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

/** Carve an L-shaped trail so exits, centre and objective always connect. */
function carve(grid, x0, y0, x1, y1, ground) {
  let x = x0; let y = y0;
  while (x !== x1) { grid[idx(x, y)] = ground; x += Math.sign(x1 - x); }
  while (y !== y1) { grid[idx(x, y)] = ground; y += Math.sign(y1 - y); }
  grid[idx(x, y)] = ground;
}

/** Generate one region: terrain, exits to connected neighbours, foes, loot, gate. */
function generateRegion(rng, index, quest) {
  const meta = REGIONS[index];
  const grid = new Array(W * H).fill(meta.ground);
  // Border: rock, with an exit gap on each side that has a neighbouring region.
  for (let x = 0; x < W; x += 1) { grid[idx(x, 0)] = '#'; grid[idx(x, H - 1)] = '#'; }
  for (let y = 0; y < H; y += 1) { grid[idx(0, y)] = '#'; grid[idx(W - 1, y)] = '#'; }
  const exits = {};
  const midX = Math.floor(W / 2); const midY = Math.floor(H / 2);
  // The cliff between Mist Hollow (4) and Ember Caves (7) is sealed: the caves
  // are entered from the Summit Shrine above, so gear truly gates the high pass.
  const sealedNorth = index === 3; const sealedSouth = index === 6;
  if (neighbour(index, 0, 1) >= 0 && !sealedNorth) { grid[idx(midX, 0)] = '>'; exits.north = { x: midX, y: 0 }; }
  if (neighbour(index, 0, -1) >= 0 && !sealedSouth) { grid[idx(midX, H - 1)] = '>'; exits.south = { x: midX, y: H - 1 }; }
  if (neighbour(index, 1, 0) >= 0) { grid[idx(W - 1, midY)] = '>'; exits.east = { x: W - 1, y: midY }; }
  if (neighbour(index, -1, 0) >= 0) { grid[idx(0, midY)] = '>'; exits.west = { x: 0, y: midY }; }
  // Scatter the region's character.
  const scatter = {
    0: [['T', 26], ['"', 10], ['#', 6]], 1: [[':', 40], ['#', 14], ['+', 6]],
    2: [['^', 16], ['+', 10], ['#', 10]], 3: [['~', 18], ['"', 16], ['T', 8]],
    4: [['*', 60], ['^', 10], ['#', 8]], 5: [['#', 12], ['+', 6], ['T', 5]],
    6: [['&', 10], ['#', 20]], 7: [['+', 14], ['*', 14], ['^', 8]],
    8: [['T', 10], ['"', 8], ['#', 10], ['+', 5]],
  }[index];
  for (const [glyph, count] of scatter) {
    for (let i = 0; i < count; i += 1) {
      const x = randInt(rng, 1, W - 2); const y = randInt(rng, 1, H - 2);
      if (grid[idx(x, y)] === meta.ground) grid[idx(x, y)] = glyph;
    }
  }
  // Carve trails centre<->every exit so the nine regions truly connect.
  for (const e of Object.values(exits)) carve(grid, midX, midY, e.x, e.y, meta.ground === '*' ? '*' : '.');
  carve(grid, 2, midY, W - 3, midY, meta.ground === '*' ? '*' : '.');
  for (const e of Object.values(exits)) grid[idx(e.x, e.y)] = '>'; // carving must not erase exits
  const region = { index, meta, grid, exits, foes: [], loot: [], visited: false };
  // Gear gates: an icefall wall splits Region 5, a chasm splits Region 6.
  if (index === 4) {
    for (let y = 1; y < H - 1; y += 1) grid[idx(20, y)] = '=';
    for (let x = 1; x < W - 1; x += 1) grid[idx(x, 5)] = '='; // L-shape seals north+east exits
    region.gate = { glyph: '=', gear: 'crampons', label: 'icefall — needs CRAMPONS' };
  }
  if (index === 5) {
    for (let y = 1; y < H - 1; y += 1) grid[idx(15, y)] = '%';
    grid[idx(15, midY)] = '%';
    region.gate = { glyph: '%', gear: 'rope', label: 'chasm — needs ROPE' };
  }
  if (index === 6) region.gate = { glyph: '&', gear: 'lantern', label: 'dark — LANTERN reveals intents' };
  // Home trailhead and the quest objective.
  if (index === 0) { grid[idx(2, midY)] = '<'; region.home = { x: 2, y: midY }; }
  if (meta.n === quest.targetRegion && quest.id !== 'beast') {
    grid[idx(W - 4, 3)] = quest.glyph;
    carve(grid, midX, midY, W - 4, 4, '.');
    grid[idx(W - 4, 3)] = quest.glyph;
    region.objective = { x: W - 4, y: 3 };
  }
  return region;
}

/** Place a foe of a kind on free ground in a region. */
export function spawnFoe(rng, region, kind, near) {
  const base = FOES[kind];
  for (let tries = 0; tries < 80; tries += 1) {
    const x = near ? near.x + randInt(rng, -4, 4) : randInt(rng, 3, W - 4);
    const y = near ? near.y + randInt(rng, -3, 3) : randInt(rng, 2, H - 3);
    if (!inBounds(x, y)) continue;
    const t = region.grid[idx(x, y)];
    if ('#^=%&<>'.includes(t)) continue;
    if (region.foes.some((f) => f.x === x && f.y === y)) continue;
    const foe = { kind, glyph: base.glyph, name: base.name, x, y, hp: base.hp, maxHp: base.hp,
      dmg: base.dmg, intent: null, intentTile: null, stunned: 0, blind: 0, baited: false };
    region.foes.push(foe);
    return foe;
  }
  return null;
}

/** Drop a gear / ration / stone pickup on free ground in a region. */
function dropLoot(rng, region, item) {
  for (let tries = 0; tries < 80; tries += 1) {
    const x = randInt(rng, 2, W - 3); const y = randInt(rng, 2, H - 3);
    const t = region.grid[idx(x, y)];
    if ('#^=%&<>Ω§'.includes(t)) continue;
    if (region.loot.some((l) => l.x === x && l.y === y)) continue;
    region.loot.push({ item, x, y });
    return;
  }
}

/**
 * Build the whole seeded pass: quest, true clue, nine regions, gear placed
 * before the gate that needs it, and ordinary foes in every region.
 */
export function generatePass(seed) {
  const rng = makeRng(`mountain:${seed}`);
  const quest = QUESTS[pick(rng, ['relic', 'curse', 'beast'])];
  const regions = REGIONS.map((_, i) => generateRegion(rng, i, quest));
  // Gear before its gate: crampons early, rope before the chasm, lantern before the caves.
  const early = shuffled(rng, [0, 1, 2, 3]);
  dropLoot(rng, regions[early[0]], 'crampons');
  dropLoot(rng, regions[early[1]], pick(rng, ['sword', 'spear']));
  dropLoot(rng, regions[early[2]], 'rope');
  dropLoot(rng, regions[3], 'lantern');
  dropLoot(rng, regions[early[3]], pick(rng, ['shield', 'cloak']));
  dropLoot(rng, regions[randInt(rng, 4, 6)], 'salt');
  dropLoot(rng, regions[randInt(rng, 1, 5)], pick(rng, ['sword', 'spear', 'shield']));
  for (const r of regions) {
    dropLoot(rng, r, 'ration');
    if (r.index % 2 === 0) dropLoot(rng, r, 'stones');
  }
  // Ordinary foes everywhere past the trailhead; the Beast holds Region 9.
  for (const r of regions) {
    if (r.index === 0) { spawnFoe(rng, r, 'wolf', { x: 22, y: 4 }); continue; }
    const count = r.index >= 6 ? 3 : 2;
    for (let i = 0; i < count; i += 1) spawnFoe(rng, r, r.meta.foe);
    if (r.index === 4 || r.index === 7) spawnFoe(rng, r, 'wraith');
  }
  if (quest.id === 'beast') {
    const beast = spawnFoe(rng, regions[8], 'beast', { x: W - 6, y: 4 });
    if (beast) regions[8].objective = { x: beast.x, y: beast.y };
  }
  // The clue is always true: direction, region, and the gear that gets you past.
  const target = REGIONS[quest.targetRegion - 1];
  const gearHint = quest.id === 'curse'
    ? 'Salt/iron breaks it; crampons cross icefall R5.'
    : 'Crampons: icefall R5. Rope: chasm R6. Gear lies low.';
  const clue = `TRUE CLUE: ${target.name} R${quest.targetRegion}/9, NE. ${gearHint}`;
  return { seed: String(seed), quest, clue, regions, rngState: rng };
}

export { GEAR };
