// Stands in for music.ps1 and Spotify's own tool in tests. DECKPET_WORLD is a file that says what's playing.
const fs = require('node:fs');
const read = () => { try { return JSON.parse(fs.readFileSync(process.env.DECKPET_WORLD, 'utf8')); } catch { return null; } };
const [command] = process.argv.slice(2);
if (command === 'now-playing') console.log(JSON.stringify({ currently_playing: { uri: read().uri } }));
else if (command === 'lookup') console.log(JSON.stringify({ entities: [{ metadata: [{ field: 'bpm', value: read().bpm }] }] }));
else {
  fs.appendFileSync(`${process.env.DECKPET_WORLD}.log`, `${process.pid}\n`);
  let last = '';
  setInterval(() => {
    const world = read();
    if (!world) return;
    if (world.crash) process.exit(1);
    const line = world.garbage ? 'not json' : JSON.stringify(world.playing ? { playing: true, song: world.song || 1 } : { playing: false });
    if (line !== last) console.log(line);
    last = line;
  }, 50);
}
