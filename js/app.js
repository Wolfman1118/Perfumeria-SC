/* ==========================================================================
   Perfumería SC — app.js
   Render de productos, navegación entre vistas (SPA) y utilidades UI.
   Nota: el estado del carrito vive en memoria (ver cart.js) durante la
   sesión de la pestaña — no se usa localStorage.
   ========================================================================== */

const money = (n) => '$' + Math.round(n).toLocaleString('es-CO');
const GENDER_LABELS = { dama: 'Mujer', caballero: 'Hombre', unisex: 'Unisex' };
const CATEGORY_LABELS = { arabes: 'Árabes', nicho: 'Nicho' };
const REPLICA_OPTIONS = [
  { size: 30, price: 13000 },
  { size: 60, price: 24000 },
  { size: 100, price: 32000 },
];

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

/* ---------------------------------- Product card ---------------------------------- */
function productCardHTML(p, delay){
  const hasPrice = Number.isFinite(p.price);
  const details = [
    GENDER_LABELS[p.gender] || p.gender,
    p.brand,
    CATEGORY_LABELS[p.category],
  ].filter(Boolean).join(' | ');
  const action = hasPrice
    ? `<button type="button" class="add-btn" aria-label="Añadir ${escapeHtml(p.name)} al carrito" data-add="${p.id}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6h15l-1.5 9h-12L6 3H3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="21" r="1.4" fill="currentColor"/><circle cx="18" cy="21" r="1.4" fill="currentColor"/></svg>
      </button>`
    : `<a class="consult-btn" href="https://wa.me/573225330116?text=${encodeURIComponent(`Hola, quiero consultar el precio de ${p.name}.`)}" target="_blank" rel="noopener noreferrer">Consultar</a>`;
  return `
  <article class="product-card" style="animation-delay:${delay}ms" data-product-id="${p.id}" tabindex="0" aria-label="Ver detalles de ${escapeHtml(p.name)}">
    <div class="product-media">
      <img class="product-photo" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async">
      ${FEATURED_IDS.includes(p.id) ? '<span class="badge">Destacado</span>' : ''}
    </div>
    <div class="product-body">
      <div class="name">${escapeHtml(p.name)}</div>
      <div class="ml">${escapeHtml(details)}</div>
      <div class="row-bottom">
        <div class="price">${hasPrice ? `${money(p.price)}<br><small>COP</small>` : '<span class="price-inquiry">Consultar precio</span>'}</div>
        ${action}
      </div>
    </div>
  </article>`;
}

/* ---------------------------------- Product details and offers ---------------------------------- */
let activeDetailProduct = null;
let detailPresentation = 'original';
let detailReplicaSize = 30;
let detailQuantity = 1;
let detailPreviousFocus = null;
let detailPreviousOverflow = '';

function getDetailOffer(){
  if (!activeDetailProduct) return { key: '', label: '', price: null };
  if (detailPresentation === 'replica'){
    const option = REPLICA_OPTIONS.find(item => item.size === detailReplicaSize);
    return {
      key: `replica-${detailReplicaSize}`,
      label: `${detailReplicaSize} ml (réplica)`,
      price: option ? option.price : null,
    };
  }
  if (detailPresentation === '1.1'){
    return { key: '1.1', label: '1.1', price: activeDetailProduct.price11 };
  }
  return { key: 'original', label: 'Original', price: activeDetailProduct.price };
}

