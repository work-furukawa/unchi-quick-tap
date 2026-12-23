import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, LEVELS } from '../js/config.js';
import { createGame, spawnInterval, lifeTime } from '../js/game.js';

const level = (id) => LEVELS.find((l) => l.id === id);

function seededRng(seed = 1) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const newGame = (id = 'easy', width = 1200, height = 800) =>
  createGame({ level: level(id), width, height, rng: seededRng() });

function run(game, seconds) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / 0.05); i++) events.push(...game.step(0.05));
  return events;
}

/** 出たうんちをすべて即座にタップしながら、count個出るまで進める */
function collectSpawns(game, count) {
  const items = [];
  for (const id of [...game.items.keys()]) game.tap(id);
  while (items.length < count) {
    assert.equal(game.over, false, '収集中にゲームが終わった');
    for (const e of game.step(0.05)) {
      if (e.type !== 'spawn') continue;
      items.push(e.item);
      game.tap(e.item.id);
    }
  }
  return items;
}

function assertInside(item, width, height) {
  const r = item.size.hit / 2;
  assert.ok(item.x >= r && item.x <= width - r, `x=${item.x} r=${r}`);
  assert.ok(item.y >= r && item.y <= height - r, `y=${item.y} r=${r}`);
}

test('大きさごとの得点', () => {
  assert.deepEqual(
    SIZES.map((s) => [s.id, s.points]),
    [['big', 1], ['normal', 2], ['small', 3], ['mini', 5], ['micro', 10]],
  );
});

test('加速の計算', () => {
  assert.equal(spawnInterval(level('easy'), 0), 1.5);
  assert.ok(Math.abs(spawnInterval(level('easy'), 10) - 1.35) < 1e-9);
  assert.ok(Math.abs(lifeTime(level('easy'), 10) - 2.91) < 1e-9);
  assert.equal(lifeTime(level('hell'), 10000), 1.0);
});

test('難易度が上がるほど、出る間隔も消えるまでも短く、同時に出る数は多い', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), ['easy', 'normal', 'hard', 'super', 'hell']);
  for (let i = 1; i < LEVELS.length; i++) {
    const [a, b] = [LEVELS[i - 1], LEVELS[i]];
    assert.ok(b.interval < a.interval);
    assert.ok(b.life < a.life);
    assert.ok(b.life / b.interval > a.life / a.interval);
  }
});

test('最初のstepで1個目が出て、次は出現間隔のあとに出る', () => {
  const game = newGame();
  const spawns = (events) => events.filter((e) => e.type === 'spawn').length;
  assert.equal(spawns(game.step(0.05)), 1);
  assert.equal(spawns(run(game, 1.4)), 0);
  assert.equal(spawns(run(game, 0.2)), 1);
});

test('出現率は重みどおりで、絵柄は10種類すべて出る', () => {
  const items = collectSpawns(newGame('hell'), 2000);
  for (const size of SIZES) {
    const share = items.filter((i) => i.size === size).length / items.length;
    assert.ok(Math.abs(share - size.weight / 100) < 0.04, `${size.id}: ${share}`);
  }
  assert.deepEqual([...new Set(items.map((i) => i.design))].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('タップで大きさどおりの得点が入り、ミスにならない', () => {
  const game = newGame();
  const { item } = game.step(0.05)[0];
  assert.equal(game.tap(item.id), item);
  assert.equal(game.score, item.size.points);
  assert.equal(game.items.size, 0);
  const missed = run(game, 4).filter((e) => e.type === 'miss').map((e) => e.item.id);
  assert.ok(!missed.includes(item.id));
});

test('同じうんちの2回目や存在しないidでは得点が入らない', () => {
  const game = newGame();
  const { item } = game.step(0.05)[0];
  game.tap(item.id);
  assert.equal(game.tap(item.id), null);
  assert.equal(game.tap(999), null);
  assert.equal(game.score, item.size.points);
});

test('3回の自然消滅で終了し、以後は何も起きない', () => {
  const game = newGame();
  const events = run(game, 20);
  assert.equal(events.filter((e) => e.type === 'miss').length, 3);
  assert.equal(events.at(-1).type, 'over');
  assert.equal(game.misses, 3);
  assert.equal(game.over, true);

  const { elapsed } = game;
  assert.deepEqual(game.step(0.05), []);
  assert.equal(game.elapsed, elapsed);
  const left = [...game.items.keys()];
  assert.ok(left.length > 0);
  assert.equal(game.tap(left[0]), null);
  assert.equal(game.score, 0);
});

test('1回のstepは最大0.1秒しか進まない', () => {
  const game = newGame();
  game.step(60);
  assert.ok(Math.abs(game.elapsed - 0.1) < 1e-9);
  assert.equal(game.misses, 0);
});

test('出現位置は当たり判定ごと画面内', () => {
  for (const item of collectSpawns(newGame('hell', 320, 480), 200)) assertInside(item, 320, 480);
});

test('空きがあれば既存のうんちと重ならない', () => {
  const game = newGame();
  let compared = 0;
  for (let i = 0; i < 600; i++) {
    for (const e of game.step(0.05)) {
      if (e.type !== 'spawn') continue;
      for (const other of game.items.values()) {
        if (other === e.item) continue;
        compared++;
        const distance = Math.hypot(other.x - e.item.x, other.y - e.item.y);
        assert.ok(distance >= (other.size.hit + e.item.size.hit) / 2);
      }
    }
    // 2個残して古いものから消し、ミスを出さずに進める
    const ids = [...game.items.keys()];
    if (ids.length > 2) game.tap(ids[0]);
    for (const item of game.items.values()) {
      if (game.elapsed - item.bornAt > item.life - 0.2) game.tap(item.id);
    }
  }
  assert.ok(compared > 20);
});

test('resizeで全てのうんちが画面内に収まる', () => {
  const game = newGame('hell');
  run(game, 1.5);
  assert.ok(game.items.size >= 3);
  game.resize(320, 480);
  for (const item of game.items.values()) assertInside(item, 320, 480);
  for (const item of collectSpawns(game, 20)) assertInside(item, 320, 480);
});
