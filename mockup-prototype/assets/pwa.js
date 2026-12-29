/* BCS prototype PWA registration: update/offline banners; install lives discreetly in the menu (no install popup/banner). */
(function(){
  if(!('serviceWorker' in navigator))return;
  let deferred=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;showInstallInMenu()});
  window.addEventListener('appinstalled',()=>{deferred=null;document.getElementById('menuInstall')?.remove();document.getElementById('menuInstallHelp')?.remove()});
  function banner(id,html){
    if(document.getElementById(id))return null;
    const el=document.createElement('div');el.id=id;el.className='pwa-banner';el.setAttribute('role','status');
    el.innerHTML=html;document.body.append(el);return el;
  }
  function showInstallInMenu(){
    if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
    const foot=document.querySelector('.menu-foot');
    if(!foot||document.getElementById('menuInstall'))return;
    const btn=document.createElement('button');
    btn.type='button';btn.id='menuInstall';btn.className='menu-install';
    btn.textContent='Install offline guide';
    btn.onclick=async()=>{
      if(deferred){const promptEvent=deferred;deferred=null;promptEvent.prompt();const choice=await promptEvent.userChoice;if(choice.outcome==='accepted')btn.remove();return}
      let help=document.getElementById('menuInstallHelp');
      if(help){help.remove();return}
      help=document.createElement('p');help.id='menuInstallHelp';help.className='menu-install-help';
      help.textContent='To install, use your browser menu or Share button, then choose \u201cAdd to Home Screen\u201d or \u201cInstall app\u201d.';
      btn.after(help);
    };
    const volunteers=foot.querySelector('.menu-volunteers');
    if(volunteers)volunteers.before(btn);else foot.append(btn);
  }
  function offlineBanner(){
    if(navigator.onLine){document.getElementById('pwaOffline')?.remove();return}
    if(location.pathname.endsWith('offline.html'))return;
    banner('pwaOffline','<span>You are offline. Saved guidance is available; forms and volunteer sign-in need a connection.</span>');
  }
  window.addEventListener('online',offlineBanner);
  window.addEventListener('offline',offlineBanner);
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
    setInterval(check,60*60*1000);
    reg.addEventListener('updatefound',()=>{
      const sw=reg.installing;if(!sw)return;
      sw.addEventListener('statechange',()=>{
        if(sw.state==='installed'&&navigator.serviceWorker.controller){
          const el=banner('pwaUpdate','<span>A newer version is ready.</span> <button type="button" id="pwaRefresh">Refresh</button> <button type="button" id="pwaLater">Later</button>');
          if(!el)return;
          el.querySelector('#pwaRefresh').onclick=()=>{reg.waiting?.postMessage('SKIP_WAITING');location.reload()};
          el.querySelector('#pwaLater').onclick=()=>el.remove();
        }
      });
    });
  }).catch(()=>{});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{offlineBanner();showInstallInMenu()});else{offlineBanner();showInstallInMenu()}
})();
