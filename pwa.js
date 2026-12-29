'use strict';
(() => {
  const label = document.getElementById('offline-state');
  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installed) document.getElementById('install-help').hidden = true;
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    label.textContent = 'Offline-Nutzung ist hier nicht verfügbar. Bitte den veröffentlichten HTTPS-Link in Safari öffnen.';
    return;
  }
  let ready = false;
  function updateLabel() {
    label.textContent = ready ? (navigator.onLine ? 'Offline bereit ✓' : 'Offline bereit ✓ · ohne Internet') : 'Offline-Nutzung wird vorbereitet …';
  }
  function check(worker) {
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); resolve(false); }, 5000);
      channel.port1.onmessage = event => {
        clearTimeout(timer); channel.port1.close(); resolve(event.data?.ready === true);
      };
      worker.postMessage({type:'CHECK_OFFLINE'}, [channel.port2]);
    });
  }
  (async () => {
    try {
      await navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'});
      const registration = await navigator.serviceWorker.ready;
      ready = await check(registration.active);
      if (!ready) throw new Error('Offline cache incomplete');
      updateLabel();
    } catch (error) {
      label.textContent = 'Offline-Nutzung konnte noch nicht vorbereitet werden. Mit Internet erneut öffnen.';
    }
  })();
  window.addEventListener('online', updateLabel);
  window.addEventListener('offline', updateLabel);
})();
