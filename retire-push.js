// Only remove the site's former root notification worker. Never request
// permission, create a subscription or register a new service worker.
(async () => {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const report = detail => window.dispatchEvent(new CustomEvent('gba:retired',{detail}));
  try {
    const root = new URL('/', location.href);
    const reg = await navigator.serviceWorker.getRegistration(root.href);
    const isOldWorker = () => {
      if (!reg || reg.scope !== root.href) return false;
      const workers = [reg.active, reg.waiting, reg.installing].filter(Boolean);
      return workers.length > 0 && workers.every(worker => {
        const url = new URL(worker.scriptURL);
        return url.origin === root.origin && url.pathname === '/sw.js';
      });
    };
    if (!isOldWorker()) { report('off'); return; }
    try {
      const notes = await reg.getNotifications();
      for (const note of notes) note.close();
    } catch {}
    try {
      const sub = await reg.pushManager?.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch {}
    if (isOldWorker()) await reg.unregister();
    report('off · previous registration retired');
  } catch { report('off · browser cleanup unavailable'); }
})();
