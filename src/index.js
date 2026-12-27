const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');
const { newPet, advance, act, finishGame, levelInfo, wants, mostNeeded, mood, isNight } = require('./pet');
const { Canvas } = require('./canvas');
const { ROLES, TILE, ZOOM_STEPS, drawStatsKey, drawZoomies, drawTile, drawScene, drawGame, drawControl, sceneTile } = require('./draw');
const { newGame, step, move } = require('./game');
const { assignSlots } = require('./layout');
const { loadSave, writeSave, keepCopy } = require('./save');
const { fromFile, describe, exportPet } = require('./transfer');

const SAVE_FILE = process.env.DECKPET_SAVE || path.join(os.homedir(), '.deckpet.json');
const TICK_MS = 125; // the game redraws every tick, everything else every second one
const IDLE_AFTER_MS = Number(process.env.DECKPET_IDLE_MS) || 45000;
const REACTION_FRAMES = 8;
const PARTY_FRAMES = 16;
const TALK_FRAMES = 14;
const CATNIP_REST_MS = 5 * 60000;

const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const ws = new WebSocket(`ws://127.0.0.1:${arg('-port')}`);

function load() {
  const saved = loadSave(SAVE_FILE);
  return saved ? { ...newPet(saved.updated), ...saved } : newPet(Date.now());
}
const save = () => writeSave(SAVE_FILE, pet);

let pet = advance(load(), Date.now());
const tiles = new Map(); // context -> { column, row }
let slots = new Map(); // context -> 0..8
const lastImage = new Map();
let frame = 0;
let lastTouch = Date.now();
let reaction = 'hello';
let reactionEnds = REACTION_FRAMES;
let shownLevel = levelInfo(pet.xp).level;
let game = null;
let statsOpen = false;
let roamStart = 0; // when roam mode began, or 0
let zoomStart = 0; // when the catnip kicked in, or 0
let gameOverAt = 0;
let lastTick = Date.now();
let ticks = 0;

function react(name) { reaction = name; reactionEnds = frame + REACTION_FRAMES; }

const controls = () => (game.over ? ['quit', 'again', null] : ['left', 'quit', 'right']);

function endGame() {
  if (!game.over) pet = finishGame(pet, game.score);
  game = null;
  react('hello');
  save();
}

function pressInGame(slot) {
  // Someone still tapping Left as the game ends should see their score, not quit.
  if (game.over && Date.now() - gameOverAt < 1000) return;
  const control = controls()[slot - 6];
  if (control === 'quit') endGame();
  else if (control === 'again') startGame();
  else if (control) game = move(game, control === 'left' ? -1 : 1);
  draw();
}

function startGame() {
  const result = act(advance(pet, Date.now()), 'game');
  pet = result.pet;
  if (result.reaction === 'tired') { game = null; react('tired'); return; }
  game = newGame();
  lastTick = Date.now();
  save();
}

function press(context) {
  const slot = slots.get(context);
  const role = ROLES[slot];
  if (!role) return;
  const now = Date.now();
  if (game) { lastTouch = now; pressInGame(slot); return; }
  if (zoomStart) { // a second press stops the zoomies, but not an accidental double tap
    if (now - zoomStart > 1000) { zoomStart = 0; lastTouch = now; }
    return;
  }
  if (roamStart && slots.size > 1) { // Stats again shows the details, anything else brings the buttons back
    roamStart = 0;
    lastTouch = now;
    statsOpen = role === 'stats';
    return;
  }
  if (statsOpen && slots.size > 1) { statsOpen = false; lastTouch = now; return; }
  if (slots.size === 1) { // one-key Simba: every press gives him what he needs most
    lastTouch = now;
    const result = act(advance(pet, now), mostNeeded(pet));
    pet = result.pet;
    react(result.reaction);
    save();
    return;
  }
  lastTouch = now;
  if (role === 'game') { startGame(); return; }
  if (role === 'talk') { // he answers without waking up
    pet = { ...advance(pet, now), meals: 0 };
    reaction = 'talk';
    reactionEnds = frame + TALK_FRAMES;
    save();
    return;
  }
  if (role === 'catnip') {
    if (now - (pet.catnipAt || 0) < CATNIP_REST_MS) return;
    pet = { ...act(advance(pet, now), 'catnip').pet, catnipAt: now };
    zoomStart = now;
    save();
    return;
  }
  if (role === 'stats') { roamStart = now; return; }
  const result = act(advance(pet, now), role === 'pal' ? 'pet' : role);
  pet = result.pet;
  react(result.reaction);
  save();
}

