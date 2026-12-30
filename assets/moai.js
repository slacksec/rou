const moai = (() => {
  const root = document.documentElement;
  const script = document.currentScript;
  const embedded = script.hasAttribute('data-frame');
  const homeOrShop = !embedded && !script.hasAttribute('data-page');
  const asset = name => new URL(name, new URL(script.getAttribute('src'), location.href)).href;
  const key = category => 'rouMoai.' + category;
  const enabled = category => hiOptions.unlocked('moai') && localStorage.getItem(key(category)) === 'true';
  let trails = [], effects = [];
  const rainbowPoints = [];
  let rainbowCanvas;
  const boomSource = asset('bithuh-vine-boom-392646.mp3');
  const sounds = { moai: boomSource, porkRing: asset('john-pork.mp3'), fahhh: asset('fahhh.mp3') };
  const clickSounds = new Map();
  const categories = {
    trails: ['rainbow', 'ash', 'moai'],
    effects: [...Object.keys(sounds), 'holoPurple'],
    'text-picture-effects': ['corrupted', 'moai', 'customFont']
  };
  const legacyKeys = { trails: 'rouTrail', effects: 'rouClickEffect', 'text-picture-effects': 'rouBannerMotion' };
  function selection(category) {
    if (!Object.hasOwn(categories, category)) return null;
    const raw = localStorage.getItem('rouStack.' + category);
    let ids;
    if (raw === null) {
      ids = [localStorage.getItem(legacyKeys[category])];
      if (enabled(category)) ids.push('moai');
    } else {
      try { ids = JSON.parse(raw); } catch { ids = []; }
    }
    return categories[category].filter(id => Array.isArray(ids) && ids.includes(id) && hiOptions.unlocked(id));
  }
  const isWallpaper = id => id === 'brainrot' || id === 'knight' || Object.hasOwn(hiOptions.hallArt, id);
  function currentBackground() {
    const id = localStorage.getItem('rouBackground');
    if (isWallpaper(id) && hiOptions.unlocked(id)) return id;
    return enabled('background') ? 'moai' : 'normal';
  }
  function scatterKids(layer, preview = false) {
    layer.replaceChildren();
    const size = innerWidth < 600 ? 92 : 132;
    const count = preview ? 21 : Math.ceil(1.5 * innerWidth * innerHeight / (size * size));
    const width = preview ? 100 : innerWidth;
    const height = preview ? 25 : innerHeight;
    const placed = [];
    // Place larger photos first, then let smaller ones fill the gaps.
    const widths = Array.from({ length: count }, () =>
      preview ? 10 + Math.random() * 12 : size * (.63 + Math.random() * .93)
    ).sort((a, b) => b - a);
    for (const w of widths) {
      const angle = (Math.random() - .5) * 140;
      const cos = Math.cos(angle * Math.PI / 180);
      const sin = Math.sin(angle * Math.PI / 180);
      let best, lowest = Infinity;
      // Compare random positions using the projected edges of both tilted photos.
      for (let attempt = 0; attempt < 32; attempt++) {
        const x = Math.random() * width, y = Math.random() * height;
        let score = 0;
        for (const other of placed) {
          const dx = x - other.x, dy = y - other.y;
          const distance = Math.hypot(dx, dy);
          if (distance > .58 * (w + other.w)) continue;
          const reach = w * (Math.abs(dx * cos + dy * sin) + .563 * Math.abs(dy * cos - dx * sin))
            + other.w * (Math.abs(dx * other.cos + dy * other.sin) + .563 * Math.abs(dy * other.cos - dx * other.sin));
          score += Math.max(0, 1 - 2 * distance * distance / (reach || 1)) ** 2;
          if (score >= lowest) break;
        }
        if (score < lowest) {
          best = { x, y, w, cos, sin };
          lowest = score;
          if (!score) break;
        }
      }
      placed.push(best);
      const face = document.createElement('div');
      face.style.left = best.x / width * 100 + '%';
      face.style.top = best.y / height * 100 + '%';
      face.style.width = w + (preview ? '%' : 'px');
      face.style.rotate = angle + 'deg';
      layer.append(face);
    }
  }
  let kidWall;
  function sizeKidWall() {
    if (kidWall) scatterKids(kidWall);
  }
  function showKidWall(show) {
    if (show === Boolean(kidWall)) return;
    if (!show) {
      kidWall.remove();
      kidWall = null;
      window.removeEventListener('resize', sizeKidWall);
      return;
    }
    kidWall = document.createElement('div');
    kidWall.className = 'kid-wall';
    kidWall.setAttribute('aria-hidden', 'true');
    document.body.prepend(kidWall);
    sizeKidWall();
    window.addEventListener('resize', sizeKidWall);
  }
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
  // Keep the original in the layout and move only the two missing strips.
  const glitches = new WeakMap();
  function glitchBanner(host, enabled = true) {
    if (!host) return;
    glitches.get(host)?.();
    if (!enabled || reduced.matches) return;
    const source = document.createElement('span');
    source.className = 'signal-source';
    source.append(...host.childNodes);
    host.append(source);
    const strips = [0, 1].map(() => {
      const copy = source.cloneNode(true);
      copy.className = 'signal-strip';
      copy.setAttribute('aria-hidden', 'true');
      host.append(copy);
      return copy;
    });
    let timer;
    function stop() {
      clearTimeout(timer);
      glitches.delete(host);
      strips.forEach(strip => strip.remove());
      if (source.parentNode === host) source.replaceWith(...source.childNodes);
    }
    function pulse() {
      if (!host.isConnected || source.parentNode !== host) return stop();
      if (reduced.matches || !host.getClientRects().length || Math.random() < .23) {
        source.style.maskImage = '';
        strips.forEach(strip => strip.style.visibility = 'hidden');
        timer = setTimeout(pulse, 260 + Math.random() * 480);
        return;
      }
      const cuts = [];
      const direction = Math.random() < .5 ? -1 : 1;
      strips.forEach((strip, i) => {
        const top = 5 + 45 * i + Math.floor(Math.random() * 29);
        const bottom = top + 5 + Math.floor(Math.random() * 11);
        cuts.push('black ' + top + '%, transparent ' + top + '% ' + bottom + '%, black ' + bottom + '%');
        strip.style.visibility = 'visible';
        strip.style.clipPath = 'inset(' + top + '% 0 ' + (100 - bottom) + '% 0)';
        const shift = (i ? -direction : direction) * (4 + Math.random() * 13);
        strip.style.transform = 'translateX(' + shift + 'px)';
      });
      source.style.maskImage = 'linear-gradient(to bottom, ' + cuts.join(', ') + ')';
      timer = setTimeout(pulse, 75 + Math.random() * 105);
    }
    glitches.set(host, stop);
    timer = setTimeout(pulse, 0);
  }

  function bannerFont() {
    return localStorage.getItem('rouBannerFont') || 'Courier New';
  }
  function fontFamily(name) {
    if (/^sans[- ]serif$/i.test(name)) return 'sans-serif';
    return JSON.stringify(name) + ', monospace';
  }
  function styleBanner(motion) {
    const hi = document.getElementById('hi');
    if (!hi) return;
    glitchBanner(hi, false);
    const font = motion.includes('customFont') ? bannerFont() : '';
    hi.style.fontFamily = font ? fontFamily(font) : '';
    skeletonFont(hi, font);
    if (motion.includes('corrupted')) glitchBanner(hi);
  }
  function apply() {
    const background = homeOrShop ? currentBackground() : 'normal';
    showKidWall(background === 'brainrot');
    if (homeOrShop) {
      const art = hiOptions.hallArt[background];
      root.classList.toggle('hall-wall', Boolean(art));
      if (art) root.style.setProperty('--hall-art', 'url("' + new URL(art.src, location.href).href + '")');
      else root.style.removeProperty('--hall-art');
    }
    const wallpaper = background === 'moai';
    if (wallpaper) prepareWallpaper();
    root.classList.toggle('moai-wall', wallpaper);
    root.classList.toggle('knight-wall', background === 'knight');
    const motion = homeOrShop ? selection('text-picture-effects') : [];
    root.classList.toggle('moai-motion', motion.includes('moai'));
    root.classList.toggle('corrupted-motion', motion.includes('corrupted'));
    if (homeOrShop) styleBanner(motion);
    applyPointerOptions(selection('trails'), selection('effects'));
  }
  function applyPointerOptions(nextTrails, nextEffects) {
    const selected = (category, ids) => categories[category].filter(id =>
      Array.isArray(ids) ? ids.includes(id) : ids === id);
    const selectedTrails = selected('trails', nextTrails);
    if (selectedTrails.join() !== trails.join()) {
      rainbowPoints.length = 0;
      ashPoint = patch = lastPointer = null;
    }
    trails = selectedTrails;
    effects = selected('effects', nextEffects);
    for (const [id, sound] of clickSounds) {
      if (effects.includes(id)) continue;
      sound.pause();
      clickSounds.delete(id);
    }
  }
  function equip(category, id, event) {
    if (!hiOptions.unlocked(id)) return;
    const items = selection(category);
    if (items) {
      if (id !== 'normal' && !categories[category].includes(id)) return;
      const adding = id !== 'normal' && !items.includes(id);
      const next = id === 'normal' ? [] : adding ? [...items, id] : items.filter(item => item !== id);
      localStorage.setItem('rouStack.' + category, JSON.stringify(next));
      apply();
      if (adding && category === 'effects') playEffect(id, event);
    } else if (category === 'background') {
      if (isWallpaper(id)) localStorage.setItem('rouBackground', id);
      else localStorage.removeItem('rouBackground');
      if (id === 'moai') localStorage.setItem(key(category), 'true');
      else localStorage.removeItem(key(category));
      apply();
    }
  }

  // Reuse a few irregular, grainy soot brushes instead of drawing solid circles.
  const sootBrushes = [];
  function sootBrush(index) {
    if (sootBrushes[index]) return sootBrushes[index];
    const brush = document.createElement('canvas');
    brush.width = brush.height = 96;
    const ctx = brush.getContext('2d');
    const pixels = ctx.createImageData(96, 96);
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 96; x++) {
        const a = Math.atan2(y - 48, x - 48);
        const grain = Math.random();
        const d = Math.hypot(x - 48, y - 48) / 48 +
          .07 * Math.sin(7 * a + index) + .04 * Math.cos(15 * a) + .16 * grain;
        const ash = 12 + grain * 24 + Math.max(0, d - .5) * 108;
        const i = (y * 96 + x) * 4;
        pixels.data[i] = ash * 1.12;
        pixels.data[i + 1] = ash * .94;
        pixels.data[i + 2] = ash * .83;
        pixels.data[i + 3] = 255 * Math.max(0, 1 - d ** 1.6) ** 2;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    sootBrushes[index] = brush;
    return brush;
  }

  function scorchTrail(radius, tile = null) {
    const trail = document.createElement('canvas');
    trail.className = 'holo-scorch';
    trail.setAttribute('aria-hidden', 'true');
    trail.width = tile ? tile.width : innerWidth;
    trail.height = tile ? tile.height : innerHeight;
    (tile || document.body).append(trail);
    const ctx = trail.getContext('2d');
    let spacing = 0;
    const molten = tile && trail.cloneNode();
    if (tile) tile.append(molten);

    // Each patch cools independently. Its dark fissures stay in the ground.
    let previous;
    function fissure(x, y, heading) {
      const heat = document.createElement('canvas');
      heat.width = heat.height = 96;
      heat.className = 'holo-embers';
      heat.setAttribute('aria-hidden', 'true');
      heat.style.left = x - 48 + 'px';
      heat.style.top = y - 48 + 'px';
      const glow = heat.getContext('2d');
      glow.translate(48, 48);
      ctx.save();
      ctx.translate(x, y);
      // Join patches so the molten channel follows the orb through turns.
      const dx = previous ? previous.x - x : 16 * Math.cos(heading);
      const dy = previous ? previous.y - y : 16 * Math.sin(heading);
      const width = 1.5 + Math.random() ** 2 * 4;
      const endWidth = previous?.width ?? 2;
      previous = { x, y, width };
      const angle = Math.atan2(dy, dx);
      const nx = -Math.sin(angle), ny = Math.cos(angle);
      const pool = Math.random() < .42 ? 3 + Math.random() * 4 : 0;
      const bend = Math.random() * 9 - 4.5;
      const points = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const offset = Math.sin(t * Math.PI) * (bend + Math.random() * 3 - 1.5);
        const w = width + (endWidth - width) * t + pool * Math.sin(t * Math.PI) ** 3;
        return { x: dx * t + nx * offset, y: dy * t + ny * offset, w };
      });
      // Taper each tributary into the rock instead of repeating closed loops.
      const streams = [points];
      for (const side of [-1, 1]) {
        if (Math.random() < .36) continue;
        const start = points[2 + Math.floor(Math.random() * 5)];
        const branch = [start];
        let direction = angle + side * (1 + Math.random());
        for (let i = 1; i <= 5; i++) {
          direction += Math.random() * 1.4 - .7;
          const length = 2 + Math.random() * 3;
          branch.push({
            x: branch[i - 1].x + Math.cos(direction) * length,
            y: branch[i - 1].y + Math.sin(direction) * length,
            w: (1 - i / 5) * 2
          });
        }
        streams.push(branch);
      }
      // Build uneven banks once, then inset the hotter layers.
      for (const stream of streams) {
        const banks = stream.map((point, i) => {
          const a = stream[Math.max(0, i - 1)], b = stream[Math.min(i + 1, stream.length - 1)];
          const normal = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
          return { ...point, u: Math.cos(normal), v: Math.sin(normal),
            left: .74 + Math.random() * .53, right: .74 + Math.random() * .53 };
        });
        for (const [color, scale, blur] of [['#140c08', 1.42, 0], ['#bd2504', 1, 9],
          ['#ff6708', .74, 3], ['#ffbd27', .46, 0], ['#fff39a', .15, 0]]) {
          const path = new Path2D();
          for (const p of banks) path.lineTo(p.x + p.u * p.w * p.left * scale, p.y + p.v * p.w * p.left * scale);
          for (let i = banks.length - 1; i >= 0; i--) {
            const p = banks[i];
            path.lineTo(p.x - p.u * p.w * p.right * scale, p.y - p.v * p.w * p.right * scale);
          }
          path.closePath();
          const layer = scale > 1 ? ctx : glow;
          layer.shadowColor = '#ff3900';
          layer.shadowBlur = blur;
          layer.fillStyle = color;
          layer.fill(path);
        }
      }
      ctx.restore();
      // Charred flakes collect near the banks, leaving the center molten.
      for (const p of points) {
        const offset = p.w * (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .65);
        glow.fillStyle = Math.random() < .7 ? '#25150fed' : '#672006df';
        glow.beginPath();
        glow.ellipse(p.x + nx * offset, p.y + ny * offset,
          .6 + Math.random() * 2.8, .4 + Math.random() * 1.3, angle + Math.random(), 0, Math.PI * 2);
        glow.fill();
      }
      if (tile) {
        molten.getContext('2d').drawImage(heat, x - 48, y - 48);
        return;
      }
      document.body.append(heat);
      const cooling = heat.animate([
        { opacity: 1, filter: 'brightness(1.35)' },
        { opacity: 1, filter: 'brightness(.95)', offset: .2 },
        { opacity: 1, filter: 'brightness(1.15)', offset: .3 },
        { opacity: .8, filter: 'brightness(.8) saturate(1.6)', offset: .6 },
        { opacity: 0, filter: 'brightness(.32) saturate(2)' }
      ], 1150 + pool * 90 + Math.random() * 350);
      cooling.onfinish = cooling.oncancel = () => heat.remove();
    }

    return {
      stamp(x, y, heading, step) {
        if (x < -radius || y < -radius || x > trail.width + radius || y > trail.height + radius) return;
        const r = radius * (1.05 + Math.random() * .35);
        ctx.drawImage(sootBrush(Math.floor(Math.random() * 5)), x - r, y - r, r * 2, r * 2);
        // Scatter splinters of char and pale ash along both edges.
        for (let i = 0; i < 9; i++) {
          const offset = (Math.random() - .5) * radius * 2.1;
          const size = .5 + Math.random() ** 3 * 3;
          ctx.fillStyle = Math.random() < .75 ? '#100d0bc4' : '#b5a7996b';
          ctx.beginPath();
          ctx.ellipse(x - Math.sin(heading) * offset, y + Math.cos(heading) * offset,
            size, size * .45, heading + Math.random() - .5, 0, Math.PI * 2);
          ctx.fill();
        }
        spacing -= step;
        if (spacing <= 0) {
          const offset = radius * .45 * (Math.random() - .5);
          fissure(x - Math.sin(heading) * offset, y + Math.cos(heading) * offset, heading + Math.PI);
          spacing = 18 + Math.random() * 8;
        }
      },
      fade() {
        const fade = trail.animate([{ opacity: .94 }, { opacity: 0 }], { delay: 1200, duration: 1400, fill: 'forwards' });
        fade.onfinish = fade.oncancel = () => trail.remove();
      }
    };
  }

  let impactShake;
  function purpleImpact(x, y) {
    const still = reduced.matches;
    if (!still) {
      impactShake?.cancel();
      impactShake = document.documentElement.animate([
        '0 0', '-3px 2px', '3px -2px', '-2px -1px', '1px 1px', '-1px 0', '0 0'
      ].map(translate => ({ translate })), 190);
    }
    const radius = still ? 70 : Math.min(300, Math.max(165, innerWidth * .26));
    const blast = document.createElement('canvas');
    blast.width = blast.height = Math.ceil(radius * 2);
    blast.setAttribute('aria-hidden', 'true');
    blast.style.cssText = 'position:fixed;pointer-events:none;z-index:3001';
    blast.style.left = x - radius + 'px';
    blast.style.top = y - radius + 'px';
    document.body.append(blast);
    const ctx = blast.getContext('2d');
    ctx.translate(radius, radius);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(.18, '#ffd6ff');
    glow.addColorStop(.38, '#d456ff');
    glow.addColorStop(.65, '#7700ef99');
    glow.addColorStop(1, '#5200ff00');
    const sparks = Array.from({ length: 54 }, () => ({
      angle: Math.random() * Math.PI * 2,
      reach: radius * (.38 + Math.random() * .58),
      width: 1 + Math.random() * 4
    }));
    const start = performance.now();
    function draw(now) {
      const t = Math.max(0, (now - start) / (still ? 240 : 720));
      if (t >= 1) return blast.remove();
      ctx.clearRect(-radius, -radius, radius * 2, radius * 2);
      const expansion = 1 - (1 - t) ** 4;
      const size = radius * (still ? 1 : .22 + .72 * expansion);
      ctx.save();
      ctx.scale(size, size);
      ctx.globalAlpha = (1 - t) ** 1.6;
      ctx.fillStyle = glow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
      if (!still) {
        ctx.save();
        ctx.globalAlpha = (1 - t) ** 2;
        ctx.shadowColor = '#9a00ff';
        ctx.shadowBlur = 14;
        for (const scale of [.74, 1]) {
          ctx.beginPath();
          ctx.arc(0, 0, size * scale, 0, 2 * Math.PI);
          ctx.lineWidth = (1 - t) * (scale === 1 ? 6 : 3);
          ctx.strokeStyle = scale === 1 ? '#fbe2ff' : '#c56aff';
          ctx.stroke();
        }
        ctx.restore();
        ctx.lineCap = 'round';
        for (const spark of sparks) {
          const distance = spark.reach * (1 - (1 - t) ** 2);
          const tail = distance * (.42 + .56 * expansion);
          const dx = Math.cos(spark.angle), dy = Math.sin(spark.angle);
          ctx.globalAlpha = 1 - t;
          ctx.strokeStyle = spark.width > 3 ? '#ab48ff' : '#fff1ff';
          ctx.lineWidth = spark.width * (1 - t);
          ctx.beginPath();
          ctx.moveTo(dx * tail, dy * tail);
          ctx.lineTo(dx * distance, dy * distance);
          ctx.stroke();
        }
      }
      requestAnimationFrame(draw);
    }
    draw(start);
  }

  function trackPurple(shot, orb, startX, startY) {
    const radius = orb.offsetWidth / 2;
    const trail = reduced.matches ? null : scorchTrail(radius);
    const buttons = homeOrShop ? document.querySelectorAll('body > button, body > a[href], #dashBtn, #tree:not(.off-season)') : [];
    let x = startX, y = startY, heading = 0, elapsed = 0, last = performance.now();
    const speed = Math.max(820, Math.min(1550, innerWidth * 1.1));

    function tick(now) {
      const dt = Math.max(0, Math.min(50, now - last));
      last = now;
      elapsed += dt;
      const blocked = document.querySelector('dialog[open], #achievementsOverlay.open, #settingsModal[style*="display: block"]');
      const offscreen = x < -340 || x > innerWidth + 340 || y < -340 || y > innerHeight + 340;
      if (blocked || offscreen || !shot.isConnected || elapsed >= 1800) {
        trail?.fade();
        shot.remove();
        return;
      }
      const targets = [];
      for (const button of buttons) {
        if (!canHitButton(button, 'holoPurple') || !button.getClientRects().length) continue;
        const style = getComputedStyle(button);
        if (style.visibility !== 'visible' || style.opacity === '0') continue;
        const box = button.getBoundingClientRect();
        if (box.right <= 0 || box.left >= innerWidth || box.bottom <= 0 || box.top >= innerHeight) continue;
        targets.push({ button, box });
      }
      // Short steps keep collisions reliable even when frames arrive late.
      let remaining = speed * dt / 1000;
      while (remaining > 0) {
        const step = Math.min(6, remaining);
        remaining -= step;
        let nearest = Infinity, angle = heading;
        for (const { button, box } of targets) {
          const dx = Math.max(box.left - x, 0, x - box.right);
          const dy = Math.max(box.top - y, 0, y - box.bottom);
          if (dx * dx + dy * dy <= radius * radius) {
            disintegrateButton(button);
            purpleImpact(Math.max(box.left, Math.min(x, box.right)),
              Math.max(box.top, Math.min(y, box.bottom)));
            trail?.fade();
            shot.remove();
            return;
          }
          const tx = (box.left + box.right) / 2 - x;
          const ty = (box.top + box.bottom) / 2 - y;
          const distance = Math.hypot(tx, ty);
          if (distance < nearest) {
            nearest = distance;
            angle = Math.atan2(ty, tx);
          }
        }
        // Turn more tightly near the target to avoid orbiting small buttons.
        if (x === startX && y === startY && Math.cos(angle) < 0) heading = Math.PI;
        const delta = Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading));
        const turn = step / Math.min(88, nearest * .28);
        heading += Math.max(-turn, Math.min(turn, delta));
        x += step * Math.cos(heading);
        y += step * Math.sin(heading);
        trail?.stamp(x, y, heading, step);
      }
      if (!reduced.matches) {
        orb.style.transform = 'translate(' + (x - startX) + 'px,' + (y - startY) + 'px) rotate(' + heading + 'rad)';
      } else {
        orb.style.opacity = Math.max(0, 1 - elapsed / 220);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function launchPurple(event) {
    // An equip preview or a click inside a menu should never destroy controls behind it.
    const inMenu = Boolean(event?.target?.closest('dialog, [role="dialog"], #settingsModal'));
    const shot = document.createElement('div');
    shot.className = 'holo-shot';
    shot.setAttribute('aria-hidden', 'true');
    let x, y;
    function aim(point) {
      x = point.clientX;
      y = point.clientY;
      shot.style.left = x + 'px';
      shot.style.top = y + 'px';
    }
    aim(event?.detail ? event : { clientX: innerWidth / 2, clientY: innerHeight / 2 });
    if (shot.showPopover) shot.popover = 'manual';
    document.body.append(shot);
    shot.showPopover?.();

    function orb(color) {
      const node = document.createElement('span');
      node.className = 'holo-core ' + color;
      node.innerHTML = '<i></i>';
      shot.append(node);
      return node;
    }
    function fire() {
      window.removeEventListener('pointermove', aim);
      if (!shot.isConnected) return;
      shot.replaceChildren();
      shot.classList.add('fused');
      const purple = orb('purple');
      if (!inMenu) {
        if (reduced.matches) return trackPurple(shot, purple, x, y);
        const burst = purple.animate([{ scale: '.3' }, { scale: '1.24' }, { scale: '1' }], 140);
        burst.onfinish = () => trackPurple(shot, purple, x, y);
        burst.oncancel = () => shot.remove();
        return;
      }
      const distance = innerWidth - x + 340;
      const flight = purple.animate(reduced.matches ? [{ opacity: 1 }, { opacity: 0 }] : [
        { transform: 'scale(.3)' },
        { transform: 'scale(1.24)', offset: .12 },
        { transform: 'scale(1)', offset: .21, easing: 'cubic-bezier(.34,0,.8,.75)' },
        { transform: 'translateX(' + distance + 'px)' }
      ], reduced.matches ? 220 : 390 + 380 * distance / innerWidth);
      flight.onfinish = flight.oncancel = () => shot.remove();
    }
    if (reduced.matches) return fire();

    // Track the pointer during the charge, then lock the flight path at fusion.
    if (event?.detail && event.pointerType !== 'touch') window.addEventListener('pointermove', aim);
    const radius = Math.min(110, innerWidth * .21, innerHeight * .2);
    const shift = Math.max(radius + 26 - x, Math.min(0, innerWidth - x - radius - 26));
    for (const side of [-1, 1]) {
      const charge = orb(side < 0 ? 'red' : 'blue');
      const start = side * radius + shift;
      const arc = side * radius * .38;
      const animation = charge.animate([
        { transform: 'translate(' + start + 'px, 0) scale(0)' },
        { transform: 'translate(' + start + 'px,' + arc + 'px) scale(1.15)', offset: .32 },
        { transform: 'translate(' + start + 'px, 0) scale(1)', offset: .56, easing: 'ease-in' },
        { transform: 'translate(' + start * .55 + 'px,' + -arc + 'px) scale(1.1)', offset: .84 },
        { transform: 'translate(0, 0) scale(.72)' }
      ], { duration: 520, fill: 'both' });
      if (side === 1) {
        animation.onfinish = fire;
        animation.oncancel = () => {
          window.removeEventListener('pointermove', aim);
          shot.remove();
        };
      }
    }
  }

  function playEffect(effect, event) {
    if (effect === 'holoPurple') return launchPurple(event);
    if (!sounds[effect]) return;
    if (!clickSounds.has(effect)) clickSounds.set(effect, new Audio(sounds[effect]));
    const clickSound = clickSounds.get(effect);
    clickSound.volume = .45 / Math.sqrt(effects.filter(id => sounds[id]).length);
    clickSound.currentTime = 0;
    clickSound.play().catch(() => {});
  }
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.calvin-heart, .apple-stage')) effects.forEach(id => playEffect(id, event));
  }, true);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rainbowLife = 220;
  const colors = ['#ff385c', '#ff922e', '#ffe940', '#37e987', '#28cbff', '#5854ff', '#c543ff'];
  function drawRainbow(now) {
    const points = rainbowPoints;
    while (points.length && now - points[0].time >= rainbowLife) points.shift();
    if (points.length < 2 || reduced.matches) {
      rainbowCanvas.remove();
      rainbowCanvas = null;
      return;
    }
    const ctx = rainbowCanvas.getContext('2d');
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = 'round';
    // Offset each stripe across the path, then round corners through midpoints.
    const ribbon = points.map((p, i) => {
      const a = points[i - 1] || p, b = points[i + 1] || p;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const life = Math.min(1, 1 - (now - p.time) / rainbowLife);
      return { ...p, life, nx: -Math.sin(angle) * life, ny: Math.cos(angle) * life };
    });
    colors.forEach((color, band) => {
      const offset = (band - 3) * 2;
      ctx.strokeStyle = color;
      let x, y;
      for (let i = 0; i < ribbon.length - 1; i++) {
        const a = ribbon[i], b = ribbon[i + 1];
        const ax = a.x + a.nx * offset, ay = a.y + a.ny * offset;
        const bx = b.x + b.nx * offset, by = b.y + b.ny * offset;
        ctx.beginPath();
        ctx.moveTo(x ?? ax, y ?? ay);
        x = (ax + bx) / 2;
        y = (ay + by) / 2;
        ctx.quadraticCurveTo(ax, ay, x, y);
        if (i === ribbon.length - 2) ctx.lineTo(bx, by);
        ctx.globalAlpha = b.life;
        ctx.lineWidth = 2.5 * b.life;
        ctx.stroke();
      }
    });
    requestAnimationFrame(drawRainbow);
  }

  // Small local canvases keep the cursor trail independent of the screen size.
  const ashScale = .4;
  function ashTile(preview = false) {
    const tile = document.createElement('div');
    tile.className = 'ash-trail';
    tile.setAttribute('aria-hidden', 'true');
    tile.width = preview ? 540 : 320;
    tile.height = preview ? 160 : 320;
    tile.style.width = tile.width * ashScale + 'px';
    tile.style.height = tile.height * ashScale + 'px';
    const path = scorchTrail(38, tile);
    if (preview) {
      for (let x = 50; x < 490; x += 5) {
        const phase = x / 68;
        path.stamp(x, 80 + 27 * Math.sin(phase), Math.atan(.4 * Math.cos(phase)), 5);
      }
      return tile;
    }
    document.body.append(tile);
    tile.lastChild.animate([{ filter: 'brightness(1.3)' }, { filter: 'brightness(.55)', opacity: 0 }],
      { delay: 100, duration: 300, fill: 'forwards' });
    const fade = tile.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 160, duration: 340, fill: 'forwards' });
    fade.onfinish = fade.oncancel = () => tile.remove();
    return { tile, path };
  }

  let ashPoint, patch;
  function drawAsh(event) {
    const x = event.clientX, y = event.clientY, time = event.timeStamp;
    if (!ashPoint || time - ashPoint.time > 100 || event.pointerId !== ashPoint.id) {
      ashPoint = { x, y, time, id: event.pointerId };
      patch = null;
    }
    const dx = x - ashPoint.x, dy = y - ashPoint.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 2) return;
    const heading = Math.atan2(dy, dx);
    const steps = Math.ceil(distance / (6 * ashScale));
    for (let i = 1; i <= steps; i++) {
      const u = ashPoint.x + dx * i / steps, v = ashPoint.y + dy * i / steps;
      if (!patch || time - patch.time > 160 || Math.hypot(u - patch.x, v - patch.y) > 42) {
        patch = { ...ashTile(), x: u, y: v, time };
        patch.tile.style.left = u - 64 + 'px';
        patch.tile.style.top = v - 64 + 'px';
      }
      patch.path.stamp(160 + (u - patch.x) / ashScale, 160 + (v - patch.y) / ashScale,
        heading, distance / steps / ashScale);
    }
    ashPoint = { x, y, time, id: event.pointerId };
  }

  // Smooth the perpendicular offset and keep the lanes stable on direction reversals.
  let lastPointer;
  function trailNormal(event) {
    const { clientX: x, clientY: y, timeStamp: time, pointerId: id } = event;
    const prev = lastPointer;
    if (!prev || time - prev.time > 100 || id !== prev.id) {
      return lastPointer = { x, y, time, id, nx: 0, ny: 1 };
    }
    const dx = x - prev.x, dy = y - prev.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return prev;
    const sign = dx * prev.ny - dy * prev.nx < 0 ? -1 : 1;
    const weight = Math.min(1, distance / 15);
    const nx = prev.nx * (1 - weight) - sign * dy / distance * weight;
    const ny = prev.ny * (1 - weight) + sign * dx / distance * weight;
    const length = Math.hypot(nx, ny);
    return lastPointer = { x, y, time, id, nx: nx / length, ny: ny / length };
  }

  let last = -Infinity;
  document.addEventListener('pointermove', event => {
    if (!trails.length || reduced.matches) return;
    const ash = trails.includes('ash'), rainbow = trails.includes('rainbow');
    const { nx, ny } = trails.length > 1 ? trailNormal(event) : { nx: 0, ny: 0 };
    const gap = ash && rainbow ? 13 : 0;
    if (ash) drawAsh({
      clientX: event.clientX + nx * gap, clientY: event.clientY + ny * gap,
      timeStamp: event.timeStamp, pointerId: event.pointerId
    });
    if (rainbow) {
      const point = { x: event.clientX - nx * gap, y: event.clientY - ny * gap, time: performance.now(), id: event.pointerId };
      const from = rainbowPoints.at(-1);
      if (from && (point.id !== from.id || point.time - from.time > 100)) rainbowPoints.length = 0;
      rainbowPoints.push(point);
      if (!rainbowCanvas && rainbowPoints.length >= 2) {
        rainbowCanvas = document.createElement('canvas');
        rainbowCanvas.className = 'rainbow-trail';
        rainbowCanvas.setAttribute('aria-hidden', 'true');
        const scale = Math.min(2, devicePixelRatio);
        rainbowCanvas.width = innerWidth * scale;
        rainbowCanvas.height = innerHeight * scale;
        rainbowCanvas.getContext('2d').scale(scale, scale);
        document.body.append(rainbowCanvas);
        requestAnimationFrame(drawRainbow);
      }
    }
    if (!trails.includes('moai') || event.timeStamp - last < 48) return;
    last = event.timeStamp;
    const mark = document.createElement('span');
    mark.className = 'moai-trail';
    mark.textContent = '🗿';
    mark.setAttribute('aria-hidden', 'true');
    if (trails.length > 1) {
      const offset = gap ? -36 : 30;
      mark.style.translate = '-50% -50%';
      mark.style.left = event.clientX + nx * offset + 'px';
      mark.style.top = event.clientY + ny * offset + 'px';
    } else {
      mark.style.left = event.clientX + 'px';
      mark.style.top = event.clientY + 'px';
    }
    document.body.append(mark);
    setTimeout(() => mark.remove(), 500);
  });
  if (homeOrShop) {
    document.addEventListener('rou-banner-rendered', () => {
      styleBanner(selection('text-picture-effects'));
    });
    reduced.addEventListener('change', apply);
  }
  if (!embedded) {
    window.addEventListener('pageshow', event => {
      apply();
      if (event.persisted) sizeKidWall();
    });
    window.addEventListener('storage', apply);
    apply();
  }
  return { bannerFont, fontFamily, glitchBanner, applyPointerOptions, selection, currentBackground, scatterKids,
    ashPreview: () => ashTile(true), equip, prepareWallpaper, boomSource };
})();
