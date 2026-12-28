var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// src/update.js
var require_update = __commonJS({
  "src/update.js"(exports2, module2) {
    var { execFile, spawn: spawn2 } = require("node:child_process");
    var crypto = require("node:crypto");
    var fs2 = require("node:fs");
    var path = require("node:path");
    var FOLDER = path.join(__dirname, "..");
    var WORK = path.join(FOLDER, "..", "..", "soalverse-updates", path.basename(FOLDER));
    var LOOK_AGAIN_MS = 30 * 6e4;
    var MAX_BYTES = 2e7;
    var BY_HAND = "Nothing was changed. You can still download it from GitHub.";
    var readJson = (file2) => JSON.parse(fs2.readFileSync(file2, "utf8").replace(/^\uFEFF/, ""));
    var parts = (version) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version || "")?.slice(1).map(Number);
    function isNewer(version, than) {
      const [a, b] = [parts(version), parts(than)];
      const at = a && b ? a.findIndex((n, i) => n !== b[i]) : -1;
      return at >= 0 && a[at] > b[at];
    }
    function deckApp() {
      if (process.env.DECK_APP) return Promise.resolve(JSON.parse(process.env.DECK_APP));
      return new Promise((resolve) => {
        execFile("powershell.exe", ["-NoProfile", "-Command", `[Console]::OutputEncoding=[Text.Encoding]::UTF8; (Get-Process -Id ${process.ppid}).Path`], { windowsHide: true, timeout: 1e4 }, (error, out) => {
          const file2 = error ? "" : out.trim();
          const owns = file2 && process.execPath.toLowerCase().startsWith(`${path.dirname(file2).toLowerCase()}${path.sep}`);
          resolve(owns ? { pid: process.ppid, file: file2 } : null);
        });
      });
    }
    async function newest(repo) {
      const api = process.env.DECK_UPDATE_API || "https://api.github.com";
      const from = process.env.DECK_UPDATE_API || "https://github.com";
      const answer = await fetch(`${api}/repos/${repo}/releases/latest`, { headers: { accept: "application/vnd.github+json", "user-agent": "deck-plugin-updater" }, signal: AbortSignal.timeout(1e4) });
      if (!answer.ok) return null;
      const { tag_name: tag, assets = [] } = await answer.json();
      const file2 = assets.find(({ name }) => name === `${repo.split("/")[1]}.zip`);
      const sum = /^sha256:([0-9a-f]{64})$/.exec(file2?.digest || "")?.[1];
      if (!parts(tag) || !sum || !file2.browser_download_url.startsWith(`${from}/${repo}/releases/download/`)) return null;
      return { version: parts(tag).join("."), url: file2.browser_download_url, sum };
    }
    async function download({ url, sum }) {
      const answer = await fetch(url, { headers: { "user-agent": "deck-plugin-updater" }, signal: AbortSignal.timeout(6e4) });
      if (!answer.ok || Number(answer.headers.get("content-length")) > MAX_BYTES) throw new Error("download");
      const data = Buffer.from(await answer.arrayBuffer());
      if (crypto.createHash("sha256").update(data).digest("hex") !== sum) throw new Error("damaged");
      return data;
    }
    var unzip = (zip, to) => new Promise((resolve, reject) => {
      execFile(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-xf", path.basename(zip), "-C", path.basename(to)], { cwd: path.dirname(zip), windowsHide: true, timeout: 6e4 }, (error) => error ? reject(error) : resolve());
    });
    var actionsOf = ({ Actions }) => Actions.map(({ UUID }) => UUID);
    function isSafe(folder, version) {
      const manifest = readJson(path.join(folder, "manifest.json"));
      const known = actionsOf(manifest);
      return manifest.Version === version && actionsOf(readJson(path.join(FOLDER, "manifest.json"))).every((id) => known.includes(id)) && fs2.existsSync(path.join(folder, manifest.CodePath)) && manifest.Actions.every(({ PropertyInspectorPath: panel }) => !panel || fs2.existsSync(path.join(folder, panel)));
    }
    function updater(repo, beforeUpdate = () => {
    }) {
      const { Version: version } = readJson(path.join(FOLDER, "manifest.json"));
      let latest = null;
      let lookedAt = 0;
      let busy = false;
      async function look() {
        if (latest && Date.now() - lookedAt < LOOK_AGAIN_MS) return;
        try {
          latest = await newest(repo);
        } catch {
          latest = null;
        }
        lookedAt = Date.now();
      }
      async function status() {
        await look();
        let last = null;
        try {
          last = readJson(path.join(WORK, "result.json"));
        } catch {
        }
        return { type: "update", version, latest: latest?.version || null, available: Boolean(latest && isNewer(latest.version, version)), failed: last && !last.ok && last.version === latest?.version ? last.reason : null };
      }
      async function install() {
        const failed = (reason) => ({ type: "update-failed", reason });
        await look();
        if (!latest || !isNewer(latest.version, version)) return status();
        const app2 = await deckApp();
        if (!app2) return failed(`The deck software couldn't be found. ${BY_HAND}`);
        const fresh = path.join(WORK, "new");
        try {
          const data = await download(latest);
          fs2.rmSync(WORK, { recursive: true, force: true });
          fs2.mkdirSync(fresh, { recursive: true });
          const zip = path.join(WORK, "new.zip");
          fs2.writeFileSync(zip, data);
          await unzip(zip, fresh);
          if (!isSafe(path.join(fresh, path.basename(FOLDER)), latest.version)) throw new Error("unsafe");
        } catch (error) {
          return failed(`${error.message === "damaged" || error.message === "unsafe" ? "The new version didn't pass its checks." : "The new version couldn't be downloaded."} ${BY_HAND}`);
        }
        try {
          beforeUpdate();
          const script = path.join(WORK, "swap.js");
          fs2.copyFileSync(path.join(__dirname, "swap.js"), script);
          fs2.writeFileSync(path.join(WORK, "waiting"), latest.version);
          spawn2(process.execPath, [script, JSON.stringify({ folder: FOLDER, work: WORK, version: latest.version, app: app2 })], { cwd: WORK, detached: true, stdio: "ignore", windowsHide: true }).unref();
        } catch {
          return failed(`The update couldn't be started. ${BY_HAND}`);
        }
        return { type: "updating", version: latest.version };
      }
      return {
        async answer(type) {
          if (type === "update-status") return status();
          if (type !== "update-install" || busy) return null;
          busy = true;
          const reply = await install();
          busy = reply.type === "updating";
          return reply;
        },
        // Call once the deck has let us in. After an update, this is how swap.js knows the new version works.
        started() {
          setTimeout(() => {
            try {
              if (fs2.readFileSync(path.join(WORK, "waiting"), "utf8") === version) fs2.writeFileSync(path.join(WORK, "started"), version);
            } catch {
            }
          }, 2e3);
        }
      };
    }
    module2.exports = { updater, isNewer, deckApp };
  }
});

