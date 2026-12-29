// Shared by the home page and Calvin's Shop. Save reward IDs only.
const hiOptions = (() => {
  const passwordModes = ['brainrot', 'deltarune', 'og'];
  const lasers = { steak: 'Charlie the Steak', levy: 'Levy', mittens: 'Mittens' };
  const modes = [...passwordModes, 'knight', 'moai', 'johnPork', ...Object.keys(lasers)];
  const pictures = {
    deltarune: 'https://media.tenor.com/pDlPbgvTF8cAAAAM/deltarune-delta-rune.gif',
    knight: 'assets/knight-banner.gif',
    johnPork: 'assets/john-pork.jpeg',
    steak: 'assets/laser-steak.png',
    levy: 'assets/levy.png',
    mittens: 'assets/mittens.gif'
  };
  const shortcutKey = 'rouHiShortcut';
  const unlockKey = id => 'rouHiUnlocked.' + id;
  const banner = () => modes.find(id => localStorage.getItem(id + 'Mode') === 'true' &&
    (passwordModes.includes(id) || unlocked(id))) || 'normal';
  const shortcut = () => {
    if (lasers[banner()]) return null;
    const id = localStorage.getItem(shortcutKey);
    return id === 'brainrot' || (id === 'moai' && unlocked(id)) ? id : 'normal';
  };
  function unlocked(id) {
    const achievement = { ash: 'ashes-to-ashes', knight: 'roaring-knight-win', levy: 'four-eyes', mittens: 'four-eyes' }[id];
    if (!achievement) return id === 'normal' || localStorage.getItem(unlockKey(id)) === 'true';
    try {
      return Boolean(JSON.parse(localStorage.getItem('rouAchievements'))?.[achievement]);
    } catch {
      return false;
    }
  }

  // Older saves kept the active mode and the OG achievement, but no inventory.
  const current = banner();
  if (passwordModes.includes(current)) localStorage.setItem(unlockKey(current), 'true');
  if (current === 'brainrot' && localStorage.getItem(shortcutKey) === null) {
    localStorage.setItem(shortcutKey, 'brainrot');
  }
  try {
    if (JSON.parse(localStorage.getItem('rouAchievements'))?.['secret-identity']) {
      localStorage.setItem(unlockKey('og'), 'true');
    }
  } catch { /* Ignore unreadable legacy achievements. */ }

  function equipBanner(id) {
    if (!unlocked(id)) return;
    for (const mode of modes) localStorage.setItem(mode + 'Mode', String(id === mode));
  }
  function equipShortcut(id) {
    if (lasers[banner()]) return;
    if (unlocked(id) && ['normal', 'brainrot', 'moai'].includes(id)) localStorage.setItem(shortcutKey, id);
  }
  function activate(id) {
    if (passwordModes.includes(id)) localStorage.setItem(unlockKey(id), 'true');
    equipBanner(id);
    equipShortcut(id === 'brainrot' ? id : 'normal');
  }
  return { pictures, lasers, banner, shortcut, unlocked, equipBanner, equipShortcut, activate };
})();
