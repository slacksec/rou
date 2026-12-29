const rouKeys = (() => {
  const key = 'rouKeyTenths';
  // Local file previews have unlimited spending without changing the saved wallet.
  const unlimited = location.protocol === 'file:';
  const rewards = { hi: 1, normal: 10, hard: 50, sans: 100, knight: 200 };
  const rates = { mana: 5000, coins: 1000 };

  function savedBalance() {
    const n = Number(localStorage.getItem(key) ?? 0);
    if (!Number.isSafeInteger(n) || n < 0) throw new Error('Key balance unavailable.');
    return n;
  }

  function balance() {
    return unlimited ? Infinity : savedBalance();
  }

  function credit(tenths) {
    const next = savedBalance() + tenths;
    if (!Number.isSafeInteger(next)) throw new Error('Key balance unavailable.');
    localStorage.setItem(key, String(next));
  }

  let activeNotice, noticeTimer, recentTotal = 0;
  function showReward(amount) {
    recentTotal += amount;
    activeNotice?.remove();
    clearTimeout(noticeTimer);
    const notice = document.createElement('div');
    activeNotice = notice;
    notice.setAttribute('role', 'status');
    notice.textContent = '+' + recentTotal / 10 + (recentTotal === 10 ? ' key' : ' keys');
    notice.style.cssText = 'position:fixed;z-index:200000;bottom:8%;left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:12px;background:#173e30;color:white;pointer-events:none;font:700 18px system-ui';
    document.body.append(notice);
    noticeTimer = setTimeout(() => {
      notice.remove();
      recentTotal = 0;
      activeNotice = null;
    }, 2400);
  }

  function earn(source) {
    const amount = rewards[source];
    try {
      credit(amount);
      if (source !== 'hi') showReward(amount);
    } catch (error) {
      console.warn('Could not save key reward', error);
    }
  }

  const milestones = ['game-on', 'runner-found', 'runner-rich'];
  function rewardAchievements() {
    try {
      const earned = JSON.parse(localStorage.getItem('rouAchievements')) || {};
      const paid = JSON.parse(localStorage.getItem('rouPaidMilestones')) || [];
      const pending = milestones.filter(id => earned[id] && !paid.includes(id));
      if (!pending.length) return;
      const amount = pending.length * 500;
      const before = savedBalance();
      credit(amount);
      try {
        localStorage.setItem('rouPaidMilestones', JSON.stringify([...paid, ...pending]));
      } catch (error) {
        localStorage.setItem(key, String(before));
        throw error;
      }
      showReward(amount);
    } catch (error) {
      console.warn('Could not save achievement rewards', error);
    }
  }
  document.addEventListener('DOMContentLoaded', rewardAchievements);

  function read(source) {
    const storageKey = source === 'mana' ? 'gd2_mana' : 'streetRunnerSave';
    const raw = localStorage.getItem(storageKey);
    const save = JSON.parse(raw);
    const amount = raw === null ? 0 : source === 'mana' ? save : save?.totalCoins;
    if (!Number.isFinite(amount) || amount < 0) throw new Error('Game balance unavailable.');
    return { storageKey, raw, save, amount };
  }

  function exchange(source) {
    if (unlimited) return false;
    const cost = rates[source];
    const { storageKey, raw, save, amount } = read(source);
    if (!cost || amount < cost) return false;
    const remaining = amount - cost;
    const updated = source === 'mana' ? remaining : { ...save, totalCoins: remaining };
    localStorage.setItem(storageKey, JSON.stringify(updated));
    try {
      credit(10);
    } catch (error) {
      localStorage.setItem(storageKey, raw);
      throw error;
    }
    return true;
  }
  const prices = Object.freeze({ steak: 100, johnPork: 50, porkRing: 30, fahhh: 30, holoPurple: 100, rainbow: 5 });
  function buy(id) {
    const price = prices[id];
    if (!Number.isInteger(price)) return false;
    const owned = 'rouHiUnlocked.' + id;
    if (localStorage.getItem(owned) === 'true') return false;
    if (unlimited) {
      localStorage.setItem(owned, 'true');
      return true;
    }
    const before = balance();
    if (before < price * 10) return false;
    localStorage.setItem(key, String(before - price * 10));
    try {
      localStorage.setItem(owned, 'true');
    } catch (error) {
      localStorage.setItem(key, String(before));
      throw error;
    }
    return true;
  }
  return { unlimited, balance, earn, rewardAchievements, rates, read, exchange, prices, buy };
})();
