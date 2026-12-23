import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESIGN_COUNT } from '../js/config.js';
import { unchiSvg } from '../js/unchi.js';

test('10種類の絵柄がすべて異なる', () => {
  const all = Array.from({ length: DESIGN_COUNT }, (_, i) => unchiSvg(i));
  assert.equal(all.length, 10);
  assert.equal(new Set(all).size, 10);
  for (const svg of all) {
    assert.ok(svg.startsWith('<svg'));
    assert.ok(svg.includes('viewBox="0 0 100 100"'));
    assert.ok(!svg.includes(' id="'), '同じ絵柄を並べたときにidが重複する');
    assert.ok(!svg.includes('undefined'));
  }
});
