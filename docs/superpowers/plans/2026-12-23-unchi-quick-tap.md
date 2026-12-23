# うんちクイックタップ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** うんちを消える前にタップして得点を稼ぐ、1〜3分の一人用Webゲームを作る。

**Architecture:** ルールは画面に依存しない `game.js` に置き、経過時間を渡すと出来事(出現・ミス・終了)を返す。`main.js` がそれをDOM、CSSアニメーション、効果音に変換する。保存と音は独立したモジュールにする。

**Tech Stack:** HTML / CSS / JavaScript (ES modules)、SVG、Web Audio API、`node --test`

**Spec:** `docs/superpowers/specs/2026-12-23-unchi-quick-tap-design.md`

## Global Constraints

- 外部ライブラリなし、ビルドなし。`main` ブランチのルートからGitHub Pagesで公開する。パスはすべて相対パス
- 画面の文言は日本語。難易度名は `easy` `normal` `hard` `super` `hell`、カウントダウンは `3` `2` `1` `Start!`
- 音声ファイル、画像ファイルは使わない
- 見た目は汚さより可愛さを優先したポップな方向
- 作業は `feature/game` ブランチで行う。時間の単位は秒、長さの単位はpx

## Review Focus

1. プレイ中にスマホを回転する → うんちが画面外に取り残されず、タップできる位置に収まる (Task 1)
2. 別タブから戻る、または処理が一瞬止まる → まとめてミスにならない (Task 1)
3. 同じうんちを2本指や連打で叩く、消えた後やゲームオーバー後に叩く → 得点は一度だけ、または入らない (Task 1)
4. localStorageが使えない、または壊れた値が入っている → エラーにならず、ベストなしとして遊べる (Task 2)
5. Web Audioが使えない、またはスマホで音が停止状態になっている → ゲームは止まらず、次の操作で音が復帰する (Task 2)

---

### Task 1: ゲームのルール

**Files:**
- Create: `package.json` (`private: true`、`type: "module"`、`scripts.test: "node --test"`)、`js/config.js`、`js/game.js`
- Test: `test/game.test.js`

**Interfaces (Produces):**
- `config.js`: `SIZES: {id, points, visual, hit, weight}[]`、`LEVELS: {id, interval, life, ramp}[]`、`MAX_MISSES = 3`、`LIFE_DECAY = 0.97`、`LIFE_MIN = 1.0`、`DESIGN_COUNT = 10`、`MAX_STEP = 0.1`
- `game.js`:
  - `spawnInterval(level, t): number` = `interval * (1 - ramp) ** (t / 10)`
  - `lifeTime(level, t): number` = `max(LIFE_MIN, life * LIFE_DECAY ** (t / 10))`
  - `createGame({level, width, height, rng = Math.random}): Game`
  - `Game`: 読み取り用の `score` `misses` `over` `elapsed` `items: Map<number, Item>`、メソッド `step(dt): Event[]`、`tap(id): Item | null`、`resize(width, height): void`
  - `Item`: `{id, size, design, x, y, bornAt, life}`。`size` は `SIZES` の要素、`design` は0〜9、`x` `y` は中心座標
  - `Event`: `{type: 'spawn' | 'miss', item}` または `{type: 'over'}`

`config.js` の値:

| size | points | visual | hit | weight |
|---|---|---|---|---|
| big | 1 | 120 | 132 | 25 |
| normal | 2 | 88 | 100 | 25 |
| small | 3 | 60 | 72 | 22 |
| mini | 5 | 40 | 52 | 18 |
| micro | 10 | 24 | 36 | 10 |

| level | interval | life | ramp |
|---|---|---|---|
| easy | 1.5 | 3.0 | 0.10 |
| normal | 1.1 | 2.7 | 0.09 |
| hard | 0.8 | 2.4 | 0.08 |
| super | 0.6 | 2.2 | 0.07 |
| hell | 0.45 | 2.0 | 0.05 |

- [ ] **Step 1: ブランチを作る** — `git switch -c feature/game`

- [ ] **Step 2: 失敗するテストを書く**

共通の補助関数: `run(game, seconds)` は `step(0.05)` を繰り返し、全イベントを返す。`rng` は固定シードの簡単な乱数を使う。

