/* ==========================================================================
   Toybox Lane — Shared utilities (app.js)
   Loaded on every page. Provides:
   - TL.getToys()          shared data access (localStorage override + toys.json)
   - Navbar / search / footer / scroll behaviors
   - Home page rendering (featured, categories, new arrivals) when present
   ========================================================================== */

window.TL = (function () {
  const DATA_URL = 'data/toys.json';
  const STORAGE_KEY = 'toystore_toys';

  /** Category -> {icon (bootstrap-icons class), color} */
  const CATEGORY_META = {
    'Building Sets':   { icon: 'bi-bricks',          color: 'var(--cherry)' },
    'Action Figures':  { icon: 'bi-robot',           color: 'var(--sky)' },
    'Dolls':           { icon: 'bi-emoji-smile',     color: 'var(--cherry)' },
    'Plush Toys':      { icon: 'bi-heart-fill',      color: 'var(--marigold-dark)' },
    'Vehicles':        { icon: 'bi-truck',           color: 'var(--sky)' },
    'Puzzles & Games': { icon: 'bi-puzzle-fill',     color: 'var(--grass-dark)' },
    'Outdoor Play':    { icon: 'bi-brightness-high', color: 'var(--marigold-dark)' },
    'Educational':     { icon: 'bi-mortarboard-fill',color: 'var(--sky-dark)' }
  };
  const DEFAULT_META = { icon: 'bi-gift-fill', color: 'var(--cherry)' };

  function categoryMeta(cat) {
    return CATEGORY_META[cat] || DEFAULT_META;
  }

  function money(n) {
    const num = Number(n);
    return '$' + (isNaN(num) ? '0.00' : num.toFixed(2));
  }

  function stockInfo(stock) {
    const s = Number(stock) || 0;
    if (s <= 0) return { label: 'Out of stock', cls: 'out' };
    if (s <= 5) return { label: `Only ${s} left`, cls: 'low' };
    return { label: 'In stock', cls: 'in' };
  }

  function isNewArrival(dateAdded) {
    if (!dateAdded) return false;
    const added = new Date(dateAdded);
    const diffDays = (Date.now() - added.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays <= 30;
  }

  function readLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('Toybox Lane: could not read local admin data', e);
      return null;
    }
  }

  /** Buyer-facing pages: prefer admin's in-browser edits, else load toys.json fresh. */
  async function getToys() {
    const local = readLocal();
    if (local && Array.isArray(local) && local.length) {
      return local;
    }
    const res = await fetch(DATA_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('Could not load toys.json');
    return res.json();
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

  function debounce(fn, delay) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay || 250);
    };
  }

  /* ---------------- toy card markup (shared by home + catalog + related) --- */
  function toyCardHtml(toy) {
    const stock = stockInfo(toy.stock);
    const badges = [];
    if (isNewArrival(toy.dateAdded)) badges.push('<span class="badge-new">NEW</span>');
    if (stock.cls === 'low') badges.push('<span class="badge-lowstock">Almost gone</span>');
    return `
    <div class="col-sm-6 col-lg-4 col-xl-3 fade-in-up">
      <div class="toy-card">
        <div class="toy-card-media">
          ${badges.join('')}
          <img src="${escapeHtml(toy.image)}" alt="${escapeHtml(toy.name)}" loading="lazy">
        </div>
        <div class="toy-card-body">
          <div class="toy-card-category">${escapeHtml(toy.category)}</div>
          <div class="toy-card-title">${escapeHtml(toy.name)}</div>
          <div class="toy-card-brand">by ${escapeHtml(toy.brand)}</div>
          <div class="toy-card-footer">
            <span class="price-tag">${money(toy.price)}</span>
            <span class="stock-pill ${stock.cls}">${stock.label}</span>
          </div>
          <a href="details.html?id=${encodeURIComponent(toy.id)}" class="btn-view-details">View Details</a>
        </div>
      </div>
    </div>`;
  }

  /* ---------------------------- Navbar / search ---------------------------- */
  function initNavbarActiveLink() {
    const page = (location.pathname.split('/').pop() || 'index.html');
    qsa('.tl-navbar .nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (href === page || (page === '' && href === 'index.html')) {
        link.classList.add('active');
      }
    });
  }

  function initSearchForms() {
    qsa('.tl-search-form').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input[type="search"], input[name="q"]');
        const value = input ? input.value.trim() : '';
        window.location.href = 'catalog.html' + (value ? `?q=${encodeURIComponent(value)}` : '');
      });
    });
  }

  /* ------------------------------- Back to top ------------------------------ */
  function initBackToTop() {
    const btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<i class="bi bi-arrow-up-short fs-4"></i>';
    document.body.appendChild(btn);
    window.addEventListener('scroll', debounce(() => {
      btn.classList.toggle('show', window.scrollY > 500);
    }, 100));
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* -------------------------------- Fade-in ---------------------------------- */
  function initFadeIn() {
    const items = qsa('.fade-in-up');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => obs.observe(el));
  }

  /** Re-observe newly injected .fade-in-up nodes (call after re-rendering a grid) */
  function observeNew(container) {
    qsa('.fade-in-up', container).forEach((el, i) => {
      setTimeout(() => el.classList.add('is-visible'), i * 40);
    });
  }

  function initFooterYear() {
    qsa('.tl-year').forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ------------------------------ Home page bits ----------------------------- */
  async function renderHome() {
    const featuredEl = qs('#featuredToys');
    const newArrivalsEl = qs('#newArrivalsToys');
    const categoryEl = qs('#categoryGrid');
    if (!featuredEl && !newArrivalsEl && !categoryEl) return;

    try {
      const toys = await getToys();

      if (featuredEl) {
        const featured = toys.filter((t) => t.featured).slice(0, 4);
        const list = featured.length ? featured : toys.slice(0, 4);
        featuredEl.innerHTML = list.map(toyCardHtml).join('');
      }

      if (newArrivalsEl) {
        const sorted = [...toys].sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
        newArrivalsEl.innerHTML = sorted.slice(0, 4).map(toyCardHtml).join('');
      }

      if (categoryEl) {
        const counts = {};
        toys.forEach((t) => { counts[t.category] = (counts[t.category] || 0) + 1; });
        const cats = Object.keys(counts).sort();
        categoryEl.innerHTML = cats.map((cat, i) => {
          const meta = categoryMeta(cat);
          const rot = (i % 2 === 0 ? -3 : 3);
          return `
          <div class="col-6 col-md-3 fade-in-up">
            <a href="catalog.html?category=${encodeURIComponent(cat)}" class="cat-tile" style="--rot:${rot}deg">
              <span class="cat-icon" style="background:${meta.color}"><i class="bi ${meta.icon}"></i></span>
              <div class="cat-name">${escapeHtml(cat)}</div>
              <div class="cat-count">${counts[cat]} toys</div>
            </a>
          </div>`;
        }).join('');
      }

      observeNew(document);
    } catch (err) {
      console.error(err);
      if (featuredEl) featuredEl.innerHTML = '<p class="text-center text-muted">Toys could not be loaded right now.</p>';
    }
  }

  function init() {
    initNavbarActiveLink();
    initSearchForms();
    initBackToTop();
    initFooterYear();
    renderHome().then(initFadeIn);
    // If page has no home containers, still run fade-in for static content
    if (!qs('#featuredToys') && !qs('#newArrivalsToys') && !qs('#categoryGrid')) {
      initFadeIn();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    getToys, categoryMeta, money, stockInfo, isNewArrival,
    escapeHtml, qs, qsa, debounce, toyCardHtml, observeNew,
    STORAGE_KEY_NAME: STORAGE_KEY, DATA_URL_NAME: DATA_URL
  };
})();
