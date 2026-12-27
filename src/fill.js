// Fills in the 3x3 block around one key. Control Deck has no way for a plugin to add keys, so this adds them to its
// saved layout. That only works while it's closed, so fill-in.js closes it, adds the keys and opens it again.
const { execFile, spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const TILE = 'com.soalverse.deckpet.tile';
const NEEDS_ROOM = 'This key becomes the middle of the pet, so it needs a key on every side. Move it to the middle row, away from the left and right edges.';

// The nine spots around a key, or null if some would fall off the deck.
function block(at, size) {
  if (!at || !Number.isInteger(at.column) || !Number.isInteger(at.row)) return null;
  if (at.column < 1 || at.row < 1 || at.column > size.columns - 2 || at.row > size.rows - 2) return null;
  return [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => `${at.column + x},${at.row + y}`));
}

// What the options should offer for this key: nothing, a reason it can't be done, or how many keys are missing.
function offer(at, tiles, size) {
  const spots = block(at, size);
  const placed = [...tiles].map((tile) => `${tile?.column},${tile?.row}`);
  if (placed.length >= 9) return null;
  if (!spots) return { reason: NEEDS_ROOM };
  if (placed.some((spot) => !spots.includes(spot))) return { reason: 'Some other Deck Pet (3x3) keys are too far from this one. Remove them, or click the key in the middle of the pet.' };
  return { missing: 9 - placed.length };
}

const newId = () => [8, 4, 4, 4, 12].map((n) => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[crypto.randomInt(36)]).join('')).join('-');

// The layout with the block filled in, or the number of keys that are in the way.
function fillLayout(layout, mark, size) {
  const [spot, middle] = Object.entries(layout.Actions || {}).find(([, key]) => key?.UUID === TILE && key.Settings?.fill === mark) || [];
  if (!middle) return { lost: true };
  const [column, row] = spot.split(',').map(Number);
  const spots = block({ column, row }, size);
  if (!spots) return { lost: true };
  const busy = spots.filter((at) => layout.Actions[at] && layout.Actions[at].UUID !== TILE).length;
  if (busy) return { busy };
  const Actions = { ...layout.Actions };
  for (const at of spots) if (!Actions[at]) Actions[at] = { ...middle, ActionID: newId(), Settings: {} };
  Actions[spot] = { ...middle, Settings: {} };
  return { layout: { ...layout, Actions } };
}

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

// The saved page with the marked key on it.
function findLayout(folder, mark) {
  for (const entry of fs.readdirSync(folder, { recursive: true })) {
    if (path.basename(entry) !== 'manifest.json') continue;
    const file = path.join(folder, entry);
    try { if (Object.values(read(file).Actions || {}).some((key) => key?.Settings?.fill === mark)) return file; } catch {}
  }
  return null;
}

// The deck software this plugin runs in. It has to be the one that owns the Node we're running on.
function deckApp() {
  if (process.env.DECKPET_APP) return Promise.resolve(JSON.parse(process.env.DECKPET_APP));
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; (Get-Process -Id ${process.ppid}).Path`], { windowsHide: true, timeout: 10000 }, (error, out) => {
      const file = error ? '' : out.trim();
      const owns = file && process.execPath.toLowerCase().startsWith(`${path.dirname(file).toLowerCase()}${path.sep}`);
      resolve(owns ? { pid: process.ppid, file } : null);
    });
  });
}

// Checks everything first. Resolves to a reason if nothing was done, or null once Control Deck is about to close.
async function fillAround(mark, size, backup) {
  const folder = process.env.DECKPET_LAYOUTS || path.join(__dirname, '..', '..', '..', 'profiles');
  let file = null;
  for (let tries = 0; !file && tries < 20; tries++) { // until Control Deck has saved the mark
    await new Promise((resolve) => setTimeout(resolve, 250));
    try { file = findLayout(folder, mark); } catch {}
  }
  const app = file && await deckApp();
  if (!app) return "Control Deck's layout couldn't be read, so nothing was changed. You can still drag the keys on one by one.";
  const { busy, lost } = fillLayout(read(file), mark, size);
  if (busy) return `${busy === 1 ? '1 of the keys around this one is' : `${busy} of the keys around this one are`} in use. Move ${busy === 1 ? 'it' : 'them'} first, then try again. Nothing was changed.`;
  if (lost) return NEEDS_ROOM;
  spawn(process.execPath, [path.join(__dirname, 'fill-in.js'), JSON.stringify({ file, mark, size, backup, app })], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  return null;
}

module.exports = { offer, fillLayout, findLayout, fillAround, read, TILE };
