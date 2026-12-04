// Tomlabs : menu, en-tête, apparitions, formulaire de devis, chargement différé de la 3D.
(function () {
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(function () { requestAnimationFrame(function () { doc.classList.add('is-ready'); }); });

  // Menu plein écran (mobile)
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  if (btn && menu) {
    var setOpen = function (open) {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('.t').textContent = open ? 'Fermer' : 'Menu';
      menu.setAttribute('aria-hidden', String(!open));
      if ('inert' in menu) menu.inert = !open;
      if (open) { var f = menu.querySelector('a'); if (f) f.focus(); }
    };
    setOpen(false);
    btn.addEventListener('click', function () { setOpen(!document.body.classList.contains('menu-open')); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setOpen(false); btn.focus(); }
    });
  }

  // En-tête : fond après défilement
  var head = document.querySelector('.site-head');
  if (head) {
    var onScroll = function () { head.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Apparitions
  var items = document.querySelectorAll('.rv, .steps, .slide-l, .slide-r');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    items.forEach(function (el) { io.observe(el); });
  }

  // Apparition liée au défilement : --p suit la position de la section, lissée image par image
  var linked = document.querySelectorAll('.slide-l, .slide-r');
  if (!reduce && linked.length) {
    var items = Array.prototype.map.call(linked, function (el) { return { el: el, c: 0, t: 0 }; });
    var running = false;
    var measure = function () {
      var vh = window.innerHeight || 1;
      items.forEach(function (it) {
        var sec = it.el.closest('section') || it.el;
        var r = sec.getBoundingClientRect();
        // le bloc se révèle entre 90 % et 18 % de la hauteur de l'écran, puis reste affiché
        var p = (vh * 0.9 - r.top) / (vh * 0.72);
        var x = Math.max(0, Math.min(1, p));
        it.t = x * x * (3 - 2 * x); // courbe douce : départ et arrivée en douceur
      });
    };
    var frame = function () {
      var moving = false;
      items.forEach(function (it) {
        it.c += (it.t - it.c) * 0.06; // interpolation plus lente, sans à-coups
        if (Math.abs(it.t - it.c) > 0.002) moving = true; else it.c = it.t;
        it.el.style.setProperty('--p', it.c.toFixed(3));
      });
      if (moving) { requestAnimationFrame(frame); } else { running = false; }
    };
    var kick = function () { measure(); if (!running) { running = true; requestAnimationFrame(frame); } };
    measure();
    items.forEach(function (it) { it.c = it.t; it.el.style.setProperty('--p', it.t.toFixed(3)); });
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
  } else {
    linked.forEach(function (el) { el.style.setProperty('--p', '1'); });
  }

  // 3D : seulement s'il y a un emplacement, si le visiteur accepte les animations et si WebGL est disponible
  if (document.querySelector('.slot') && !reduce) {
    var gl = false;
    try { var c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
    if (gl) {
      var load = function () {
        var s = document.createElement('script');
        s.type = 'module'; s.src = '/assets/js/scene.js';
        document.body.appendChild(s);
      };
      if (document.readyState === 'complete') setTimeout(load, 120);
      else window.addEventListener('load', function () { setTimeout(load, 120); });
    }
  }

  // Formulaire de devis
  var form = document.querySelector('[data-quote]');
  if (form) {
    var done = document.querySelector('.done');
    var to = form.getAttribute('data-to');
    var showErr = function (field, msg) {
      var w = field.closest('.field'); w.classList.add('has-err');
      w.querySelector('.err').textContent = msg; field.setAttribute('aria-invalid', 'true');
    };
    var clearErr = function (field) {
      var w = field.closest('.field'); if (!w) return;
      w.classList.remove('has-err'); field.removeAttribute('aria-invalid');
    };
    form.querySelectorAll('input, textarea').forEach(function (f) { f.addEventListener('input', function () { clearErr(f); }); });

    // Pré-coche la prestation venue de la page Prestations
    var pre = new URLSearchParams(location.search).get('prestation');
    if (pre) { var box = form.querySelector('input[data-slug="' + pre.replace(/[^a-z-]/g, '') + '"]'); if (box) box.checked = true; }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.website && form.website.value) return;
      var name = form.nom, email = form.email, projet = form.projet, first = null;
      [name, email, projet].forEach(clearErr);
      if (!name.value.trim()) { showErr(name, 'Indiquez votre nom pour que je sache à qui répondre.'); first = first || name; }
      var ev = email.value.trim();
      if (!ev) { showErr(email, 'Indiquez votre email : c’est là que j’enverrai le devis.'); first = first || email; }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ev)) { showErr(email, 'Cette adresse semble incomplète, par exemple : nom@domaine.fr'); first = first || email; }
      if (projet.value.trim().length < 20) { showErr(projet, 'Décrivez votre projet en quelques phrases (20 caractères au moins).'); first = first || projet; }
      if (first) { first.focus(); return; }
      var services = Array.prototype.map.call(form.querySelectorAll('input[name="prestation"]:checked'), function (c) { return c.value; });
      var lines = [
        'Bonjour Tom,', '', 'Je souhaite recevoir un devis.', '',
        'Nom : ' + name.value.trim(),
        'Email : ' + ev,
        'Activité : ' + (form.activite.value.trim() || 'non précisée'),
        'Prestations : ' + (services.length ? services.join(', ') : 'à définir ensemble'),
        'Délai souhaité : ' + form.delai.value, '',
        'Mon projet :', projet.value.trim()
      ];
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Demande de devis – ' + name.value.trim()) + '&body=' + encodeURIComponent(lines.join('\n'));
      form.hidden = true;
      done.classList.add('is-shown');
      done.setAttribute('tabindex', '-1');
      done.focus();
    });
  }
})();
