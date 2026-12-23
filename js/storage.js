const PREFIX = 'unchi-quick-tap:';

/** localStorageが使えない環境(プライベートモード等)では、開いている間だけメモリに保持する */
export function createStorage(getBackend = () => globalThis.localStorage) {
  const memory = new Map();

  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      return getBackend().getItem(PREFIX + key);
    } catch {
      return null;
    }
  }

  function write(key, value) {
    memory.set(key, value);
    try {
      getBackend().setItem(PREFIX + key, value);
    } catch {
      // メモリ上の値で続ける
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
