(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const browsing = document.currentScript.hasAttribute('data-browsing');
  const loader = document.getElementById(document.currentScript.dataset.loader);
  const blocked = () => !!document.querySelector('#sheru-player,#fullscreen-player,#play-break[open]');
  function show(host) {
    if (navigator.onLine===false || blocked()) return;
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
    frame.src = 'loading-banner.html?v=5';
    let removed=false, deadline=0;
    const report=state=>{
      if(browsing)window.dispatchEvent(new CustomEvent('gba:banner-status',{detail:state}));
    };
    function expire(){
      if(deadline && Date.now()>=deadline)remove('closed after 10 seconds');
    }
    function remove(reason){
      if(removed)return;
      removed=true;
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange',expire);
      window.removeEventListener('pageshow',expire);
      window.removeEventListener('pagehide',remove);
      window.removeEventListener('gba:dismiss-banner',remove);
      observer.disconnect();
      window.removeEventListener('message',onMessage);
      try {frame.contentWindow?.releasePlacement?.();}catch{}
      spot.remove();
      if(browsing && deadline)window.dispatchEvent(new Event('gba:banner-ended'));
      report(typeof reason==='string'?reason:deadline?'shown and closed':'dismissed');
    }
    function onMessage(e){
      if(e.origin!==location.origin || e.source!==frame.contentWindow || removed)return;
      if(e.data==='gba:banner-loaded'&&!deadline)report('script loaded');
      if((e.data==='gba:banner-visible'||e.data==='gba:banner-external')&&!deadline){
        clearTimeout(timeout);
        deadline=Date.now()+10000;
        timeout=setTimeout(()=>remove('closed after 10 seconds'),10000);
        // A remote placement already has its own input surface and native ×.
        if(e.data==='gba:banner-visible')spot.classList.remove('waiting');
        else spot.classList.add('externally-rendered');
        report('visible');
      }
      if(e.data==='gba:banner-finished')remove();
      if(e.data==='gba:banner-failed')remove('failed or blocked');
    }
    let timeout=setTimeout(()=>remove('no visible ad detected'),10000);
    document.addEventListener('visibilitychange',expire);
    window.addEventListener('pageshow',expire);
    window.addEventListener('pagehide',remove);
    const observer=new MutationObserver(()=>{
      if(!spot.isConnected || (browsing && blocked()))remove();
      else if(!browsing && (host.classList.contains('hidden') || !host.getClientRects().length))remove();
    });
    observer.observe(document.body,{childList:true});
    if(!browsing)observer.observe(host,{childList:true,attributes:true,attributeFilter:['class','hidden','style']});
    window.addEventListener('message',onMessage);
    if(browsing){
      window.addEventListener('gba:dismiss-banner',remove,{once:true});
    }
    if(browsing)report('requested');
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
