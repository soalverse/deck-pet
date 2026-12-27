const { Canvas } = require('./canvas');
const { drawSimba, drawPeek } = require('./simba');
const { roamAt } = require('./roam');
const { levelInfo, xpToday, fullDay, DAILY_XP } = require('./pet');

const TILE = 48;
const GAP = 8; // hidden strip between keys, so the big scene looks continuous behind them
const SCENE = TILE * 3 + GAP * 2;
const INK = '#2b2140';
const HEART = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'];
const PAL = { r: '#ff5d7a', R: '#c93a5a', w: '#ffffff', y: '#ffd35c', o: '#f08a3c', b: '#8a5a3a', B: '#5f3b28', c: '#7fdcff', C: '#3d9fd6', g: '#7ed56f', G: '#3f9a4c', p: '#c9a6ff', k: INK, s: '#f6c9a0', S: '#d99a70', e: '#d8dbe8' };

const FONT = {
  A: '757755', D: '655556', E: '746447', F: '746444', H: '557555', K: '556655', L: '444447', O: '755557', P: '755744', R: '755655', S: '743117', T: '722222', W: '555577', Y: '557222', Z: '712447', U: '555557',
  X: '552255', '/': '112244', V: '555552', I: '722227', G: '744557', Q: '755573', B: '656556', C: '744447',
  0: '755557', 1: '262227', 2: '717447', 3: '713117', 4: '555711', 5: '747117', 6: '747557', 7: '711222', 8: '757557', 9: '757117',
};
// N and M need extra columns to be told apart. Each number is one row of pixels.
const WIDE = { N: [4, [9, 13, 13, 11, 11, 9]], M: [5, [17, 27, 21, 21, 17, 17]] };
const textWidth = (str) => [...str].reduce((w, ch) => w + (WIDE[ch] ? WIDE[ch][0] : 3) + 1, -1);
function text(c, str, cx, y, color, s = 1) {
  let x = Math.round(cx - (textWidth(str) * s) / 2);
  for (const ch of str) {
    if (WIDE[ch]) {
      const [w, rows] = WIDE[ch];
      rows.forEach((n, j) => { for (let i = 0; i < w; i++) if (n & (1 << (w - 1 - i))) c.rect(x + i * s, y + j * s, s, s, color); });
      x += (w + 1) * s;
      continue;
    }
    [...(FONT[ch] || '')].forEach((n, j) => { for (let i = 0; i < 3; i++) if (n & (4 >> i)) c.rect(x + i * s, y + j * s, s, s, color); });
    x += 4 * s;
  }
}

const ICONS = {
  feed: { bg: '#3a2a4d', label: 'FEED', art: ['....g.......', '...gGrr.rr..', '..rrrrrrrrr.', '.rrwrrrrrrrR', '.rwrrrrrrrrR', '.rrrrrrrrrrR', '.rrrrrrrrrrR', '..rrrrrrrrR.', '..rrrrrrrRR.', '...rrRRrRR..'] },
  treat: { bg: '#40304a', label: 'TREAT', art: ['...ssssss...', '..ssssssss..', '.sssbsssssS.', '.sssssssbsS.', 'sssssssssssS', 'ssbssssssssS', '.sssssbsssS.', '.sssssssssS.', '..ssbsssSS..', '...SSSSSS...'] },
  game: { bg: '#2c2a55', label: 'GAME', art: ['............', '..eeeeeeee..', '.eeeeeeeeee.', 'eekeeeeeeree', 'ekkkeeeeyege', 'eekeeeeeecee', 'eeeeeeeeeeee', 'eeee....eeee', 'eee......eee', '.e........e.'] },
  catnip: { bg: '#1f4030', label: 'CATNIP', art: ['.....gg.....', '....gggg....', '.gg.gGgg.gg.', 'ggggggGgggGg', 'gGggggGggGgg', '.gGgggGgGgg.', '..ggGgGGgg..', '.....GG.....', '.....GG.....', '....GG......'] },
  talk: { bg: '#3d3a26', label: 'TALK', art: ['.wwwwwwwwww.', 'wwwwwwwwwwww', 'wwkwwkkwwkww', 'wwkwwkkwwkww', 'wwwwwwwwwwww', 'wwwwwwwwwwww', '.wwwwwwwwww.', '...www......', '..ww........', '.w..........'] },
  wash: { bg: '#1f4254', label: 'WASH', art: ['.......cc...', '..cc..cwcc..', '.cwcc.cccc..', '.cccc..cc...', '..cc........', '.....cccc...', '....cwwccc..', '....cwcccC..', '....cccccC..', '.....cccC...'] },
  nap: { bg: '#252a56', label: 'NAP', art: ['....yyy.....', '..yyy.......', '.yyy....www.', '.yyy......w.', 'yyyy.....w..', 'yyyy....www.', '.yyyy.......', '.yyyyy...yy.', '..yyyyyyyy..', '....yyyyy...'] },
};
const ROLES = ['feed', 'treat', 'catnip', 'wash', 'pal', 'game', 'nap', 'stats', 'talk'];

