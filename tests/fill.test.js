const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { WebSocketServer } = require('ws');
const { offer, fillLayout, TILE } = require('../src/fill');
const { assignSlots } = require('../src/layout');

const SIZE = { columns: 5, rows: 3 };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const tile = (Settings = {}) => ({ ActionID: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', Controller: '', Name: 'Deck Pet (3x3)', Settings, State: 0, States: [{ Image: 'static/icon.png' }], UUID: TILE });
const other = { ActionID: 'x', Name: 'Été 音楽', Settings: { url: 'https://example.com/?a=1&b=2' }, State: 0, UUID: 'some.other.action' };

test('the options know when the pet fits around a key', () => {
  const at = (column, row) => ({ column, row });
  assert.deepEqual([[1, 1], [2, 1], [3, 1]].map(([c, r]) => offer(at(c, r), [at(c, r)], SIZE)), Array(3).fill({ missing: 8 }));
  for (const [c, r] of [[0, 1], [4, 1], [2, 0], [2, 2], [0, 0]]) assert.ok(offer(at(c, r), [at(c, r)], SIZE).reason);
  assert.ok(offer(undefined, [undefined], SIZE).reason);
  assert.deepEqual(offer(at(2, 1), [at(2, 1), at(1, 0), at(3, 2)], SIZE), { missing: 6 });
  assert.ok(offer(at(1, 1), [at(1, 1), at(4, 1)], SIZE).reason); // another tile, outside the square
  assert.equal(offer(at(2, 1), Array(9).fill(at(2, 1)), SIZE), null);
  assert.deepEqual(offer(at(6, 2), [at(6, 2)], { columns: 8, rows: 4 }), { missing: 8 });
});

test('filling in adds eight new keys and touches nothing else', () => {
  const before = { Actions: { '2,1': tile({ fill: 'm' }), '0,0': other, '4,2': other }, Name: 'Scenes 1', Pages: { Current: 'p' }, Extra: [1, { a: null }] };
  const copy = JSON.parse(JSON.stringify(before));
  const { layout } = fillLayout(before, 'm', SIZE);
  assert.deepEqual(before, copy);
  const { Actions, ...rest } = layout;
  const { Actions: was, ...restBefore } = before;
  assert.deepEqual(rest, restBefore);
  assert.deepEqual([Actions['0,0'], Actions['4,2'], Actions['2,1'].Settings], [other, other, {}]);
  const tiles = Object.entries(Actions).filter(([, key]) => key.UUID === TILE);
  assert.equal(tiles.length, 9);
  assert.equal(new Set(tiles.map(([, key]) => key.ActionID)).size, 9);
  const slots = assignSlots(new Map(tiles.map(([at]) => [at, { column: Number(at[0]), row: Number(at[2]) }])));
  assert.equal(slots.get('2,1'), 4); // the key that was dragged is the pet
});

test('keys in the way, a lost key and odd layouts are left alone', () => {
  assert.deepEqual(fillLayout({ Actions: { '2,1': tile({ fill: 'm' }), '1,0': other, '3,2': other } }, 'm', SIZE), { busy: 2 });
  assert.deepEqual(fillLayout({ Actions: { '2,1': tile({ fill: 'm' }), '1,0': tile() } }, 'm', SIZE).layout.Actions['1,0'], tile());
  for (const odd of [{}, { Actions: {} }, { Actions: { '2,1': tile() } }, { Actions: { '2,1': null } }, { Actions: { '0,1': tile({ fill: 'm' }) } }]) assert.deepEqual(fillLayout(odd, 'm', SIZE), { lost: true });
});

const PLUGIN = path.join(__dirname, '..', 'com.soalverse.deckpet.sdPlugin', 'plugin', 'index.js');
async function deck(t, actions, { broken } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deckpet fill é '));
  const page = path.join(dir, 'profiles', 'A.sdProfile', 'profiles', 'B.sdProfile');
  fs.mkdirSync(page, { recursive: true });
  fs.writeFileSync(path.join(dir, 'profiles', 'A.sdProfile', 'manifest.json'), broken ? '{"Actions":' : JSON.stringify({ Actions: { '2,1': tile() }, Name: 'other page' }));
  const file = path.join(page, 'manifest.json');
  const original = JSON.stringify({ Actions: actions, Name: 'Scenes 1' });
  fs.writeFileSync(file, original);
  const appFile = path.join(dir, 'app.js');
  fs.copyFileSync(path.join(__dirname, 'fake-app.js'), appFile);
  const app = spawn(process.execPath, [appFile], { stdio: 'ignore' });
  const server = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  await new Promise((resolve) => server.on('listening', resolve));
  const d = { dir, file, original, app, replies: [], errors: '', layout: () => JSON.parse(fs.readFileSync(file, 'utf8')), opened: () => (fs.existsSync(`${appFile}.log`) ? fs.readFileSync(`${appFile}.log`, 'utf8').trim().split('\n').map(Number) : []) };
  const ready = new Promise((resolve) => server.on('connection', (ws) => { d.ws = ws; ws.on('message', (raw) => {
    const { event, context, payload } = JSON.parse(raw);
    if (event === 'registerPlugin') resolve();
    if (event === 'sendToPropertyInspector') d.replies.push(payload);
    if (event === 'setSettings') { const now = d.layout(); if (now.Actions[context]) { now.Actions[context].Settings = payload; fs.writeFileSync(file, JSON.stringify(now)); } } // as Control Deck does
  }); }));
  d.child = spawn(process.env.DECKPET_NODE || process.execPath, [PLUGIN, '-port', String(server.address().port), '-pluginUUID', 'x', '-registerEvent', 'registerPlugin', '-info', JSON.stringify({ devices: [{ size: SIZE }] })], { env: { ...process.env, DECKPET_SAVE: path.join(dir, 'save.json'), DECKPET_LAYOUTS: path.join(dir, 'profiles'), DECKPET_APP: JSON.stringify({ pid: app.pid, file: appFile }), DECKPET_MUSIC: path.join(__dirname, 'none.js') }, stdio: ['ignore', 'ignore', 'pipe'] });
  d.child.stderr.on('data', (text) => { d.errors += text; });
  d.ask = (type, key) => d.ws.send(JSON.stringify({ event: 'sendToPlugin', action: TILE, context: 'panel', payload: { type, key } }));
  d.until = async (check, what, ms = 12000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (check()) return; } catch {} await sleep(50); } assert.fail(`never happened: ${what} ${JSON.stringify(d.replies)} ${d.errors}`); };
  t.after(async () => { d.ws.close(); await sleep(200); d.child.kill(); server.close(); for (const pid of d.opened()) try { process.kill(pid); } catch {} await sleep(300); fs.rmSync(dir, { recursive: true, force: true }); assert.equal(d.errors, ''); });
  await ready;
  for (const [at, key] of Object.entries(actions)) if (key.UUID === TILE) d.ws.send(JSON.stringify({ event: 'willAppear', action: TILE, context: at, payload: { settings: {}, coordinates: { column: Number(at[0]), row: Number(at[2]) } } }));
  await d.until(() => d.opened().length === 1, 'the pretend app is open');
  return d;
}

