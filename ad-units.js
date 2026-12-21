(() => {
  'use strict';
  const tag = document.currentScript;
  const key = 'arsh.ads.v1';
  const preference = () => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const enabled = () => preference() !== 'off';

  // The game requests a separate document only while the respawn overlay is visible.
  if (tag.hasAttribute('data-respawn-only')) {
    window.showRespawnUnits = host => {
      if (!enabled() || !host.isConnected || host.children.length) return;
      const view = document.createElement('iframe');
      view.title = 'Advertisement';
      view.width = '100%';
      view.height = '100%';
      view.src = 'respawn-ads.html?v=3';
      host.classList.add('with-ads');
      host.append(view);
    };
    return;
  }

  const isBreak = tag.hasAttribute('data-break');
  const area = document.getElementById('support-ads');
  const settings = document.getElementById('ad-settings');
  const preview = document.body.classList.contains('detail-page');
  const initial = preference();
  const player = () => document.querySelector('#sheru-player,#fullscreen-player');
  const starting = isBreak && window.frameElement?.closest('#load,#loading-overlay');
  if (isBreak) {
    if (!starting && !window.frameElement?.closest('#sheru-respawn')) return;
    if (starting && (!starting.getClientRects().length || starting.classList.contains('hidden'))) return;
  } else {
    if (!area || !settings) return;
    settings.hidden = false;
    settings.textContent = enabled() ? 'Turn off ads' : 'Turn on ads';
    settings.onclick = () => {
      try { localStorage.setItem(key, enabled() ? 'off' : 'on'); }
      catch { settings.textContent = 'Enable site storage to save this choice'; return; }
      location.reload();
    };
    const sync = () => { if (!player() && preference() !== initial) location.reload(); };
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    if (preview) {
      let running = false;
      new MutationObserver(() => {
        const now = Boolean(player());
        if (now === running) return;
        running = now;
        if (now) {
          area.replaceChildren();
          area.hidden = true;
        } else if (enabled() || preference() !== initial) {
          // The classic banner tags need a fresh parser, not a second dynamic injection.
          location.reload();
        }
      }).observe(document.body, {childList:true});
    }
  }
  if (!enabled() || (!isBreak && player())) return;
  area.hidden = false;
  const leaderboard = 'https://bauval.org/22/9cfd8de50dc2760169d46c4dba6757c7';
  const rail = 'https://bauval.org/22/505228e0c06fe3ed6aeb7bec7f867d5d';
  const bottom = 'https://bauval.org/22/8afe38214b977e7fb2f9638ff0a3b7f6';
  const native = 'https://bauval.org/21/8b7a410f78dc8de94964516c57eddc1b';
  const social = 'https://bauval.org/14/eb35bf32f95240929ba005006a2434d1';
  const pop = 'https://abscloud.org/1/92c901a30162db1355e6564c270b94f1';
  function attach(url, mount) {
    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync','false');
    if (url === native) script.fetchPriority = 'high';
    script.src = url;
    if (url === native) mount.insertBefore(script, mount.lastElementChild);
    else mount.append(script);
  }
  window.addEventListener('error', e => {
    const src = e.target?.src;
    if ([leaderboard,rail,bottom,native,social,pop].includes(src)) {
      console.warn('Ad script could not load:', src.split('/').slice(0,4).join('/'));
    }
  }, true);

  function banner(name, url, width, height) {
    // These classic scripts share atOptions. Insert both the config and the
    // provider tag into the parser stream, in order, at the intended position.
    if (document.readyState !== 'loading') return;
    const options = {key:url.split('/').pop(), format:'iframe', height, width, params:{}};
    document.write('<div class="placement slot-' + name + '"><span>Advertisement</span>' +
      '<script>window.atOptions=' + JSON.stringify(options) + ';<\/script>' +
      '<script data-cfasync="false" src="' + url + '"><\/script></div>');
  }
  if (isBreak) {
    if (innerWidth >= 320 && innerHeight >= 70) banner('top',leaderboard,320,50);
    if (starting) return;
    attach(social, document.body);
    // Keep the old break banner only if it fits below the 320x50.
    const spare = innerHeight - (innerWidth >= 320 ? 78 : 0);
    if (innerWidth >= 468 && spare >= 80) banner('bottom',bottom,468,60);
    else if (innerWidth >= 160 && spare >= 320) banner('rail',rail,160,300);
    return;
  }

  // Native ads need a real, already-connected container in the main document.
  const slot = document.createElement('div');
  slot.className = 'placement slot-native';
  const label = document.createElement('span');
  label.textContent = 'Advertisement';
  const container = document.createElement('div');
  container.id = 'container-' + native.split('/').pop();
  slot.append(label,container);
  area.append(slot);
  attach(native,slot);
  if (!preview) {
    attach(social,document.body);
    if (initial !== 'display') attach(pop,document.head);
  }
  if (document.documentElement.clientWidth >= 320) banner('top',leaderboard,320,50);

  // Each paid 160x300 slot needs a distinct publisher code. Until assigned,
  // the two extra positions carry first-party artwork with no ad requests.
  const sidebar = [rail, null, null];
  const catalog = [
    ['sheru-bhai.html', 'sheru-jack-pursuit.webp', 'Sheru Bhai', 'City chase'],
    ['chhota-bheem.html', 'bheem-logo.png', 'Chhota Bheem', 'Adventure'],
    ['tatya-vichhu.html', 'tatya-vichhu-horror.webp', 'Tatya Vichhu', 'Survival horror']
  ].filter(([link]) => !location.pathname.endsWith('/' + link) &&
     !location.pathname.endsWith('/' + link.slice(0,-5)));
  const used = new Set();
  document.write('<div class="left-stack">');
  for (const url of sidebar) {
    if (url && !used.has(url)) {
      used.add(url);
      banner('rail', url, 160, 300);
    } else if (catalog.length) {
      const [link, art, title, genre] = catalog.shift();
      document.write('<a class="house-spot" href="' + link + '"><img src="' + art +
        '" width="160" height="300" alt="" loading="lazy"><span class="house-copy"><small>' +
        genre + '</small><strong>' + title + '</strong><span>Play now →</span></span></a>');
    }
  }
  document.write('</div>');
  if (document.documentElement.clientWidth >= 492) banner('bottom',bottom,468,60);
})();
