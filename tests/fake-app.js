// Stands in for Control Deck in tests: notes when it's opened, then waits to be closed.
require('node:fs').appendFileSync(`${__filename}.log`, `${process.pid}\n`);
setTimeout(() => {}, 30000);
