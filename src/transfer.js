// Moving the pets between computers, as one small file.
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { newPet, levelInfo } = require('./pet');
const { openSave, nameOf } = require('./pets');

const NEEDS = ['food', 'fun', 'energy', 'clean'];
const whole = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

const toFile = ({ current, pets }) => JSON.stringify({ type: 'deck-pet', version: 2, current, pets }, null, 2);

function cleanPet(from, now) {
  if (![...NEEDS, 'updated'].every((key) => Number.isFinite(from[key]))) return null;
  if (from.xp !== undefined && !(Number.isFinite(from.xp) && from.xp >= 0)) return null;
  const pet = { ...newPet(now), asleep: from.asleep === true, xp: whole(from.xp), best: whole(from.best) };
  for (const key of NEEDS) pet[key] = Math.max(5, Math.min(100, from[key]));
  pet.updated = Math.min(now, Math.max(0, from.updated)); // a clock set ahead must not stop time
  if (typeof from.xpDay === 'string' && from.xpDay.length <= 10) Object.assign(pet, { xpDay: from.xpDay, xpToday: whole(from.xpToday) });
  return pet;
}

// The pets in a file's text, or null if it isn't an export. Also accepts a plain save file,
// and exports from before there were several pets.
function fromFile(text, now) {
  try {
    const data = JSON.parse(String(text).replace(/^\uFEFF/, ''));
    const home = openSave(data.type === 'deck-pet' && data.version === 1 ? data.pet : data);
    const pets = Object.entries(home.pets).map(([id, pet]) => [id, /^[a-z]{1,20}$/.test(id) ? cleanPet(pet, now) : null]);
    return pets.length <= 50 && pets.every(([, pet]) => pet) ? { current: home.current, pets: Object.fromEntries(pets) } : null;
  } catch { return null; }
}

const describe = ({ pets }, only = Object.keys(pets)) => only.filter((id) => pets[id])
  .map((id) => ({ id, name: nameOf(id), level: levelInfo(pets[id].xp || 0).level, xp: pets[id].xp || 0, best: pets[id].best || 0 }));

// Windows knows where the Desktop really is; OneDrive often moves it.
function desktop() {
  if (process.env.DECKPET_EXPORT_DIR) return Promise.resolve(process.env.DECKPET_EXPORT_DIR);
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Environment]::GetFolderPath("Desktop")'], { windowsHide: true, timeout: 10000 }, (error, out) => {
      const found = error ? '' : out.trim();
      resolve(found && fs.existsSync(found) ? found : os.homedir());
    });
  });
}

// Never overwrites an earlier export.
async function exportPets(home) {
  const folder = await desktop();
  const [first, second] = describe(home);
  const name = second ? 'my-deck-pets' : `${first.name.toLowerCase()}-level-${first.level}`;
  for (let i = 1; i < 1000; i++) {
    const file = path.join(folder, `${name}${i > 1 ? `-${i}` : ''}.deckpet`);
    try { fs.writeFileSync(file, toFile(home), { flag: 'wx' }); return file; } catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
  throw new Error('too many exports');
}

module.exports = { toFile, fromFile, describe, exportPets };
