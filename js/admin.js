/* ==========================================================================
   Toybox Lane — Admin panel logic (admin.js)
   Everything here runs entirely in the browser. There is no server, so:
   - Edits are saved to this browser's LocalStorage only.
   - The staff access code below is a light deterrent for casual visitors,
     NOT real security — anyone who views this file's source can read it.
     Do not store anything truly sensitive in this catalog.
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'toystore_toys';
  const AUTH_KEY = 'toystore_admin_auth';
  const ADMIN_CODE = 'toybox2026';

  let toys = [];
  let editingId = null;
  let pendingImageData = null;

  /* ------------------------------- Auth gate -------------------------------- */
  function isAuthed() { return sessionStorage.getItem(AUTH_KEY) === 'true'; }

  function initLogin() {
    const loginScreen = TL.qs('#adminLogin');
    const panel = TL.qs('#adminPanel');
    if (isAuthed()) {
      loginScreen.classList.add('d-none');
      panel.classList.remove('d-none');
      boot();
      return;
    }
    loginScreen.classList.remove('d-none');
    panel.classList.add('d-none');

    TL.qs('#adminLoginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = TL.qs('#adminCodeInput').value.trim();
      if (val === ADMIN_CODE) {
        sessionStorage.setItem(AUTH_KEY, 'true');
        loginScreen.classList.add('d-none');
        panel.classList.remove('d-none');
        boot();
      } else {
        TL.qs('#adminLoginError').classList.remove('d-none');
      }
    });
  }

  /* -------------------------------- Data I/O -------------------------------- */
  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toys));
  }

  async function loadWorkingCopy() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try { return JSON.parse(raw); } catch (e) { /* fall through */ }
    }
    const res = await fetch('data/toys.json', { cache: 'no-store' });
    const data = await res.json();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  }

  function slugify(str) {
    return String(str).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  function generateId(name) {
    const base = 'toy-' + (slugify(name) || 'item');
    let candidate = base;
    let n = 1;
    while (toys.some((t) => t.id === candidate)) {
      candidate = `${base}-${n++}`;
    }
    return candidate;
  }

  /* -------------------------------- Rendering -------------------------------- */
  function renderStats() {
    const totalToys = toys.length;
    const totalUnits = toys.reduce((sum, t) => sum + (Number(t.stock) || 0), 0);
    const lowStock = toys.filter((t) => Number(t.stock) > 0 && Number(t.stock) <= 5).length;
    const outStock = toys.filter((t) => Number(t.stock) <= 0).length;
    TL.qs('#statTotal').textContent = totalToys;
    TL.qs('#statUnits').textContent = totalUnits;
    TL.qs('#statLow').textContent = lowStock;
    TL.qs('#statOut').textContent = outStock;
  }

  function renderTable() {
    const tbody = TL.qs('#adminTableBody');
    const search = (TL.qs('#adminSearchInput')?.value || '').toLowerCase();
    const filtered = toys.filter((t) =>
      !search || t.name.toLowerCase().includes(search) || t.brand.toLowerCase().includes(search) || t.category.toLowerCase().includes(search)
    );

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-5">No toys match your search.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((t) => `
      <tr>
        <td><img src="${TL.escapeHtml(t.image)}" class="admin-thumb" alt=""></td>
        <td>
          <div class="fw-semibold">${TL.escapeHtml(t.name)}</div>
          <div class="text-muted small">${TL.escapeHtml(t.id)}</div>
        </td>
        <td>${TL.escapeHtml(t.brand)}</td>
        <td>${TL.escapeHtml(t.category)}</td>
        <td>${TL.money(t.price)}</td>
        <td>${Number(t.stock) || 0}</td>
        <td>${t.featured ? '<span class="badge rounded-pill" style="background:var(--marigold); color:var(--ink);">Featured</span>' : ''}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-tl-sky me-1 edit-btn" data-id="${TL.escapeHtml(t.id)}"><i class="bi bi-pencil-fill"></i></button>
          <button class="btn btn-sm btn-outline-danger delete-btn" data-id="${TL.escapeHtml(t.id)}"><i class="bi bi-trash3-fill"></i></button>
        </td>
      </tr>`).join('');

    TL.qsa('.edit-btn', tbody).forEach((btn) => btn.addEventListener('click', () => openEditModal(btn.dataset.id)));
    TL.qsa('.delete-btn', tbody).forEach((btn) => btn.addEventListener('click', () => confirmDelete(btn.dataset.id)));
  }

  function refreshCategoryDatalist() {
    const list = TL.qs('#categoryOptions');
    const cats = [...new Set(toys.map((t) => t.category))].sort();
    list.innerHTML = cats.map((c) => `<option value="${TL.escapeHtml(c)}">`).join('');
  }

  function renderAll() {
    renderStats();
    renderTable();
    refreshCategoryDatalist();
  }

  /* -------------------------------- Modal form -------------------------------- */
  const form = () => TL.qs('#toyForm');

  function resetForm() {
    form().reset();
    editingId = null;
    pendingImageData = null;
    TL.qs('#imagePreview').classList.add('d-none');
    TL.qs('#imagePreview').src = '';
    TL.qs('#toyModalLabel').textContent = 'Add a New Toy';
    TL.qs('#toyIdField').value = '';
    TL.qs('#dateAddedField').value = new Date().toISOString().slice(0, 10);
  }

  function openAddModal() {
    resetForm();
    new bootstrap.Modal(TL.qs('#toyModal')).show();
  }

  function openEditModal(id) {
    const toy = toys.find((t) => t.id === id);
    if (!toy) return;
    resetForm();
    editingId = id;
    TL.qs('#toyModalLabel').textContent = `Edit "${toy.name}"`;
    TL.qs('#toyIdField').value = toy.id;
    TL.qs('#nameField').value = toy.name;
    TL.qs('#brandField').value = toy.brand;
    TL.qs('#categoryField').value = toy.category;
    TL.qs('#priceField').value = toy.price;
    TL.qs('#stockField').value = toy.stock;
    TL.qs('#ageField').value = toy.ageRange || '';
    TL.qs('#descriptionField').value = toy.description || '';
    TL.qs('#dateAddedField').value = (toy.dateAdded || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    TL.qs('#featuredField').checked = !!toy.featured;
    if (toy.image) {
      pendingImageData = toy.image;
      TL.qs('#imagePreview').src = toy.image;
      TL.qs('#imagePreview').classList.remove('d-none');
    }
    new bootstrap.Modal(TL.qs('#toyModal')).show();
  }

  function initImageUpload() {
    const dropZone = TL.qs('#imageDropZone');
    const fileInput = TL.qs('#imageFileInput');
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        alert('Please choose an image file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        pendingImageData = e.target.result;
        TL.qs('#imagePreview').src = pendingImageData;
        TL.qs('#imagePreview').classList.remove('d-none');
      };
      reader.readAsDataURL(file);
    });
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const name = TL.qs('#nameField').value.trim();
    const brand = TL.qs('#brandField').value.trim();
    const category = TL.qs('#categoryField').value.trim();
    const price = parseFloat(TL.qs('#priceField').value);
    const stock = parseInt(TL.qs('#stockField').value, 10);

    if (!name || !brand || !category || isNaN(price) || price < 0 || isNaN(stock) || stock < 0) {
      TL.qs('#formValidationMsg').classList.remove('d-none');
      return;
    }
    TL.qs('#formValidationMsg').classList.add('d-none');

    const toyData = {
      id: editingId || generateId(name),
      name, brand, category,
      price: Math.round(price * 100) / 100,
      stock,
      ageRange: TL.qs('#ageField').value.trim() || '—',
      description: TL.qs('#descriptionField').value.trim(),
      image: pendingImageData || 'images/placeholder.svg',
      featured: TL.qs('#featuredField').checked,
      dateAdded: TL.qs('#dateAddedField').value || new Date().toISOString().slice(0, 10)
    };

    if (editingId) {
      const idx = toys.findIndex((t) => t.id === editingId);
      toys[idx] = toyData;
    } else {
      toys.unshift(toyData);
    }

    persist();
    renderAll();
    bootstrap.Modal.getInstance(TL.qs('#toyModal')).hide();
    toast(editingId ? 'Toy updated' : 'Toy added');
  }

  function confirmDelete(id) {
    const toy = toys.find((t) => t.id === id);
    if (!toy) return;
    TL.qs('#deleteToyName').textContent = toy.name;
    TL.qs('#confirmDeleteBtn').dataset.id = id;
    new bootstrap.Modal(TL.qs('#deleteModal')).show();
  }

  function doDelete() {
    const id = TL.qs('#confirmDeleteBtn').dataset.id;
    toys = toys.filter((t) => t.id !== id);
    persist();
    renderAll();
    bootstrap.Modal.getInstance(TL.qs('#deleteModal')).hide();
    toast('Toy deleted');
  }

  /* -------------------------------- Export / reset -------------------------------- */
  function exportJson() {
    const blob = new Blob([JSON.stringify(toys, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'toys.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('toys.json downloaded — replace it in your repo\'s /data folder and push to publish.');
  }

  async function resetToPublished() {
    if (!confirm('This will discard all local admin edits and reload the published data/toys.json. Continue?')) return;
    const res = await fetch('data/toys.json', { cache: 'no-store' });
    toys = await res.json();
    persist();
    renderAll();
    toast('Reverted to published toys.json');
  }

  /* -------------------------------- Toasts -------------------------------- */
  function toast(msg) {
    const el = TL.qs('#adminToast');
    TL.qs('#adminToastBody').textContent = msg;
    new bootstrap.Toast(el, { delay: 3200 }).show();
  }

  /* -------------------------------- Boot -------------------------------- */
  async function boot() {
    try {
      toys = await loadWorkingCopy();
    } catch (err) {
      console.error(err);
      toys = [];
    }
    renderAll();

    TL.qs('#addToyBtn').addEventListener('click', openAddModal);
    TL.qs('#toyModal').addEventListener('hidden.bs.modal', resetForm);
    form().addEventListener('submit', handleFormSubmit);
    TL.qs('#confirmDeleteBtn').addEventListener('click', doDelete);
    TL.qs('#exportJsonBtn').addEventListener('click', exportJson);
    TL.qs('#resetDataBtn').addEventListener('click', resetToPublished);
    TL.qs('#adminSearchInput').addEventListener('input', TL.debounce(renderTable, 150));
    TL.qs('#logoutBtn').addEventListener('click', () => {
      sessionStorage.removeItem(AUTH_KEY);
      location.reload();
    });
    initImageUpload();
  }

  document.addEventListener('DOMContentLoaded', initLogin);
})();
