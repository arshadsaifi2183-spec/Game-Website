// The tag can render locally or add a fixed, blank-source iframe directly
// under a same-origin ancestor's <html>. Its event handlers live HERE.
// Keep this execution context alive until the actual placement has gone.
window.watchPlacement = function(kind, zone) {
  'use strict';
  const banner = kind === 'banner';
  const send = state => parent.postMessage('gba:' + kind + '-' + state, location.origin);
  const roots = [];
  const owned = new Set();
  const selector = ':scope > iframe';
  try {
    let w = parent;
    while (w !== window) {
      const root = w.document.documentElement;
      roots.push({root, existing: new Set(root.querySelectorAll(selector))});
      if (w === w.parent) break;
      w = w.parent;
    }
  } catch { /* Never reach past a cross-origin boundary. */ }

  function visible(el) {
    const win = el.ownerDocument.defaultView;
    const box = el.getBoundingClientRect();
    if (!win || Math.min(box.right,win.innerWidth)-Math.max(0,box.left)<80 ||
        Math.min(box.bottom,win.innerHeight)-Math.max(0,box.top)<(banner?28:60)) return false;
    for(let node=el;node;node=node.parentElement){
      const s = win.getComputedStyle(node);
      if(node.hidden || node.inert || node.getAttribute('aria-hidden')==='true' ||
         s.visibility==='hidden' || s.display==='none' || Number(s.opacity)<.02) return false;
    }
    return win.getComputedStyle(el).pointerEvents !== 'none';
  }
  function collect() {
    for (const {root,existing} of roots) {
      const win = root.ownerDocument.defaultView;
      if (!win) continue;
      for (const el of root.querySelectorAll(selector)) {
        if (existing.has(el) || owned.has(el) || el.hasAttribute('srcdoc') ||
            !['','about:blank'].includes(el.getAttribute('src')||'')) continue;
        const style = win.getComputedStyle(el);
        if (style.position!=='fixed' || style.zIndex!=='2147483647') continue;
        const b = el.getBoundingClientRect();
        const full = b.width>=win.innerWidth*.85 && b.height>=win.innerHeight*.85;
        if (banner ? full || b.height<28 || b.height>360 || b.width<80 : !full) continue;
        owned.add(el);
        // Move only the outer banner frame. Leave provider content and
        // native controls intact. Keep the header, game nav and close row clear.
        if(banner){
          el.dataset.gbaBanner='true';
          const loading = !window.frameElement?.closest('.page-spot');
          const set=(k,v)=>el.style.setProperty(k,v,'important');
          // Preserve the provider's own width limit. Choose the position
          // just once so the ad never jumps under a tap during scrolling.
          const controls = root.querySelectorAll('.card-pill,.play-circle,.play-button,.launch-tools a,nav a');
          let bottomHits=0, topHits=0;
          if(!loading)for(const control of controls){
            const r=control.getBoundingClientRect();
            if(!r.width || r.right<win.innerWidth-b.width || r.top>win.innerHeight)continue;
            if(r.bottom>win.innerHeight-b.height-16)bottomHits++;
            if(r.bottom>56 && r.top<72+b.height)topHits++;
          }
          const useTop=bottomHits>topHits && win.innerHeight>b.height+96;
          set('top',useTop?'calc(64px + env(safe-area-inset-top,0px))':'auto');
          set('bottom',useTop?'auto':'max(8px,env(safe-area-inset-bottom))');
          set('left',loading?'env(safe-area-inset-left,0px)':'auto');
          set('right',loading?'auto':'env(safe-area-inset-right,0px)');
        }
        // A fullscreen player is in the top layer. Promote the existing
        // frame there without moving it, which would reload its document.
        if (root.ownerDocument.fullscreenElement && el.showPopover && !el.hasAttribute('popover')) {
          try {
            el.setAttribute('popover','manual');
            el.style.margin='0';
            el.style.padding='0';
            el.style.background='transparent';
            el.showPopover();
          } catch { el.removeAttribute('popover'); }
        }
      }
    }
  }
  let shown=false, hadLocalFrame=false, emptySince=0, stopped=false;
  function check(){
    if(stopped)return;
    collect();
    const remote = Array.from(owned).some(visible);
    const frames = document.querySelectorAll('iframe');
    if(frames.length)hadLocalFrame=true;
    const local = !owned.size && Array.from(hadLocalFrame ? frames :
      document.querySelectorAll('body > :not(header,script,style,link)')).some(visible);
    if(remote || local){
      emptySince=0;
      if(!shown){ shown=true; send(remote?'external':'visible'); }
    } else if(shown){
      if(!emptySince)emptySince=performance.now();
      if(performance.now()-emptySince>220){clearInterval(poll);send('finished');}
    }
  }
  const poll=setInterval(check,120);
  // Also run if a game removes its entire loading screen or exits early.
  function release(){
    if(stopped)return;
    stopped=true;
    clearInterval(poll);
    collect();
    for (const el of owned) el.remove();
    owned.clear();
  }
  window.releasePlacement=release;
  window.addEventListener('pagehide',release,{once:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')send('finished');},true);
  document.addEventListener('load',e=>{if(e.target.dataset?.zone===zone)send('loaded');},true);
  document.addEventListener('error',e=>{if(e.target.dataset?.zone===zone)send('failed');},true);
};
