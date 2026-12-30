const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../chroma/palette.js');
const colors = Array.from({ length: 7 }, (_, index) => ({
  hex: '#' + (0x808080 + index).toString(16),
  name: 'Color ' + index,
  ring: '03'
}));
function total(palette) {
  return palette.reduce((sum, color) => sum + color.weight, 0);
}
test('allows six distinct colors, rejects duplicates and a seventh', () => {
  const palette = [];
  colors.slice(0, 6).forEach(color => assert.equal(model.add(palette, color), true));
  assert.equal(palette.length, 6);
  assert.equal(model.add(palette, colors[0]), false);
  assert.equal(model.add(palette, colors[6]), false);
  assert.ok(Math.abs(total(palette) - 100) < 1e-8);
  assert.ok(palette.every(color => color.weight >= model.MIN_SHARE - 1e-8));
});
test('adding a color preserves usable proportions and a 100% total', () => {
  const palette = [
    { ...colors[0], weight: 92 }, { ...colors[1], weight: 8 }
  ];
  assert.equal(model.add(palette, colors[2], 1), true);
  assert.equal(palette[1].hex, colors[2].hex);
  assert.ok(palette.every(color => color.weight >= model.MIN_SHARE - 1e-8));
  assert.ok(Math.abs(total(palette) - 100) < 1e-8);
  assert.equal(model.percentages(palette).reduce((sum, value) => sum + value, 0), 100);
});
test('reordering preserves each color weight', () => {
  const palette = [{ ...colors[0], weight: 70 }, { ...colors[1], weight: 30 }];
  assert.equal(model.move(palette, 0, 2), true);
  assert.deepEqual(palette.map(color => color.weight), [30, 70]);
  assert.equal(model.move(palette, -1, 0), false);
});
test('proportion resize clamps the two adjacent colors', () => {
  const palette = [{ ...colors[0], weight: 70 }, { ...colors[1], weight: 30 }];
  model.changeBoundary(palette, 0, 100);
  assert.deepEqual(palette.map(color => color.weight), [92, 8]);
  model.changeBoundary(palette, 0, 0);
  assert.deepEqual(palette.map(color => color.weight), [8, 92]);
});
test('normalization after removal restores the 100% total', () => {
  const palette = [{ ...colors[0], weight: 40 }, { ...colors[1], weight: 20 }];
  model.normalize(palette);
  assert.ok(Math.abs(total(palette) - 100) < 1e-8);
  assert.deepEqual(model.percentages(palette), [67, 33]);
  model.normalize([]);
});
test('shade defaults to the original and clamps adjustment to ring bounds', () => {
  const olive = { hex: '#828967', ring: '03' };
  assert.equal(model.displayHex(olive, 0), olive.hex);
  assert.equal(model.displayHex(olive, -1000), model.displayHex(olive, -100));
  assert.equal(model.displayHex(olive, 1000), model.displayHex(olive, 100));
  const intensity = hex => parseInt(hex.slice(1, 3), 16);
  assert.ok(intensity(model.displayHex(olive, -100)) > intensity(olive.hex));
  assert.ok(intensity(model.displayHex(olive, 100)) < intensity(olive.hex));
});
