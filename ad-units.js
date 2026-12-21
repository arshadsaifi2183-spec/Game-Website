(() => {
'use strict';
const units = {
  "pop": "<script data-cfasync=\"false\" src=\"https://abscloud.org/1/92c901a30162db1355e6564c270b94f1\"></script>",
  "native": "<script async fetchpriority=\"high\" data-cfasync=\"false\" src=\"https://bauval.org/21/8b7a410f78dc8de94964516c57eddc1b\"></script><div id=\"container-8b7a410f78dc8de94964516c57eddc1b\"></div>",
  "social": "<script data-cfasync=\"false\" src=\"https://bauval.org/14/eb35bf32f95240929ba005006a2434d1\"></script>",
  "rail": "<script>\n  atOptions = {\n    'key' : '505228e0c06fe3ed6aeb7bec7f867d5d',\n    'format' : 'iframe',\n    'height' : 300,\n    'width' : 160,\n    'params' : {}\n  };\n</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/505228e0c06fe3ed6aeb7bec7f867d5d\"></script>",
  "bottom": "<script>\n  atOptions = {\n    'key' : '8afe38214b977e7fb2f9638ff0a3b7f6',\n    'format' : 'iframe',\n    'height' : 60,\n    'width' : 468,\n    'params' : {}\n  };\n</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/8afe38214b977e7fb2f9638ff0a3b7f6\"></script>"
};
const key='arsh.ads.v1';
const read=()=>{try{return localStorage.getItem(key)}catch{return null}};
const allowed=v=>v==='display'||v==='pop';
function frame(name,w,h){
  const box=document.createElement('iframe');
  box.title='Advertisement';
  box.className='ad-'+name;
  box.width=w;box.height=h;
  box.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
  box.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
  box.srcdoc='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;text-align:center}iframe{border:0;display:block;margin:auto}</style></head><body>'+units[name]+'</body></html>';
  return box;
}
if(document.currentScript.hasAttribute('data-respawn-only')){
  // Only this callback can request ads in the Sheru player. Both frames die with the overlay.
  window.showRespawnUnits=host=>{
    if(!allowed(read()))return;
    const wide=innerWidth>=484;
    const banner=frame(wide?'bottom':'rail',wide?468:160,wide?60:300);
    const social=frame('social','100%','100%');
    const label=document.createElement('span');
    label.textContent='Advertisement';label.className='break-label';
    host.append(label,banner,social);
    host.classList.add('with-ads');
  };
  return;
}
const area=document.getElementById('support-ads');
const settings=document.getElementById('ad-settings');
if(!area||!settings)return;
const canPop=!document.body.classList.contains('detail-page')&&!document.querySelector('a[href*="TB3.html"],a[href*="B1.1.html"],a[href*="sheru-jack-pursuit.html"]');
function render(value){
  if(!allowed(value))return;
  area.hidden=false;
  function place(name,w,h){
    const slot=document.createElement('div');
    slot.className='placement slot-'+name;
    const title=document.createElement('span');title.textContent='Advertisement';
    slot.append(title,frame(name,w,h));area.append(slot);
  }
  place('rail',160,300);
  place('native','100%',240);
  if(document.documentElement.clientWidth>=492)place('bottom',468,60);
  if(value==='pop'&&canPop){
    const pop=document.createElement('script');
    pop.setAttribute('data-cfasync','false');
    pop.src=units.pop.match(/src="([^"]+)"/)[1];
    document.head.append(pop);
  }
}
const choices=document.createElement('section');
choices.className='ad-choices';choices.setAttribute('aria-label','Ad choices');
choices.innerHTML='<div><strong>Support Games BY ARSH</strong><p>Adults can allow third-party ads that may use cookies and device data. All games work without ads. <a href="privacy.html">Privacy policy</a></p><label><input type="checkbox"> Also allow pop-under ads that can open a new tab</label></div><div class="ad-actions"><button type="button" data-choice="off">No ads</button><button type="button" data-choice="display">I’m 18+ · Allow ads</button></div>';
const checkbox=choices.querySelector('input');
function showChoices(){
  checkbox.checked=read()==='pop';
  if(!choices.isConnected)document.body.append(choices);
}
settings.onclick=showChoices;
let pref=read();
choices.addEventListener('click',event=>{
  const selected=event.target.dataset.choice;
  if(!selected)return;
  const v=selected==='display'&&checkbox.checked?'pop':selected;
  try{localStorage.setItem(key,v)}catch{}
  choices.remove();
  if(allowed(pref)&&pref!==v){area.replaceChildren();location.reload();return}
  if(!allowed(pref))render(v);
  pref=v;
});
if(!pref)showChoices();else render(pref);
// Unload the preview placements while the fullscreen player owns the screen.
if (document.body.classList.contains('detail-page')){
  let playing=false;
  new MutationObserver(()=>{
    const now=!!document.querySelector('#sheru-player,#fullscreen-player');
    if(now===playing)return;
    playing=now;
    if(playing){
      area.replaceChildren();
      area.hidden=true;
    }else{
      pref=read();
      render(pref);
    }
  }).observe(document.body,{childList:true});
}
window.addEventListener('storage',e=>{
  if(e.key===key||e.key===null){
    if(document.querySelector('#sheru-player,#fullscreen-player')){area.replaceChildren();area.hidden=true;return}
    location.reload();
  }
});
window.addEventListener('pageshow',e=>{if(e.persisted&&read()!==pref)location.reload()});
})();
