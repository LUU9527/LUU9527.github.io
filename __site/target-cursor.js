/* TargetCursor — vanilla port of the React Bits target cursor.
   One fixed reticle: four rotating brackets, center dot and optional label.
   Locks onto links/buttons; spins while roaming; squeezes on press. */
(() => {
  if (window.__targetCursorInstalled) return;
  window.__targetCursorInstalled = true;

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!fine.matches) return;

  const CORNER_ANGLES = [0, 90, 180, 270];
  const QUARTER = Math.PI / 2;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cfg = {
    selector: 'a, button, [role="button"], .cursor-target',
    color: '#ffffff',
    spinDuration: 2,
    hoverDuration: 0.2,
    parallax: true,
    hideDefault: true,
    size: 36,
    cornerSize: 12,
    thickness: 3,
    padding: 6,
    matchRadius: true,
    dotSize: 4,
    showLabel: true,
    clickEffect: true,
    blendMode: 'difference'
  };

  const spring = (s, goal, stiffness, damping, dt) => {
    const h = dt / 2;
    for (let i = 0; i < 2; i++) {
      s.v += (stiffness * (goal - s.x) - damping * s.v) * h;
      s.x += s.v * h;
    }
  };

  const root = document.createElement('div');
  root.className = 'target-cursor';
  root.setAttribute('aria-hidden', 'true');
  root.style.mixBlendMode = cfg.blendMode;
  root.style.opacity = '0';

  const corners = CORNER_ANGLES.map(() => {
    const el = document.createElement('span');
    el.className = 'target-cursor__corner';
    root.appendChild(el);
    return el;
  });
  const dot = document.createElement('span');
  dot.className = 'target-cursor__dot';
  root.appendChild(dot);
  const label = document.createElement('span');
  label.className = 'target-cursor__label';
  root.appendChild(label);
  const zoneEl = document.createElement('span');
  zoneEl.className = 'target-cursor__zone';
  root.appendChild(zoneEl);

  const style = document.createElement('style');
  style.textContent = `
    .target-cursor{position:fixed;inset:0;z-index:2147483647;pointer-events:none;opacity:0;--target-cursor-color:#fff}
    .target-cursor__corner{position:absolute;top:0;left:0;box-sizing:border-box;border-style:solid;border-color:var(--target-cursor-color,#fff);transform-origin:0 0;will-change:transform}
    .target-cursor__dot{position:absolute;top:0;left:0;border-radius:50%;background:var(--target-cursor-color,#fff);will-change:transform}
    .target-cursor__label{position:absolute;top:0;left:0;color:var(--target-cursor-color,#fff);font:500 11px/1 "Geist Mono",monospace;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;opacity:0;will-change:transform,opacity}
    .target-cursor__zone{position:absolute;top:0;left:0;box-sizing:border-box;border:1px solid rgba(255,255,255,.85);border-radius:10px;opacity:0;transition:opacity .18s ease;will-change:transform,width,height;box-shadow:0 0 0 1px rgba(0,0,0,.12)}
    .target-cursor.is-zone .target-cursor__zone{opacity:1}
    .target-cursor.is-zone .target-cursor__corner{border-width:4px;filter:drop-shadow(0 0 2px rgba(0,0,0,.5))}
    html.tc-cursor-on,html.tc-cursor-on *{cursor:none!important}
    html.tc-cursor-on input,html.tc-cursor-on textarea,html.tc-cursor-on select,html.tc-cursor-on [contenteditable="true"]{cursor:auto!important}
    html.tc-iframe-active .target-cursor{display:none!important}
    div[aria-hidden="true"][data-show]{display:none!important}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  const pointer = { x: -100, y: -100, inside: false, seen: false, pressed: false };
  const centerX = { x: 0, v: 0 };
  const centerY = { x: 0, v: 0 };
  const halfW = { x: cfg.size / 2, v: 0 };
  const halfH = { x: cfg.size / 2, v: 0 };
  const radius = { x: 2, v: 0 };
  const turn = { x: 0, v: 0 };
  const lock = { x: 0, v: 0 };
  const press = { x: 0, v: 0 };
  const presence = { x: 0, v: 0 };

  let target = null;
  let targetRadius = 0;
  let zoneTarget = null;
  let probeCanvas = null;
  let probeCtx = null;
  let probeSource = null;
  let quarter = 0;
  let spinSpeed = 0;
  let last = 0;
  let raf = 0;

  const inFrame = window.self !== window.top;
  let parentFrameClass = false;

  const setParentFrameActive = (on) => {
    if (!inFrame || parentFrameClass === on) return;
    parentFrameClass = on;
    try {
      parent.document.documentElement.classList.toggle('tc-iframe-active', on);
    } catch (e) {}
  };

  const hideDefault = () => {
    document.documentElement.classList.toggle('tc-cursor-on', cfg.hideDefault && pointer.inside);
  };

  const setTarget = (el) => {
    const next = el && el.closest ? el.closest(cfg.selector) : null;
    if (next === target) return;
    target = next;
    if (target) {
      quarter = Math.round(turn.x / QUARTER);
      const cs = getComputedStyle(target);
      targetRadius = parseFloat(cs.borderTopLeftRadius) || 0;
      spinSpeed = 0;
    }
  };

  const findTarget = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest(cfg.selector) : null;
  };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const setupProbe = () => {
    if (probeCanvas) return;
    probeCanvas = document.createElement('canvas');
    probeCanvas.width = probeCanvas.height = 24;
    probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
  };

  const isWorkImage = (canvas, cr, x, y) => {
    if (!probeCtx) return false;
    const patch = 24;
    const sx = clamp(x - cr.left - patch / 2, 0, Math.max(0, cr.width - patch));
    const sy = clamp(y - cr.top - patch / 2, 0, Math.max(0, cr.height - patch));
    const scaleX = canvas.width / cr.width;
    const scaleY = canvas.height / cr.height;
    try {
      probeCtx.clearRect(0, 0, patch, patch);
      probeCtx.drawImage(canvas, sx * scaleX, sy * scaleY, patch * scaleX, patch * scaleY, 0, 0, patch, patch);
      const d = probeCtx.getImageData(0, 0, patch, patch).data;
      let n = 0, sum = 0, sum2 = 0;
      for (let i = 0; i < d.length; i += 4) {
        const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
        n++; sum += v; sum2 += v * v;
      }
      const mean = sum / n;
      const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
      return mean > 65 || std > 9;
    } catch (e) {
      return false;
    }
  };

  const updateZone = () => {
    zoneTarget = null;
    root.classList.remove('is-zone');
  };

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;

    if (target && !target.isConnected) setTarget(null);
    const rect = zoneTarget || (target ? target.getBoundingClientRect() : null);
    const locked = !!rect && pointer.inside;

    const snapW = 4.6 / cfg.hoverDuration;
    const snapK = snapW * snapW;
    const snapC = 2 * 0.62 * snapW;

    spring(presence, pointer.inside ? 1 : 0, 260, 32, dt);
    spring(lock, locked ? 1 : 0, snapK, snapC, dt);
    spring(press, pointer.pressed && cfg.clickEffect ? 1 : 0, 900, 40, dt);

    let goalX = pointer.x;
    let goalY = pointer.y;
    let goalW = cfg.size / 2;
    let goalH = cfg.size / 2;
    let goalR = Math.min(2, cfg.cornerSize / 4);

    if (locked) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const lean = cfg.parallax ? 0.08 : 0;
      goalX = cx + (pointer.x - cx) * lean;
      goalY = cy + (pointer.y - cy) * lean;
      const odd = Math.abs(quarter) % 2 === 1;
      const w = rect.width / 2 + cfg.padding;
      const h = rect.height / 2 + cfg.padding;
      goalW = odd ? h : w;
      goalH = odd ? w : h;
      const effectiveRadius = zoneTarget ? zoneTarget.radius : targetRadius;
      goalR = cfg.matchRadius
        ? Math.min(effectiveRadius + Math.max(0, cfg.padding), cfg.cornerSize)
        : 0;
    }

    if (!pointer.seen) {
      centerX.x = goalX;
      centerY.x = goalY;
      halfW.x = goalW;
      halfH.x = goalH;
      pointer.seen = pointer.inside;
    }

    const follow = locked ? snapK : 2200;
    const followC = locked ? snapC : 2 * Math.sqrt(2200);
    spring(centerX, goalX, follow, followC, dt);
    spring(centerY, goalY, follow, followC, dt);
    spring(halfW, goalW, snapK, snapC, dt);
    spring(halfH, goalH, snapK, snapC, dt);
    spring(radius, goalR, snapK, 2 * snapW, dt);

    if (locked) {
      spring(turn, quarter * QUARTER, snapK, snapC, dt);
    } else {
      const speed = cfg.spinDuration > 0 && !reduce ? (Math.PI * 2) / cfg.spinDuration : 0;
      spinSpeed += (speed - spinSpeed) * (1 - Math.exp(-dt * 3));
      turn.v = spinSpeed;
      turn.x += spinSpeed * dt;
    }

    const squeeze = 1 - press.x * 0.14;
    const cos = Math.cos(turn.x);
    const sin = Math.sin(turn.x);
    const w = Math.max(0, halfW.x) * squeeze;
    const h = Math.max(0, halfH.x) * squeeze;
    const local = [[-w, -h], [w, -h], [w, h], [-w, h]];
    const r = Math.max(0, Math.min(radius.x, cfg.cornerSize));
    const degrees = (turn.x * 180) / Math.PI;
    const cornerSize = zoneTarget ? 20 : cfg.cornerSize;
    const cornerThickness = zoneTarget ? 4 : cfg.thickness;
    let left = Infinity;
    let top = Infinity;

    corners.forEach((corner, i) => {
      const [lx, ly] = local[i];
      const x = centerX.x + lx * cos - ly * sin;
      const y = centerY.x + lx * sin + ly * cos;
      left = Math.min(left, x);
      top = Math.min(top, y);
      corner.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(CORNER_ANGLES[i] + degrees).toFixed(2)}deg)`;
      corner.style.width = `${cornerSize}px`;
      corner.style.height = `${cornerSize}px`;
      corner.style.borderWidth = `${cornerThickness}px 0 0 ${cornerThickness}px`;
      corner.style.borderTopLeftRadius = `${r.toFixed(2)}px`;
    });

    const dotScale = 1 - press.x * 0.35;
    dot.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0) translate(-50%,-50%) scale(${dotScale.toFixed(3)})`;
    dot.style.width = `${cfg.dotSize}px`;
    dot.style.height = `${cfg.dotSize}px`;

    if (cfg.showLabel) {
      const text = target ? (target.getAttribute('data-cursor-label') || '') : '';
      if (text) label.textContent = text;
      const shown = text ? Math.max(0, Math.min(1, lock.x)) : 0;
      label.style.transform = `translate3d(${left.toFixed(2)}px,${(top - 8).toFixed(2)}px,0) translateY(-100%) translateY(${((1 - shown) * 4).toFixed(2)}px)`;
      label.style.opacity = shown.toFixed(3);
    }

    if (zoneTarget) {
      zoneEl.style.transform = `translate3d(${zoneTarget.left}px,${zoneTarget.top}px,0)`;
      zoneEl.style.width = `${zoneTarget.width}px`;
      zoneEl.style.height = `${zoneTarget.height}px`;
    }

    root.style.opacity = Math.max(0, Math.min(1, presence.x)).toFixed(3);

    const alive = pointer.inside ||
      Math.abs(presence.x) > 0.002 || Math.abs(presence.v) > 0.002 ||
      Math.abs(lock.x) > 0.002 || Math.abs(press.x) > 0.002;
    if (alive) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const onMove = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.inside = true;
    updateZone(pointer.x, pointer.y);
    setTarget(findTarget(pointer.x, pointer.y));
    hideDefault();
    setParentFrameActive(true);
    wake();
  };

  const onDown = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.pressed = true;
    wake();
  };

  const onUp = () => {
    pointer.pressed = false;
    wake();
  };

  const onLeave = () => {
    pointer.inside = false;
    pointer.pressed = false;
    pointer.seen = false;
    zoneTarget = null;
    setTarget(null);
    hideDefault();
    setParentFrameActive(false);
    wake();
  };

  const onScroll = () => {
    if (!pointer.inside) return;
    updateZone(pointer.x, pointer.y);
    setTarget(findTarget(pointer.x, pointer.y));
    wake();
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onLeave();
  });

  const onResize = () => {
    if (!pointer.inside) return;
    updateZone(pointer.x, pointer.y);
    setTarget(findTarget(pointer.x, pointer.y));
    wake();
  };
  window.addEventListener('resize', onResize, { passive: true });

  window.__targetCursorWake = wake;
})();
