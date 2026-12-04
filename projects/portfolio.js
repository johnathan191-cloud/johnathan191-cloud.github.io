/* Design portfolio page: top bar, chapter nav, reveal on scroll, before/after slider, lightbox. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* Top bar turns solid once the page scrolls. */
  var bar = document.getElementById('bar');
  function onScroll() { if (bar) bar.classList.toggle('solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Reveal blocks as they enter the viewport. */
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  /* Highlight the chapter in view. */
  var links = [].slice.call(document.querySelectorAll('.bar nav a'));
  if (hasIO && links.length) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = byId[e.target.id];
        if (!a) return;
        if (e.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('on'); l.removeAttribute('aria-current'); });
          a.classList.add('on'); a.setAttribute('aria-current', 'true');
        } else if (a.classList.contains('on')) {
          a.classList.remove('on'); a.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* Before/after slider: drag anywhere on the image, or use the keyboard on the range input. */
  [].slice.call(document.querySelectorAll('.compare')).forEach(function (c) {
    var input = c.querySelector('input');
    function set(v) {
      v = Math.max(0, Math.min(100, v));
      input.value = v;
      c.style.setProperty('--pos', v + '%');
    }
    function fromPointer(e) {
      var r = c.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }
    var dragging = false;
    c.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true;
      c.setPointerCapture(e.pointerId);
      fromPointer(e);
    });
    c.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e); });
    function stop() { dragging = false; }
    c.addEventListener('pointerup', stop);
    c.addEventListener('pointercancel', stop);
    input.addEventListener('input', function () { set(+input.value); });
    set(+input.value);
  });

  /* Lightbox, grouped by data-lightbox value. */
  var groups = {};
  var triggers = [].slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (!triggers.length) return;

  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Image viewer');
  lb.innerHTML =
    '<div class="lb-stage"><img alt=""></div>' +
    '<p class="lb-cap" aria-live="polite"></p>' +
    '<button class="x" type="button" aria-label="Close">×</button>' +
    '<button class="prev" type="button" aria-label="Previous image">←</button>' +
    '<button class="next" type="button" aria-label="Next image">→</button>';
  document.body.appendChild(lb);

  var stage = lb.querySelector('.lb-stage');
  var img = stage.querySelector('img');
  var cap = lb.querySelector('.lb-cap');
  var btnX = lb.querySelector('.x');
  var btnPrev = lb.querySelector('.prev');
  var btnNext = lb.querySelector('.next');
  var group = null, index = 0, opener = null;

  function captionFor(a) {
    var c = a.getAttribute('data-caption');
    if (c) return c;
    var fig = a.closest('figure');
    var fc = fig && fig.querySelector('figcaption');
    if (fc) return fc.textContent.replace(/\s+/g, ' ').trim();
    var im = a.querySelector('img');
    return im ? im.alt : '';
  }
  function show() {
    var list = groups[group];
    var a = list[index];
    var thumb = a.querySelector('img');
    stage.classList.remove('full');
    stage.scrollTop = 0; stage.scrollLeft = 0;
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    var text = captionFor(a);
    if (list.length > 1) text += '   ' + (index + 1) + ' / ' + list.length;
    cap.textContent = text;
    btnPrev.hidden = btnNext.hidden = list.length < 2;
  }
  function open(g, i, a) {
    group = g; index = i; opener = a;
    show();
    lb.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    btnX.focus();
  }
  function close() {
    lb.classList.remove('open');
    document.documentElement.style.overflow = '';
    img.removeAttribute('src');
    if (opener) opener.focus();
  }
  function step(d) {
    var n = groups[group].length;
    index = (index + d + n) % n;
    show();
  }

  triggers.forEach(function (a) {
    var g = a.getAttribute('data-lightbox');
    (groups[g] = groups[g] || []).push(a);
    a.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(g, groups[g].indexOf(a), a);
    });
  });

  btnX.addEventListener('click', close);
  btnPrev.addEventListener('click', function () { step(-1); });
  btnNext.addEventListener('click', function () { step(1); });
  /* Click the image to zoom in on the point clicked; click again to fit. */
  img.addEventListener('click', function (e) {
    e.stopPropagation();
    var r = img.getBoundingClientRect();
    var rx = (e.clientX - r.left) / r.width, ry = (e.clientY - r.top) / r.height;
    var zoom = !stage.classList.contains('full');
    stage.classList.toggle('full', zoom);
    if (zoom) {
      stage.scrollLeft = img.offsetLeft + rx * img.offsetWidth - stage.clientWidth / 2;
      stage.scrollTop = img.offsetTop + ry * img.offsetHeight - stage.clientHeight / 2;
    }
  });
  stage.addEventListener('click', function (e) { if (e.target === stage) close(); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === cap) close(); });

  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' && !btnNext.hidden) { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft' && !btnPrev.hidden) { e.preventDefault(); step(-1); }
    else if (e.key === 'Tab') {
      var f = [btnX, btnPrev, btnNext].filter(function (b) { return !b.hidden; });
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
})();
