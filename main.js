// Fundacja Społeczno-Oświatowa: menu, podświetlanie sekcji, tematy szkoleń, przejścia i formularz
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(.22, .7, .2, 1)';
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* Menu mobilne */
  var toggle = document.querySelector('.menu-toggle');
  var panel = document.getElementById('menu');

  function setOpen(open, returnFocus) {
    if (!toggle || !panel) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.classList.toggle('is-open', open);
    if (!open && returnFocus) toggle.focus();
  }

  if (toggle && panel) {
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true', false);
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false, false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, true);
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.site-header')) setOpen(false, false);
    });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) {
      if (m.matches) setOpen(false, false);
    });
  }

  /* Menu: podświetlenie sekcji, którą użytkownik aktualnie ogląda */
  var navLinks = {};
  each(document.querySelectorAll('.nav a:not(.btn)'), function (a) {
    var id = (a.getAttribute('href') || '').split('#')[1];
    if (id && document.getElementById(id)) navLinks[id] = a;
  });
  // Sekcje bez własnej pozycji w menu należą do „Oferty”
  var spyGroup = { finansowanie: 'oferta', tematy: 'oferta' };
  var spySections = Array.prototype.filter.call(document.querySelectorAll('main section[id]'), function (s) {
    return navLinks[spyGroup[s.id] || s.id];
  });
  if (spySections.length && 'IntersectionObserver' in window) {
    var inView = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { inView[en.target.id] = en.isIntersecting; });
      var current = null;
      spySections.forEach(function (s) { if (inView[s.id]) current = spyGroup[s.id] || s.id; });
      Object.keys(navLinks).forEach(function (id) {
        if (id === current) navLinks[id].setAttribute('aria-current', 'true');
        else navLinks[id].removeAttribute('aria-current');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    spySections.forEach(function (s) { spy.observe(s); });
  }

  /* Tematy szkoleń: płynne otwieranie i zamykanie, otwarta jedna kategoria naraz */
  var accItems = document.querySelectorAll('.acc details');

  function animateBody(d, from, to, done) {
    var body = d.querySelector('.acc-body');
    if (d._anim) { d._anim.cancel(); d._anim = null; }
    if (!body || reduceMotion.matches || !body.animate) { done(); return; }
    d._anim = body.animate(
      [{ height: from + 'px', opacity: from ? 1 : 0 }, { height: to + 'px', opacity: to ? 1 : 0 }],
      { duration: 280, easing: EASE }
    );
    d._anim.onfinish = function () { d._anim = null; done(); };
  }

  function closeItem(d) {
    if (!d.open || d.classList.contains('is-closing')) return;
    var body = d.querySelector('.acc-body');
    d.classList.add('is-closing');
    animateBody(d, body.offsetHeight, 0, function () {
      d.open = false;
      d.classList.remove('is-closing');
    });
  }

  function openItem(d) {
    d.classList.remove('is-closing');
    d.open = true;
    var body = d.querySelector('.acc-body');
    animateBody(d, 0, body.offsetHeight, function () {});
  }

  each(accItems, function (d) {
    d.querySelector('summary').addEventListener('click', function (e) {
      e.preventDefault();
      if (d.open && !d.classList.contains('is-closing')) {
        closeItem(d);
      } else {
        each(accItems, function (o) { if (o !== d) closeItem(o); });
        openItem(d);
      }
    });
  });

  /* Naturalne przejścia: sekcje pojawiają się łagodnie przy przewijaniu */
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    var targets = document.querySelectorAll('main .section > .wrap, main .contact > .wrap');
    document.documentElement.classList.add('reveal-on');
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          revealer.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    each(targets, function (t) {
      // Treść widoczna już przy wczytaniu strony nie jest ukrywana
      if (t.getBoundingClientRect().top < window.innerHeight) return;
      t.classList.add('reveal');
      revealer.observe(t);
    });
    window.addEventListener('beforeprint', function () {
      each(document.querySelectorAll('.reveal'), function (t) { t.classList.add('is-in'); });
    });
  }

  /* Formularz */
  var form = document.querySelector('form.form');
  if (!form) return;
  form.setAttribute('novalidate', '');

  // Przycisk „Zapytaj o możliwości finansowania” uzupełnia treść zapytania
  each(document.querySelectorAll('[data-prefill]'), function (a) {
    a.addEventListener('click', function () {
      var msg = form.querySelector('textarea');
      if (msg && !msg.value.trim()) msg.value = a.dataset.prefill;
    });
  });

  var fields = Array.prototype.slice.call(form.querySelectorAll('input[required], textarea[required]'));
  var alertBox = document.getElementById('form-alert');
  var btn = form.querySelector('button[type="submit"]');
  var btnLabel = btn && (btn.querySelector('.btn-label') || btn);

  function message(el) {
    if (el.validity.valueMissing || !el.value.trim()) return el.dataset.msg;
    if (el.validity.typeMismatch) return el.dataset.msgFormat || el.dataset.msg;
    return '';
  }

  function check(el) {
    var msg = message(el);
    var err = document.getElementById(el.getAttribute('aria-describedby'));
    if (msg) {
      el.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = msg; err.hidden = false; }
    } else {
      el.removeAttribute('aria-invalid');
      if (err) { err.textContent = ''; err.hidden = true; }
    }
    return !msg;
  }

  function alertText(n) {
    var d = n % 10, h = n % 100;
    var word = n === 1 ? 'pole' : (d >= 2 && d <= 4 && (h < 12 || h > 14)) ? 'pola' : 'pól';
    return 'Proszę poprawić ' + n + ' ' + word + ' oznaczone poniżej.';
  }

  function updateAlert() {
    if (!alertBox || alertBox.hidden) return;
    var bad = fields.filter(function (el) { return el.getAttribute('aria-invalid'); }).length;
    if (bad) alertBox.textContent = alertText(bad);
    else { alertBox.hidden = true; alertBox.textContent = ''; }
  }

  fields.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value) { check(el); updateAlert(); } });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) { check(el); updateAlert(); } });
  });

  form.addEventListener('submit', function (e) {
    var invalid = fields.filter(function (el) { return !check(el); });
    if (invalid.length) {
      e.preventDefault();
      if (alertBox) { alertBox.hidden = false; alertBox.textContent = alertText(invalid.length); }
      invalid[0].focus();
      return;
    }
    if (alertBox) alertBox.hidden = true;
    if (btn) { btn.disabled = true; btnLabel.textContent = 'Wysyłanie…'; }
  });

  // Po powrocie przyciskiem „wstecz” przywróć przycisk
  window.addEventListener('pageshow', function () {
    if (btn) { btn.disabled = false; btnLabel.textContent = 'Wyślij zapytanie'; }
  });
})();
