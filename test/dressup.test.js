import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BACKGROUNDS } from '../js/backgrounds.js';
import { EFFECTS, effectSvg } from '../js/effects.js';
import { DESIGN_COUNT } from '../js/config.js';
import { unchiColor } from '../js/unchi.js';

const assertSvg = (svg) => {
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  assert.ok(!svg.includes(' id="'), '見本と本体で同時に使うとidが重複する');
  assert.ok(!/undefined|NaN/.test(svg));
};

test('背景は5種類で、先頭はトイレ', () => {
  assert.deepEqual(BACKGROUNDS.map((b) => b.label), ['トイレ', '公園', '街中', '山', '湖']);
  assert.equal(BACKGROUNDS[0].svg, '');
  for (const b of BACKGROUNDS.slice(1)) assertSvg(b.svg);
  for (const b of BACKGROUNDS) assert.match(b.theme, /^#[0-9a-f]{6}$/);
});

test('演出は3種類で、先頭は「なし」', () => {
  assert.deepEqual(EFFECTS.map((e) => [e.id, e.label]), [['none', 'なし'], ['explode', '爆発'], ['squash', '潰れる']]);
  assert.equal(effectSvg('none', '#b0713f'), '');
  assertSvg(effectSvg('explode', '#b0713f'));
  assertSvg(effectSvg('squash', '#b0713f'));
});

test('しぶきはうんちの色になる', () => {
  for (let i = 0; i < DESIGN_COUNT; i++) {
    assert.match(unchiColor(i), /^#[0-9a-f]{6}$/);
    assert.ok(effectSvg('squash', unchiColor(i)).includes(unchiColor(i)));
  }
});