// Export and Import, from the options in Control Deck.
async function answerPanel({ type, text } = {}) {
  const now = Date.now();
  if (type === 'status') return { type: 'status', pet: describe(pet) };
  if (type === 'export') {
    try { return { type: 'exported', file: await exportPet(advance(pet, now)) }; } catch { return { type: 'failed', reason: "The file couldn't be saved. Is the drive full?" }; }
  }
  if (type !== 'check' && type !== 'import') return null;
  const incoming = fromFile(text, now);
  if (!incoming) return { type: 'failed', reason: "That file isn't a Deck Pet export, or it's damaged. Nothing was changed." };
  if (type === 'check') return { type: 'checked', pet: describe(incoming), current: describe(pet) };
  let kept;
  try { kept = keepCopy(SAVE_FILE, pet, now); } catch { return { type: 'failed', reason: "Your current pet couldn't be backed up, so nothing was changed." }; }
  pet = advance(incoming, now);
  writeSave(SAVE_FILE, pet, now, true);
  game = null;
  statsOpen = false;
  roamStart = 0;
  zoomStart = 0;
  shownLevel = levelInfo(pet.xp).level;
  lastTouch = now;
  react('hello');
  return { type: 'imported', pet: describe(pet), kept };
}

function tick() {
  if (!tiles.size || ws.readyState !== WebSocket.OPEN) return;
  ticks++;
  const now = Date.now();
  if (game) {
    const wasOver = game.over;
    game = step(game, Math.min(0.3, (now - lastTick) / 1000)); // a long gap (page hidden) acts as a pause
    if (game.over && !wasOver) { gameOverAt = now; pet = finishGame(pet, game.score); save(); }
    if (now - lastTouch >= IDLE_AFTER_MS) endGame();
  }
  lastTick = now;
  if (zoomStart && now - zoomStart >= ZOOM_STEPS * TICK_MS) { zoomStart = 0; lastTouch = now; react('hello'); }
  if (ticks % 2 && !game && !zoomStart && !roamStart) return;
  if (ticks % 2 === 0) frame++;
  draw();
}

function draw() {
  const now = Date.now();
  if (frame % 240 === 0 && ticks % 2 === 0) { pet = advance(pet, now); save(); }
  if (reaction && frame >= reactionEnds) reaction = null;
  const idle = now - lastTouch >= IDLE_AFTER_MS;
  const night = isNight(new Date(now));
  if (idle && !pet.asleep && (night || pet.energy < 15)) pet = { ...advance(pet, now), asleep: true };
  else if (idle && pet.asleep && !night && pet.energy > 95) pet = { ...advance(pet, now), asleep: false };
  const { level } = levelInfo(pet.xp);
  if (level > shownLevel && !game) {
    shownLevel = level;
    reaction = 'levelup';
    reactionEnds = frame + PARTY_FRAMES;
  }
  const state = { pet, mood: mood(pet), reaction, dirty: pet.clean < 35, level, roaming: Boolean(roamStart), want: reaction === 'talk' ? wants(pet) : null, catnipWait: Math.max(0, Math.ceil(((pet.catnipAt || 0) + CATNIP_REST_MS - now) / 60000)) };
  const bigScene = slots.size > 1 && (roamStart || reaction === 'levelup');
  const zooming = zoomStart && slots.size > 1;
  const scene = game ? drawGame(game, pet.best || 0, frame)
    : zooming ? drawZoomies(state, Math.floor((now - zoomStart) / TICK_MS)) : bigScene && drawScene(state, frame, roamStart ? Math.floor((now - roamStart) / TICK_MS) : 0);
  for (const [context, slot] of slots) {
    let canvas;
    if (game && slot > 5) canvas = controls()[slot - 6] ? drawControl(controls()[slot - 6]) : new Canvas(TILE, TILE);
    else if (statsOpen && !scene) canvas = drawStatsKey(slot, pet);
    else canvas = scene ? sceneTile(scene, slot) : drawTile(ROLES[slot], state, frame);
    const image = `data:image/png;base64,${canvas.png(3).toString('base64')}`;
    if (lastImage.get(context) === image) continue; // only send keys that changed
    lastImage.set(context, image);
    ws.send(JSON.stringify({ event: 'setImage', context, payload: { target: 0, image } }));
  }
}

ws.on('open', () => ws.send(JSON.stringify({ event: arg('-registerEvent'), uuid: arg('-pluginUUID') })));
ws.on('message', (raw) => {
  const { event, action, context, payload } = JSON.parse(raw.toString());
  if (event === 'willAppear') {
    tiles.set(context, payload?.coordinates);
    lastImage.delete(context);
    slots = assignSlots(tiles);
  } else if (event === 'willDisappear') {
    tiles.delete(context);
    lastImage.delete(context);
    slots = assignSlots(tiles);
  } else if (event === 'keyDown') press(context);
  else if (event === 'sendToPlugin') {
    answerPanel(payload).then((reply) => reply && ws.send(JSON.stringify({ event: 'sendToPropertyInspector', action, context, payload: reply })));
  }
});
ws.on('close', () => { save(); process.exit(); });
ws.on('error', () => process.exit(1));
setInterval(tick, TICK_MS);
