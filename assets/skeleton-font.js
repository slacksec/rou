const skeletonAssetRoot = new URL(".", document.currentScript.src);
// Keep the banner text selectable while fitting the sprites to each glyph.
function skeletonFont(host, name) {
  if (!host || host.querySelector('img')) return;
  const previous = host.querySelector('.skeleton-word');
  const text = host.textContent;
  const sprite = /^sans[- ]serif$/i.test(name) ? 'sans' : /^papyrus$/i.test(name) ? 'papyrus' : '';
  if (!sprite || !text.trim() || text === '🗿') {
    if (previous) host.textContent = text;
    return;
  }
  const word = previous || document.createElement('span');
  word.className = 'skeleton-word sprite-' + sprite;
  word.replaceChildren();
  const image = new URL(sprite === "sans" ? "font-sans.webp" : "font-papyrus.png", skeletonAssetRoot);
  word.style.setProperty('--skeleton-image', 'url("' + image.href + '")');

  const strokes = document.createElement('span');
  strokes.className = 'skeleton-strokes';
  strokes.setAttribute('aria-hidden', 'true');
  const family = sprite === 'sans' ? 'sans-serif' : 'Papyrus, fantasy';
  const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  ctx.canvas.width = ctx.canvas.height = 384;
  ctx.font = 'bold 160px ' + family;
  const cap = ctx.measureText('H').actualBoundingBoxAscent;
  const unit = cap / 10;
  word.style.fontFamily = family;
  let advance = 0;
  let top = 0, bottom = cap;
  const shapes = new Map();
  for (const char of text) {
    if (!shapes.has(char)) shapes.set(char, fitSkeletonGlyph(ctx, char, unit));
    const {width, parts} = shapes.get(char);
    for (const {x, y, thickness, height, angle} of parts) {
      const extent = (Math.abs(Math.cos(angle)) * height + Math.abs(Math.sin(angle)) * thickness) / 2;
      top = Math.min(top, y - extent);
      bottom = Math.max(bottom, y + extent);
      const part = document.createElement('span');
      part.style.width = thickness / cap + 'em';
      part.style.height = height / cap + 'em';
      part.style.left = (advance + x - thickness / 2) / cap + 'em';
      part.style.top = (y - height / 2) / cap + 'em';
      part.style.transform = 'rotate(' + angle + 'rad)';
      strokes.append(part);
    }
    advance += width;
  }
  const width = advance / cap;
  strokes.style.top = (.08 - top / cap) + "em";
  word.style.height = (.16 + (bottom - top) / cap) + "em";
  word.style.width = width + 'em';
  word.style.fontSize = 'min(var(--sprite-height), ' + 88 / width + 'vw)';
  word.textContent = text;
  word.append(strokes);
  if (!previous) host.replaceChildren(word);
}

