const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { WebSocketServer } = require('ws');
const { danceMove, danceTempo } = require('../src/dance');
const { drawTile, drawScene } = require('../src/draw');
const { newPet } = require('../src/pet');
const { PETS } = require('../src/pets');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('songs of any speed are danced at a speed the keys can show', () => {
  assert.deepEqual([120, 174, 60, 35, '85.6'].map(danceTempo), [120, 87, 120, 70, 85.6]);
  assert.deepEqual([undefined, null, 'fast', 0, -5, NaN, Infinity, 9999].map(danceTempo), Array(8).fill(100));
});
test('a sad pet keeps its sad face and a sleeping one sleeps on', () => {
  assert.equal('eyes' in danceMove(3.2, true), false);
  const look = (more) => drawTile('pal', { id: 'cat', pet: newPet(0), mood: 'happy', reaction: null, level: 1, ...more }, 4).png().toString('hex');
  assert.equal(look({ mood: 'asleep' }), look({ mood: 'asleep', dance: 3.2 }));
  assert.notEqual(look({}), look({ dance: 3.2 }));
  assert.notEqual(look({ mood: 'sad', dance: 3.2 }), look({ dance: 3.2 }));
});
test('every pet can be drawn at every point of the dance, at every level', () => {
  for (const { id } of PETS) for (let beat = 0; beat < 17; beat += 0.37) {
    const state = { id, pet: newPet(0), mood: 'happy', reaction: null, level: 10, dance: beat };
    assert.ok(drawTile('pal', state, 3).png().length > 300);
    if (id === 'cat') for (const step of [0, 60, 200, 260]) drawScene({ ...state, roaming: true }, 3, step);
  }
});

const PLUGIN = path.join(__dirname, '..', 'com.soalverse.deckpet.sdPlugin', 'plugin', 'index.js');
async function deck(t, world, { save, env } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deckpet-'));
  const [file, saveFile] = [path.join(dir, 'world.json'), path.join(dir, 'save.json')];
  const set = (now) => { fs.writeFileSync(`${file}.t`, JSON.stringify(now)); for (let i = 0; ; i++) try { fs.renameSync(`${file}.t`, file); return; } catch (error) { if (i > 200) throw error; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); } }; // it can be locked for a moment while it's being read
  set(world);
  if (save) fs.writeFileSync(saveFile, JSON.stringify(save));
  const server = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  await new Promise((resolve) => server.on('listening', resolve));
  const d = { set, saved: () => JSON.parse(fs.readFileSync(saveFile, 'utf8')), helpers: () => (fs.existsSync(`${file}.log`) ? fs.readFileSync(`${file}.log`, 'utf8').trim().split('\n').map(Number) : []), images: [], replies: [], errors: '' };
  const ready = new Promise((resolve) => server.on('connection', (ws) => { d.ws = ws; ws.on('message', (raw) => {
    const { event, context, payload } = JSON.parse(raw);
    if (event === 'registerPlugin') resolve();
    if (event === 'setImage') d.images.push({ context, image: payload.image, at: Date.now() });
    if (event === 'sendToPropertyInspector') d.replies.push(payload);
  }); }));
  d.child = spawn(process.env.DECKPET_NODE || process.execPath, [PLUGIN, '-port', String(server.address().port), '-pluginUUID', 'x', '-registerEvent', 'registerPlugin', '-info', '{}'], { env: { ...process.env, DECKPET_SAVE: saveFile, DECKPET_WORLD: file, DECKPET_MUSIC: path.join(__dirname, 'fake-music.js'), DECKPET_CLI: path.join(__dirname, 'fake-music.js'), DECKPET_MUSIC_REST_MS: '600', ...env }, stdio: ['ignore', 'ignore', 'pipe'] });
  d.child.stderr.on('data', (text) => { d.errors += text; });
  const closed = new Promise((resolve) => d.child.on('exit', resolve));
  d.send = (event, action, context, payload = {}) => d.ws.send(JSON.stringify({ event, action: `com.soalverse.deckpet.${action}`, context, payload }));
  d.single = (id) => d.send('willAppear', 'single', id, { settings: { pet: id } });
  d.rate = async (context, ms = 2000) => { const from = Date.now(); await sleep(ms); return d.images.filter((i) => i.context === context && i.at >= from).length / (ms / 1000); };
  d.until = async (check, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (check()) return; await sleep(25); } assert.fail(`never happened: ${what} ${d.errors}`); };
  t.after(async () => { d.ws.close(); await Promise.race([closed, sleep(2000)]); d.child.kill(); server.close(); await sleep(300); fs.rmSync(dir, { recursive: true, force: true }); assert.equal(d.errors, ''); });
  await ready;
  return d;
}
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const SONG = { playing: true, uri: 'spotify:track:4iV5W9uYEdYUVa79Axb7Rh', bpm: '120.0' };
const DAY = { DECKPET_IDLE_MS: '999999999' }; // so nobody nods off when these run at night

