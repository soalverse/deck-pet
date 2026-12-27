// Knows whether Spotify is playing and how fast the song is. Nothing runs unless a pet is on the deck to dance.
const { spawn, execFile } = require('node:child_process');
const path = require('node:path');
const readline = require('node:readline');
const { danceTempo } = require('./dance');

const RESTART_MS = 5000;
const REST_MS = Number(process.env.DECKPET_MUSIC_REST_MS) || 60000; // flipping between pages shouldn't keep restarting it
const music = { playing: false, tempo: danceTempo() };
let child = null;
let wanted = false;
let resting = null;
let song = null;

// Spotify's own tool knows a song's speed. Older versions of Spotify don't have it; then every song gets the same speed.
function spotify(...args) {
  const [file, before] = process.env.DECKPET_CLI ? [process.execPath, [process.env.DECKPET_CLI]] : [path.join(process.env.APPDATA || '', 'Spotify', 'spotify_cli.exe'), []];
  return new Promise((resolve) => {
    execFile(file, [...before, ...args, '--format', 'json'], { windowsHide: true, timeout: 10000 }, (error, out) => {
      try { resolve(error ? null : JSON.parse(out)); } catch { resolve(null); }
    });
  });
}

async function learnTempo(mine) {
  await new Promise((resolve) => setTimeout(resolve, 400)); // the tool can be a moment behind
  const uri = (await spotify('now-playing'))?.currently_playing?.uri;
  if (mine !== song) return;
  if (/^spotify:episode:/.test(uri)) { music.playing = false; return; } // nobody dances to a podcast
  if (!/^spotify:track:[A-Za-z0-9]{10,40}$/.test(uri || '')) return;
  const fields = (await spotify('lookup', uri, '--fields', 'bpm'))?.entities?.[0]?.metadata;
  if (mine === song && Array.isArray(fields)) music.tempo = danceTempo(fields.find(({ field }) => field === 'bpm')?.value);
}

function hear(line) {
  let news;
  try { news = JSON.parse(line); } catch { return; }
  const next = news?.playing === true ? `${news.song}` : null;
  if (next === song) return;
  song = next;
  music.playing = next !== null;
  music.tempo = danceTempo();
  if (next !== null) learnTempo(next);
}

function start() {
  const [file, args] = process.env.DECKPET_MUSIC ? [process.execPath, [process.env.DECKPET_MUSIC]]
    : ['powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'music.ps1'), '-Parent', String(process.pid)]];
  const mine = spawn(file, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
  child = mine;
  let over = false;
  const ended = () => {
    if (over) return;
    over = true;
    if (child === mine) child = null;
    hear('{"playing":false}');
    if (wanted) setTimeout(() => { if (wanted && !child) start(); }, RESTART_MS);
  };
  mine.on('error', ended);
  mine.on('exit', ended);
  readline.createInterface({ input: mine.stdout }).on('line', (line) => { if (child === mine) hear(line); });
}

// Call with true while there are pets to dance, and false when there aren't. now = don't wait before stopping.
function listen(on, now) {
  if (on) {
    clearTimeout(resting);
    resting = null;
    wanted = true;
    if (!child) start();
  } else if (wanted && (now || !resting)) {
    clearTimeout(resting);
    resting = setTimeout(() => { resting = null; wanted = false; child?.kill(); }, now ? 0 : REST_MS);
  }
}

module.exports = { music, listen };
