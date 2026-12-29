(() => {
  const heart = document.querySelector('.calvin-heart');
  const originalHeart = heart.textContent;
  const originalLabel = heart.getAttribute('aria-label');
  const taps = [];
  const portrait = new Image();
  const stage = document.createElement('dialog');
  stage.className = 'apple-stage';
  stage.setAttribute('aria-label', 'Bad Apple photo mosaic');
  stage.innerHTML = '<video playsinline preload="metadata" aria-hidden="true"></video><canvas aria-hidden="true"></canvas><output></output>';
  const video = stage.querySelector('video');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const message = stage.querySelector('output');
  let frame;
  let lastPosition = 0;
  let skipped = false;

  function start() {
    if (stage.open || !heart.isConnected) return;
    document.body.append(stage);
    stage.showModal();
    resize();
    message.textContent = '';
    lastPosition = 0;
    skipped = false;
    video.currentTime = 0;
    video.play().catch(error => {
      if (!stage.open || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        stage.close();
        heart.title = 'Tap to start Bad Apple';
      } else {
        message.textContent = 'Could not play the video. Tap to close.';
      }
    });
  }

  heart.addEventListener('click', () => {
    if (heart.dataset.state === 'rotten') return start();
    if (heart.dataset.state === 'fresh') return;
    const now = performance.now();
    while (taps.length && now - taps[0] > 2000) taps.shift();
    taps.push(now);
    if (taps.length < 5) return;
    heart.textContent = '🍎';
    heart.dataset.state = 'fresh';
    heart.setAttribute('aria-label', 'Fresh apple');
    portrait.src = 'assets/apple-rick.png';
    video.src = 'assets/calvin-apple.mp4';
    setTimeout(() => {
      heart.dataset.state = 'rotten';
      heart.setAttribute('aria-label', 'Rotten apple');
      heart.title = 'Bad Apple';
    }, 10000);
  });

  function resize() {
    // Use whole pixels per tile so the faces line up with the sampled frame.
    const unit = Math.min(30, Math.ceil(Math.min(innerWidth / 80, innerHeight / 60) * devicePixelRatio));
    canvas.width = 80 * unit;
    canvas.height = 60 * unit;
    tile.width = tile.height = unit;
    prepareTile();
  }
  stage.addEventListener('click', () => stage.close());
  stage.addEventListener('close', () => {
    video.pause();
    stopDrawing();
    stage.remove();
  });
  window.addEventListener('pagehide', () => { if (stage.open) stage.close(); });
  window.addEventListener('resize', () => { if (stage.open) resize(); });
  // A browser may split played ranges even on a continuous viewing.
  // Only flag an actual forward seek, never a buffering pause or a dropped frame.
  video.ontimeupdate = () => {
    if (!video.seeking) lastPosition = video.currentTime;
  };
  video.onseeking = () => {
    if (video.currentTime > lastPosition + 1) skipped = true;
  };
  video.onended = () => {
    if (!stage.open) return;
    stage.close();
    taps.length = 0;
    delete heart.dataset.state;
    heart.textContent = originalHeart;
    heart.setAttribute('aria-label', originalLabel);
    heart.removeAttribute('title');
    if (skipped) return;
    const reward = 'Bad Apple · Reimu cursor unlocked!';
    if (window.ROUAchievements) window.ROUAchievements.unlock('bad-apple', reward);
    else unlockWithPopup('bad-apple', reward);
  };
  video.onpause = stopDrawing;
  video.onplay = () => {
    stopDrawing();
    tick();
  };
  video.onseeked = video.onloadeddata = render;
  video.onerror = () => { message.textContent = 'Could not load the video.'; };
  portrait.onerror = () => { message.textContent = 'Could not load the portrait.'; };
  portrait.onload = prepareTile;

  // Composite directly from the playing MP4. Drawing without reading back
  // pixels also works when the page is opened from a local file.
  const sample = document.createElement('canvas');
  sample.width = 80;
  sample.height = 60;
  const sampler = sample.getContext('2d');
  const tile = document.createElement('canvas');
  let pattern;
  function prepareTile() {
    if (!portrait.naturalWidth) return;
    const pen = tile.getContext('2d');
    pen.filter = 'grayscale(1) contrast(1.25)';
    pen.drawImage(portrait, 104, 0, 290, 290, 0, 0, tile.width, tile.height);
    pattern = ctx.createPattern(tile, 'repeat');
    render();
  }
  function render() {
    if (!stage.open || video.readyState < 2 || !pattern) return;
    sampler.drawImage(video, 0, 0, sample.width, sample.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sample, 0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.globalAlpha = .42;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  function tick() {
    if (!stage.open || video.paused) return;
    render();
    frame = video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
  }
  function stopDrawing() {
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
    else cancelAnimationFrame(frame);
  }
})();
