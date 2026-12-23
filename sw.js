// Retire the former notification-only service worker on its next browser update.
// Keep this file at the old URL so existing installations can update in place.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const registration = self.registration;
    try {
      const notes = await registration.getNotifications();
      for (const note of notes) note.close();
    } catch {}
    try {
      const subscription = await registration.pushManager?.getSubscription();
      if (subscription) await subscription.unsubscribe();
    } catch {}
    await registration.unregister();
  })());
});
