const shopCursor = (() => {
  const key = 'rouCursor';
  const script = document.currentScript;
  const scriptURL = new URL(script.getAttribute('src'), location.href);
  const root = document.documentElement;
  const frames = [];
  let shot;
  let stopTimer;

  function stopShot() {
    clearTimeout(stopTimer);
    shot?.remove();
    shot = null;
    root.classList.remove('gaster-firing');
    window.removeEventListener('pointermove', follow);
  }

  function follow(event) {
    if (!shot || event.pointerType === 'touch') return;
    shot.style.left = event.clientX + 'px';
    shot.style.top = event.clientY + 'px';
  }

  function fire(event) {
    if (event.button !== 0 || !event.isPrimary || event.pointerType === 'touch' ||
        !root.classList.contains('gaster-cursor') || !matchMedia('(any-pointer: fine)').matches) return;
    stopShot();
    shot = document.createElement('div');
    shot.className = 'gaster-shot';
    shot.setAttribute('aria-hidden', 'true');
    frames.forEach((frame, i) => shot.style.setProperty('--jaw' + i, 'url("' + frame.src + '")'));
    follow(event);
    // A manual popover keeps the beam above an open shop without taking focus.
    if (shot.showPopover) shot.popover = 'manual';
    document.body.append(shot);
    shot.showPopover?.();
    root.classList.add('gaster-firing');
    window.addEventListener('pointermove', follow);
    stopTimer = setTimeout(stopShot, 500);
  }

  window.addEventListener('pointerdown', fire, { capture: true, passive: true });
  window.addEventListener('blur', stopShot);
  window.addEventListener('pagehide', stopShot);
  document.addEventListener('pointerleave', stopShot);
  function unlocked(id = 'gaster') {
    const achievement = { gaster: 'sans-normal', reimu: 'bad-apple' }[id];
    if (!achievement) return false;
    try {
      return Boolean(JSON.parse(localStorage.getItem('rouAchievements'))?.[achievement]);
    } catch {
      return false;
    }
  }
  function current() {
    if (localStorage.getItem(key) === 'moai' && hiOptions.unlocked('moai')) return 'moai';
    const id = localStorage.getItem(key);
    return unlocked(id) ? id : 'normal';
  }
  function apply() {
    applyCursor(current());
  }
  function applyCursor(cursor) {
    root.classList.toggle('moai-cursor', cursor === 'moai');
    root.classList.toggle('reimu-cursor', cursor === 'reimu');
    const enabled = cursor === 'gaster';
    root.classList.toggle('gaster-cursor', enabled);
    if (!enabled) stopShot();
    else if (!frames.length) {
      for (let i = 0; i < 5; i++) {
        const frame = new Image();
        frame.src = new URL('sans-fight/source/Animations/GasterBlaster/Fire/00' + i + '.png', scriptURL).href;
        frames.push(frame);
      }
    }
  }
  function equip(id) {
    if (id === 'normal') localStorage.removeItem(key);
    else if (id === 'moai' && hiOptions.unlocked(id)) localStorage.setItem(key, id);
    else if (unlocked(id)) localStorage.setItem(key, id);
    apply();
  }
  if (!script.hasAttribute('data-frame')) {
    window.addEventListener('pageshow', apply);
    window.addEventListener('storage', event => {
      if ([key, 'rouAchievements', null].includes(event.key)) apply();
    });
    apply();
  }
  return { applyCursor, unlocked, current, equip };
})();
