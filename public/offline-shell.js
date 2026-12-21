// ponytail: tiny offline shell — survives React crashes, offers manual Reload + auto-reload
(function(){
  var overlay=document.getElementById('tb-offline');
  var statusEl=document.getElementById('tb-offline-status');
  var btn=document.getElementById('tb-offline-reload');
  var autoTimer=null,ready=false,serverUrl=null;
  function show(msg){if(msg)statusEl.textContent=msg;overlay.style.display='flex';}
  function hide(){if(ready)overlay.style.display='none';}
  function setStatus(m){statusEl.textContent=m;}
  btn.onclick=function(){location.reload();};
  window.addEventListener('tb-ready',function(){ready=true;hide();stopAuto();});
  window.addEventListener('tb-reconnecting',function(){ready=true;show('Reconnecting…');});
  window.addEventListener('tb-offline',function(e){ready=true;show(e.detail||'Offline');startAuto();});
  window.addEventListener('tb-config-error',function(){ready=true;show('Config error');});
  window.addEventListener('tb-config-not-found',function(){ready=true;show('Config not found');});
  window.addEventListener('tb-server-url',function(e){serverUrl=e.detail;});
  window.addEventListener('offline',function(){show('Offline');startAuto();});
  window.addEventListener('online',function(){setStatus('Back online — reloading…');pingAndReload();});
  // if bundle never loads, surface the button
  setTimeout(function(){if(!ready)show('Loading failed — check connection');},7000);
  function pingAndReload(){
    var url=serverUrl||location.href;
    fetch(url,{method:'HEAD',cache:'no-store'}).then(function(r){
      if(r.ok)location.reload();
      else if(serverUrl)fetch(location.href,{method:'HEAD',cache:'no-store'}).then(function(r2){if(r2.ok)location.reload();}).catch(function(){});
    }).catch(function(){
      if(serverUrl)fetch(location.href,{method:'HEAD',cache:'no-store'}).then(function(r2){if(r2.ok)location.reload();}).catch(function(){});
    });
  }
  function startAuto(){
    if(autoTimer)return;
    autoTimer=setInterval(function(){
      if(navigator.onLine===false)return;
      pingAndReload();
    },10000);
    setTimeout(pingAndReload,2000);
  }
  function stopAuto(){if(autoTimer){clearInterval(autoTimer);autoTimer=null;}}
  window.addEventListener('focus',function(){if(overlay.style.display!=='none')pingAndReload();});
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(function(){});}
})();
