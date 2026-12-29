// The embedded games only need the selected names, never the player's save.
(() => {
  const game = document.querySelector('iframe[data-game]');
  if (game) {
    function send() {
      game.contentWindow.postMessage({
        type: 'rou-cosmetics',
        cursor: shopCursor.current(),
        trail: moai.selection('trails'),
        effect: moai.selection('effects')
      }, '*');
    }
    game.addEventListener('load', send);
    window.addEventListener('pageshow', send);
    window.addEventListener('storage', send);
    window.addEventListener('message', event => {
      if (event.source === game.contentWindow && event.data === 'rou-cosmetics-ready') send();
    });
  } else if (window.parent !== window) {
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.data?.type !== 'rou-cosmetics') return;
      const { cursor, trail, effect } = event.data;
      shopCursor.applyCursor(cursor);
      moai.applyPointerOptions(trail, effect);
    });
    window.parent.postMessage('rou-cosmetics-ready', '*');
  }
})();
