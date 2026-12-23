import { BACKGROUNDS } from './backgrounds.js';
import { LEVELS, MAX_MISSES } from './config.js';
import { EFFECTS, effectSvg } from './effects.js';
import { createGame } from './game.js';
import { createSound } from './sound.js';
import { createStorage } from './storage.js';
import { unchiColor, unchiSvg } from './unchi.js';

const COUNTDOWN = [['3', 1000], ['2', 1000], ['1', 1000], ['Start!', 600]];
const EXPIRING_FROM = 0.7; // 寿命のこの割合を過ぎたら点滅
const EFFECT_MS = 600;
const RESULT_LOCK_MS = 600;
const EFFECT_SCALE = 1.8; // うんちの見た目に対する演出の大きさ

const $ = (id) => document.getElementById(id);
const field = $('field');
const storage = createStorage();
const sound = createSound();
sound.enabled = storage.getSound();

const BACKGROUND_IDS = BACKGROUNDS.map((b) => b.id);
const EFFECT_IDS = EFFECTS.map((e) => e.id);
let effectId = storage.getChoice('effect', EFFECT_IDS);

let phase = 'title'; // title | countdown | playing | result
let paused = false;
let level = null;
let game = null;
let frame = 0;
let lastTime = null;
let countdownTimer = 0;
const elements = new Map(); // うんちのid → 要素

// --- 画面の部品 ---

function renderSound() {
  for (const button of document.querySelectorAll('.sound-toggle')) {
    button.textContent = sound.enabled ? '音 オン' : '音 オフ';
    button.setAttribute('aria-pressed', String(sound.enabled));
  }
}

function renderLevels() {
  $('levels').replaceChildren(...LEVELS.map((l) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level';
    const best = document.createElement('small');
    best.textContent = `ベスト ${storage.getBest(l.id) ?? '--'}`;
    button.append(l.id, best);
    button.addEventListener('click', () => start(l));
    return button;
  }));
}

function renderHud() {
  const left = MAX_MISSES - (game?.misses ?? 0);
  $('score').textContent = game?.score ?? 0;
  $('hearts').textContent = '♥'.repeat(left) + '♡'.repeat(MAX_MISSES - left);
  $('hearts').setAttribute('aria-label', `残り${left}回`);
}

// --- きせかえ ---

function applyBackground(id) {
  const { svg, theme } = BACKGROUNDS.find((b) => b.id === id);
  $('backdrop').innerHTML = svg;
  document.querySelector('meta[name="theme-color"]').content = theme;
}

function renderChoices(container, options, selected, sample, onSelect) {
  container.replaceChildren(...options.map((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.setAttribute('aria-pressed', String(option.id === selected));
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.dataset.option = option.id;
    swatch.innerHTML = sample(option);
    button.append(swatch, option.label);
    button.addEventListener('click', () => {
      for (const b of container.children) b.setAttribute('aria-pressed', String(b === button));
      onSelect(option.id);
    });
    return button;
  }));
}

function renderCloset() {
  renderChoices($('backgrounds'), BACKGROUNDS, storage.getChoice('background', BACKGROUND_IDS), (b) => b.svg, (id) => {
    storage.setChoice('background', id);
    applyBackground(id);
  });
  renderChoices($('effects'), EFFECTS, effectId, (e) => effectSvg(e.id, unchiColor(0)) + unchiSvg(0), (id) => {
    storage.setChoice('effect', id);
    effectId = id;
  });
}

// --- うんち ---

function moveTo(el, item) {
  el.style.left = `${item.x}px`;
  el.style.top = `${item.y}px`;
}

function svgElement(source, size) {
  const holder = document.createElement('template');
  holder.innerHTML = source;
  const svg = holder.content.firstChild;
  svg.style.width = svg.style.height = `${size}px`;
  return svg;
}

const drawing = (item) => svgElement(unchiSvg(item.design), item.size.visual);

function addUnchi(item) {
  const el = document.createElement('div');
  el.className = 'unchi';
  el.dataset.id = item.id;
  el.style.width = el.style.height = `${item.size.hit}px`;
  el.style.zIndex = item.size.points; // 小さいものを手前に
  el.append(drawing(item));
  moveTo(el, item);
  elements.set(item.id, el);
  field.append(el);
}

function removeUnchi(item, text, missed) {
  elements.get(item.id)?.remove();
  elements.delete(item.id);
  const effect = document.createElement('div');
  effect.className = missed ? 'effect missed' : 'effect';
  const lines = missed ? '' : effectSvg(effectId, unchiColor(item.design));
  if (lines) {
    effect.classList.add(effectId);
    const el = svgElement(lines, item.size.visual * EFFECT_SCALE);
    el.classList.add('lines');
    effect.append(el);
  }
  const label = document.createElement('b');
  label.textContent = text;
  effect.append(drawing(item), label);
  moveTo(effect, item);
  field.append(effect);
  setTimeout(() => effect.remove(), EFFECT_MS);
}

