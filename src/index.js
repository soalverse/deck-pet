const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');
const { advance, act, finishGame, levelInfo, wants, mostNeeded, mood, isNight } = require('./pet');
const { Canvas } = require('./canvas');
const { ROLES, TILE, ZOOM_STEPS, drawStatsKey, drawZoomies, drawTile, drawScene, drawGame, drawControl, drawSwitch, sceneTile } = require('./draw');
const { newGame, step, move } = require('./game');
const { assignSlots } = require('./layout');
const { loadSave, writeSave, writeSafely, keepCopy } = require('./save');
const { fromFile, describe, exportPets } = require('./transfer');
const { PETS, isKnown, wake, moveIn, onlyPet, switchTo, nextPet, firstFree } = require('./pets');
const { music, listen } = require('./music');
const { offer, fillAround } = require('./fill');
const { updater } = require('./update');

const SAVE_FILE = process.env.DECKPET_SAVE || path.join(os.homedir(), '.deckpet.json');
const SWITCH_ACTION = 'com.soalverse.deckpet.switch';
const SINGLE_ACTION = 'com.soalverse.deckpet.single';
const TICK_MS = 125; // the game redraws every tick, everything else every second one
const IDLE_AFTER_MS = Number(process.env.DECKPET_IDLE_MS) || 45000;
const REACTION_FRAMES = 8;
const PARTY_FRAMES = 16;
const TALK_FRAMES = 14;
const CATNIP_REST_MS = 5 * 60000;

const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const ws = new WebSocket(`ws://127.0.0.1:${arg('-port')}`);

const saved = loadSave(SAVE_FILE);
let { current, pets } = moveIn(saved, Date.now());
let mayDance = saved?.dance !== false; // can be switched off in the options
let pet = pets[current];
const home = () => ({ current, pets: { ...pets, [current]: pet }, out: out(), ...(!mayDance && { dance: false }) });
const save = () => writeSave(SAVE_FILE, home());
const updates = updater('soalverse/deck-pet', () => writeSafely(path.join(path.dirname(SAVE_FILE), '.deckpet-before-update.json'), JSON.stringify(home())));

const tiles = new Map(); // context -> { column, row }
let filling = false; // adding the rest of the 3x3 keys
let deckSize = { columns: 5, rows: 3 };
try { deckSize = JSON.parse(arg('-info')).devices[0].size || deckSize; } catch {}
let slots = new Map(); // context -> 0..8
const switches = new Set(); // contexts of Switch Pet keys
const singles = new Map(); // contexts of one-key pets -> which pet lives there
const minis = new Map(); // pet -> what it's doing on its own key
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
let beat = 0; // how far into the dance the pets are
const dancing = () => mayDance && music.playing;

// The pets on show. The same pet can be on the 3x3 keys and on its own key; it's still one pet.
const out = () => [...new Set([...(tiles.size ? [current] : []), ...singles.values()])];
const getPet = (id) => (id === current ? pet : pets[id]);
function setPet(id, next) { if (id === current) pet = next; else pets = { ...pets, [id]: next }; }

// Keys came or went: pets that left are paused, and pets that arrived carry on.
function rearrange(change) {
  const now = Date.now();
  const before = out();
  change();
  const after = out();
  const left = before.filter((id) => !after.includes(id));
  const arrived = after.filter((id) => !before.includes(id));
  for (const id of left) { setPet(id, advance(getPet(id), now)); minis.delete(id); }
  for (const id of arrived) setPet(id, wake(getPet(id), now));
  if (left.length || arrived.length) save();
  listen(mayDance && after.length > 0);
}

function mini(id) {
  if (!minis.has(id)) minis.set(id, { reaction: 'hello', ends: frame + REACTION_FRAMES, level: levelInfo(getPet(id).xp).level, touched: Date.now() });
  return minis.get(id);
}

function react(name) { reaction = name; reactionEnds = frame + REACTION_FRAMES; }

const controls = () => (game.over ? ['quit', 'again', null] : ['left', 'quit', 'right']);

function endGame() {
  if (!game.over) pet = finishGame(pet, game.score);
  game = null;
  react('hello');
  save();
}

// A different set of pets, or a different one of them, is on the deck from now on.
function bringOut(next, now) {
  ({ current, pets } = next);
  pet = pets[current];
  game = null;
  statsOpen = false;
  roamStart = 0;
  zoomStart = 0;
  shownLevel = levelInfo(pet.xp).level;
  lastTouch = now;
  react('hello');
}

function pressSwitch() {
  const now = Date.now();
  if (game) endGame(); // keeps the score
  bringOut(switchTo(home(), nextPet(current), now), now);
  save();
}

