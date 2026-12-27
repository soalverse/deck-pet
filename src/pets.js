// Every pet has its own level and needs. Time only passes for pets that are out on the deck; the rest are paused.
// current is the pet on the 3x3 keys. out lists every pet on show, one-key pets included.
const { newPet, advance, restUntil } = require('./pet');

const PETS = [{ id: 'cat', name: 'Simba' }, { id: 'dog', name: 'Cleo' }, { id: 'bunny', name: 'Charlie' }, { id: 'turtle', name: 'Fred' }];
const isPet = (saved) => {
  const { food, updated, xp = 0 } = saved || {}; // the earliest saves had no xp
  return [food, updated, xp].every(Number.isFinite);
};

// What a save file holds, or null if it's damaged. Saves from before there were several pets are Simba's.
function openSave(data) {
  if (isPet(data)) return { current: 'cat', pets: { cat: data } };
  const pets = data && data.pets;
  if (!pets || typeof pets !== 'object' || !Object.keys(pets).length || !Object.values(pets).every(isPet) || !isPet(pets[data.current])) return null;
  return { current: data.current, pets, ...(Array.isArray(data.out) && { out: data.out }), ...(data.dance === false && { dance: false }) };
}

const isKnown = (id) => PETS.some((pet) => pet.id === id);
const onShow = ({ current, out = [current] }) => out.filter(isKnown);
// A pet carries on from where it was paused, more rested if it was asleep.
const wake = (pet, now) => restUntil({ ...newPet(now), ...pet }, now);

// Fills in whatever is missing, and lets time pass for the pets that were out.
function moveIn(home, now) {
  const pets = { ...home?.pets };
  const out = home ? onShow(home).filter((id) => pets[id]) : [];
  for (const id of out) pets[id] = advance({ ...newPet(now), ...pets[id] }, now);
  const current = isKnown(home?.current) ? home.current : PETS[0].id;
  if (!out.includes(current)) pets[current] = wake(pets[current], now);
  return { current, pets };
}

// Another pet takes the 3x3 keys. Its needs only move on if it was already out on a key of its own.
function switchTo(home, id, now) {
  const pets = { ...home.pets };
  for (const shown of onShow(home)) pets[shown] = advance(pets[shown], now);
  return { current: id, pets: { ...pets, [id]: wake(pets[id], now) } };
}

// Just one pet, to export by itself. A paused pet stays as it was, apart from any rest it got.
function onlyPet(home, id, now) {
  const pet = moveIn(home, now).pets[id];
  return { current: id, pets: { [id]: onShow(home).includes(id) ? pet : wake(pet, now) } };
}

const nextPet = (current, list = PETS) => list[(list.findIndex(({ id }) => id === current) + 1) % list.length].id;
// The pet for a new one-key pet: one that isn't out yet, if there is one.
const firstFree = (taken) => (PETS.find(({ id }) => !taken.includes(id)) || PETS[0]).id;
const nameOf = (id) => PETS.find((pet) => pet.id === id)?.name || id;

module.exports = { PETS, isKnown, openSave, wake, moveIn, onlyPet, switchTo, nextPet, firstFree, nameOf };