function poseFor(state, frame) {
  const { mood, reaction, dirty } = state;
  const flip = frame % 2;
  const pose = { eyes: frame % 24 === 7 ? 'shut' : 'open', mouth: 'smile', squash: frame % 8 < 4 ? 0 : 1, tail: [0, 1, 2, 1][Math.floor(frame / 3) % 4], dirty };
  if (mood === 'sad') Object.assign(pose, { eyes: 'sad', mouth: 'frown', ears: 'flat', tail: 0 });
  if (mood === 'asleep') pose.sleeping = true;
  const reactions = {
    feed: { eyes: 'happy', mouth: flip ? 'open' : 'smile' }, treat: { eyes: 'happy', mouth: flip ? 'open' : 'smile' },
    pet: { eyes: 'happy', mouth: 'smile', squash: 1 },
    talk: { eyes: 'open', mouth: flip ? 'open' : 'smile' },
    wash: { eyes: 'happy', mouth: 'smile', ears: 'flat' }, wake: { eyes: 'wide', mouth: 'smile' },
    full: { eyes: 'shut', mouth: 'frown', squash: 2 }, tired: { eyes: 'shut', mouth: 'frown' }, hello: { eyes: 'happy', mouth: 'open', squash: flip },
  };
  if (reaction === 'levelup') Object.assign(pose, { eyes: 'happy', mouth: 'open', squash: flip });
  return Object.assign(pose, reactions[reaction]);
}

// Effects unlocked by level.
const PERKS = { sparkles: 2, butterfly: 4, pawPrints: 6, glow: 8, kitten: 10 };
const PAW = ['.pp.pp.', 'p.....p', 'p.ppp.p', '.ppppp.', '.ppppp.'];
const CONFETTI = ['#ff5d6c', '#ffa04d', '#ffe05c', '#6fdc7a', '#5cb8ff', '#a77bff'];
const SPARK = ['..y..', '..y..', 'yywyy', '..y..', '..y..'];
const WINGS = [['pp...pp', 'pppkppp', '.ppkpp.', 'pp.k.pp'], ['..p.p..', '..pkp..', '..pkp..', '..pkp..']];
function drawPerks(c, x, y, k, s, state, frame) {
  const at = (u, v) => [Math.round(x + u * k), Math.round(y + v * k)];
  const excited = ['pet', 'hello', 'levelup'].includes(state.reaction);
  if (state.level >= PERKS.sparkles && (excited || state.roaming)) {
    [[3, 6], [40, 3], [1, 30], [42, 22]].forEach(([u, v], i) => { if ((frame + i * 3) % 12 < (excited ? 7 : 2)) c.art(SPARK, ...at(u, v), PAL, Math.max(1, s - 1)); });
  }
  if (state.level >= PERKS.butterfly && state.mood !== 'asleep') {
    const t = frame / 9;
    c.art(WINGS[frame % 2], ...at(20 + Math.cos(t) * 18, 5 + Math.sin(t * 2) * 4), { p: '#7fd0ff', k: '#e8f6ff' }, Math.max(1, s - 1));
  }
}
// The level 10 friend: a kitten who does what Simba does, half a beat later.
function drawKitten(c, x, y, k, cell, state, frame) {
  const pose = poseFor({ ...state, dirty: false }, frame + 5);
  const hop = frame % 16 < 2 && !pose.sleeping ? cell : 0;
  drawSimba(c, x, y - hop, k, cell, pose);
}
function drawConfetti(c, frame) {
  const size = c.w > TILE ? 4 : 2;
  for (let i = 0; i < 12 * (size - 1); i++) c.rect((i * 37 + (frame % 2) * 2) % c.w, (i * 53 + frame * (2 + (i % 3)) * size) % c.h, size, i % 2 ? size : size + 1, CONFETTI[i % 6]);
}

