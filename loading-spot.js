(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const browsing = document.currentScript.hasAttribute('data-browsing');
  const loader = document.getElementById(document.currentScript.dataset.loader);
  function show(host) {
    if (!host?.isConnected || host.classList.contains('hidden') || !host.getClientRects().length ||
        host.querySelector('.loading-spot') || document.hidden) return;
    if (innerWidth < 320 || innerHeight < (browsing || innerWidth >= 680 ? 260 : 390)) return;
    const spot=document.createElement('div');
    spot.className='loading-spot waiting'+(browsing?' page-spot':'');
    const close=document.createElement('button');
    close.type='button';
    close.textContent='✕  Close ad';
    close.onclick=e=>{e.stopPropagation();remove();};
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement';
    frame.src = 'loading-banner.html?v=3';
    function remove(){
      clearTimeout(timeout);
      window.removeEventListener('gba:dismiss-banner',remove);
      observer.disconnect();
      window.removeEventListener('message',onMessage);
      spot.remove();
    }
    function onMessage(e){
      if(e.origin!==location.origin || e.source!==frame.contentWindow)return;
      if(e.data==='gba:banner-loaded'&&browsing)window.dispatchEvent(new Event('gba:banner-loaded'));
      if(e.data==='gba:banner-visible'){
        clearTimeout(timeout);
        spot.classList.remove('waiting');
      }
      if(e.data==='gba:banner-finished')remove();
    }
    const timeout=setTimeout(remove,10000);
    const observer=new MutationObserver(()=>{if(!spot.isConnected)remove();});
    if(!browsing)observer.observe(document.body,{childList:true,subtree:true});
    window.addEventListener('message',onMessage);
    if(browsing)window.addEventListener('gba:dismiss-banner',remove,{once:true});
    frame.onerror=remove;
    spot.append(close,frame);
    host.append(spot);
  }
  if(browsing){
    if(document.hidden)document.addEventListener('visibilitychange',()=>show(document.body),{once:true});
    else show(document.body);
    return;
  }
  if (document.currentScript.dataset.loader === 'loading-overlay') window.showLoadingSpot = show;
  if (loader && !loader.hasAttribute('data-failed')) show(loader);
})();
