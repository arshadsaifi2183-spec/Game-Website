// Retire the previous site's preference and push worker without clearing game saves.
(() => {
  try { localStorage.removeItem('arsh.ads.v1'); } catch {}
  if (!/^https?:$/.test(location.protocol)) return;
  async function retireWorker() {
    if (!navigator.serviceWorker?.getRegistration) return;
    const root = new URL('./', document.baseURI);
    const registration = await navigator.serviceWorker.getRegistration(root.href);
    if (!registration || registration.scope !== root.href) return;
    const workers = [registration.active, registration.waiting, registration.installing].filter(Boolean);
    const previous = new URL('sw.js', root);
    if (!workers.length || !workers.every(w => {
      const url = new URL(w.scriptURL);
      return url.origin === previous.origin && url.pathname === previous.pathname;
    })) return;
    try {
      const subscription = await registration.pushManager?.getSubscription();
      if (subscription) await subscription.unsubscribe();
    } finally {
      await registration.unregister();
    }
  }
  retireWorker().catch(() => {});
})();
