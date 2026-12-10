export function mulberry32(seed) {
  let s = seed | 0;
  return function() {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed) {
  const gen = mulberry32(seed);
  return {
    next() {
      return gen();
    },
    range(a, b) {
      return a + gen() * (b - a);
    },
    int(a, b) {
      const min = Math.ceil(a);
      const max = Math.floor(b);
      return Math.floor(gen() * (max - min + 1)) + min;
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      const idx = Math.floor(gen() * arr.length);
      return arr[idx];
    }
  };
}
