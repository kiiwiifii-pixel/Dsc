/* ==========================================================================
   드리밍사회적협동조합 웹사이트 — script.js
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Initial scroll position ---------- */
  // 해시가 없는 주소로 들어오면(새로고침·재방문 포함) 브라우저의 이전 스크롤 복원을 막고
  // 항상 페이지 맨 위(첫 화면)에서 시작합니다.
  // #about·#board·#contact 처럼 해시가 붙은 링크는 기존처럼 해당 섹션으로 이동하며,
  // 게시판 글이 비동기로 그려져 위치가 밀리면 그 섹션에 다시 맞춰 줍니다.
  var initialHash = window.location.hash;

  function jumpTo(y) {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    root.style.scrollBehavior = prev;
  }

  function scrollToTop() {
    jumpTo(0);
  }

  var userMoved = false;
  function markUserMoved() { userMoved = true; }
  window.addEventListener('wheel', markUserMoved, { passive: true });
  window.addEventListener('touchstart', markUserMoved, { passive: true });
  window.addEventListener('keydown', markUserMoved);

  function alignToHash() {
    if (userMoved) return;
    var hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    var id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) { /* keep raw hash */ }
    var target = document.getElementById(id);
    if (!target) return;
    var pad = parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var y = target.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) - pad;
    jumpTo(Math.max(0, y));
  }

  if ('scrollRestoration' in history) {
    history.scrollRestoration = initialHash ? 'auto' : 'manual';
  }

  if (initialHash) {
    window.addEventListener('load', alignToHash);
  } else {
    scrollToTop();
    window.addEventListener('load', scrollToTop);
    window.addEventListener('pageshow', scrollToTop);
  }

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

  /* ---------- Board: data-driven posts (assets/data/posts.json) ---------- */
  var boardList = document.getElementById('boardList');
  var boardEmpty = document.getElementById('boardEmpty');
  var boardTabs = Array.prototype.slice.call(document.querySelectorAll('.board-tab'));
  var boardSearch = document.getElementById('boardSearch');
  var boardMore = document.getElementById('boardMore');
  var boardMoreNum = document.getElementById('boardMoreNum');
  var postModal = document.getElementById('postModal');

  var BOARD_PAGE = 5;
  var BOARD_LABEL = { notice: '공지사항', press: '언론보도' };
  var boardPosts = [];
  var boardState = { category: 'all', query: '', limit: BOARD_PAGE };
  var boardError = false;
  var boardLastFocus = null;

  function boardSafeUrl(url, absoluteOnly) {
    if (typeof url !== 'string') return '';
    var u = url.trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (absoluteOnly) return '';
    if (/^(javascript|data|vbscript):/i.test(u) || /^\/\//.test(u)) return '';
    return u;
  }

  function normalizePost(raw, i) {
    if (!raw || typeof raw !== 'object') return null;
    var title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) return null;

    var cat = raw.category === 'press' ? 'press' : 'notice';
    var body = [];
    if (Array.isArray(raw.body)) {
      raw.body.forEach(function (line) {
        if (typeof line === 'string' && line.trim()) body.push(line.trim());
      });
    } else if (typeof raw.body === 'string' && raw.body.trim()) {
      body = raw.body.split(/\n{2,}/).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    var images = [];
    if (Array.isArray(raw.images)) {
      raw.images.forEach(function (im) {
        if (!im || typeof im !== 'object') return;
        var src = boardSafeUrl(im.src, false);
        if (!src) return;
        images.push({
          src: src,
          alt: typeof im.alt === 'string' ? im.alt : '',
          caption: typeof im.caption === 'string' ? im.caption : ''
        });
      });
    }

    var link = null;
    if (raw.link && typeof raw.link === 'object') {
      var url = boardSafeUrl(raw.link.url, true);
      if (url) {
        link = {
          url: url,
          label: typeof raw.link.label === 'string' && raw.link.label.trim() ? raw.link.label.trim() : '원문 보기'
        };
      }
    }

    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : 'post-' + (i + 1),
      category: cat,
      categoryLabel: BOARD_LABEL[cat],
      title: title,
      date: typeof raw.date === 'string' ? raw.date.trim() : '',
      source: typeof raw.source === 'string' ? raw.source.trim() : '',
      summary: typeof raw.summary === 'string' ? raw.summary.trim() : '',
      body: body,
      images: images,
      link: link
    };
  }

  function sortPosts(posts) {
    return posts
      .map(function (p, i) { return { p: p, i: i }; })
      .sort(function (a, b) {
        var da = a.p.date || '';
        var db = b.p.date || '';
        if (da === db) return a.i - b.i;
        if (!da) return 1;
        if (!db) return -1;
        return da < db ? 1 : -1;
      })
      .map(function (x) { return x.p; });
  }

  function boardMatches(post) {
    if (boardState.category !== 'all' && post.category !== boardState.category) return false;
    var q = boardState.query.trim().toLowerCase();
    if (!q) return true;
    var hay = [post.title, post.summary, post.source, post.date].concat(post.body).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function setBoardCount(id, n) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(n);
  }

  function updateBoardCounts() {
    var counts = { all: boardPosts.length, notice: 0, press: 0 };
    boardPosts.forEach(function (p) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    setBoardCount('boardCountAll', counts.all);
    setBoardCount('boardCountNotice', counts.notice);
    setBoardCount('boardCountPress', counts.press);
  }

  function boardEmptyMessage() {
    var q = boardState.query.trim();
    if (q) {
      var inCat = boardPosts.filter(function (p) {
        return boardState.category === 'all' || p.category === boardState.category;
      });
      if (inCat.length) return '‘' + q + '’에 해당하는 게시글이 없습니다.';
    }
    if (boardError) return '게시글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
    if (boardState.category === 'press') return '등록된 언론보도가 없습니다.';
    if (boardState.category === 'notice') return '등록된 공지사항이 없습니다.';
    return '등록된 게시글이 없습니다.';
  }

  function buildBoardItem(post) {
    var li = document.createElement('li');
    li.className = 'board-item';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'post-card';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('data-post-id', post.id);

    var badge = document.createElement('span');
    badge.className = 'post-badge';
    badge.setAttribute('data-cat', post.category);
    badge.textContent = post.categoryLabel;

    var main = document.createElement('span');
    main.className = 'post-main';
    var title = document.createElement('span');
    title.className = 'post-title';
    title.textContent = post.title;
    main.appendChild(title);
    if (post.summary) {
      var summary = document.createElement('span');
      summary.className = 'post-summary';
      summary.textContent = post.summary;
      main.appendChild(summary);
    }

    var meta = document.createElement('span');
    meta.className = 'post-meta';
    if (post.date) {
      var time = document.createElement('time');
      time.className = 'post-date';
      time.setAttribute('datetime', post.date);
      time.textContent = post.date;
      meta.appendChild(time);
    }
    if (post.source) {
      var source = document.createElement('span');
      source.className = 'post-source';
      source.textContent = post.source;
      meta.appendChild(source);
    }

    var arrow = document.createElement('span');
    arrow.className = 'post-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';

    btn.appendChild(badge);
    btn.appendChild(main);
    btn.appendChild(meta);
    btn.appendChild(arrow);
    btn.addEventListener('click', function () { openPostModal(post, btn); });

    li.appendChild(btn);
    return li;
  }

  function renderBoard() {
    if (!boardList || !boardEmpty) return;
    var filtered = boardPosts.filter(boardMatches);
    var shown = filtered.slice(0, boardState.limit);

    boardList.textContent = '';
    shown.forEach(function (post) {
      boardList.appendChild(buildBoardItem(post));
    });

    if (filtered.length) {
      boardEmpty.hidden = true;
    } else {
      boardEmpty.textContent = boardEmptyMessage();
      boardEmpty.hidden = false;
    }

    if (boardMore) {
      var remaining = filtered.length - shown.length;
      boardMore.hidden = remaining <= 0;
      if (boardMoreNum) boardMoreNum.textContent = remaining > 0 ? '남은 글 ' + remaining : '';
    }
  }

  function openPostModal(post, trigger) {
    if (!postModal) return;
    var catEl = document.getElementById('postCat');
    var dateEl = document.getElementById('postDate');
    var srcEl = document.getElementById('postSource');
    var titleEl = document.getElementById('postTitle');
    var bodyEl = document.getElementById('postBody');
    var imagesEl = document.getElementById('postImages');
    var linkWrap = document.getElementById('postLinkWrap');
    var linkEl = document.getElementById('postLink');
    var linkLabel = document.getElementById('postLinkLabel');
    var linkHost = document.getElementById('postLinkHost');
    var scrollEl = document.getElementById('pmScroll');

    if (catEl) {
      catEl.textContent = post.categoryLabel;
      catEl.setAttribute('data-cat', post.category);
    }
    if (dateEl) {
      if (post.date) {
        dateEl.setAttribute('datetime', post.date);
        dateEl.textContent = post.date;
        dateEl.hidden = false;
      } else {
        dateEl.textContent = '';
        dateEl.hidden = true;
      }
    }
    if (srcEl) srcEl.textContent = post.source || '';
    if (titleEl) titleEl.textContent = post.title;

    if (bodyEl) {
      bodyEl.textContent = '';
      var paras = post.body.length ? post.body : (post.summary ? [post.summary] : []);
      paras.forEach(function (para) {
        var p = document.createElement('p');
        p.textContent = para;
        bodyEl.appendChild(p);
      });
    }

    if (imagesEl) {
      imagesEl.textContent = '';
      post.images.forEach(function (im) {
        var fig = document.createElement('figure');
        var img = document.createElement('img');
        img.src = im.src;
        img.alt = im.alt || post.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', function () { fig.hidden = true; });
        fig.appendChild(img);
        if (im.caption) {
          var cap = document.createElement('figcaption');
          cap.textContent = im.caption;
          fig.appendChild(cap);
        }
        imagesEl.appendChild(fig);
      });
    }

    if (linkWrap && linkEl) {
      if (post.link) {
        linkEl.href = post.link.url;
        if (linkLabel) linkLabel.textContent = post.link.label;
        var host = '';
        try { host = new URL(post.link.url).hostname.replace(/^www\./, ''); } catch (e) { host = ''; }
        if (linkHost) linkHost.textContent = host;
        linkWrap.hidden = false;
      } else {
        linkEl.removeAttribute('href');
        linkWrap.hidden = true;
      }
    }

    boardLastFocus = trigger || document.activeElement;
    postModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (scrollEl) scrollEl.scrollTop = 0;
    var closeBtn = postModal.querySelector('.pm-close');
    if (closeBtn) closeBtn.focus();
  }

  function closePostModal() {
    if (!postModal || postModal.hidden) return;
    postModal.hidden = true;
    document.body.style.overflow = '';
    if (boardLastFocus && typeof boardLastFocus.focus === 'function' && document.contains(boardLastFocus)) {
      boardLastFocus.focus();
    }
  }

  if (boardList) {
    boardTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        boardState.category = tab.getAttribute('data-board-filter') || 'all';
        boardState.limit = BOARD_PAGE;
        boardTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        renderBoard();
      });
    });

    if (boardSearch) {
      boardSearch.addEventListener('input', function () {
        boardState.query = boardSearch.value || '';
        boardState.limit = BOARD_PAGE;
        renderBoard();
      });
    }

    if (boardMore) {
      boardMore.addEventListener('click', function () {
        var filtered = boardPosts.filter(boardMatches);
        var prevLimit = boardState.limit;
        boardState.limit += BOARD_PAGE;
        renderBoard();
        if (!boardMore.hidden) { boardMore.focus(); return; }
        var firstNew = filtered[prevLimit];
        if (firstNew) {
          var cards = boardList.querySelectorAll('.post-card');
          for (var i = 0; i < cards.length; i++) {
            if (cards[i].getAttribute('data-post-id') === firstNew.id) { cards[i].focus(); return; }
          }
        }
      });
    }

    if (postModal) {
      Array.prototype.forEach.call(postModal.querySelectorAll('[data-pm-close]'), function (el) {
        el.addEventListener('click', closePostModal);
      });
      document.addEventListener('keydown', function (e) {
        if (postModal.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); closePostModal(); return; }
        if (e.key === 'Tab') {
          var focusables = Array.prototype.slice.call(postModal.querySelectorAll('button:not([disabled]), a[href]'));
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
    }

    fetch('assets/data/posts.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var raw = data && Array.isArray(data.posts) ? data.posts : (Array.isArray(data) ? data : []);
        boardPosts = sortPosts(raw.map(normalizePost).filter(Boolean));
        updateBoardCounts();
        renderBoard();
        alignToHash();
      })
      .catch(function (err) {
        boardError = true;
        updateBoardCounts();
        renderBoard();
        alignToHash();
        if (window.console && console.warn) console.warn('게시판 데이터를 불러오지 못했습니다.', err);
      });
  }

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
