(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || !window.HTMLDialogElement) return;
  const interval = 180000;
  let elapsed = 0, last = null, open = false;
  const resetClock = () => { last = null; };
  document.addEventListener('visibilitychange', resetClock);
  window.addEventListener('pagehide', resetClock);

  // The game loop supplies its real playing state. Never catch up for a
  // suspended tab, a loading screen, menus or a previous ad break.
  window.playBreak = (playing, pause, resume) => {
    if (!playing || open || document.hidden) { resetClock(); return false; }
    const now = performance.now();
    if (last !== null) elapsed += Math.min(1000, Math.max(0, now - last));
    last = now;
    if (elapsed < interval) return false;
    elapsed = 0;
    resetClock();
    if (navigator.onLine === false || document.querySelector('dialog[open]')) return false;
    open = true;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Game paused for an advertisement');
    dialog.id = 'play-break';
    dialog.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#091a20db;color:#fff;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;z-index:2147483647;pointer-events:auto;touch-action:manipulation';
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement';
    frame.style.cssText = 'position:static;display:block;flex:1 1 auto;width:100%;height:0;min-height:0;border:0;pointer-events:auto;background:transparent';
    const bar = document.createElement('div');
    bar.style.cssText = 'flex:none;display:flex;align-items:center;justify-content:center;gap:16px;padding:8px 10px max(8px,env(safe-area-inset-bottom));background:#071b22;font:600 14px system-ui;color:white;pointer-events:auto';
    bar.textContent = 'Game paused';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Resume game';
    button.style.cssText = 'position:static;min-width:0;min-height:44px;padding:9px 18px;background:#dafb98;color:#07242a;border:0;border-radius:24px;font:750 15px system-ui;cursor:pointer;touch-action:manipulation;pointer-events:auto';
    bar.append(button);
    dialog.append(frame, bar);
    let timer, held = false, finished = false;
    const lock = document.pointerLockElement;
    function finish(gesture = false) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      window.removeEventListener('message', message);
      window.removeEventListener('keydown', blockKeys, true);
      dialog.remove();
      open = false;
      resetClock();
      if (held) resume();
      if (gesture && lock?.isConnected && !document.pointerLockElement) {
        try { lock.requestPointerLock()?.catch(()=>{}); } catch {}
      }
    }
    function message(e) {
      if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
      if (e.data === 'gba:offer-visible') clearTimeout(timer);
      if (e.data === 'gba:offer-finished') finish();
    }
    function blockKeys(e) {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); finish(true); }
    }
    button.onclick = () => finish(true);
    dialog.oncancel = e => { e.preventDefault(); finish(true); };
    frame.onerror = () => finish();
    try {
      held = true;
      pause();
      if (lock) document.exitPointerLock?.();
      window.addEventListener('keydown', blockKeys, true);
      window.addEventListener('message', message);
      document.body.append(dialog);
      dialog.showModal();
      button.focus({preventScroll:true});
      // A blocked, slow or empty ad must never hold the game indefinitely.
      timer = setTimeout(finish, 8000);
      frame.src = 'game-break.html';
    } catch { finish(); }
    return open;
  };
})();