function updateProductDetail(){
  if (!activeDetailProduct) return;
  const offer = getDetailOffer();
  const hasPrice = Number.isFinite(offer.price);
  const modal = document.getElementById('product-detail-modal');
  const gallery = document.getElementById('detail-gallery');

  document.getElementById('detail-product-image').src = activeDetailProduct.image;
  document.getElementById('detail-product-image').alt = activeDetailProduct.name;
  document.getElementById('detail-brand').textContent = activeDetailProduct.brand || '';
  document.getElementById('detail-name').textContent = activeDetailProduct.name;
  document.getElementById('detail-meta').textContent = [
    GENDER_LABELS[activeDetailProduct.gender] || activeDetailProduct.gender,
    CATEGORY_LABELS[activeDetailProduct.category],
  ].filter(Boolean).join(' | ');
  document.getElementById('detail-offer-label').textContent = offer.label;
  document.getElementById('detail-price').textContent = hasPrice ? money(offer.price) : 'Precio por consultar';
  document.getElementById('detail-quantity').textContent = detailQuantity;
  document.getElementById('replica-size-field').hidden = detailPresentation !== 'replica';
  gallery.classList.toggle('has-vials', detailPresentation === 'replica');

  document.querySelectorAll('[data-presentation]').forEach(button => {
    const isActive = button.dataset.presentation === detailPresentation;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  document.querySelectorAll('[data-replica-size]').forEach(button => {
    const isActive = Number(button.dataset.replicaSize) === detailReplicaSize;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  const addButton = document.getElementById('detail-add');
  const consultLink = document.getElementById('detail-consult');
  document.getElementById('detail-actions').hidden = !hasPrice;
  addButton.hidden = !hasPrice;
  consultLink.hidden = hasPrice;
  if (!hasPrice){
    const message = `Hola, quiero consultar el precio de ${activeDetailProduct.name} (${offer.label}).`;
    consultLink.href = `https://wa.me/573225330116?text=${encodeURIComponent(message)}`;
  }
  modal.setAttribute('aria-label', `Ficha de ${activeDetailProduct.name}`);
}

function openProductDetail(productId){
  const product = PRODUCTS.find(item => item.id === productId);
  if (!product) return;
  activeDetailProduct = product;
  detailPresentation = 'original';
  detailReplicaSize = 30;
  detailQuantity = 1;
  detailPreviousFocus = document.activeElement;
  detailPreviousOverflow = document.body.style.overflow;
  updateProductDetail();
  document.getElementById('product-detail-backdrop').classList.add('open');
  const modal = document.getElementById('product-detail-modal');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.getElementById('detail-close').focus();
}

function closeProductDetail(){
  const modal = document.getElementById('product-detail-modal');
  if (!modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.getElementById('product-detail-backdrop').classList.remove('open');
  document.body.style.overflow = detailPreviousOverflow;
  if (detailPreviousFocus && typeof detailPreviousFocus.focus === 'function') detailPreviousFocus.focus();
  activeDetailProduct = null;
}

function initProductDetail(){
  const modal = document.getElementById('product-detail-modal');
  const backdrop = document.getElementById('product-detail-backdrop');
  const options = document.getElementById('presentation-options');

  document.addEventListener('click', event => {
    const detailButton = event.target.closest('[data-open-detail]');
    if (detailButton){
      openProductDetail(detailButton.dataset.openDetail);
      return;
    }
    const card = event.target.closest('.product-card[data-product-id]');
    if (card && !event.target.closest('button, a, input, select, textarea')){
      openProductDetail(card.dataset.productId);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('open')){
      closeProductDetail();
      return;
    }
    const card = event.target.closest && event.target.closest('.product-card[data-product-id]');
    if (card && event.target === card && (event.key === 'Enter' || event.key === ' ')){
      event.preventDefault();
      openProductDetail(card.dataset.productId);
    }
  });

  document.getElementById('detail-close').addEventListener('click', closeProductDetail);
  backdrop.addEventListener('click', closeProductDetail);
  options.addEventListener('click', event => {
    const button = event.target.closest('[data-presentation]');
    if (!button) return;
    detailPresentation = button.dataset.presentation;
    updateProductDetail();
  });
  document.querySelector('.replica-size-options').addEventListener('click', event => {
    const button = event.target.closest('[data-replica-size]');
    if (!button) return;
    detailReplicaSize = Number(button.dataset.replicaSize);
    updateProductDetail();
  });
  document.getElementById('detail-quantity-minus').addEventListener('click', () => {
    detailQuantity = Math.max(1, detailQuantity - 1);
    updateProductDetail();
  });
  document.getElementById('detail-quantity-plus').addEventListener('click', () => {
    detailQuantity += 1;
    updateProductDetail();
  });
  document.getElementById('detail-add').addEventListener('click', () => {
    const offer = getDetailOffer();
    if (!activeDetailProduct || !Number.isFinite(offer.price)) return;
    addToCart(activeDetailProduct, offer, detailQuantity);
    closeProductDetail();
  });
}

/* ---------------------------------- Catalog rendering (grid + filters) ---------------------------------- */
const gridState = {
  todos:      { gender: 'all', search: '', visible: 16 },
  nicho:      { gender: 'all', category: 'nicho', search: '', visible: 16 },
  arabes:     { gender: 'all', category: 'arabes', search: '', visible: 16 },
};

function filterProducts(view){
  const s = gridState[view];
  return PRODUCTS.filter(p => {
    if (s.category && p.category !== s.category) return false;
    if (s.gender !== 'all' && p.gender !== s.gender) return false;
    if (s.search && !p.name.toLowerCase().includes(s.search.toLowerCase())) return false;
    return true;
  });
}

function renderGrid(view){
  const gridEl = document.querySelector(`#view-${view} .product-grid`);
  const countEl = document.querySelector(`#view-${view} .result-count`);
  if (!gridEl) return;
  const all = filterProducts(view);
  const s = gridState[view];
  const shown = all.slice(0, s.visible);
  gridEl.innerHTML = shown.length
    ? shown.map((p,i) => productCardHTML(p, (i % 8) * 45)).join('')
    : `<div class="empty-state">No encontramos fragancias con esos filtros. Intenta con otro término.</div>`;
  if (countEl) countEl.textContent = `${all.length} fragancias`;
  const moreBtn = document.querySelector(`#view-${view} .load-more-btn`);
  if (moreBtn) moreBtn.style.display = all.length > s.visible ? 'inline-flex' : 'none';
}

function initFilterBar(view){
  const bar = document.querySelector(`#view-${view} .filters-bar`);
  if (!bar) return;
  bar.querySelectorAll('.chip[data-gender]').forEach(chip => {
    chip.addEventListener('click', () => {
      bar.querySelectorAll('.chip[data-gender]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      gridState[view].gender = chip.dataset.gender;
      gridState[view].visible = 16;
      updateNavActive(view);
      renderGrid(view);
    });
  });
  const search = bar.querySelector('.search-input');
  if (search){
    search.addEventListener('input', () => {
      gridState[view].search = search.value;
      gridState[view].visible = 16;
      renderGrid(view);
    });
  }
  const moreBtn = document.querySelector(`#view-${view} .load-more-btn`);
  if (moreBtn){
    moreBtn.addEventListener('click', () => {
      gridState[view].visible += 16;
      renderGrid(view);
    });
  }
}

/* ---------------------------------- Featured carousel (Inicio) ---------------------------------- */
function renderFeatured(){
  const el = document.getElementById('featured-grid');
  if (!el) return;
  const items = FEATURED_IDS.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
  el.innerHTML = items.map((p,i) => productCardHTML(p, (i % 8) * 45)).join('');
}

/* ---------------------------------- Navigation (SPA views) ---------------------------------- */
function updateNavActive(view){
  document.querySelectorAll('.main-nav a').forEach(a => {
    a.classList.toggle('active', a.dataset.view === view);
  });
}

function goToView(view, gender){
  if (view === 'todos' && gender){
    const state = gridState.todos;
    state.gender = gender;
    state.search = '';
    state.visible = 16;
    const bar = document.querySelector('#view-todos .filters-bar');
    bar.querySelectorAll('.chip[data-gender]').forEach(chip => {
      chip.classList.toggle('active', chip.dataset.gender === gender);
    });
    bar.querySelector('.search-input').value = '';
  }
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById(`view-${view}`);
  if (target) target.classList.add('active');
  updateNavActive(view);
  window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  document.getElementById('main-nav').classList.remove('open');
  if (gridState[view]) renderGrid(view);
}

function initNav(){
  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      goToView(el.dataset.view, el.dataset.gender);
    });
  });
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('main-nav');
  if (toggle && nav){
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !nav.classList.contains('open');
      nav.classList.toggle('open', willOpen);
      toggle.setAttribute('aria-expanded', String(willOpen));
      toggle.setAttribute('aria-label', willOpen ? 'Cerrar menú' : 'Abrir menú');
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Abrir menú');
      });
    });
  }
}

/* ---------------------------------- Contact form (demo, no backend) ---------------------------------- */
function initContactForm(){
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('¡Gracias! Tu mensaje fue recibido, te contactaremos pronto.');
    form.reset();
  });
}

/* ---------------------------------- Toast ---------------------------------- */
let toastTimer = null;
function showToast(msg){
  const t = document.getElementById('toast');
  t.querySelector('span').textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------------------------- Init ---------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initProductDetail();
  renderFeatured();
  Object.keys(gridState).forEach(view => {
    renderGrid(view);
    initFilterBar(view);
  });
  initContactForm();
  initCart(); // cart.js
  goToView('inicio');
});
