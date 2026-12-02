// Teaching implementation of the original Pioneer paper, §§2.1 / 3.3.1 / 3.4.
// Inputs below are illustrative, not empirical calibration estimates.
export const DEFAULTS = Object.freeze({pUU: .7, pDU: .35, scaleUp: 1, scaleDown: 1.4});
export function randomStream(seed = 2026) {
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function normalDraw(rng) {
  return Math.sqrt(-2 * Math.log(Math.max(Number.EPSILON, rng()))) * Math.cos(2 * Math.PI * rng());
}
export function validate(p) {
  if (![p.pUU,p.pDU].every(x => Number.isFinite(x) && x >= 0 && x <= 1)) throw new RangeError('Probabilities must be between zero and one.');
  if (![p.scaleUp,p.scaleDown].every(x => Number.isFinite(x) && x > 0 && x <= 10)) throw new RangeError('Magnitude scales must be positive and at most ten.');
}
export function step(previous, price, p, u, z) {
  validate(p);
  if (![1,-1].includes(previous) || !Number.isFinite(price) || price <= 0 || !Number.isFinite(z) || !(u >= 0 && u < 1)) throw new RangeError('Invalid state or random draw.');
  const probabilityUp = previous === 1 ? p.pUU : p.pDU;
  const direction = u < probabilityUp ? 1 : -1;
  const scale = direction === 1 ? p.scaleUp : p.scaleDown;
  const magnitude = Math.abs(.006 * scale + .004 * scale * z);
  const logReturn = direction * magnitude;
  return {previous, direction, probabilityUp, u, z, magnitude, logReturn, price: price * Math.exp(logReturn)};
}
export function simulate(p = DEFAULTS, {seed = 2026, count = 48, initial = 1, start = 100} = {}) {
  validate(p);
  if (!Number.isInteger(count) || count < 0 || count > 10000) throw new RangeError('Invalid step count.');
  const rng = randomStream(seed); const points = [{price:start,direction:initial,magnitude:0,logReturn:0}];
  for (let i=0;i<count;i++) { const u=rng(); const z=normalDraw(rng); const last=points.at(-1); points.push(step(last.direction,last.price,p,u,z)); }
  return points;
}
export function foldedDensity(x, scale) {
  if (x < 0) return 0;
  const mu=.006*scale, sigma=.004*scale, norm=1/(sigma*Math.sqrt(2*Math.PI));
  return norm*(Math.exp(-.5*((x-mu)/sigma)**2)+Math.exp(-.5*((x+mu)/sigma)**2));
}
