(function () {
  'use strict';
  var P = window.PRICES || {};
  var body = document.body;
  var city = body.dataset.city;
  var cityName = body.dataset.cityName;

  function rub(n) { return Math.round(n).toLocaleString('ru-RU') + ' ₽'; }
  function goal(name, params) { try { if (window.ym && window.METRIKA_ID) ym(window.METRIKA_ID, 'reachGoal', name, params); } catch (e) {} }

  // ---- запоминаем город ----
  try {
    if (city) localStorage.setItem('city', city);
    document.querySelectorAll('[data-city-pick]').forEach(function (a) {
      a.addEventListener('click', function () { localStorage.setItem('city', a.dataset.cityPick); });
    });
  } catch (e) {}

  // ---- UTM-метки и источник: сохраняем с первого входа ----
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];
  try {
    var q = new URLSearchParams(location.search);
    if (UTM_KEYS.some(function (k) { return q.has(k); })) {
      var u = {}; UTM_KEYS.forEach(function (k) { if (q.has(k)) u[k] = q.get(k); });
      sessionStorage.setItem('utm', JSON.stringify(u));
    }
    if (!sessionStorage.getItem('landing')) sessionStorage.setItem('landing', location.href);
    if (!sessionStorage.getItem('referrer') && document.referrer) sessionStorage.setItem('referrer', document.referrer);
  } catch (e) {}

  // ---- цели по кликам на контакты ----
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-goal]');
    if (a) goal(a.dataset.goal);
  });

  // ---- мобильное меню ----
  var burger = document.querySelector('.burger');
  var mnav = document.getElementById('mnav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = mnav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open);
      document.documentElement.style.overflow = open ? 'hidden' : '';
    });
    mnav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; }
    });
  }

  // ---- окна (заявка, видео): fade + scale 95→100%, Esc и клик по фону закрывают ----
  var lastFocus = null;
  function openModal(m) {
    if (!m) return;
    lastFocus = document.activeElement;
    m.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    var f = m.querySelector('input[type=tel], input:not([type=hidden]):not(.form__hp), video, button');
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function closeModal(m) {
    if (!m || !m.classList.contains('is-open')) return;
    m.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    var v = m.querySelector('video'); if (v) v.pause();
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  var leadModal = document.getElementById('lead-modal');
  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-open-lead]');
    if (opener && leadModal) {
      e.preventDefault();
      var form = leadModal.querySelector('.js-lead');
      if (form) form.dataset.service = 'Заявка: ' + (opener.dataset.openLead || 'кнопка');
      if (mnav && mnav.classList.contains('is-open')) burger.click();
      openModal(leadModal);
      goal('open_lead', { from: opener.dataset.openLead });
      return;
    }
    var v = e.target.closest('[data-open-video]');
    if (v) { openModal(document.getElementById('video-modal')); return; }
    if (e.target.closest('[data-close]')) closeModal(e.target.closest('.modal'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('.modal.is-open').forEach(closeModal);
  });

  // ---- выбор города: закрываем выпадашку по клику мимо ----
  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.city[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
  });

  // ---- тень у шапки при прокрутке ----
  var header = document.querySelector('.header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ---- появление блоков при прокрутке (порог 0.2, задержка до 8 элементов) ----
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) {
      var i = +getComputedStyle(el).getPropertyValue('--i') || 0;
      if (i > 7) el.style.setProperty('--i', 7);
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // ---- вкладки ----
  document.querySelectorAll('[role=tablist]').forEach(function (list) {
    var tabs = list.querySelectorAll('[role=tab]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on);
          document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        });
      });
    });
  });

  // ---- маска телефона ----
  function maskPhone(input) {
    input.addEventListener('input', function () {
      var d = input.value.replace(/\D/g, '');
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      var r = '+7';
      if (d.length > 1) r += ' (' + d.slice(1, 4);
      if (d.length >= 4) r += ')';
      if (d.length > 4) r += ' ' + d.slice(4, 7);
      if (d.length > 7) r += '-' + d.slice(7, 9);
      if (d.length > 9) r += '-' + d.slice(9, 11);
      input.value = r;
    });
    input.addEventListener('focus', function () { if (!input.value) input.value = '+7 ('; });
    input.addEventListener('blur', function () { if (input.value.replace(/\D/g, '').length <= 1) input.value = ''; });
  }
  document.querySelectorAll('input[type=tel]').forEach(maskPhone);
  function phoneOk(v) { return v.replace(/\D/g, '').length === 11; }

  // ---- отправка заявки ----
  function sendLead(form, data, statusEl) {
    var phone = data.get('phone') || '';
    if (!phoneOk(phone)) {
      statusEl.className = 'form__status is-err';
      statusEl.textContent = 'Введите номер телефона полностью.';
      var inp = form.querySelector('input[type=tel]');
      if (inp) { inp.classList.remove('is-invalid'); void inp.offsetWidth; inp.classList.add('is-invalid'); inp.focus(); }
      return;
    }
    data.append('city', cityName || '');
    data.append('page', location.href);
    data.append('title', document.title);
    try {
      var utm = JSON.parse(sessionStorage.getItem('utm') || '{}');
      Object.keys(utm).forEach(function (k) { data.append(k, utm[k]); });
      data.append('landing', sessionStorage.getItem('landing') || '');
      data.append('referrer', sessionStorage.getItem('referrer') || '');
    } catch (e) {}
    var inv = form.querySelector('.is-invalid'); if (inv) inv.classList.remove('is-invalid');
    var btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    statusEl.className = 'form__status';
    fetch((document.documentElement.getAttribute('data-base') || '') + '/lead.php', { method: 'POST', body: data })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.error || 'fail');
        form.classList.add('is-sent');
        statusEl.className = 'form__status is-ok';
        statusEl.textContent = 'Спасибо! Заявка принята — скоро перезвоним и рассчитаем стоимость.';
        goal('lead', { service: data.get('service') });
      })
      .catch(function () {
        statusEl.className = 'form__status is-err';
        statusEl.innerHTML = 'Не получилось отправить. Позвоните нам: <a href="tel:+79068588181">+7 (906) 858-81-81</a>';
      })
      .finally(function () { btn.disabled = false; });
  }

  document.querySelectorAll('.js-lead').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      data.append('service', form.dataset.service || '');
      sendLead(form, data, form.querySelector('.form__status'));
    });
  });

  // ---- калькулятор ----
  function tierFor(object, area) {
    var tiers = object === 'house' ? P.houseTiers : P.flatTiers;
    for (var i = 0; i < tiers.length; i++) if (area <= tiers[i].max) return tiers[i];
    var m = object === 'house' ? P.housePerM2 : P.flatPerM2;
    return { label: m.label, support: m.support * area, general: m.general * area, premium: m.premium * area, perM2: true };
  }
  function packagePrice(tier, pkg) {
    var full = 0;
    Object.keys(pkg.visits).forEach(function (t) { full += tier[t] * pkg.visits[t]; });
    var price = Math.floor(full * (1 - P.discount / 100) / 100) * 100;
    return { full: full, price: price, save: full - price };
  }
  var TYPE_NAMES = { support: 'Поддерживающая уборка', general: 'Генеральная уборка', premium: 'Генеральная Premium', afterRepair: 'Уборка после ремонта', windows: 'Мытьё окон' };
  var VISIT_NAMES = { support: 'поддерживающ', general: 'генеральн' };
  function visitsText(v) {
    return Object.keys(v).map(function (t) {
      var n = v[t], w = VISIT_NAMES[t];
      return n + ' ' + w + (n === 1 ? 'ая' : 'ие');
    }).join(' + ');
  }

  document.querySelectorAll('.js-calc').forEach(function (form) {
    var areaInput = form.querySelector('[name=area]');
    var areaOut = form.querySelector('[data-area-out]');
    var modesEl = form.querySelector('[data-modes]');
    var freqGroup = form.querySelector('[data-freq]');
    var areaGroup = form.querySelector('[data-area]');
    var winGroup = form.querySelector('[data-windows]');
    var out = {
      title: form.querySelector('[data-sum-title]'), old: form.querySelector('[data-sum-old]'), total: form.querySelector('[data-sum-total]'),
      save: form.querySelector('[data-sum-save]'), lines: form.querySelector('[data-sum-lines]'),
    };
    var state = { mode: 'once', qty: {} };
    var lastSummary = '';

    // счётчики доп. услуг и окон
    form.querySelectorAll('.extra').forEach(function (row) {
      var id = row.dataset.extra || row.dataset.window;
      var o = row.querySelector('output');
      var dec = row.querySelector('[data-dec]');
      state.qty[id] = 0;
      function set(n) { state.qty[id] = Math.max(0, Math.min(99, n)); o.textContent = state.qty[id]; dec.disabled = !state.qty[id]; row.classList.toggle('is-on', !!state.qty[id]); calc(); }
      row.querySelector('[data-inc]').addEventListener('click', function () { set(state.qty[id] + 1); });
      dec.addEventListener('click', function () { set(state.qty[id] - 1); });
    });
    var moreBtn = form.querySelector('[data-more-btn]');
    if (moreBtn) moreBtn.addEventListener('click', function () {
      form.querySelectorAll('[data-more]').forEach(function (r) { r.hidden = false; });
      moreBtn.remove();
    });

    function val(name) { var el = form.querySelector('[name=' + name + ']:checked'); return el ? el.value : null; }

    function renderModes(tier, type) {
      var once = tier[type];
      var html = '<input type="radio" name="mode" id="m-once-' + uid + '" value="once"' + (state.mode === 'once' ? ' checked' : '') + '>' +
        '<label class="mode-card" for="m-once-' + uid + '"><b>Один раз</b><small>' + TYPE_NAMES[type] + '</small><span class="mode-card__price">' + rub(once) + '</span></label>';
      P.packages.forEach(function (p) {
        var r = packagePrice(tier, p);
        var id = 'm-' + p.id + '-' + uid;
        html += '<input type="radio" name="mode" id="' + id + '" value="' + p.id + '"' + (state.mode === p.id ? ' checked' : '') + '>' +
          '<label class="mode-card" for="' + id + '">' + (p.popular ? '<span class="mode-card__pop">Хит</span>' : '') +
          '<b>Пакет «' + p.name + '»</b><small>' + visitsText(p.visits) + ' в месяц</small>' +
          '<span class="mode-card__price">' + rub(r.price) + '/мес</span><span class="mode-card__save">−' + rub(r.save) + '</span></label>';
      });
      modesEl.innerHTML = html;
    }
    var uid = Math.random().toString(36).slice(2, 7);

    modesEl.addEventListener('change', function (e) { if (e.target.name === 'mode') { state.mode = e.target.value; calc(true); } });

    function calc(keepModes) {
      var object = val('object');
      var type = val('type');
      var area = +areaInput.value;
      areaOut.textContent = area + ' м²';
      var tier = tierFor(object, area);
      var hasFreq = type === 'support' || type === 'general';
      freqGroup.hidden = !hasFreq;
      areaGroup.hidden = type === 'windows';
      winGroup.hidden = false;
      if (!hasFreq) state.mode = 'once';
      if (hasFreq && !keepModes) renderModes(tier, type);

      var lines = [], base = 0, title = TYPE_NAMES[type], oldTotal = 0, saveText = '';
      if (type === 'windows') {
        base = 0;
      } else if (type === 'afterRepair') {
        base = P.afterRepair[object] * area;
        lines.push(['Уборка после ремонта, ' + area + ' м² × ' + P.afterRepair[object] + ' ₽', rub(base)]);
      } else if (state.mode !== 'once') {
        var pkg = P.packages.filter(function (p) { return p.id === state.mode; })[0];
        var r = packagePrice(tier, pkg);
        base = r.price; oldTotal = r.full;
        title = 'Пакет «' + pkg.name + '» на месяц';
        lines.push([visitsText(pkg.visits) + ', ' + area + ' м²', rub(r.price)]);
        saveText = 'По отдельности ' + rub(r.full) + ' — в пакете <b>дешевле на ' + rub(r.save) + ' (' + P.discount + '%)</b>';
      } else {
        base = tier[type];
        lines.push([TYPE_NAMES[type] + ', ' + area + ' м²', rub(base)]);
        if (hasFreq) {
          var best = P.packages.filter(function (p) { return p.popular; })[0] || P.packages[0];
          var bp = packagePrice(tier, best);
          var perVisit = bp.price / Object.keys(best.visits).reduce(function (s, k) { return s + best.visits[k]; }, 0);
          saveText = 'Регулярно выгоднее: в пакете «' + best.name + '» уборка в среднем <b>' + rub(perVisit) + '</b>, экономия ' + rub(bp.save) + ' в месяц';
        }
      }
      var add = 0;
      P.windows.concat(P.extras).forEach(function (x) {
        var n = state.qty[x.id];
        if (n) { add += n * x.price; lines.push([x.name + (n > 1 ? ' × ' + n : ''), rub(n * x.price)]); }
      });
      var total = base + add;
      out.title.textContent = title;
      out.old.textContent = oldTotal ? rub(oldTotal + add) : '';
      var from = (type === 'afterRepair' || P.windows.concat(P.extras).some(function (x) { return x.from && state.qty[x.id]; })) ? '<small>от </small>' : '';
      out.total.innerHTML = total ? from + rub(total) + (state.mode !== 'once' ? '<small> / мес</small>' : '') : '<small>Выберите окна или услуги</small>';
      out.save.hidden = !saveText;
      out.save.innerHTML = saveText;
      out.lines.innerHTML = lines.map(function (l) { return '<li><span>' + l[0] + '</span><span>' + l[1] + '</span></li>'; }).join('');
      lastSummary = title + ' | ' + (object === 'house' ? 'Дом' : 'Квартира') + (type !== 'windows' ? ', ' + area + ' м²' : '') + ' | ' +
        lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('; ') + ' | Итого: ' + (total ? rub(total) : '—');
    }

    form.addEventListener('change', function (e) {
      if (e.target.name === 'object') {
        areaInput.value = e.target.value === 'house' ? 110 : 40;
      }
      if (e.target.name === 'type' || e.target.name === 'object') { if (e.target.name === 'type') state.mode = 'once'; calc(); }
    });
    areaInput.addEventListener('input', function () { calc(); });

    // кнопки «Выбрать» на карточках пакетов
    document.querySelectorAll('[data-pick-package]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = P.packages.filter(function (x) { return x.id === btn.dataset.pickPackage; })[0];
        var t = p && p.visits.general && !p.visits.support ? 'general' : 'support';
        var radio = form.querySelector('[name=type][value=' + t + ']');
        if (radio) radio.checked = true;
        state.mode = btn.dataset.pickPackage;
        calc();
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData();
      data.append('phone', form.querySelector('[name=phone]').value);
      data.append('website', form.querySelector('[name=website]').value);
      data.append('service', form.dataset.service || 'Калькулятор');
      data.append('calc', lastSummary);
      sendLead(form, data, form.querySelector('.form__status'));
    });

    calc();
  });

  // ---- до/после: ползунок ----
  document.querySelectorAll('.js-ba').forEach(function (box) {
    var r = box.querySelector('.ba__range');
    if (!r) return;
    r.addEventListener('input', function () { box.style.setProperty('--pos', r.value + '%'); });
  });

  // ---- до/после: карусель работ ----
  document.querySelectorAll('.js-ba-carousel').forEach(function (car) {
    var slides = car.querySelectorAll('.ba-slide');
    var prev = car.querySelector('[data-ba-prev]'), next = car.querySelector('[data-ba-next]'), count = car.querySelector('[data-ba-count]');
    var cur = 0;
    function show(n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        var on = i === cur;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', !on);
        var r = s.querySelector('.ba__range'); if (r) r.tabIndex = on ? 0 : -1;
      });
      if (count) count.textContent = (cur + 1) + ' / ' + slides.length;
    }
    if (slides.length < 2) { if (prev) prev.disabled = true; if (next) next.disabled = true; }
    if (prev) prev.addEventListener('click', function () { show(cur - 1); });
    if (next) next.addEventListener('click', function () { show(cur + 1); });
  });
})();

// ---- 3D-диван «до / после»: three.js грузится, только когда блок рядом с экраном ----
(function () {
  var el = document.querySelector('.js-sofa');
  if (!el) return;
  var started = false;
  function webgl() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  function start() {
    if (started) return; started = true;
    if (!webgl()) { el.classList.add('is-fallback'); return; }
    import(el.dataset.src).then(function (m) { m.initSofa(el); }).catch(function () { el.classList.add('is-fallback'); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '200px' });
    io.observe(el);
  } else start();
})();
