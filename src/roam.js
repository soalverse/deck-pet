// Roam mode: where Simba is at each step (8 steps a second). He sits, wanders between
// keys, peeks in from both sides, then comes back. x, y and k place his 48x48 drawing.
const BIG = { x: 0, y: 4, k: 160 / 48 };
const SMALL = 1.5;
// Resting spots keep him fully on screen with his face on a single key.
const COLUMNS = [-12, 44, 90];
const ROWS = [2, 50, 89];
const SIT = 48;
const GROW = 6;
const WALK = 12;
const REST = 20;
const LEGS = 6;
const LEAVE = 10;
const PEEK = 33;
const ROUND = SIT + GROW + LEGS * (WALK + REST) + LEAVE + PEEK * 2 + LEAVE + GROW;

const mix = (a, b, t) => a + (b - a) * t;
const spot = ([column, row]) => ({ x: COLUMNS[column], y: ROWS[row], k: SMALL });
const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), k: mix(a.k, b.k, t) });

// A different wander each round: start in the middle, never rest twice in a row on one key.
function route(round) {
  let seed = round * 7919 + 17;
  const random = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const stops = [[1, 1]];
  while (stops.length < LEGS) {
    const next = [random(3), random(3)];
    const last = stops[stops.length - 1];
    if (next[0] !== last[0] || next[1] !== last[1]) stops.push(next);
  }
  return [...stops, [0, 1]]; // ends on the left, ready to slip out
}

function roamAt(step) {
  const round = Math.floor(step / ROUND);
  let t = step % ROUND;
  if (t < SIT) return { view: 'sit', ...BIG };
  t -= SIT;
  const middle = spot([1, 1]);
  if (t < GROW) return { view: 'grow', ...between(BIG, middle, (t + 1) / GROW) };
  t -= GROW;
  if (t < LEGS * (WALK + REST)) {
    const stops = route(round);
    const leg = Math.floor(t / (WALK + REST));
    const into = t % (WALK + REST);
    const [from, to] = [spot(stops[leg]), spot(stops[leg + 1])];
    return into < WALK ? { view: 'walk', moving: true, ...between(from, to, (into + 1) / WALK) } : { view: 'walk', ...to };
  }
  t -= LEGS * (WALK + REST);
  if (t < LEAVE) return { view: 'leave', moving: true, ...between(spot([0, 1]), { x: -76, y: ROWS[1], k: SMALL }, (t + 1) / LEAVE) };
  t -= LEAVE;
  if (t < PEEK * 2) {
    const into = t % PEEK;
    // hidden, slide in, hold, slide out
    const out = into < 8 ? 0 : into < 13 ? (into - 7) / 5 : into < 29 ? 1 : (PEEK - into - 1) / 4;
    return { view: 'peek', side: t < PEEK ? 'left' : 'right', out };
  }
  t -= PEEK * 2;
  if (t < LEAVE) return { view: 'leave', moving: true, ...between({ x: 164, y: ROWS[1], k: SMALL }, middle, (t + 1) / LEAVE) };
  t -= LEAVE;
  return { view: 'grow', ...between(middle, BIG, (t + 1) / GROW) };
}

module.exports = { roamAt, ROUND };
