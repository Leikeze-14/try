/* ==========================================================================
   Toybox Lane — Details page logic (details.js)
   Depends on window.TL from app.js
   ========================================================================== */

(function () {
  function getIdFromUrl() {
    return new URLSearchParams(location.search).get('id');
  }

  function renderNotFound() {
    TL.qs('#detailsContent').innerHTML = `
      <div class="empty-state">
        <span class="emoji">🔍</span>
        <h4>We couldn't find that toy</h4>
        <p>It may have been removed from the catalog.</p>
        <a href="catalog.html" class="btn btn-tl-primary mt-2">Back to Catalog</a>
      </div>`;
  }

  function render(toy, allToys) {
    document.title = `${toy.name} — Toybox Lane`;
    const stock = TL.stockInfo(toy.stock);
    const meta = TL.categoryMeta(toy.category);

    TL.qs('#breadcrumbCategory').textContent = toy.category;
    TL.qs('#breadcrumbCategory').href = `catalog.html?category=${encodeURIComponent(toy.category)}`;
    TL.qs('#breadcrumbName').textContent = toy.name;

    TL.qs('#detailsContent').innerHTML = `
      <div class="col-lg-6 fade-in-up is-visible">
        <div class="details-media text-center">
          ${TL.isNewArrival(toy.dateAdded) ? '<span class="badge-new" style="position:static; display:inline-block; margin-bottom:1rem;">NEW ARRIVAL</span>' : ''}
          <img src="${TL.escapeHtml(toy.image)}" alt="${TL.escapeHtml(toy.name)}">
        </div>
      </div>
      <div class="col-lg-6 fade-in-up is-visible">
        <div class="toy-card-category mb-2" style="color:${meta.color}">
          <i class="bi ${meta.icon} me-1"></i>${TL.escapeHtml(toy.category)}
        </div>
        <h1 class="mb-1">${TL.escapeHtml(toy.name)}</h1>
        <p class="text-muted mb-3">by <strong>${TL.escapeHtml(toy.brand)}</strong></p>

        <div class="d-flex align-items-center gap-3 mb-4 flex-wrap">
          <span class="price-tag tag-lg">${TL.money(toy.price)}</span>
          <span class="stock-pill ${stock.cls}" style="font-size:0.9rem; padding:8px 16px;">${stock.label}</span>
        </div>

        <p class="mb-4" style="color:var(--ink-soft); font-size:1.03rem; line-height:1.7;">${TL.escapeHtml(toy.description)}</p>

        <div class="mb-4">
          <div class="spec-row"><span>Brand</span><span>${TL.escapeHtml(toy.brand)}</span></div>
          <div class="spec-row"><span>Category</span><span>${TL.escapeHtml(toy.category)}</span></div>
          <div class="spec-row"><span>Recommended age</span><span>${TL.escapeHtml(toy.ageRange || '—')}</span></div>
          <div class="spec-row"><span>Stock on hand</span><span>${Number(toy.stock) || 0} units</span></div>
          <div class="spec-row"><span>Added</span><span>${toy.dateAdded ? new Date(toy.dateAdded).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}</span></div>
        </div>

        <div class="d-flex gap-2 flex-wrap">
          <a href="catalog.html" class="btn btn-tl-outline"><i class="bi bi-arrow-left me-1"></i>Back to Catalog</a>
          <a href="catalog.html?category=${encodeURIComponent(toy.category)}" class="btn btn-tl-sky">More in ${TL.escapeHtml(toy.category)}</a>
        </div>
      </div>`;

    const related = allToys
      .filter((t) => t.id !== toy.id && t.category === toy.category)
      .slice(0, 4);
    const relatedFallback = related.length ? related : allToys.filter((t) => t.id !== toy.id).slice(0, 4);

    const relatedSection = TL.qs('#relatedToys');
    if (relatedFallback.length) {
      relatedSection.innerHTML = relatedFallback.map(TL.toyCardHtml).join('');
      TL.observeNew(relatedSection);
    } else {
      TL.qs('#relatedWrapper').classList.add('d-none');
    }
  }

  async function init() {
    const id = getIdFromUrl();
    if (!id) { renderNotFound(); return; }
    try {
      const toys = await TL.getToys();
      const toy = toys.find((t) => t.id === id);
      if (!toy) { renderNotFound(); return; }
      render(toy, toys);
    } catch (err) {
      console.error(err);
      renderNotFound();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