test('one key becomes nine, and Control Deck is opened again, even after a double click', async (t) => {
  const d = await deck(t, { '2,1': tile(), '0,1': other });
  d.ask('status', '2,1'); await d.until(() => d.replies[0]?.fill?.missing === 8, 'the offer');
  d.ask('fill', '2,1'); d.ask('fill', '2,1'); d.ask('fill', '2,1');
  await d.until(() => d.replies.some((r) => r.type === 'filling'), 'the goodbye');
  await d.until(() => d.opened().length === 2, 'opened again');
  await sleep(1500);
  const { Actions, Name } = d.layout();
  assert.equal(Object.values(Actions).filter((key) => key.UUID === TILE).length, 9);
  assert.deepEqual([Actions['0,1'], Actions['2,1'].Settings, Name, d.opened().length, alive(d.app.pid)], [other, {}, 'Scenes 1', 2, false]);
  const before = JSON.parse(fs.readFileSync(path.join(d.dir, '.deckpet-layout-before.json'), 'utf8'));
  assert.deepEqual(Object.keys(before.Actions).sort(), ['0,1', '2,1']);
});

test('if a key is in the way, nothing closes and nothing changes', async (t) => {
  const d = await deck(t, { '2,1': tile(), '1,2': other });
  d.ask('fill', '2,1');
  await d.until(() => /1 of the keys around this one is in use/.test(d.replies[0]?.reason), 'the reason');
  await sleep(2500);
  assert.deepEqual([d.layout(), alive(d.app.pid), d.opened().length], [JSON.parse(d.original), true, 1]);
});

test('an edge key is refused, and a damaged page elsewhere does not get in the way', async (t) => {
  const [edge, d] = await Promise.all([deck(t, { '0,1': tile() }), deck(t, { '3,1': tile() }, { broken: true })]);
  edge.ask('status', '0,1'); edge.ask('fill', '0,1'); d.ask('fill', '3,1');
  await edge.until(() => edge.replies[0]?.fill?.reason, 'where to put it');
  await d.until(() => d.opened().length === 2 && Object.keys(d.layout().Actions).length === 9, 'filled in');
  assert.deepEqual([edge.replies.length, alive(edge.app.pid), edge.layout()], [1, true, JSON.parse(edge.original)]);
});
