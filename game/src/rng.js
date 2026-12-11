// rng.js — deterministic seeded randomness: one seed, one pass, every time.

/** Hash any seed text/number to a 32-bit integer. */
export function hashSeed(seed) {
  const text = String(seed);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 PRNG: same seed always yields the same stream. */
export function makeRng(seed) {
  let a = hashSeed(seed);
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [lo, hi] inclusive from an rng stream. */
export function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

/** Pick one element of a list from an rng stream. */
export function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }

/** Shuffle a copy of a list from an rng stream. */
export function shuffled(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
