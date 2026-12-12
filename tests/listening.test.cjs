const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createStation } = require('../src/listening.js');

// Deliberately use a different order to exercise stable public IDs.
const tracks = [11, 1, 9, 2].map(id => ({ src: `assets/audio/${id}.mp3`, seconds: 240 }));
function memory(values = {}) {
  return { getItem: key => values[key] ?? null, setItem: (key, value) => { values[key] = value; } };
}

test('Shared links override a local bookmark without changing it, even after reordering', () => {
  const storage = memory({ trackIndex: '3' });
  const player = createStation(tracks, storage);
  assert.deepEqual(player.restore(''), { number: 3, seconds: 0 });
  assert.equal(player.fragment(3, 108.9), '#track=9&t=108');
  player.remember(1, 73.9);
  assert.deepEqual(player.restore('#track=9&t=108'), { number: 3, seconds: 108 });
  assert.deepEqual(player.restore('#track=11'), { number: 1, seconds: 0 });
  assert.deepEqual(player.restore('#track=2&t=240'), { number: 4, seconds: 0 });
  assert.deepEqual(createStation([...tracks].reverse(), storage).restore(''), { number: 4, seconds: 73 });
  for (const invalid of ['#homeContent', '#track=0', '#track=5', '#track=9&t=-1', '#track=9&t=1.5']) {
    assert.equal(player.parse(invalid), null);
    assert.deepEqual(player.restore(invalid), { number: 1, seconds: 73 });
  }
  for (const time of [0, 4.9, 235, 9999, NaN]) {
    player.remember(3, time);
    assert.deepEqual(player.restore(''), { number: 3, seconds: 0 });
  }
});

test('List wraps in both directions, repeat-one applies only to natural endings', () => {
  const storage = memory({ playMode: 'unknown', trackIndex: '1.5' });
  const player = createStation(tracks, storage);
  assert.equal(player.mode(), 'list');
  assert.equal(player.restore('').number, 1);
  assert.equal(player.step(4, 1, true), 1);
  assert.equal(player.step(1, -1), 4);
  assert.equal(player.cycle(), 'one');
  assert.equal(createStation(tracks, storage).mode(), 'one');
  assert.equal(player.step(2, 1, true), 2);
  assert.equal(player.step(2, 1), 3);
  assert.equal(player.step(2, -1), 1);
  assert.equal(player.cycle(), 'shuffle');
  assert.equal(player.cycle(), 'list');
});

test('Shuffle deals complete rounds without repeats across boundaries and honours Back/Next', () => {
  for (const sample of [0, .42, .999999]) {
    const player = createStation(tracks, memory({ playMode: 'shuffle' }), () => sample);
    const order = [2];
    while (order.length < 6 * tracks.length) {
      const last = order.at(-1);
      const next = player.step(last, 1);
      assert.notEqual(next, last);
      assert.equal(player.step(next, -1), last);
      assert.equal(player.step(last, 1), next);
      order.push(next);
    }
    for (let i = 0; i < order.length; i += tracks.length) {
      assert.deepEqual(order.slice(i, i + tracks.length).sort(), [1, 2, 3, 4]);
    }
    player.reset();
    const previous = player.step(3, -1);
    assert.notEqual(previous, 3);
    assert.equal(player.step(previous, 1), 3);
  }
  assert.equal(createStation(tracks.slice(0, 1), memory({ playMode: 'shuffle' })).step(1, 1), 1);
});
