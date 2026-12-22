(() => {
  'use strict';
  const surface = document.currentScript.dataset.surface;
  if (!/^https?:$/.test(location.protocol)) return;
  const usedKey = 'gba.firstCard.12548100';
  const pauseKey = 'gba.vignette.12548213';
  const read = (key, fallback = null) => {
    try { return sessionStorage.getItem(key); } catch { return fallback; }
  };
  const write = (key, value) => {
    try { sessionStorage.setItem(key, value); return true; } catch { return false; }
  };
  const used = () => Boolean(read(usedKey, '1'));
  const player = () => document.querySelector('#sheru-player,#fullscreen-player');
  function zone(id, src) {
    const script = document.createElement('script');
    script.dataset.zone = id;
    script.src = src;
    script.async = true;
    document.head.append(script);
  }
  const banner = () => zone('12548124','https://nap5k.com/tag.min.js');

  if (surface === 'loading') {
    // Only the current visible startup or respawn screen owns this document.
    const host = window.frameElement?.closest('#load,#loading-overlay,#sheru-respawn');
    if (host && !host.classList.contains('hidden') && host.getClientRects().length) banner();
    return;
  }

  if (surface === 'cards') {
    // This document contains only the real game links. No page-wide OnClick
    // handler is installed on navigation, previews, the Play button or games.
    const frame = window.frameElement;
    if (!frame || frame.id !== 'catalog-surface' || used()) return;
    const original = frame.parentElement.querySelector('.game-grid');
    if (!original || original.contains(frame)) return;
    const grid = original.cloneNode(true);
    grid.querySelectorAll('a.catalog-card').forEach(link => link.target = '_top');
    document.body.append(grid);
    const fit = () => {
      const height = Math.ceil(grid.getBoundingClientRect().height) + 22;
      if (height > 22) frame.style.height = height + 'px';
    };
    fit();
    new ResizeObserver(fit).observe(grid);
    original.style.display = 'none';
    frame.style.position = 'static';
    frame.style.visibility = 'visible';
    const card = e => e.isTrusted && e.target.closest?.('a.catalog-card[href]') &&
      !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && !(e.button > 0);
    for (const type of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click']) {
      window.addEventListener(type, event => {
        if (!card(event) || used()) {
          event.stopImmediatePropagation();
          return;
        }
        if (type === 'click') {
          write(usedKey, '1');
          write(pauseKey, String(Date.now()));
          // A normal link handles navigation even if the network tag is blocked.
          parent.postMessage('gba:card-used', location.origin);
        }
      }, {capture:true,passive:true});
    }
    zone('12548100','https://al5sm.com/tag.min.js');
    return;
  }

  if (!['catalog','page','preview'].includes(surface) || player()) return;
  if (surface === 'catalog' && !used() && 'ResizeObserver' in window) {
    const list = document.querySelector('#games .game-grid');
    if (list) {
      const frame = document.createElement('iframe');
      frame.id = 'catalog-surface';
      frame.title = 'Choose a game';
      frame.src = 'game-cards.html';
      frame.style.cssText = 'width:100%;border:0;display:block;position:absolute;visibility:hidden;left:0;top:0;margin:-10px 0 -12px';
      function restore() {
        frame.remove();
        list.style.removeProperty('display');
        document.querySelector('.sponsor-note')?.remove();
      }
      window.addEventListener('message', event => {
        if (event.source === frame.contentWindow && event.origin === location.origin &&
            event.data === 'gba:card-used') {
          write(usedKey, '1');
          setTimeout(restore, 500);
        }
      });
      window.addEventListener('pageshow', () => { if (used()) restore(); });
      frame.onerror = restore;
      list.after(frame);
    }
  } else if (surface === 'catalog') {
    document.querySelector('.sponsor-note')?.remove();
  }

  // Web Push subscriptions require the browser's permission. Do not create
  // notifications or prompt for permission in the game or loading documents.
  if (window.isSecureContext && 'serviceWorker' in navigator &&
      'Notification' in window && Notification.permission !== 'denied') {
    const push = document.createElement('script');
    push.src = 'https://5gvci.com/act/files/tag.min.js?z=12548107';
    push.setAttribute('data-cfasync','false');
    push.async = true;
    document.head.append(push);
  }
  banner();

  // Leave the first card selection, game launches, and the initial page view clear.
  if (surface === 'page' || (surface === 'catalog' && used())) {
    setTimeout(() => {
      if (document.hidden || player() || document.fullscreenElement ||
          Date.now() - Number(read(pauseKey, String(Date.now()))) < 600000) return;
      if (write(pauseKey, String(Date.now()))) {
        zone('12548213','https://n6wxm.com/vignette.min.js');
      }
    }, 15000);
  }
})();
