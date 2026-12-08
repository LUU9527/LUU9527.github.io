/* Keep Framer's client router from intercepting links to static documents. */
(function () {
  'use strict';

  function targetPath(anchor) {
    try {
      var target = new URL(anchor.href, location.href);
      if (target.origin !== location.origin) return '';
      return target.pathname.replace(/\/+$/, '');
    } catch (error) {
      return '';
    }
  }

  function isStaticPath(path) {
    return /^(?:\/contact|\/studio|\/work\/[^/]+)$/.test(path);
  }

  var navigating = 0;

  function force(anchor) {
    var path = targetPath(anchor);
    if (!isStaticPath(path)) return false;
    if (location.pathname.replace(/\/+$/, '') === path) return false;
    if (navigating) return true;
    navigating = 1;
    location.assign(anchor.href);
    return true;
  }

  // Framer installs capture-phase listeners for its client router. These
  // listeners are registered at document level before Framer loads; catching
  // pointerdown/click here starts a real document navigation before Framer
  // can turn the gesture into a same-document transition.
  document.addEventListener('pointerdown', function (event) {
    if (event.button !== 0) return;
    var anchor = event.target.closest && event.target.closest('a[href]');
    if (anchor && force(anchor)) {
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener('click', function (event) {
    var anchor = event.target.closest && event.target.closest('a[href]');
    if (anchor && force(anchor)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  if (!window.navigation || typeof navigation.addEventListener !== 'function') {
    return;
  }

  navigation.addEventListener('navigate', function (event) {
    try {
      var target = new URL(event.destination.url, location.href);
      if (target.origin !== location.origin) return;

      var path = target.pathname.replace(/\/+$/, '');
      if (!isStaticPath(path)) return;

      // Already on the exact document: let its own links behave normally.
      if (location.pathname.replace(/\/+$/, '') === path) {
        return;
      }

      // Stop later capture listeners (Framer's route interceptor) from turning
      // this into an intercepted same-document navigation.
      event.stopImmediatePropagation();
    } catch (error) {
      /* ignore malformed URLs */
    }
  }, true);
})();
