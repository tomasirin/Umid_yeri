/* Ümid Yeri — main.js */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const ICON = (n, cls = '') => `<svg class="i ${cls}"><use href="#ic-${n}"/></svg>`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- i18n ---------- */
  const D = window.I18N;
  let lang = 'az';
  const azCache = new WeakMap();
  $$('[data-i18n]').forEach(el => azCache.set(el, el.innerHTML));
  const t = (key, vars) => {
    let v = (D[lang] && D[lang][key]);
    if (v === undefined) v = D.az[key];
    if (v === undefined) { const el = $(`[data-i18n="${key}"]`); v = el ? azCache.get(el) : key; }
    if (vars) for (const k in vars) v = v.replace(`{${k}}`, vars[k]);
    return v;
  };
  function applyStatic() {
    $$('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const v = lang === 'az' ? azCache.get(el) : (D[lang][key] !== undefined ? D[lang][key] : azCache.get(el));
      if (v !== undefined && el.innerHTML !== v) el.innerHTML = v;
    });
    document.documentElement.lang = lang;
    $('#searchInput').placeholder = t('searchPh');
    $$('.lang-switch button').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
  }
  function setLang(l) {
    lang = l; store.set('uy-lang', l);
    applyStatic(); renderAll();
  }
  $$('.lang-switch button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  const toast = (msg) => { $('#toastMsg').textContent = msg; bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3200 }).show(); };

  /* ---------- Tile illustrasiyalar (foto əvəzi) ---------- */
  const PAL = {
    1: ['#fdeedd', '#f3bd8f', '#b3394a', false],
    2: ['#fdebed', '#f2b7bf', '#b3394a', false],
    3: ['#f6f7f9', '#e5c2c8', '#b3394a', false],
    4: ['#c0485a', '#8e2b3a', '#ffffff', true]
  };
  let tileId = 0;
  function buildTiles(root = document) {
    $$('[data-tile]:not([data-done])', root).forEach(el => {
      const [a, b, c, dark] = PAL[el.dataset.c || 1];
      const id = 'tg' + (++tileId);
      el.dataset.done = '1';
      el.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#${id})"/>
        <circle cx="330" cy="50" r="90" fill="#fff" opacity="${dark ? .1 : .45}"/>
        <circle cx="40" cy="270" r="110" fill="#fff" opacity="${dark ? .08 : .3}"/>
        <circle cx="200" cy="150" r="82" fill="#fff" opacity="${dark ? .16 : .75}"/>
        <svg x="150" y="100" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><use href="#ic-${el.dataset.tile}"/></svg>
      </svg><div class="photo"></div>`;
    });
  }

  /* ---------- Header / scroll ---------- */
  const header = $('#siteHeader'), toTop = $('#toTop');
  const onScroll = () => {
    const y = window.scrollY;
    // histerezis: 10px-dən aşağı keçəndə .scrolled əlavə et, 5px-dən yuxarı qayıdanda sil
    // (eyni hədddə gediş-gəliş titrəməsinin qarşısı alınır)
    if (!header.classList.contains('scrolled') && y > 10) header.classList.add('scrolled');
    else if (header.classList.contains('scrolled') && y < 5) header.classList.remove('scrolled');
    toTop.classList.toggle('show', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // mobil menyunu bağla
  $$('#mainNav a.nav-link:not(.dropdown-toggle), #mainNav .dropdown-item').forEach(a =>
    a.addEventListener('click', () => { const c = $('#mainNav'); if (c.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(c).hide(); }));

  // aktiv bölmə (scrollspy)
  const spyMap = {};
  $$('#mainNav a.nav-link[href^="#"]').forEach(a => { spyMap[a.getAttribute('href').slice(1)] = a; });
  const spy = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) {
        $$('#mainNav .nav-link').forEach(l => l.classList.remove('active'));
        const l = spyMap[e.target.id]; if (l && !l.classList.contains('home-pill')) l.classList.add('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(spyMap).forEach(id => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- Reveal + sayğaclar + barlar ---------- */
  const fmt = (n, sep) => sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n);
  function countUp(el) {
    const end = +el.dataset.count, suf = el.dataset.suffix || '', sep = el.dataset.sep || '';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(end, sep) + suf; return; }
    const dur = 1600, t0 = performance.now();
    const step = now => {
      const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(end * e), sep) + (p === 1 ? suf : '');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add('in');
      $$('[data-count]', el).forEach(countUp);
      if (el.matches('[data-count]')) countUp(el);
      $$('.track i[data-w]', el).forEach(i => { i.style.width = i.dataset.w + '%'; });
      io.unobserve(el);
    });
  }, { threshold: .15 });
  $$('.reveal, .cta-card').forEach(el => io.observe(el));

  /* ---------- Uşağın inkişaf yolu ---------- */
  const JI = ['file', 'shield', 'heart', 'grad', 'users', 'sprout'];
  let step = 0;
  function renderSteps() {
    const wrap = $('#steps');
    wrap.innerHTML = JI.map((ic, i) => `<button type="button" class="step-btn ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}" data-i="${i}" role="tab" aria-selected="${i === step}"><span class="dot">${i + 1}</span><span class="d-none d-md-block">${t('j' + (i + 1))}</span></button>`).join('');
    $('#stepPanel').innerHTML = `<span class="ico-badge">${ICON(JI[step])}</span><div><small class="text-uppercase fw-bold" style="color:var(--red);letter-spacing:.1em">${t('stepWord')} ${step + 1} / 6</small><h3>${t('j' + (step + 1))}</h3><p>${t('j' + (step + 1) + 't')}</p></div>`;
    $('#stepProgress').style.width = ((step + 1) / 6 * 100) + '%';
    $$('.step-btn', wrap).forEach(b => b.addEventListener('click', () => { step = +b.dataset.i; renderSteps(); }));
  }
  $('#stepPrev').addEventListener('click', () => { step = (step + 5) % 6; renderSteps(); });
  $('#stepNext').addEventListener('click', () => { step = (step + 1) % 6; renderSteps(); });

  /* ---------- Layihə filtri ---------- */
  $$('#projFilter [data-filter]').forEach(b => b.addEventListener('click', () => {
    $$('#projFilter .nav-link').forEach(x => x.classList.remove('active')); b.classList.add('active');
    const f = b.dataset.filter;
    $$('.proj-item').forEach(c => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  }));

  /* ---------- Hesabatlar (Intl ilə aylar) ---------- */
  const MONTHS = {
    az: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
  };
  const MONTHS_GEN = {
    az: MONTHS.az.map(x => x.toLowerCase()), en: MONTHS.en,
    ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
  };
  function renderReports() {
    const now = new Date(), out = [];
    for (let k = 1; k <= 6; k++) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
      const m = MONTHS[lang][d.getMonth()] + ' ' + d.getFullYear();
      out.push(`<div class="col-md-6 col-lg-4"><a href="#" class="report" data-soon><span class="ico-badge">${ICON('file')}</span><div><b>${t('repItem', { m })}</b><br><small>${t('repWord')}</small></div>${ICON('download', 'dl')}</a></div>`);
    }
    $('#reports').innerHTML = out.join('');
  }

  /* ---------- Tərəfdaşlar ---------- */
  function renderPartners() {
    const icons = ['shield', 'link', 'home', 'gift', 'users'];
    const items = [];
    for (let r = 0; r < 2; r++) for (let i = 1; i <= 5; i++)
      items.push(`<div class="partner">${ICON(icons[i - 1])}<span>${t('pc' + i)}</span><small>${t('logoWord')}</small></div>`);
    const html = items.join('');
    $('#partnerTrack').innerHTML = html + html;
  }

  /* ---------- Xəbər karuseli ---------- */
  const NEWS = [
    { k: 'n1', tile: 'brush', c: 1, d: [2026, 10, 14] }, { k: 'n2', tile: 'users', c: 2, d: [2026, 10, 2] },
    { k: 'n3', tile: 'link', c: 3, d: [2026, 9, 21] }, { k: 'n4', tile: 'sprout', c: 4, d: [2026, 9, 5] },
    { k: 'n1', tile: 'star', c: 2, d: [2026, 8, 18] }, { k: 'n2', tile: 'heart', c: 1, d: [2026, 8, 3] }
  ];
  let perSlide = 0;
  function renderNews() {
    const per = innerWidth >= 992 ? 3 : innerWidth >= 576 ? 2 : 1;
    perSlide = per;
    const cards = NEWS.map(n => {
      const date = lang === 'en' ? `${MONTHS_GEN.en[n.d[1]]} ${n.d[2]}, ${n.d[0]}` : `${n.d[2]} ${MONTHS_GEN[lang][n.d[1]]} ${n.d[0]}`;
      return `<div class="col"><article class="card-x news-card"><div class="thumb"><div class="media-art" data-tile="${n.tile}" data-c="${n.c}"></div></div><div class="body"><div class="date">${ICON('cal')}${date}</div><h3>${t(n.k)}</h3><p class="text-secondary small mb-3">${t(n.k + 't')}</p><a class="link-more" href="#" data-soon>${t('more2')} ${ICON('arrow', 'i-arrow')}</a></div></article></div>`;
    });
    let slides = '', dots = '';
    for (let i = 0, s = 0; i < cards.length; i += per, s++) {
      slides += `<div class="carousel-item ${s === 0 ? 'active' : ''}"><div class="row g-4 row-cols-1 row-cols-sm-2 row-cols-lg-3">${cards.slice(i, i + per).join('')}</div></div>`;
      dots += `<button type="button" data-bs-target="#newsCarousel" data-bs-slide-to="${s}" class="${s === 0 ? 'active' : ''}" aria-label="${s + 1}"></button>`;
    }
    $('#newsInner').innerHTML = slides; $('#newsDots').innerHTML = dots;
    const inst = bootstrap.Carousel.getInstance($('#newsCarousel')); if (inst) inst.dispose();
    new bootstrap.Carousel($('#newsCarousel'), { interval: false, ride: false });
    buildTiles($('#newsInner'));
  }
  let rsT; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { const per = innerWidth >= 992 ? 3 : innerWidth >= 576 ? 2 : 1; if (per !== perSlide) renderNews(); }, 200); });

  /* ---------- Mağaza + səbət ---------- */
  const PRODUCTS = [
    { id: 1, k: 'pd1', p: 18, tile: 'brush', c: 1 }, { id: 2, k: 'pd2', p: 12, tile: 'gift', c: 4 }, { id: 3, k: 'pd3', p: 8, tile: 'mail', c: 2 },
    { id: 4, k: 'pd4', p: 6, tile: 'book', c: 3 }, { id: 5, k: 'pd5', p: 4, tile: 'heart', c: 4 }, { id: 6, k: 'pd6', p: 25, tile: 'gift', c: 2 }
  ];
  let cart = store.get('uy-cart', {});
  function renderShop() {
    $('#shopGrid').innerHTML = PRODUCTS.map((p, i) => `<div class="col-6 col-lg-4 col-xl-2 reveal in"><article class="card-x product"><div class="thumb"><div class="media-art" data-tile="${p.tile}" data-c="${p.c}"></div></div><div class="body"><h3>${t(p.k)}</h3><div class="d-flex align-items-center justify-content-between mt-2 gap-2 flex-wrap"><span class="price">${p.p} AZN</span><button class="btn btn-red" data-add="${p.id}" type="button" aria-label="${t('addCart')}">${ICON('plus')}<span class="d-none d-md-inline"> ${t('addCart')}</span></button></div></div></article></div>`).join('');
    buildTiles($('#shopGrid'));
    $$('[data-add]').forEach(b => b.addEventListener('click', () => { cart[b.dataset.add] = (cart[b.dataset.add] || 0) + 1; saveCart(); toast(t('added')); }));
  }
  function saveCart() { store.set('uy-cart', cart); renderCart(); }
  function renderCart() {
    const ids = Object.keys(cart).filter(id => cart[id] > 0);
    const count = ids.reduce((s, id) => s + cart[id], 0);
    $('#cartCount').textContent = count; $('#cartCount').style.display = count ? '' : 'none';
    let total = 0;
    $('#cartItems').innerHTML = ids.length ? ids.map(id => {
      const p = PRODUCTS.find(x => x.id == id); if (!p) return ''; total += p.p * cart[id];
      return `<div class="cart-line"><div class="t">${ICON(p.tile)}</div><div class="flex-grow-1"><b>${t(p.k)}</b><div class="text-secondary small">${p.p} AZN</div></div><div class="qty"><button data-q="-1" data-id="${id}" aria-label="-">−</button><span class="px-1 fw-bold">${cart[id]}</span><button data-q="1" data-id="${id}" aria-label="+">+</button></div></div>`;
    }).join('') : `<p class="text-secondary text-center mt-5">${t('cartEmpty')}</p>`;
    $('#cartTotal').textContent = total + ' AZN';
    $('#checkoutBtn').disabled = !ids.length;
    $$('[data-q]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.id; cart[id] = Math.max(0, (cart[id] || 0) + +b.dataset.q); if (!cart[id]) delete cart[id]; saveCart(); }));
  }
  $('#checkoutBtn').addEventListener('click', () => { cart = {}; saveCart(); bootstrap.Offcanvas.getOrCreateInstance($('#cartCanvas')).hide(); toast(t('orderok')); });

  /* ---------- İanə ---------- */
  let freq = 'once';
  const amtInput = $('#customAmount');
  function updDonate() {
    const n = Math.max(0, +amtInput.value || 0);
    $('#donSum').textContent = n + ' AZN';
    $('#impactText').textContent = t(freq === 'once' ? 'impOnce' : 'impMonth', { n });
    $$('#amounts .amount').forEach(b => b.classList.toggle('active', +b.dataset.v === n));
  }
  $$('#amounts .amount').forEach(b => b.addEventListener('click', () => { amtInput.value = b.dataset.v; updDonate(); }));
  amtInput.addEventListener('input', updDonate);
  $$('.seg button').forEach(b => b.addEventListener('click', () => { $$('.seg button').forEach(x => x.classList.remove('active')); b.classList.add('active'); freq = b.dataset.freq; updDonate(); }));
  $('#donateForm').addEventListener('submit', e => {
    e.preventDefault(); const f = e.currentTarget; f.classList.add('was-validated');
    if (!f.checkValidity() || +amtInput.value < 1) return;
    toast(t('okd')); f.reset(); f.classList.remove('was-validated'); amtInput.value = 25; updDonate();
  });

  /* ---------- Formalar ---------- */
  $$('.form-join').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    toast(t(f.dataset.msg || 'ok1')); f.reset(); f.classList.remove('was-validated');
  }));
  $('#nlForm').addEventListener('submit', e => {
    e.preventDefault(); const i = $('#nlEmail');
    if (!i.checkValidity() || !i.value) { i.focus(); return; }
    toast(t('oknl')); i.value = '';
  });

  /* ---------- Tab keçidləri (menyudan) ---------- */
  function goTab(id) {
    const btn = document.querySelector(`[data-bs-target="#${id}"]`);
    if (btn) bootstrap.Tab.getOrCreateInstance(btn).show();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-tabgo],[data-jointab]');
    if (a) goTab(a.dataset.tabgo || a.dataset.jointab);
    const s = e.target.closest('[data-soon]');
    if (s) { e.preventDefault(); toast(t('soon')); }
    const v = e.target.closest('[data-video]');
    if (v) toast(t('soon'));
    const g = e.target.closest('[data-light]');
    if (g) {
      const src = g.querySelector('.media-art'); const art = $('#lightArt'); art.innerHTML = '';
      const c = document.createElement('div'); c.className = 'media-art'; c.dataset.tile = src.dataset.tile; c.dataset.c = src.dataset.c; art.appendChild(c); buildTiles(art);
      bootstrap.Modal.getOrCreateInstance($('#lightbox')).show();
    }
  });

  /* ---------- Axtarış ---------- */
  const sInput = $('#searchInput'), sRes = $('#searchResults');
  function buildIndex() {
    const idx = [];
    $$('main section[id]').forEach(sec => {
      const h = sec.querySelector('h2'); const secName = h ? h.textContent.trim() : sec.id;
      if (h) idx.push({ title: secName, sub: '', id: sec.id });
      $$('h3', sec).forEach(x => { const tt = x.textContent.trim(); if (tt) idx.push({ title: tt, sub: secName, id: sec.id }); });
    });
    return idx;
  }
  function doSearch() {
    const q = sInput.value.trim().toLowerCase();
    if (!q) { sRes.innerHTML = `<div class="search-empty">${t('searchHint')}</div>`; return; }
    const res = buildIndex().filter(x => (x.title + ' ' + x.sub).toLowerCase().includes(q)).slice(0, 12);
    sRes.innerHTML = res.length ? res.map(r => `<a href="#${r.id}" data-dismiss-search><span class="ico-badge" style="width:38px;height:38px;font-size:1rem;border-radius:10px">${ICON('search')}</span><span>${r.title}<small>${r.sub}</small></span></a>`).join('') : `<div class="search-empty">${t('searchNone')}</div>`;
  }
  sInput.addEventListener('input', doSearch);
  sRes.addEventListener('click', e => { if (e.target.closest('[data-dismiss-search]')) bootstrap.Modal.getInstance($('#searchModal')).hide(); });
  $('#searchModal').addEventListener('shown.bs.modal', () => { sInput.focus(); doSearch(); });

  /* ---------- Hamısını çək ---------- */
  function renderAll() {
    renderSteps(); renderReports(); renderPartners(); renderNews(); renderShop(); renderCart(); updDonate(); buildTiles(); doSearch();
  }
  buildTiles();
  const saved = store.get('uy-lang', 'az');
  if (D[saved] && saved !== 'az') { lang = saved; applyStatic(); }
  else { applyStatic(); }
  renderAll();
})();