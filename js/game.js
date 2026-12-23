import { SIZES, MAX_MISSES, LIFE_DECAY, LIFE_MIN, DESIGN_COUNT, MAX_STEP } from './config.js';

const PLACEMENT_TRIES = 20;
const TOTAL_WEIGHT = SIZES.reduce((sum, s) => sum + s.weight, 0);

export const spawnInterval = (level, t) => level.interval * (1 - level.ramp) ** (t / 10);

export const lifeTime = (level, t) => Math.max(LIFE_MIN, level.life * LIFE_DECAY ** (t / 10));

/** 当たり判定が 0〜length に収まるように中心座標を寄せる */
function clampCenter(value, hit, length) {
  if (length <= hit) return length / 2;
  return Math.min(Math.max(value, hit / 2), length - hit / 2);
}

export function createGame({ level, width, height, rng = Math.random }) {
  const items = new Map();
  let score = 0;
  let misses = 0;
  let over = false;
  let elapsed = 0;
  let nextSpawnAt = 0;
  let nextId = 1;

  function pickSize() {
    let r = rng() * TOTAL_WEIGHT;
    return SIZES.find((s) => (r -= s.weight) < 0) ?? SIZES[0];
  }

  /** 他のうんちとの隙間のうち最小のもの。負なら重なっている */
  function clearance(x, y, hit) {
    let min = Infinity;
    for (const o of items.values()) {
      min = Math.min(min, Math.hypot(o.x - x, o.y - y) - (o.size.hit + hit) / 2);
    }
    return min;
  }

  function pickPosition(hit) {
    let best = null;
    for (let i = 0; i < PLACEMENT_TRIES; i++) {
      const x = clampCenter(hit / 2 + rng() * (width - hit), hit, width);
      const y = clampCenter(hit / 2 + rng() * (height - hit), hit, height);
      const gap = clearance(x, y, hit);
      if (gap >= 0) return { x, y };
      if (!best || gap > best.gap) best = { x, y, gap };
    }
    return { x: best.x, y: best.y };
  }

  function spawn() {
    const size = pickSize();
    const design = Math.floor(rng() * DESIGN_COUNT);
    const item = {
      id: nextId++,
      size,
      design,
      ...pickPosition(size.hit),
      bornAt: elapsed,
      life: lifeTime(level, elapsed),
    };
    items.set(item.id, item);
    return item;
  }

  return {
    get score() { return score; },
    get misses() { return misses; },
    get over() { return over; },
    get elapsed() { return elapsed; },
    items,

    step(dt) {
      if (over) return [];
      elapsed += Math.min(dt, MAX_STEP);
      const events = [];

      for (const item of [...items.values()]) {
        if (elapsed < item.bornAt + item.life) continue;
        items.delete(item.id);
        misses++;
        events.push({ type: 'miss', item });
        if (misses >= MAX_MISSES) {
          over = true;
          events.push({ type: 'over' });
          return events;
        }
      }

      while (elapsed >= nextSpawnAt) {
        events.push({ type: 'spawn', item: spawn() });
        nextSpawnAt += spawnInterval(level, nextSpawnAt);
      }
      return events;
    },

    tap(id) {
      const item = items.get(id);
      if (over || !item) return null;
      items.delete(id);
      score += item.size.points;
      return item;
    },

    resize(newWidth, newHeight) {
      width = newWidth;
      height = newHeight;
      for (const item of items.values()) {
        item.x = clampCenter(item.x, item.size.hit, width);
        item.y = clampCenter(item.y, item.size.hit, height);
      }
    },
  };
}