// src/fill.js
var require_fill = __commonJS({
  "src/fill.js"(exports2, module2) {
    var { spawn: spawn2 } = require("node:child_process");
    var crypto = require("node:crypto");
    var fs2 = require("node:fs");
    var path = require("node:path");
    var { deckApp } = require_update();
    var TILE = "com.soalverse.deckpet.tile";
    var NEEDS_ROOM = "This key becomes the middle of the pet, so it needs a key on every side. Move it to the middle row, away from the left and right edges.";
    function block(at, size2) {
      if (!at || !Number.isInteger(at.column) || !Number.isInteger(at.row)) return null;
      if (at.column < 1 || at.row < 1 || at.column > size2.columns - 2 || at.row > size2.rows - 2) return null;
      return [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => `${at.column + x},${at.row + y}`));
    }
    function offer(at, tiles, size2) {
      const spots = block(at, size2);
      const placed = [...tiles].map((tile) => `${tile?.column},${tile?.row}`);
      if (placed.length >= 9) return null;
      if (!spots) return { reason: NEEDS_ROOM };
      if (placed.some((spot) => !spots.includes(spot))) return { reason: "Some other Deck Pet (3x3) keys are too far from this one. Remove them, or click the key in the middle of the pet." };
      return { missing: 9 - placed.length };
    }
    var newId = () => [8, 4, 4, 4, 12].map((n) => Array.from({ length: n }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[crypto.randomInt(36)]).join("")).join("-");
    function fillLayout2(layout, mark2, size2) {
      const [spot, middle] = Object.entries(layout.Actions || {}).find(([, key]) => key?.UUID === TILE && key.Settings?.fill === mark2) || [];
      if (!middle) return { lost: true };
      const [column, row] = spot.split(",").map(Number);
      const spots = block({ column, row }, size2);
      if (!spots) return { lost: true };
      const busy = spots.filter((at) => layout.Actions[at] && layout.Actions[at].UUID !== TILE).length;
      if (busy) return { busy };
      const Actions = { ...layout.Actions };
      for (const at of spots) if (!Actions[at]) Actions[at] = { ...middle, ActionID: newId(), Settings: {} };
      Actions[spot] = { ...middle, Settings: {} };
      return { layout: { ...layout, Actions } };
    }
    var read2 = (file2) => JSON.parse(fs2.readFileSync(file2, "utf8").replace(/^\uFEFF/, ""));
    function findLayout(folder, mark2) {
      for (const entry of fs2.readdirSync(folder, { recursive: true })) {
        if (path.basename(entry) !== "manifest.json") continue;
        const file2 = path.join(folder, entry);
        try {
          if (Object.values(read2(file2).Actions || {}).some((key) => key?.Settings?.fill === mark2)) return file2;
        } catch {
        }
      }
      return null;
    }
    async function fillAround(mark2, size2, backup2) {
      const folder = process.env.DECKPET_LAYOUTS || path.join(__dirname, "..", "..", "..", "profiles");
      let file2 = null;
      for (let tries = 0; !file2 && tries < 20; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        try {
          file2 = findLayout(folder, mark2);
        } catch {
        }
      }
      const app2 = file2 && await deckApp();
      if (!app2) return "Control Deck's layout couldn't be read, so nothing was changed. You can still drag the keys on one by one.";
      const { busy, lost } = fillLayout2(read2(file2), mark2, size2);
      if (busy) return `${busy === 1 ? "1 of the keys around this one is" : `${busy} of the keys around this one are`} in use. Move ${busy === 1 ? "it" : "them"} first, then try again. Nothing was changed.`;
      if (lost) return NEEDS_ROOM;
      spawn2(process.execPath, [path.join(__dirname, "fill-in.js"), JSON.stringify({ file: file2, mark: mark2, size: size2, backup: backup2, app: app2 })], { detached: true, stdio: "ignore", windowsHide: true }).unref();
      return null;
    }
    module2.exports = { offer, fillLayout: fillLayout2, findLayout, fillAround, read: read2, TILE };
  }
});

