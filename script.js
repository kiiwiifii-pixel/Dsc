/* ==========================================================================
   드리밍사회적협동조합 웹사이트 — script.js
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header state ---------- */
  var header = document.getElementById('siteHeader');
  var toTop = document.getElementById('toTop');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Mobile navigation ---------- */
  var nav = document.getElementById('primaryNav');
  var navToggle = document.getElementById('navToggle');

  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '메뉴 열기');
    document.body.classList.remove('nav-open');
  }

  if (nav && navToggle) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      document.body.classList.toggle('nav-open', open);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeNav();
    });
  }

  /* ---------- Active section in navigation ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav ul a'));
  var sections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute('href'));
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = '#' + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    Array.prototype.forEach.call(revealEls, function (el) { revealObserver.observe(el); });
  }

  /* ---------- Gallery: filter ---------- */
  var grid = document.getElementById('galleryGrid');
  var items = grid ? Array.prototype.slice.call(grid.querySelectorAll('.g-item')) : [];
  var filters = Array.prototype.slice.call(document.querySelectorAll('.filter'));
  var emptyMsg = document.querySelector('.gallery-empty');

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter');
      filters.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      var shown = 0;
      items.forEach(function (item) {
        var match = filter === 'all' || item.getAttribute('data-cat') === filter;
        item.classList.toggle('is-hidden', !match);
        if (match) shown++;
      });
      if (emptyMsg) emptyMsg.hidden = shown > 0;
    });
  });

  /* ---------- Gallery: lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (!grid || !lb) return;

  var lbImage = document.getElementById('lbImage');
  var lbTitle = document.getElementById('lbTitle');
  var lbDate = document.getElementById('lbDate');
  var lbCat = document.getElementById('lbCat');
  var lbCount = document.getElementById('lbCount');
  var lbPanel = lb.querySelector('.lb-panel');
  var btnPrev = lb.querySelector('.lb-prev');
  var btnNext = lb.querySelector('.lb-next');
  var lastFocus = null;
  var visibleItems = [];
  var index = 0;

  // 폭을 사진 비율에 맞춰 조정해 좌우 여백(레터박스)을 없앱니다.
  function fitPanel() {
    if (!lbImage.naturalWidth) return;
    var ratio = lbImage.naturalWidth / lbImage.naturalHeight;
    var maxW = Math.min(window.innerWidth * 0.92, 1040);
    var maxH = window.innerHeight * (window.innerWidth < 700 ? 0.6 : 0.76);
    lbPanel.style.width = Math.round(Math.min(maxW, maxH * ratio)) + 'px';
  }

  lbImage.addEventListener('load', fitPanel);
  window.addEventListener('resize', function () { if (!lb.hidden) fitPanel(); });

  function refreshVisible() {
    visibleItems = items.filter(function (item) {
      return !item.classList.contains('is-hidden');
    });
  }

  function render(i) {
    if (!visibleItems.length) return;
    index = (i + visibleItems.length) % visibleItems.length;
    var item = visibleItems[index];
    var img = item.querySelector('img');

    lbImage.src = item.getAttribute('data-full');
    lbImage.alt = item.getAttribute('data-alt') || '';
    if (lbImage.complete && lbImage.naturalWidth) fitPanel();
    lbTitle.textContent = item.getAttribute('data-title') || '';
    lbDate.textContent = item.getAttribute('data-date') || '';
    lbCat.textContent = item.getAttribute('data-cat-label') || '';
    lbCount.textContent = (index + 1) + ' / ' + visibleItems.length;

    var multi = visibleItems.length > 1;
    btnPrev.disabled = !multi;
    btnNext.disabled = !multi;

    // Preload neighbours
    if (multi) {
      [visibleItems[(index + 1) % visibleItems.length], visibleItems[(index - 1 + visibleItems.length) % visibleItems.length]]
        .forEach(function (it) {
          var pre = new Image();
          pre.src = it.getAttribute('data-full');
        });
    }
    void img;
  }

  function openLightbox(item) {
    refreshVisible();
    var i = visibleItems.indexOf(item);
    if (i < 0) i = 0;
    lastFocus = document.activeElement;
    render(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }

  function closeLightbox() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  items.forEach(function (item) {
    var btn = item.querySelector('.g-btn');
    if (!btn) return;
    btn.addEventListener('click', function () { openLightbox(item); });
  });

  Array.prototype.forEach.call(lb.querySelectorAll('[data-close]'), function (el) {
    el.addEventListener('click', closeLightbox);
  });

  btnPrev.addEventListener('click', function () { render(index - 1); });
  btnNext.addEventListener('click', function () { render(index + 1); });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') { closeLightbox(); return; }
    if (e.key === 'ArrowLeft') { render(index - 1); }
    if (e.key === 'ArrowRight') { render(index + 1); }
    if (e.key === 'Tab') {
      // keep focus inside the dialog
      var focusables = lb.querySelectorAll('button:not([disabled])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  // swipe on touch devices
  var touchX = 0;
  var touchY = 0;
  lb.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (e.changedTouches.length !== 1) return;
    var dx = e.changedTouches[0].clientX - touchX;
    var dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      render(dx < 0 ? index + 1 : index - 1);
    }
  }, { passive: true });
})();
