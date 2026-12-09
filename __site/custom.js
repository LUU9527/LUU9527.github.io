(function () {
  'use strict';

  var EMBED_STRIP = new URLSearchParams(location.search).get('embed') === 'strip';

  // Framer's client router must not turn a link into a same-document
  // transition. nav-guard.js runs first and stops its navigate interceptor;
  // these hooks then make the actual window navigation happen.
  const STATIC_ROUTES = new Set([
    '/contact',
    '/studio',
    '/work/arroyo-cycle-works',
    '/work/sorrel-audio',
    '/work/bramble-robotics',
    '/work/lantern-hall',
    '/work/coldframe-energy',
    '/work/tiller-and-vine',
    '/work/casa-ondina',
    '/work/saltgrass-swim'
  ]);

  function forceStaticNavigation(url) {
    if (!url) return false;
    try {
      const target = new URL(url, location.href);
      if (target.origin !== location.origin) return false;
      const path = target.pathname.replace(/\/+$/, '');
      if (!STATIC_ROUTES.has(path)) return false;
      if (location.pathname.replace(/\/+$/, '') === path) return false;
      location.assign(target.href);
      return true;
    } catch (error) {
      return false;
    }
  }

  if (!EMBED_STRIP) {
    ['pushState', 'replaceState'].forEach((method) => {
      const original = history[method];
      history[method] = function (state, title, url) {
        if (forceStaticNavigation(url)) return;
        return original.apply(this, arguments);
      };
    });

    document.addEventListener('click', (event) => {
      const link = event.target.closest && event.target.closest('a[href]');
      if (link && forceStaticNavigation(link.href)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }

  var docEl = document.documentElement;
  var LOCAL_MEDIA_HOST = /(?:https?:)?\/\/(?:127\.0\.0\.1|localhost):8091/gi;

  function localMediaPath(value) {
    try {
      var url = new URL(value, location.href);
      if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') {
        return url.pathname + url.search + url.hash;
      }
    } catch (error) {}
    return null;
  }

  // The Framer CMS binary was localized against 127.0.0.1:8091 at build time.
  // Rewrite those media URLs when the site is served from any other origin.
  function fixLocalMedia(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('img[src],source[src],video[src],audio[src]').forEach(function (node) {
      var next = localMediaPath(node.getAttribute('src') || '');
      if (next) node.setAttribute('src', next);
    });
    scope.querySelectorAll('img[srcset],source[srcset]').forEach(function (node) {
      var value = node.getAttribute('srcset') || '';
      if (LOCAL_MEDIA_HOST.test(value)) {
        node.setAttribute('srcset', value.replace(LOCAL_MEDIA_HOST, ''));
      }
      LOCAL_MEDIA_HOST.lastIndex = 0;
    });
    scope.querySelectorAll('[style]').forEach(function (node) {
      var value = node.getAttribute('style') || '';
      if (LOCAL_MEDIA_HOST.test(value)) {
        node.setAttribute('style', value.replace(LOCAL_MEDIA_HOST, ''));
      }
      LOCAL_MEDIA_HOST.lastIndex = 0;
    });
    scope.querySelectorAll('a[href]').forEach(function (node) {
      var next = localMediaPath(node.getAttribute('href') || '');
      if (next) node.setAttribute('href', next);
    });
  }

  var style = document.createElement('style');
  style.textContent =
    '[data-framer-name=\"Work Strip\"] div[aria-live=\"polite\"]{display:none!important}' +'[data-site-credit-inline]{display:block;margin:6px 0 0 4px;font-family:"Geist Mono","Geist Mono Placeholder",monospace;' +
      'font-size:11px;line-height:1.3;letter-spacing:.02em;color:#b9b5c2;text-transform:none!important;white-space:nowrap}' +
    '[data-site-credit-inline] p{margin:0;font:inherit;letter-spacing:inherit;text-transform:none!important}' +
    '@media (min-width:1200px){' +
      '[data-framer-name="Header"] [data-framer-name="Logo"] p,' +
      '[data-framer-name="Header"] [data-framer-name="Logo"] p a{' +
      'font-size:86px!important;line-height:.82!important;letter-spacing:-.02em!important}}' +
    '@media (min-width:810px) and (max-width:1199px){' +
      '[data-framer-name="Header"] [data-framer-name="Logo"] p,' +
      '[data-framer-name="Header"] [data-framer-name="Logo"] p a{' +
      'font-size:74px!important;line-height:.84!important;letter-spacing:-.02em!important}}' +
    '[data-site-hero-sub]{display:block;margin-top:12px;max-width:100%;font-family:"Geist Mono","Geist Mono Placeholder",monospace;' +
      'font-size:12px;line-height:1.5;letter-spacing:.05em;color:#8e8d94;text-transform:none!important;white-space:normal}' +
    '[data-site-hero-sub] p{margin:0;font:inherit;letter-spacing:inherit;text-transform:none!important}' +
    '[data-site-hero-line]{display:inline}' +
    '@media (min-width:810px){' +
      '[data-framer-name="Hero Bottom"] [data-framer-name="Intro"]{width:min(700px,calc(100vw - 48px))!important}}' +
    '@media (max-width:809px){' +
      '[data-framer-name="Header"] [data-framer-name="Logo"] p,' +
      '[data-framer-name="Header"] [data-framer-name="Logo"] p a,' +
      '[data-framer-name="Menu Bar"] [data-framer-name="Logo"] p,' +
      '[data-framer-name="Menu Bar"] [data-framer-name="Logo"] p a{' +
      'font-size:clamp(32px,10vw,38px)!important;letter-spacing:-.015em!important;line-height:1!important}' +
      '[data-site-credit-inline]{display:none!important}' +
      '[data-site-hero-line]{display:block}' +
      '[data-framer-name="Hero Bottom"] [data-framer-name="Intro"]{width:calc(100vw - 32px)!important;padding-bottom:40px!important}}';
  document.head.appendChild(style);

  if (EMBED_STRIP) {
    document.documentElement.classList.add('strip-embed');
    const embedStyle = document.createElement('style');
    embedStyle.id = 'site-strip-embed-style';
    embedStyle.textContent =
      'html.strip-embed,html.strip-embed body{overflow:hidden!important;background:#050608!important}' +
      'html.strip-embed [data-framer-name="Header"],' +
      'html.strip-embed [data-framer-name="Hero Bottom"],' +
      'html.strip-embed [data-framer-name="Cube"],' +
      'html.strip-embed [data-framer-name="Splash"],' +
      'html.strip-embed [data-framer-name="Progress"],' +
      'html.strip-embed [data-framer-name="Footer"],' +
      'html.strip-embed #gobo-review-root{display:none!important}' +
      'html.strip-embed [data-framer-name="Hero"]{height:100vh!important;min-height:100vh!important}' +
      'html.strip-embed [data-framer-name="Work Strip"]{position:fixed!important;inset:0!important;' +
        'width:100vw!important;height:100vh!important}';
    document.head.appendChild(embedStyle);
  }

  function isHome() {
    var p = location.pathname.replace(/\/index\.html$/i, '/');
    return p === '/' || p === '';
  }

  var HAN_RE = /[\u2E80-\u2EFF\u3000-\u303F\u31C0-\u31EF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;

  // Prepend MiSans only for elements that actually contain Han text. The
  // @font-face is unicode-range limited to CJK, so Latin/digits keep the
  // element's original family.
  function applyMiSans() {
    if (!document.body) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var text = node.nodeValue;
      if (!text || !HAN_RE.test(text)) continue;
      var el = node.parentElement;
      if (!el || el.closest('script, style, noscript')) continue;
      if (el.hasAttribute('data-site-misans')) continue;
      var base = el.getAttribute('data-site-font-base');
      if (!base) {
        base = getComputedStyle(el).fontFamily || 'sans-serif';
        el.setAttribute('data-site-font-base', base);
      }
      if (base.indexOf('MiSans CJK') === -1) {
        el.style.setProperty('font-family', '"MiSans CJK", ' + base, 'important');
      }
      el.setAttribute('data-site-misans', '');
    }
  }

  function setText(el, value) {
    if (!el) return;
    if (el.textContent !== value) el.textContent = value;
  }

  function setLabel(root, name, value) {
    if (!root) return;
    var el = root.querySelector('[data-framer-name="' + name + '"] [data-framer-name="Label"] p');
    setText(el, value);
  }

  // Annotation on /work: the header "作品" link should return to the homepage.

  function applyCube() {
    var cube = document.querySelector('[data-framer-name="Cube"]');
    if (!cube) return;
    Array.prototype.forEach.call(cube.querySelectorAll('svg mask text'), function (node) {
      if (node.textContent !== 'L') node.textContent = 'L';
    });
  }

  function applyHeroCopy() {
    if (!isHome()) return;
    var h1c = document.querySelector('[data-framer-name="H1"]');
    var h1 = h1c && h1c.querySelector('h1');
    if (!h1c || !h1) return;

    var copy = '点击图片即可查看我的设计。';
    if (h1.textContent.trim() !== copy || !h1.querySelector('[data-site-hero-line]')) {
      h1.innerHTML = '<span data-site-hero-line>点击图片即可查看</span><span data-site-hero-line>我的设计。</span>';
    }
    h1.style.whiteSpace = 'normal';
    h1.style.textWrap = 'balance';

    var sub = h1c.querySelector('[data-site-hero-sub]');
    if (!sub) {
      sub = document.createElement('div');
      sub.setAttribute('data-site-hero-sub', '');
      sub.setAttribute('data-framer-name', 'Hero Subtitle');
      h1c.appendChild(sub);
    }
    if (sub.textContent.trim() !== 'Click the image to view my design.') {
      sub.textContent = 'Click the image to view my design.';
    }
  }

  function applyBookingStatus() {
    if (!isHome()) return;
    var booking = document.querySelector('[data-framer-name="Hero Bottom"] [data-framer-name="Booking"]');
    var status = booking && booking.querySelector('[data-framer-name="Status"] p');
    if (status) setText(status, '2026.12.05');
  }

  function warmWorkImages() {
    var strip = document.querySelector('[data-framer-name="Strip Data"]');
    if (!strip) return;
    strip.querySelectorAll('img').forEach(function (img) {
      if (img.getAttribute('data-site-warmed') === '1') return;
      img.setAttribute('data-site-warmed', '1');
      if (img.loading === 'lazy') img.loading = 'eager';
      if (!img.complete && img.src) {
        var src = img.src;
        img.src = '';
        img.src = src;
      }
    });
  }

  function applyTitle() {
    if (location.pathname === '/' || location.pathname === '') {
      if (document.title !== 'LU Wanhao · Portfolio') {
        document.title = 'LU Wanhao · Portfolio';
      }
    }
  }

  function applyBrand() {
    applyTitle();
    fixLocalMedia(document);
    applyMiSans();
    var header = document.querySelector('[data-framer-name="Header"]');
    if (!header) return;
    applyCube();

    // Wordmark: Gobo -> Portfolio
    var logo = header.querySelector('[data-framer-name="Logo"] p');
    if (logo) {
      var logoLink = logo.querySelector('a');
      setText(logoLink || logo, 'Portfolio');
    }

    // Credit sits under the wordmark, aligned to its left edge.
    var socials = header.querySelector('[data-framer-name="Socials"], [data-framer-name="Socials Tablet"]');
    var left = header.querySelector('[data-framer-name="Left"]');
    var logoBox = header.querySelector('[data-framer-name="Logo"]');
    if (socials) {
      socials.style.display = 'none';
      socials.setAttribute('aria-hidden', 'true');
    }
    if (left && logoBox) {
      left.style.flexDirection = 'column';
      left.style.alignItems = 'flex-start';
      left.style.gap = '0px';
      var inlineCredit = left.querySelector('[data-site-credit-inline]');
      if (!inlineCredit) {
        inlineCredit = document.createElement('div');
        inlineCredit.setAttribute('data-site-credit-inline', '');
        inlineCredit.setAttribute('data-framer-name', 'Design Credit');
        inlineCredit.setAttribute('aria-label', 'Design by LU Wanhao');
        var creditP = document.createElement('p');
        creditP.textContent = 'Design by LU Wanhao';
        inlineCredit.appendChild(creditP);
        left.insertBefore(inlineCredit, logoBox.nextSibling);
      } else {
        var creditText = inlineCredit.querySelector('p') || inlineCredit;
        setText(creditText, 'Design by LU Wanhao');
      }
    }

    // Navigation labels
    setLabel(header, 'Nav Work', '作品');
    setLabel(header, 'Nav Studio', '简历');
    setLabel(header, 'Nav Contact', '联系');

    // Insights is not part of the portfolio navigation.
    var insights = header.querySelector('[data-framer-name="Nav Insights"]');
    if (insights) insights.remove();

    // Start a project stays as a visual control, but no longer navigates.
    var start = header.querySelector('[data-framer-name="Start a Project"] a');
    if (start) {
      start.removeAttribute('href');
      start.setAttribute('aria-disabled', 'true');
      start.setAttribute('role', 'button');
      if (!start.hasAttribute('data-site-no-link')) {
        start.setAttribute('data-site-no-link', '');
        start.style.cursor = 'default';
        start.addEventListener('click', function (event) {
          event.preventDefault();
          event.stopPropagation();
        }, true);
      }
    }

    // Hero date, per annotation "改成：2026.12.3"; latest annotation removes it.
    if (isHome()) {
      warmWorkImages();
      var kickerBox = document.querySelector('[data-framer-name="Hero Bottom"] [data-framer-name="Kicker"]');
      if (kickerBox) {
        kickerBox.style.setProperty('visibility', 'hidden', 'important');
        kickerBox.setAttribute('aria-hidden', 'true');
      }
      applyHeroCopy();
      applyBookingStatus();
    }

    var navWork = header.querySelector('[data-framer-name="Nav Work"]');
    if (navWork) navWork.remove();
    applyMenu();
    applyMiSans();
    docEl.setAttribute('data-site-brand', 'portfolio');
  }


  function applyMenu() {
    var bar = document.querySelector('[data-framer-name="Menu Bar"]');
    if (bar) {
      var menuLogo = bar.querySelector('[data-framer-name="Logo"] p');
      if (menuLogo) {
        var menuLogoLink = menuLogo.querySelector('a');
        setText(menuLogoLink || menuLogo, 'Portfolio');
      }
    }

    setLabel(document, 'Menu Work', '作品');
    setLabel(document, 'Menu Studio', '简历');
    setLabel(document, 'Menu Contact', '联系');
    var menuWork = document.querySelector('[data-framer-name="Menu Work"]');
    if (menuWork) menuWork.remove();
    document.querySelectorAll('a[href="/work"]').forEach(function(a){ a.remove(); });

    var menuInsights = document.querySelector('[data-framer-name="Menu Insights"]');
    if (menuInsights) menuInsights.remove();

    var menuCta = document.querySelector('[data-framer-name="Menu CTA"] a');
    if (menuCta) {
      menuCta.removeAttribute('href');
      menuCta.setAttribute('aria-disabled', 'true');
      menuCta.setAttribute('role', 'button');
      if (!menuCta.hasAttribute('data-site-no-link')) {
        menuCta.setAttribute('data-site-no-link', '');
        menuCta.style.cursor = 'default';
        menuCta.addEventListener('click', function (event) {
          event.preventDefault();
          event.stopPropagation();
        }, true);
      }
    }

    var menuSocials = document.querySelector('[data-framer-name="Menu Socials"]');
    if (menuSocials) {
      var menuCredit = menuSocials.querySelector('[data-site-credit]');
      if (!menuCredit) {
        var menuSource = menuSocials.querySelector('[data-framer-name="Instagram"]') || menuSocials.firstElementChild;
        if (menuSource) {
          menuCredit = menuSource.cloneNode(true);
          menuCredit.setAttribute('data-site-credit', '');
          menuCredit.setAttribute('data-framer-name', 'Design Credit');
          Array.prototype.forEach.call(menuCredit.querySelectorAll('a'), function (link) {
            link.removeAttribute('href');
            link.removeAttribute('target');
            link.removeAttribute('rel');
          });
          menuSocials.replaceChildren(menuCredit);
        }
      }
      if (menuCredit) {
        var menuP = menuCredit.querySelector('p');
        if (menuP) setText(menuP, 'Design by LU Wanhao');
        else setText(menuCredit, 'Design by LU Wanhao');
        menuCredit.style.setProperty('text-transform', 'none', 'important');
        var menuText = menuCredit.querySelector('p');
        if (menuText) {
          menuText.style.setProperty('text-transform', 'none', 'important');
          menuText.style.setProperty('letter-spacing', '.02em', 'important');
        }
      }
    }
  }

  var timer = 0;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(applyBrand, 40);
  }

  function init() {
    applyBrand();
    var observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    new MutationObserver(applyTitle).observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true
    });
    window.addEventListener('popstate', schedule);
    setTimeout(applyBrand, 500);
    setTimeout(applyBrand, 1400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