// src/pet.js
var require_pet = __commonJS({
  "src/pet.js"(exports2, module2) {
    var PER_HOUR = { food: -8, fun: -6, energy: -5, clean: -4 };
    var SLEEP_ENERGY_PER_HOUR = 25;
    var FLOOR = 5;
    var clamp = (n) => Math.max(FLOOR, Math.min(100, n));
    var newPet = (now) => ({ food: 80, fun: 80, energy: 80, clean: 90, asleep: false, xp: 0, best: 0, updated: now });
    function advance(pet, now) {
      const hours = Math.max(0, now - pet.updated) / 36e5;
      const next = { ...pet, updated: now };
      for (const [need, rate] of Object.entries(PER_HOUR)) {
        next[need] = clamp(pet[need] + hours * (need === "energy" && pet.asleep ? SLEEP_ENERGY_PER_HOUR : rate));
      }
      return next;
    }
    var restUntil = (pet, now) => ({ ...pet, energy: pet.asleep ? advance(pet, now).energy : pet.energy, updated: now });
    var isNight = (date) => date.getHours() >= 22 || date.getHours() < 7;
    function mood(pet) {
      if (pet.asleep) return "asleep";
      if (Math.min(pet.food, pet.fun, pet.energy, pet.clean) < 25) return "sad";
      return (pet.food + pet.fun + pet.energy + pet.clean) / 4 > 65 ? "happy" : "okay";
    }
    var EFFECTS = {
      feed: { food: 25 },
      treat: { food: 8, fun: 12, clean: -4 },
      game: { energy: -10, food: -4 },
      // the fun comes from the game score
      catnip: { fun: 15, energy: -5 },
      pet: { fun: 10 },
      wash: { clean: 100 }
    };
    var DAILY_XP = 30;
    var LEVEL_STEP = 244;
    var xpForNext = (level) => level * LEVEL_STEP;
    var dayOf = (time) => new Date(time).toLocaleDateString("en-CA");
    var xpToday = (pet) => pet.xpDay === dayOf(pet.updated) ? pet.xpToday : 0;
    var fullDay = (pet) => xpToday(pet) >= DAILY_XP;
    function gainXp(pet, amount) {
      const gained = Math.min(amount, DAILY_XP - xpToday(pet));
      return { ...pet, xp: (pet.xp || 0) + gained, xpToday: xpToday(pet) + gained, xpDay: dayOf(pet.updated) };
    }
    function levelInfo(xp = 0) {
      let level = 1;
      let into = xp;
      while (into >= xpForNext(level)) {
        into -= xpForNext(level);
        level++;
      }
      return { level, progress: into / xpForNext(level) };
    }
    function earnedXp(before, after, action) {
      if (action === "pet") return 2;
      const need = { feed: "food", treat: "food", wash: "clean" }[action];
      return need ? Math.max(2, Math.round((after[need] - before[need]) / 3)) : 0;
    }
    function wants(pet) {
      if (pet.asleep) return "dream";
      const needs = [["feed", pet.food], ["wash", pet.clean], ["nap", pet.energy], ["game", pet.fun]].sort((a, b) => a[1] - b[1]);
      const [button, value] = needs[0];
      return value < 75 ? button : "love";
    }
    function mostNeeded(pet) {
      if (pet.asleep || pet.energy < 25) return "nap";
      const [need, value] = [["food", pet.food], ["clean", pet.clean]].sort((a, b) => a[1] - b[1])[0];
      return value < 75 ? { food: "feed", clean: "wash" }[need] : "pet";
    }
    var MEALS_IN_A_ROW = 10;
    var MEAL_BREAK_MS = 2 * 6e4;
    function act(before, action) {
      const eating = action === "feed" || action === "treat";
      const recent = before.updated - (before.lastMeal || 0) < MEAL_BREAK_MS ? before.meals || 0 : 0;
      if (eating && recent >= MEALS_IN_A_ROW) return { pet: { ...before, asleep: false }, reaction: "full" };
      const pet = eating ? { ...before, meals: recent + 1, lastMeal: before.updated } : { ...before, meals: 0 };
      if (action === "nap") return { pet: { ...pet, asleep: !pet.asleep }, reaction: pet.asleep ? "wake" : "nap" };
      if (action === "game" && pet.energy < 15) return { pet, reaction: "tired" };
      const next = { ...pet, asleep: false };
      for (const [need, amount] of Object.entries(EFFECTS[action] || {})) next[need] = clamp(next[need] + amount);
      return { pet: gainXp(next, earnedXp(pet, next, action)), reaction: action };
    }
    var finishGame = (pet, score) => gainXp({ ...pet, fun: clamp(pet.fun + Math.min(40, 5 + score * 2)), best: Math.max(pet.best || 0, score) }, score);
    module2.exports = { newPet, advance, restUntil, act, finishGame, levelInfo, xpToday, fullDay, DAILY_XP, wants, mostNeeded, mood, isNight };
  }
});