// Hearts, food, bubbles and Zs. Positions use the same 48x48 grid as Simba; s is the art size.
function drawExtras(c, x, y, k, s, state, frame) {
  const up = frame % 4;
  const at = (u, v) => [Math.round(x + u * k), Math.round(y + v * k)];
  const art = (rows, u, v) => c.art(rows, ...at(u, v), PAL, s);
  const zed = (u, v, size) => c.art(['www', '..w', '.w.', 'w..', 'www'], ...at(u, v), PAL, size);
  if (state.mood === 'asleep') { zed(22, 14 - (up > 1 ? 1 : 0), s); if (up > 0) zed(27, 7 - (up > 1 ? 1 : 0), s); if (up > 1) zed(33, 1, s); }
  switch (state.reaction) {
    case 'pet': case 'hello': art(HEART, 41, 10 - up * 2); if (up > 1) art(HEART, 2, 12 - up * 2); break;
    case 'feed': case 'treat': art(ICONS[state.reaction].art.slice(up * 2), 18, 28 + up * 1.5); break;
    case 'wash': for (const [u, v] of [[8, 22], [38, 16], [12, 40], [33, 40], [24, 9]]) c.disc(...at(u, v - up), 2 * s, (u + up) % 2 ? PAL.c : PAL.w); break;
    default:
  }
}

function drawStats(c, pet) {
  const bars = [['food', '#ff7a7a'], ['fun', '#ffd35c'], ['energy', '#7ed56f'], ['clean', '#7fdcff']];
  bars.forEach(([need, color], i) => {
    const y = 6 + i * 7;
    c.rect(4, y, 40, 5, '#0d0f1a');
    c.rect(5, y + 1, Math.max(1, Math.round(pet[need] * 0.38)), 3, color);
  });
}

function drawTile(role, state, frame) {
  if (role === 'pal') {
    const c = new Canvas(TILE, TILE);
    const hop = state.reaction === 'hello' && frame % 2 ? 2 : 0;
    drawSimba(c, 0, 1 - hop, 1, 1, poseFor(state, frame));
    if (state.level >= PERKS.glow) c.glow(frame % 8 < 4 ? '#ffd76a' : '#fff0b0', 1);
    if (state.level >= PERKS.kitten) drawKitten(c, state.mood === 'asleep' ? 27 : 0, 27, 0.44, 1, state, frame);
    drawExtras(c, 0, 1 - hop, 1, 1, state, frame);
    drawPerks(c, 0, 1 - hop, 1, 1, state, frame);
    if (state.reaction === 'levelup') { drawConfetti(c, frame); c.rect(6, 0, 36, 9, '#1b1530'); text(c, `LV ${state.level}`, 24, 2, PAL.y); }
    return c;
  }
  if (role === 'stats') {
    const c = new Canvas(TILE, TILE, '#23263a');
    drawStats(c, state.pet);
    const { level, progress } = levelInfo(state.pet.xp);
    text(c, `LV ${level}`, 24, 36, PAL.y);
    if (fullDay(state.pet)) c.art(SPARK, 39, 36, PAL); // today's XP is all earned
    c.rect(4, 44, 40, 2, '#0d0f1a');
    c.rect(4, 44, Math.round(progress * 40), 2, PAL.y);
    return c;
  }
  if (role === 'catnip' && state.catnipWait) { // still calming down from the last one
    const c = new Canvas(TILE, TILE, '#1d2622');
    c.art(ICONS.catnip.art, 6, 2, { g: '#4a5a50', G: '#36443c' }, 3);
    text(c, `${state.catnipWait} MIN`, 24, 38, '#9fb0a6');
    return c;
  }
  if (role === 'talk' && state.reaction === 'talk') return drawBubble(state.want, frame);
  const icon = ICONS[role];
  const c = new Canvas(TILE, TILE, icon.bg);
  if (state.want === role && frame % 2) { // he is asking for this one
    c.rect(0, 0, TILE, TILE, PAL.y);
    c.rect(3, 3, TILE - 6, TILE - 6, icon.bg);
  }
  const pressed = state.reaction === role ? 1 : 0;
  c.art(icon.art, 6, 2 + pressed * 2, PAL, 3);
  text(c, role === 'nap' && state.mood === 'asleep' ? 'WAKE' : icon.label, 24, 38, '#ffffff');
  return c;
}

