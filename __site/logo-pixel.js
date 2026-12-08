/* Portfolio logo pixelation — mirrors the homepage logo hover effect. */
(function(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const targets = [
    ...document.querySelectorAll('.brand .logo'),
    ...document.querySelectorAll('.studio-brand strong'),
    ...document.querySelectorAll('.contact-brand strong')
  ].filter(function(el, i, arr){ return arr.indexOf(el) === i; });
  if (!targets.length) return;

  const PAD = 14;

  targets.forEach(function(target){
    let canvas = null;
    let ctx = null;
    let raf = 0;
    let token = 0;
    let off = document.createElement('canvas');
    let octx = off.getContext('2d');

    function ensure(){
      if (canvas) return;
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;display:none;';
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
    }

    function measure(){
      const cs = getComputedStyle(target);
      const r = target.getBoundingClientRect();
      return {
        rect: r,
        family: cs.fontFamily,
        size: parseFloat(cs.fontSize),
        weight: cs.fontWeight,
        spacing: cs.letterSpacing,
        color: cs.color
      };
    }

    function draw(meta, block){
      const w = canvas.width = Math.round(meta.rect.width + PAD * 2);
      const h = canvas.height = Math.round(meta.rect.height + PAD * 2);
      canvas.style.left = (meta.rect.left - PAD) + 'px';
      canvas.style.top = (meta.rect.top - PAD) + 'px';
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      canvas.style.display = 'block';

      // Build a full-resolution mask first, then sample it into square blocks.
      // Drawing the text straight into a tiny canvas turns the letters into
      // unreadable blobs; the homepage effect keeps the letterforms.
      if (off.width !== w || off.height !== h) {
        off.width = w;
        off.height = h;
      }
      octx.clearRect(0, 0, w, h);
      octx.font = meta.weight + ' ' + meta.size + 'px ' + meta.family;
      octx.fillStyle = '#ffffff';
      octx.textBaseline = 'middle';
      try { octx.letterSpacing = meta.spacing; } catch (e) {}
      octx.fillText('Portfolio', PAD, PAD + meta.rect.height / 2);

      const data = octx.getImageData(0, 0, w, h).data;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      const cell = Math.max(1, Math.round(block));
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const sx = Math.min(w - 1, Math.round(x + cell / 2));
          const sy = Math.min(h - 1, Math.round(y + cell / 2));
          if (data[(sy * w + sx) * 4 + 3] > 40) {
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
    }

    function stop(hide){
      token++;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (!canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (hide) {
        canvas.style.display = 'none';
        target.style.opacity = '';
      }
    }

    function start(){
      ensure();
      stop(false);
      const my = ++token;
      const meta = measure();
      if (!meta.rect.width) return;
      target.style.opacity = '0';

      // Same cadence as the homepage logo shader: small blocks, grow, settle.
      const scale = Math.max(.45, meta.size / 242);
      const seq = [5, 9, 14, 22, 14, 9, 7].map(function(n){
        return Math.max(2, Math.round(n * scale));
      });
      let step = 0;
      draw(meta, seq[0]);
      const timer = setInterval(function(){
        if (my !== token) { clearInterval(timer); return; }
        step++;
        if (step >= seq.length) {
          clearInterval(timer);
          stop(true);
          target.style.opacity = '';
          return;
        }
        draw(meta, seq[step]);
      }, 70);
    }

    target.addEventListener('pointerenter', start);
    target.addEventListener('pointerleave', function(){ stop(true); });
    window.addEventListener('scroll', function(){ stop(true); }, { passive: true });
    window.addEventListener('resize', function(){ stop(true); });
  });
})();