// src/pets.js
var require_pets = __commonJS({
  "src/pets.js"(exports2, module2) {
    var { newPet, advance, restUntil } = require_pet();
    var PETS = [{ id: "cat", name: "Simba" }, { id: "dog", name: "Cleo" }, { id: "bunny", name: "Charlie" }, { id: "turtle", name: "Fred" }];
    var isPet = (saved) => {
      const { food, updated, xp = 0 } = saved || {};
      return [food, updated, xp].every(Number.isFinite);
    };
    function openSave(data) {
      if (isPet(data)) return { current: "cat", pets: { cat: data } };
      const pets = data && data.pets;
      if (!pets || typeof pets !== "object" || !Object.keys(pets).length || !Object.values(pets).every(isPet) || !isPet(pets[data.current])) return null;
      return { current: data.current, pets, ...Array.isArray(data.out) && { out: data.out }, ...data.dance === false && { dance: false } };
    }
    var isKnown = (id) => PETS.some((pet) => pet.id === id);
    var onShow = ({ current, out = [current] }) => out.filter(isKnown);
    var wake = (pet, now) => restUntil({ ...newPet(now), ...pet }, now);
    function moveIn(home, now) {
      const pets = { ...home?.pets };
      const out = home ? onShow(home).filter((id) => pets[id]) : [];
      for (const id of out) pets[id] = advance({ ...newPet(now), ...pets[id] }, now);
      const current = isKnown(home?.current) ? home.current : PETS[0].id;
      if (!out.includes(current)) pets[current] = wake(pets[current], now);
      return { current, pets };
    }
    function switchTo(home, id, now) {
      const pets = { ...home.pets };
      for (const shown of onShow(home)) pets[shown] = advance(pets[shown], now);
      return { current: id, pets: { ...pets, [id]: wake(pets[id], now) } };
    }
    function onlyPet(home, id, now) {
      const pet = moveIn(home, now).pets[id];
      return { current: id, pets: { [id]: onShow(home).includes(id) ? pet : wake(pet, now) } };
    }
    var nextPet = (current, list = PETS) => list[(list.findIndex(({ id }) => id === current) + 1) % list.length].id;
    var firstFree = (taken) => (PETS.find(({ id }) => !taken.includes(id)) || PETS[0]).id;
    var nameOf = (id) => PETS.find((pet) => pet.id === id)?.name || id;
    module2.exports = { PETS, isKnown, openSave, wake, moveIn, onlyPet, switchTo, nextPet, firstFree, nameOf };
  }
});