```js
test('加速の計算', () => {
  assert.equal(spawnInterval(easy, 0), 1.5);
  assert.ok(Math.abs(spawnInterval(easy, 10) - 1.35) < 1e-9);
  assert.ok(Math.abs(lifeTime(easy, 10) - 2.91) < 1e-9);
  assert.equal(lifeTime(hell, 10000), 1.0);
});
test('最初のstepで1個目が出る', () => {
  assert.equal(game.step(0.05).filter(e => e.type === 'spawn').length, 1);
});
test('出現率は重みどおり', () => {
  // 出るたびにtapしながらhellを進め、2000個以上集計。各sizeの割合が weight/100 の ±0.04 以内
  // designは0〜9がすべて出る
});
test('タップで大きさどおりの得点が入り、ミスにならない', () => {
  assert.equal(game.tap(item.id), item);
  assert.equal(game.score, item.size.points);
  // その後 item についての miss イベントは出ない
});
test('同じうんちの2回目、存在しないid、終了後のtapはnullで得点は変わらない', () => {});
test('3回の自然消滅で終了', () => {
  // 放置: missイベントが3つ、最後がover。game.misses === 3、game.over === true
  // 終了後の step は [] を返し、elapsed も進まない
});
test('1回のstepは最大0.1秒しか進まない', () => {
  game.step(60);
  assert.ok(Math.abs(game.elapsed - 0.1) < 1e-9);
  assert.equal(game.misses, 0);
});
test('出現位置は判定ごと画面内', () => {
  // 320x480で200個: hit/2 <= x <= width - hit/2、yも同様
});
test('空きがあれば重ならない', () => {
  // 1200x800のeasyで30秒、tapしながら進める: 出現時、既存itemとの中心距離 >= (hitの和)/2
});
test('resizeで画面内に収まる', () => {
  game.resize(320, 480); // 1200x800から
  // 全itemが上と同じ範囲条件を満たす
});
```

- [ ] **Step 3: 失敗を確認** — `node --test`。モジュールが見つからず失敗すること

- [ ] **Step 4: `config.js` と `game.js` を実装**

位置決めは最大20回抽選し、重ならない位置が出たらそれを採用する。なければ、既存のうんちとの隙間が最も大きい候補を使う。次の出現時刻は、直前の出現時刻に `spawnInterval` を足して決める。1回のstepでは消滅を先に、出現を後に処理し、3ミス目で即座に打ち切る。

- [ ] **Step 5: 成功を確認** — `node --test`。全件PASS
- [ ] **Step 6: コミット** — `feat: add game rules`

### Task 2: 保存と効果音

**Files:**
- Create: `js/storage.js`、`js/sound.js`
- Test: `test/storage.test.js`、`test/sound.test.js`

**Interfaces (Produces):**
- `createStorage(getBackend = () => globalThis.localStorage)`: `{getBest(levelId): number | null, submit(levelId, score): boolean, getSound(): boolean, setSound(on): void}`
  - `submit` は、保存済みのベストより高いとき(ベストなしの場合は1点以上のとき)だけ保存して `true` を返す
  - キーは `unchi-quick-tap:best:<levelId>` と `unchi-quick-tap:sound`(`on` / `off`、初期値はオン)
  - backendの取得や読み書きに失敗したらメモリ上の値で続ける
- `createSound(AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext)`: `{enabled, unlock(): void, pop(sizeId): void, miss(): void}`
  - `unlock` はAudioContextを作るか、`running` でなければ `resume()` する。`pop` と `miss` は `enabled` が偽なら何もしない

- [ ] **Step 1: 失敗するテストを書く**

```js
test('ベストは更新時だけ保存され、難易度ごとに独立', () => {
  assert.equal(s.getBest('easy'), null);
  assert.equal(s.submit('easy', 0), false);
  assert.equal(s.submit('easy', 10), true);
  assert.equal(s.submit('easy', 10), false);
  assert.equal(s.getBest('easy'), 10);
  assert.equal(s.getBest('hell'), null);
});
test('壊れた値はベストなし', () => {}); // 'abc', '-5', '' → null
test('backendの取得、getItem、setItemが例外でも動く', () => {
  // submit('easy', 10) === true の後、getBest('easy') === 10
});
test('音の設定は初期値オン、変更が次のインスタンスに残る', () => {});
test('AudioContextがない、または生成やresumeに失敗しても例外を出さない', () => {});
test('停止状態ならunlockでresumeを呼ぶ', () => {});
test('enabled=falseなら発音しない', () => {}); // 偽のAudioContextでcreateOscillatorの回数が0
test('popは小さいうんちほど高い', () => {}); // big < normal < small < mini < micro の開始周波数
```

