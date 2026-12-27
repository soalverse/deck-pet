const test = require('node:test');
const assert = require('node:assert');
const { newPet, advance, act, mood } = require('../src/pet');
const { assignSlots } = require('../src/layout');
const HOUR = 3600000;

test('needs fall over time but never hit zero', () => {
  assert.equal(advance(newPet(0), HOUR).food, 72);
  assert.equal(advance(newPet(0), 1000 * HOUR).food, 5);
});
test('sleeping restores energy', () => {
  assert.equal(advance({ ...newPet(0), energy: 20, asleep: true }, 2 * HOUR).energy, 70);
});
test('care changes needs and mood', () => {
  const hungry = { ...newPet(0), food: 10 };
  assert.equal(mood(hungry), 'sad');
  assert.equal(act(hungry, 'feed').pet.food, 35);
  assert.equal(act(hungry, 'nap').pet.asleep, true);
});
test('keys find their spot in the middle nine', () => {
  const tiles = new Map();
  for (let row = 0; row < 3; row++) for (let column = 1; column < 4; column++) tiles.set(`${column},${row}`, { column, row });
  const slots = assignSlots(tiles);
  assert.equal(slots.get('1,2'), 0); // top left: rows count up from the bottom
  assert.equal(slots.get('2,1'), 4);
  assert.equal(slots.get('3,0'), 8);
});

const { newGame, step, move } = require('../src/game');
const falling = (kind) => ({ ...newGame(), untilNext: 99, items: [{ lane: 1, y: 57, kind }] });

test('catching fish scores and water costs a life', () => {
  assert.equal(step(falling('fish'), 0.1).score, 1);
  assert.equal(step(falling('water'), 0.1).lives, 2);
});
test('other lanes are safe and Simba stays on screen', () => {
  assert.equal(step(move(falling('water'), -1), 0.1).lives, 3);
  assert.equal(move(move(newGame(), 1), 1).lane, 2);
});
test('the game ends after three soakings', () => {
  assert.equal(step({ ...falling('water'), lives: 1 }, 0.1).over, true);
});

const { levelInfo, mostNeeded, finishGame } = require('../src/pet');

test('food always works when he is not stuffed; needed care earns more XP and starting a game earns none', () => {
  const hungry = { ...newPet(0), food: 40 };
  assert.equal(act(hungry, 'feed').pet.xp, 8);
  assert.equal(act({ ...hungry, food: 100 }, 'feed').pet.xp, 2);
  assert.equal(act({ ...hungry, food: 100 }, 'feed').reaction, 'feed');
  assert.equal(act(hungry, 'pet').pet.xp, 2);
  assert.equal(act(hungry, 'game').pet.xp, 0);
  assert.equal(finishGame(hungry, 12).xp, 12);
});
test('level 10 takes a year of full days', () => {
  let pet = newPet(new Date(2027, 0, 1, 12).getTime());
  let days = 0;
  while (levelInfo(pet.xp).level < 10) {
    for (let n = 0; n < 50; n++) pet = act(pet, 'pet').pet; // far more petting than counts
    days++;
    pet = { ...pet, updated: new Date(2027, 0, 1 + days, 12).getTime() };
  }
  assert.equal(days, 366);
});
test('XP is capped each day and starts again the next', () => {
  let pet = finishGame(newPet(new Date(2027, 0, 1, 12).getTime()), 500);
  assert.equal(pet.xp, 30);
  assert.equal(act(pet, 'pet').pet.xp, 30);
  pet = { ...pet, updated: new Date(2027, 0, 2, 12).getTime() };
  assert.equal(act(pet, 'pet').pet.xp, 32);
  assert.equal(levelInfo(undefined).level, 1);
});
test('a single key is Simba, and pressing him gives what he needs', () => {
  assert.equal(assignSlots(new Map([['a', { column: 4, row: 2 }]])).get('a'), 4);
  assert.equal(mostNeeded({ ...newPet(0), food: 30 }), 'feed');
  assert.equal(mostNeeded({ ...newPet(0), clean: 30 }), 'wash');
  assert.equal(mostNeeded(newPet(0)), 'pet');
});

