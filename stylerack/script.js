/* ==========================================================================
   StyleRack — Vanilla SPA Router, State, Cart, Wishlist, Filters & Extra UX
   ========================================================================== */

(function () {
  'use strict';

  const {
    garmentSVG,
    getPastelBg,
    products,
    HOT_CATEGORIES,
    TRENDING_TAGS,
    OCCASIONS,
    HERO_CARDS_DATA,
    PROMO_CODES,
    STYLE_SPOTLIGHTS,
    QUIZ_QUESTIONS,
    INITIAL_REVIEWS
  } = window.StyleRackData;

  /* -------------------- Persistent Application State -------------------- */
  let cart = [];
  let wishlist = [];
  let recentlyViewed = [];
  let customReviews = {};
  let compareIds = [];
  let activePromo = null;
  let lastGrandTotal = 0;
  let lastRemovedItem = null;
  let infiniteCount = 15;

  const STORAGE_KEYS = {
    cart: 'stylerack_cart_v1',
    wishlist: 'stylerack_wishlist_v1',
    recent: 'stylerack_recent_v1',
    reviews: 'stylerack_reviews_v1',
    theme: 'stylerack_theme_v1',
    wheel: 'stylerack_wheel_shown_v1'
  };

  function safeLoad(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSave(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      /* Ignore storage quota errors gracefully */
    }
  }

  cart = safeLoad(STORAGE_KEYS.cart, []);
  wishlist = safeLoad(STORAGE_KEYS.wishlist, []);
  recentlyViewed = safeLoad(STORAGE_KEYS.recent, []);
  customReviews = safeLoad(STORAGE_KEYS.reviews, {});

  /* -------------------- Utility Helpers -------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function formatINR(num) {
    return '₹' + Math.round(num).toLocaleString('en-IN');
  }

  function findProduct(id) {
    return products.find(p => p.id === id);
  }

  function getColorHex(product, colorName) {
    const found = product.colors.find(c => c.name === colorName);
    return found ? found.hex : product.colors[0].hex;
  }

  function deliveryDateStr(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function showToast(message, undoCallback = null) {
    const box = $('#toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${message}</span>`;
    if (undoCallback) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--sm btn--outline';
      btn.textContent = 'Undo';
      btn.addEventListener('click', () => {
        undoCallback();
        toast.remove();
      });
      toast.appendChild(btn);
    }
    box.appendChild(toast);
    setTimeout(() => toast.remove(), 3800);
  }

  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = $('#confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const pieces = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      r: 4 + Math.random() * 5,
      color: ['#0F6B5C', '#FF6B57', '#D49B27', '#DCE9F2', '#F4DAD6'][Math.floor(Math.random() * 5)],
      vy: 3 + Math.random() * 4,
      vx: -2 + Math.random() * 4
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.r, p.r * 1.4);
      });
      if (++frames < 110) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  function flyToCartEffect(sourceEl, svgHtml) {
    if (!sourceEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = $('#btn-cart-open');
    if (!target) return;
    const sRect = sourceEl.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const clone = document.createElement('div');
    clone.className = 'fly-clone';
    clone.style.left = sRect.left + 'px';
    clone.style.top = sRect.top + 'px';
    clone.style.width = '64px';
    clone.style.height = '74px';
    clone.innerHTML = svgHtml;
    document.body.appendChild(clone);
    requestAnimationFrame(() => {
      const dx = tRect.left - sRect.left;
      const dy = tRect.top - sRect.top;
      clone.style.transform = `translate(${dx}px, ${dy}px) scale(0.2)`;
      clone.style.opacity = '0.2';
    });
    setTimeout(() => clone.remove(), 680);
  }

  /* ========================================================================
     CART, WISHLIST & REAL-TIME PRICING FUNCTIONS (Mandatory)
     ======================================================================== */

  /**
   * Computes subtotal, promo discount, shipping, GST (5%), and grand total.
   */
  function calculateTotal() {
    const subtotal = cart.reduce((sum, item) => sum + item.offerPrice * item.qty, 0);
    const promoDiscount = activePromo ? Math.round(subtotal * activePromo.rate) : 0;
    const afterPromo = Math.max(0, subtotal - promoDiscount);
    const shipping = subtotal === 0 ? 0 : afterPromo >= 2999 ? 0 : 99;
    const gst = Math.round(afterPromo * 0.05);
    const grandTotal = afterPromo + shipping + gst;
    return { subtotal, promoDiscount, shipping, gst, grandTotal };
  }

  /**
   * Animates the grand total display cleanly on changes.
   */
  function animateGrandTotal(el, targetValue) {
    const start = lastGrandTotal;
    lastGrandTotal = targetValue;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || start === targetValue) {
      el.textContent = formatINR(targetValue);
      return;
    }
    const startTime = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - startTime) / 260);
      el.textContent = formatINR(start + (targetValue - start) * p);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /**
   * Adds an item to the cart array, persists, updates DOM, and optionally animates.
   */
  function addToCart(productId, size, colorName = null, sourceEl = null) {
    const p = findProduct(productId);
    if (!p) return;
    const chosenSize = size || p.sizes[0];
    const chosenColor = colorName || p.defaultColor;
    const hex = getColorHex(p, chosenColor);
    const existing = cart.find(item => item.id === p.id && item.size === chosenSize && item.color === chosenColor);

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: p.id,
        name: p.name,
        type: p.type,
        pattern: p.pattern,
        size: chosenSize,
        color: chosenColor,
        hex,
        offerPrice: p.offerPrice,
        qty: 1
      });
    }

    safeSave(STORAGE_KEYS.cart, cart);
    renderCart();
    if (sourceEl) flyToCartEffect(sourceEl, garmentSVG(p.type, hex, p.pattern, 'front'));
    showToast(`Added "${p.name}" (${chosenSize}) to bag`);
  }

  /**
   * Removes an item from the cart array by index and offers an undo toast.
   */
  function removeFromCart(index) {
    if (index < 0 || index >= cart.length) return;
    lastRemovedItem = { item: Object.assign({}, cart[index]), index };
    cart.splice(index, 1);
    safeSave(STORAGE_KEYS.cart, cart);
    renderCart();
    showToast(`Removed "${lastRemovedItem.item.name}"`, () => {
      cart.splice(lastRemovedItem.index, 0, lastRemovedItem.item);
      safeSave(STORAGE_KEYS.cart, cart);
      renderCart();
    });
  }

  /**
   * Updates quantity (+/-) for an item in the cart array.
   */
  function updateQty(index, delta) {
    const item = cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      removeFromCart(index);
      return;
    }
    safeSave(STORAGE_KEYS.cart, cart);
    renderCart();
  }

  /**
   * Validates and applies one of the supported promo codes.
   */
  function applyPromo(codeStr) {
    const clean = (codeStr || '').trim().toUpperCase();
    const statusEl = $('#promo-status');
    if (!clean) {
      activePromo = null;
      if (statusEl) statusEl.textContent = '';
      renderCart();
      return;
    }
    if (PROMO_CODES[clean]) {
      activePromo = PROMO_CODES[clean];
      if (statusEl) statusEl.textContent = `Applied ${activePromo.code} (${activePromo.label})`;
      showToast(`Promo ${activePromo.code} applied!`);
    } else {
      activePromo = null;
      if (statusEl) statusEl.textContent = 'Invalid code. Try STYLE10, FESTIVE20, XMAS25 or WELCOME5.';
    }
    renderCart();
  }

  /**
   * Renders the cart drawer & all bag count badges ONLY from the `cart` array.
   */
  function renderCart() {
    const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
    $('#cart-count').textContent = totalCount;
    $('#cart-drawer-count').textContent = totalCount;
    const mobCount = $('#mob-cart-count');
    if (mobCount) mobCount.textContent = totalCount;

    const listEl = $('#cart-items-list');
    if (cart.length === 0) {
      listEl.innerHTML = `
        <div style="text-align:center; padding: 36px 12px;">
          <p style="font-weight:600; margin-bottom:8px;">Your bag is empty</p>
          <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:16px;">Explore fresh arrivals or items under ₹590.</p>
          <a href="#/shop" class="btn btn--primary btn--sm" data-close-drawer="cart-drawer">Start Shopping</a>
        </div>`;
    } else {
      listEl.innerHTML = cart.map((item, idx) => `
        <article class="cart-item">
          <div class="cart-item__thumb">${garmentSVG(item.type, item.hex, item.pattern, 'front')}</div>
          <div>
            <p style="font-weight:600; font-size:0.88rem;">${item.name}</p>
            <p style="font-size:0.76rem; color:var(--text-muted);">Size: ${item.size} · Colour: ${item.color}</p>
            <p style="font-weight:700; font-size:0.88rem; margin-top:4px;">${formatINR(item.offerPrice * item.qty)}</p>
            <div class="cart-item__controls">
              <button type="button" class="qty-btn" data-qty-delta="-1" data-idx="${idx}" aria-label="Decrease quantity">−</button>
              <span aria-live="polite" style="min-width:20px; text-align:center; font-weight:600;">${item.qty}</span>
              <button type="button" class="qty-btn" data-qty-delta="1" data-idx="${idx}" aria-label="Increase quantity">+</button>
              <button type="button" class="link-btn" data-remove-idx="${idx}" style="margin-left:auto; font-size:0.78rem; color:var(--accent-coral);">Remove</button>
            </div>
          </div>
        </article>`).join('');
    }

    const totals = calculateTotal();
    $('#cart-subtotal').textContent = formatINR(totals.subtotal);
    const discRow = $('#cart-discount-row');
    if (totals.promoDiscount > 0) {
      discRow.hidden = false;
      $('#cart-discount').textContent = '-' + formatINR(totals.promoDiscount);
    } else {
      discRow.hidden = true;
    }
    $('#cart-shipping').textContent = totals.shipping === 0 && totals.subtotal > 0 ? 'FREE' : formatINR(totals.shipping);
    $('#cart-gst').textContent = formatINR(totals.gst);
    animateGrandTotal($('#cart-grand-total'), totals.grandTotal);

    const remaining = Math.max(0, 2999 - (totals.subtotal - totals.promoDiscount));
    const pct = Math.min(100, Math.round(((totals.subtotal - totals.promoDiscount) / 2999) * 100));
    $('#shipping-meter-fill').style.width = `${totals.subtotal === 0 ? 0 : pct}%`;
    $('#shipping-meter-text').textContent = remaining === 0 && totals.subtotal > 0
      ? 'Unlocked FREE Express Shipping!'
      : `Add ${formatINR(remaining)} more for FREE shipping`;

    $('#btn-go-checkout').disabled = cart.length === 0;
  }

  /**
   * Toggles a product ID in the wishlist array and updates badges/UI.
   */
  function toggleWishlist(productId) {
    const idx = wishlist.indexOf(productId);
    if (idx >= 0) {
      wishlist.splice(idx, 1);
      showToast('Removed from Wishlist');
    } else {
      wishlist.push(productId);
      showToast('Saved to Wishlist ♥');
    }
    safeSave(STORAGE_KEYS.wishlist, wishlist);
    renderWishlist();
    $$(`[data-wish-id="${productId}"]`).forEach(btn => {
      const active = wishlist.includes(productId);
      btn.classList.toggle('is-active', active);
      btn.innerHTML = active ? '♥' : '♡';
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderWishlist() {
    $('#wishlist-count').textContent = wishlist.length;
    $('#wishlist-drawer-count').textContent = wishlist.length;
    const container = $('#wishlist-items-list');
    if (wishlist.length === 0) {
      container.innerHTML = `<p style="text-align:center; padding:32px 12px; color:var(--text-muted);">Tap the heart on any garment to save favourites here.</p>`;
      return;
    }
    container.innerHTML = wishlist.map(id => {
      const p = findProduct(id);
      if (!p) return '';
      return `
        <article class="cart-item">
          <div class="cart-item__thumb">${garmentSVG(p.type, p.colors[0].hex, p.pattern, 'front')}</div>
          <div>
            <a href="#/product/${p.id}" style="font-weight:600; font-size:0.88rem;" data-close-drawer="wishlist-drawer">${p.name}</a>
            <p style="font-weight:700; font-size:0.86rem; margin:4px 0;">${formatINR(p.offerPrice)}</p>
            <div style="display:flex; gap:8px; margin-top:6px;">
              <button type="button" class="btn btn--primary btn--sm" data-move-bag="${p.id}">Move to Bag</button>
              <button type="button" class="link-btn" data-wish-id="${p.id}" style="font-size:0.78rem; color:var(--accent-coral);">Remove</button>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  /* ========================================================================
     PRODUCT CARD RENDERING (<figure> + <figcaption>)
     ======================================================================== */

  function createProductCardHTML(p) {
    const isFav = wishlist.includes(p.id);
    const defaultHex = p.colors[0].hex;
    const swatches = p.colors.slice(0, 3).map(c =>
      `<span class="swatch-dot" style="background:${c.hex}" title="${c.name}"></span>`
    ).join('');
    const boughtToday = 14 + (p.reviewsCount % 37);
    const lowStock = p.reviewsCount % 4 === 0;

    return `
      <figure class="product-card" data-product-id="${p.id}">
        <div class="img-wrap" data-open-product="${p.id}">
          ${p.isNew ? '<span class="badge-new">NEW IN</span>' : ''}
          <div class="card-quick-tools">
            <button type="button" class="mini-tool-btn" data-quick-view="${p.id}" title="Quick View" aria-label="Quick view ${p.name}">👁</button>
            <button type="button" class="mini-tool-btn" data-compare-id="${p.id}" title="Compare" aria-label="Compare ${p.name}">⇄</button>
          </div>
          <div class="img-wrap__layer img-wrap__layer--front">${garmentSVG(p.type, defaultHex, p.pattern, 'front')}</div>
          <div class="img-wrap__layer img-wrap__layer--back">${garmentSVG(p.type, defaultHex, p.pattern, 'back')}</div>
          ${p.fastDelivery ? '<div class="fast-strip">⚡ Fast Delivery</div>' : ''}
        </div>
        <figcaption>
          <div class="card-title-row">
            <h3 class="card-title" data-open-product="${p.id}">${p.name}</h3>
            <button type="button" class="heart-btn ${isFav ? 'is-active' : ''}" data-wish-id="${p.id}" aria-label="Save ${p.name} to wishlist" aria-pressed="${isFav}">
              ${isFav ? '♥' : '♡'}
            </button>
          </div>
          <div class="card-swatch-dots" aria-hidden="true">${swatches}</div>
          <div class="card-price-row">
            <span class="price-mrp">${formatINR(p.price)}</span>
            <span class="price-offer">Get it for ${formatINR(p.offerPrice)}</span>
            <span class="badge-off">${p.discount}% OFF</span>
          </div>
          <p class="card-urgency">${lowStock ? 'Only 3 left · ' : ''}${boughtToday} bought today</p>
          <button type="button" class="card-add-btn" data-pick-size="${p.id}">Add to Bag</button>
        </figcaption>
      </figure>`;
  }

  /**
   * Renders a list of products into any target container element.
   */
  function renderProducts(list, containerEl, append = false) {
    if (!containerEl) return;
    if (!list.length && !append) {
      containerEl.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:48px 16px; background:var(--bg-white); border-radius:var(--radius-md); border:1px solid var(--border-sand);">
          <h3>No matching styles found</h3>
          <p style="color:var(--text-muted); margin:8px 0 16px;">Try clearing one or more active filters.</p>
          <a href="#/shop" class="btn btn--primary btn--sm">Reset Filters</a>
        </div>`;
      return;
    }
    const html = list.map(createProductCardHTML).join('');
    if (append) containerEl.insertAdjacentHTML('beforeend', html);
    else containerEl.innerHTML = html;
  }

  /* ========================================================================
     FILTER ENGINE (#/shop)
     ======================================================================== */
  let currentFilterState = {
    category: '',
    gender: '',
    tag: '',
    occasion: '',
    search: '',
    maxPrice: null,
    isNew: false,
    minDiscount: 0,
    sizes: [],
    styles: [],
    sort: 'recommended'
  };

  function applyFilters() {
    let result = products.filter(p => {
      if (currentFilterState.category) {
        const cat = currentFilterState.category.toLowerCase();
        if (p.category.toLowerCase() !== cat && p.subCategory.toLowerCase() !== cat) return false;
      }
      if (currentFilterState.gender) {
        const g = currentFilterState.gender.toLowerCase();
        if (p.gender !== g && p.gender !== 'unisex') return false;
      }
      if (currentFilterState.tag) {
        const tg = currentFilterState.tag.toLowerCase();
        const matchTag = p.tags.some(t => t.toLowerCase().includes(tg)) ||
          p.name.toLowerCase().includes(tg) ||
          p.category.toLowerCase().includes(tg);
        if (!matchTag) return false;
      }
      if (currentFilterState.occasion && p.occasion.toLowerCase() !== currentFilterState.occasion.toLowerCase()) return false;
      if (currentFilterState.maxPrice && p.offerPrice > currentFilterState.maxPrice) return false;
      if (currentFilterState.isNew && !p.isNew) return false;
      if (currentFilterState.minDiscount && p.discount < currentFilterState.minDiscount) return false;
      if (currentFilterState.sizes.length) {
        if (!currentFilterState.sizes.some(s => p.sizes.includes(s))) return false;
      }
      if (currentFilterState.styles.length) {
        if (!currentFilterState.styles.includes(p.style)) return false;
      }
      if (currentFilterState.search) {
        const q = currentFilterState.search.toLowerCase();
        const hay = `${p.name} ${p.category} ${p.subCategory} ${p.type} ${p.style} ${p.tags.join(' ')} ${p.gender}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (currentFilterState.sort === 'new') result.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    else if (currentFilterState.sort === 'price-asc') result.sort((a, b) => a.offerPrice - b.offerPrice);
    else if (currentFilterState.sort === 'price-desc') result.sort((a, b) => b.offerPrice - a.offerPrice);
    else result.sort((a, b) => (b.rating * 100 + b.reviewsCount) - (a.rating * 100 + a.reviewsCount));

    return result;
  }

  /* ========================================================================
     PAGE RENDERERS: HOME, SHOP, PRODUCT DETAIL, CHECKOUT
     ======================================================================== */
  let heroTimers = [];
  let countdownTimer = null;
  let infiniteObserver = null;

  function clearPageTimers() {
    heroTimers.forEach(t => clearInterval(t));
    heroTimers = [];
    if (countdownTimer) clearInterval(countdownTimer);
    if (infiniteObserver) infiniteObserver.disconnect();
  }

  function renderHomePage() {
    const main = $('#app-main');
    const snowflakes = Array.from({ length: 18 }, (_, i) =>
      `<span class="snowflake" style="left:${(i * 5.7) % 100}%; animation-duration:${4 + (i % 5)}s; animation-delay:${(i % 4) * 0.7}s;"></span>`
    ).join('');

    const magicCardsHTML = HERO_CARDS_DATA.map((card, cIdx) => {
      const first = card.items[0];
      return `
        <article class="magic-card" data-magic-idx="${cIdx}" tabindex="0" role="button" aria-label="${card.label} — tap to cycle or view ${first.title}">
          <div class="magic-card__visual">${garmentSVG(first.type, first.hex, first.pattern, 'front')}</div>
          <div class="magic-card__caption">
            <p class="magic-card__name">${first.title}</p>
            <p class="magic-card__meta">${first.price}</p>
          </div>
        </article>`;
    }).join('');

    const under590 = products.filter(p => p.offerPrice <= 590).slice(0, 3);
    const accFrom90 = products.filter(p => p.offerPrice >= 90 && p.offerPrice <= 299 && (p.category === 'Jewellery' || p.category === 'Beauty & Fragrance' || p.category === 'Bags')).slice(0, 3);

    const seasonalItems = [
      products.find(p => p.id === 'SRW036'),
      products.find(p => p.id === 'SRW032'),
      products.find(p => p.id === 'SRM031')
    ].filter(Boolean);

    main.innerHTML = `
      <!-- 3. FRESH SALE Hero -->
      <section class="hero-sale">
        <div class="snow-layer" aria-hidden="true">${snowflakes}</div>
        <div class="container hero-sale__grid">
          <div>
            <span class="hero-sale__eyebrow">FRESH SALE · UP TO 70% OFF</span>
            <h1 class="hero-sale__title">Fresh Winter &amp; Festive Silhouettes</h1>
            <p class="hero-sale__desc">
              Tailored kurtas, draped sarees, plush winter coats, and crisp menswear crafted for the season. Hover or tap any outfit card to watch it transform.
            </p>
            <div class="hero-sale__cta-row">
              <a href="#/shop" class="btn btn--primary">Shop Now</a>
              <a href="#/shop?maxPrice=590" class="btn btn--outline">Shop Under ₹590</a>
            </div>
          </div>
          <div class="magic-cards-grid">${magicCardsHTML}</div>
        </div>
      </section>

      <!-- 4. Coupon-Shaped Offer Cards -->
      <section class="page-section container reveal">
        <div class="coupon-grid">
          <a href="#/shop?maxPrice=590" class="coupon-card">
            <span class="coupon-card__shine" aria-hidden="true"></span>
            <div>
              <span class="coupon-card__tag">Limited Drop</span>
              <h2 class="coupon-card__title">ALL UNDER ₹590</h2>
              <span class="btn btn--primary btn--sm">Shop Now →</span>
            </div>
            <div class="coupon-card__thumbs">
              ${under590.map(p => garmentSVG(p.type, p.colors[0].hex, p.pattern, 'front')).join('')}
            </div>
          </a>

          <a href="#/shop?tag=Accessories%20from%2090" class="coupon-card coupon-card--alt">
            <span class="coupon-card__shine" aria-hidden="true"></span>
            <div>
              <span class="coupon-card__tag">Everyday Sparkle</span>
              <h2 class="coupon-card__title">ACCESSORIES FROM ₹90</h2>
              <span class="btn btn--primary btn--sm">Shop Now →</span>
            </div>
            <div class="coupon-card__thumbs">
              ${accFrom90.map(p => garmentSVG(p.type, p.colors[0].hex, p.pattern, 'front')).join('')}
            </div>
          </a>
        </div>
      </section>

      <!-- 5. Hot Categories (21 Circular Pastel Tiles) -->
      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Hot Categories</h2>
            <p class="section-sub">Explore 21 curated departments illustrated in true silhouette</p>
          </div>
          <a href="#/shop" class="link-btn">View All →</a>
        </div>
        <div class="hot-cat-grid">
          ${HOT_CATEGORIES.map(c => `
            <a href="#/shop?category=${encodeURIComponent(c.name)}" class="hot-cat-tile">
              <div class="hot-cat-tile__circle" style="background:${getPastelBg(c.hex)}">
                <span class="hot-cat-tile__ring" aria-hidden="true"></span>
                ${garmentSVG(c.type, c.hex, c.pattern, 'front', getPastelBg(c.hex))}
              </div>
              <span class="hot-cat-tile__name">${c.name}</span>
            </a>`).join('')}
        </div>
      </section>

      <!-- 6. Shop For Her / Him / Kids -->
      <section class="page-section container reveal">
        <div class="dept-banners">
          <a href="#/shop?gender=women" class="dept-banner dept-banner--women">
            <div>
              <h3>Shop for Her</h3>
              <p>Sarees, Lehengas, Satin Dresses &amp; Co-ords</p>
              <span class="btn btn--primary btn--sm">Explore Women</span>
            </div>
            <div class="dept-banner__art">${garmentSVG('saree', '#0F6B5C', 'embroidered border', 'front')}</div>
          </a>
          <a href="#/shop?gender=men" class="dept-banner dept-banner--men">
            <div>
              <h3>Shop for Him</h3>
              <p>Oxford Shirts, Sherwanis, Blazers &amp; Denim</p>
              <span class="btn btn--primary btn--sm">Explore Men</span>
            </div>
            <div class="dept-banner__art">${garmentSVG('blazer', '#1F3A5F', 'solid', 'front')}</div>
          </a>
          <a href="#/shop?gender=kids" class="dept-banner dept-banner--kids">
            <div>
              <h3>Shop for Kids</h3>
              <p>Party Frocks, Junior Kurtas &amp; Cosy Hoodies</p>
              <span class="btn btn--primary btn--sm">Explore Kids</span>
            </div>
            <div class="dept-banner__art">${garmentSVG('frock', '#E88AA5', 'polka dots', 'front')}</div>
          </a>
        </div>
      </section>

      <!-- 7. Seasonal Edit (Christmas Eve Pop-out + Countdown) -->
      <section class="page-section container reveal">
        <div class="seasonal-card">
          <div>
            <span class="seasonal-card__badge">CHRISTMAS EVE EDIT · CODE XMAS25</span>
            <h2>Knitted Winter Wear · Jackets &amp; Outerwear</h2>
            <p>Layered warmth in emerald, ivory, and terracotta tones with flat 25% off festive layers.</p>
            <div class="countdown-row" id="xmas-countdown" aria-live="off"></div>
            <a href="#/shop?tag=Winter" class="btn btn--outline">Shop Now →</a>
          </div>
          <div class="seasonal-popout">
            ${seasonalItems.map(p => `<a href="#/product/${p.id}" class="seasonal-popout__item" aria-label="${p.name}">${garmentSVG(p.type, p.colors[0].hex, p.pattern, 'front')}</a>`).join('')}
          </div>
        </div>
      </section>

      <!-- 8. Trending Now Chips -->
      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Trending Now</h2>
            <p class="section-sub">Swipe through this season’s most searched aesthetics</p>
          </div>
        </div>
        <div class="trending-chips-bar">
          ${TRENDING_TAGS.map(tag => `<a href="#/shop?tag=${encodeURIComponent(tag)}" class="trending-chip">${tag}</a>`).join('')}
        </div>
      </section>

      <!-- 9. Style Spotlight -->
      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Style Spotlight</h2>
            <p class="section-sub">Editorial lookbook picks straight from our winter atelier</p>
          </div>
        </div>
        <div class="spotlight-grid">
          ${STYLE_SPOTLIGHTS.map(s => {
            const p = findProduct(s.id);
            if (!p) return '';
            return `
              <a href="#/product/${p.id}" class="spotlight-card">
                <div class="spotlight-card__img">${garmentSVG(p.type, p.colors[0].hex, p.pattern, 'styled')}</div>
                <div class="spotlight-card__body">
                  <span class="spotlight-card__kicker">${s.kicker}</span>
                  <h3>${s.headline}</h3>
                  <p>${s.note}</p>
                </div>
              </a>`;
          }).join('')}
        </div>
      </section>

      <!-- 10. Shop By Occasion -->
      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Shop by Occasion</h2>
            <p class="section-sub">Dressed effortlessly for every calendar invite</p>
          </div>
        </div>
        <div class="occasion-grid">
          ${OCCASIONS.map(o => `
            <a href="#/shop?occasion=${encodeURIComponent(o.name)}" class="occasion-tile">
              <div class="occasion-tile__thumb">${garmentSVG(o.type, o.hex, 'solid', 'front')}</div>
              <div>
                <h3>${o.name}</h3>
                <p>${o.subtitle}</p>
              </div>
            </a>`).join('')}
        </div>
      </section>

      <!-- 11. Diverse Category Bands -->
      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Dresses for the Holidays</h2>
            <p class="section-sub">Swipeable edit of evening midis, maxis &amp; party velvet</p>
          </div>
          <a href="#/shop?category=Dresses" class="link-btn">Shop Dresses →</a>
        </div>
        <div class="product-carousel" id="band-dresses"></div>
      </section>

      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Men's Casuals &amp; Tailored Edit</h2>
            <p class="section-sub">Crisp Oxford shirts, polos, selvedge denim &amp; kurtas</p>
          </div>
          <a href="#/shop?gender=men" class="link-btn">Shop Men →</a>
        </div>
        <div class="product-grid" id="band-mens"></div>
      </section>

      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Party Tops &amp; Skirts</h2>
            <p class="section-sub">Bell sleeves, satin tie-necks &amp; pleated skirts</p>
          </div>
          <a href="#/shop?category=Tops%20%26%20Blouses" class="link-btn">Shop Tops →</a>
        </div>
        <div class="product-carousel" id="band-tops-skirts"></div>
      </section>

      <section class="page-section container reveal">
        <div class="section-header">
          <div>
            <h2 class="section-title">Bags, Jewels &amp; Kids' Corner</h2>
            <p class="section-sub">Finishing touches and playful junior staples</p>
          </div>
          <a href="#/shop?category=Kids" class="link-btn">Explore Kids →</a>
        </div>
        <div class="product-carousel" id="band-bags-kids"></div>
      </section>

      <!-- 12. JUST FOR YOU (Infinite Scroll + Skeleton Shimmer) -->
      <section class="page-section container">
        <div class="section-header">
          <div>
            <h2 class="section-title">Just For You</h2>
            <p class="section-sub">Continuously curated as you scroll</p>
          </div>
        </div>
        <div class="product-grid" id="just-for-you-grid"></div>
        <div id="infinite-sentinel" style="margin-top:20px;"></div>
      </section>
    `;

    // Populate Home Bands
    renderProducts(products.filter(p => p.category === 'Dresses').slice(0, 6), $('#band-dresses'));
    renderProducts(products.filter(p => p.gender === 'men').slice(0, 5), $('#band-mens'));
    renderProducts(products.filter(p => p.category === 'Tops & Blouses' || p.type === 'skirt').slice(0, 6), $('#band-tops-skirts'));
    renderProducts(products.filter(p => p.category === 'Bags' || p.category === 'Jewellery' || p.gender === 'kids').slice(0, 8), $('#band-bags-kids'));

    // Magic Outfit Cards (Hover desktop + 2.5s auto-cycle + tap mobile)
    initMagicCards();
    startChristmasCountdown();
    initInfiniteScroll();
    observeReveals();
  }

  function initMagicCards() {
    $$('.magic-card').forEach(cardEl => {
      const cIdx = Number(cardEl.dataset.magicIdx);
      const cardData = HERO_CARDS_DATA[cIdx];
      let step = 0;

      function advance() {
        step = (step + 1) % cardData.items.length;
        const item = cardData.items[step];
        const visual = $('.magic-card__visual', cardEl);
        visual.classList.add('is-flipping');
        setTimeout(() => {
          visual.innerHTML = garmentSVG(item.type, item.hex, item.pattern, 'front');
          $('.magic-card__name', cardEl).textContent = item.title;
          $('.magic-card__meta', cardEl).textContent = item.price;
          visual.classList.remove('is-flipping');
        }, 160);
      }

      cardEl.addEventListener('mouseenter', advance);
      cardEl.addEventListener('click', () => {
        if (window.innerWidth < 768) advance();
        else location.hash = `#/product/${cardData.items[step].targetId}`;
      });
      heroTimers.push(setInterval(advance, 2500));
    });
  }

  function startChristmasCountdown() {
    const targetYear = new Date().getMonth() === 11 && new Date().getDate() > 24
      ? new Date().getFullYear() + 1
      : new Date().getFullYear();
    const targetDate = new Date(targetYear, 11, 24, 23, 59, 59).getTime();

    function update() {
      const box = $('#xmas-countdown');
      if (!box) return;
      const diff = Math.max(0, targetDate - Date.now());
      const days = Math.floor(diff / 86400000);
      const hrs = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      box.innerHTML = `
        <div class="countdown-box"><strong>${String(days).padStart(2, '0')}</strong><span>Days</span></div>
        <div class="countdown-box"><strong>${String(hrs).padStart(2, '0')}</strong><span>Hours</span></div>
        <div class="countdown-box"><strong>${String(mins).padStart(2, '0')}</strong><span>Mins</span></div>
        <div class="countdown-box"><strong>${String(secs).padStart(2, '0')}</strong><span>Secs</span></div>`;
    }
    update();
    countdownTimer = setInterval(update, 1000);
  }

  function initInfiniteScroll() {
    const grid = $('#just-for-you-grid');
    const sentinel = $('#infinite-sentinel');
    if (!grid || !sentinel) return;
    infiniteCount = 15;
    renderProducts(products.slice(0, infiniteCount), grid);

    infiniteObserver = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting || infiniteCount >= products.length) return;
      sentinel.innerHTML = `<div class="product-grid">${'<div class="skeleton-card"></div>'.repeat(5)}</div>`;
      setTimeout(() => {
        const next = products.slice(infiniteCount, infiniteCount + 15);
        infiniteCount += 15;
        sentinel.innerHTML = '';
        renderProducts(next, grid, true);
      }, 360);
    }, { rootMargin: '200px' });

    infiniteObserver.observe(sentinel);
  }

  /* -------------------- Listing Page (#/shop) -------------------- */
  function renderShopPage(params) {
    currentFilterState = {
      category: params.get('category') || '',
      gender: params.get('gender') || '',
      tag: params.get('tag') || '',
      occasion: params.get('occasion') || '',
      search: params.get('search') || '',
      maxPrice: params.get('maxPrice') ? Number(params.get('maxPrice')) : null,
      isNew: params.get('isNew') === '1',
      minDiscount: Number(params.get('discount') || 0),
      sizes: [],
      styles: [],
      sort: params.get('sort') || 'recommended'
    };

    const headingLabel = currentFilterState.category ||
      (currentFilterState.gender ? `${currentFilterState.gender.toUpperCase()} COLLECTION` : '') ||
      currentFilterState.tag ||
      currentFilterState.occasion ||
      (currentFilterState.maxPrice ? `ALL UNDER ₹${currentFilterState.maxPrice}` : '') ||
      (currentFilterState.search ? `SEARCH: ${currentFilterState.search}` : 'ALL STYLERACK COLLECTIONS');

    const marqueeChunk = `<span class="marquee-text">${headingLabel}</span>`;
    const stylesList = ['Elegant', 'Vacation', 'Sweet', 'Retro', 'French', 'Party', 'Festive', 'Casual', 'Formal'];
    const sizesList = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size', '2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'];

    $('#app-main').innerHTML = `
      <div class="marquee-header" aria-label="${headingLabel}">
        <div class="marquee-track">${marqueeChunk.repeat(6)}</div>
      </div>

      <div class="filter-bar">
        <div class="container filter-controls">
          <div class="filter-dropdown">
            <button type="button" class="filter-trigger" data-filter-pop="new">New In ▾</button>
          </div>
          <div class="filter-dropdown">
            <button type="button" class="filter-trigger" data-filter-pop="discount">Discount ▾</button>
          </div>
          <div class="filter-dropdown">
            <button type="button" class="filter-trigger" data-filter-pop="size">Size ▾</button>
          </div>
          <div class="filter-dropdown">
            <button type="button" class="filter-trigger" data-filter-pop="sort">Sort: Recommended ▾</button>
          </div>
          <div class="filter-dropdown">
            <button type="button" class="filter-trigger" data-filter-pop="styles">Styles ▾</button>
          </div>
          <div class="filter-dropdown">
            <button type="button" class="filter-trigger" data-filter-pop="gender">Gender ▾</button>
          </div>
        </div>
      </div>

      <section class="container" style="padding-bottom:48px;">
        <div class="active-filters-bar">
          <div class="filter-chips" id="active-filter-chips"></div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span id="items-found-count" style="font-size:0.86rem; font-weight:600;">0 items found</span>
            <button type="button" id="btn-clear-filters" class="link-btn" style="font-size:0.82rem;">Clear all</button>
          </div>
        </div>
        <div class="product-grid" id="shop-results-grid"></div>
      </section>`;

    refreshShopResults();
    bindShopFilterDropdowns(stylesList, sizesList);
  }

  function refreshShopResults() {
    const filtered = applyFilters();
    $('#items-found-count').textContent = `${filtered.length} items found`;
    renderProducts(filtered, $('#shop-results-grid'));

    const chips = [];
    if (currentFilterState.category) chips.push({ key: 'category', label: currentFilterState.category });
    if (currentFilterState.gender) chips.push({ key: 'gender', label: `Gender: ${currentFilterState.gender}` });
    if (currentFilterState.tag) chips.push({ key: 'tag', label: currentFilterState.tag });
    if (currentFilterState.occasion) chips.push({ key: 'occasion', label: currentFilterState.occasion });
    if (currentFilterState.maxPrice) chips.push({ key: 'maxPrice', label: `Under ₹${currentFilterState.maxPrice}` });
    if (currentFilterState.search) chips.push({ key: 'search', label: `"${currentFilterState.search}"` });
    if (currentFilterState.isNew) chips.push({ key: 'isNew', label: 'New In' });
    if (currentFilterState.minDiscount) chips.push({ key: 'minDiscount', label: `${currentFilterState.minDiscount}%+ Off` });
    currentFilterState.sizes.forEach(s => chips.push({ key: 'size', val: s, label: `Size ${s}` }));
    currentFilterState.styles.forEach(st => chips.push({ key: 'style', val: st, label: st }));

    const chipsEl = $('#active-filter-chips');
    chipsEl.innerHTML = chips.map(c => `
      <button type="button" class="filter-chip" data-remove-filter="${c.key}" data-remove-val="${c.val || ''}">
        ${c.label} ✕
      </button>`).join('');
  }

  function bindShopFilterDropdowns(stylesList, sizesList) {
    let openMenu = null;
    function closeMenu() {
      if (openMenu) { openMenu.remove(); openMenu = null; }
    }

    $$('[data-filter-pop]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const type = btn.dataset.filterPop;
        closeMenu();

        const menu = document.createElement('div');
        menu.className = 'filter-menu';
        const rect = btn.getBoundingClientRect();
        menu.style.left = Math.min(rect.left, window.innerWidth - 240) + 'px';
        menu.style.top = rect.bottom + 6 + 'px';

        let bodyHtml = '';
        if (type === 'new') {
          bodyHtml = `<label><input type="checkbox" id="f-new-in" ${currentFilterState.isNew ? 'checked' : ''}/> Show New Arrivals Only</label>`;
        } else if (type === 'discount') {
          bodyHtml = [0, 10, 20, 30, 50].map(d =>
            `<label><input type="radio" name="f-disc" value="${d}" ${currentFilterState.minDiscount === d ? 'checked' : ''}/> ${d === 0 ? 'All Discounts' : `${d}%+ Off`}</label>`
          ).join('');
        } else if (type === 'size') {
          bodyHtml = sizesList.map(s =>
            `<label><input type="checkbox" value="${s}" class="f-size-cb" ${currentFilterState.sizes.includes(s) ? 'checked' : ''}/> ${s}</label>`
          ).join('');
        } else if (type === 'sort') {
          const opts = [
            ['recommended', 'Recommended'],
            ['new', 'New Arrivals'],
            ['price-asc', 'Price Low → High'],
            ['price-desc', 'Price High → Low']
          ];
          bodyHtml = opts.map(([v, l]) =>
            `<label><input type="radio" name="f-sort" value="${v}" ${currentFilterState.sort === v ? 'checked' : ''}/> ${l}</label>`
          ).join('');
        } else if (type === 'styles') {
          bodyHtml = stylesList.map(st =>
            `<label><input type="checkbox" value="${st}" class="f-style-cb" ${currentFilterState.styles.includes(st) ? 'checked' : ''}/> ${st}</label>`
          ).join('');
        } else if (type === 'gender') {
          bodyHtml = [['', 'All'], ['women', 'Women'], ['men', 'Men'], ['kids', 'Kids']].map(([v, l]) =>
            `<label><input type="radio" name="f-gender" value="${v}" ${currentFilterState.gender === v ? 'checked' : ''}/> ${l}</label>`
          ).join('');
        }

        menu.innerHTML = `
          <div class="filter-menu__list">${bodyHtml}</div>
          <button type="button" class="btn btn--primary btn--sm btn--full" id="f-apply-btn">APPLY</button>`;
        document.body.appendChild(menu);
        openMenu = menu;

        menu.addEventListener('click', ev => ev.stopPropagation());
        $('#f-apply-btn', menu).addEventListener('click', () => {
          if (type === 'new') currentFilterState.isNew = $('#f-new-in', menu).checked;
          if (type === 'discount') currentFilterState.minDiscount = Number($('input[name="f-disc"]:checked', menu).value);
          if (type === 'size') currentFilterState.sizes = $$('.f-size-cb:checked', menu).map(i => i.value);
          if (type === 'sort') {
            currentFilterState.sort = $('input[name="f-sort"]:checked', menu).value;
            btn.textContent = `Sort: ${$('input[name="f-sort"]:checked', menu).parentElement.textContent.trim()} ▾`;
          }
          if (type === 'styles') currentFilterState.styles = $$('.f-style-cb:checked', menu).map(i => i.value);
          if (type === 'gender') currentFilterState.gender = $('input[name="f-gender"]:checked', menu).value;
          closeMenu();
          refreshShopResults();
        });
      });
    });

    document.addEventListener('click', closeMenu, { once: false });

    $('#btn-clear-filters').addEventListener('click', () => {
      location.hash = '#/shop';
    });

    $('#active-filter-chips').addEventListener('click', e => {
      const chip = e.target.closest('[data-remove-filter]');
      if (!chip) return;
      const key = chip.dataset.removeFilter;
      const val = chip.dataset.removeVal;
      if (key === 'size') currentFilterState.sizes = currentFilterState.sizes.filter(s => s !== val);
      else if (key === 'style') currentFilterState.styles = currentFilterState.styles.filter(s => s !== val);
      else if (key === 'isNew') currentFilterState.isNew = false;
      else if (key === 'minDiscount') currentFilterState.minDiscount = 0;
      else currentFilterState[key] = '';
      refreshShopResults();
    });
  }

  /* -------------------- Product Detail Page (#/product/:id) -------------------- */
  function renderProductPage(id) {
    const p = findProduct(id);
    if (!p) {
      $('#app-main').innerHTML = `<div class="container page-section"><h2>Garment not found</h2><a href="#/shop" class="btn btn--primary" style="margin-top:14px;">Back to Shop</a></div>`;
      return;
    }

    recentlyViewed = [p.id, ...recentlyViewed.filter(x => x !== p.id)].slice(0, 8);
    safeSave(STORAGE_KEYS.recent, recentlyViewed);

    let activeColor = p.colors[0];
    let activeSize = p.sizes[0];
    let activeAngleIdx = 0;
    const angles = ['front', 'back', 'detail', 'styled'];
    const isFav = wishlist.includes(p.id);
    const reviewsList = [...(customReviews[p.id] || []), ...INITIAL_REVIEWS];
    let showAllReviews = false;

    const completeLook = products.filter(item => item.id !== p.id && (item.category === 'Bags' || item.category === 'Jewellery')).slice(0, 2);
    const outfitIds = [p.id, ...completeLook.map(x => x.id)];

    $('#app-main').innerHTML = `
      <div class="container pdp-layout">
        <!-- 1. 4-Angle Interactive SVG Gallery -->
        <div class="pdp-gallery">
          <div class="pdp-thumbs" id="pdp-thumbs"></div>
          <div class="pdp-stage" id="pdp-stage">
            <div id="pdp-main-svg"></div>
            <button type="button" class="pdp-nav-btn pdp-nav-btn--prev" id="pdp-prev" aria-label="Previous angle">‹</button>
            <button type="button" class="pdp-nav-btn pdp-nav-btn--next" id="pdp-next" aria-label="Next angle">›</button>
            <div class="pdp-dots" id="pdp-dots"></div>
          </div>
        </div>

        <!-- 2-8. Product Metadata, Swatches, Sizes, Delivery, Details & Reviews -->
        <div class="pdp-info">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
            <div>
              <p style="font-size:0.78rem; color:var(--accent-emerald); font-weight:600; text-transform:uppercase;">${p.category} · ${p.style}</p>
              <h1 style="font-size:clamp(1.5rem, 2.8vw, 2.1rem); margin-top:4px;">${p.name}</h1>
            </div>
            <button type="button" class="heart-btn ${isFav ? 'is-active' : ''}" data-wish-id="${p.id}" aria-label="Toggle wishlist">${isFav ? '♥' : '♡'}</button>
          </div>

          <p style="font-size:0.86rem;">
            <strong>★ ${p.rating}</strong> (${p.reviewsCount + (customReviews[p.id]?.length || 0)} reviews) ·
            <span style="color:var(--accent-coral); font-weight:600;">Only 3 left</span> ·
            <span style="color:var(--text-muted);">${18 + (p.reviewsCount % 30)} people bought this today</span>
          </p>

          <div class="card-price-row" style="font-size:1.15rem;">
            <span class="price-mrp">${formatINR(p.price)}</span>
            <span class="price-offer" style="font-size:1.5rem;">${formatINR(p.offerPrice)}</span>
            <span class="badge-off">${p.discount}% OFF</span>
            <span style="font-size:0.78rem; color:var(--text-muted);">inclusive of all taxes</span>
          </div>

          <p style="font-size:0.9rem; color:var(--text-muted);">${p.description}</p>

          <!-- 4. Colour Swatches (Re-render ALL 4 gallery views instantaneously) -->
          <div>
            <p style="font-size:0.84rem; font-weight:600; margin-bottom:8px;">Colour: <span id="pdp-color-label">${activeColor.name}</span></p>
            <div class="pdp-swatches">
              ${p.colors.map((c, i) => `
                <button type="button" class="pdp-swatch ${i === 0 ? 'is-active' : ''}" data-color-idx="${i}" style="background:${c.hex}" aria-label="Select colour ${c.name}" title="${c.name}"></button>
              `).join('')}
            </div>
          </div>

          <!-- Size Selector + Size Guide Modal -->
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <p style="font-size:0.84rem; font-weight:600;">Select Size: <span id="pdp-size-label">${activeSize}</span></p>
              <button type="button" class="link-btn" id="btn-open-size-guide" style="font-size:0.82rem;">Size Guide →</button>
            </div>
            <div class="pdp-sizes">
              ${p.sizes.map((s, i) => `
                <button type="button" class="size-pill ${i === 0 ? 'is-active' : ''}" data-pdp-size="${s}">${s}</button>
              `).join('')}
            </div>
          </div>

          <!-- 6. Delivery Info & Pincode Checker -->
          <div class="pdp-box">
            <h3 style="font-size:1.05rem; margin-bottom:6px;">Delivery &amp; Service</h3>
            <p style="font-size:0.84rem;">⚡ Fastest delivery by <strong>${deliveryDateStr(2)}</strong> · Standard by <strong>${deliveryDateStr(5)}</strong></p>
            <form id="pincode-form" class="pincode-form">
              <input id="pincode-input" type="text" maxlength="6" pattern="[0-9]{6}" placeholder="Enter 6-digit Indian pincode (e.g. 560001)" aria-label="Pincode" />
              <button type="submit" class="btn btn--outline btn--sm">Check</button>
            </form>
            <p id="pincode-result" style="font-size:0.8rem; color:var(--accent-emerald);"></p>
            <p style="font-size:0.8rem; color:var(--text-muted); margin-top:6px;">✓ 7-day easy return &amp; exchange · ✓ Cash on Delivery available</p>
          </div>

          <!-- 7. Product Details Table -->
          <div class="pdp-box">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <h3 style="font-size:1.05rem;">Product Specifications</h3>
              <button type="button" class="link-btn" id="btn-more-info" style="font-size:0.8rem;">More information</button>
            </div>
            <table class="details-table">
              <tbody>
                <tr><th>Style</th><td>${p.style}</td></tr>
                <tr><th>Neckline</th><td>${p.details.neckline}</td></tr>
                <tr><th>Design</th><td>${p.details.design}</td></tr>
                <tr><th>Quantity</th><td>${p.details.quantity}</td></tr>
                <tr><th>Belt</th><td>${p.details.belt}</td></tr>
                <tr><th>Fit Type</th><td>${p.details.fitType}</td></tr>
                <tr><th>Length</th><td>${p.details.length}</td></tr>
                <tr><th>Sleeve Length</th><td>${p.details.sleeveLength}</td></tr>
                <tr><th>Fabric</th><td>${p.details.fabric}</td></tr>
                <tr><th>Stretch</th><td>${p.details.stretch}</td></tr>
                <tr><th>Fabric Weight</th><td>${p.details.fabricWeight}</td></tr>
                <tr><th>Chest Pad</th><td>${p.details.chestPad}</td></tr>
              </tbody>
            </table>
            <p id="more-info-panel" hidden style="margin-top:10px; font-size:0.82rem; color:var(--text-muted);">
              Care: Gentle cold machine wash or dry clean recommended. Manufactured &amp; packed by StyleRack Apparel Studio, Bengaluru.
            </p>
          </div>

          <!-- 8. Service & Policy Accordion -->
          <div class="pdp-box">
            <div class="accordion-item">
              <button type="button" class="accordion-trigger" aria-expanded="false">Shipping &amp; Dispatch Policy <span>+</span></button>
              <div class="accordion-panel" hidden>Orders placed before 4 PM dispatch the same day. Free shipping applies automatically above ₹2,999.</div>
            </div>
            <div class="accordion-item">
              <button type="button" class="accordion-trigger" aria-expanded="false">7-Day Return &amp; Exchange <span>+</span></button>
              <div class="accordion-panel" hidden>Unused garments with original tags qualify for instant doorstep pickup within 7 days of delivery.</div>
            </div>
            <div class="accordion-item">
              <button type="button" class="accordion-trigger" aria-expanded="false">Quality Assurance <span>+</span></button>
              <div class="accordion-panel" hidden>Every stitch, button, and colourfast dye undergoes a 3-stage atelier inspection.</div>
            </div>
          </div>

          <!-- 5. Customer Reviews + Instant Write-a-Review Form -->
          <div class="pdp-box" id="pdp-reviews-section">
            <h3 style="font-size:1.15rem; margin-bottom:10px;">Customer Reviews (★ ${p.rating})</h3>
            ${[5, 4, 3, 2, 1].map((star, idx) => {
              const widths = [74, 18, 5, 2, 1];
              return `<div class="review-bar-row"><span>${star}★</span><div class="review-bar-track"><div class="review-bar-fill" style="width:${widths[idx]}%"></div></div><span>${widths[idx]}%</span></div>`;
            }).join('')}
            <div id="pdp-reviews-list" style="margin-top:14px; display:grid; gap:10px;"></div>
            <button type="button" id="btn-toggle-reviews" class="link-btn" style="margin-top:8px;">See all reviews</button>

            <form id="write-review-form" class="form-grid" style="margin-top:16px; border-top:1px solid var(--border-sand); padding-top:14px;">
              <h4 style="font-size:1rem;">Write a Review</h4>
              <div class="form-field"><input id="rev-name" type="text" placeholder="Your name" required /></div>
              <div class="form-field">
                <select id="rev-rating">
                  <option value="5">5 Stars — Loved it</option>
                  <option value="4">4 Stars — Great fit</option>
                  <option value="3">3 Stars — Good</option>
                </select>
              </div>
              <div class="form-field"><textarea id="rev-comment" rows="2" placeholder="Share your fit & fabric experience..." required></textarea></div>
              <button type="submit" class="btn btn--primary btn--sm">Post Review</button>
            </form>
          </div>
        </div>
      </div>

      <!-- 9. More Like This, Recently Viewed & Complete the Look -->
      <section class="container page-section">
        <div class="section-header"><h2 class="section-title">More Like This</h2></div>
        <div class="product-grid" id="pdp-similar-grid"></div>
      </section>

      <section class="container page-section" id="pdp-recent-wrap"></section>

      <section class="container page-section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Complete the Look</h2>
            <p class="section-sub">Styled pairing curated to complement this piece</p>
          </div>
          <button type="button" id="btn-add-whole-outfit" class="btn btn--primary btn--sm">Add Whole Outfit</button>
        </div>
        <div class="product-grid" id="pdp-outfit-grid"></div>
      </section>

      <!-- 10. Sticky Bottom Bar -->
      <div class="pdp-sticky-bar">
        <button type="button" id="pdp-add-bag" class="btn btn--primary" style="flex:1; max-width:340px;">Add to Bag · ${formatINR(p.offerPrice)}</button>
        <button type="button" id="pdp-jump-comment" class="btn btn--outline btn--sm">Comment</button>
        <button type="button" class="heart-btn ${isFav ? 'is-active' : ''}" data-wish-id="${p.id}" aria-label="Wishlist">${isFav ? '♥' : '♡'}</button>
      </div>`;

    function renderGallery() {
      $('#pdp-main-svg').innerHTML = garmentSVG(p.type, activeColor.hex, p.pattern, angles[activeAngleIdx]);
      $('#pdp-thumbs').innerHTML = angles.map((ang, i) => `
        <button type="button" class="pdp-thumb ${i === activeAngleIdx ? 'is-active' : ''}" data-ang-idx="${i}" aria-label="View ${ang} angle">
          ${garmentSVG(p.type, activeColor.hex, p.pattern, ang)}
        </button>`).join('');
      $('#pdp-dots').innerHTML = angles.map((_, i) =>
        `<button type="button" class="pdp-dot ${i === activeAngleIdx ? 'is-active' : ''}" data-ang-idx="${i}" aria-label="Slide ${i + 1}"></button>`
      ).join('');
    }
    renderGallery();

    // Touch swipe + click navigation on gallery
    let touchStartX = 0;
    $('#pdp-stage').addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
    $('#pdp-stage').addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) {
        activeAngleIdx = (activeAngleIdx + (dx < 0 ? 1 : 3)) % 4;
        renderGallery();
      }
    });

    $('#pdp-prev').addEventListener('click', () => { activeAngleIdx = (activeAngleIdx + 3) % 4; renderGallery(); });
    $('#pdp-next').addEventListener('click', () => { activeAngleIdx = (activeAngleIdx + 1) % 4; renderGallery(); });
    $('#pdp-gallery, .pdp-gallery').addEventListener('click', e => {
      const btn = e.target.closest('[data-ang-idx]');
      if (btn) { activeAngleIdx = Number(btn.dataset.angIdx); renderGallery(); }
    });

    // Swatches
    $$('.pdp-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        $$('.pdp-swatch').forEach(x => x.classList.remove('is-active'));
        sw.classList.add('is-active');
        activeColor = p.colors[Number(sw.dataset.colorIdx)];
        $('#pdp-color-label').textContent = activeColor.name;
        renderGallery();
      });
    });

    // Sizes
    $$('.size-pill').forEach(sz => {
      sz.addEventListener('click', () => {
        $$('.size-pill').forEach(x => x.classList.remove('is-active'));
        sz.classList.add('is-active');
        activeSize = sz.dataset.pdpSize;
        $('#pdp-size-label').textContent = activeSize;
      });
    });

    $('#btn-open-size-guide').addEventListener('click', () => openModal('size-guide-modal'));
    $('#btn-more-info').addEventListener('click', () => {
      const panel = $('#more-info-panel');
      panel.hidden = !panel.hidden;
    });

    $$('.accordion-trigger').forEach(tr => {
      tr.addEventListener('click', () => {
        const expanded = tr.getAttribute('aria-expanded') === 'true';
        tr.setAttribute('aria-expanded', String(!expanded));
        tr.nextElementSibling.hidden = expanded;
        tr.querySelector('span').textContent = expanded ? '+' : '−';
      });
    });

    $('#pincode-form').addEventListener('submit', e => {
      e.preventDefault();
      const val = $('#pincode-input').value.trim();
      $('#pincode-result').textContent = /^\d{6}$/.test(val)
        ? `✓ Express delivery available to ${val}. Estimated arrival by ${deliveryDateStr(3)}.`
        : 'Please enter a valid 6-digit Indian pincode.';
    });

    function paintReviews() {
      const slice = showAllReviews ? reviewsList : reviewsList.slice(0, 2);
      $('#pdp-reviews-list').innerHTML = slice.map(r => `
        <div style="border-bottom:1px solid var(--border-sand); padding-bottom:8px;">
          <p style="font-size:0.84rem;"><strong>${r.author}</strong> · ★ ${r.rating} <span style="color:var(--text-muted); font-size:0.75rem;">${r.date}</span></p>
          <p style="font-size:0.84rem; color:var(--text-muted);">${r.comment}</p>
        </div>`).join('');
    }
    paintReviews();

    $('#btn-toggle-reviews').addEventListener('click', () => {
      showAllReviews = !showAllReviews;
      $('#btn-toggle-reviews').textContent = showAllReviews ? 'Show fewer reviews' : 'See all reviews';
      paintReviews();
    });

    $('#write-review-form').addEventListener('submit', e => {
      e.preventDefault();
      const newRev = {
        author: $('#rev-name').value.trim(),
        city: 'Verified Buyer',
        rating: Number($('#rev-rating').value),
        date: 'Just now',
        comment: $('#rev-comment').value.trim()
      };
      if (!newRev.author || !newRev.comment) return;
      customReviews[p.id] = [newRev, ...(customReviews[p.id] || [])];
      safeSave(STORAGE_KEYS.reviews, customReviews);
      reviewsList.unshift(newRev);
      paintReviews();
      e.target.reset();
      showToast('Thank you! Your review has been posted.');
    });

    $('#pdp-add-bag').addEventListener('click', () => {
      addToCart(p.id, activeSize, activeColor.name, $('#pdp-main-svg'));
    });

    $('#pdp-jump-comment').addEventListener('click', () => {
      $('#pdp-reviews-section').scrollIntoView({ behavior: 'smooth' });
    });

    $('#btn-add-whole-outfit').addEventListener('click', () => {
      outfitIds.forEach(oid => {
        const op = findProduct(oid);
        if (op) addToCart(op.id, op.id === p.id ? activeSize : op.sizes[0], op.id === p.id ? activeColor.name : op.defaultColor);
      });
      openDrawer('cart-drawer');
    });

    renderSimilar(p, $('#pdp-similar-grid'));
    renderProducts(completeLook, $('#pdp-outfit-grid'));

    const recentProducts = recentlyViewed.filter(x => x !== p.id).map(findProduct).filter(Boolean).slice(0, 5);
    if (recentProducts.length) {
      $('#pdp-recent-wrap').innerHTML = `<div class="section-header"><h2 class="section-title">Recently Viewed</h2></div><div class="product-grid" id="pdp-recent-grid"></div>`;
      renderProducts(recentProducts, $('#pdp-recent-grid'));
    }
  }

  /**
   * Renders similar garments sharing category, type, or colour palette.
   */
  function renderSimilar(product, containerEl) {
    const similar = products
      .filter(p => p.id !== product.id && (p.category === product.category || p.type === product.type || p.defaultColor === product.defaultColor))
      .slice(0, 5);
    renderProducts(similar, containerEl);
  }

  /* -------------------- Checkout Page (#/checkout) -------------------- */
  function renderCheckoutPage() {
    if (cart.length === 0) {
      $('#app-main').innerHTML = `
        <div class="container page-section" style="text-align:center;">
          <h2>Your Bag is Empty</h2>
          <p style="color:var(--text-muted); margin:10px 0 20px;">Add items to your shopping bag before checking out.</p>
          <a href="#/shop" class="btn btn--primary">Explore Styles</a>
        </div>`;
      return;
    }

    let step = 1;
    const totals = calculateTotal();
    let addressData = {};

    function draw() {
      $('#app-main').innerHTML = `
        <div class="container page-section">
          <h1 style="margin-bottom:16px;">Checkout</h1>
          <div class="checkout-steps">
            <span class="checkout-step ${step >= 1 ? 'is-active' : ''}">1. Bag</span>
            <span class="checkout-step ${step >= 2 ? 'is-active' : ''}">2. Address</span>
            <span class="checkout-step ${step >= 3 ? 'is-active' : ''}">3. Payment</span>
            <span class="checkout-step ${step >= 4 ? 'is-active' : ''}">4. Confirmation</span>
          </div>

          <div class="checkout-grid">
            <div class="pdp-box" id="checkout-step-panel"></div>
            <aside class="pdp-box">
              <h3 style="margin-bottom:12px;">Order Summary (${cart.reduce((s, i) => s + i.qty, 0)} items)</h3>
              <div class="cart-totals">
                <div class="cart-totals__row"><span>Subtotal</span><span>${formatINR(totals.subtotal)}</span></div>
                ${totals.promoDiscount > 0 ? `<div class="cart-totals__row cart-totals__row--discount"><span>Promo (${activePromo.code})</span><span>-${formatINR(totals.promoDiscount)}</span></div>` : ''}
                <div class="cart-totals__row"><span>Shipping</span><span>${totals.shipping === 0 ? 'FREE' : formatINR(totals.shipping)}</span></div>
                <div class="cart-totals__row"><span>GST (5%)</span><span>${formatINR(totals.gst)}</span></div>
                <div class="cart-totals__row cart-totals__row--grand"><span>Total Payable</span><span>${formatINR(totals.grandTotal)}</span></div>
              </div>
            </aside>
          </div>
        </div>`;

      const panel = $('#checkout-step-panel');
      if (step === 1) {
        panel.innerHTML = `
          <h3 style="margin-bottom:12px;">Review Bag Items</h3>
          ${cart.map(i => `<p style="padding:6px 0; border-bottom:1px solid var(--border-sand); font-size:0.88rem;">${i.qty}× <strong>${i.name}</strong> (${i.size}, ${i.color}) — ${formatINR(i.offerPrice * i.qty)}</p>`).join('')}
          <button type="button" id="chk-next-1" class="btn btn--primary" style="margin-top:16px;">Continue to Address →</button>`;
        $('#chk-next-1').addEventListener('click', () => { step = 2; draw(); });
      } else if (step === 2) {
        panel.innerHTML = `
          <h3 style="margin-bottom:12px;">Delivery Address</h3>
          <form id="chk-addr-form" class="form-grid" novalidate>
            <div class="form-field"><label>Full Name</label><input id="chk-name" required value="${addressData.name || ''}"/></div>
            <div class="form-field"><label>10-Digit Mobile</label><input id="chk-phone" maxlength="10" required value="${addressData.phone || ''}"/></div>
            <div class="form-field"><label>Street Address</label><input id="chk-street" required value="${addressData.street || ''}"/></div>
            <div class="form-field"><label>City &amp; 6-Digit Pincode</label><input id="chk-pin" maxlength="6" placeholder="560001" required value="${addressData.pin || ''}"/></div>
            <p id="chk-addr-err" class="field-error"></p>
            <button type="submit" class="btn btn--primary">Continue to Payment →</button>
          </form>`;
        $('#chk-addr-form').addEventListener('submit', e => {
          e.preventDefault();
          const name = $('#chk-name').value.trim();
          const phone = $('#chk-phone').value.trim();
          const street = $('#chk-street').value.trim();
          const pin = $('#chk-pin').value.trim();
          if (name.length < 2 || !/^\d{10}$/.test(phone) || street.length < 4 || !/^\d{6}$/.test(pin)) {
            $('#chk-addr-err').textContent = 'Please enter a valid name, 10-digit phone, street address, and 6-digit pincode.';
            return;
          }
          addressData = { name, phone, street, pin };
          step = 3;
          draw();
        });
      } else if (step === 3) {
        panel.innerHTML = `
          <h3 style="margin-bottom:12px;">Select Payment Method (Demo Simulation)</h3>
          <form id="chk-pay-form" class="form-grid">
            <label><input type="radio" name="paymode" value="UPI" checked /> UPI (GPay / PhonePe / BHIM)</label>
            <label><input type="radio" name="paymode" value="Card" /> Credit / Debit Card</label>
            <label><input type="radio" name="paymode" value="COD" /> Cash on Delivery (Available)</label>
            <button type="submit" class="btn btn--primary" style="margin-top:12px;">Place Order · ${formatINR(totals.grandTotal)}</button>
          </form>`;
        $('#chk-pay-form').addEventListener('submit', e => {
          e.preventDefault();
          step = 4;
          cart = [];
          activePromo = null;
          safeSave(STORAGE_KEYS.cart, cart);
          renderCart();
          draw();
          launchConfetti();
        });
      } else {
        const orderId = 'SR-' + Math.floor(100000 + Math.random() * 900000);
        panel.innerHTML = `
          <div style="text-align:center; padding:18px 8px;">
            <div class="success-tick" aria-hidden="true">✓</div>
            <h2>Order Confirmed!</h2>
            <p style="margin:8px 0;">Order ID: <strong>${orderId}</strong></p>
            <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:18px;">
              Delivering to <strong>${addressData.name}</strong> (${addressData.pin}) by <strong>${deliveryDateStr(4)}</strong>.
            </p>
            <a href="#/" class="btn btn--primary">Continue Shopping</a>
          </div>`;
      }
    }
    draw();
  }

  /* ========================================================================
     HASH ROUTER
     ======================================================================== */
  function router() {
    clearPageTimers();
    const rawHash = location.hash || '#/';
    const [pathPart, queryPart] = rawHash.slice(1).split('?');
    const params = new URLSearchParams(queryPart || '');

    if (pathPart.startsWith('/product/')) {
      renderProductPage(pathPart.replace('/product/', ''));
    } else if (pathPart === '/shop') {
      renderShopPage(params);
    } else if (pathPart === '/checkout') {
      renderCheckoutPage();
    } else {
      renderHomePage();
    }

    $$('.quick-gender-pill').forEach(a => {
      a.classList.toggle('is-active', location.hash === a.getAttribute('href'));
    });

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ========================================================================
     MODALS, DRAWERS, SEARCH, QUIZ, WHEEL & EXTRA INTERACTIVITY
     ======================================================================== */
  function openDrawer(id) {
    $(`#${id}`).hidden = false;
    $('#drawer-backdrop').hidden = false;
  }

  function closeAllDrawers() {
    $$('.drawer').forEach(d => { d.hidden = true; });
    $('#drawer-backdrop').hidden = true;
  }

  function openModal(id) {
    $(`#${id}`).hidden = false;
  }

  function closeModal(id) {
    $(`#${id}`).hidden = true;
  }

  function observeReveals() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach(el => obs.observe(el));
  }

  function openSizePicker(productId, sourceEl) {
    const p = findProduct(productId);
    if (!p) return;
    if (p.sizes.length === 1) {
      addToCart(p.id, p.sizes[0], p.defaultColor, sourceEl);
      return;
    }
    $('#size-picker-body').innerHTML = `
      <h3 style="margin-bottom:8px;">Select Size for ${p.name}</h3>
      <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:14px;">${formatINR(p.offerPrice)} · ${p.defaultColor}</p>
      <div class="pdp-sizes" style="margin-bottom:14px;">
        ${p.sizes.map(s => `<button type="button" class="size-pill" data-confirm-size="${s}">${s}</button>`).join('')}
      </div>`;
    openModal('size-picker-modal');
    $$('[data-confirm-size]').forEach(btn => {
      btn.addEventListener('click', () => {
        addToCart(p.id, btn.dataset.confirmSize, p.defaultColor, sourceEl);
        closeModal('size-picker-modal');
      });
    });
  }

  function openQuickView(productId) {
    const p = findProduct(productId);
    if (!p) return;
    $('#quick-view-body').innerHTML = `
      <div class="checkout-grid" style="align-items:center;">
        <div>${garmentSVG(p.type, p.colors[0].hex, p.pattern, 'front')}</div>
        <div style="display:grid; gap:10px;">
          <p style="font-size:0.76rem; color:var(--accent-emerald); font-weight:600;">${p.category} · ${p.style}</p>
          <h2>${p.name}</h2>
          <div class="card-price-row">
            <span class="price-mrp">${formatINR(p.price)}</span>
            <span class="price-offer">${formatINR(p.offerPrice)}</span>
            <span class="badge-off">${p.discount}% OFF</span>
          </div>
          <p style="font-size:0.86rem; color:var(--text-muted);">${p.description}</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:8px;">
            <button type="button" class="btn btn--primary btn--sm" data-qv-add="${p.id}">Add to Bag</button>
            <a href="#/product/${p.id}" class="btn btn--outline btn--sm" data-close-modal="quick-view-modal">Full Details</a>
          </div>
        </div>
      </div>`;
    openModal('quick-view-modal');
    $('[data-qv-add]').addEventListener('click', () => {
      closeModal('quick-view-modal');
      openSizePicker(p.id);
    });
  }

  function toggleCompare(productId) {
    const idx = compareIds.indexOf(productId);
    if (idx >= 0) compareIds.splice(idx, 1);
    else if (compareIds.length < 3) compareIds.push(productId);
    else showToast('You can compare up to 3 garments at a time.');

    const bar = $('#compare-bar');
    bar.hidden = compareIds.length === 0;
    $('#compare-bar-text').textContent = `${compareIds.length}/3 items selected for compare`;
  }

  function openCompareModal() {
    const items = compareIds.map(findProduct).filter(Boolean);
    if (!items.length) return;
    $('#compare-body').innerHTML = `
      <table class="size-table">
        <thead>
          <tr><th>Feature</th>${items.map(i => `<th>${i.name}</th>`).join('')}</tr>
        </thead>
        <tbody>
          <tr><td>Preview</td>${items.map(i => `<td style="width:140px;">${garmentSVG(i.type, i.colors[0].hex, i.pattern, 'front')}</td>`).join('')}</tr>
          <tr><td>Price</td>${items.map(i => `<td><strong>${formatINR(i.offerPrice)}</strong></td>`).join('')}</tr>
          <tr><td>Fabric</td>${items.map(i => `<td>${i.details.fabric}</td>`).join('')}</tr>
          <tr><td>Fit</td>${items.map(i => `<td>${i.details.fitType}</td>`).join('')}</tr>
          <tr><td>Style</td>${items.map(i => `<td>${i.style}</td>`).join('')}</tr>
          <tr><td>Rating</td>${items.map(i => `<td>★ ${i.rating}</td>`).join('')}</tr>
        </tbody>
      </table>`;
    openModal('compare-modal');
  }

  function openStyleQuiz() {
    let qIdx = 0;
    const answers = [];
    function renderStep() {
      if (qIdx >= QUIZ_QUESTIONS.length) {
        const picked = answers[0];
        $('#quiz-body').innerHTML = `
          <h2 class="modal__title">Your Style Profile: ${picked.style}</h2>
          <p class="modal__sub">We matched curated garments tailored to your wardrobe vibe.</p>
          <a href="#/shop?tag=${encodeURIComponent(picked.tag)}" class="btn btn--primary" id="quiz-go-btn">View My Curated Edit →</a>`;
        $('#quiz-go-btn').addEventListener('click', () => closeModal('quiz-modal'));
        return;
      }
      const cur = QUIZ_QUESTIONS[qIdx];
      $('#quiz-body').innerHTML = `
        <p style="font-size:0.78rem; color:var(--accent-emerald); font-weight:600;">Question ${qIdx + 1} of ${QUIZ_QUESTIONS.length}</p>
        <h2 class="modal__title">${cur.q}</h2>
        <div style="display:grid; gap:10px; margin-top:12px;">
          ${cur.options.map((o, idx) => `<button type="button" class="btn btn--outline" data-quiz-opt="${idx}">${o.label}</button>`).join('')}
        </div>`;
      $$('[data-quiz-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          answers.push(cur.options[Number(btn.dataset.quizOpt)]);
          qIdx++;
          renderStep();
        });
      });
    }
    renderStep();
    openModal('quiz-modal');
  }

  function initGlobalInteractions() {
    // Rotating Announcement & Search Placeholders
    const announcements = [
      'Christmas Eve Sale live · Free shipping over ₹2,999 · Code XMAS25',
      'Fresh Drops: All Under ₹590 & Accessories from ₹90',
      'Use FESTIVE20 for 20% off Wedding & Ethnic Edits'
    ];
    let annIdx = 0;
    setInterval(() => {
      annIdx = (annIdx + 1) % announcements.length;
      const el = $('#announcement-text');
      if (el) el.textContent = announcements[annIdx];
    }, 4000);

    const placeholders = [
      'Search emerald sarees, sherwanis, cable cardigans...',
      'Try "Under 590", "Bell Sleeves", or "Denim Jeans"...',
      'Looking for men’s Nehru jackets or kids’ frocks?'
    ];
    let phIdx = 0;
    setInterval(() => {
      phIdx = (phIdx + 1) % placeholders.length;
      const inp = $('#global-search-input');
      if (inp && document.activeElement !== inp) inp.placeholder = placeholders[phIdx];
    }, 3400);

    // Search Live Suggestions
    const searchInput = $('#global-search-input');
    const sugBox = $('#search-suggestions');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (q.length < 2) { sugBox.hidden = true; return; }
      const matches = products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)).slice(0, 6);
      if (!matches.length) { sugBox.hidden = true; return; }
      sugBox.innerHTML = matches.map(m => `
        <button type="button" class="search-suggestion-item" data-sug-id="${m.id}">
          <span>${m.name}</span>
          <strong>${formatINR(m.offerPrice)}</strong>
        </button>`).join('');
      sugBox.hidden = false;
    });

    sugBox.addEventListener('click', e => {
      const item = e.target.closest('[data-sug-id]');
      if (!item) return;
      sugBox.hidden = true;
      location.hash = `#/product/${item.dataset.sugId}`;
    });

    $('#btn-search-submit').addEventListener('click', () => {
      const q = searchInput.value.trim();
      sugBox.hidden = true;
      location.hash = q ? `#/shop?search=${encodeURIComponent(q)}` : '#/shop';
    });

    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); $('#btn-search-submit').click(); }
    });

    $$('#search-trending-chips .mini-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const term = chip.dataset.search;
        location.hash = term === 'Under 590' ? '#/shop?maxPrice=590' : `#/shop?search=${encodeURIComponent(term)}`;
      });
    });

    // Category Drawer Accordions
    const groups = [
      { title: 'Women', links: ['Dresses', 'Sarees', 'Lehengas', 'Kurtas', 'Tops & Blouses', 'Co-ords', 'Jeans', 'Bottoms'] },
      { title: 'Men', links: ["Men's Shirts", "Men's T-shirts", "Men's Ethnic", "Men's Suits & Blazers", 'Jeans', 'Jackets & Coats'] },
      { title: 'Kids', links: ['Kids'] },
      { title: 'Winter & Knits', links: ['Knitwear', 'Sweaters & Hoodies', 'Jackets & Coats'] },
      { title: 'Accessories & Beauty', links: ['Bags', 'Jewellery', 'Beauty & Fragrance', 'Innerwear'] }
    ];
    $('#drawer-accordions').innerHTML = groups.map(g => `
      <div class="accordion-item">
        <button type="button" class="accordion-trigger" aria-expanded="true">${g.title} <span>−</span></button>
        <div class="accordion-panel" style="display:grid; gap:6px;">
          ${g.links.map(l => `<a href="#/shop?category=${encodeURIComponent(l)}" data-close-drawer="category-drawer" style="padding:4px 0;">${l}</a>`).join('')}
        </div>
      </div>`).join('');

    // Global Delegated Clicks (cards, cart, wishlist, drawers, modals)
    document.addEventListener('click', e => {
      const openProd = e.target.closest('[data-open-product]');
      if (openProd && !e.target.closest('button')) {
        location.hash = `#/product/${openProd.dataset.openProduct}`;
        return;
      }
      const wishBtn = e.target.closest('[data-wish-id]');
      if (wishBtn) { toggleWishlist(wishBtn.dataset.wishId); return; }

      const sizePick = e.target.closest('[data-pick-size]');
      if (sizePick) {
        const card = sizePick.closest('.product-card');
        openSizePicker(sizePick.dataset.pickSize, card ? $('.img-wrap', card) : sizePick);
        return;
      }

      const qv = e.target.closest('[data-quick-view]');
      if (qv) { openQuickView(qv.dataset.quickView); return; }

      const cmp = e.target.closest('[data-compare-id]');
      if (cmp) { toggleCompare(cmp.dataset.compareId); return; }

      const qtyBtn = e.target.closest('[data-qty-delta]');
      if (qtyBtn) { updateQty(Number(qtyBtn.dataset.idx), Number(qtyBtn.dataset.qtyDelta)); return; }

      const remBtn = e.target.closest('[data-remove-idx]');
      if (remBtn) { removeFromCart(Number(remBtn.dataset.removeIdx)); return; }

      const moveBag = e.target.closest('[data-move-bag]');
      if (moveBag) {
        const p = findProduct(moveBag.dataset.moveBag);
        if (p) { addToCart(p.id, p.sizes[0], p.defaultColor); toggleWishlist(p.id); }
        return;
      }

      const closeDrw = e.target.closest('[data-close-drawer]');
      if (closeDrw) { closeAllDrawers(); return; }

      const closeMod = e.target.closest('[data-close-modal]');
      if (closeMod) { closeModal(closeMod.dataset.closeModal); return; }
    });

    // Header, Mobile Nav & Footer Buttons
    $('#btn-drawer-open').addEventListener('click', () => openDrawer('category-drawer'));
    $('#btn-cart-open').addEventListener('click', () => openDrawer('cart-drawer'));
    $('#mob-cart-open').addEventListener('click', () => openDrawer('cart-drawer'));
    $('#btn-wishlist-open').addEventListener('click', () => openDrawer('wishlist-drawer'));
    $('#mob-wishlist-open').addEventListener('click', () => openDrawer('wishlist-drawer'));
    $('#footer-wishlist-btn').addEventListener('click', () => openDrawer('wishlist-drawer'));
    $('#drawer-backdrop').addEventListener('click', closeAllDrawers);

    $('#mob-search-focus').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      searchInput.focus();
    });

    $('#promo-form').addEventListener('submit', e => {
      e.preventDefault();
      applyPromo($('#promo-input').value);
    });

    $('#btn-go-checkout').addEventListener('click', () => {
      closeAllDrawers();
      location.hash = '#/checkout';
    });

    // Theme Toggle
    const savedTheme = safeLoad(STORAGE_KEYS.theme, 'light');
    document.documentElement.setAttribute('data-theme', savedTheme);
    $('#btn-theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      safeSave(STORAGE_KEYS.theme, next);
    });

    // Newsletter + Confetti
    $('#newsletter-form').addEventListener('submit', e => {
      e.preventDefault();
      const email = $('#newsletter-email').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $('#newsletter-feedback').textContent = 'Please enter a valid email address.';
        return;
      }
      $('#newsletter-feedback').textContent = 'Welcome to StyleRack! Use code WELCOME5 for extra savings.';
      e.target.reset();
      launchConfetti();
    });

    $('#btn-back-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Compare, Quiz, Spin Wheel & Help Widget
    $('#btn-open-compare').addEventListener('click', openCompareModal);
    $('#btn-clear-compare').addEventListener('click', () => { compareIds = []; $('#compare-bar').hidden = true; });
    $('#btn-quiz-open').addEventListener('click', openStyleQuiz);
    $('#footer-quiz-btn').addEventListener('click', openStyleQuiz);

    $('#footer-spin-btn').addEventListener('click', () => openModal('wheel-modal'));
    let wheelSpun = false;
    $('#btn-spin-wheel').addEventListener('click', () => {
      if (wheelSpun) return;
      wheelSpun = true;
      const prizes = [
        { deg: 1485, code: 'XMAS25', text: 'You won 25% OFF! Code: XMAS25' },
        { deg: 1575, code: 'STYLE10', text: 'You won 10% OFF! Code: STYLE10' },
        { deg: 1665, code: 'FESTIVE20', text: 'You won 20% OFF! Code: FESTIVE20' },
        { deg: 1755, code: 'WELCOME5', text: 'You won 5% OFF! Code: WELCOME5' }
      ];
      const pick = prizes[Math.floor(Math.random() * prizes.length)];
      $('#coupon-wheel').style.transform = `rotate(${pick.deg}deg)`;
      setTimeout(() => {
        $('#wheel-result').textContent = pick.text;
        applyPromo(pick.code);
        launchConfetti();
      }, 3250);
    });

    // Offer Spin Wheel once per session after 12s dwell
    if (!sessionStorage.getItem(STORAGE_KEYS.wheel)) {
      setTimeout(() => {
        if (!sessionStorage.getItem(STORAGE_KEYS.wheel)) {
          sessionStorage.setItem(STORAGE_KEYS.wheel, '1');
          openModal('wheel-modal');
        }
      }, 12000);
    }

    // Help Concierge Widget
    $('#btn-help-toggle').addEventListener('click', () => {
      $('#help-panel').hidden = !$('#help-panel').hidden;
    });
    $('#btn-help-close').addEventListener('click', () => { $('#help-panel').hidden = true; });
    function replyHelp(q) {
      const box = $('#help-messages');
      box.insertAdjacentHTML('beforeend', `<p class="help-msg help-msg--user">${q}</p>`);
      const low = q.toLowerCase();
      let ans = 'We offer 7-day easy returns, Cash on Delivery, and express dispatch across India!';
      if (low.includes('promo') || low.includes('code')) ans = 'Active promo codes: STYLE10 (10%), FESTIVE20 (20%), XMAS25 (25%), WELCOME5 (5%).';
      else if (low.includes('size')) ans = 'Our garments follow standard Indian sizing (XS–XXL). Check the Size Guide on any product page!';
      box.insertAdjacentHTML('beforeend', `<p class="help-msg help-msg--bot">${ans}</p>`);
      box.scrollTop = box.scrollHeight;
    }
    $$('[data-help-q]').forEach(b => b.addEventListener('click', () => replyHelp(b.dataset.helpQ)));
    $('#help-form').addEventListener('submit', e => {
      e.preventDefault();
      const val = $('#help-input').value.trim();
      if (!val) return;
      replyHelp(val);
      e.target.reset();
    });

    // Scroll Progress Bar
    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      $('#scroll-progress').style.transform = `scaleX(${ratio})`;
    }, { passive: true });
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  window.addEventListener('hashchange', router);
  window.addEventListener('DOMContentLoaded', () => {
    renderCart();
    renderWishlist();
    initGlobalInteractions();
    router();
    setTimeout(() => {
      const pre = $('#preloader');
      if (pre) pre.classList.add('is-hidden');
    }, 350);
  });
})();