function flash() {
  const el = $('flash');
  el.classList.remove('on');
  void el.offsetWidth; // アニメーションを最初から再生させる
  el.classList.add('on');
}

function clearField() {
  elements.clear();
  for (const el of field.querySelectorAll('.unchi, .effect')) el.remove();
  $('flash').classList.remove('on');
}

// --- 進行 ---

function start(selected) {
  sound.unlock();
  level = selected;
  game = null;
  clearField();
  renderHud();
  $('title').hidden = true;
  $('result').hidden = true;
  $('game').hidden = false;
  phase = 'countdown';
  runCountdown(0);
}

function runCountdown(index) {
  const el = $('countdown');
  if (index === COUNTDOWN.length) {
    el.hidden = true;
    play();
    return;
  }
  const [text, ms] = COUNTDOWN[index];
  const span = document.createElement('span');
  span.textContent = text;
  el.replaceChildren(span);
  el.hidden = false;
  countdownTimer = setTimeout(() => runCountdown(index + 1), ms);
}

function play() {
  phase = 'playing';
  game = createGame({ level, width: field.clientWidth, height: field.clientHeight });
  startLoop();
}

function startLoop() {
  lastTime = null;
  frame = requestAnimationFrame(tick);
}

function tick(time) {
  const dt = lastTime === null ? 0 : (time - lastTime) / 1000;
  lastTime = time;
  for (const event of game.step(dt)) {
    if (event.type === 'spawn') addUnchi(event.item);
    if (event.type === 'miss') {
      removeUnchi(event.item, 'ミス', true);
      sound.miss();
      flash();
      renderHud();
    }
    if (event.type === 'over') {
      finish();
      return;
    }
  }
  for (const item of game.items.values()) {
    const expiring = game.elapsed - item.bornAt > item.life * EXPIRING_FROM;
    elements.get(item.id).classList.toggle('expiring', expiring);
  }
  frame = requestAnimationFrame(tick);
}

function finish() {
  phase = 'result';
  const updated = storage.submit(level.id, game.score);
  $('result-level').textContent = level.id;
  $('result-score').textContent = game.score;
  $('result-best').textContent = updated ? 'ベスト更新!' : `ベスト ${storage.getBest(level.id) ?? '--'}`;
  $('result-best').classList.toggle('updated', updated);
  $('result').hidden = false;
  // 連打の勢いで押してしまうのを防ぐ
  const buttons = [$('retry'), $('to-title')];
  for (const b of buttons) b.disabled = true;
  setTimeout(() => { for (const b of buttons) b.disabled = false; }, RESULT_LOCK_MS);
}

function showTitle() {
  phase = 'title';
  game = null;
  clearField();
  renderLevels();
  $('game').hidden = true;
  $('title').hidden = false;
}

function pause() {
  if (paused || (phase !== 'countdown' && phase !== 'playing')) return;
  paused = true;
  clearTimeout(countdownTimer);
  cancelAnimationFrame(frame);
  $('countdown').hidden = true;
  $('game').classList.add('paused');
  $('resume').hidden = false;
}

function resume() {
  sound.unlock();
  paused = false;
  $('game').classList.remove('paused');
  $('resume').hidden = true;
  if (phase === 'countdown') runCountdown(0);
  else startLoop();
}

// --- 操作 ---

field.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || phase !== 'playing' || paused) return;
  sound.unlock();
  const el = e.target.closest('.unchi');
  const item = el && game.tap(Number(el.dataset.id));
  if (!item) return;
  removeUnchi(item, `+${item.size.points}`, false);
  sound.pop(item.size.id);
  renderHud();
});
field.addEventListener('contextmenu', (e) => e.preventDefault());

for (const button of document.querySelectorAll('.sound-toggle')) {
  button.addEventListener('click', () => {
    sound.unlock();
    sound.enabled = !sound.enabled;
    storage.setSound(sound.enabled);
    renderSound();
  });
}
$('open-closet').addEventListener('click', () => {
  renderCloset();
  $('title').hidden = true;
  $('closet').hidden = false;
});
$('close-closet').addEventListener('click', () => {
  $('closet').hidden = true;
  $('title').hidden = false;
});
$('retry').addEventListener('click', () => start(level));
$('to-title').addEventListener('click', showTitle);
$('resume').addEventListener('click', resume);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

new ResizeObserver(() => {
  if (!game || !field.clientWidth || !field.clientHeight) return;
  game.resize(field.clientWidth, field.clientHeight);
  for (const item of game.items.values()) {
    const el = elements.get(item.id);
    if (el) moveTo(el, item);
  }
}).observe(field);

applyBackground(storage.getChoice('background', BACKGROUND_IDS));
$('title-art').innerHTML = unchiSvg(0);
renderSound();
renderLevels();
