/* BCS prototype PWA registration: update banner, offline banner, install offer. */
(function(){
  if(!('serviceWorker' in navigator))return;
  let deferred=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;showInstall()});
  function banner(id,html){
    if(document.getElementById(id))return null;
    const el=document.createElement('div');el.id=id;el.className='pwa-banner';el.setAttribute('role','status');
    el.innerHTML=html;document.body.append(el);return el;
  }
  function showInstall(){
    if(localStorage.getItem('bcs-install-dismissed'))return;
    const el=banner('pwaInstall','<span>Install the offline guide on this device?</span> <button type="button" id="pwaInstallBtn">Install</button> <button type="button" id="pwaInstallNo">Not now</button>');
    if(!el)return;
    el.querySelector('#pwaInstallBtn').onclick=async()=>{el.remove();if(deferred){deferred.prompt();await deferred.userChoice;deferred=null}};
    el.querySelector('#pwaInstallNo').onclick=()=>{localStorage.setItem('bcs-install-dismissed','1');el.remove()};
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
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',offlineBanner);else offlineBanner();
})();
