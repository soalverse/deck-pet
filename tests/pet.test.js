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
const { drawSimba } = require('../src/simba');
const { Canvas } = require('../src/canvas');

test('roaming Simba is never cut off, except when slipping out to play peekaboo', () => {
  const pad = 100;
  for (let step = 0; step < ROUND * 3; step++) {
    const at = roamAt(step);
    if (at.view === 'peek' || at.view === 'leave') continue;
    const c = new Canvas(160 + pad * 2, 160 + pad * 2);
    const hop = at.moving && step % 2 ? 3 : 0;
    drawSimba(c, Math.round(at.x) + pad, Math.round(at.y) - hop + pad, at.k, at.k < 2 ? 1 : 2, { eyes: 'open', mouth: 'smile', tail: 2 });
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
  writeSave(file, pet);
  assert.deepEqual(loadSave(file), pet);
  for (const damage of ['', '{"food":', '\0'.repeat(300), '{"food":50,"updated":1,"xp":null}']) {
    fs.writeFileSync(file, damage);
    assert.equal(loadSave(file).xp, 5000);
  }
  assert.ok(fs.existsSync(file + '.damaged'));
  fs.unlinkSync(file);
  assert.equal(loadSave(file).xp, 5000);
  fs.rmSync(dir, { recursive: true });
});

const { toFile, fromFile } = require('../src/transfer');

test('an exported pet comes back the same, and bad files are refused', () => {
  const now = 1e12;
  const pet = { ...newPet(now - 1000), xp: 5000, best: 45, food: 33.5, xpDay: '2026-12-26', xpToday: 30, asleep: true };
  assert.deepEqual(fromFile(toFile(pet), now), pet);
  assert.deepEqual(fromFile(JSON.stringify(pet), now), pet);
  assert.equal(fromFile(toFile({ ...pet, updated: now * 2 }), now).updated, now);
  assert.equal(fromFile(toFile({ ...pet, food: 9999 }), now).food, 100);
  assert.equal('extra' in fromFile(toFile({ ...pet, extra: 1 }), now), false);
  for (const bad of ['', 'hello', 'null', '[]', '{}', '{"type":"deck-pet"}', toFile(pet).slice(0, 60), toFile({ ...pet, xp: -5 }), toFile({ ...pet, xp: 'lots' })]) assert.equal(fromFile(bad, now), null);
});
