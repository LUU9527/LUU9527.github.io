(function () {
  'use strict';

  const slug = document.body.dataset.project;
  const data = (window.PROJECTS || {})[slug];
  const root = document.getElementById('projectRoot');
  if (!data || !root) return;

  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const imageCount = data.reel
    ? data.reel.length
    : data.flow.reduce((n, block) => {
        return n + (block.type === 'carousel' ? block.images.length : 1);
      }, 0);

  const arrowLeft = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const arrowRight = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  function mediaBlock(block, index) {
    if (block.type === 'image') {
      return `<figure class="media-image"><img src="${esc(block.src)}" alt="${esc(block.alt || data.title)}" loading="eager" decoding="async"></figure>`;
    }

    const slides = block.images.map((image, i) => `
      <figure class="carousel-slide">
        <img src="${esc(image.src)}" alt="${esc(image.alt || data.title + ' 轮播图')}" loading="eager" decoding="async" draggable="false">
      </figure>`).join('');

    const dots = block.images.map((_, i) => `
      <button class="carousel-dot" type="button" data-goto="${i}" aria-label="第 ${i + 1} 张" ${i === 0 ? 'aria-current="true"' : ''}></button>`).join('');

    return `
      <section class="carousel" data-carousel aria-roledescription="carousel" aria-label="${esc(data.title)} 轮播图">
        <div class="carousel-track">${slides}</div>
        <button class="carousel-btn prev" type="button" data-prev aria-label="上一张">${arrowLeft}</button>
        <button class="carousel-btn next" type="button" data-next aria-label="下一张">${arrowRight}</button>
        <div class="carousel-foot">
          <div class="carousel-dots">${dots}</div>
          <div class="carousel-count"><span data-current>01</span> / ${String(block.images.length).padStart(2, '0')}</div>
        </div>
      </section>`;
  }

  const video = data.video ? `
    <figure class="media-video">
      <span class="media-video__label">PRODUCT FILM</span>
      <video controls playsinline preload="metadata" poster="${esc(data.poster || '')}" aria-label="${esc(data.title)} 产品视频">
        <source src="${esc(data.video)}" type="video/mp4">
      </video>
    </figure>` : '';

  const book = data.book ? `
    <section class="project-book" data-particle-book aria-label="${esc(data.title)} 3D 粒子书籍">
      <div class="project-book__meta">
        <span>[ ${esc(data.number)} / PRACTICE BOOK ]</span>
        <span>3D PARTICLE STUDY</span>
      </div>
      <div class="project-book__stage">
        <canvas class="project-book__canvas" aria-hidden="true"></canvas>
        <span class="project-book__hint">拖动旋转</span>
      </div>
      <div class="project-book__foot">
        <span>粒子构成 · 自动翻页</span>
        <span>REACT BITS / PARTICLE BOOK</span>
      </div>
    </section>` : '';

  function reelMarkup() {
    const frames = data.reel || [];
    const first = frames[0] || { index: '01' };
    const last = frames[frames.length - 1] || { index: '01' };
    const slides = frames.map((frame, i) => `
      <figure class="reel__slide" data-slide="${i}" aria-hidden="${i === 0 ? 'false' : 'true'}">
        <img src="${esc(frame.src)}" alt="${esc(frame.alt || data.title + ' ' + frame.index)}"
             loading="eager" decoding="async" draggable="false">
      </figure>`).join('');
    const titles = frames.map((frame) => `
      <span class="reel-title__item">${esc(frame.label)}</span>`).join('');
    const ticks = frames.map((frame, i) => `
      <button class="reel-tick" type="button" data-tick="${i}" aria-label="第 ${esc(frame.index)} 帧"></button>`).join('');

    return `
      <section class="reel" data-reel style="--frames:${frames.length}" aria-label="${esc(data.title)} 作品轮播">
        <div class="reel__sticky">
          <div class="reel__meta">
            <span>PROJECT ${esc(data.number)} / ${esc(data.category)} / ${esc(data.year)}</span>
            <span>${String(frames.length).padStart(2, '0')} FRAMES</span>
          </div>
          <div class="reel__title" aria-hidden="true">
            <div class="reel__title-track">${titles}</div>
          </div>
          <div class="reel__slides">${slides}</div>
          <div class="reel__caption">
            <div class="reel__caption-main">
              <span class="reel__eyebrow">${esc(data.reelEyebrow || 'PERSONAL PRACTICE')}</span>
              <span class="reel__caption-title">${esc(data.reelCaptionTitle || '产品视觉练习')}</span>
            </div>
            <span class="reel__count"><b data-reel-current>${esc(first.index)}</b><span>/ ${esc(last.index)}</span></span>
          </div>
          <div class="reel__badge" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <defs><path id="reelBadgePath" d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0"/></defs>
              <text><textPath href="#reelBadgePath">${esc(data.reelBadge || 'PERSONAL PRACTICE · SCROLL · PERSONAL PRACTICE · SCROLL · ')}</textPath></text>
            </svg>
            <span>↓</span>
          </div>
          <div class="reel__progress" aria-hidden="true">${ticks}</div>
          <div class="reel__hint">SCROLL TO BROWSE</div>
        </div>
      </section>`;
  }

  const projectEntries = Object.entries(window.PROJECTS || {});
  const mobileCards = projectEntries.map(([projectSlug, project], index) => {
    const offset = index - (projectEntries.length - 1) / 2;
    const current = projectSlug === slug ? ' is-current' : '';
    return `<a class="project-gallery__card${current}" href="/work/${esc(projectSlug)}" style="--i:${index};--ry:${(offset * -3.6).toFixed(2)}deg;--rz:${(offset * -1.5).toFixed(2)}deg;--ty:${(Math.abs(offset) * 10).toFixed(1)}px;--scale:${(1 - Math.abs(offset) * 0.018).toFixed(3)};--delay:${index * 45}ms" aria-label="查看项目：${esc(project.title)}">
      <span class="project-gallery__media"><img src="${esc(project.cover || project.poster || '')}" alt="${esc(project.title)} 首页封面" loading="lazy" decoding="async"></span>
      <span class="project-gallery__caption"><b>${esc(project.number)}</b><span>${esc(project.title)}</span></span>
    </a>`;
  }).join('');
  const mobileGalleryMarkup = `
    <div class="project-gallery project-gallery--mobile" aria-label="全部项目">
      <div class="project-gallery__viewport">
        <div class="project-gallery__track">${mobileCards}</div>
      </div>
      <div class="project-gallery__foot"><span>左右滑动</span><span>08 SELECTED WORKS</span></div>
    </div>`;

  const stripMarkup = `
    <section class="project-strip" data-project-strip aria-label="全部项目">
      <div class="project-strip__head">
        <span class="project-strip__eyebrow">ALL PROJECTS</span>
        <span class="project-strip__note">CLICK A COVER</span>
      </div>
      <div class="project-strip__frame">
        <iframe src="/?embed=strip" title="全部项目封面" loading="lazy" scrolling="no"></iframe>
      </div>
      <div class="project-strip__mobile">${mobileGalleryMarkup}</div>
    </section>`;
  const reelMode = data.layout === 'reel' && data.reel && data.reel.length > 0;
  root.innerHTML = reelMode ? reelMarkup() + stripMarkup : `
    <section class="project-hero">
      <div class="hero-inner">
        <div class="hero-top">
          <span class="project-meta">PROJECT ${esc(data.number)} / ${esc(data.category)} / ${esc(data.year)}</span>
        </div>
        <h1>${esc(data.title)}</h1>
        <div class="hero-bottom">
          <p class="hero-note">产品视觉与详情图集</p>
          <span class="hero-count">${String(imageCount).padStart(2, '0')} IMAGES${data.video ? ' · VIDEO' : ''}</span>
        </div>
      </div>
    </section>
    ${book}
    <section class="project-media" aria-label="${esc(data.title)} 详情图">
      ${video}
      ${data.flow.map(mediaBlock).join('')}
    </section>
    ${stripMarkup}`;

  if (reelMode) document.body.classList.add('reel-page');
  document.title = `${data.title} · Portfolio`;

  const header = document.getElementById('siteHeader');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const menu = document.getElementById('menuPanel');
  const menuBtn = document.getElementById('menuBtn');
  const closeBtn = document.getElementById('menuClose');

  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      if (closeBtn) closeBtn.focus();
    } else {
      menuBtn.focus();
    }
  }

  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setMenu(false));
  if (menu) menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu && !menu.hidden) setMenu(false);
  });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initReel() {
    const section = document.querySelector('[data-reel]');
    if (!section) return;
    const frames = data.reel || [];
    const slides = Array.from(section.querySelectorAll('.reel__slide'));
    const titleTrack = section.querySelector('.reel__title-track');
    const ticks = Array.from(section.querySelectorAll('[data-tick]'));
    const currentLabel = section.querySelector('[data-reel-current]');
    const max = frames.length - 1;
    if (!slides.length || max < 0) return;

    const clamp = (value, min, maxValue) => Math.min(maxValue, Math.max(min, value));
    let raf = 0;
    let settleTimer = 0;
    let snapLock = false;

    function render(active) {
      slides.forEach((slide, i) => {
        const delta = i - active;
        const distance = Math.abs(delta);
        const scale = 1 - Math.min(0.16, distance * 0.07);
        const blur = reduced ? 0 : Math.min(16, distance * 10);
        slide.style.transform = `translate3d(0,${delta * 52}vh,0) scale(${scale})`;
        slide.style.filter = blur ? `blur(${blur}px)` : 'none';
        slide.style.opacity = String(Math.max(0, 1 - distance * 0.6));
        slide.style.zIndex = String(100 - Math.round(distance * 60));
        slide.setAttribute('aria-hidden', String(distance > 0.6));
        slide.classList.toggle('is-active', distance < 0.5);
      });

      if (titleTrack) {
        titleTrack.style.transform = `translate3d(${-active * 94}vw,0,0)`;
      }

      const nearest = clamp(Math.round(active), 0, max);
      if (currentLabel) currentLabel.textContent = frames[nearest].index;
      ticks.forEach((tick, i) => {
        tick.setAttribute('aria-current', String(i === nearest));
      });
    }

    function update() {
      const top = section.getBoundingClientRect().top;
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = clamp(-top / scrollable, 0, 1);
      const active = reduced ? Math.round(progress * max) : progress * max;
      render(active);
    }

    function schedule() {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    }

    function snapToNearest() {
      if (snapLock) {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(snapToNearest, 180);
        return;
      }
      const top = section.getBoundingClientRect().top;
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const maxScroll = section.offsetTop + scrollable;
      if (window.scrollY < section.offsetTop - 1 || window.scrollY > maxScroll - 2) return;
      const progress = clamp(-top / scrollable, 0, 1);
      const nearest = clamp(Math.round(progress * max), 0, max);
      const target = section.offsetTop + (nearest / Math.max(1, max)) * scrollable;
      if (Math.abs(window.scrollY - target) < 2) return;
      snapLock = true;
      window.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
      window.setTimeout(() => { snapLock = false; }, 850);
    }

    function onReelScroll() {
      schedule();
      window.clearTimeout(settleTimer);
      if (Date.now() < wheelLock) return;
      settleTimer = window.setTimeout(snapToNearest, 150);
    }

    function goToSlide(index) {
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      window.scrollTo({
        top: section.offsetTop + (index / Math.max(1, max)) * scrollable,
        behavior: reduced ? 'auto' : 'smooth'
      });
    }

    let wheelLock = 0;
    section.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaY) < 4) return;
      const rect = section.getBoundingClientRect();
      if (rect.top > 1 || rect.bottom < window.innerHeight + 1) return;
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = clamp(-rect.top / scrollable, 0, 1);
      const current = Math.round(progress * max);
      const target = clamp(current + (event.deltaY > 0 ? 1 : -1), 0, max);
      if (target === current) return;
      event.preventDefault();
      if (Date.now() < wheelLock) return;
      wheelLock = Date.now() + 650;
      window.clearTimeout(settleTimer);
      goToSlide(target);
    }, { passive: false });

    ticks.forEach((tick) => {
      tick.addEventListener('click', () => {
        const index = Number(tick.dataset.tick);
        const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
        window.scrollTo({
          top: section.offsetTop + (index / Math.max(1, max)) * scrollable,
          behavior: 'smooth'
        });
      });
    });

    window.addEventListener('scroll', onReelScroll, { passive: true });
    window.addEventListener('resize', schedule);
    update();
  }

  function initStrip() {
    const frame = document.querySelector('[data-project-strip] iframe');
    if (!frame) return;
    const currentPath = location.pathname.replace(/\/+$/, '');
    let stopped = false;

    const check = () => {
      if (stopped) return;
      try {
        const path = frame.contentWindow.location.pathname.replace(/\/+$/, '');
        if (path.indexOf('/work/') === 0 && path !== currentPath) {
          stopped = true;
          window.location.assign(path);
        }
      } catch (error) {
        /* iframe still navigating */
      }
    };

    frame.addEventListener('load', () => {
      window.setTimeout(check, 120);
    });
    const timer = window.setInterval(check, 180);
    window.addEventListener('pagehide', () => {
      stopped = true;
      window.clearInterval(timer);
    });
  }

  function initMobileGallery() {
    const gallery = document.querySelector('.project-gallery--mobile');
    if (!gallery) return;
    gallery.classList.add('is-visible');
    const viewport = gallery.querySelector('.project-gallery__viewport');
    const current = gallery.querySelector('.project-gallery__card.is-current');
    if (viewport && current) {
      requestAnimationFrame(() => {
        if (viewport.scrollWidth > viewport.clientWidth + 2) {
          viewport.scrollLeft = current.offsetLeft - (viewport.clientWidth - current.offsetWidth) / 2;
        }
      });
    }
  }

  initStrip();
  initMobileGallery();
  if (reelMode) initReel();

  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('.carousel-track');
    const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
    const dots = Array.from(carousel.querySelectorAll('[data-goto]'));
    const current = carousel.querySelector('[data-current]');
    let index = 0;
    let timer = 0;
    let pointerStart = null;

    function go(nextIndex) {
      index = (nextIndex + slides.length) % slides.length;
      track.style.transform = `translate3d(-${index * 100}%,0,0)`;
      dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
      if (current) current.textContent = String(index + 1).padStart(2, '0');
    }

    function stop() {
      window.clearInterval(timer);
      timer = 0;
    }

    function start() {
      stop();
      if (reduced || slides.length < 2) return;
      timer = window.setInterval(() => go(index + 1), 4500);
    }

    const prev = carousel.querySelector('[data-prev]');
    const next = carousel.querySelector('[data-next]');
    if (prev) prev.addEventListener('click', () => { go(index - 1); start(); });
    if (next) next.addEventListener('click', () => { go(index + 1); start(); });
    dots.forEach((dot) => dot.addEventListener('click', () => { go(Number(dot.dataset.goto)); start(); }));

    carousel.addEventListener('pointerenter', stop);
    carousel.addEventListener('pointerleave', start);
    carousel.addEventListener('focusin', stop);
    carousel.addEventListener('focusout', start);

    carousel.addEventListener('pointerdown', (event) => {
      pointerStart = event.clientX;
    });
    carousel.addEventListener('pointerup', (event) => {
      if (pointerStart == null) return;
      const delta = event.clientX - pointerStart;
      pointerStart = null;
      if (Math.abs(delta) < 40) return;
      go(index + (delta < 0 ? 1 : -1));
      start();
    });

    if (slides.length < 2) {
      const controls = carousel.querySelectorAll('.carousel-btn, .carousel-dots');
      controls.forEach((el) => { el.style.display = 'none'; });
    }
    start();
  });
})();
