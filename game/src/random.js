// A tiny seeded random generator (mulberry32) so a ?seed=N game always deals the same cards.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(max) {
      return Math.floor(this.next() * max);
    },
  };
}

/** Fisher–Yates shuffle of `array` in place, using the seeded generator. */
export function shuffle(array, random) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = random.int(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