// Simba alone across all nine keys: roaming, asleep, or celebrating a new level.
function drawScene(state, frame, step = 0) {
  const c = new Canvas(SCENE, SCENE);
  const pose = poseFor(state, frame);
  const party = state.reaction === 'levelup';
  const asleep = state.mood === 'asleep' && !party;
  const at = asleep ? { view: 'sleep', x: 33, y: 2, k: 2.7 } : roamAt(party ? 0 : step);
  if (party) drawConfetti(c, frame);
  if (at.view === 'peek') {
    if (at.out > 0) drawPeek(c, at.side, at.out, { ...pose, eyes: pose.eyes === 'shut' ? 'shut' : 'huge' });
    return c;
  }
  const small = at.k < 2;
  const cell = small ? 1 : 2;
  const hop = at.moving && step % 2 ? 3 : 0;
  const [x, y] = [Math.round(at.x), Math.round(at.y) - hop];
  if (at.moving) {
    Object.assign(pose, { step: 1 + (step % 2), squash: 0 });
    if (state.level >= PERKS.pawPrints) for (let i = 3; i <= 12; i += 3) { // fading trail
      const was = roamAt(Math.max(0, step - i));
      if (was.moving) c.art(PAW, Math.round(was.x + 21 * was.k) + (i % 2) * 8, Math.round(was.y + 42 * was.k), { p: i < 6 ? '#ffc9c0' : i < 10 ? '#c98a90' : '#7d5668' }, 2);
    }
  }
  drawSimba(c, x, y, at.k, cell, pose);
  if (state.level >= PERKS.glow && !party) c.glow(frame % 8 < 4 ? '#ffd76a' : '#fff0b0', cell);
  if (state.level >= PERKS.kitten) {
    if (asleep) drawKitten(c, 58, 100, 1.24, 2, state, frame);
    else if (at.view === 'sit') drawKitten(c, 0, 100, 1.24, 2, state, frame);
    else if (small) drawKitten(c, x > 50 ? x - 22 : x + 66, y + 40, 0.65, 1, state, frame);
  }
  drawExtras(c, x, y, at.k, small ? 1 : 3, state, frame);
  drawPerks(c, x, y, at.k, small ? 2 : 3, state, frame);
  if (party) {
    c.rect(1, 1, 46, 30, '#1b1530');
    text(c, 'LEVEL', 24, 3, '#ffffff', 2);
    text(c, String(state.level), 24, 17, PAL.y, 2);
  }
  return c;
}
const FISH = ['c....ccccc..', 'cc.ccwccccc.', 'cccccccccckc', '.CCccccccccc', 'CC.CCccccCC.', 'C....CCCC...'];
const DROP = ['...bb...', '...bb...', '..bbbb..', '.bbwbbb.', '.bwbbbB.', '.bbbbBB.', '..bBBB..'];
const FISH_PAL = { c: '#8fb7ff', C: '#5b86dd', w: '#e4eeff', k: INK };
const DROP_PAL = { b: '#45d0ff', B: '#1f8fd0', w: '#ffffff' };
const LEFT = ['....yy......', '...yyy......', '..yyyy......', '.yyyyyyyyyyy', 'yyyyyyyyyyyy', '.yyyyyyyyyyy', '..yyyy......', '...yyy......', '....yy......'];
const QUIT = ['rr......rr', 'rrr....rrr', '.rrr..rrr.', '..rrrrrr..', '...rrrr...', '..rrrrrr..', '.rrr..rrr.', 'rrr....rrr', 'rr......rr'];
const AGAIN = ['...ggggg..g', '..gg...gggg', '.gg.....ggg', '.g.....gggg', '.g.........', '.g.......g.', '.gg.....gg.', '..gg...gg..', '...ggggg...'];

