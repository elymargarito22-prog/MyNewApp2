// Footer year and the mobile menu.
(function () {
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('mobile-menu');
  if (!toggle || !menu) return;

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
  }

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); }
  });
  // Close the menu if the screen grows past the tablet layout (e.g. rotating a tablet).
  window.matchMedia('(min-width: 961px)').addEventListener('change', function (mq) {
    if (mq.matches) setOpen(false);
  });
})();

// Gallery filters and tap-to-enlarge photo viewer.
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.gallery__item'));
  if (!items.length) return;

  document.querySelectorAll('.filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      document.querySelectorAll('.filter').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      items.forEach(function (li) {
        li.hidden = f !== 'all' && li.dataset.category !== f;
      });
    });
  });

  var box = document.querySelector('.lightbox');
  if (!box || typeof box.showModal !== 'function') return;
  var img = box.querySelector('.lightbox__img');
  var cap = box.querySelector('.lightbox__caption');
  var prev = box.querySelector('.lightbox__prev');
  var next = box.querySelector('.lightbox__next');
  var current = 0;
  var opener = null;

  function visible() { return items.filter(function (li) { return !li.hidden; }); }

  function show(i) {
    var list = visible();
    current = (i + list.length) % list.length;
    var src = list[current].querySelector('img');
    img.src = src.currentSrc || src.src;
    img.alt = src.alt;
    cap.textContent = list[current].querySelector('.gallery__caption').textContent +
      ' (' + (current + 1) + ' of ' + list.length + ')';
    prev.hidden = next.hidden = list.length < 2;
  }

  items.forEach(function (li) {
    li.querySelector('.gallery__open').addEventListener('click', function (e) {
      opener = e.currentTarget;
      show(visible().indexOf(li));
      box.showModal();
    });
  });

  prev.addEventListener('click', function () { show(current - 1); });
  next.addEventListener('click', function () { show(current + 1); });
  box.querySelector('.lightbox__close').addEventListener('click', function () { box.close(); });
  // Click on the dark backdrop closes; clicks on the photo or buttons don't.
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('close', function () { if (opener) opener.focus(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  // Swipe left/right on phones.
  var startX = null;
  box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

// Estimated ship date on the request form, repeated on the thank-you page.
// Orders ship SHIP_MIN to SHIP_MAX business days (Mon to Fri) after the design is approved.
(function () {
  var SHIP_MIN = 5;
  var SHIP_MAX = 7;
  var KEY = 'curatedpress-ship-estimate';

  function addBusinessDays(from, days) {
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (days > 0) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) days--;
    }
    return d;
  }
  function fmt(d) {
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  // Thank-you page: show the estimate saved when the form was sent.
  var thanks = document.getElementById('thanks-ship');
  if (thanks) {
    var saved = null;
    try { saved = sessionStorage.getItem(KEY); } catch (e) {}
    if (saved) {
      thanks.innerHTML = 'Estimated ship date: <strong></strong><br>That’s ' + SHIP_MIN + '–' + SHIP_MAX +
        ' business days after you approve your design. We’ll confirm the exact date with you.';
      thanks.querySelector('strong').textContent = saved;
      thanks.hidden = false;
    }
    return;
  }

  var box = document.getElementById('ship-estimate');
  var field = document.getElementById('estimated-ship-date');
  var product = document.getElementById('product');
  var eventDate = document.getElementById('date');
  if (!box || !field || !product) return;

  function update() {
    if (!product.value) { box.hidden = true; field.value = ''; return; }
    var today = new Date();
    var early = addBusinessDays(today, SHIP_MIN);
    var late = addBusinessDays(today, SHIP_MAX);
    var range = fmt(early) + ' – ' + fmt(late);
    field.value = range + ' (if approved ' + fmt(today) + ')';

    box.innerHTML = 'Estimated ship date: <strong></strong> if your design is approved today. ' +
      'Orders ship ' + SHIP_MIN + '–' + SHIP_MAX + ' business days after you approve your design.';
    box.querySelector('strong').textContent = range;

    // Warn when the event is before the latest ship date plus a few days for delivery.
    if (eventDate && eventDate.value) {
      var p = eventDate.value.split('-');
      var ev = new Date(+p[0], +p[1] - 1, +p[2]);
      var cutoff = new Date(late.getFullYear(), late.getMonth(), late.getDate() + 3);
      if (ev < cutoff) {
        var warn = document.createElement('span');
        warn.className = 'ship-estimate__warn';
        warn.textContent = 'Your event is coming up soon. Send your request anyway and we’ll tell you honestly whether we can make it in time.';
        box.appendChild(warn);
      }
    }
    box.hidden = false;
  }

  product.addEventListener('change', update);
  if (eventDate) { eventDate.addEventListener('change', update); eventDate.addEventListener('input', update); }
  update();

  var form = box.closest('form');
  if (form) form.addEventListener('submit', function () {
    update();
    try { sessionStorage.setItem(KEY, field.value.replace(/ \(if approved.*\)$/, '')); } catch (e) {}
  });
})();

// Product links ("Design my cap", "Cups & mugs", ...) pre-select that product in the request form.
(function () {
  var select = document.getElementById('product');
  if (!select) return;
  document.querySelectorAll('[data-product]').forEach(function (a) {
    a.addEventListener('click', function () {
      select.value = a.dataset.product;
      select.dispatchEvent(new Event('change'));
    });
  });
})();
