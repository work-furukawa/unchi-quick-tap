import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from '../js/storage.js';

function memoryBackend(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
  };
}
const fail = () => { throw new Error('storage unavailable'); };

test('ベストは更新時だけ保存され、難易度ごとに独立', () => {
  const backend = memoryBackend();
  const s = createStorage(() => backend);
  assert.equal(s.getBest('easy'), null);
  assert.equal(s.submit('easy', 0), false);
  assert.equal(s.getBest('easy'), null);
  assert.equal(s.submit('easy', 10), true);
  assert.equal(s.submit('easy', 10), false);
  assert.equal(s.submit('easy', 9), false);
  assert.equal(s.getBest('easy'), 10);
  assert.equal(s.getBest('hell'), null);
});

test('ベストと音の設定は次に開いたときも残る', () => {
  const backend = memoryBackend();
  const first = createStorage(() => backend);
  assert.equal(first.getSound(), true);
  first.submit('hard', 42);
  first.setSound(false);
  const second = createStorage(() => backend);
  assert.equal(second.getBest('hard'), 42);
  assert.equal(second.getSound(), false);
  second.setSound(true);
  assert.equal(createStorage(() => backend).getSound(), true);
});

test('別のタブで出た高いベストを、低い得点で上書きしない', () => {
  const backend = memoryBackend();
  const tabA = createStorage(() => backend);
  const tabB = createStorage(() => backend);
  tabA.submit('easy', 50);
  tabB.submit('easy', 100);
  assert.equal(tabA.submit('easy', 60), false);
  assert.equal(tabA.getBest('easy'), 100);
});

test('壊れたベストはなしとして扱い、上書きできる', () => {
  for (const bad of ['abc', '-5', '', '1.5', 'Infinity', 'null']) {
    const backend = memoryBackend({ 'unchi-quick-tap:best:easy': bad });
    const s = createStorage(() => backend);
    assert.equal(s.getBest('easy'), null, bad);
    assert.equal(s.submit('easy', 3), true, bad);
    assert.equal(s.getBest('easy'), 3, bad);
  }
});

const broken = {
  取得: fail,
  未対応: () => undefined,
  読み込み: () => ({ getItem: fail, setItem() {} }),
  書き込み: () => ({ getItem: () => null, setItem: fail }),
};
for (const [name, getBackend] of Object.entries(broken)) {
  test(`保存先の${name}で失敗しても、その場では記録できる`, () => {
    const s = createStorage(getBackend);
    assert.equal(s.getBest('easy'), null);
    assert.equal(s.getSound(), true);
    assert.equal(s.submit('easy', 10), true);
    assert.equal(s.getBest('easy'), 10);
    s.setSound(false);
    assert.equal(s.getSound(), false);
  });
}

test('きせかえの選択は残り、ない値や知らない値なら先頭になる', () => {
  const backend = memoryBackend();
  const ids = ['toilet', 'park', 'lake'];
  const s = createStorage(() => backend);
  assert.equal(s.getChoice('background', ids), 'toilet');
  s.setChoice('background', 'lake');
  assert.equal(createStorage(() => backend).getChoice('background', ids), 'lake');
  assert.equal(s.getChoice('effect', ['none', 'explode']), 'none');
  s.setChoice('background', 'moon');
  assert.equal(s.getChoice('background', ids), 'toilet');
});
