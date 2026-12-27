// The pet's needs, all 0-100. He gets grumpy when neglected but never dies.
const PER_HOUR = { food: -8, fun: -6, energy: -5, clean: -4 };
const SLEEP_ENERGY_PER_HOUR = 25;
const FLOOR = 5;
const clamp = (n) => Math.max(FLOOR, Math.min(100, n));

const newPet = (now) => ({ food: 80, fun: 80, energy: 80, clean: 90, asleep: false, xp: 0, best: 0, updated: now });

function advance(pet, now) {
  const hours = Math.max(0, now - pet.updated) / 3600000;
  const next = { ...pet, updated: now };
  for (const [need, rate] of Object.entries(PER_HOUR)) {
    next[need] = clamp(pet[need] + hours * (need === 'energy' && pet.asleep ? SLEEP_ENERGY_PER_HOUR : rate));
  }
  return next;
}

// Time away: a sleeping pet keeps resting, and nothing else changes.
const restUntil = (pet, now) => ({ ...pet, energy: pet.asleep ? advance(pet, now).energy : pet.energy, updated: now });

const isNight = (date) => date.getHours() >= 22 || date.getHours() < 7;

function mood(pet) {
  if (pet.asleep) return 'asleep';
  if (Math.min(pet.food, pet.fun, pet.energy, pet.clean) < 25) return 'sad';
  return (pet.food + pet.fun + pet.energy + pet.clean) / 4 > 65 ? 'happy' : 'okay';
}

const EFFECTS = {
  feed: { food: 25 },
  treat: { food: 8, fun: 12, clean: -4 },
  game: { energy: -10, food: -4 }, // the fun comes from the game score
  catnip: { fun: 15, energy: -5 },
  pet: { fun: 10 },
  wash: { clean: 100 },
};

// Level 10 takes a year of daily care. XP is capped per day, so it can't be rushed:
// levels 1-9 cost 1+2+...+9 = 45 steps, and 45 steps of 244 XP at 30 XP a day is 366 days.
// Levels are never lost, and a missed day only means it takes a day longer.
const DAILY_XP = 30;
const LEVEL_STEP = 244;
const xpForNext = (level) => level * LEVEL_STEP;
const dayOf = (time) => new Date(time).toLocaleDateString('en-CA');
const xpToday = (pet) => (pet.xpDay === dayOf(pet.updated) ? pet.xpToday : 0);
const fullDay = (pet) => xpToday(pet) >= DAILY_XP;
function gainXp(pet, amount) {
  const gained = Math.min(amount, DAILY_XP - xpToday(pet));
  return { ...pet, xp: (pet.xp || 0) + gained, xpToday: xpToday(pet) + gained, xpDay: dayOf(pet.updated) };
}
function levelInfo(xp = 0) {
  let level = 1;
  let into = xp;
  while (into >= xpForNext(level)) { into -= xpForNext(level); level++; }
  return { level, progress: into / xpForNext(level) };
}
// Care counts for more when it was needed, but always counts a little.
function earnedXp(before, after, action) {
  if (action === 'pet') return 2;
  const need = { feed: 'food', treat: 'food', wash: 'clean' }[action];
  return need ? Math.max(2, Math.round((after[need] - before[need]) / 3)) : 0;
}

// What he asks for when you talk to him: the button for his lowest need, or love if all is well.
function wants(pet) {
  if (pet.asleep) return 'dream';
  const needs = [['feed', pet.food], ['wash', pet.clean], ['nap', pet.energy], ['game', pet.fun]].sort((a, b) => a[1] - b[1]);
  const [button, value] = needs[0];
  return value < 75 ? button : 'love';
}

// What a single-key Simba should get when pressed: whatever he needs most.
function mostNeeded(pet) {
  if (pet.asleep || pet.energy < 25) return 'nap';
  const [need, value] = [['food', pet.food], ['clean', pet.clean]].sort((a, b) => a[1] - b[1])[0];
  return value < 75 ? { food: 'feed', clean: 'wash' }[need] : 'pet';
}

// He eats ten times in a row before refusing. A short break or doing anything else resets it.
const MEALS_IN_A_ROW = 10;
const MEAL_BREAK_MS = 2 * 60000;

// Returns the updated pet and the reaction to animate.
function act(before, action) {
  const eating = action === 'feed' || action === 'treat';
  const recent = before.updated - (before.lastMeal || 0) < MEAL_BREAK_MS ? before.meals || 0 : 0;
  if (eating && recent >= MEALS_IN_A_ROW) return { pet: { ...before, asleep: false }, reaction: 'full' };
  const pet = eating ? { ...before, meals: recent + 1, lastMeal: before.updated } : { ...before, meals: 0 };
  if (action === 'nap') return { pet: { ...pet, asleep: !pet.asleep }, reaction: pet.asleep ? 'wake' : 'nap' };
  if (action === 'game' && pet.energy < 15) return { pet, reaction: 'tired' };
  const next = { ...pet, asleep: false };
  for (const [need, amount] of Object.entries(EFFECTS[action] || {})) next[need] = clamp(next[need] + amount);
  return { pet: gainXp(next, earnedXp(pet, next, action)), reaction: action };
}

// A finished game cheers him up, more so for a good score.
const finishGame = (pet, score) => gainXp({ ...pet, fun: clamp(pet.fun + Math.min(40, 5 + score * 2)), best: Math.max(pet.best || 0, score) }, score);

module.exports = { newPet, advance, restUntil, act, finishGame, levelInfo, xpToday, fullDay, DAILY_XP, wants, mostNeeded, mood, isNight };