// src/save.js
var require_save = __commonJS({
  "src/save.js"(exports2, module2) {
    var fs2 = require("node:fs");
    var { openSave } = require_pets();
    var BACKUP_EVERY_MS = 60 * 6e4;
    var lastBackup = /* @__PURE__ */ new Map();
    function writeSafely2(file2, text) {
      const temp = `${file2}.tmp`;
      const handle = fs2.openSync(temp, "w");
      try {
        fs2.writeSync(handle, text);
        fs2.fsyncSync(handle);
      } finally {
        fs2.closeSync(handle);
      }
      fs2.renameSync(temp, file2);
    }
    function read2(file2) {
      try {
        return openSave(JSON.parse(fs2.readFileSync(file2, "utf8")));
      } catch {
        return null;
      }
    }
    function loadSave(file2) {
      const saved = read2(file2);
      if (saved) return saved;
      try {
        if (fs2.existsSync(file2)) fs2.copyFileSync(file2, `${file2}.damaged`);
      } catch {
      }
      return read2(`${file2}.bak`);
    }
    function keepCopy(file2, home, now = Date.now()) {
      const copy = `${file2.replace(/\.json$/, "")}-replaced-${now}.json`;
      writeSafely2(copy, JSON.stringify(home));
      return copy;
    }
    function writeSave(file2, home, now = Date.now(), backupNow = false) {
      const text = JSON.stringify(home);
      try {
        writeSafely2(file2, text);
      } catch {
      }
      if (!backupNow && now - (lastBackup.get(file2) || 0) < BACKUP_EVERY_MS) return;
      try {
        writeSafely2(`${file2}.bak`, text);
        lastBackup.set(file2, now);
      } catch {
      }
    }
    module2.exports = { loadSave, writeSave, writeSafely: writeSafely2, keepCopy };
  }
});

// src/fill-in.js
var { spawn } = require("node:child_process");
var fs = require("node:fs");
var { fillLayout, read } = require_fill();
var { writeSafely } = require_save();
var { file, mark, size, backup, app } = JSON.parse(process.argv[2]);
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var running = () => {
  try {
    process.kill(app.pid, 0);
    return true;
  } catch {
    return false;
  }
};
(async () => {
  await sleep(1500);
  try {
    process.kill(app.pid);
    for (let i = 0; running() && i < 50; i++) await sleep(200);
    await sleep(1e3);
    if (!running()) {
      const { layout } = fillLayout(read(file), mark, size);
      if (layout) {
        fs.copyFileSync(file, backup);
        writeSafely(file, JSON.stringify(layout, null, 4));
      }
    }
  } catch {
  } finally {
    if (!running()) {
      const [command, args] = app.file.endsWith(".js") ? [process.execPath, [app.file]] : ["explorer.exe", [app.file]];
      spawn(command, args, { detached: true, stdio: "ignore" }).unref();
    }
  }
})();
