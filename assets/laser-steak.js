// Only the current document remembers which controls have been hit.
const beamDuration = 350;
const beamTravel = 140;
const crumbleTime = 200;
const activeHits = new WeakMap();

// Only complementary attacks can share a button, and their impact windows must overlap.
function canHitButton(target, source, now = performance.now()) {
  if (!target.inert) return true;
  const hit = activeHits.get(target);
  if (!hit) return false;
  if (source === 'holoPurple' && hit.source === 'steak') return now < hit.ends;
  return source === 'steak' && hit.source === 'holoPurple' && now + beamTravel < hit.ends;
}
const eyePositions = {
  steak: [[374 / 947, 153 / 901], [593 / 947, 153 / 901]],
  levy: [[491 / 1254, 444 / 1254], [771 / 1254, 444 / 1254]],
  mittens: [[154 / 498, 213 / 498], [259 / 498, 210 / 498]]
};
const previousShot = new WeakMap();
function fireBannerLasers(banner) {
  const image = document.querySelector('#hi .' + banner + '-banner');
  if (!image?.naturalWidth) return;
  const start = performance.now();
  const targets = [...document.querySelectorAll('#dashBtn, #sansBtn, #knightBtn, #nextBtn, #settingsBtn, #tree:not(.off-season)')]
    .filter(el => canHitButton(el, banner, start) && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
  if (!targets.length) return;
  if (banner === 'steak') {
    const last = previousShot.get(image);
    if (last !== undefined && start - last < beamDuration) {
      unlockWithPopup('four-eyes', '4 eyes · Levy and Mittens unlocked!');
    }
    previousShot.set(image, start);
  }
  const target = targets[Math.floor(Math.random() * targets.length)];
  disintegrateButton(target, image, banner, start);
}

function disintegrateButton(target, image = null, banner = null, start = performance.now()) {
  const source = banner ?? 'holoPurple';
  if (!canHitButton(target, source, start)) return;
  const delay = image ? beamTravel : 0;
  const first = activeHits.get(target);
  if (first) {
    activeHits.delete(target);
    const overlap = Math.max(first.impact, start + delay);
    const unlock = () => unlockWithPopup('ashes-to-ashes', 'Ashes to Ashes · Ash Trail unlocked!');
    if (overlap > start) setTimeout(unlock, overlap - start);
    else unlock();
    // The original attack already animates the button. Only draw a second beam if needed.
    if (!image) return;
  } else {
    target.inert = true;
    activeHits.set(target, { source, impact: start + delay, ends: start + delay + crumbleTime });
  }
  const box = target.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3000';
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Sweep across the button, releasing fragments along the disappearing edge.
  const sparks = Array.from({ length: 70 }, () => ({
    u: Math.random(), v: Math.random(), vx: Math.random() * 140 - 70,
    vy: -Math.random() * 115, size: 1 + Math.random() * 4,
    color: ['#fff1b3', '#ffae31', '#ff4920', '#802932', '#303039'][Math.floor(Math.random() * 5)]
  }));
  function drawEyes(t) {
    const face = image.getBoundingClientRect();
    const reach = reduced ? 1 : Math.min(1, Math.max(0, (t - 65) / 75));
    ctx.save();
    ctx.globalAlpha = Math.min(1, (beamDuration - t) / 85);
    ctx.shadowColor = '#ff0018';
    ctx.shadowBlur = 10;
    for (const [u, v] of eyePositions[banner]) {
      const eyeX = face.left + face.width * u;
      const eyeY = face.top + face.height * v;
      ctx.beginPath();
      ctx.moveTo(eyeX, eyeY);
      ctx.lineTo(eyeX + (x - eyeX) * reach, eyeY + (y - eyeY) * reach);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ff1233';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#fff9df';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, Math.min(11, face.width * .035), 0, Math.PI * 2);
      ctx.fillStyle = '#ff2434';
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (image && t < beamDuration) drawEyes(t);
    if (!first && t >= delay) {
      const progress = Math.min(1, (t - delay) / crumbleTime);
      if (!reduced) {
        target.style.clipPath = 'inset(0 0 0 ' + progress * 100 + '%)';
        for (const p of sparks) {
          const age = (t - delay - p.u * crumbleTime) / 460;
          if (age < 0 || age >= 1) continue;
          ctx.globalAlpha = 1 - age;
          ctx.fillStyle = p.color;
          ctx.fillRect(box.left + p.u * box.width + age * p.vx,
            box.top + p.v * box.height + age * p.vy + 85 * age * age, p.size, p.size);
        }
        ctx.globalAlpha = 1;
      }
      if (progress === 1) {
        activeHits.delete(target);
        target.style.display = 'none';
      }
    }
    if (t < (reduced ? beamDuration : 800)) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
