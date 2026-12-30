(() => {
  const shop = document.getElementById('calvinShop');
  const home = document.getElementById('shopHome');
  const options = document.getElementById('shopOptions');
  const title = document.getElementById('shopTitle');
  const back = document.getElementById('shopBack');
  let selected;
  const list = document.getElementById('shopItems');
  const descriptions = {
    background: 'The backdrop for both pages.',
    cursor: 'How your pointer looks.',
    trails: 'What follows your pointer as it moves.',
    banner: 'The text or picture on your home page button.',
    effects: 'What happens when you click.',
    shortcuts: 'Where your home page button takes you.',
    'text-picture-effects': 'How your banner text or picture moves.'
  };
  const icons = {
    background: 'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.1',
    cursor: 'M5 3l15 11-7 1-4 6z',
    trails: 'M3 17h.1 M7 13h.1 M11 10h.1 M16 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    banner: 'M4 7V4h16v3 M12 4v16 M8 20h8',
    effects: 'M12 2q1 9 10 10-9 1-10 10Q11 13 2 12 11 11 12 2z',
    shortcuts: 'M5 19 19 5 M6 5h13v13',
    'text-picture-effects': 'M3 6h6 M2 11h5 M4 16h2 M9 19l6-14 6 14 M11 15h8'
  };
  function icon(category) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', icons[category]);
    svg.append(path);
    return svg;
  }
  const defaults = { background: 'Blank', banner: 'Hi', shortcuts: '...' };
  const moaiNames = {
    background: 'Moai Wallpaper', cursor: 'Moai Cursor', trails: 'Moai Trail',
    banner: 'Moai', effects: 'Moai Thud', shortcuts: 'Moai',
    'text-picture-effects': 'Moai Shake'
  };
  const rewards = {
    'text-picture-effects': { corrupted: 'Corrupted', customFont: 'Custom Font' },
    background: {
      brainrot: '67 Kid', knight: 'Roaring Knight',
      ...Object.fromEntries(Object.entries(hiOptions.hallArt).map(([id, art]) => [id, art.name]))
    },
    trails: { rainbow: 'Rainbow Trail', ash: 'Ash Trail' },
    cursor: { gaster: 'Gaster Blaster', reimu: 'Bad Apple · Reimu Hakurei' },
    effects: { porkRing: 'John Pork Is Calling', fahhh: 'Fahhh', holoPurple: 'Holo Purple' },
    banner: { ...hiOptions.lasers, ...hiOptions.textBanners, johnPork: 'John Pork', knight: 'Roaring Knight', og: 'Welcome, OG user!', deltarune: 'Deltarune GIF', brainrot: '67' },
    shortcuts: { brainrot: 'Huss Huss Huss' }
  };

  function renderItems() {
    const category = selected.dataset.category;
    const description = document.getElementById('shopDescription');
    list.replaceChildren();
    const laserName = hiOptions.lasers[hiOptions.banner()];
    if (category === 'shortcuts' && laserName) {
      description.textContent = laserName + ' uses the click action. Switch banners to equip a shortcut.';
      return;
    }
    description.textContent = descriptions[category];
    let available = null;
    if (['banner', 'effects', 'trails', 'text-picture-effects'].includes(category)) {
      try {
        available = rouKeys.balance() / 10;
        const balance = document.createElement('span');
        balance.className = 'shop-key-balance';
        const icon = new Image(21, 21);
        icon.alt = '';
        icon.src = 'assets/gold-key.png';
        balance.append(icon, available.toLocaleString('en-US') + (available === 1 ? ' key' : ' keys'));
        description.append(' ', balance);
      } catch {
        description.textContent += ' • Key balance unavailable';
      }
    }
    const stack = moai.selection(category);
    if (stack) description.append(' Equip multiple items or choose Default to clear them.');
    const active = category === 'banner' ? hiOptions.banner()
      : category === 'background' ? moai.currentBackground()
      : category === 'shortcuts' ? hiOptions.shortcut()
      : category === 'cursor' ? shopCursor.current() : null;
    const entries = { normal: defaults[category] || 'Default', moai: moaiNames[category], ...rewards[category] };
    for (const [id, name] of Object.entries(entries)) {
      const owned = category === 'cursor' && id !== 'moai' && id !== 'normal' ? shopCursor.unlocked(id) : hiOptions.unlocked(id);
      const price = rouKeys.prices[id];
      const forSale = price !== undefined && !owned;
      if (!owned && !forSale) continue;
      const row = document.createElement('div');
      const equipped = stack ? (id === 'normal' ? !stack.length : stack.includes(id)) : active === id;
      row.className = equipped ? 'shop-item equipped' : 'shop-item';
      const sample = document.createElement('div');
      sample.className = 'shop-sample';
      sample.setAttribute('aria-hidden', 'true');
      if (id === 'customFont') {
        sample.textContent = 'Hi';
        sample.style.fontSize = '2.6rem';
        sample.style.fontWeight = '400';
        sample.style.fontFamily = moai.fontFamily(moai.bannerFont());
        skeletonFont(sample, moai.bannerFont());
      } else if (id === 'corrupted') {
        const preview = document.createElement('strong');
        preview.className = 'corrupted-preview';
        preview.textContent = 'Hi';
        sample.append(preview);
        moai.glitchBanner(preview);
      } else if (id === 'moai') {
        sample.textContent = category === 'trails' ? '🗿 🗿 🗿' : '🗿';
        if (category === 'background') {
          moai.prepareWallpaper();
          sample.textContent = '';
          sample.classList.add('moai-pattern');
        }
        if (category === 'text-picture-effects') sample.classList.add('moai-shake');
      } else if (Object.hasOwn(hiOptions.hallArt, id)) {
        const picture = new Image();
        picture.src = hiOptions.hallArt[id].src;
        picture.alt = '';
        picture.style.imageRendering = 'pixelated';
        sample.append(picture);
      } else if (category === 'background' && id === 'knight') {
        sample.classList.add('knight-wall-preview');
        for (const page of ['Next', 'Home']) {
          const panel = document.createElement('div');
          panel.textContent = page;
          sample.append(panel);
        }
      } else if (category === 'background' && id === 'brainrot') {
        sample.classList.add('kid-wall');
        moai.scatterKids(sample, true);
      } else if (id === 'ash') {
        sample.classList.add('ash-preview');
        sample.append(moai.ashPreview());
      } else if (id === 'rainbow') {
        sample.classList.add('rainbow-preview');
      } else if (id === 'holoPurple') {
        sample.classList.add('holo-preview');
        for (const color of ['red', 'blue']) {
          const orb = document.createElement('div');
          orb.className = 'holo-core ' + color;
          orb.append(document.createElement('i'));
          sample.append(orb);
        }
      } else if (id === 'reimu') {
        sample.classList.add('reimu-preview');
        const plush = new Image();
        plush.src = 'assets/reimu-preview.png';
        plush.alt = '';
        sample.append(plush);
      } else if (id === 'gaster') {
        const skull = document.createElement('img');
        skull.src = 'assets/gaster-cursor.svg';
        skull.alt = '';
        sample.classList.add('gaster-preview');
        sample.append(skull);
      } else if (hiOptions.pictures[id]) {
        const image = document.createElement('img');
        image.src = hiOptions.pictures[id];
        image.className = id + '-banner';
        if (id === 'knight') sample.classList.add('knight-preview');
        image.onerror = () => sample.replaceChildren(icon('background'));
        sample.append(image);
      } else if (category === 'banner') {
        sample.textContent = name;
      } else if (category === 'background') {
        sample.classList.add('blank');
      } else {
        sample.append(icon(category));
      }
      const label = document.createElement('span');
      label.textContent = name;
      const button = document.createElement('button');
      button.disabled = equipped && (!stack || id === 'normal');
      button.textContent = button.disabled ? 'Equipped' : equipped ? 'Unequip' : 'Equip';
      if (forSale) {
        button.textContent = 'Buy for ' + price + ' keys';
        button.disabled = available === null || available < price;
      }
      button.setAttribute('aria-label', forSale ? 'Buy ' + name + ' for ' + price + ' keys' : button.textContent + ' ' + name);
      button.onclick = event => {
        if (forSale) {
          try {
            rouKeys.buy(id);
            renderItems();
          } catch {
            description.textContent = 'Could not save the purchase. Check your browser storage.';
          }
          return;
        }
        if (category === 'cursor') shopCursor.equip(id);
        else if (category === 'banner') hiOptions.equipBanner(id);
        else if (category === 'shortcuts') hiOptions.equipShortcut(id);
        else moai.equip(category, id, event);
        renderItems();
        back.focus();
      };
      row.append(sample, label, button);
      if (id === 'customFont') {
        const picker = document.createElement('div');
        picker.className = 'shop-font-picker';
        const title = document.createElement('label');
        title.textContent = 'Banner font';
        title.htmlFor = 'shopFonts';
        const input = document.createElement('input');
        input.type = 'text';
        input.maxLength = 80;
        input.placeholder = 'Type an installed font name';
        input.setAttribute('aria-label', 'Installed font name');
        const fonts = document.createElement('select');
        fonts.id = 'shopFonts';
        fonts.append(new Option('Sans Serif', 'sans-serif'));
        for (const font of ['Arial', 'Arial Black', 'Comic Sans MS', 'Courier New', 'Georgia', 'Helvetica', 'Impact', 'Palatino', 'Papyrus', 'Times New Roman', 'Trebuchet MS', 'Verdana']) {
          fonts.append(new Option(font, font));
        }
        fonts.append(new Option('Other installed font…', ''));
        const saved = moai.bannerFont();
        fonts.value = saved;
        input.hidden = Boolean(fonts.value);
        if (!input.hidden) {
          fonts.value = '';
          input.value = saved;
        }
        function choose(name) {
          if (!name) return;
          sample.style.fontFamily = moai.fontFamily(name);
          skeletonFont(sample, name);
          localStorage.setItem('rouBannerFont', name);
        }
        fonts.onchange = () => {
          input.hidden = Boolean(fonts.value);
          if (!input.hidden) input.focus();
          choose(fonts.value || input.value.trim());
        };
        input.oninput = () => choose(input.value.trim());
        picker.append(title, fonts, input);
        row.append(picker);
      }
      if (hiOptions.lasers[id]) {
        const note = document.createElement('small');
        note.textContent = 'Laser eyes destroy one button per click. Shortcuts pause while equipped.';
        row.append(note);
      }
      list.append(row);
    }
  }
  function refreshItems() {
    if (shop.open && !options.hidden) renderItems();
  }
  window.addEventListener('storage', refreshItems);
  window.addEventListener('pageshow', refreshItems);

  function showHome() {
    home.hidden = false;
    options.hidden = true;
    title.textContent = 'Calvin’s Shop';
    shop.scrollTop = 0;
  }

  document.getElementById('shopBtn').onclick = () => {
    showHome();
    shop.showModal();
  };
  shop.onclick = event => {
    if (event.target === shop && !shop.matches(':hover')) shop.close();
  };
  back.onclick = () => {
    showHome();
    selected.focus();
  };
  home.querySelectorAll('[data-category]').forEach(button => {
    button.prepend(icon(button.dataset.category));
    button.onclick = () => {
      selected = button;
      home.hidden = true;
      options.hidden = false;
      title.textContent = button.textContent;
      renderItems();
      shop.scrollTop = 0;
      back.focus();
    };
  });
})();