// Measure the selected font's ink, then slide each whole sprite across its
// stroke to center it on the ink. Never cut the sprite with a glyph mask.
function fitSkeletonGlyph(ctx, char, unit) {
  const m = ctx.measureText(char);
  const width = m.width + unit * .75;
  const parts = [];
  if (!char.trim()) return {width, parts};
  const [, ...paths] = skeletonGlyphs[char] || skeletonGlyphs['?'];
  const xs = paths.flat().filter((_, i) => !(i % 2));
  const ys = paths.flat().filter((_, i) => i % 2);
  const left = -m.actualBoundingBoxLeft + unit * .375;
  const top = 10 * unit - m.actualBoundingBoxAscent;
  const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const inkHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const project = (values, size, pad) => {
    const min = Math.min(...values), range = Math.max(...values) - min;
    return v => range ? pad + (v - min) / range * (size - 2 * pad) : size / 2;
  };
  const px = project(xs, inkWidth, Math.min(unit * .83, inkWidth * .25));
  const py = project(ys, inkHeight, Math.min(unit * .48, inkHeight * .12));
  ctx.clearRect(0, 0, 384, 384);
  ctx.fillText(char, 32 + m.actualBoundingBoxLeft, 32 + m.actualBoundingBoxAscent);
  const ink = ctx.getImageData(0, 0, 384, 384).data;

  for (const path of paths) {
    for (let i = 2; i < path.length; i += 2) {
      const x = px(path[i-2]), y = py(path[i-1]);
      const dx = px(path[i]) - x, dy = py(path[i+1]) - y;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      const nx = dy / length, ny = -dx / length;
      // Average several cross sections so Papyrus's rough edges don't
      // pull a stroke off course. Ignore wide intersections.
      let shift = 0, weight = 0;
      for (let j = 2; j <= 8; j++) {
        let sum = 0, count = 0;
        for (let d = -Math.round(unit * 1.3); d <= unit * 1.3; d++) {
          const col = Math.round(32 + x + dx*j/10 + nx*d);
          const row = Math.round(32 + y + dy*j/10 + ny*d);
          if (ink[(row * 384 + col) * 4 + 3] > 100) { sum += d; count++; }
        }
        if (count && count < 2.3 * unit) { shift += sum / count; weight++; }
      }
      shift /= weight || 1;
      parts.push({
        x: left + x + dx/2 + shift*nx, y: top + y + dy/2 + shift*ny,
        angle: Math.atan2(-dx, dy), height: length + unit * .65,
        thickness: Math.min(unit * 2.65, unit * 1.47 + length * .14)
      });
    }
  }
  return {width, parts};
}