const { roamAt, ROUND } = require('../src/roam');
const { drawPet } = require('../src/draw-pet');
const { PETS } = require('../src/pets');
const { Canvas } = require('../src/canvas');

for (const { id, name } of PETS) test(`roaming ${name} is never cut off, except when slipping out to play peekaboo`, () => {
  const pad = 100;
  for (let step = 0; step < ROUND * 3; step++) {
    const at = roamAt(step);
    if (at.view === 'peek' || at.view === 'leave') continue;
    const c = new Canvas(160 + pad * 2, 160 + pad * 2);
    const hop = at.moving && step % 2 ? 3 : 0;
    drawPet(id, c, Math.round(at.x) + pad, Math.round(at.y) - hop + pad, at.k, at.k < 2 ? 1 : 2, { eyes: 'open', mouth: 'smile', tail: 2 });
    c.px.forEach((p, i) => {
      const [x, y] = [(i % c.w) - pad, Math.floor(i / c.w) - pad];
      if (p && (x < 0 || y < 0 || x >= 160 || y >= 160)) assert.fail(`step ${step} (${at.view}) drew outside at ${x},${y}`);
    });
  }
});

test('he eats ten times in a row, then refuses until a break or something else', () => {
  let pet = newPet(1e12);
  for (let i = 0; i < 10; i++) {
    const result = act(pet, i % 2 ? 'treat' : 'feed');
    assert.notEqual(result.reaction, 'full');
    pet = result.pet;
  }
  assert.equal(act(pet, 'feed').reaction, 'full');
  assert.equal(act(pet, 'treat').pet.xp, pet.xp);
  assert.equal(act(act(pet, 'pet').pet, 'feed').reaction, 'feed');
  assert.equal(act({ ...pet, updated: pet.updated + 3 * 60000 }, 'feed').reaction, 'feed');
});

const { wants } = require('../src/pet');

test('he asks for his lowest need, or love when all is well', () => {
  const fine = { ...newPet(0), food: 90, fun: 90, energy: 90, clean: 90 };
  assert.equal(wants(fine), 'love');
  assert.equal(wants({ ...fine, food: 40, clean: 60 }), 'feed');
  assert.equal(wants({ ...fine, clean: 40 }), 'wash');
  assert.equal(wants({ ...fine, energy: 40 }), 'nap');
  assert.equal(wants({ ...fine, fun: 40 }), 'game');
  assert.equal(wants({ ...fine, asleep: true }), 'dream');
});

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadSave, writeSave } = require('../src/save');

test('progress is kept, and a damaged or missing save falls back to the backup', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deckpet-'));
  const file = path.join(dir, 'pet.json');
  const pet = { ...newPet(1000), xp: 5000 };
  assert.equal(loadSave(file), null);
  const home = { current: 'cat', pets: { cat: pet } };
  writeSave(file, home);
  assert.deepEqual(loadSave(file), home);
  fs.writeFileSync(file, JSON.stringify(pet)); // a save from before there were several pets
  assert.deepEqual(loadSave(file), home);
  for (const damage of ['', '{"food":', '\0'.repeat(300), '{"food":50,"updated":1,"xp":null}']) {
    fs.writeFileSync(file, damage);
    assert.equal(loadSave(file).pets.cat.xp, 5000);
  }
  assert.ok(fs.existsSync(file + '.damaged'));
  fs.unlinkSync(file);
  assert.equal(loadSave(file).pets.cat.xp, 5000);
  fs.rmSync(dir, { recursive: true });
});

const { toFile, fromFile } = require('../src/transfer');

