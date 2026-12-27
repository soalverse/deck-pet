// Works out which of the nine spots each key is, from where the keys sit on the deck.
// Control Deck counts rows from the bottom (seen on the D6), so the highest row is the top one.
function assignSlots(tiles) {
  if (tiles.size === 1) return new Map([[[...tiles.keys()][0], 4]]); // a single key is just Simba
  const placed = [...tiles].filter(([, at]) => at && Number.isFinite(at.column) && Number.isFinite(at.row));
  if (!placed.length) return new Map([...tiles.keys()].slice(0, 9).map((context, i) => [context, i]));
  const left = Math.min(...placed.map(([, at]) => at.column));
  const top = Math.max(...placed.map(([, at]) => at.row));
  return new Map(placed
    .filter(([, at]) => at.column - left < 3 && top - at.row < 3)
    .map(([context, at]) => [context, (top - at.row) * 3 + (at.column - left)]));
}

module.exports = { assignSlots };