test('pets dance while music plays and stop when it stops, and care still works', async (t) => {
  const d = await deck(t, { playing: false }, { env: DAY });
  d.single('dog');
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) d.send('willAppear', 'tile', `${column}${row}`, { coordinates: { column, row } });
  await sleep(1800);
  const still = await d.rate('dog');
  d.set(SONG); await sleep(700);
  const [one, middle] = await Promise.all([d.rate('dog'), d.rate('11')]);
  assert.ok(still < 3 && one > 5 && middle > 5, `${still} ${one} ${middle}`);
  const xp = d.saved().pets.cat.xp;
  d.send('keyDown', 'tile', '02'); // Feed, top left
  await d.until(() => d.saved().pets.cat.xp > xp, 'fed while dancing');
  d.set({ playing: false }); await sleep(1800);
  assert.ok(await d.rate('dog') < 3);
});

test('podcasts, crashes and nonsense do not upset the pets', async (t) => {
  const d = await deck(t, { ...SONG, uri: 'spotify:episode:4iV5W9uYEdYUVa79Axb7Rh' }, { env: DAY });
  d.single('cat'); await sleep(2500);
  assert.ok(await d.rate('cat') < 3, 'podcast');
  d.set({ garbage: true }); await sleep(300);
  d.set({ ...SONG, song: 2 }); await sleep(900);
  assert.ok(await d.rate('cat', 1500) > 5, 'dances after nonsense');
  d.set({ crash: true }); await sleep(500); d.set({ ...SONG, song: 3 });
  await d.until(() => d.helpers().length === 2, 'a new helper');
  await sleep(700); assert.ok(await d.rate('cat', 1500) > 5, 'dances after a crash');
  const pid = d.helpers().at(-1);
  d.send('willDisappear', 'single', 'cat');
  await d.until(() => !alive(pid), 'nothing runs without pets on the deck');
});

test('dancing can be switched off, stays off after a restart, and keeps everything else', async (t) => {
  const cat = { ...newPet(Date.now()), xp: 200, best: 12 };
  const d = await deck(t, SONG, { env: DAY, save: { current: 'cat', pets: { cat }, out: [] } });
  d.single('cat'); await d.until(() => d.helpers().length, 'listening'); await sleep(900);
  assert.ok(await d.rate('cat', 1500) > 5);
  const pid = d.helpers()[0];
  d.send('sendToPlugin', 'single', 'panel', { type: 'dance', key: 'cat', on: false });
  await d.until(() => d.replies.at(-1)?.dance === false && d.saved().dance === false && !alive(pid), 'off');
  d.send('sendToPlugin', 'single', 'panel', { type: 'dance', key: 'cat', on: 'yes' });
  await sleep(1500);
  assert.ok(await d.rate('cat', 1500) < 3);
  const after = d.saved();
  assert.deepEqual([after.pets.cat.xp, after.pets.cat.best, after.dance], [200, 12, false]);
  const again = await deck(t, SONG, { env: DAY, save: after });
  again.single('cat'); await sleep(1800);
  assert.deepEqual([again.helpers().length, again.saved().dance], [0, false]);
  again.send('sendToPlugin', 'single', 'panel', { type: 'dance', key: 'cat', on: true });
  await again.until(() => again.helpers().length === 1 && !('dance' in again.saved()), 'on again');
});

test('an older Spotify without the tempo tool still gets them dancing, and page flips do not restart anything', async (t) => {
  const d = await deck(t, SONG, { env: { ...DAY, DECKPET_CLI: path.join(os.tmpdir(), 'none.js') } });
  d.single('turtle'); await sleep(1200);
  for (let i = 0; i < 5; i++) { d.send('willDisappear', 'single', 'turtle'); await sleep(80); d.single('turtle'); await sleep(80); }
  await sleep(900);
  assert.equal(d.helpers().length, 1);
  assert.ok(await d.rate('turtle') > 5);
});

test('a force-quit leaves nothing running', async (t) => {
  const d = await deck(t, SONG, { env: DAY });
  d.single('bunny'); await d.until(() => d.helpers().length, 'listening');
  d.child.kill('SIGKILL');
  await d.until(() => !alive(d.helpers()[0]), 'helper gone');
});