test('exported pets come back the same, and bad files are refused', () => {
  const now = 1e12;
  const pet = { ...newPet(now - 1000), xp: 5000, best: 45, food: 33.5, xpDay: '2026-12-26', xpToday: 30, asleep: true };
  const home = (cat) => ({ current: 'cat', pets: { cat } });
  const two = { current: 'dog', pets: { cat: pet, dog: { ...pet, xp: 7 } } };
  assert.deepEqual(fromFile(toFile(two), now), two);
  assert.deepEqual(fromFile(JSON.stringify(pet), now), home(pet));
  assert.deepEqual(fromFile(JSON.stringify({ type: 'deck-pet', version: 1, pet }), now), home(pet)); // exported by 0.2.0
  assert.equal(fromFile(toFile(home({ ...pet, updated: now * 2 })), now).pets.cat.updated, now);
  assert.equal(fromFile(toFile(home({ ...pet, food: 9999 })), now).pets.cat.food, 100);
  assert.equal('extra' in fromFile(toFile(home({ ...pet, extra: 1 })), now).pets.cat, false);
  for (const bad of ['', 'hello', 'null', '[]', '{}', '{"type":"deck-pet"}', toFile(home(pet)).slice(0, 60), toFile(home({ ...pet, xp: -5 })), toFile(home({ ...pet, xp: 'lots' })), toFile({ current: 'dog', pets: { cat: pet } }), toFile({ current: 'cat', pets: { cat: pet, '../x': pet } })]) assert.equal(fromFile(bad, now), null);
});

const { moveIn, onlyPet, switchTo, nextPet, firstFree, openSave } = require('../src/pets');

test('each pet keeps its own level, and pets that are away are paused', () => {
  const hour = 3600000;
  let home = moveIn({ current: 'cat', pets: { cat: { ...newPet(0), xp: 5000 } } }, 0);
  home = switchTo(home, 'dog', hour);
  assert.equal(home.pets.dog.xp, 0);
  assert.equal(home.pets.cat.food, 72); // one hungry hour before he was paused
  home.pets.dog = { ...home.pets.dog, xp: 9 };
  home = moveIn(home, 200 * hour); // a restart while the cat is away
  home = switchTo({ ...home, current: 'dog' }, 'cat', 200 * hour);
  assert.equal(home.pets.cat.food, 72);
  assert.equal(home.pets.cat.xp, 5000);
  assert.equal(home.pets.dog.xp, 9);
  assert.equal(advance(home.pets.cat, 201 * hour).food, 64);
  const list = [{ id: 'cat' }, { id: 'dog' }, { id: 'turtle' }];
  assert.deepEqual(['cat', 'dog', 'turtle'].map((id) => nextPet(id, list)), ['dog', 'turtle', 'cat']);
});

test('every pet that is out gets hungry, even while the computer is off; paused ones do not', () => {
  const hour = 3600000;
  const pets = Object.fromEntries(PETS.map(({ id }, i) => [id, { ...newPet(0), xp: i * 100 }]));
  const saved = openSave(JSON.parse(JSON.stringify({ current: 'cat', pets, out: ['dog', 'bunny'] })));
  const later = moveIn(saved, 5 * hour).pets;
  assert.deepStrictEqual([later.cat.food, later.dog.food, later.bunny.food, later.turtle.food], [80, 40, 40, 80]);
  assert.deepStrictEqual(PETS.map(({ id }) => later[id].xp), [0, 100, 200, 300]);
  assert.strictEqual(moveIn({ ...saved, out: ['dragon', 'fish'] }, hour).pets.dog.food, 80); // pets from a newer version are ignored
  const swapped = switchTo({ ...saved, pets }, 'dog', 5 * hour); // Cleo was already out on her own key
  assert.strictEqual(swapped.pets.dog.food, 40);
});

test('a new one-key pet is one that is not out yet', () => {
  assert.strictEqual(firstFree(['cat']), 'dog');
  assert.strictEqual(firstFree(['cat', 'dog', 'turtle']), 'bunny');
  assert.strictEqual(firstFree(PETS.map(({ id }) => id)), 'cat');
});

test('one pet can be exported by itself, and a paused one is not starving when it arrives', () => {
  const now = 1e12;
  const away = { ...newPet(now - 9e8), xp: 700 };
  const saved = { current: 'cat', out: ['cat'], pets: { cat: { ...newPet(now), xp: 50 }, dog: away } };
  const file = fromFile(toFile(onlyPet(saved, 'dog', now)), now);
  assert.deepStrictEqual(Object.keys(file.pets), ['dog']);
  assert.deepStrictEqual([file.current, file.pets.dog.xp, moveIn(file, now).pets.dog.food], ['dog', 700, 80]);
});

