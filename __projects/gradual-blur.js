/* React Bits GradualBlur, ported to a fixed bottom page-edge overlay. */
(() => {
  'use strict';

  const clamp01 = value => Math.min(Math.max(value, 0), 1);
  const smooth = t => t * t * (3 - 2 * t);
  const CONFIG = {
    height: 96,
    strength: 2,
    layers: 8,
    tint: 'rgba(18, 15, 23, 0.6)',
    autoHide: true
  };

  const createWash = root => {
    const wash = document.createElement('div');
    wash.className = 'gradual-blur__wash';
    const stops = Array.from({ length: 9 }, (_, i) => {
      const u = i / 8;
      const alpha = smooth(u) * smooth(u);
      return `rgba(0, 0, 0, ${alpha.toFixed(3)}) ${(u * 100).toFixed(1)}%`;
    }).join(', ');
    wash.style.cssText = [
      'position:absolute',
      'inset:0',
      'background:' + CONFIG.tint,
      'mask-image:linear-gradient(to bottom,' + stops + ')',
      '-webkit-mask-image:linear-gradient(to bottom,' + stops + ')',
      'opacity:calc(var(--gradual-blur-reveal, 1))',
      'pointer-events:none'
    ].join(';');
    root.appendChild(wash);
  };

  const build = () => {
    if (document.querySelector('.gradual-blur')) return;
    const root = document.createElement('div');
    root.className = 'gradual-blur';
    root.setAttribute('aria-hidden', 'true');
    root.style.cssText = [
      'position:fixed', 'left:0', 'right:0', 'bottom:0',
      'height:' + CONFIG.height + 'px', 'z-index:5',
      'pointer-events:none', 'overflow:hidden'
    ].join(';');

    const count = CONFIG.layers;
    const maxBlur = CONFIG.strength * 12;
    const level = u => {
      const t = clamp01(u);
      return maxBlur * (Math.pow(2, 4 * t) - 1) / 15;
    };

    for (let i = 0; i < count; i += 1) {
      const from = level(i / count);
      const to = level((i + 1) / count);
      const radius = Math.sqrt(Math.max(to * to - from * from, 0));
      const layer = document.createElement('div');
      layer.style.cssText = [
        'position:absolute',
        'inset:0',
        'backdrop-filter:blur(calc(' + radius.toFixed(3) + 'px * var(--gradual-blur-reveal, 1)))',
        '-webkit-backdrop-filter:blur(calc(' + radius.toFixed(3) + 'px * var(--gradual-blur-reveal, 1)))',
        'mask-image:linear-gradient(to bottom, transparent ' + ((i / count) * 100).toFixed(2) + '%, #000 ' + (((i + 1) / count) * 100).toFixed(2) + '%)',
        '-webkit-mask-image:linear-gradient(to bottom, transparent ' + ((i / count) * 100).toFixed(2) + '%, #000 ' + (((i + 1) / count) * 100).toFixed(2) + '%)',
        'pointer-events:none'
      ].join(';');
      root.appendChild(layer);
    }

    createWash(root);
    document.body.appendChild(root);

    if (!CONFIG.autoHide) {
      root.style.setProperty('--gradual-blur-reveal', '1');
      return;
    }

    let queued = false;
    const update = () => {
      queued = false;
      const page = document.documentElement;
      const limit = Math.max(page.scrollHeight - window.innerHeight, 1);
      const room = limit - window.scrollY;
      root.style.setProperty('--gradual-blur-reveal', clamp01(room / CONFIG.height).toFixed(3));
    };
    const requestUpdate = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true });
  else build();
})();
