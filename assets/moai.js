const moai = (() => {
  const root = document.documentElement;
  const key = category => 'rouMoai.' + category;
  const enabled = category => hiOptions.unlocked('moai') && localStorage.getItem(key(category)) === 'true';
  let trails = false;
  let effects = false;
  let wallpaperStarted = false;
  function prepareWallpaper() {
    if (wallpaperStarted) return;
    wallpaperStarted = true;
    const size = 960;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const points = [];
    // Check distances across tile edges too, so neighboring faces stay apart.
    for (let attempt = 0; attempt < 5000 && points.length < 440; attempt++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      if (points.some(point => {
        const dx = Math.abs(point.x - x);
        const dy = Math.abs(point.y - y);
        return Math.min(dx, size - dx) ** 2 + Math.min(dy, size - dy) ** 2 < 34 ** 2;
      })) continue;
      points.push({ x, y });
      const angle = (Math.random() - .5) * Math.PI * .8;
      ctx.font = (23 + Math.random() * 9) + 'px system-ui';
      for (const px of [x, x < size / 2 ? x + size : x - size]) {
        for (const py of [y, y < size / 2 ? y + size : y - size]) {
          if (px < -30 || px > size + 30 || py < -30 || py > size + 30) continue;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.fillText('🗿', 0, 0);
          ctx.restore();
        }
      }
    }
    canvas.toBlob(blob => {
      if (blob) root.style.setProperty('--moai-pattern', 'url("' + URL.createObjectURL(blob) + '")');
      else wallpaperStarted = false;
    });
  }
  function apply() {
    const wallpaper = enabled('background');
    if (wallpaper) prepareWallpaper();
    root.classList.toggle('moai-wall', wallpaper);
    root.classList.toggle('moai-motion', enabled('text-picture-effects'));
    trails = enabled('trails');
    effects = enabled('effects');
  }
  function equip(category, id) {
    if (id === 'moai' && hiOptions.unlocked(id)) localStorage.setItem(key(category), 'true');
    else localStorage.removeItem(key(category));
    apply();
    if (category === 'effects' && effects) thud();
  }

  const boomSource = 'assets/bithuh-vine-boom-392646.mp3';
  let clickSound;
  function thud() {
    clickSound ??= new Audio(boomSource);
    clickSound.volume = 0.45;
    clickSound.currentTime = 0;
    clickSound.play().catch(() => {});
  }
  document.addEventListener('click', () => { if (effects) thud(); }, true);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let last = -Infinity;
  document.addEventListener('pointermove', event => {
    if (!trails || reduced.matches || event.timeStamp - last < 48) return;
    last = event.timeStamp;
    const mark = document.createElement('span');
    mark.className = 'moai-trail';
    mark.textContent = '🗿';
    mark.setAttribute('aria-hidden', 'true');
    mark.style.left = event.clientX + 'px';
    mark.style.top = event.clientY + 'px';
    document.body.append(mark);
    setTimeout(() => mark.remove(), 500);
  });
  window.addEventListener('pageshow', apply);
  window.addEventListener('storage', apply);
  apply();
  return { enabled, equip, prepareWallpaper, boomSource };
})();
