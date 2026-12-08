(function () {
  'use strict';

  const section = document.querySelector('[data-particle-book]');
  if (!section) return;

  const stage = section.querySelector('.project-book__stage');
  const canvas = section.querySelector('.project-book__canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!stage || !canvas || !ctx) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const PAGE = ['#f5ecdd', '#efe1cd', '#e7d6c0', '#fff6e7'];
  const EDGE = ['#bfa9ff', '#9ffffd', '#ffd7a8'];
  const COVER = ['#2a2237', '#3c3050', '#58476f'];
  const DUST = ['#9ffffd', '#bda7ff', '#ffffff', '#f3d6ff'];

  let W = 0;
  let H = 0;
  let dpr = 1;
  let raf = 0;
  let running = false;
  let visible = true;
  let last = 0;
  let time = 0;
  let unit = 260;
  let cx = 0;
  let cy = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;
  let seed = 0x9e3779b9;

  const drag = { active: false, x: 0, y: 0, yaw: 0, pitch: 0 };
  const points = [];
  const turnPage = [];
  const dust = [];

  function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function pick(list) {
    return list[(random() * list.length) | 0];
  }

  function add(x, y, z, color, size, alpha, glow) {
    points.push({ x, y, z, color, size, alpha, glow: !!glow });
  }

  function addText(text, side, x0, x1, y0, y1, fontPx, color, maxPoints) {
    const w = 760;
    const h = 260;
    const buffer = document.createElement('canvas');
    buffer.width = w;
    buffer.height = h;
    const brush = buffer.getContext('2d');
    if (!brush) return;
    brush.fillStyle = '#fff';
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.font = `700 ${fontPx}px "Geist", Arial, sans-serif`;
    brush.fillText(text, w / 2, h / 2 + 4);
    const data = brush.getImageData(0, 0, w, h).data;
    const hits = [];
    for (let y = 0; y < h; y += 3) {
      for (let x = 0; x < w; x += 3) {
        if (data[(y * w + x) * 4 + 3] > 110) hits.push([x, y]);
      }
    }
    const step = Math.max(1, Math.ceil(hits.length / maxPoints));
    for (let i = 0; i < hits.length; i += step) {
      const [px, py] = hits[i];
      const ratio = px / w;
      const u = side < 0
        ? x1 - (x1 - x0) * ratio
        : x0 + (x1 - x0) * ratio;
      const v = y0 + (y1 - y0) * (py / h);
      add(side * u, v, 0.072 + (random() - 0.5) * 0.004, color,
        1.0 + random() * 0.8, 0.56 + random() * 0.24, random() < 0.12);
    }
  }

  function buildBook() {
    points.length = 0;
    turnPage.length = 0;
    dust.length = 0;

    const cols = 40;
    const rows = 26;
    const pageW = 1.0;
    const pageH = 1.36;

    for (const side of [-1, 1]) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        for (let j = 0; j <= rows; j++) {
          const v = j / rows;
          const x = side * (0.045 + u * pageW);
          const y = (v - 0.5) * pageH;
          const z = -0.012 + Math.sin(u * Math.PI) * 0.08 + (random() - 0.5) * 0.014;
          const edge = u > 0.94 || v < 0.035 || v > 0.965;
          const color = edge ? pick(EDGE) : (random() < 0.05 ? pick(EDGE) : pick(PAGE));
          const alpha = edge ? 0.5 + random() * 0.34 : 0.27 + random() * 0.3;
          add(x, y, z, color, 0.75 + random() * 1.05, alpha, edge && random() < 0.18);
        }
      }

      for (let i = 0; i <= 22; i++) {
        const u = i / 22;
        for (let j = 0; j <= 14; j++) {
          const v = j / 14;
          const x = side * (0.02 + u * 1.055);
          const y = (v - 0.5) * 1.45;
          add(x, y, -0.145 + (random() - 0.5) * 0.012, pick(COVER), 0.8 + random() * 0.8, 0.15 + random() * 0.22, false);
        }
      }

      for (let i = 0; i <= 52; i++) {
        const u = i / 52;
        const x = side * (0.02 + u * 1.08);
        const y = (u < 0.5 ? -1 : 1) * 0.72;
        add(x, y, -0.13, pick(EDGE), 0.8 + random() * 0.8, 0.22 + random() * 0.28, random() < 0.2);
      }

      for (let i = 0; i <= 48; i++) {
        const v = i / 48;
        add(side * 1.08, (v - 0.5) * 1.35, -0.015, pick(EDGE), 0.8 + random() * 0.9, 0.3 + random() * 0.3, random() < 0.3);
      }

      for (let layer = 0; layer < 4; layer++) {
        for (let i = 0; i <= 30; i++) {
          const v = i / 30;
          add(side * (1.075 + layer * 0.005), (v - 0.5) * 1.38, -0.025 - layer * 0.013,
            layer % 2 ? pick(EDGE) : '#8c7460', 0.7 + random() * 0.6, 0.16 + random() * 0.2, false);
        }
      }
    }

    addText('PRACTICE', -1, 0.16, 0.93, -0.2, 0.36, 106, '#fff3dd', 620);
    addText('01', 1, 0.18, 0.69, -0.34, 0.24, 174, '#fff0d5', 360);

    for (let i = 0; i <= 92; i++) {
      const y = (i / 92 - 0.5) * 1.46;
      add((random() - 0.5) * 0.016, y, -0.04, pick(EDGE), 0.7 + random() * 0.8, 0.22 + random() * 0.3, random() < 0.15);
    }

    for (const side of [-1, 1]) {
      for (let line = 0; line < 7; line++) {
        const y = -0.38 + line * 0.125;
        for (let i = 0; i < 40; i++) {
          const u = 0.12 + (i / 40) * 0.76 + (random() - 0.5) * 0.008;
          const x = side * (0.045 + u * 1.0);
          add(x, y + (random() - 0.5) * 0.012, 0.04 + Math.sin(u * Math.PI) * 0.05,
            random() < 0.08 ? pick(EDGE) : '#b7a9c9', 0.7 + random() * 0.7, 0.2 + random() * 0.18, false);
        }
      }
    }

    for (let i = 0; i <= 34; i++) {
      const u = i / 34;
      for (let j = 0; j <= 24; j++) {
        const v = j / 24;
        turnPage.push({
          u,
          y: (v - 0.5) * 1.34,
          z: 0.018 + Math.sin(u * Math.PI) * 0.03 + (random() - 0.5) * 0.006,
          color: random() < 0.14 ? pick(EDGE) : 'rgba(198,216,255,1)',
          size: 0.85 + random() * 0.9,
          alpha: 0.55 + random() * 0.32
        });
      }
    }

    for (let i = 0; i < 190; i++) {
      dust.push({
        x: (random() * 2 - 1) * 1.7,
        y: (random() * 2 - 1) * 1.1,
        z: (random() * 2 - 1) * 1.0,
        color: pick(DUST),
        size: 0.5 + random() * 1.1,
        alpha: 0.12 + random() * 0.24,
        phase: random() * TAU,
        speed: 0.08 + random() * 0.16
      });
    }
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    unit = W < 600 ? Math.max(138, W * 0.38) : Math.min(280, W * 0.25);
    cx = W * 0.5;
    cy = H * 0.515;
  }

  function project(x, y, z, ry, rx, rz) {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const y1 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const cosZ = Math.cos(rz);
    const sinZ = Math.sin(rz);
    const x2 = x1 * cosZ - y1 * sinZ;
    const y2 = x1 * sinZ + y1 * cosZ;
    const p = unit / (1 + z2 * 0.18);
    return { x: cx + x2 * p, y: cy + y2 * p, z: z2, s: p };
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function turnProgress(t) {
    const cycle = t % 10.5;
    if (cycle < 0.8) return 0;
    if (cycle > 3.5) return 0;
    return smooth(Math.min(1, (cycle - 0.8) / 2.7));
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 2.1);
    halo.addColorStop(0, 'rgba(113,82,255,.16)');
    halo.addColorStop(0.42, 'rgba(80,54,160,.07)');
    halo.addColorStop(1, 'rgba(8,7,11,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    const ease = 0.055;
    pointerX += (targetX - pointerX) * ease;
    pointerY += (targetY - pointerY) * ease;
    if (!drag.active) {
      drag.yaw *= 0.975;
      drag.pitch *= 0.975;
    }

    const ry = -0.24 + Math.sin(t * 0.24) * 0.07 + pointerX * 0.24 + drag.yaw;
    const rx = -0.49 + Math.sin(t * 0.35) * 0.018 + pointerY * 0.11 + drag.pitch;
    const rz = 0.012 * Math.sin(t * 0.17);
    const float = Math.sin(t * 0.62) * 0.025;

    const render = [];
    for (const p of points) {
      const q = project(p.x, p.y + float, p.z, ry, rx, rz);
      const depth = Math.max(0.4, Math.min(1, 0.88 + q.z * 0.1));
      const scale = Math.max(0.7, Math.min(1.2, q.s / 280));
      render.push({
        x: q.x,
        y: q.y,
        z: q.z,
        size: p.size * (0.72 + scale * 0.28) * (W < 600 ? 0.88 : 1),
        color: p.color,
        alpha: p.alpha * depth,
        glow: p.glow
      });
    }

    const turn = reduce ? 0 : turnProgress(t);
    if (turn > 0.004 && turn < 0.996) {
      const angle = turn * Math.PI;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const fade = Math.sin(Math.PI * turn);
      for (const p of turnPage) {
        const radius = 0.045 + p.u * 1.0;
        const curl = Math.sin(Math.PI * p.u) * 0.1 * fade;
        const x = radius * ca;
        const z = radius * sa + p.z + curl;
        const y = p.y + curl * 0.42;
        const q = project(x, y + float, z, ry, rx, rz);
        render.push({
          x: q.x,
          y: q.y,
          z: q.z,
          size: p.size * (0.72 + Math.max(0.7, Math.min(1.2, q.s / 280)) * 0.28) * (W < 600 ? 0.88 : 1),
          color: p.color,
          alpha: p.alpha * fade,
          glow: false
        });
      }
    }

    for (const p of dust) {
      const x = p.x + Math.sin(t * p.speed + p.phase) * 0.07;
      const y = p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 0.05;
      const q = project(x, y + float, p.z, ry, rx, rz);
      render.push({
        x: q.x,
        y: q.y,
        z: q.z,
        size: p.size * (0.72 + Math.max(0.7, Math.min(1.2, q.s / 280)) * 0.28),
        color: p.color,
        alpha: p.alpha * Math.max(0.65, Math.min(1, q.s / 300)),
        glow: false
      });
    }

    render.sort((a, b) => a.z - b.z);
    ctx.globalCompositeOperation = 'lighter';

    for (const p of render) {
      if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) continue;
      const r = Math.max(0.55, p.size);
      if (p.glow) {
        ctx.globalAlpha = Math.min(0.24, p.alpha * 0.24);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 3.2, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (r < 1.2) {
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    if (!visible || document.hidden) {
      running = false;
      return;
    }
    if (!last) last = now;
    const delta = Math.min(48, now - last);
    last = now;
    time += delta / 1000;
    draw(time);
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (reduce) {
      draw(0);
      return;
    }
    if (running) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function sleep() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  stage.addEventListener('pointermove', (event) => {
    const rect = stage.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));

    if (!drag.active) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.yaw = Math.max(-0.7, Math.min(0.7, drag.yaw + dx * 0.0045));
    drag.pitch = Math.max(-0.35, Math.min(0.35, drag.pitch + dy * 0.0028));
  });

  stage.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
  });

  stage.addEventListener('pointerdown', (event) => {
    drag.active = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
  });

  const endDrag = () => { drag.active = false; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  if (window.ResizeObserver) {
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduce || !running) draw(time);
    });
    resizeObserver.observe(stage);
  } else {
    window.addEventListener('resize', () => {
      resize();
      if (reduce || !running) draw(time);
    });
  }

  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
      else sleep();
    }, { threshold: 0.01 });
    observer.observe(section);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sleep();
    else if (visible) wake();
  });

  buildBook();
  resize();
  if (reduce) {
    draw(0);
  } else {
    wake();
  }
})();
