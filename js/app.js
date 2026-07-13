/* ==========================================================================
   Perfumería SC — app.js
   Render de productos, navegación entre vistas (SPA) y utilidades UI.
   Nota: el estado del carrito vive en memoria (ver cart.js) durante la
   sesión de la pestaña — no se usa localStorage.
   ========================================================================== */

const money = (n) => '$' + Math.round(n).toLocaleString('es-CO');

// Paleta de acentos por familia olfativa para el "monograma" del frasco
const FAMILY_COLORS = {
  'Amaderado':      ['#6b4a2b', '#3a2a17'],
  'Fresco Acuático':['#7fa8c9', '#2c4a63'],
  'Floral':         ['#d68fa0', '#8a3f52'],
  'Oriental':       ['#8a5a9e', '#3c2447'],
  'Cuero':          ['#7a5a3a', '#3a2818'],
  'Frutal Dulce':   ['#e0a15a', '#a9622a'],
  'Clásico':        ['#b9974a', '#5c4718'],
};

function bottleSVG(product, size){
  const [c1, c2] = FAMILY_COLORS[product.family] || FAMILY_COLORS['Clásico'];
  const mono = product.mono || 'SC';
  const uid = 'g' + product.id.replace(/[^a-zA-Z0-9]/g,'').slice(0,24) + Math.floor(Math.random()*99999);
  return `
  <svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(product.name)}">
    <defs>
      <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${c1}"/>
        <stop offset="1" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect x="50" y="8" width="20" height="16" rx="3" fill="#cbb26a"/>
    <rect x="54" y="2" width="12" height="10" rx="2" fill="#e8cb6b"/>
    <path d="M35 34 Q35 24 50 24 L70 24 Q85 24 85 34 L92 60 Q95 70 95 84 L95 140 Q95 152 83 152 L37 152 Q25 152 25 140 L25 84 Q25 70 28 60 Z"
          fill="url(#${uid})" stroke="rgba(0,0,0,.15)" stroke-width="1"/>
    <rect x="30" y="70" width="60" height="46" rx="6" fill="rgba(255,255,255,.88)"/>
    <text x="60" y="98" font-family="Cormorant Garamond, serif" font-size="26" font-weight="700"
          text-anchor="middle" fill="#1A1A1A">${escapeHtml(mono)}</text>
    <rect x="35" y="34" width="50" height="6" rx="3" fill="rgba(255,255,255,.35)"/>
  </svg>`;
}

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

/* ---------------------------------- Product card ---------------------------------- */
function productCardHTML(p, delay){
  return `
  <article class="product-card" style="animation-delay:${delay}ms" data-id="${p.id}">
    <div class="product-media">
      <div class="bottle-mini">${bottleSVG(p)}</div>
      ${FEATURED_IDS.includes(p.id) ? '<span class="badge">Destacado</span>' : ''}
      <span class="fam">${p.family}</span>
    </div>
    <div class="product-body">
      <div class="name">${escapeHtml(p.name)}</div>
      <div class="ml">${p.ml} ML &middot; ${p.gender === 'dama' ? 'Dama' : 'Caballero'}</div>
      <p class="desc">${p.desc}</p>
      <div class="row-bottom">
        <div class="price">${money(p.price)}<br><small>COP</small></div>
        <button class="add-btn" aria-label="Añadir ${escapeHtml(p.name)} al carrito" data-add="${p.id}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6h15l-1.5 9h-12L6 3H3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="21" r="1.4" fill="currentColor"/><circle cx="18" cy="21" r="1.4" fill="currentColor"/></svg>
        </button>
      </div>
    </div>
  </article>`;
}

/* ---------------------------------- Catalog rendering (grid + filters) ---------------------------------- */
const gridState = {
  todos:      { gender: 'all', family: 'all', search: '', visible: 16 },
  caballero:  { gender: 'caballero', family: 'all', search: '', visible: 16 },
  dama:       { gender: 'dama', family: 'all', search: '', visible: 16 },
};

function filterProducts(view){
  const s = gridState[view];
  return PRODUCTS.filter(p => {
    if (s.gender !== 'all' && p.gender !== s.gender) return false;
    if (s.family !== 'all' && p.family !== s.family) return false;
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
  bar.querySelectorAll('.chip[data-family]').forEach(chip => {
    chip.addEventListener('click', () => {
      bar.querySelectorAll('.chip[data-family]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      gridState[view].family = chip.dataset.family;
      gridState[view].visible = 16;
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
function goToView(view){
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById(`view-${view}`);
  if (target) target.classList.add('active');
  document.querySelectorAll('.main-nav a').forEach(a => {
    a.classList.toggle('active', a.dataset.view === view);
  });
  window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  document.getElementById('main-nav').classList.remove('open');
  if (view === 'todos') renderGrid('todos');
  if (view === 'caballero') renderGrid('caballero');
  if (view === 'dama') renderGrid('dama');
}

function initNav(){
  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      goToView(el.dataset.view);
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
  renderFeatured();
  renderGrid('todos');
  renderGrid('caballero');
  renderGrid('dama');
  initFilterBar('todos');
  initFilterBar('caballero');
  initFilterBar('dama');
  initContactForm();
  initCart(); // cart.js
  goToView('inicio');
});
