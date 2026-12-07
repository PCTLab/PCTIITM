/* PCFT Lab — small UI enhancements for the modern theme.
   Presentation only: reads existing page content, never changes it. */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Navbar: stronger shadow once the page scrolls ---------- */
    var nav = document.querySelector('.navbar');
    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (nav) nav.classList.toggle('is-scrolled', y > 10);
      if (toTop) toTop.classList.toggle('is-visible', y > 600);
    }

    /* ---------- Back-to-top button ---------- */
    var toTop = document.createElement('button');
    toTop.type = 'button';
    toTop.className = 'pcft-totop';
    toTop.setAttribute('aria-label', 'Back to top');
    toTop.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(toTop);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Home: Latest Updates — pages of 4 with dots ----------
       Each card is as tall as its own text; the box eases to each page's height. */
    var feed = document.querySelector('.acheivement_slider');
    if (feed && !feed.classList.contains('slick-initialized')) {
      var items = Array.prototype.filter.call(feed.children, function (el) {
        return el.classList.contains('item');
      });
      var PER = 4;
      var pages = Math.ceil(items.length / PER);
      var page = 0;
      var timer = null;
      var hovering = false;
      feed.classList.add('pcft-pager');

      var dotsWrap = document.createElement('div');
      dotsWrap.className = 'pcft-dots';
      dotsWrap.setAttribute('role', 'group');
      dotsWrap.setAttribute('aria-label', 'Latest updates pages');
      var dots = [];
      for (var p = 0; p < pages; p++) {
        var d = document.createElement('button');
        d.type = 'button';
        d.setAttribute('aria-label', 'Show updates ' + (p * PER + 1) + ' to ' + Math.min((p + 1) * PER, items.length));
        d.addEventListener('click', (function (n) {
          return function () { go(n, true); restart(); };
        })(p));
        dotsWrap.appendChild(d);
        dots.push(d);
      }
      feed.parentNode.insertBefore(dotsWrap, feed.nextSibling);

      var go = function (n, animate) {
        page = (n + pages) % pages;
        var startH = feed.offsetHeight;
        items.forEach(function (it, i) {
          var on = Math.floor(i / PER) === page;
          it.hidden = !on;
          it.classList.remove('pcft-in');
          if (on && animate && !reduceMotion) {
            void it.offsetWidth; /* restart the fade-in animation */
            it.classList.add('pcft-in');
          }
        });
        dots.forEach(function (dot, i) {
          dot.classList.toggle('is-active', i === page);
          dot.setAttribute('aria-current', i === page ? 'true' : 'false');
        });
        if (animate && !reduceMotion) {
          var endH = feed.offsetHeight;
          if (endH !== startH) {
            feed.style.height = startH + 'px';
            void feed.offsetHeight;
            feed.style.height = endH + 'px';
            setTimeout(function () { feed.style.height = ''; }, 420);
          }
        }
      };
      var restart = function () {
        if (timer) clearInterval(timer);
        timer = setInterval(function () {
          if (!hovering && !document.hidden) go(page + 1, true);
        }, 5000);
      };
      [feed, dotsWrap].forEach(function (el) {
        el.addEventListener('mouseenter', function () { hovering = true; });
        el.addEventListener('mouseleave', function () { hovering = false; });
        el.addEventListener('focusin', function () { hovering = true; });
        el.addEventListener('focusout', function () { hovering = false; });
      });

      go(0, false);
      restart();
    }

    /* ---------- Gallery: hover captions, prev/next, keyboard, click-outside ---------- */
    var modal = document.getElementById('imgmodal');
    var links = Array.prototype.slice.call(document.querySelectorAll('a[onclick^="showmodal"]'));
    if (modal && links.length && typeof window.showmodal === 'function') {
      var items = links.map(function (a) {
        var m = /showmodal\(\s*'([^']*)'\s*,\s*'([\s\S]*)'\s*\)/.exec(a.getAttribute('onclick') || '');
        return m ? { a: a, id: m[1], caption: m[2] } : null;
      }).filter(Boolean);

      var current = -1;

      items.forEach(function (it, i) {
        it.a.classList.add('pcft-gallery-item');
        if (it.caption) {
          var cap = document.createElement('span');
          cap.className = 'pcft-gallery-cap';
          cap.innerHTML = it.caption;
          it.a.appendChild(cap);
        }
        it.a.addEventListener('click', function () { current = i; }, true);
      });

      function show(i) {
        current = (i + items.length) % items.length;
        window.showmodal(items[current].id, items[current].caption);
      }
      function close() {
        if (typeof window.closemodal === 'function') window.closemodal();
        else modal.style.display = 'none';
      }
      function isOpen() { return modal.style.display === 'block'; }

      function makeBtn(cls, label, path, fn) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pcft-nav ' + cls;
        b.setAttribute('aria-label', label);
        b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="' + path + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        modal.appendChild(b);
      }
      makeBtn('pcft-prev', 'Previous photo', 'M15 5l-7 7 7 7', function () { show(current - 1); });
      makeBtn('pcft-next', 'Next photo', 'M9 5l7 7-7 7', function () { show(current + 1); });

      modal.addEventListener('click', function (e) {
        if (e.target === modal) close();
      });
      document.addEventListener('keydown', function (e) {
        if (!isOpen()) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') show(current - 1);
        else if (e.key === 'ArrowRight') show(current + 1);
      });
      links.forEach(function (a) {
        a.addEventListener('click', function (e) { e.preventDefault(); });
      });
    }
  });
})();
