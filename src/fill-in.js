// Runs by itself for a few seconds: closes Control Deck, adds the missing pet keys to the saved layout, opens it again.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const { fillLayout, read } = require('./fill');
const { writeSafely } = require('./save');

const { file, mark, size, backup, app } = JSON.parse(process.argv[2]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const running = () => { try { process.kill(app.pid, 0); return true; } catch { return false; } };

(async () => {
  await sleep(1500); // time to read the message in the options
  try {
    process.kill(app.pid);
    for (let i = 0; running() && i < 50; i++) await sleep(200);
    await sleep(1000);
    if (!running()) {
      const { layout } = fillLayout(read(file), mark, size); // read again: it may have been saved since
      if (layout) {
        fs.copyFileSync(file, backup);
        writeSafely(file, JSON.stringify(layout, null, 4));
      }
    }
  } catch {} finally {
    if (!running()) {
      const [command, args] = app.file.endsWith('.js') ? [process.execPath, [app.file]] : ['explorer.exe', [app.file]];
      spawn(command, args, { detached: true, stdio: 'ignore' }).unref();
    }
  }
})();
