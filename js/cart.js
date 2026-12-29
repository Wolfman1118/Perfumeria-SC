/* ==========================================================================
   Perfumería SC — cart.js
   Estado del carrito en memoria (persiste mientras la pestaña esté abierta,
   ya que todo el sitio es una sola página). Checkout final vía WhatsApp.
   ========================================================================== */

const WHATSAPP_NUMBER = '573225330116';

// cart: { [productIdAndOffer]: { product, offer, qty } }
const cart = {};

function cartCount(){
  return Object.values(cart).reduce((sum, it) => sum + it.qty, 0);
}
function cartSubtotal(){
  return Object.values(cart).reduce((sum, it) => sum + it.qty * it.offer.price, 0);
}

function addToCart(product, offer, quantity){
  if (!product || !offer || !Number.isFinite(offer.price) || quantity < 1) return;
  const cartKey = `${product.id}|${offer.key}`;
  if (cart[cartKey]) cart[cartKey].qty += quantity;
  else cart[cartKey] = { product, offer, qty: quantity };
  renderCart();
  bounceCartIcon();
}

function addStandardToCart(productId){
  const product = PRODUCTS.find(item => item.id === productId);
  if (!product || !Number.isFinite(product.price)) return;
  addToCart(product, { key: 'original', label: 'Original', price: product.price }, 1);
}

function changeQty(cartKey, delta){
  const item = cart[cartKey];
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) delete cart[cartKey];
  renderCart();
}

function removeFromCart(cartKey){
  delete cart[cartKey];
  renderCart();
}

function clearCart(){
  Object.keys(cart).forEach(cartKey => delete cart[cartKey]);
  renderCart();
}

function bounceCartIcon(){
  const btn = document.getElementById('cart-toggle');
  btn.style.transform = 'scale(1.15)';
  setTimeout(() => { btn.style.transform = ''; }, 180);
}

/* ---------------------------------- Render ---------------------------------- */
function renderCart(){
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const totalEl = document.getElementById('cart-total');
  const confirmBtn = document.getElementById('cart-confirm-btn');
  const clearBtn = document.getElementById('cart-clear');

  const count = cartCount();
  countEl.textContent = count;
  countEl.style.display = count > 0 ? 'flex' : 'none';
  clearBtn.disabled = count === 0;

  const entries = Object.values(cart);
  if (!entries.length){
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none"><path d="M6 6h15l-1.5 9h-12L6 3H3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="21" r="1.4" fill="currentColor"/><circle cx="18" cy="21" r="1.4" fill="currentColor"/></svg>
        <p>Tu carrito está vacío.<br>Explora el catálogo y añade tu fragancia favorita.</p>
      </div>`;
  } else {
    itemsEl.innerHTML = Object.entries(cart).map(([cartKey, { product, offer, qty }]) => `
      <div class="cart-item" data-cart-key="${escapeHtml(cartKey)}">
        <div class="mini-bottle"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"></div>
        <div class="ci-body">
          <div class="ci-name">${escapeHtml(product.name)}</div>
          <div class="ci-ml">${escapeHtml(product.brand)} | ${escapeHtml(offer.label)}</div>
          <div class="ci-bottom">
            <div class="qty-stepper">
              <button type="button" data-cart-qty="-1" data-cart-key="${escapeHtml(cartKey)}" aria-label="Restar">−</button>
              <span>${qty}</span>
              <button type="button" data-cart-qty="1" data-cart-key="${escapeHtml(cartKey)}" aria-label="Sumar">+</button>
            </div>
            <span class="ci-price">${money(offer.price * qty)}</span>
          </div>
          <button type="button" class="ci-remove" data-cart-remove="${escapeHtml(cartKey)}">Eliminar</button>
        </div>
      </div>
    `).join('');
  }

  const subtotal = cartSubtotal();
  subtotalEl.textContent = money(subtotal);
  totalEl.textContent = money(subtotal);
  validateCheckout();
}

/* ---------------------------------- Address validation ---------------------------------- */
function validateCheckout(){
  const addressInput = document.getElementById('shipping-address');
  const confirmBtn = document.getElementById('cart-confirm-btn');
  const hasItems = cartCount() > 0;
  const hasAddress = addressInput && addressInput.value.trim().length > 4;
  confirmBtn.disabled = !(hasItems && hasAddress);
}

/* ---------------------------------- Drawer open/close ---------------------------------- */
function openCart(){
  document.getElementById('cart-overlay').classList.add('open');
  document.getElementById('cart-drawer').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCart(){
  document.getElementById('cart-overlay').classList.remove('open');
  document.getElementById('cart-drawer').classList.remove('open');
  document.body.style.overflow = '';
}

/* ---------------------------------- WhatsApp checkout ---------------------------------- */
function buildWhatsAppMessage(){
  const address = document.getElementById('shipping-address').value.trim();
  const lines = Object.values(cart).map(({ product, offer, qty }) =>
    `- ${qty}x ${product.name} (${offer.label}) - ${money(offer.price)} c/u`
  );
  const total = money(cartSubtotal());
  const msg =
`Buenos días, Perfumería SC, quiero comprar estos productos:
${lines.join('\n')}
Total: ${total}
Mi dirección de envío es: ${address}
Muchas gracias.`;
  return msg;
}

function checkoutViaWhatsApp(){
  if (cartCount() === 0) return;
  const address = document.getElementById('shipping-address').value.trim();
  if (address.length < 5){
    document.getElementById('address-error').classList.add('show');
    return;
  }
  const msg = encodeURIComponent(buildWhatsAppMessage());
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`;
  window.open(url, '_blank');
}

/* ---------------------------------- Init & event delegation ---------------------------------- */
function initCart(){
  // Delegación: los botones "Añadir al carrito" se regeneran con cada render de grid
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add]');
    if (addBtn){
      addStandardToCart(addBtn.dataset.add);
      addBtn.classList.add('added');
      setTimeout(() => addBtn.classList.remove('added'), 400);
      return;
    }
    const qtyBtn = e.target.closest('[data-cart-qty]');
    if (qtyBtn){
      changeQty(qtyBtn.dataset.cartKey, parseInt(qtyBtn.dataset.cartQty, 10));
      return;
    }
    const removeBtn = e.target.closest('[data-cart-remove]');
    if (removeBtn){
      removeFromCart(removeBtn.dataset.cartRemove);
      return;
    }
  });

  document.getElementById('cart-toggle').addEventListener('click', openCart);
  document.getElementById('cart-clear').addEventListener('click', clearCart);
  document.getElementById('cart-close').addEventListener('click', closeCart);
  document.getElementById('cart-overlay').addEventListener('click', closeCart);

  const addressInput = document.getElementById('shipping-address');
  addressInput.addEventListener('input', () => {
    document.getElementById('address-error').classList.remove('show');
    validateCheckout();
  });

  document.getElementById('cart-confirm-btn').addEventListener('click', checkoutViaWhatsApp);

  renderCart();
}
