// Сборка статического сайта: node src/build.js → папка dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from './data.js';
import { icon } from './icons.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');
const { company: C, cities, services, business, images: IMG } = D;

const rub = (n) => `${Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ')} ₽`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hasAsset = (rel) => fs.existsSync(path.join(SRC, 'assets', rel));
const photo = (src, alt, attrs = 'loading="lazy"') => src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${attrs}>` : '';
const ASSET_V = Date.now().toString(36);

const SERVICE_IMG = {
  'podderzhivayushchaya-uborka': IMG.support, 'generalnaya-uborka': IMG.general, 'generalnaya-premium': IMG.premium,
  'uborka-posle-remonta': IMG.afterRepair, 'uborka-domov': IMG.house, 'myte-okon': IMG.windows,
};
const priceOf = (s) => (s.unit ? `${s.fromPrice().toLocaleString('ru-RU').replace(/ /g, ' ')} ${s.unit}` : rub(s.fromPrice()));
const brandText = () => C.brandLines.join('<br>');

// ---------- logo ----------
// Логотип ЭКО ДОМ со старого сайта (src/assets/img/logo-sm.png, 452×287)
const logoMark = (cls = 'logo__img') => `<img class="${cls}" src="/assets/img/logo-sm.png" width="452" height="287" alt="${esc(C.brand)} — ${esc(C.slogan)}">`;
const logo = (href) => `<a class="logo" href="${href}" aria-label="${esc(C.brand)} — на главную">${logoMark()}</a>`;

// ---------- layout ----------
function head({ title, description, canonical, noindex }) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${canonical ? `<link rel="canonical" href="${C.siteUrl}${canonical}">` : ''}
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${C.siteUrl}${esc(IMG.hero)}">
<meta name="theme-color" content="#61256d">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/style.css?v=${ASSET_V}">
<script>document.documentElement.classList.add('js');</script>
<script>
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();
for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");
ym(${C.metrikaId},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});
window.METRIKA_ID=${C.metrikaId};
</script>
</head>`;
}

