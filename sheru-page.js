(() => {
  const launch = document.getElementById('play-game');
  launch.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (document.getElementById('sheru-player')) return;
    const player = document.createElement('div');
    player.id = 'sheru-player';
    player.setAttribute('role','dialog');
    player.setAttribute('aria-label','Sheru Bhai — Jack’s Pursuit');
    player.setAttribute('aria-modal','true');
    const frame = document.createElement('iframe');
    frame.title = 'Sheru Bhai — Jack’s Pursuit';
    frame.allow = 'fullscreen; autoplay';
    frame.allowFullscreen = true;
    const bar = document.createElement('div');
    bar.id = 'sheru-tools';
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = '← Back';
    back.setAttribute('aria-label','Close game and return to Sheru Bhai preview');
    const expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'expand';
    expand.textContent = '⛶';
    expand.title = 'Enter fullscreen';
    expand.setAttribute('aria-label',expand.title);
    bar.append(back,expand);
    player.append(frame,bar);
    const previousOverflow = document.body.style.overflow;
    const background = [...document.body.children].filter(el => !el.inert && el.tagName !== 'SCRIPT');
    document.body.append(player);
    document.body.style.overflow = 'hidden';
    background.forEach(el => { el.inert = true; });
    const request = player.requestFullscreen || player.webkitRequestFullscreen;
    const active = () => (document.fullscreenElement || document.webkitFullscreenElement) === player;
    const supported = !!request && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
    let orientationLocked = false;
    const update = () => {
      expand.hidden = !supported || active();
      if (!active() && orientationLocked) {
        try { screen.orientation.unlock(); } catch {}
        orientationLocked = false;
      }
    };
    const enter = () => {
      update();
      if (!supported || active()) return;
      try {
        // Use the Play gesture immediately, before starting the game download.
        const result = request.call(player);
        Promise.resolve(result).then(async () => {
          update();
          if (active() && screen.orientation?.lock) {
            try {
              await screen.orientation.lock('landscape');
              orientationLocked = true;
              update();
            } catch {}
          }
        }).catch(update);
      } catch { update(); }
    };
    const onChange = () => { update(); if (player.isConnected) frame.focus(); };
    document.addEventListener('fullscreenchange',onChange);
    document.addEventListener('webkitfullscreenchange',onChange);
    expand.onclick = enter;
    back.onclick = () => {
      document.removeEventListener('fullscreenchange',onChange);
      document.removeEventListener('webkitfullscreenchange',onChange);
      if (active()) {
        try {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          Promise.resolve(exit.call(document)).catch(() => {});
        } catch {}
      }
      if (orientationLocked) { try { screen.orientation.unlock(); } catch {} }
      player.remove();
      background.forEach(el => { el.inert = false; });
      document.body.style.overflow = previousOverflow;
      launch.focus({preventScroll:true});
    };
    enter();
    frame.onload = () => frame.focus();
    frame.src = launch.href;
    frame.focus();
  });
})();
