(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const loader = document.getElementById(document.currentScript.dataset.loader);
  function show(host) {
    if (!host?.isConnected || host.classList.contains('hidden') || !host.getClientRects().length ||
        host.querySelector('.loading-spot') || document.hidden) return;
    if (innerWidth < 320 || innerHeight < (innerWidth >= 680 ? 260 : 390)) return;
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement';
    frame.className = 'loading-spot';
    frame.src = 'loading-banner.html';
    host.append(frame);
  }
  if (document.currentScript.dataset.loader === 'loading-overlay') window.showLoadingSpot = show;
  if (loader && !loader.hasAttribute('data-failed')) show(loader);
})();
