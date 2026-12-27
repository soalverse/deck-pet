// Fish Catch: food falls down three lanes, one per column of keys. Catch it, dodge the water.
const HEIGHT = 104;
const CATCH_FROM = 58; // item is level with Simba's head
const CATCH_TO = 84;
const LIVES = 3;

const newGame = () => ({ lane: 1, score: 0, lives: LIVES, items: [], untilNext: 0.4, over: false, mood: null, moodLeft: 0 });

const speed = (score) => Math.min(80, 34 + score * 2);
const spacing = (score) => Math.max(0.75, 1.5 - score * 0.04);

const move = (game, by) => (game.over ? game : { ...game, lane: Math.max(0, Math.min(2, game.lane + by)) });

function step(game, seconds, random = Math.random) {
  if (game.over) return game;
  const next = { ...game, untilNext: game.untilNext - seconds, moodLeft: Math.max(0, game.moodLeft - seconds) };
  if (!next.moodLeft) next.mood = null;
  next.items = [];
  for (const item of game.items) {
    const y = item.y + speed(game.score) * seconds;
    if (item.lane === next.lane && y >= CATCH_FROM && y <= CATCH_TO) {
      if (item.kind === 'water') { next.lives--; next.mood = 'wet'; } else { next.score++; next.mood = 'yum'; }
      next.moodLeft = 0.6;
    } else if (y < HEIGHT) next.items.push({ ...item, y });
  }
  if (next.untilNext <= 0) {
    next.items.push({ lane: Math.floor(random() * 3), y: -16, kind: random() < 0.32 ? 'water' : 'fish' });
    next.untilNext = spacing(next.score);
  }
  if (next.lives <= 0) next.over = true;
  return next;
}

module.exports = { newGame, step, move, LIVES };
