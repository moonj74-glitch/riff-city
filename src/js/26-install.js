/* Installable app (1.6.0). Only in the standalone web version (RC.STANDALONE, set by the build)
   and only when served over https or from localhost: adds the web app manifest and registers the
   offline service worker (sw.js, written by the build). Opened from disk or inside another page,
   nothing happens and the game works as before. Saves stay in this browser's local storage. */
(function (RC) {
  'use strict';
  const install = { state: 'off', prompt: null };
  install.canUse = () => Boolean(RC.STANDALONE) && typeof location !== 'undefined' && typeof navigator !== 'undefined' &&
    (location.protocol === 'https:' || (location.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)));
  install.standalone = () => {
    try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; }
  };
  install.start = () => {
    if (!install.canUse()) return;
    if (!document.querySelector('link[rel="manifest"]')) {
      const l = document.createElement('link');
      l.rel = 'manifest';
      l.href = 'manifest.webmanifest';
      document.head.appendChild(l);
    }
    // Chrome and Android offer their own install button; keep the event so Settings can offer it too.
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install.prompt = e; RC.bus.emit('install:available'); });
    window.addEventListener('appinstalled', () => { install.prompt = null; install.state = 'installed'; RC.bus.emit('install:available'); });
    if (!('serviceWorker' in navigator)) { install.state = 'unsupported'; return; }
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
      install.state = 'offline-ready';
      RC.bus.emit('install:ready');
    }).catch(() => { install.state = 'failed'; });
  };
  install.ask = () => {
    if (!install.prompt) return Promise.resolve(false);
    const p = install.prompt;
    install.prompt = null;
    p.prompt();
    return p.userChoice.then((c) => c && c.outcome === 'accepted').catch(() => false);
  };
  RC.install = install;
})(globalThis.RC || (globalThis.RC = {}));
