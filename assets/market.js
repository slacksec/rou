(() => {
  const market = document.getElementById('market');
  const status = document.getElementById('marketStatus');
  const buttons = market.querySelectorAll('[data-exchange]');
  const format = n => n.toLocaleString('en-US');

  function render() {
    let ready = true;
    const total = document.getElementById('keyBalance');
    try {
      const keys = rouKeys.balance() / 10;
      total.textContent = format(keys) + (keys === 1 ? ' key' : ' keys');
    } catch {
      total.textContent = 'Keys unavailable';
      ready = false;
    }
    for (const button of buttons) {
      const source = button.dataset.exchange;
      const rate = rouKeys.rates[source];
      const value = document.getElementById(source + 'Balance');
      button.textContent = format(rate) + ' ' + source + ' → 1 key';
      try {
        const amount = rouKeys.read(source).amount;
        value.textContent = format(amount);
        button.disabled = rouKeys.unlimited || !ready || amount < rate;
      } catch {
        value.textContent = 'Unavailable';
        button.disabled = true;
      }
    }
  }

  document.getElementById('marketBtn').onclick = () => {
    status.textContent = rouKeys.unlimited
      ? 'Unlimited keys are active. Your mana and coins are unchanged.'
      : 'Each exchange spends the amount shown.';
    render();
    market.showModal();
  };
  for (const button of buttons) {
    button.onclick = () => {
      const source = button.dataset.exchange;
      try {
        status.textContent = rouKeys.exchange(source)
          ? '+1 key for ' + format(rouKeys.rates[source]) + ' ' + source + '.'
          : 'Not enough ' + source + '.';
      } catch {
        status.textContent = 'Exchange failed. Check your browser storage.';
      }
      render();
    };
  }
  window.addEventListener('storage', () => { if (market.open) render(); });
  window.addEventListener('pageshow', () => { if (market.open) render(); });
})();