function header(city, rest, current) {
  const base = `/${city.slug}/`;
  const links = [
    ['Услуги', `${base}uslugi/`],
    ['Цены', `${base}ceny/`],
    ['Калькулятор', `${base}kalkulyator/`],
    ['Наши работы', `${base}do-i-posle/`],
    ...(D.features.appBlock ? [['Приложение', `${base}#prilozhenie`]] : []),
    ['Для бизнеса', `${base}${business.slug}/`],
    ['О компании', `${base}o-kompanii/`],
    ['Контакты', `${base}kontakty/`],
  ];
  const nav = links.map(([t, h]) => `<a href="${h}"${current === h ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const cityMenu = cities.map((c) => `<a href="/${c.slug}/${rest}" data-city-pick="${c.slug}"${c.slug === city.slug ? ' aria-current="true"' : ''}>${c.name}${c.slug === city.slug ? icon.check(18) : ''}</a>`).join('');
  return `<header class="header">
  <div class="container header__row">
    ${logo(base)}
    <details class="city"><summary aria-label="Город: ${city.name}. Сменить">${icon.pin(18).replace('<svg', '<svg class="pin"')}<span>${city.name}</span>${icon.chevron(16).replace('<svg', '<svg class="chev"')}</summary>
      <div class="city__menu">${cityMenu}</div></details>
    <nav class="nav" aria-label="Основное меню">${nav}</nav>
    <a class="header__phone" href="${C.phoneHref}" data-goal="click_phone">${C.phone}</a>
    <button class="btn btn--primary btn--sm header__cta" type="button" data-open-lead="Шапка">Оставить заявку ${icon.arrow(18)}</button>
    <button class="burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="mnav"><span></span><span></span><span></span></button>
  </div>
  <nav class="mobile-nav" id="mnav" aria-label="Меню">
    ${links.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}
    ${services.map((s) => `<a href="${base}${s.slug}/">${s.name}</a>`).join('')}
    <a href="${C.phoneHref}" data-goal="click_phone">${C.phone}</a>
    <button class="btn btn--primary btn--block" type="button" data-open-lead="Мобильное меню" style="margin-top:20px">Оставить заявку ${icon.arrow(18)}</button>
  </nav>
</header>`;
}

function footer(city) {
  const base = city ? `/${city.slug}/` : '/';
  const svc = city ? services.map((s) => `<li><a href="${base}${s.slug}/">${s.name}</a></li>`).join('') + `<li><a href="${base}${business.slug}/">Для бизнеса</a></li>` : '';
  return `<footer class="footer">
  <div class="container">
    <div class="footer__grid">
      <div>
        ${logo(base)}
        <p class="muted small">Клининговая компания ${esc(C.brand)}. ${C.years} лет убираем квартиры, дома и офисы в Краснодаре и Екатеринбурге.</p>
      </div>
      ${city ? `<div><h4>Услуги</h4><ul>${svc}</ul></div>
      <div><h4>Компания</h4><ul>
        <li><a href="${base}ceny/">Цены</a></li>
        <li><a href="${base}kontakty/">Контакты</a></li>
        <li><a href="${base}o-kompanii/#faq">Вопросы</a></li>
        <li><a href="/?choose=1">Сменить город</a></li>
      </ul></div>` : '<div></div><div></div>'}
      <div><h4>Связаться</h4><ul>
        <li><a href="${C.phoneHref}" data-goal="click_phone"><b style="color:var(--ink)">${C.phone}</b></a></li>
        <li><a href="mailto:${C.email}">${C.email}</a></li>
        <li><a href="${C.telegram}" target="_blank" rel="noopener" data-goal="click_tg">Telegram</a> · <a href="${C.max}" target="_blank" rel="noopener" data-goal="click_max">MAX</a> · <a href="${C.whatsapp}" target="_blank" rel="noopener" data-goal="click_wa">WhatsApp</a></li>
        <li><a href="${C.vk}" target="_blank" rel="noopener">ВКонтакте</a> · <a href="${C.instagram}" target="_blank" rel="noopener">Instagram</a></li>
        <li><a href="${C.telegramChannel}" target="_blank" rel="noopener">Канал в Telegram</a> · <a href="${C.maxChannel}" target="_blank" rel="noopener">Канал в MAX</a></li>
        <li class="muted small">${C.hours}</li>
      </ul></div>
    </div>
    <div class="footer__legal">
      <span>${C.legal}</span>
      <a href="/privacy/">Политика конфиденциальности</a>
    </div>
  </div>
</footer>`;
}

const fab = () => `<div class="fab" aria-label="Быстрая связь">
  <a class="fab__call" href="${C.phoneHref}" aria-label="Позвонить" data-goal="click_phone">${icon.phone()}<span class="fab__label">${C.phone}</span></a>
  <a class="fab__max" href="${C.max}" target="_blank" rel="noopener" aria-label="Написать в MAX" data-goal="click_max">${icon.max()}<span class="fab__label">Написать в MAX</span></a>
  <a class="fab__tg" href="${C.telegram}" target="_blank" rel="noopener" aria-label="Написать в Telegram" data-goal="click_tg">${icon.telegram()}<span class="fab__label">Написать<br>в Telegram</span></a>
</div>`;

const leadModal = () => `<div class="modal" id="lead-modal" role="dialog" aria-modal="true" aria-labelledby="lead-modal-title">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__box">
    <button class="modal__close" type="button" data-close aria-label="Закрыть">${icon.close(20)}</button>
    <span class="badge-discount">−${C.firstOrderDiscount}% на первый заказ</span>
    ${leadForm({ titleId: 'lead-modal-title', title: 'Оставьте заявку', sub: 'Перезвоним и рассчитаем стоимость за 5 минут.', withArea: true, service: 'Окно заявки', button: 'Отправить заявку' })}
  </div>
</div>
${D.features.heroVideo && hasAsset('video/hero.mp4') ? `<div class="modal modal--video" id="video-modal" role="dialog" aria-modal="true" aria-label="Как мы работаем">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__box"><button class="modal__close" type="button" data-close aria-label="Закрыть">${icon.close(20)}</button>
  <video controls playsinline preload="none" src="/assets/video/hero.mp4" style="width:100%"></video></div>
</div>` : ''}`;

function page({ city, rest = '', title, description, canonical, body, current, bodyClass = '', noindex }) {
  return `${head({ title, description, canonical, noindex })}
<body class="${bodyClass}" data-city="${city ? city.slug : ''}" data-city-name="${city ? city.name : ''}">
${city ? header(city, rest, current) : ''}
<main>
${body}
</main>
${footer(city)}
${fab()}
${leadModal()}
<script>window.PRICES=${JSON.stringify(pricesForJs())};</script>
<script src="/assets/js/main.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

function pricesForJs() {
  return {
    flatTiers: D.flatTiers, flatPerM2: D.flatPerM2, houseTiers: D.houseTiers, housePerM2: D.housePerM2,
    afterRepair: D.afterRepairPerM2, packages: D.packages, windows: D.windows, extras: D.extras,
    discount: C.packageDiscount,
  };
}

// ---------- components ----------
function leadForm({ id = '', titleId = '', title, sub, service = '', button = 'Оставить заявку', withName = true, withArea = false }) {
  const objects = service.startsWith(business.name) ? ['Офис / помещение', 'Магазин / салон', 'Другое'] : ['Квартира', 'Дом / коттедж', 'Офис / помещение'];
  return `<form class="form js-lead" ${id ? `id="${id}"` : ''} data-service="${esc(service)}" novalidate>
  ${title ? `<h2${titleId ? ` id="${titleId}"` : ''}>${title}</h2>` : ''}
  ${sub ? `<p class="form__sub">${sub}</p>` : ''}
  <div class="form__fields">
    ${withName ? `<input class="input" name="name" placeholder="Ваше имя" autocomplete="name" aria-label="Имя">` : ''}
    ${withArea ? `<div class="form__row">
      <select class="select" name="object" aria-label="Тип помещения">${objects.map((o) => `<option>${o}</option>`).join('')}</select>
      <input class="input" name="area" inputmode="numeric" placeholder="Площадь, м²" aria-label="Площадь">
    </div>` : ''}
    <input class="input" name="phone" type="tel" placeholder="+7 (___) ___-__-__" autocomplete="tel" required aria-label="Телефон">
    <input class="form__hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="btn btn--primary btn--block" type="submit">${button} ${icon.arrow(18)}</button>
    <p class="form__note">Нажимая кнопку, вы соглашаетесь с <a href="/privacy/" target="_blank">политикой конфиденциальности</a>.</p>
  </div>
  <div class="form__status" role="status" aria-live="polite"></div>
</form>`;
}

const guaranteesBand = () => `<ul class="guarantees">${D.guarantees.map((g) => `<li>${icon.shield()}${g}</li>`).join('')}</ul>`;

function svcCard(city, s, i = 0) {
  return `<a class="svc reveal" style="--i:${i}" href="/${city.slug}/${s.slug}/">
    <div class="svc__img">${photo(SERVICE_IMG[s.slug], s.name)}</div>
    <div class="svc__body"><h3>${s.name}</h3>
    <div class="svc__price"><span>от <b>${priceOf(s)}</b></span><span class="circle-btn">${icon.arrow(16)}</span></div></div>
  </a>`;
}

// ---------- home sections ----------
function hero(city) {
  const hasVideo = D.features.heroVideo && hasAsset('video/hero.mp4');
  const play = hasVideo
    ? `<button class="play" type="button" data-open-video><span class="play__btn">${icon.play(22)}</span><span>Как мы работаем<small>1 минута</small></span></button>`
    : `<a class="play" href="/${city.slug}/o-kompanii/#kak-rabotaem"><span class="play__btn">${icon.play(22)}</span><span>Как мы работаем<small>4 простых шага</small></span></a>`;
  return `<section class="hero">
  <div class="container hero__grid">
    <div class="hero__copy">
      <h1>Клининговая компания <span class="accent">${city.in}</span></h1>
      <p class="hero__tagline">${C.tagline} <span class="heart">❤</span></p>
      <ul class="hero__points">${D.heroPoints.map((p) => `<li><span class="ic">${icon[p.icon](30)}</span><span>${p.text}</span></li>`).join('')}</ul>
      <form class="hero-form js-lead" data-service="Первый экран" novalidate>
        <p class="hero-form__title">Рассчитаем стоимость за 5 минут</p>
        <div class="hero-form__row">
          <input class="input" name="phone" type="tel" placeholder="+7 (___) ___-__-__" autocomplete="tel" required aria-label="Телефон">
          <input class="form__hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="btn btn--primary" type="submit">Оставить заявку ${icon.arrow(18)}</button>
        </div>
        <p class="form__note">Перезвоним и назовём точную цену. Нажимая кнопку, вы соглашаетесь с <a href="/privacy/" target="_blank">политикой конфиденциальности</a>.</p>
        <div class="form__status" role="status" aria-live="polite"></div>
      </form>
      <div class="hero__actions">${play}</div>
    </div>
    <div class="hero__visual">${sofa3d()}</div>
  </div>
</section>`;
}

// 3D-диван «до / после» (three.js, src/sofa/sofa.js → assets/js/sofa.min.js, грузится лениво из main.js)
const sofa3d = () => `<div class="sofa3d js-sofa" data-model="/assets/models/sofa.glb" data-src="/assets/js/sofa.min.js?v=${ASSET_V}">
  <img class="sofa3d__poster" src="/assets/img/sofa-poster.webp" width="1200" height="1000" alt="Диван до и после химчистки: слева грязная обивка, справа чистая" fetchpriority="high">
  <canvas class="sofa3d__canvas" role="img" aria-label="3D-модель дивана. Слева — до уборки, справа — после. Перетащите, чтобы повернуть"></canvas>
  <span class="sofa3d__chip sofa3d__chip--before">${icon.spark(18)}До уборки</span>
  <span class="sofa3d__chip sofa3d__chip--after">${icon.check(16)}После уборки</span>
  <div class="sofa3d__divider" style="--p:50%"><span class="sofa3d__line"></span>
    <button class="sofa3d__handle" type="button" role="slider" aria-label="Сравнить диван до и после уборки" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">${icon.chevLeft(16)}${icon.chevRight(16)}</button></div>
  <p class="sofa3d__hint"><span>Тяните ползунок</span><span>Крутите диван</span></p>
</div>`;

function servicesTile(city) {
  return `<div class="tile services-tile span-7" id="uslugi">
    <div class="services-tile__head"><h2>Наши <span class="accent">услуги</span></h2><a class="link" href="/${city.slug}/uslugi/">Все услуги ${icon.arrow(18)}</a></div>
    <div class="svc-grid">${services.map((s, i) => svcCard(city, s, i)).join('')}</div>
  </div>`;
}

const cleanTile = (city) => `<div class="tile clean-tile span-5 reveal">
    <div class="clean-tile__body">
      <h2>Что мы уберём?</h2>
      <ul class="ticks">${D.whatWeClean.map((t) => `<li>${t}</li>`).join('')}</ul>
      <a class="link" href="/${city.slug}/uslugi/#chto-vhodit">Полный список работ ${icon.arrow(18)}</a>
    </div>
    <div class="clean-tile__img">${photo(IMG.kitchen, 'Чистая кухня после уборки')}<span class="spark" style="z-index:2">${icon.spark(28)}</span></div>
  </div>`;

function baTile(city, span) {
  const slides = D.beforeAfter.map((p, i) => `<div class="ba-slide${i === 0 ? ' is-active' : ''}" data-slide="${i}" aria-hidden="${i !== 0}">
      <div class="ba__media js-ba">
        ${photo(p.before, `${p.title}: до уборки`)}
        <img class="ba__after" src="${esc(p.after)}" alt="${esc(p.title)}: после уборки" loading="lazy">
        <span class="ba__tag ba__tag--before">До</span><span class="ba__tag ba__tag--after">После</span>
        <span class="ba__handle"></span>
        <input class="ba__range" type="range" min="0" max="100" value="50" aria-label="Сравнить до и после" tabindex="${i === 0 ? 0 : -1}">
        <span class="ba__caption">${p.title}</span>
      </div>
    </div>`).join('');
  return `<div class="tile ba-tile ${span} reveal js-ba-carousel" id="do-posle">
    <div class="ba-tile__body">
      <h2>Результат<br>до и после</h2>
      <p>Реальные уборки наших клинеров. Двигайте ползунок, чтобы сравнить.</p>
      <div class="ba-nav"><button type="button" data-ba-prev aria-label="Предыдущая работа">${icon.chevLeft(22)}</button><span data-ba-count>1 / ${D.beforeAfter.length}</span><button type="button" data-ba-next aria-label="Следующая работа">${icon.chevRight(22)}</button></div>
    </div>
    <div class="ba-stage">${slides}</div>
  </div>`;
}

function appTile() {
  const hasLinks = C.appStore || C.googlePlay;
  const stores = hasLinks ? `<div class="stores">
      ${C.appStore ? `<a class="store" href="${C.appStore}" target="_blank" rel="noopener" data-goal="click_app">${icon.apple(22)}<span>Загрузите в<b>App Store</b></span></a>` : ''}
      ${C.googlePlay ? `<a class="store" href="${C.googlePlay}" target="_blank" rel="noopener" data-goal="click_app">${icon.gplay(20)}<span>Доступно в<b>Google Play</b></span></a>` : ''}
    </div>` : '';
  return `<div class="tile app-tile span-5 reveal" id="prilozhenie">
    <div class="app-tile__body">
      <h2>Приложение<br>«${esc(C.brand)}»</h2>
      <ul class="ticks"><li>Онлайн-запись на уборку</li><li>Бонусная система</li><li>Скидки и акции</li></ul>
      ${hasLinks ? stores : `<button class="btn btn--primary btn--sm" type="button" data-open-lead="Приложение">Записаться онлайн ${icon.arrow(18)}</button>`}
    </div>
    <div class="phone" aria-hidden="true"><div class="phone__frame"><div class="phone__screen">
      ${logoMark('phone__logo')}<div class="phone__row"></div><div class="phone__row"></div><div class="phone__pill">Записаться</div>
    </div></div></div>
  </div>`;
}

function pkTile(city) {
  const t = D.flatTiers[0];
  const pkg = D.packages.find((p) => p.popular) || D.packages[0];
  const r = D.packagePrice(t, pkg);
  return `<div class="tile pk-tile span-7 reveal">
    <div>
      <h2>Удобный расчёт<br>и выгодные <span class="accent">пакеты</span></h2>
      <p>В пакете дешевле, чем по отдельности — на ${C.packageDiscount}% каждый месяц.</p>
      <svg class="pk-arrow" width="120" height="44" viewBox="0 0 120 44" fill="none" aria-hidden="true"><path d="M4 6c18 30 60 38 108 22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="m100 20 12 8-13 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </div>
    <div class="pk-compare">
      <div class="pk-compare__row">
        <div class="pk-cell pk-cell--old"><small>По отдельности</small><b>${rub(r.full)}</b><span>${pkg.note}, ${t.label}</span></div>
        <div class="pk-cell pk-cell--new"><span class="pk-cell__tag">−${C.packageDiscount}%</span><small>В пакете</small><b>${rub(r.price)}</b><span>Пакет «${pkg.name}» на месяц</span></div>
      </div>
      <a class="btn btn--primary btn--block" href="/${city.slug}/kalkulyator/">Рассчитать стоимость ${icon.arrow(18)}</a>
    </div>
  </div>`;
}

const bizTile = (city) => `<div class="tile biz-tile span-5 reveal">
    <div class="biz-tile__body">
      <h2>Клининг<br>для бизнеса</h2>
      <p>Чистый офис — продуктивная работа и довольные клиенты. Договор, оплата по счёту.</p>
      <a class="btn btn--light btn--sm" href="/${city.slug}/${business.slug}/">Узнать больше ${icon.arrow(18)}</a>
    </div>
    <div class="biz-tile__img">${photo(IMG.office, 'Офис после уборки')}<span class="biz-tile__icon">${icon.briefcase(26)}</span></div>
  </div>`;

const ownerSign = () => C.ownerName ? `— ${esc(C.ownerName)}, основатель и руководитель «${esc(C.brand)}»` : `— руководитель «${esc(C.brand)}»`;

const strip = () => `<div class="strip">
    <div class="why reveal"><h3>Почему выбирают<br>${esc(C.brand)}?</h3>
      <ul>${D.whyUs.map((w) => `<li><span class="ic">${icon[w.icon](26)}</span>${w.text}</li>`).join('')}</ul></div>
    <div class="owner-card reveal" style="--i:1"><h3>Слово собственника</h3>
      <blockquote>«Мы делаем всё, чтобы быть лучшими. Если у вас есть идеи, как нам стать ещё лучше, — напишите мне лично в Telegram.»</blockquote>
      <div class="owner-card__sign"><span>${ownerSign()}</span><a class="owner-card__tg" href="${C.ownerTelegram}" target="_blank" rel="noopener" aria-label="Написать собственнику в Telegram" data-goal="click_owner_tg">${icon.telegram(20)}</a></div></div>
    <button class="cta-card reveal" style="--i:2" type="button" data-open-lead="Полоса внизу"><div><b>Оставьте заявку</b><span>и мы свяжемся с вами в ближайшее время</span></div><span class="circle-btn">${icon.arrow(20)}</span></button>
  </div>`;

function homeBento(city) {
  const app = D.features.appBlock;
  return `<section class="section section--tight">
  <div class="container bento">
    ${servicesTile(city)}
    ${cleanTile(city)}
    ${baTile(city, app ? 'span-7' : 'span-12')}
    ${app ? appTile() : ''}
    ${pkTile(city)}
    ${bizTile(city)}
    <div class="span-12">${strip()}</div>
  </div>
</section>`;
}

// ---------- shared sections ----------
function hotspotFigure(kind) {
  const spots = D.hotspots[kind] || D.hotspots.general;
  return `<div>
    <div class="hotspot-img"><img src="/assets/img/clean-room.svg" alt="Что мы уберём: кухня-гостиная" loading="lazy">
      ${spots.map((p, i) => `<div class="hotspot${p.x > 62 ? ' hotspot--left' : ''}" style="left:${p.x}%;top:${p.y}%"><span class="hotspot__dot">${i + 1}</span><span class="hotspot__label">${p.text}</span></div>`).join('')}
    </div>
    <ol class="hotspot-legend">${spots.map((p) => `<li>${p.text}</li>`).join('')}</ol>
  </div>`;
}

function checklistHtml(kind) {
  return `<div class="checklist">${Object.entries(D.checklists[kind]).map(([zone, items], i) => `<details${i === 0 ? ' open' : ''}><summary>${zone}</summary><ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul></details>`).join('')}</div>`;
}

function cleanSection({ only, tint = false } = {}) {
  const tabs = [['support', 'Поддерживающая'], ['general', 'Генеральная'], ['premium', 'Premium'], ['afterRepair', 'После ремонта']];
  const list = only ? tabs.filter(([k]) => k === only) : tabs;
  const panel = (k) => `<div class="clean-grid">${hotspotFigure(k === 'support' ? 'support' : 'general')}${checklistHtml(k)}</div>`;
  return `<section class="section ${tint ? 'section--tint' : ''}" id="chto-vhodit">
  <div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Что входит</span><h2>Что мы уберём — по зонам</h2><p>Отметили на картинке, что делаем при каждой уборке. Ниже — полный список работ.</p></div></div>
    ${list.length > 1 ? `<div class="tabs" role="tablist">${list.map(([k, t], i) => `<button class="tab" role="tab" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${i === 0}" type="button">${t}</button>`).join('')}</div>` : ''}
    ${list.map(([k], i) => `<div class="tabpanel" role="tabpanel" id="panel-${k}" aria-labelledby="tab-${k}" ${i === 0 ? '' : 'hidden'}>${panel(k)}</div>`).join('')}
  </div>
</section>`;
}

function calculator({ object = 'flat', type = 'support', service = 'Калькулятор', tint = true } = {}) {
  const typeOpts = [['support', 'Поддерживающая'], ['general', 'Генеральная'], ['premium', 'Premium'], ['afterRepair', 'После ремонта'], ['windows', 'Только окна']];
  const extrasHtml = (list, group) => list.map((e, i) => `<div class="extra" data-${group}="${e.id}" ${i >= 6 && group === 'extra' ? 'data-more hidden' : ''}>
      <span class="extra__name">${e.name}<small>${e.from ? 'от ' : ''}${rub(e.price)}${e.unit ? ' / ' + e.unit : ''}</small></span>
      <span class="qty"><button type="button" data-dec aria-label="Меньше" disabled>−</button><output>0</output><button type="button" data-inc aria-label="Больше">+</button></span>
    </div>`).join('');
  return `<section class="section ${tint ? 'section--tint' : ''}" id="kalkulyator">
  <div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Калькулятор</span><h2>Рассчитайте стоимость</h2><p>Цена считается сразу. В пакете регулярных уборок выходит на ${C.packageDiscount}% дешевле — калькулятор покажет, сколько вы сэкономите.</p></div></div>
    <form class="calc js-calc" data-object="${object}" data-type="${type}" data-service="${esc(service)}" novalidate>
      <div class="calc__body">
        <div><div class="calc__label">Помещение</div>
          <div class="seg">
            <input type="radio" name="object" id="obj-flat" value="flat" ${object === 'flat' ? 'checked' : ''}><label for="obj-flat">Квартира</label>
            <input type="radio" name="object" id="obj-house" value="house" ${object === 'house' ? 'checked' : ''}><label for="obj-house">Дом / коттедж</label>
          </div></div>
        <div><div class="calc__label">Вид уборки</div>
          <div class="seg">${typeOpts.map(([v, t]) => `<input type="radio" name="type" id="type-${v}" value="${v}" ${type === v ? 'checked' : ''}><label for="type-${v}">${t}</label>`).join('')}</div></div>
        <div data-area><div class="calc__label"><span>Площадь</span><output data-area-out>40 м²</output></div>
          <input class="range" type="range" name="area" min="20" max="300" step="5" value="${object === 'house' ? 110 : 40}" aria-label="Площадь, м²">
          <div class="range-scale"><span>20 м²</span><span>300 м²</span></div></div>
        <div data-freq><div class="calc__label">Как часто</div><div class="mode-cards" data-modes></div></div>
        <div data-windows><div class="calc__label">Мытьё окон</div><div class="extras">${extrasHtml(D.windows, 'window')}</div></div>
        <div><div class="calc__label">Дополнительные услуги</div>
          <div class="extras">${extrasHtml(D.extras, 'extra')}</div>
          <button type="button" class="calc__more" data-more-btn>Показать все доп. услуги</button></div>
      </div>
      <aside class="calc__summary" aria-live="polite">
        <h3 data-sum-title>Поддерживающая уборка</h3>
        <div class="calc__old" data-sum-old></div>
        <div class="calc__total" data-sum-total>—</div>
        <div class="calc__save" data-sum-save hidden></div>
        <ul class="calc__lines" data-sum-lines></ul>
        <input class="input" name="phone" type="tel" placeholder="+7 (___) ___-__-__" autocomplete="tel" aria-label="Телефон">
        <input class="form__hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn btn--primary btn--block" type="submit">Заказать уборку ${icon.arrow(18)}</button>
        <p class="calc__hint">Итоговую цену подтвердит менеджер. При сильных загрязнениях — не более +${rub(D.dirtSurchargeMax)}.</p>
        <p class="form__note">Нажимая кнопку, вы соглашаетесь с <a href="/privacy/" target="_blank">политикой конфиденциальности</a>.</p>
        <div class="form__status" role="status" aria-live="polite"></div>
      </aside>
    </form>
  </div>
</section>`;
}

function packagesSection({ object = 'flat', tint = false } = {}) {
  const t = (object === 'house' ? D.houseTiers : D.flatTiers)[0];
  const includes = {
    comfort: ['2 генеральные уборки', 'Закреплённые клинеры', 'Удобный график'],
    standard: ['4 поддерживающие уборки', 'Закреплённые клинеры', 'Удобный график'],
    optimal: ['3 поддерживающие + 1 генеральная', 'Закреплённые клинеры', 'Чисто всегда, а не раз в месяц'],
  };
  return `<section class="section ${tint ? 'section--tint' : ''}" id="pakety">
  <div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Регулярная уборка</span><h2>Пакетом — на ${C.packageDiscount}% дешевле</h2><p>Цены для ${object === 'house' ? 'дома' : 'квартиры'} ${t.label}. Для другой площади посчитайте в калькуляторе.</p></div></div>
    <div class="pkg-grid">${D.packages.map((p, i) => {
      const { full, price, save } = D.packagePrice(t, p);
      return `<div class="pkg reveal ${p.popular ? 'pkg--pop' : ''}" style="--i:${i}">
        ${p.popular ? '<span class="pkg__pop">Выбирают чаще всего</span>' : ''}
        <h3>${p.name}</h3><span class="muted small">${p.note}</span>
        <div class="pkg__price">${rub(price)} <small>/ месяц</small></div>
        <div class="pkg__old">${rub(full)} по отдельности</div>
        <span class="pkg__save">Экономия ${rub(save)}</span>
        <ul>${includes[p.id].map((x) => `<li>${x}</li>`).join('')}</ul>
        <a class="btn btn--primary btn--block" href="#kalkulyator" data-pick-package="${p.id}">Выбрать</a>
      </div>`;
    }).join('')}</div>
  </div>
</section>`;
}

const stepsSection = (tint = true) => `<section class="section ${tint ? 'section--tint' : ''}" id="kak-rabotaem">
  <div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Как мы работаем</span><h2>Четыре простых шага</h2></div></div>
    <ol class="steps">${D.steps.map((s, i) => `<li class="reveal" style="--i:${i}"><b>${s.title}</b><span>${s.text}</span></li>`).join('')}</ol>
  </div>
</section>`;

const faqSection = () => `<section class="section" id="faq">
  <div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Вопросы</span><h2>Частые вопросы</h2></div></div>
    <div class="faq reveal">${D.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  </div>
</section>`;

const ctaSection = (service = 'Нижняя форма') => `<section class="section" style="padding-top:0">
  <div class="container">
    <div class="cta reveal">
      <div><h2>Займитесь любимым делом,<br>а уборку доверьте нам</h2><p>Оставьте телефон — перезвоним, ответим на вопросы и назовём точную цену. Скидка ${C.firstOrderDiscount}% на первый заказ.</p></div>
      ${leadForm({ service, button: 'Жду звонка' })}
    </div>
  </div>
</section>`;

function servicesGridSection(city, { heading = 'Другие услуги', exclude } = {}) {
  const list = services.filter((s) => s.slug !== exclude);
  return `<section class="section">
  <div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Услуги</span><h2>${heading}</h2></div><a class="link" href="/${city.slug}/ceny/">Все цены ${icon.arrow(18)}</a></div>
    <div class="svc-grid svc-grid--wide">${list.map((s, i) => svcCard(city, s, i)).join('')}
      <a class="svc svc--biz reveal" style="--i:${list.length}" href="/${city.slug}/${business.slug}/"><div class="svc__img">${photo(IMG.office, business.name)}</div>
        <div class="svc__body"><h3>${business.name}</h3><div class="svc__price"><span>Индивидуальный расчёт</span><span class="circle-btn">${icon.arrow(16)}</span></div></div></a>
    </div>
  </div>
</section>`;
}

function pageHero({ crumbs, title, lead, price, eyebrow, form, image }) {
  return `<section class="page-hero">
  <div class="container">
    <nav class="crumbs" aria-label="Навигация">${crumbs.map(([t, h]) => h ? `<a href="${h}">${t}</a><span>/</span>` : `<span>${t}</span>`).join('')}</nav>
    <div class="page-hero__grid">
      <div>
        ${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ''}
        <h1>${title}</h1>
        <p class="page-hero__lead">${lead}</p>
        ${price ? `<div class="page-hero__price"><span>от <b>${price}</b></span><a class="btn btn--primary" href="#kalkulyator">Рассчитать стоимость ${icon.arrow(18)}</a></div>` : ''}
        ${guaranteesBand()}
        ${image ? `<div class="page-hero__photo">${photo(image, title, 'fetchpriority="high"')}</div>` : ''}
      </div>
      <div class="lead-card" id="zayavka">${form}</div>
    </div>
  </div>
</section>`;
}

// ---------- pages ----------
function cityHome(city) {
  // Главная — коротко: первый экран, услуги, ссылки на разделы, форма. Подробности живут на своих страницах.
  const body = [hero(city), servicesGridSection(city, { heading: 'Наши услуги' }), moreLinks(city), ctaSection()].join('\n');
  return page({
    city, body, canonical: `/${city.slug}/`,
    title: `Клининговая компания ${city.in} — уборка квартир и домов | ${C.brand}`,
    description: `Клининг ${city.in}: поддерживающая и генеральная уборка, уборка после ремонта, мытьё окон. Цены от ${rub(D.flatTiers[0].support)}, пакеты на ${C.packageDiscount}% дешевле, ЭКО-средства. ☎ ${C.phone}`,
  });
}

function servicePage(city, s) {
  const base = `/${city.slug}/`;
  const priceStr = priceOf(s);
  const regular = ['support', 'general'].includes(s.kind);
  const sections = [pageHero({
    crumbs: [[city.name, base], ['Услуги', `${base}uslugi/`], [s.name]], title: `${s.name} ${city.in}`, lead: s.lead, price: priceStr, eyebrow: s.short, image: SERVICE_IMG[s.slug],
    form: `<span class="badge-discount" style="margin-bottom:12px">−${C.firstOrderDiscount}% на первый заказ</span>${leadForm({ title: 'Узнайте точную цену', sub: 'Перезвоним и рассчитаем стоимость за 5 минут.', service: s.name, withArea: s.kind !== 'windows' })}`,
  })];
  if (s.kind === 'windows') {
    sections.push(`<section class="section"><div class="container"><div class="section__head reveal"><div><span class="eyebrow">Цены</span><h2>Стоимость мытья окон</h2><p>Моем стёкла с двух сторон, рамы, подоконники и откосы.</p></div></div>
      <ul class="price-list reveal">${D.windows.map((w) => `<li><span>${w.name}</span><b>${w.from ? 'от ' : ''}${rub(w.price)}</b></li>`).join('')}</ul></div></section>`);
  } else {
    sections.push(cleanSection({ only: s.kind }));
  }
  sections.push(calculator({ object: s.object, type: s.kind === 'windows' ? 'windows' : s.kind, service: `${s.name}: калькулятор` }));
  if (regular) sections.push(packagesSection({ object: s.object }));
  sections.push(`<section class="section ${regular ? 'section--tint' : ''}"><div class="container"><div class="section__head reveal"><div><span class="eyebrow">Доп. услуги</span><h2>Можно добавить к уборке</h2></div></div>
    <ul class="price-list reveal">${D.extras.map((e) => `<li><span>${e.name}</span><b>${e.from ? 'от ' : ''}${rub(e.price)}${e.unit ? ' / ' + e.unit : ''}</b></li>`).join('')}</ul></div></section>`);
  sections.push(`<section class="section"><div class="container bento">${baTile(city, 'span-12')}</div></section>`);
  sections.push(servicesGridSection(city, { exclude: s.slug }), faqSection(), ctaSection(`${s.name}: нижняя форма`));
  return page({
    city, rest: `${s.slug}/`, body: sections.join('\n'), canonical: `${base}${s.slug}/`,
    title: `${s.name} ${city.in} — цена от ${priceStr} | ${C.brand}`,
    description: `${s.name} ${city.in}. ${s.lead} Цена от ${priceStr}, ЭКО-средства, гарантия результата. ☎ ${C.phone}`,
  });
}

function pricesPage(city) {
  const base = `/${city.slug}/`;
  const table = (tiers, perM2, object) => `<div class="ptable-wrap reveal"><table class="ptable">
    <thead><tr><th>Площадь</th><th>Поддерживающая</th><th>Генеральная</th><th>Premium</th>${D.packages.map((p) => `<th>Пакет «${p.name}»<br><span style="font-weight:500">${p.note.toLowerCase()}</span></th>`).join('')}</tr></thead>
    <tbody>${tiers.map((t) => `<tr><td>${t.label}</td><td>${rub(t.support)}</td><td>${rub(t.general)}</td><td>${rub(t.premium)}</td>${D.packages.map((p) => { const r = D.packagePrice(t, p); return `<td>${rub(r.price)}<span class="save">экономия ${rub(r.save)}</span></td>`; }).join('')}</tr>`).join('')}
    <tr><td>${perM2.label}</td><td>${perM2.support} ₽/м²</td><td>${perM2.general} ₽/м²</td><td>${perM2.premium} ₽/м²</td><td colspan="${D.packages.length}">Индивидуальный расчёт, −${C.packageDiscount}%</td></tr>
    </tbody></table></div>
    <p class="muted small" style="margin-top:12px">После ремонта — от ${D.afterRepairPerM2[object]} ₽/м².</p>`;
  const body = `${pageHero({
    crumbs: [[city.name, base], ['Цены']], title: `Цены на клининг ${city.in}`, eyebrow: 'Прайс-лист',
    lead: `Фиксированные цены — без выезда на осмотр. Пакеты регулярных уборок на ${C.packageDiscount}% дешевле разовых.`,
    form: leadForm({ title: 'Нужен точный расчёт?', sub: 'Оставьте телефон — посчитаем с учётом ваших пожеланий.', service: 'Цены', withArea: true }),
  })}
  <section class="section"><div class="container">
    <div class="section__head"><h2>Уборка квартир</h2></div>${table(D.flatTiers, D.flatPerM2, 'flat')}
    <div class="section__head" style="margin-top:64px"><h2>Уборка домов и коттеджей</h2></div>${table(D.houseTiers, D.housePerM2, 'house')}
    <div class="section__head" style="margin-top:64px"><h2>Мытьё окон</h2></div>
    <ul class="price-list">${D.windows.map((w) => `<li><span>${w.name}</span><b>${w.from ? 'от ' : ''}${rub(w.price)}</b></li>`).join('')}</ul>
    <div class="section__head" style="margin-top:64px"><h2>Дополнительные услуги</h2></div>
    <ul class="price-list">${D.extras.map((e) => `<li><span>${e.name}</span><b>${e.from ? 'от ' : ''}${rub(e.price)}${e.unit ? ' / ' + e.unit : ''}</b></li>`).join('')}</ul>
    <p class="muted small" style="margin-top:28px">Цены рассчитаны на помещения в стандартном состоянии. При сильных загрязнениях (давно не убирались, стойкие пятна, много шерсти) стоимость может вырасти не более чем на ${rub(D.dirtSurchargeMax)} — менеджер предупредит до начала уборки.</p>
  </div></section>
  ${calculator({ service: 'Цены: калькулятор' })}
  <section class="section"><div class="container bento">${pkTile(city)}${bizTile(city)}</div></section>
  ${ctaSection('Цены: нижняя форма')}`;
  return page({
    city, rest: 'ceny/', body, canonical: `${base}ceny/`, current: `${base}ceny/`,
    title: `Цены на клининг ${city.in} — прайс на уборку | ${C.brand}`,
    description: `Прайс на уборку квартир и домов ${city.in}: поддерживающая от ${rub(D.flatTiers[0].support)}, генеральная от ${rub(D.flatTiers[0].general)}, мытьё окон, доп. услуги. Пакеты −${C.packageDiscount}%.`,
  });
}

function businessPage(city) {
  const base = `/${city.slug}/`;
  const body = `${pageHero({
    crumbs: [[city.name, base], [business.name]], title: `${business.name} ${city.in}`, eyebrow: 'Для бизнеса', lead: business.lead, image: IMG.office,
    form: leadForm({ title: 'Расчёт для вашего объекта', sub: 'Опишите объект — менеджер подготовит коммерческое предложение.', service: business.name, withArea: true, button: 'Получить предложение' }),
  })}
  <section class="section"><div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Что убираем</span><h2>Объекты</h2></div></div>
    <div class="usp-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">${business.items.map((it, i) => `<div class="usp reveal" style="--i:${i}"><span class="usp__icon">${icon.briefcase(24)}</span><h3>${it.title}</h3><p>${it.text}</p></div>`).join('')}</div>
  </div></section>
  <section class="section section--tint"><div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Условия</span><h2>Работаем как надёжный подрядчик</h2></div></div>
    <ul class="guarantees reveal">${business.perks.map((p) => `<li>${icon.check()}${p}</li>`).join('')}</ul>
  </div></section>
  ${stepsSection(false)}
  ${ctaSection(`${business.name}: нижняя форма`)}`;
  return page({
    city, rest: `${business.slug}/`, body, canonical: `${base}${business.slug}/`, bodyClass: 'page--biz', current: `${base}${business.slug}/`,
    title: `Уборка офисов и помещений ${city.in} — клининг для бизнеса | ${C.brand}`,
    description: `Коммерческий клининг ${city.in}: уборка офисов, магазинов, салонов, помещений после ремонта. Договор, оплата по счёту. ☎ ${C.phone}`,
  });
}

function contactsPage(city) {
  const base = `/${city.slug}/`;
  const card = (href, label, value, goal = '', ext = true) => `<a class="contact-card reveal" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}${goal ? ` data-goal="${goal}"` : ''}><span>${label}</span><b>${value}</b></a>`;
  const body = `<section class="page-hero"><div class="container">
    <nav class="crumbs"><a href="${base}">${city.name}</a><span>/</span><span>Контакты</span></nav>
    <h1>Контакты</h1><p class="page-hero__lead">${city.area}. ${C.hours}.</p>
  </div></section>
  <section class="section"><div class="container">
    <div class="contacts-grid">
      ${card(C.phoneHref, 'Телефон', C.phone, 'click_phone', false)}
      ${card(C.telegram, 'Telegram', 'Написать в Telegram', 'click_tg')}
      ${card(C.max, 'MAX', 'Написать в MAX', 'click_max')}
      ${card(C.whatsapp, 'WhatsApp', 'Написать в WhatsApp', 'click_wa')}
      ${card(`mailto:${C.email}`, 'Почта', C.email, '', false)}
      ${card(C.vk, 'ВКонтакте', 'vk.com/cleanwithlove')}
      ${card(C.instagram, 'Instagram', '@ecohomeclining')}
      ${card(C.telegramChannel, 'Канал в Telegram', '@EcoHomeKlining')}
      ${card(C.maxChannel, 'Канал в MAX', 'channel_ecohome')}
    </div>
    <p class="muted small" style="margin-top:28px">${C.legal}</p>
  </div></section>
  <section class="section" style="padding-top:0"><div class="container">${strip()}</div></section>
  ${ctaSection('Контакты: форма')}`;
  return page({
    city, rest: 'kontakty/', body, canonical: `${base}kontakty/`, current: `${base}kontakty/`,
    title: `Контакты клининговой компании ${C.brand} ${city.in}`,
    description: `Телефон, Telegram, MAX и WhatsApp клининговой компании ${C.brand} ${city.in}. ☎ ${C.phone}`,
  });
}

function chooserPage() {
  const body = `<section class="chooser">
  <div class="chooser__box">
    <span class="logo logo--lg">${logoMark()}</span>
    <h1>Выберите ваш город</h1>
    <p class="chooser__sub">Уборка квартир, домов и офисов. Цены и услуги одинаковые в обоих городах.</p>
    <div class="chooser__grid">${cities.map((c, i) => `<a class="city-card" href="/${c.slug}/" data-city-pick="${c.slug}">
      <span class="city-card__pin">${icon.pin(26)}</span>
      <span class="city-card__name">${c.name}</span>
      <span class="city-card__area">${c.area}</span>
      <span class="city-card__go">Перейти ${icon.arrow(18)}</span>
    </a>`).join('')}</div>
    <p class="chooser__foot">${C.phone} · ${C.hours}</p>
  </div>
</section>
<script>
(function(){var q=new URLSearchParams(location.search);try{var c=localStorage.getItem('city');if(c&&!q.has('choose')&&/^(${cities.map((c) => c.slug).join('|')})$/.test(c)){location.replace('/'+c+'/'+location.search+location.hash);}}catch(e){}})();
</script>`;
  return page({
    city: null, body, canonical: '/',
    title: `Клининговая компания ${C.brand} — уборка в Краснодаре и Екатеринбурге`,
    description: `Клининговые услуги в Краснодаре и Екатеринбурге: уборка квартир, домов, офисов, после ремонта. ${C.years} лет опыта, ЭКО-средства. ☎ ${C.phone}`,
  });
}

function privacyPage() {
  const body = `<section class="section"><div class="container prose">
  <p><a class="link" href="/">← На главную</a></p>
  <h1 style="font-size:36px;margin:20px 0">Политика конфиденциальности</h1>
  <p>Настоящая политика описывает, как ${C.legal.split(' · ')[0]} (далее — Оператор) обрабатывает персональные данные посетителей сайта в соответствии с Федеральным законом № 152-ФЗ «О персональных данных».</p>
  <h2>Какие данные мы собираем</h2><p>Имя, номер телефона, сведения о помещении и выбранной услуге, которые вы указываете в формах на сайте, а также обезличенные данные о посещении сайта (cookie, данные Яндекс Метрики).</p>
  <h2>Зачем</h2><p>Чтобы связаться с вами, рассчитать стоимость и оказать услуги, а также улучшать работу сайта.</p>
  <h2>Как храним</h2><p>Данные не передаются третьим лицам, кроме случаев, предусмотренных законом. Оператор принимает необходимые меры для защиты данных от неправомерного доступа.</p>
  <h2>Ваши права</h2><p>Вы можете отозвать согласие на обработку данных или запросить их удаление, написав на <a class="link" href="mailto:${C.email}">${C.email}</a>.</p>
  <p class="small">${C.legal}</p>
</div></section>`;
  return page({ city: null, body, canonical: '/privacy/', title: `Политика конфиденциальности — ${C.brand}`, description: 'Политика обработки персональных данных.' });
}

function notFoundPage() {
  const body = `<section class="chooser"><div class="chooser__box"><h1>Страница не найдена</h1><p class="chooser__sub">Возможно, она переехала. Выберите город, чтобы перейти на главную.</p>
    <div class="chooser__grid">${cities.map((c) => `<a class="city-card" href="/${c.slug}/"><span class="city-card__name">${c.name}</span><span class="city-card__go">На главную ${icon.arrow(18)}</span></a>`).join('')}</div></div></section>`;
  return page({ city: null, body, title: `Страница не найдена — ${C.brand}`, description: '', noindex: true });
}

// ---------- write ----------
// ---------- отдельные страницы меню ----------
const crumbsOf = (city, name) => [[city.name, `/${city.slug}/`], [name]];

// Плитки-ссылки на разделы сайта (внизу главной)
function moreLinks(city) {
  const b = `/${city.slug}/`;
  const items = [
    ['Калькулятор и пакеты', 'Посчитайте уборку и узнайте, сколько сэкономите в пакете', `${b}kalkulyator/`, 'bucket'],
    ['Цены', 'Полный прайс: квартиры, дома, окна, допуслуги', `${b}ceny/`, 'star'],
    ['Наши работы', 'Фото до и после реальных уборок', `${b}do-i-posle/`, 'spark'],
    ['О компании', 'Почему нам доверяют, гарантии и ответы на вопросы', `${b}o-kompanii/`, 'shield'],
  ];
  return `<section class="section section--tight"><div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Разделы</span><h2>Узнайте больше</h2></div></div>
    <div class="more-grid">${items.map(([t, d, h, ic], i) => `<a class="more-card reveal" style="--i:${i}" href="${h}"><span class="more-card__ic">${(icon[ic] || icon.arrow)(24)}</span><b>${t}</b><span>${d}</span><span class="circle-btn">${icon.arrow(16)}</span></a>`).join('')}</div>
  </div></section>`;
}

function servicesPage(city) {
  const base = `/${city.slug}/`;
  const body = `${pageHero({
    crumbs: crumbsOf(city, 'Услуги'), title: `Услуги клининга ${city.in}`, eyebrow: 'Услуги',
    lead: `Уборка квартир, домов и офисов. Фиксированные цены от ${rub(D.flatTiers[0].support)}, ЭКО-средства, менеджер контролирует результат.`,
    form: leadForm({ title: 'Подберём уборку', sub: 'Расскажите, что нужно убрать, — перезвоним и назовём цену.', service: 'Услуги', withArea: true }),
  })}
  ${servicesGridSection(city, { heading: 'Выберите уборку' })}
  ${cleanSection({ tint: true })}
  <section class="section"><div class="container"><div class="section__head reveal"><div><span class="eyebrow">Доп. услуги</span><h2>Можно добавить к любой уборке</h2></div></div>
    <ul class="price-list reveal">${D.extras.map((e) => `<li><span>${e.name}</span><b>${e.from ? 'от ' : ''}${rub(e.price)}${e.unit ? ' / ' + e.unit : ''}</b></li>`).join('')}</ul></div></section>
  ${ctaSection('Услуги: нижняя форма')}`;
  return page({
    city, rest: 'uslugi/', body, canonical: `${base}uslugi/`, current: `${base}uslugi/`,
    title: `Услуги клининга ${city.in} — уборка квартир, домов, окон | ${C.brand}`,
    description: `Все услуги клининга ${city.in}: поддерживающая, генеральная, Premium, после ремонта, уборка домов, мытьё окон. Цены от ${rub(D.flatTiers[0].support)}.`,
  });
}

function calculatorPage(city) {
  const base = `/${city.slug}/`;
  const t = D.flatTiers[0]; const pkg = D.packages.find((p) => p.popular) || D.packages[0]; const r = D.packagePrice(t, pkg);
  const body = `${pageHero({
    crumbs: crumbsOf(city, 'Калькулятор'), title: `Калькулятор уборки ${city.in}`, eyebrow: 'Расчёт онлайн',
    lead: `Посчитайте стоимость за минуту. Регулярная уборка пакетом — на ${C.packageDiscount}% дешевле: например, «${pkg.name}» для ${t.label} — ${rub(r.price)} вместо ${rub(r.full)}.`,
    form: leadForm({ title: 'Не хотите считать сами?', sub: 'Оставьте телефон — менеджер рассчитает за 5 минут.', service: 'Калькулятор', withArea: true }),
  })}
  ${calculator({ service: 'Калькулятор: страница', tint: false })}
  ${packagesSection({ tint: true })}
  ${ctaSection('Калькулятор: нижняя форма')}`;
  return page({
    city, rest: 'kalkulyator/', body, canonical: `${base}kalkulyator/`, current: `${base}kalkulyator/`,
    title: `Калькулятор стоимости уборки ${city.in} | ${C.brand}`,
    description: `Рассчитайте стоимость уборки квартиры или дома ${city.in} онлайн. Пакеты регулярных уборок на ${C.packageDiscount}% дешевле разовых.`,
  });
}

function worksPage(city) {
  const base = `/${city.slug}/`;
  const body = `${pageHero({
    crumbs: crumbsOf(city, 'Наши работы'), title: 'Наши работы: до и после', eyebrow: 'Фото',
    lead: 'Реальные фото наших клинеров — без фильтров и ретуши. Двигайте ползунок, чтобы сравнить.',
    form: leadForm({ title: 'Хотите так же?', sub: 'Оставьте телефон — подберём уборку и назовём цену.', service: 'Наши работы' }),
  })}
  <section class="section"><div class="container bento">${baTile(city, 'span-12')}</div></section>
  <section class="section section--tint"><div class="container">
    <div class="section__head reveal"><div><span class="eyebrow">Галерея</span><h2>Все работы</h2></div></div>
    <div class="works-grid">${D.beforeAfter.map((p, i) => `<figure class="work reveal" style="--i:${i}"><div class="work__pair"><div>${photo(p.before, p.title + ': до')}<span class="ba__tag ba__tag--before">До</span></div><div>${photo(p.after, p.title + ': после')}<span class="ba__tag ba__tag--after">После</span></div></div><figcaption>${p.title}</figcaption></figure>`).join('')}</div>
  </div></section>
  ${servicesGridSection(city, { heading: 'Закажите уборку' })}
  ${ctaSection('Наши работы: нижняя форма')}`;
  return page({
    city, rest: 'do-i-posle/', body, canonical: `${base}do-i-posle/`, current: `${base}do-i-posle/`,
    title: `Фото уборки до и после ${city.in} — наши работы | ${C.brand}`,
    description: `Фото до и после уборки от клининговой компании ${C.brand} ${city.in}. Генеральная уборка кухонь, санузлов, квартир.`,
  });
}

function aboutPage(city) {
  const base = `/${city.slug}/`;
  const body = `${pageHero({
    crumbs: crumbsOf(city, 'О компании'), title: `О компании ${C.brand}`, eyebrow: C.slogan, image: IMG.hero,
    lead: `${C.years} лет убираем квартиры, дома и офисы в Краснодаре и Екатеринбурге. Менеджер контролирует каждую уборку, работаем только ЭКО-средствами, постоянным клиентам — выгода ${C.packageDiscount}%.`,
    form: leadForm({ title: 'Остались вопросы?', sub: 'Оставьте телефон — ответим и рассчитаем стоимость.', service: 'О компании' }),
  })}
  <section class="section"><div class="container">${strip()}</div></section>
  ${stepsSection(true)}
  ${faqSection()}
  ${ctaSection('О компании: нижняя форма')}`;
  return page({
    city, rest: 'o-kompanii/', body, canonical: `${base}o-kompanii/`, current: `${base}o-kompanii/`,
    title: `О клининговой компании ${C.brand} ${city.in} — гарантии и частые вопросы`,
    description: `Клининговая компания ${C.brand} ${city.in}: менеджер контролирует результат, ЭКО-средства, выгода ${C.packageDiscount}% при регулярных заказах. Ответы на частые вопросы.`,
  });
}

// BASE_PATH — префикс для хостинга в подпапке (GitHub Pages: /eco-dom-site). Пусто — сайт в корне домена.
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');
function withBase(html) {
  if (!BASE || !/\.html$/.test(arguments[1] || '.html')) return html;
  return html
    .replace(/((?:href|src|data-src|data-model|action|poster)=")\/(?!\/)/g, '$1' + BASE + '/')
    .replace(/url\((['"]?)\/(?!\/)/g, 'url($1' + BASE + '/')
    .replace("location.replace('/'+c", "location.replace('" + BASE + "/'+c")
    .replace('<html ', '<html data-base="' + BASE + '" ');
}
function write(rel, html) {
  if (/\.html$/.test(rel)) html = withBase(html);
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (/^logo(-source)?\.png$/.test(e.name)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
const urls = ['/'];
write('index.html', chooserPage());
write('privacy/index.html', privacyPage());
write('404.html', notFoundPage());
for (const city of cities) {
  const b = `${city.slug}/`;
  write(`${b}index.html`, cityHome(city)); urls.push(`/${b}`);
  for (const s of services) { write(`${b}${s.slug}/index.html`, servicePage(city, s)); urls.push(`/${b}${s.slug}/`); }
  write(`${b}uslugi/index.html`, servicesPage(city)); urls.push(`/${b}uslugi/`);
  write(`${b}ceny/index.html`, pricesPage(city)); urls.push(`/${b}ceny/`);
  write(`${b}kalkulyator/index.html`, calculatorPage(city)); urls.push(`/${b}kalkulyator/`);
  write(`${b}do-i-posle/index.html`, worksPage(city)); urls.push(`/${b}do-i-posle/`);
  write(`${b}o-kompanii/index.html`, aboutPage(city)); urls.push(`/${b}o-kompanii/`);
  write(`${b}${business.slug}/index.html`, businessPage(city)); urls.push(`/${b}${business.slug}/`);
  write(`${b}kontakty/index.html`, contactsPage(city)); urls.push(`/${b}kontakty/`);
}
const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${C.siteUrl}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nDisallow: /lead.php\nAllow: /\n\nSitemap: ${C.siteUrl}/sitemap.xml\n`);
copyDir(path.join(SRC, 'assets'), path.join(OUT, 'assets'));
copyDir(path.join(ROOT, 'public'), OUT);
console.log(`Собрано страниц: ${urls.length + 2} → dist/`);
