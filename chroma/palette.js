/* Pure palette calculations, shared by the UI and the regression tests. */
const ChromaPalette = (() => {
  const MAX_COLORS = 6;
  const MIN_SHARE = 8;
  const LIMIT_MESSAGE = 'Six colors maximum. Remove one to add another';
  const TONE_LIMITS = { '01': .02, '02': .04, '03': .045, '04': .05 };

  function normalize(palette) {
    if (!palette.length) return;
    const total = palette.reduce((sum, color) => sum + color.weight, 0);
    palette.forEach(color => { color.weight = color.weight / total * 100; });
  }

  function add(palette, color, index = palette.length) {
    if (palette.some(item => item.hex === color.hex) || palette.length >= MAX_COLORS) {
      return false;
    }
    const portion = 100 / (palette.length + 1);
    palette.forEach(item => { item.weight *= 1 - portion / 100; });
    palette.splice(Math.min(palette.length, Math.max(0, index)), 0, {
      ...color,
      weight: portion
    });

    // Keep small colors usable by redistributing only the available surplus.
    const deficit = palette.reduce((sum, item) => sum + Math.max(0, MIN_SHARE - item.weight), 0);
    const surplus = palette.reduce((sum, item) => sum + Math.max(0, item.weight - MIN_SHARE), 0);
    if (deficit && surplus) {
      palette.forEach(item => {
        item.weight = item.weight < MIN_SHARE
          ? MIN_SHARE
          : item.weight - deficit * (item.weight - MIN_SHARE) / surplus;
      });
    }
    normalize(palette);
    return true;
  }

  function move(palette, from, to) {
    if (from < 0 || from >= palette.length) return false;
    const [item] = palette.splice(from, 1);
    if (to > from) to--;
    palette.splice(Math.max(0, Math.min(palette.length, to)), 0, item);
    return true;
  }

  function changeBoundary(palette, index, next) {
    const total = palette[index].weight + palette[index + 1].weight;
    next = Math.max(MIN_SHARE, Math.min(total - MIN_SHARE, next));
    palette[index].weight = next;
    palette[index + 1].weight = total - next;
  }

  function percentages(palette) {
    const values = palette.map(item => Math.floor(item.weight));
    const remainder = 100 - values.reduce((sum, value) => sum + value, 0);
    palette
      .map((item, i) => ({ i, fraction: item.weight - Math.floor(item.weight) }))
      .sort((a, b) => b.fraction - a.fraction)
      .slice(0, Math.max(0, remainder))
      .forEach(item => values[item.i]++);
    return values;
  }

  // Preserve hue and HSL saturation; each ring has a small lightness range.
  function displayHex(color, tone = color.tone || 0) {
    if (!tone) return color.hex;
    const n = parseInt(color.hex.slice(1), 16);
    const rgb = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255);
    const lo = Math.min(...rgb), hi = Math.max(...rgb);
    const lightness = (lo + hi) / 2, chroma = hi - lo;
    const limit = TONE_LIMITS[color.ring] ?? .04;
    const next = Math.max(.025, Math.min(.97, lightness - Math.max(-100, Math.min(100, tone)) / 100 * limit));
    const saturation = chroma ? chroma / (1 - Math.abs(2 * lightness - 1)) : 0;
    const newChroma = saturation * (1 - Math.abs(2 * next - 1));
    const scale = chroma ? newChroma / chroma : 0;
    return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round((next + (v - lightness) * scale) * 255))).toString(16).padStart(2, '0')).join('');
  }

  return Object.freeze({ MAX_COLORS, MIN_SHARE, LIMIT_MESSAGE, normalize, add, move, changeBoundary, percentages, displayHex });
})();

// The production page uses a classic script; Node can test the same code.
if (typeof module !== 'undefined' && module.exports) module.exports = ChromaPalette;
