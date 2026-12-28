// A visit on April 1 unlocks the full set, even when entering a game directly.
(() => {
  function grant() {
    const now = new Date();
    if (now.getMonth() !== 3 || now.getDate() !== 1) return;
    try {
      if (localStorage.getItem('rouHiUnlocked.moai') === 'true') return;
      localStorage.setItem('rouHiUnlocked.moai', 'true');
    } catch { return; }
    const notice = document.createElement('div');
    notice.setAttribute('role', 'status');
    notice.textContent = '🗿 April Fools! Moai unlocked in all 7 shop categories.';
    notice.style.cssText = 'position:fixed;bottom:12%;left:50%;transform:translateX(-50%);width:max-content;max-width:80vw;z-index:100000;pointer-events:none;background:#202526;color:white;padding:12px 16px;border-radius:10px;text-align:center;font:600 15px/1.4 system-ui';
    document.body.append(notice);
    setTimeout(() => notice.remove(), 5000);
  }
  grant();
  window.addEventListener('pageshow', grant);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) grant(); });
})();