// Advance width followed by polylines of x,y pairs. Cap top 0, baseline 10.
// Each segment uses one entire sprite. Add new glyphs here for future banners.
const skeletonGlyphs = {
  A: [10,[1,10,5,0,9,10],[2.5,6,7.5,6]],
  B: [9,[1.5,0,1.5,10],[1.5,.5,6,.5,8,3,6,5,1.5,5],[6,5,8,7.5,6,9.5,1.5,9.5]],
  C: [9,[8,2,6,.5,3,.5,1.5,3,1.5,7,3,9.5,6,9.5,8,8]],
  D: [9,[1.5,0,1.5,10],[1.5,.5,5,.5,8,3,8,7,5,9.5,1.5,9.5]],
  E: [8,[1.5,0,1.5,10],[1.5,.5,8,.5],[1.5,5,6.5,5],[1.5,9.5,8,9.5]],
  F: [8,[1.5,0,1.5,10],[1.5,.5,8,.5],[1.5,5,6.5,5]],
  G: [10,[8,2,6,.5,3,.5,1.5,3,1.5,7,3,9.5,8,9.5,8,5.5,5,5.5]],
  H: [9.3,[2,4.8,7.3,4.8],[1.6,.25,1.6,9.75],[7.7,.25,7.7,9.75]],
  I: [6,[0,.6,6,.6],[0,9.4,6,9.4],[3,0,3,10]],
  J: [8,[2,.6,8,.6],[6.5,.5,6.5,7.5,5,9.5,2,9.5,1,7]],
  K: [9,[1.5,0,1.5,10],[8,.5,2,5.5],[4,4,8,10]],
  L: [8,[1.5,0,1.5,9.5,8,9.5]],
  M: [12,[1.5,10,1.5,.5,6,6,10.5,.5,10.5,10]],
  N: [10,[1.5,10,1.5,.5,8.5,9.5,8.5,0]],
  O: [10,[3,.5,7,.5,8.5,3,8.5,7,7,9.5,3,9.5,1.5,7,1.5,3,3,.5]],
  P: [9,[1.5,0,1.5,10],[1.5,.5,6,.5,8,3,6,5.5,1.5,5.5]],
  R: [9,[1.5,0,1.5,10],[1.5,.5,6,.5,8,3,6,5.5,1.5,5.5],[4,5.5,8,10]],
  S: [9,[8,1.5,6,.5,2,.5,1,3,3,5,6,5,8,7,7,9.5,3,9.5,1,8.5]],
  T: [9,[0,.6,9,.6],[4.5,.5,4.5,10]],
  U: [10,[1.5,0,1.5,7,3,9.5,7,9.5,8.5,7,8.5,0]],
  V: [10,[1,0,5,10,9,0]],
  W: [14,[1,0,4,10,7,4,10,10,13,0]],
  X: [9,[1,0,8,10],[8,0,1,10]],
  Y: [9,[1,0,4.5,5,8,0],[4.5,5,4.5,10]],
  Z: [9,[.5,.5,8,.5,1,9.5,8.5,9.5]],
  a: [8,[1,4,3,3,6.5,3.5,6.5,10],[6.5,6,2,6,1,8,2,9.5,6.5,9.5]],
  b: [8,[1.5,0,1.5,10],[1.5,4,5,3,7,5,7,8,5,9.5,1.5,9]],
  c: [7,[6.5,4,4,3,1.5,4.5,1.5,8,4,9.5,6.5,9]],
  d: [8,[6.5,0,6.5,10],[6.5,4,3,3,1,5,1,8,3,9.5,6.5,9]],
  e: [8,[1,6.5,7,6.5,6,3.5,3,3,1,5,1,8,3,9.5,7,9]],
  f: [6,[5.5,.5,3,.5,2,3,2,10],[0,4,5.5,4]],
  g: [8,[6.5,3,6.5,11,5,12.5,1,12],[6.5,4,3,3,1,5,1,7,3,9,6.5,8]],
  h: [8,[1.5,0,1.5,10],[1.5,4.5,5,3,6.5,5,6.5,10]],
  i: [3.2,[1.6,.2,1.6,2],[1.6,3.3,1.6,9.75]],
  j: [5,[3.5,.2,3.5,2],[3.5,3.3,3.5,11,1,12.5]],
  k: [8,[1.5,0,1.5,10],[7,3,2,6.5,7,10]],
  l: [3.2,[1.6,0,1.6,10]],
  m: [12,[1.5,3,1.5,10],[1.5,4,4,3,6,4.5,6,10],[6,4.5,9,3,10.5,5,10.5,10]],
  n: [8,[1.5,3,1.5,10],[1.5,4.5,5,3,6.5,5,6.5,10]],
  o: [8,[3,3,5,3,7,5,7,8,5,9.5,3,9.5,1,8,1,5,3,3]],
  p: [8,[1.5,3,1.5,12.5],[1.5,4,5,3,7,5,7,8,5,9.5,1.5,9]],
  q: [8,[6.5,3,6.5,12.5],[6.5,4,3,3,1,5,1,8,3,9.5,6.5,9]],
  r: [6,[1.5,3,1.5,10],[1.5,5,4,3,6,3]],
  s: [7,[6,3.5,2,3,1,5,3,6.5,5,6.5,6,8,5,9.5,1,9]],
  t: [6,[2.5,1,2.5,8,4,9.5,6,9],[0,4,6,4]],
  u: [8,[1.5,3,1.5,8,3,9.5,6.5,8.5],[6.5,3,6.5,10]],
  v: [8,[1,3,4,10,7,3]],
  w: [12,[1,3,3.5,10,6,5,8.5,10,11,3]],
  x: [8,[1,3,7,10],[7,3,1,10]],
  y: [8,[1,3,4,9],[7,3,3,12,1,12.5]],
  z: [7,[.5,3.5,6.5,3.5,1,9.5,6.5,9.5]],
  ' ': [3], '.': [2,[1,8.2,1,10]], "'": [2,[1.5,0,.5,2.5]],
  '!': [3,[1.5,0,1.5,6.5],[1.5,8.2,1.5,10]],
  '?': [8,[1,2,3,.5,6,.5,7,3,4,6.5],[4,8.2,4,10]]
};
skeletonGlyphs.Q = [...skeletonGlyphs.O, [5.5,7,9.5,10.5]];