// The stats screen: one fact per key.
const BOLT = ['...yy.', '..yy..', '.yyyy.', '...yy.', '..yy..', '.yy...', '.y....'];
const UNLOCK_ART = { sparkles: [SPARK, PAL], butterfly: [WINGS[0], { p: '#7fd0ff', k: '#e8f6ff' }], pawPrints: [PAW, { p: '#ffc9c0' }], glow: [SPARK, { y: '#ffd76a', w: '#ffffff' }] };
function drawStatsKey(slot, pet) {
  const c = new Canvas(TILE, TILE, '#23263a');
  const bar = (value, color) => { c.rect(4, 36, 40, 8, '#0d0f1a'); c.rect(5, 37, Math.round(value * 38), 6, color); };
  const need = [['FOOD', 'food', '#ff7a7a', ICONS.feed.art, 13, 2, 2], ['FUN', 'fun', '#ffd35c', HEART, 16, 4, 3], ['ENERGY', 'energy', '#7ed56f', BOLT, 15, 3, 3], ['CLEAN', 'clean', '#7fdcff', ICONS.wash.art, 13, 2, 2]][slot];
  if (need) {
    const [name, key, color, art, x, y, s] = need;
    c.art(art, x, y, PAL, s);
    text(c, name, 24, 27, '#ffffff');
    bar(pet[key] / 100, color);
    return c;
  }
  const { level, progress } = levelInfo(pet.xp);
  if (slot === 4) { text(c, 'LEVEL', 24, 4, '#ffffff'); text(c, String(level), 24, 14, PAL.y, 3); bar(progress, PAL.y); }
  if (slot === 5) { text(c, 'XP', 24, 4, '#ffffff'); text(c, 'TODAY', 24, 13, '#ffffff'); text(c, `${xpToday(pet)}/${DAILY_XP}`, 24, 23, PAL.y, 1); bar(xpToday(pet) / DAILY_XP, PAL.y); }
  if (slot === 6) {
    const next = Object.entries(PERKS).find(([, at]) => at > level);
    text(c, 'NEXT', 24, 4, '#ffffff');
    text(c, `LV ${next ? next[1] : level + 1}`, 24, 38, PAL.y);
    if (next && next[0] === 'kitten') drawSimba(c, 12, 11, 0.5, 1, { eyes: 'open', mouth: 'smile' });
    else if (next) { const [art, colors] = UNLOCK_ART[next[0]]; c.art(art, 24 - (art[0].length * 3) / 2, 15, colors, 3); }
  }
  if (slot === 7) { text(c, 'BEST', 24, 4, '#ffffff'); c.art(FISH, 12, 13, FISH_PAL, 2); text(c, String(pet.best || 0), 24, 32, PAL.y, 2); }
  if (slot === 8) { c.art(LEFT, 6, 5, PAL, 3); text(c, 'BACK', 24, 38, '#ffffff'); }
  return c;
}

// Catnip: he stares, tears around all nine keys, then flops over. Runs at 8 steps a second.
const ZOOM_STEPS = 60;
function drawZoomies(state, step) {
  const c = new Canvas(SCENE, SCENE);
  const pose = { eyes: 'huge', mouth: 'open', tail: (step % 2) * 3, dirty: state.dirty };
  const leaves = () => { for (let i = 0; i < 7; i++) c.art(['.g', 'gG', 'G.'], (i * 53 + step * 3) % SCENE, (i * 37 + step * 5) % SCENE, PAL, 2); };
  if (step < 10) {
    drawSimba(c, step > 5 ? (step % 2) * 4 - 2 : 0, 4, SCENE / 48, 2, { ...pose, mouth: 'smile', squash: step > 5 ? step % 2 : 0 });
    leaves();
  } else if (step < 44) {
    const run = step - 10;
    const lap = Math.floor(run / 7);
    const right = lap % 2 === 0;
    const along = -40 + (run % 7) * 34;
    const x = right ? along : SCENE - 48 - along;
    const y = [112, 56, 0, 56, 112][lap % 5] - (run % 2) * 3;
    for (let i = 0; i < 4; i++) c.rect(right ? x - 34 - (i % 2) * 8 : x + 50 + (i % 2) * 8, y + 12 + i * 9, 30, 2, i % 2 ? '#ffffff' : '#ffc98a');
    drawSimba(c, x, y, 1, 1, { ...pose, step: 1 + (run % 2) });
  } else {
    drawSimba(c, 33, 2, 2.7, 2, { sleeping: true, awake: true, squash: step % 8 < 4 ? 0 : 1 });
    c.art(HEART, 116, 34 - (step % 6) * 3, PAL, 3);
    leaves();
  }
  return c;
}