test('a sleeping pet keeps resting while another is out, and nothing else changes', () => {
  const hour = 3600000;
  const cat = { ...newPet(0), energy: 40, asleep: true, xp: 44 };
  const out = switchTo({ current: 'cat', pets: { cat } }, 'dog', hour); // an hour asleep on the deck, then two away
  const back = switchTo(out, 'cat', 3 * hour).pets.cat;
  assert.deepStrictEqual([back.energy, back.food, back.fun, back.clean, back.xp, back.asleep], [100, 72, 74, 86, 44, true]);
  const awake = switchTo(switchTo({ current: 'cat', pets: { cat: { ...cat, asleep: false } } }, 'dog', 0), 'cat', 3 * hour).pets.cat;
  assert.strictEqual(awake.energy, 40);
  assert.strictEqual(switchTo(out, 'cat', hour - 1000).pets.cat.energy, 65); // a clock set back takes nothing away
});

const { difficulty, onFire } = require('../src/game');

test('the game starts easy and gets harder all the way up', () => {
  let last = difficulty(0);
  assert.ok(last[0] < 34 && last[1] > 1.5); // gentler than it used to be
  for (let score = 1; score <= 220; score++) {
    const now = difficulty(score);
    assert.ok(now[0] > last[0] && now[1] < last[1] && now[2] > last[2], `at ${score}`);
    last = now;
  }
  assert.deepEqual(difficulty(5000), last); // and then it holds
  const rise = (score) => difficulty(score)[0] - difficulty(score - 1)[0];
  assert.ok(rise(60) > 15 && [30, 59, 61, 100, 150].every((score) => rise(score) < 2)); // the step up at 60
});
test('three missed snacks in a row cost one life, from 30 points on and just the same past 100', () => {
  const miss = (game) => step({ ...game, untilNext: 99, items: [{ lane: 0, y: 103, kind: 'fish' }] }, 0.1);
  for (const [score, lives] of [[0, 3], [29, 3], [30, 2], [100, 2], [300, 2]]) {
    let game = { ...newGame(), score };
    game = miss(miss(game));
    assert.equal(game.lives, 3, `two misses at ${score}`);
    assert.equal(miss(game).lives, lives, `three misses at ${score}`);
  }
  let game = miss(miss({ ...newGame(), score: 150 }));
  game = step({ ...game, items: [{ lane: 1, y: 60, kind: 'fish' }] }, 0.1); // a catch starts the count again
  assert.deepEqual([game.missed, miss(miss(game)).lives], [0, 3]);
  const dodged = step({ ...newGame(), score: 150, missed: 2, untilNext: 99, items: [{ lane: 0, y: 103, kind: 'water' }] }, 0.1);
  assert.deepEqual([dodged.missed, dodged.lives], [2, 3]); // letting water go by is what you should do
});
test('nothing slips past the pet, even at top speed or when the deck is slow', () => {
  for (const wait of [0.05, 0.125, 0.3]) for (let from = -16; from < 58; from += 3) {
    let game = { ...newGame(), score: 400, untilNext: 99, items: [{ lane: 1, y: from, kind: 'fish' }] };
    while (game.items.length) game = step(game, wait);
    assert.equal(game.score, 401);
  }
});
test('the fire starts at 100, and every pet can play through it', () => {
  assert.deepEqual([99, 100, 101].map((score) => onFire({ score })), [false, true, true]);
  const { drawGame } = require('../src/draw');
  for (const { id } of PETS) for (const score of [0, 30, 99, 100, 1234]) for (const mood of [null, 'yum', 'wet', 'missed']) {
    const game = { ...newGame(), score, mood, missed: 2, items: [{ lane: 0, y: -16, kind: 'fish' }, { lane: 2, y: 90, kind: 'water' }] };
    drawGame(game, 45, 3, id); drawGame({ ...game, over: true }, 45, 3, id);
  }
});
