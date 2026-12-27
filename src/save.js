const fs = require('node:fs');

const BACKUP_EVERY_MS = 60 * 60000;
const lastBackup = new Map(); // save file -> when its backup was last written

// Written in full and flushed to disk before replacing the old file, so a crash or
// power cut leaves either the old save or the new one.
function writeSafely(file, text) {
  const temp = `${file}.tmp`;
  const handle = fs.openSync(temp, 'w');
  try { fs.writeSync(handle, text); fs.fsyncSync(handle); } finally { fs.closeSync(handle); }
  fs.renameSync(temp, file);
}

function read(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    const { food, updated, xp = 0 } = saved; // the earliest saves had no xp
    return [food, updated, xp].every(Number.isFinite) ? saved : null;
  } catch { return null; }
}

// The save, or its backup if the save is missing or damaged. A damaged save is kept aside.
function loadSave(file) {
  const saved = read(file);
  if (saved) return saved;
  try { if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.damaged`); } catch {}
  return read(`${file}.bak`);
}

// Keeps a dated copy of a pet that is about to be replaced. Throws if it can't.
function keepCopy(file, pet, now = Date.now()) {
  const copy = `${file.replace(/\.json$/, '')}-replaced-${now}.json`;
  writeSafely(copy, JSON.stringify(pet));
  return copy;
}

function writeSave(file, pet, now = Date.now(), backupNow = false) {
  const text = JSON.stringify(pet);
  try { writeSafely(file, text); } catch {} // tried again at the next save, within a minute
  if (!backupNow && now - (lastBackup.get(file) || 0) < BACKUP_EVERY_MS) return;
  try { writeSafely(`${file}.bak`, text); lastBackup.set(file, now); } catch {}
}

module.exports = { loadSave, writeSave, keepCopy };
