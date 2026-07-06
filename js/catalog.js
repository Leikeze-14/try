/* ==========================================================================
   Toybox Lane — Catalog page logic (catalog.js)
   Depends on window.TL from app.js
   ========================================================================== */

(function () {
  let ALL_TOYS = [];
  let PRICE_BOUNDS = { min: 0, max: 100 };

  const state = {
    q: '',
    categories: new Set(),
    brands: new Set(),
    maxPrice: null,
    sort: 'newest'
  };

  function grid() { return TL.qs('#catalogGrid'); }

  function readQueryParams() {
    const params = new URLSearchParams(location.search);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('category')) state.categories.add(params.get('category'));
    if (params.get('brand')) state.brands.add(params.get('brand'));
    if (params.get('sort')) state.sort = params.get('sort');
  }

  function buildFilterPanel() {
    const categories = [...new Set(ALL_TOYS.map((t) => t.category))].sort();
    const brands = [...new Set(ALL_TOYS.map((t) => t.brand))].sort();
    const prices = ALL_TOYS.map((t) => Number(t.price) || 0);
    PRICE_BOUNDS.min = Math.floor(Math.min(...prices));
    PRICE_BOUNDS.max = Math.ceil(Math.max(...prices));

    const catBox = TL.qs('#categoryFilters');
    catBox.innerHTML = categories.map((c) => `
      <div class="form-check">
        <input class="form-check-input cat-check" type="checkbox" value="${TL.escapeHtml(c)}" id="cat-${slug(c)}" ${state.categories.has(c) ? 'checked' : ''}>
        <label class="form-check-label" for="cat-${slug(c)}">${TL.escapeHtml(c)}</label>
      </div>`).join('');

    const brandBox = TL.qs('#brandFilters');
    brandBox.innerHTML = brands.map((b) => `
      <div class="form-check">
        <input class="form-check-input brand-check" type="checkbox" value="${TL.escapeHtml(b)}" id="brand-${slug(b)}" ${state.brands.has(b) ? 'checked' : ''}>
        <label class="form-check-label" for="brand-${slug(b)}">${TL.escapeHtml(b)}</label>
      </div>`).join('');

    const range = TL.qs('#priceRange');
    range.min = PRICE_BOUNDS.min;
    range.max = PRICE_BOUNDS.max;
    range.value = state.maxPrice ?? PRICE_BOUNDS.max;
    state.maxPrice = Number(range.value);
    TL.qs('#priceRangeLabel').textContent = `${TL.money(PRICE_BOUNDS.min)} – ${TL.money(range.value)}`;

    catBox.addEventListener('change', onFilterChange);
    brandBox.addEventListener('change', onFilterChange);
    range.addEventListener('input', () => {
      state.maxPrice = Number(range.value);
      TL.qs('#priceRangeLabel').textContent = `${TL.money(PRICE_BOUNDS.min)} – ${TL.money(range.value)}`;
      applyFilters();
    });
  }

  function slug(str) { return String(str).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }

  function onFilterChange() {
    state.categories = new Set(TL.qsa('.cat-check:checked').map((el) => el.value));
    state.brands = new Set(TL.qsa('.brand-check:checked').map((el) => el.value));
    applyFilters();
  }

  function matches(toy) {
    if (state.q) {
      const q = state.q.toLowerCase();
      if (!toy.name.toLowerCase().includes(q) && !toy.brand.toLowerCase().includes(q)) return false;
    }
    if (state.categories.size && !state.categories.has(toy.category)) return false;
    if (state.brands.size && !state.brands.has(toy.brand)) return false;
    if (state.maxPrice != null && Number(toy.price) > state.maxPrice) return false;
    return true;
  }

  function sortToys(list) {
    const arr = [...list];
    switch (state.sort) {
      case 'price-asc': return arr.sort((a, b) => a.price - b.price);
      case 'price-desc': return arr.sort((a, b) => b.price - a.price);
      case 'name-asc': return arr.sort((a, b) => a.name.localeCompare(b.name));
      case 'name-desc': return arr.sort((a, b) => b.name.localeCompare(a.name));
      case 'newest':
      default:
        return arr.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
    }
  }

  function applyFilters() {
    const filtered = sortToys(ALL_TOYS.filter(matches));
    grid().innerHTML = filtered.length
      ? filtered.map(TL.toyCardHtml).join('')
      : `<div class="col-12"><div class="empty-state"><span class="emoji">🧸</span><h4>No toys match those filters</h4><p>Try widening your search or clearing a filter.</p><button class="btn btn-tl-outline mt-2" id="clearFiltersBtn">Clear all filters</button></div></div>`;

    TL.qs('#resultCount').textContent = `${filtered.length} toy${filtered.length === 1 ? '' : 's'} found`;
    TL.observeNew(grid());

    const clearBtn = TL.qs('#clearFiltersBtn');
    if (clearBtn) clearBtn.addEventListener('click', clearAllFilters);

    syncUrl();
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.sort !== 'newest') params.set('sort', state.sort);
    history.replaceState(null, '', params.toString() ? `?${params}` : location.pathname);
  }

  function clearAllFilters() {
    state.categories.clear();
    state.brands.clear();
    state.maxPrice = PRICE_BOUNDS.max;
    state.q = '';
    TL.qs('#catalogSearchInput').value = '';
    TL.qs('#priceRange').value = PRICE_BOUNDS.max;
    TL.qs('#priceRangeLabel').textContent = `${TL.money(PRICE_BOUNDS.min)} – ${TL.money(PRICE_BOUNDS.max)}`;
    TL.qsa('.cat-check, .brand-check').forEach((el) => { el.checked = false; });
    applyFilters();
  }

  function initSearchAndSort() {
    const searchInput = TL.qs('#catalogSearchInput');
    searchInput.value = state.q;
    searchInput.addEventListener('input', TL.debounce((e) => {
      state.q = e.target.value.trim();
      applyFilters();
    }, 200));

    const sortSelect = TL.qs('#sortSelect');
    sortSelect.value = state.sort;
    sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      applyFilters();
    });

    TL.qs('#clearFiltersTop')?.addEventListener('click', clearAllFilters);
  }

  async function init() {
    readQueryParams();
    try {
      ALL_TOYS = await TL.getToys();
      buildFilterPanel();
      initSearchAndSort();
      applyFilters();
    } catch (err) {
      console.error(err);
      grid().innerHTML = `<div class="col-12"><div class="empty-state"><span class="emoji">⚠️</span><h4>Toys could not be loaded</h4><p>Please refresh the page to try again.</p></div></div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
