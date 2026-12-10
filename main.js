// Fundacja Społeczno-Oświatowa: menu mobilne, tematy szkoleń i walidacja formularza
(function () {
  'use strict';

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

  /* Tematy szkoleń: otwarta tylko jedna kategoria naraz (także w przeglądarkach bez obsługi details[name]) */
  var groups = document.querySelectorAll('details[name]');
  Array.prototype.forEach.call(groups, function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open || printing) return;
      Array.prototype.forEach.call(groups, function (o) {
        if (o !== d && o.open && o.getAttribute('name') === d.getAttribute('name')) o.open = false;
      });
    });
  });

  /* Wydruk: rozwiń wszystkie kategorie, potem przywróć stan */
  var printing = false, wasOpen = [];
  window.addEventListener('beforeprint', function () {
    printing = true;
    wasOpen = Array.prototype.map.call(groups, function (d) { return d.open; });
    Array.prototype.forEach.call(groups, function (d) { d.removeAttribute('name'); d.open = true; });
  });
  window.addEventListener('afterprint', function () {
    Array.prototype.forEach.call(groups, function (d, i) { d.open = wasOpen[i]; d.setAttribute('name', 'tematy'); });
    setTimeout(function () { printing = false; }, 0);
  });

  /* Formularz: komunikaty błędów przy polach */
  var form = document.querySelector('form.form');
  if (!form) return;
  form.setAttribute('novalidate', '');

  var fields = Array.prototype.slice.call(form.querySelectorAll('input[required], textarea[required]'));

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

  fields.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value) check(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) check(el); });
  });

  form.addEventListener('submit', function (e) {
    var firstInvalid = null;
    fields.forEach(function (el) {
      if (!check(el) && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) {
      e.preventDefault();
      firstInvalid.focus();
      return;
    }
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Wysyłanie…'; }
  });

  // Po powrocie przyciskiem „wstecz” przywróć przycisk
  window.addEventListener('pageshow', function () {
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = false; btn.textContent = 'Wyślij zapytanie'; }
  });
})();
