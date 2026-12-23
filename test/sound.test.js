import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSound } from '../js/sound.js';

/** 発音の回数と開始周波数を記録する、最小限のAudioContext */
function fakeAudio({ state = 'running', resume = () => Promise.resolve() } = {}) {
  const log = { created: 0, resumed: 0, startFrequencies: [], started: 0 };
  const param = (onStart) => ({
    setValueAtTime: (v) => onStart?.(v),
    exponentialRampToValueAtTime() {},
  });
  class FakeAudioContext {
    constructor() { log.created++; this.state = state; this.currentTime = 0; this.destination = {}; }
    resume() { log.resumed++; return resume(); }
    createOscillator() {
      return {
        frequency: param((v) => log.startFrequencies.push(v)),
        connect: (node) => node,
        start: () => { log.started++; },
        stop() {},
      };
    }
    createGain() { return { gain: param(), connect: (node) => node }; }
    createBiquadFilter() { return { frequency: param(), connect: (node) => node }; }
  }
  return { log, FakeAudioContext };
}

test('消したときと逃したときに音が鳴る', () => {
  const { log, FakeAudioContext } = fakeAudio();
  const sound = createSound(FakeAudioContext);
  sound.unlock();
  sound.pop('big');
  sound.miss();
  assert.equal(log.started, 2);
});

test('popは小さいうんちほど高い', () => {
  const { log, FakeAudioContext } = fakeAudio();
  const sound = createSound(FakeAudioContext);
  sound.unlock();
  for (const id of ['big', 'normal', 'small', 'mini', 'micro']) sound.pop(id);
  assert.deepEqual(log.startFrequencies, [300, 400, 520, 680, 900]);
});

test('オフなら鳴らず、オンに戻すと鳴る', () => {
  const { log, FakeAudioContext } = fakeAudio();
  const sound = createSound(FakeAudioContext);
  sound.unlock();
  sound.enabled = false;
  sound.pop('big');
  sound.miss();
  assert.equal(log.started, 0);
  sound.enabled = true;
  sound.pop('big');
  assert.equal(log.started, 1);
});

test('停止状態ならunlockのたびに復帰を試み、作り直さない', () => {
  const { log, FakeAudioContext } = fakeAudio({ state: 'suspended' });
  const sound = createSound(FakeAudioContext);
  sound.unlock();
  sound.unlock();
  assert.equal(log.created, 1);
  assert.equal(log.resumed, 2);
});

test('停止中の音は、復帰時にまとめて鳴らないよう捨てる', () => {
  const { log, FakeAudioContext } = fakeAudio({ state: 'suspended' });
  const sound = createSound(FakeAudioContext);
  sound.unlock();
  sound.pop('big');
  sound.miss();
  assert.equal(log.started, 0);
});

test('音が使えない環境でも例外を出さない', async () => {
  class Unavailable { constructor() { throw new Error('no audio device'); } }
  const rejected = fakeAudio({ state: 'suspended', resume: () => Promise.reject(new Error('blocked')) });
  for (const Ctx of [undefined, null, Unavailable, rejected.FakeAudioContext]) {
    const sound = createSound(Ctx);
    sound.pop('big'); // unlock前
    sound.unlock();
    sound.pop('micro');
    sound.miss();
  }
  await new Promise((r) => setImmediate(r)); // 未処理のrejectionがあればここで失敗する
});
