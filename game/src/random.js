export function createRng(seed) {
  let value = Number(seed) >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let n = Math.imul(value ^ value >>> 15, value | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
export function seedFromUrl(search = location.search) {
  const supplied = new URLSearchParams(search).get('seed');
  if (supplied !== null && /^\d+$/.test(supplied)) return Number(supplied) >>> 0;
  if (supplied !== null) return [...supplied].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) >>> 0, 7);
  return Date.now() >>> 0;
}
export function shuffle(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const pick = (items, rng) => items[Math.floor(rng() * items.length)];