// His speech bubble, with a picture of what he wants.
function drawBubble(want, frame) {
  const c = new Canvas(TILE, TILE, '#3d3a26');
  c.rect(3, 2, 42, 32, '#ffffff'); c.rect(2, 3, 44, 30, '#ffffff');
  c.rect(6, 34, 8, 2, '#ffffff'); c.rect(4, 36, 6, 2, '#ffffff'); c.rect(2, 38, 4, 2, '#ffffff'); // tail points at Simba
  const bob = frame % 2;
  if (want === 'love') c.art(HEART, 14, 7 + bob, PAL, 4);
  else if (want === 'dream' || want === 'feed') c.art(FISH, 6, 9 + bob, FISH_PAL, 3);
  else if (want === 'nap') { c.rect(8, 5, 32, 26, ICONS.nap.bg); c.art(ICONS.nap.art, 12, 8 + bob, PAL, 2); } else c.art(ICONS[want].art, 12, 7 + bob, { ...PAL, e: '#8f94b8' }, 2);
  text(c, want === 'dream' ? 'ZZZ' : 'MEOW', 28, 39, '#ffffff');
  return c;
}

// Game mode: the top six keys are the screen.
function drawGame(game, best, frame) {
  const c = new Canvas(SCENE, TILE * 2 + GAP, '#151a38');
  const laneX = (lane) => lane * (TILE + GAP);
  for (let i = 0; i < 14; i++) c.rect((i * 47) % SCENE, (i * 29) % 100, 1, 1, '#4b5390');
  for (const { lane, y, kind } of game.items) {
    if (kind === 'fish') c.art(FISH, laneX(lane) + 12, Math.round(y), FISH_PAL, 2);
    else c.art(DROP, laneX(lane) + 16, Math.round(y), DROP_PAL, 2);
  }
  const looks = { yum: { eyes: 'happy', mouth: 'open' }, wet: { eyes: 'cross', mouth: 'frown', ears: 'flat' } };
  const pose = { eyes: 'open', mouth: 'smile', tail: Math.floor(frame / 3) % 3, ...looks[game.over ? (game.score ? 'yum' : 'wet') : game.mood] };
  drawSimba(c, laneX(game.over ? 1 : game.lane), 57, 1, 1, pose);
  if (game.over) {
    text(c, 'SCORE', 80, 6, '#ffffff', 2);
    text(c, String(game.score), 80, 24, PAL.y, 3);
    text(c, 'BEST', 24, 6, '#aab2e8', 2);
    text(c, String(best), 24, 24, '#aab2e8', 3);
  } else {
    for (let i = 0; i < game.lives; i++) c.art(HEART, 3 + i * 7, 3, PAL);
    text(c, String(game.score), 148, 3, PAL.y, 2);
  }
  return c;
}

function drawControl(name) {
  const c = new Canvas(TILE, TILE, { left: '#24384f', right: '#24384f', quit: '#4a2333', again: '#23442f' }[name]);
  if (name === 'quit') c.art(QUIT, 9, 5, PAL, 3);
  else if (name === 'again') c.art(AGAIN, 8, 5, PAL, 3);
  else c.art(name === 'left' ? LEFT : LEFT.map((row) => [...row].reverse().join('')), 6, 5, PAL, 3);
  text(c, name.toUpperCase(), 24, 38, '#ffffff');
  return c;
}

const sceneTile = (scene, index) => scene.crop((index % 3) * (TILE + GAP), Math.floor(index / 3) * (TILE + GAP), TILE, TILE);

module.exports = { ROLES, TILE, ZOOM_STEPS, drawStatsKey, drawZoomies, drawGame, drawControl, drawTile, drawScene, sceneTile };
