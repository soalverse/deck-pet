// Moving the pet between computers, as one small file.
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { newPet, levelInfo } = require('./pet');

const NEEDS = ['food', 'fun', 'energy', 'clean'];
const whole = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

const toFile = (pet) => JSON.stringify({ type: 'deck-pet', version: 1, pet }, null, 2);

// The pet in a file's text, or null if it isn't one. Also accepts a plain .deckpet.json save.
function fromFile(text, now) {
  try {
    const data = JSON.parse(String(text).replace(/^\uFEFF/, ''));
    const from = data.type === 'deck-pet' ? data.pet : data;
    if (![...NEEDS, 'updated'].every((key) => Number.isFinite(from[key]))) return null;
    if (from.xp !== undefined && !(Number.isFinite(from.xp) && from.xp >= 0)) return null;
    const pet = { ...newPet(now), asleep: from.asleep === true, xp: whole(from.xp), best: whole(from.best) };
    for (const key of NEEDS) pet[key] = Math.max(5, Math.min(100, from[key]));
    pet.updated = Math.min(now, Math.max(0, from.updated)); // a clock set ahead must not stop time
    if (typeof from.xpDay === 'string' && from.xpDay.length <= 10) Object.assign(pet, { xpDay: from.xpDay, xpToday: whole(from.xpToday) });
    return pet;
  } catch { return null; }
}

const describe = (pet) => ({ level: levelInfo(pet.xp).level, xp: pet.xp, best: pet.best || 0 });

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
async function exportPet(pet) {
  const folder = await desktop();
  const name = `simba-level-${describe(pet).level}`;
  for (let i = 1; i < 1000; i++) {
    const file = path.join(folder, `${name}${i > 1 ? `-${i}` : ''}.deckpet`);
    try { fs.writeFileSync(file, toFile(pet), { flag: 'wx' }); return file; } catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
  throw new Error('too many exports');
}

module.exports = { toFile, fromFile, describe, exportPet };
