self.options = {
    "domain": "5gvci.com",
    "zoneId": 12548107
}
self.lary = ""

// This registration is dedicated to Monetag push. Let its own push handler
// deliver normally. Only expire newly displayed notifications, and never
// close an older notification or a newer replacement using the same tag.
self.addEventListener('push', event => {
  const scope = self.registration;
  if (typeof scope.getNotifications !== 'function') return;
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  const key = n => JSON.stringify([n.tag,n.timestamp,n.title,n.body]);
  async function expireNew(){
    const previous=new Set((await scope.getNotifications()).map(key));
    const deadlines=[];
    // Delivery can be asynchronous while the provider fetches the message.
    for(let i=0;i<20;i++){
      await wait(500);
      for(const n of await scope.getNotifications()){
        const id=key(n);
        if(previous.has(id))continue;
        previous.add(id);
        // Keep the notification handle so a replacement cannot be dismissed.
        deadlines.push(wait(10000).then(()=>n.close()).catch(()=>{}));
      }
    }
    await Promise.all(deadlines);
  }
  event.waitUntil(expireNew().catch(()=>{}));
});
importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
