// The catching game: food falls down three lanes, one per column of keys. Catch it, dodge the water.
const HEIGHT = 104;
const CATCH_FROM = 58; // item is level with the pet's head
const CATCH_TO = 84;
const LIVES = 3;
const MISSES_COUNT_FROM = 30; // from this score on, missing food matters
const MISSES = 3; // this many in a row cost a life, however high the score
const FIRE_FROM = 100;

// score: [how fast things fall, seconds between them, how much of it is water]. In between, it changes smoothly,
// apart from the sudden step up at 60.
const LEVELS = [
  [0, [27, 1.7, 0.15]],
  [10, [37, 1.35, 0.22]],
  [30, [56, 1, 0.3]],
  [59, [76, 0.78, 0.34]],
  [60, [96, 0.64, 0.36]],
  [100, [110, 0.57, 0.4]],
  [150, [142, 0.44, 0.45]],
  [220, [172, 0.35, 0.5]],
];
function difficulty(score) {
  const next = LEVELS.findIndex(([from]) => from > score);
  if (next < 0) return LEVELS[LEVELS.length - 1][1];
  const [[from, low], [to, high]] = [LEVELS[next - 1], LEVELS[next]];
  return low.map((n, i) => n + (high[i] - n) * (score - from) / (to - from));
}

const newGame = () => ({ lane: 1, score: 0, lives: LIVES, missed: 0, items: [], untilNext: 0.4, over: false, mood: null, moodLeft: 0 });
const onFire = (game) => game.score >= FIRE_FROM;
const missesCount = (game) => game.score >= MISSES_COUNT_FROM;

const move = (game, by) => (game.over ? game : { ...game, lane: Math.max(0, Math.min(2, game.lane + by)) });

function step(game, seconds, random = Math.random) {
  if (game.over) return game;
  const next = { ...game, untilNext: game.untilNext - seconds, moodLeft: Math.max(0, game.moodLeft - seconds) };
  if (!next.moodLeft) next.mood = null;
  const feel = (mood) => { next.mood = mood; next.moodLeft = 0.6; };
  next.items = [];
  const [speed] = difficulty(game.score);
  for (const item of game.items) {
    const y = item.y + speed * seconds;
    if (item.lane === next.lane && y >= CATCH_FROM && item.y <= CATCH_TO) { // it can't slip past between two pictures
      if (item.kind === 'water') { next.lives--; feel('wet'); } else { next.score++; next.missed = 0; feel('yum'); }
    } else if (y < HEIGHT) next.items.push({ ...item, y });
    else if (item.kind !== 'water' && missesCount(next) && ++next.missed >= MISSES) { next.missed = 0; next.lives--; feel('missed'); }
  }
  if (next.untilNext <= 0) {
    const [, gap, water] = difficulty(next.score);
    next.items.push({ lane: Math.floor(random() * 3), y: -16, kind: random() < water ? 'water' : 'fish' });
    next.untilNext = gap;
  }
  if (next.lives <= 0) { next.lives = 0; next.over = true; }
  return next;
}

module.exports = { newGame, step, move, difficulty, onFire, missesCount, LIVES, MISSES };