// A one-key pet gets whatever it needs most.
function pressSingle(context) {
  const now = Date.now();
  const id = singles.get(context);
  const result = act(advance(getPet(id), now), mostNeeded(getPet(id)));
  setPet(id, result.pet);
  Object.assign(mini(id), { reaction: result.reaction, ends: frame + REACTION_FRAMES, touched: now });
  if (id === current) lastTouch = now;
  save();
}

function chooseSingle(context, id) {
  rearrange(() => singles.set(context, id));
  minis.delete(id); // says hello on its new key
  ws.send(JSON.stringify({ event: 'setSettings', context, payload: { pet: id } }));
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
// One 3x3 key is down: add the other eight around it.
async function fillIn(key) {
  if (filling || !offer(tiles.get(key), tiles.values(), deckSize)?.missing) return null;
  filling = true;
  save();
  const mark = `fill-${Date.now()}`;
  const mind = (payload) => ws.send(JSON.stringify({ event: 'setSettings', context: key, payload }));
  mind({ fill: mark }); // so we can find this key in the saved layout
  let reason;
  try { reason = await fillAround(mark, deckSize, path.join(path.dirname(SAVE_FILE), '.deckpet-layout-before.json')); } catch { reason = "That didn't work, and nothing was changed. You can still drag the keys on one by one."; }
  if (!reason) return { type: 'filling' };
  filling = false;
  mind({});
  return { type: 'failed', reason };
}

async function answerPanel({ type, text, key, pet: chosen, on } = {}) {
  if (type?.startsWith?.('update-')) return updates.answer(type);
  const now = Date.now();
  if (type === 'dance' && typeof on === 'boolean') { mayDance = on; save(); listen(on && out().length > 0, true); }
  if (type === 'choose' && singles.has(key) && isKnown(chosen)) chooseSingle(key, chosen);
  if (type === 'fill' && tiles.has(key)) return fillIn(key);
  if (type === 'status' || type === 'choose' || type === 'dance') {
    const lives = singles.get(key);
    return { type: 'status', pets: describe(home(), lives && [lives]), saved: describe(home()), dance: mayDance, ...(tiles.has(key) && { fill: offer(tiles.get(key), tiles.values(), deckSize) }), ...(lives && { lives, choices: PETS }) };
  }
  if (type === 'export') {
    if (chosen && !Object.hasOwn(home().pets, chosen)) return { type: 'failed', reason: "That pet hasn't been out yet, so there's nothing to export." };
    try { return { type: 'exported', file: await exportPets(chosen ? onlyPet(home(), chosen, now) : moveIn(home(), now)) }; } catch { return { type: 'failed', reason: "The file couldn't be saved. Is the drive full?" }; }
  }
  if (type !== 'check' && type !== 'import') return null;
  const incoming = fromFile(text, now);
  if (!incoming) return { type: 'failed', reason: "That file isn't a Deck Pet export, or it's damaged. Nothing was changed." };
  if (type === 'check') return { type: 'checked', pets: describe(incoming), replaced: describe(home(), Object.keys(incoming.pets)) };
  let kept;
  try { kept = keepCopy(SAVE_FILE, home(), now); } catch { return { type: 'failed', reason: "Your current pets couldn't be backed up, so nothing was changed." }; }
  // Pets that aren't in the file stay as they are.
  bringOut(moveIn({ current: incoming.current, pets: { ...home().pets, ...incoming.pets } }, now), now);
  for (const id of singles.values()) if (id !== current && incoming.pets[id]) setPet(id, wake(getPet(id), now)); // it was paused on the other computer
  minis.clear();
  writeSave(SAVE_FILE, home(), now, true);
  return { type: 'imported', pets: describe(home()), kept };
}

function tick() {
  if (!(tiles.size || switches.size || singles.size) || ws.readyState !== WebSocket.OPEN) return;
  ticks++;
  const now = Date.now();
  if (game) {
    const wasOver = game.over;
    game = step(game, Math.min(0.3, (now - lastTick) / 1000)); // a long gap (page hidden) acts as a pause
    if (game.over && !wasOver) { gameOverAt = now; pet = finishGame(pet, game.score); save(); }
    if (now - lastTouch >= IDLE_AFTER_MS) endGame();
  }
  beat = dancing() ? beat + Math.min(300, now - lastTick) * music.tempo / 60000 : 0;
  lastTick = now;
  if (zoomStart && now - zoomStart >= ZOOM_STEPS * TICK_MS) { zoomStart = 0; lastTouch = now; react('hello'); }
  if (ticks % 2 && !game && !zoomStart && !roamStart && !dancing()) return;
  if (ticks % 2 === 0) frame++;
  draw();
}

// Left alone, a pet nods off at night or when it's worn out, and gets up again when it's rested.
// Music keeps it up past its bedtime, but doesn't wake it.
function settle(pet, touched, now) {
  if (now - touched < IDLE_AFTER_MS) return pet;
  const night = isNight(new Date(now));
  if (!pet.asleep && ((night && !dancing()) || pet.energy < 15)) return { ...advance(pet, now), asleep: true };
  if (pet.asleep && !night && pet.energy > 95) return { ...advance(pet, now), asleep: false };
  return pet;
}

function drawSingle(id, now) {
  const doing = mini(id);
  if (!(tiles.size && id === current)) setPet(id, settle(getPet(id), doing.touched, now));
  const pet = getPet(id);
  if (doing.reaction && frame >= doing.ends) doing.reaction = null;
  const { level } = levelInfo(pet.xp);
  if (level > doing.level) Object.assign(doing, { level, reaction: 'levelup', ends: frame + PARTY_FRAMES });
  return drawTile('pal', { id, pet, mood: mood(pet), reaction: doing.reaction, dirty: pet.clean < 35, level, ...(dancing() && { dance: beat }) }, frame);
}

function draw() {
  const now = Date.now();
  if (frame % 240 === 0 && ticks % 2 === 0) { for (const id of out()) setPet(id, advance(getPet(id), now)); save(); }
  if (reaction && frame >= reactionEnds) reaction = null;
  if (tiles.size) pet = settle(pet, lastTouch, now);
  const { level } = levelInfo(pet.xp);
  if (level > shownLevel && !game) {
    shownLevel = level;
    reaction = 'levelup';
    reactionEnds = frame + PARTY_FRAMES;
  }
  const state = { id: current, pet, mood: mood(pet), reaction, dirty: pet.clean < 35, level, ...(dancing() && { dance: beat }), roaming: Boolean(roamStart), want: reaction === 'talk' ? wants(pet) : null, catnipWait: Math.max(0, Math.ceil(((pet.catnipAt || 0) + CATNIP_REST_MS - now) / 60000)) };
  const bigScene = slots.size > 1 && (roamStart || reaction === 'levelup');
  const zooming = zoomStart && slots.size > 1;
  const scene = game ? drawGame(game, pet.best || 0, frame, current)
    : zooming ? drawZoomies(state, Math.floor((now - zoomStart) / TICK_MS)) : bigScene && drawScene(state, frame, roamStart ? Math.floor((now - roamStart) / TICK_MS) : 0);
  const show = (context, canvas) => {
    const image = `data:image/png;base64,${canvas.png(3).toString('base64')}`;
    if (lastImage.get(context) === image) return; // only send keys that changed
    lastImage.set(context, image);
    ws.send(JSON.stringify({ event: 'setImage', context, payload: { target: 0, image } }));
  };
  for (const context of switches) show(context, drawSwitch(nextPet(current)));
  if (ticks % 2 === 0 || dancing()) for (const [context, id] of singles) show(context, drawSingle(id, now));
  for (const [context, slot] of slots) {
    let canvas;
    if (game && slot > 5) canvas = controls()[slot - 6] ? drawControl(controls()[slot - 6]) : new Canvas(TILE, TILE);
    else if (statsOpen && !scene) canvas = drawStatsKey(slot, pet, current);
    else canvas = scene ? sceneTile(scene, slot) : drawTile(ROLES[slot], state, frame);
    show(context, canvas);
  }
}

ws.on('open', () => { ws.send(JSON.stringify({ event: arg('-registerEvent'), uuid: arg('-pluginUUID') })); updates.started(); });
ws.on('message', (raw) => {
  const { event, action, context, payload } = JSON.parse(raw.toString());
  if (event === 'willAppear') {
    if (action === SWITCH_ACTION) switches.add(context);
    else if (action === SINGLE_ACTION) {
      const lives = payload?.settings?.pet;
      if (isKnown(lives)) rearrange(() => singles.set(context, lives));
      else if (!singles.has(context)) chooseSingle(context, firstFree(out()));
    } else {
      rearrange(() => tiles.set(context, payload?.coordinates));
      if (payload?.settings?.fill && !filling) ws.send(JSON.stringify({ event: 'setSettings', context, payload: {} })); // left over from a try that was cut short
    }
    lastImage.delete(context);
    slots = assignSlots(tiles);
  } else if (event === 'willDisappear') {
    switches.delete(context);
    rearrange(() => { tiles.delete(context); singles.delete(context); });
    lastImage.delete(context);
    slots = assignSlots(tiles);
  } else if (event === 'keyDown') {
    if (switches.has(context)) pressSwitch();
    else if (singles.has(context)) pressSingle(context);
    else press(context);
  }
  else if (event === 'sendToPlugin') {
    answerPanel(payload).then((reply) => reply && ws.send(JSON.stringify({ event: 'sendToPropertyInspector', action, context, payload: reply })));
  }
});
ws.on('close', () => { save(); process.exit(); });
ws.on('error', () => process.exit(1));
setInterval(tick, TICK_MS);