- [ ] **Step 2: 失敗を確認** — `node --test`
- [ ] **Step 3: 実装**

popの開始周波数: big 300、normal 400、small 520、mini 680、micro 900 Hz。サイン波を0.12秒で開始周波数の2倍まで上げながら減衰させる。missはのこぎり波を0.3秒で160→70Hzに下げ、ローパス(500Hz)を通す。音量の最大値は0.25。`resume()` が返すPromiseの失敗も握って無視する。

- [ ] **Step 4: 成功を確認** — `node --test`。全件PASS
- [ ] **Step 5: コミット** — `feat: add storage and sound effects`

### Task 3: 画面と操作

**Files:**
- Create: `index.html`、`css/style.css`、`js/unchi.js`、`js/main.js`
- Modify: `README.md` (遊び方、手元での起動 `python3 -m http.server`、テスト `npm test`)
- Test: `test/unchi.test.js`、ブラウザでの確認

**Interfaces:**
- Consumes: Task 1と2のすべて
- Produces: `unchi.js` の `unchiSvg(design: number): string` (`viewBox="0 0 100 100"` のSVG文字列)

**絵柄10種類:** 0 にっこり、1 ウインク、2 びっくり、3 ねむい、4 おこり、5 ピンクでほっぺ、6 金色でキラキラ、7 王冠、8 サングラス、9 虹色。microの24pxでも輪郭で分かるよう、共通のとぐろ形に濃い縁取りを付ける。

**画面の状態:** `title → countdown → playing → result`。`countdown` と `playing` からは `paused` に移れる。

- [ ] **Step 1: 絵柄の失敗するテストを書く** — 0〜9がそれぞれ `<svg` で始まり、`viewBox="0 0 100 100"` を含み、10件すべて異なること。グラデーション等のidは、同じ絵柄を複数並べても壊れないよう使わないこと(` id="` を含まない)
- [ ] **Step 2: 失敗を確認し、`unchi.js` を実装して成功を確認** — `node --test`
- [ ] **Step 3: HTMLとCSSを作る**
  - 上部にスコア、♥3つ、音ボタン。その下の `#field` が残り全体を占め、`createGame` には `#field` の寸法を渡す(スコア表示と重ならない)
  - `100dvh`、`env(safe-area-inset-*)`、`viewport-fit=cover`。`#field` は `touch-action: none; user-select: none`、ボタンは `touch-action: manipulation`
  - うんちは `hit` の寸法の要素の中央に `visual` の寸法のSVG。残り時間30%で点滅
  - `prefers-reduced-motion: reduce` では動き、点滅、画面の赤いフラッシュを止め、消える直前は半透明で示す
- [ ] **Step 4: `main.js` を実装**
  - 難易度ボタン: `sound.unlock()` → `3` `2` `1` を各1秒、`Start!` を0.6秒 → `playing`。「もう一度」も同じ
  - `requestAnimationFrame` で `game.step(dt)` を呼び、イベントを反映。`#field` の `pointerdown` で `sound.unlock()` と `game.tap(id)`
  - 破壊: `sound.pop`、はじける動き、`+得点`。ミス: `sound.miss`、♥を減らす、赤いフラッシュ
  - 終了: `submit` が `true` なら「ベスト更新!」。結果のボタンは0.6秒間 `disabled`
  - `visibilitychange` で隠れたら `paused`、「タップで再開」を表示。再開時、`countdown` 中だった場合は `3` から、`playing` 中だった場合はそのまま続ける。一時停止中はCSSアニメーションも止める
  - `ResizeObserver` で `game.resize` を呼び、うんちの位置を更新
- [ ] **Step 5: ブラウザで確認** — `python3 -m http.server` で起動し、1280x800と375x667の両方で見る
  - `3 2 1 Start!` の間はうんちが出ない。開始直後に1個目が出る
  - タップで得点と「+得点」が出る。放置すると3ミスで結果画面。「もう一度」と「難易度を選ぶ」が動く
  - ベストが再読み込み後も残る。音の設定も残る
  - カウントダウン中とプレイ中のそれぞれで、隠れる → 再開が仕様どおり
  - プレイ中に375x667 → 667x375へ変更しても、うんちが画面内に収まる
  - コンソールのエラーが0件
- [ ] **Step 6: 全テストを実行** — `node --test`。全件PASS
- [ ] **Step 7: コミット** — `feat: add playable game UI`
