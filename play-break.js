(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || !window.HTMLDialogElement) return;
  const browsing = document.currentScript?.hasAttribute('data-browsing');
  const interval = 180000;
  let elapsed = 0, last = null, open = false;
  const resetClock = () => { last = null; };
  document.addEventListener('visibilitychange', resetClock);
  window.addEventListener('pagehide', resetClock);

  // The game loop supplies its real playing state. Never catch up for a
  // suspended tab, a loading screen, menus or a previous ad break.
  if (browsing) {
    const run = () => {
      if (document.hidden) {
        document.addEventListener('visibilitychange',run,{once:true});
        return;
      }
      showOffer();
    };
    setTimeout(run,15000);
    return;
  }
  window.playBreak = (playing, pause, resume) => {
    if (!playing || open || document.hidden) { resetClock(); return false; }
    const now = performance.now();
    if (last !== null) elapsed += Math.min(1000, Math.max(0, now - last));
    last = now;
    if (elapsed < interval) return false;
    elapsed = 0;
    resetClock();
    return showOffer(pause,resume);
  };

  function showOffer(pause,resume) {
    if (open || navigator.onLine === false || document.querySelector('dialog[open]')) return false;
    open = true;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', browsing ? 'Advertisement' : 'Game paused for an advertisement');
    dialog.id = 'play-break';
    dialog.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#091a20db;color:#fff;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;z-index:2147483647;pointer-events:auto;touch-action:manipulation';
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement';
    frame.style.cssText = 'position:static;display:block;flex:1 1 auto;width:100%;height:0;min-height:0;border:0;pointer-events:auto;background:transparent';
    const bar = document.createElement('div');
    bar.style.cssText = 'flex:none;display:flex;align-items:center;justify-content:center;gap:16px;padding:8px 10px max(8px,env(safe-area-inset-bottom));background:#071b22;font:600 14px system-ui;color:white;pointer-events:auto';
    bar.textContent = browsing ? 'Advertisement' : 'Game paused';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = browsing ? '✕  Close ad' : '✕  Close ad & resume';
    button.id = 'close-play-break';
    button.style.cssText = 'position:static;min-width:0;min-height:46px;display:block;opacity:1;visibility:visible;transform:none;padding:9px 18px;background:#dafb98;color:#07242a;border:0;border-radius:24px;font:750 15px system-ui;cursor:pointer;touch-action:manipulation;pointer-events:auto';
    bar.append(button);
    dialog.append(frame, bar);
    let timer, held = false, finished = false, ready = false;
    const report=state=>{
      if(browsing)window.dispatchEvent(new CustomEvent('gba:vignette-status',{detail:state}));
    };
    const previous = document.activeElement;
    // The host owns this control, outside the third-party frame. Handle its
    // click before game input or the catalog's OnClick listener can consume it.
    function dismiss(e) {
      if (e.target !== button) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      finish(true);
    }
    const lock = document.pointerLockElement;
    function finish(gesture = false, reason) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      window.removeEventListener('message', message);
      window.removeEventListener('keydown', blockKeys, true);
      window.removeEventListener('click', dismiss, true);
      window.removeEventListener('pagehide',finish);
      try {frame.contentWindow?.releasePlacement?.();}catch{}
      if (dialog.open) dialog.close();
      dialog.remove();
      report(reason || (ready?'shown and closed':'no visible ad detected'));
      if (previous?.isConnected && previous !== document.body) previous.focus({preventScroll:true});
      open = false;
      resetClock();
      if (held) resume();
      if (gesture === true && lock?.isConnected && !document.pointerLockElement) {
        try { lock.requestPointerLock()?.catch(()=>{}); } catch {}
      }
    }
    function message(e) {
      if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
      const external=e.data==='gba:offer-external';
      if ((external || e.data==='gba:offer-visible') && !ready) {
        report('visible');
        ready = true;
        clearTimeout(timer);
        // Some providers leave an empty frame mounted after dismissal.
        timer = setTimeout(finish, 30000);
        if (browsing) {
          window.dispatchEvent(new Event('gba:dismiss-banner'));
          // Do not put another interactive surface over a native vignette.
          if(external)return;
          dialog.style.background = '#091a20a8';
          dialog.style.pointerEvents = frame.style.pointerEvents = 'auto';
          bar.style.display = 'flex';
          button.focus({preventScroll:true});
        }
      }
      if (e.data==='gba:offer-loaded'&&!ready)report('script loaded');
      if (e.data==='gba:offer-failed')finish(false,'failed or blocked');
      if (e.data === 'gba:offer-finished') finish();
    }
    function blockKeys(e) {
      if (browsing && !ready) return;
      if (!browsing || e.key === 'Escape') e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); finish(true); }
    }
    button.onclick = dismiss;
    dialog.onclose = () => finish();
    dialog.oncancel = e => { e.preventDefault(); finish(true); };
    frame.onerror = () => finish();
    try {
      if (!browsing) {
        held = true;
        pause();
        if (lock) document.exitPointerLock?.();
      } else {
        // Pages remain usable during load and on no-fill.
        dialog.style.background = 'transparent';
        dialog.style.pointerEvents = frame.style.pointerEvents = 'none';
        bar.style.display = 'none';
      }
      window.addEventListener('pagehide',finish);
      window.addEventListener('click',dismiss,true);
      window.addEventListener('keydown', blockKeys, true);
      window.addEventListener('message', message);
      document.body.append(dialog);
      if (browsing) dialog.show();
      else {
        // The native frame can be a sibling of this dialog. A modal would
        // make that sibling inert and prevent the provider's Close action.
        dialog.show();
        button.focus({preventScroll:true});
      }
      // A blocked, slow or empty ad must never hold the game indefinitely.
      timer = setTimeout(finish, 8000);
      report('requested');
      frame.src = 'game-break.html?v=3';
    } catch { finish(); }
    return open;
  }
})();
