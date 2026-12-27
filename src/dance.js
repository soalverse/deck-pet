// How a pet dances: eight beats of swaying, four of hopping, four of head bobbing, and round again.
// beat counts up with the music, fractions included. A sad pet only sways, and keeps its sad face.
const ROUND = 16;

function danceMove(beat, sad) {
  const side = Math.sin(beat * Math.PI); // left on one beat, right on the next
  const dip = Math.abs(Math.cos(beat * Math.PI)); // lowest on the beat
  const at = beat % ROUND;
  if (sad) return { headphones: true, lean: side * 1.6, squash: dip * 0.6 };
  const move = { headphones: true, eyes: 'happy', mouth: 'smile', tail: Math.round(side + 1) };
  if (at < 8) return { ...move, lean: side * 3.4, squash: dip * 1.6, step: Math.abs(side) < 0.5 ? 0 : side > 0 ? 1 : 2, head: { x: 24, y: 19, turn: side * 0.1 } };
  if (at < 12) return { ...move, mouth: 'open', up: Math.round((1 - dip) * 3), squash: dip > 0.8 ? 1.8 : 0, tail: Math.floor(beat * 2) % 2 * 2 };
  return { ...move, head: { x: 24 + side * 1.4, y: 19 + dip * 0.8, turn: side * 0.24 }, squash: dip * 0.8 };
}

// Very fast and very slow songs are danced at half or double time, so the keys can keep up.
function danceTempo(bpm) {
  let tempo = Number(bpm);
  if (!Number.isFinite(tempo) || tempo < 30 || tempo > 400) return 100;
  while (tempo > 140) tempo /= 2;
  while (tempo < 70) tempo *= 2;
  return tempo;
}

module.exports = { danceMove, danceTempo };
