const PREFIX = 'unchi-quick-tap:';

/** localStorageが使えない環境(プライベートモード等)では、開いている間だけメモリに保持する */
export function createStorage(getBackend = () => globalThis.localStorage) {
  const memory = new Map();
  const unsaved = new Set(); // 保存に失敗し、メモリの値の方が新しいキー

  function read(key) {
    if (!unsaved.has(key)) {
      try {
        return getBackend().getItem(PREFIX + key);
      } catch {
        // メモリの値を使う
      }
    }
    return memory.get(key) ?? null;
  }

  function write(key, value) {
    memory.set(key, value);
    try {
      getBackend().setItem(PREFIX + key, value);
      unsaved.delete(key);
    } catch {
      unsaved.add(key);
    }
  }

  function getBest(levelId) {
    const raw = read(`best:${levelId}`);
    return /^\d+$/.test(raw ?? '') ? Number(raw) : null;
  }

  return {
    getBest,
    submit(levelId, score) {
      if (score <= (getBest(levelId) ?? 0)) return false;
      write(`best:${levelId}`, String(score));
      return true;
    },
    getSound: () => read('sound') !== 'off',
    setSound: (on) => write('sound', on ? 'on' : 'off'),
  };
}
