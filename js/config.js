/** visual: 見た目の大きさ(px)、hit: タップ判定の大きさ(px)、weight: 出現率(%) */
export const SIZES = [
  { id: 'big', points: 1, visual: 120, hit: 132, weight: 25 },
  { id: 'normal', points: 2, visual: 88, hit: 100, weight: 25 },
  { id: 'small', points: 3, visual: 60, hit: 72, weight: 22 },
  { id: 'mini', points: 5, visual: 40, hit: 52, weight: 18 },
  { id: 'micro', points: 10, visual: 24, hit: 36, weight: 10 },
];

/** interval: 開始時の出現間隔(秒)、life: 開始時の消えるまでの時間(秒)、ramp: 10秒ごとの出現間隔の短縮率 */
export const LEVELS = [
  { id: 'easy', interval: 1.5, life: 3.0, ramp: 0.1 },
  { id: 'normal', interval: 1.1, life: 2.7, ramp: 0.09 },
  { id: 'hard', interval: 0.8, life: 2.4, ramp: 0.08 },
  { id: 'super', interval: 0.6, life: 2.2, ramp: 0.07 },
  { id: 'hell', interval: 0.45, life: 2.0, ramp: 0.05 },
];

export const MAX_MISSES = 3;
/** 消えるまでの時間は10秒ごとにこの倍率で短くなり、LIFE_MIN秒で止まる */
export const LIFE_DECAY = 0.97;
export const LIFE_MIN = 1.0;
export const DESIGN_COUNT = 10;
/** 1回のstepで進める上限(秒)。処理が止まった直後にまとめてミスになるのを防ぐ */
export const MAX_STEP = 0.1;
