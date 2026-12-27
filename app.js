/* Snacks Corner and More - app.js
 * Roles: Admin (manage menu/orders/settings) + Chief Chef (manage order statuses)
 * Storage: localStorage (demo). WhatsApp number configurable in Admin settings.
 */
(() => {
  'use strict';

  // ---------- CONSTANTS / STORAGE ----------
  const STORAGE_KEY = 'scam_v1';
  const DEVICE_KEY = 'scam_device_v1';
  const SESSION_KEY = 'scam_session_v1';

  const DEFAULT_SETTINGS = {
    shopName: 'Snacks Corner and More',
    tagline: 'Tasty snacks, good vibes, always!',
    bannerText: 'Sample banner: order party packs 2 days ahead.',
    whatsappNumber: '', // international format, no + (orders)
    chefWhatsappNumber: '', // optional: bulk/service requests to Chief Chef
    adminPassword: 'admin123',
    chefPassword: 'chef123',
  };

  const DEFAULT_MENU = [
    { id: uid(), name: 'Puff-puff (10 pieces)', category: 'Small bites', price: 1000, emoji: '??', available: true, ingredients: 'Flour 30 g, sugar 5 g, yeast 0.5 g, per piece. Contains wheat.' },
    { id: uid(), name: 'Meat pie', category: 'Small bites', price: 1200, emoji: '??', available: true, ingredients: 'Flour 70 g, margarine 25 g, beef 35 g, potato 20 g, per pie. Contains wheat; margarine may contain milk.' },
    { id: uid(), name: 'Sausage roll', category: 'Small bites', price: 700, emoji: '??', available: true, ingredients: 'Flour 40 g, margarine 15 g, sausage 30 g, egg wash, per roll. Contains wheat and egg.' },
    { id: uid(), name: 'Samosa (4 pieces)', category: 'Small bites', price: 1500, emoji: '??', available: true, ingredients: 'Flour wrap 15 g, beef 20 g, onion 8 g, per piece. Contains wheat.' },
    { id: uid(), name: 'Small chops pack', category: 'Small bites', price: 3500, emoji: '??', available: true, ingredients: 'Puff-puff 4, samosa 2, spring roll 2, chicken 2, per pack. Contains wheat.' },
    { id: uid(), name: 'Zobo', category: 'Cold drinks', price: 800, emoji: '??', available: true, ingredients: 'Hibiscus 8 g, ginger 3 g, sugar 20 g, per bottle.' },
    { id: uid(), name: 'Chapman', category: 'Cold drinks', price: 2000, emoji: '??', available: true, ingredients: 'Fruit soda 300 ml, grenadine 20 ml, bitters, per cup.' },
  ];

  function uid() {
    return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function orderId() {
    const n = Date.now().toString().slice(-6);
    return 'SC-' + n;
  }
  function getDeviceId() {
    let d = localStorage.getItem(DEVICE_KEY);
    if (!d) { d = uid(); localStorage.setItem(DEVICE_KEY, d); }
    return d;
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedState();
      const parsed = JSON.parse(raw);
      // basic shape guard
      if (!parsed || !Array.isArray(parsed.menu) || !Array.isArray(parsed.orders) || !parsed.settings) {
        return seedState();
      }
      // merge settings defaults (for upgrades)
      parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
      // migrate menu items: ensure ingredients field exists
      const defaultByName = {};
      DEFAULT_MENU.forEach(d => { defaultByName[d.name] = d; });
      parsed.menu = parsed.menu.map(m => ({
        ingredients: '',
        ...m,
        // backfill ingredients for known default items if missing
        ingredients: m.ingredients || (defaultByName[m.name] ? defaultByName[m.name].ingredients : '') || ''
      }));
      return parsed;
    } catch {
      return seedState();
    }
  }
  function seedState() {
    const state = { settings: { ...DEFAULT_SETTINGS }, menu: DEFAULT_MENU.map(x => ({ ...x })), orders: [] };
    saveState(state);
    return state;
  }
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  function loadSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
  }
  function saveSession(sess) {
    if (sess) sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    else sessionStorage.removeItem(SESSION_KEY);
  }

  let state = loadState();
  let session = loadSession(); // {role:'admin'|'chef'}
  let cart = []; // {itemId, qty}
  let activeCategory = 'All';

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const q = (sel, ctx = document) => ctx.querySelector(sel);
  const qa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const menuGrid = $('menuGrid');
  const categoryPills = $('categoryPills');
  const cartItemsEl = $('cartItems');
  const cartCountEl = $('cartCount');
  const cartTotalEl = $('cartTotal');
  const statItems = $('statItems');

  // ---------- UTIL ----------
  function naira(n) {
    const num = Number(n) || 0;
    return 'â‚¦' + num.toLocaleString('en-NG');
  }
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function fmtDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
    } catch { return iso; }
  }
  function getItem(id) { return state.menu.find(m => m.id === id); }
  function categories() {
    const cats = [];
    state.menu.forEach(m => { if (!cats.includes(m.category)) cats.push(m.category); });
    return cats;
  }

  // ---------- NAV / VIEWS ----------
  function showView(viewId) {
    qa('.view').forEach(v => v.classList.toggle('active', v.id === viewId));
    qa('.nav-btn[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === viewId));
    if (viewId === 'trackView') renderMyOrders();
    if (viewId === 'staffView') renderStaff();
  }
  qa('.nav-btn[data-view]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });
  $('brandHome').addEventListener('click', () => showView('menuView'));
  $('brandHome').addEventListener('keydown', (e) => { if (e.key === 'Enter') showView('menuView'); });

  // ---------- MENU RENDER ----------
  function renderCategoryPills() {
    const cats = ['All', ...categories()];
    if (!cats.includes(activeCategory)) activeCategory = 'All';
    categoryPills.innerHTML = cats.map(c =>
      `<button class="pill ${c === activeCategory ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
    ).join('');
    qa('.pill', categoryPills).forEach(p => p.addEventListener('click', () => {
      activeCategory = p.dataset.cat;
      renderCategoryPills();
      renderMenu();
    }));
  }

  function renderMenu() {
    const items = state.menu.filter(m => activeCategory === 'All' || m.category === activeCategory);
    statItems.textContent = String(state.menu.filter(m => m.available).length);
    if (items.length === 0) {
      menuGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">???</div><p>No items in this category yet.</p></div>`;
      return;
    }
    menuGrid.innerHTML = items.map(item => {
      const unavailable = !item.available;
      const ingredients = item.ingredients ? `
            <details class="ingredients">
              <summary>Ingredients (sample)</summary>
              <p>${escapeHtml(item.ingredients)}</p>
            </details>` : '';
      return `
        <article class="item-card ${unavailable ? 'unavailable' : ''}">
          <div class="item-emoji">${escapeHtml(item.emoji || '??')}</div>
          <div class="item-cat">${escapeHtml(item.category)}</div>
          <h3 class="item-name">${escapeHtml(item.name)}</h3>
          ${ingredients}
          <div class="item-bottom">
            <div class="item-price">${naira(item.price)}</div>
            ${unavailable
              ? '<span class="sold-out">Sold out</span>'
              : `<button class="add-btn" data-add="${escapeHtml(item.id)}" aria-label="Add ${escapeHtml(item.name)}">+</button>`}
          </div>
        </article>`;
    }).join('');
    qa('[data-add]', menuGrid).forEach(btn => btn.addEventListener('click', () => addToCart(btn.dataset.add)));
  }

  // ---------- CART ----------
  function addToCart(itemId) {
    const item = getItem(itemId);
    if (!item || !item.available) { toast('This item is not available right now.'); return; }
    const line = cart.find(l => l.itemId === itemId);
    if (line) line.qty += 1;
    else cart.push({ itemId, qty: 1 });
    renderCart();
    toast(`${item.name} added to your box.`);
  }
  function changeQty(itemId, delta) {
    const line = cart.find(l => l.itemId === itemId);
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) cart = cart.filter(l => l.itemId !== itemId);
    renderCart();
  }
  function cartTotal() {
    return cart.reduce((sum, l) => {
      const item = getItem(l.itemId);
      return sum + (item ? item.price * l.qty : 0);
    }, 0);
  }
  function cartCount() { return cart.reduce((s, l) => s + l.qty, 0); }

  function renderCart() {
    cartCountEl.textContent = String(cartCount());
    cartTotalEl.textContent = naira(cartTotal());
    if (cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <div class="empty-icon">ðŸ§º</div>
          <p class="empty-title">Your box is empty</p>
          <p class="empty-sub">Add a treat or two to get started.</p>
        </div>`;
      return;
    }
    cartItemsEl.innerHTML = cart.map(l => {
      const item = getItem(l.itemId);
      if (!item) return '';
      return `
        <div class="cart-line">
          <div class="cart-line-info">
            <p class="cart-line-name">${escapeHtml(item.name)}</p>
            <p class="cart-line-price">${naira(item.price)}</p>
          </div>
          <div class="qty-ctrl">
            <button class="qty-btn" data-dec="${escapeHtml(item.id)}" aria-label="Decrease">âˆ’</button>
            <span class="qty-num">${l.qty}</span>
            <button class="qty-btn" data-inc="${escapeHtml(item.id)}" aria-label="Increase">+</button>
          </div>
        </div>`;
    }).join('');
    qa('[data-inc]', cartItemsEl).forEach(b => b.addEventListener('click', () => changeQty(b.dataset.inc, 1)));
    qa('[data-dec]', cartItemsEl).forEach(b => b.addEventListener('click', () => changeQty(b.dataset.dec, -1)));
  }

  // ---------- PLACE ORDER (WHATSAPP) ----------
  function buildWhatsAppMessage(order) {
    const lines = [];
    lines.push(`Hello ${state.settings.shopName}! I'd like to place an order.`);
    lines.push('');
    lines.push(`Order: ${order.id}`);
    lines.push(`Name: ${order.customerName}`);
    lines.push(`Phone: ${order.phone}`);
    lines.push('');
    lines.push('Items:');
    order.items.forEach(it => lines.push(`- ${it.name} x${it.qty} (${naira(it.price * it.qty)})`));
    lines.push('');
    lines.push(`Total: ${naira(order.total)}`);
    if (order.note) { lines.push(`Note: ${order.note}`); }
    lines.push('');
    lines.push('Thank you!');
    return lines.join('\n');
  }

  function normalizeWhatsAppNumber(raw) {
    return String(raw || '').replace(/[^\d]/g, '');
  }

  $('placeOrderBtn').addEventListener('click', () => {
    const name = $('custName').value.trim();
    const phone = $('custPhone').value.trim();
    const note = $('custNote').value.trim();
    if (cart.length === 0) { toast('Add at least one item to your box first.'); return; }
    if (!name) { toast('Please enter your name.'); $('custName').focus(); return; }
    if (!phone) { toast('Please enter your phone number.'); $('custPhone').focus(); return; }

    // build order snapshot
    const items = cart.map(l => {
      const item = getItem(l.itemId);
      return item ? { itemId: item.id, name: item.name, price: item.price, qty: l.qty } : null;
    }).filter(Boolean);
    if (items.length === 0) { toast('Your cart has unavailable items. Please review it.'); return; }

    const order = {
      id: orderId(),
      deviceId: getDeviceId(),
      customerName: name,
      phone,
      note,
      items,
      total: items.reduce((s, it) => s + it.price * it.qty, 0),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    state.orders.unshift(order);
    saveState();

    const msg = buildWhatsAppMessage(order);
    const waNumber = normalizeWhatsAppNumber(state.settings.whatsappNumber);
    const waUrl = waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    // clear cart but keep customer details for convenience
    cart = [];
    renderCart();
    $('custNote').value = '';

    // open WhatsApp
    window.open(waUrl, '_blank', 'noopener');

    if (!waNumber) {
      toast(`Order ${order.id} saved. Admin should set a WhatsApp number in Settings.`);
      $('orderHint').textContent = 'Order saved. WhatsApp opened without a shop number because admin has not set one yet.';
    } else {
      toast(`Order ${order.id} placed! WhatsApp opened with your order.`);
      $('orderHint').textContent = `Order ${order.id} saved. If WhatsApp didn't open, check your popup blocker.`;
    }
  });

  // ---------- BANNER / BULK REQUEST ----------
  function renderBanner() {
    const text = (state.settings.bannerText || '').trim();
    const strip = $('bannerStrip');
    const el = $('bannerText');
    if (!strip || !el) return;
    if (!text) { strip.classList.add('hidden'); return; }
    strip.classList.remove('hidden');
    el.textContent = text;
  }

  function handleBulkRequest() {
    const name = $('bulkName').value.trim();
    const details = $('bulkDetails').value.trim();
    if (!name) { toast('Please enter your name for the bulk request.'); $('bulkName').focus(); return; }
    if (!details) { toast('Please describe what you need (date, quantity, event).'); $('bulkDetails').focus(); return; }

    const msg = [
      `Hello ${state.settings.shopName}! I have a bulk/service request.`,
      '',
      `Name: ${name}`,
      `Request: ${details}`,
      '',
      'Please confirm what is possible and the price. Thank you!'
    ].join('\n');

    const chefNum = normalizeWhatsAppNumber(state.settings.chefWhatsappNumber);
    const fallbackNum = normalizeWhatsAppNumber(state.settings.whatsappNumber);
    const num = chefNum || fallbackNum;
    const url = num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    window.open(url, '_blank', 'noopener');
    if (!num) {
      $('bulkHint').textContent = 'WhatsApp opened, but no Chief Chef/Shop number is configured in Admin Settings yet.';
      toast('Request opened in WhatsApp. Set Chief Chef WhatsApp number in Settings.');
    } else {
      $('bulkHint').textContent = 'Request sent to WhatsApp. The Chief Chef will confirm availability.';
      toast('Bulk request opened in WhatsApp for the Chief Chef.');
    }
  }
  $('bulkChefBtn').addEventListener('click', handleBulkRequest);

  // ---------- MY ORDERS (CUSTOMER) ----------
  function statusLabel(status) {
    const map = { pending: 'Pending', preparing: 'Preparing', ready: 'Ready', delivered: 'Delivered', cancelled: 'Cancelled' };
    return map[status] || status;
  }
  function renderMyOrders() {
    const deviceId = getDeviceId();
    const mine = state.orders.filter(o => o.deviceId === deviceId);
    const wrap = $('myOrdersList');
    if (mine.length === 0) {
      wrap.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🧾</div>
          <p><strong>No orders yet.</strong></p>
          <p style="margin-top:6px;color:#8a766c;">When you place an order from this device, it will show up here.</p>
        </div>`;
      return;
    }
    wrap.innerHTML = mine.map(o => orderCardHtml(o, { showCustomer: false, allowStatus: false })).join('');
  }

  function orderCardHtml(o, opts) {
    const itemsHtml = o.items.map(it => `<li>${escapeHtml(it.name)} × ${it.qty} <span style="color:#8a766c">(${naira(it.price * it.qty)})</span></li>`).join('');
    const statusSel = opts.allowStatus ? `
      <select class="status-select" data-status-for="${escapeHtml(o.id)}">
        ${['pending','preparing','ready','delivered','cancelled'].map(s =>
          `<option value="${s}" ${o.status === s ? 'selected' : ''}>${statusLabel(s)}</option>`).join('')}
      </select>` : `<span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(statusLabel(o.status))}</span>`;

    const customerLine = opts.showCustomer
      ? `<p class="order-meta"><strong>${escapeHtml(o.customerName)}</strong> · ${escapeHtml(o.phone)} · ${escapeHtml(fmtDate(o.createdAt))}</p>`
      : `<p class="order-meta">${escapeHtml(fmtDate(o.createdAt))}</p>`;

    return `
      <article class="order-card">
        <div class="order-top">
          <div>
            <p class="order-id">Order ${escapeHtml(o.id)}</p>
            ${customerLine}
          </div>
          ${!opts.allowStatus ? `<span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(statusLabel(o.status))}</span>` : ''}
        </div>
        <ul class="order-items">${itemsHtml}</ul>
        ${o.note ? `<p class="order-note"><strong>Note:</strong> ${escapeHtml(o.note)}</p>` : ''}
        <div class="order-bottom">
          <div class="order-total">${naira(o.total)}</div>
          <div class="order-actions">
            ${opts.allowStatus ? statusSel : ''}
          </div>
        </div>
      </article>`;
  }

  // ---------- STAFF / AUTH ----------
  function isAdmin() { return session && session.role === 'admin'; }
  function isChef() { return session && session.role === 'chef'; }
  function isStaff() { return isAdmin() || isChef(); }

  function renderStaff() {
    if (!isStaff()) {
      $('staffLogin').classList.remove('hidden');
      $('staffPanel').classList.add('hidden');
      $('loginError').textContent = '';
      return;
    }
    $('staffLogin').classList.add('hidden');
    $('staffPanel').classList.remove('hidden');

    const roleName = isAdmin() ? 'Admin' : 'Chief Chef';
    $('panelRoleLabel').textContent = roleName + ' workspace';
    $('panelTitle').textContent = isAdmin() ? 'Admin dashboard' : 'Kitchen dashboard';
    $('panelSub').textContent = isAdmin()
      ? 'Manage orders, menu items, and shop settings.'
      : 'View incoming orders and update their status as you work.';
    $('roleBadge').textContent = roleName;

    renderPanelTabs();
    renderStaffOrders();
    renderAssistant();
    if (isAdmin()) { renderMenuTable(); renderSettingsForm(); }
  }

  function renderPanelTabs() {
    const tabs = isAdmin()
      ? [
          { id: 'tabOrders', label: 'Orders' },
          { id: 'tabMenu', label: 'Menu management' },
          { id: 'tabAssistant', label: 'Kitchen assistant' },
          { id: 'tabSettings', label: 'Settings' },
        ]
      : [
          { id: 'tabOrders', label: 'Orders' },
          { id: 'tabAssistant', label: 'Kitchen assistant' },
        ];

    $('panelTabs').innerHTML = tabs.map((t, i) =>
      `<button class="tab-btn ${i === 0 ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`
    ).join('');

    // show first tab
    qa('.panel-tab', $('staffPanel')).forEach(p => p.classList.add('hidden'));
    tabs.forEach((t, i) => { const el = $(t.id); if (el) el.classList.toggle('hidden', i !== 0); });

    qa('[data-tab]', $('panelTabs')).forEach(btn => btn.addEventListener('click', () => {
      qa('.tab-btn', $('panelTabs')).forEach(b => b.classList.toggle('active', b === btn));
      qa('.panel-tab', $('staffPanel')).forEach(p => p.classList.add('hidden'));
      const target = $(btn.dataset.tab);
      if (target) target.classList.remove('hidden');
      if (btn.dataset.tab === 'tabAssistant') renderAssistant();
    }));
  }

  $('loginBtn').addEventListener('click', () => {
    const role = $('loginRole').value;
    const pass = $('loginPass').value;
    const expected = role === 'admin' ? state.settings.adminPassword : state.settings.chefPassword;
    if (!pass) { $('loginError').textContent = 'Please enter a password.'; return; }
    if (pass !== expected) { $('loginError').textContent = 'Incorrect password for the selected role.'; return; }
    session = { role };
    saveSession(session);
    $('loginPass').value = '';
    $('loginError').textContent = '';
    toast(`Signed in as ${role === 'admin' ? 'Admin' : 'Chief Chef'}.`);
    renderStaff();
  });

  $('logoutBtn').addEventListener('click', () => {
    session = null;
    saveSession(null);
    toast('Signed out.');
    renderStaff();
  });

  // ---------- KITCHEN ASSISTANT (AUTOMATED) ----------
  function renderAssistant() {
    const sumEl = $('assistSummary');
    const prepEl = $('assistPrep');
    const alertsEl = $('assistAlerts');
    if (!sumEl || !prepEl || !alertsEl) return;

    const orders = state.orders;
    const pending = orders.filter(o => o.status === 'pending');
    const preparing = orders.filter(o => o.status === 'preparing');
    const ready = orders.filter(o => o.status === 'ready');
    const delivered = orders.filter(o => o.status === 'delivered');
    const active = orders.filter(o => o.status === 'pending' || o.status === 'preparing');

    sumEl.innerHTML = `
      <div class="assist-stats">
        <div class="assist-stat"><span class="assist-stat-num">${pending.length}</span><span class="assist-stat-label">Pending</span></div>
        <div class="assist-stat"><span class="assist-stat-num">${preparing.length}</span><span class="assist-stat-label">Preparing</span></div>
        <div class="assist-stat"><span class="assist-stat-num">${ready.length}</span><span class="assist-stat-label">Ready</span></div>
        <div class="assist-stat"><span class="assist-stat-num">${delivered.length}</span><span class="assist-stat-label">Delivered</span></div>
      </div>
      <p class="assist-note">${active.length === 0 ? 'No active orders right now. Good time to prep ingredients.' : `You have ${active.length} active order(s) to handle.`}</p>
    `;

    // Prep checklist: aggregate items from pending/preparing
    const counts = {};
    active.forEach(o => o.items.forEach(it => {
      const key = it.name;
      counts[key] = (counts[key] || 0) + (Number(it.qty) || 0);
    }));
    const entries = Object.entries(counts).sort((a,b) => b[1]-a[1]);
    if (entries.length === 0) {
      prepEl.innerHTML = '<p class="assist-empty">Nothing to prep right now.</p>';
    } else {
      prepEl.innerHTML = '<ul class="assist-list">' + entries.map(([name, qty]) =>
        `<li><span class="assist-item-name">${escapeHtml(name)}</span><span class="assist-item-qty">x${qty}</span></li>`
      ).join('') + '</ul>';
    }

    // Allergy/note alerts
    const alerts = [];
    active.forEach(o => {
      const note = (o.note || '').trim();
      if (note) {
        const allergyLike = /allerg|peanut|nut|milk|dairy|egg|wheat|gluten|soy|fish|shrimp|pepper|spicy/i.test(note);
        alerts.push({
          type: allergyLike ? 'allergy' : 'note',
          orderId: o.id,
          customer: o.customerName,
          text: note
        });
      }
    });
    // also flag items containing common allergens as info (static)
    const allergenInfo = state.menu
      .filter(m => m.ingredients && /contains|may contain|allerg/i.test(m.ingredients))
      .map(m => m.name);

    let alertsHtml = '';
    if (alerts.length === 0) {
      alertsHtml += '<p class="assist-empty">No special requests or allergy notes on active orders.</p>';
    } else {
      alertsHtml += '<ul class="assist-alert-list">' + alerts.map(a => `
        <li class="assist-alert ${a.type === 'allergy' ? 'is-allergy' : ''}">
          <div class="assist-alert-top">
            <span class="assist-alert-badge">${a.type === 'allergy' ? 'Allergy/alert' : 'Note'}</span>
            <span class="assist-alert-order">${escapeHtml(a.orderId)} ? ${escapeHtml(a.customer)}</span>
          </div>
          <p class="assist-alert-text">${escapeHtml(a.text)}</p>
        </li>`).join('') + '</ul>';
    }
    if (allergenInfo.length > 0) {
      alertsHtml += `<p class="assist-note small">Menu items with allergen info: ${escapeHtml(allergenInfo.join(', '))}.</p>`;
    }
    alertsEl.innerHTML = alertsHtml;
  }

  // ---------- STAFF ORDERS ----------
  function renderStaffOrders() {
    const filter = $('orderFilter').value || 'all';
    let orders = [...state.orders];
    if (filter !== 'all') orders = orders.filter(o => o.status === filter);
    const wrap = $('staffOrdersList');
    if (orders.length === 0) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div><p>No orders ${filter !== 'all' ? 'with this status' : 'yet'}.</p></div>`;
      return;
    }
    wrap.innerHTML = orders.map(o => orderCardHtml(o, { showCustomer: true, allowStatus: true })).join('');
    qa('[data-status-for]', wrap).forEach(sel => {
      sel.addEventListener('change', () => {
        const order = state.orders.find(x => x.id === sel.dataset.statusFor);
        if (!order) return;
        order.status = sel.value;
        saveState();
        toast(`Order ${order.id} marked as ${statusLabel(order.status)}.`);
        renderStaffOrders();
        renderAssistant();
        // also refresh my orders view if open later
      });
    });
  }
  $('orderFilter').addEventListener('change', renderStaffOrders);

  // ---------- ADMIN: MENU MANAGEMENT ----------
  function renderMenuTable() {
    const tbody = $('menuTableBody');
    if (!tbody) return;
    if (state.menu.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="padding:28px;text-align:center;color:#8a766c;">No menu items yet. Add one to get started.</td></tr>`;
      return;
    }
    tbody.innerHTML = state.menu.map(item => `
      <tr>
        <td>
          <div class="table-item">
            <div class="table-emoji">${escapeHtml(item.emoji || '🍴')}</div>
            <div class="table-name">${escapeHtml(item.name)}</div>
          </div>
        </td>
        <td>${escapeHtml(item.category)}</td>
        <td>${naira(item.price)}</td>
        <td>${item.available
          ? '<span class="avail-pill avail-yes">Available</span>'
          : '<span class="avail-pill avail-no">Unavailable</span>'}</td>
        <td>
          <div class="table-actions">
            <button class="btn-sm" data-edit-item="${escapeHtml(item.id)}">Edit</button>
            <button class="btn-sm danger" data-del-item="${escapeHtml(item.id)}">Delete</button>
          </div>
        </td>
      </tr>`).join('');

    qa('[data-edit-item]', tbody).forEach(b => b.addEventListener('click', () => openItemModal(b.dataset.editItem)));
    qa('[data-del-item]', tbody).forEach(b => b.addEventListener('click', () => deleteItem(b.dataset.delItem)));
  }

  function openItemModal(itemId) {
    const item = itemId ? getItem(itemId) : null;
    $('itemModalTitle').textContent = item ? 'Edit item' : 'Add item';
    $('itemId').value = item ? item.id : '';
    $('itemName').value = item ? item.name : '';
    $('itemCategory').value = item ? item.category : '';
    $('itemEmoji').value = item ? item.emoji : '';
    $('itemPrice').value = item ? item.price : '';
    $('itemAvailable').value = item ? String(item.available) : 'true';
    $('itemIngredients').value = item ? (item.ingredients || '') : '';
    $('itemModalError').textContent = '';
    $('itemModal').classList.remove('hidden');
    $('itemName').focus();
  }
  function closeItemModal() { $('itemModal').classList.add('hidden'); }

  $('addItemBtn').addEventListener('click', () => openItemModal(null));
  $('closeItemModal').addEventListener('click', closeItemModal);
  $('cancelItemModal').addEventListener('click', closeItemModal);
  $('itemModal').addEventListener('click', (e) => { if (e.target === $('itemModal')) closeItemModal(); });

  $('saveItemBtn').addEventListener('click', () => {
    const id = $('itemId').value.trim();
    const name = $('itemName').value.trim();
    const category = $('itemCategory').value.trim();
    const emoji = $('itemEmoji').value.trim() || '🍴';
    const price = Number($('itemPrice').value);
    const available = $('itemAvailable').value === 'true';
    const err = $('itemModalError');

    if (!name) { err.textContent = 'Item name is required.'; return; }
    if (!category) { err.textContent = 'Category is required.'; return; }
    if (!Number.isFinite(price) || price < 0) { err.textContent = 'Enter a valid price (0 or more).'; return; }

    const ingredients = $('itemIngredients').value.trim();
    if (id) {
      const item = getItem(id);
      if (!item) { err.textContent = 'Item not found.'; return; }
      item.name = name; item.category = category; item.emoji = emoji; item.price = price; item.available = available; item.ingredients = ingredients;
      toast('Menu item updated.');
    } else {
      state.menu.push({ id: uid(), name, category, emoji, price, available, ingredients });
      toast('Menu item added.');
    }
    saveState();
    closeItemModal();
    renderMenuTable();
    renderCategoryPills();
    renderMenu();
    renderCart();
  });

  function deleteItem(itemId) {
    const item = getItem(itemId);
    if (!item) return;
    if (!confirm(`Delete "${item.name}" from the menu?`)) return;
    state.menu = state.menu.filter(m => m.id !== itemId);
    // also remove from cart
    cart = cart.filter(l => l.itemId !== itemId);
    saveState();
    renderMenuTable();
    renderCategoryPills();
    renderMenu();
    renderCart();
    toast('Menu item deleted.');
  }

  // ---------- ADMIN: SETTINGS ----------
  function renderSettingsForm() {
    if (!$('settingWhatsApp')) return;
    $('settingWhatsApp').value = state.settings.whatsappNumber || '';
    $('settingChefWhatsApp').value = state.settings.chefWhatsappNumber || '';
    $('settingBanner').value = state.settings.bannerText || '';
    $('settingShopName').value = state.settings.shopName || '';
    $('settingTagline').value = state.settings.tagline || '';
    $('settingAdminPass').value = state.settings.adminPassword || '';
    $('settingChefPass').value = state.settings.chefPassword || '';
    $('settingsHint').textContent = '';
  }

  $('saveSettingsBtn').addEventListener('click', () => {
    const wa = normalizeWhatsAppNumber($('settingWhatsApp').value);
    const chefWa = normalizeWhatsAppNumber($('settingChefWhatsApp').value);
    const bannerText = $('settingBanner').value.trim();
    const shopName = $('settingShopName').value.trim() || DEFAULT_SETTINGS.shopName;
    const tagline = $('settingTagline').value.trim() || DEFAULT_SETTINGS.tagline;
    const adminPass = $('settingAdminPass').value.trim();
    const chefPass = $('settingChefPass').value.trim();

    if (!adminPass || !chefPass) {
      $('settingsHint').textContent = 'Passwords cannot be empty.';
      $('settingsHint').style.color = '#d95c5c';
      return;
    }
    state.settings.whatsappNumber = wa;
    state.settings.chefWhatsappNumber = chefWa;
    state.settings.bannerText = bannerText;
    state.settings.shopName = shopName;
    state.settings.tagline = tagline;
    state.settings.adminPassword = adminPass;
    state.settings.chefPassword = chefPass;
    saveState();
    applyBranding();
    renderBanner();
    $('settingsHint').style.color = '#2f9e6f';
    $('settingsHint').textContent = 'Settings saved.';
    toast('Settings saved.');
  });

  function applyBranding() {
    document.title = state.settings.shopName;
    $('footerName').textContent = state.settings.shopName;
    // update hero tagline/brand text if present
    const brandName = q('.brand-name');
    if (brandName) {
      // keep "and More" styled if name contains it
      const name = state.settings.shopName;
      const idx = name.toLowerCase().lastIndexOf(' and more');
      if (idx !== -1) {
        brandName.innerHTML = escapeHtml(name.slice(0, idx)) + ' <span class="brand-and">' + escapeHtml(name.slice(idx + 1)) + '</span>';
      } else {
        brandName.textContent = name;
      }
    }
    const tag = q('.brand-tag');
    if (tag) tag.textContent = state.settings.tagline;
  }

  // ---------- GLOBAL ----------
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeItemModal();
  });

  function init() {
    $('footerYear').textContent = String(new Date().getFullYear());
    applyBranding();
    renderBanner();
    renderCategoryPills();
    renderMenu();
    renderCart();
    renderMyOrders();
    renderStaff();

    // If a saved session exists, keep user in staff view only if they navigate there.
    // Default to menu view.
    showView('menuView');
  }

  init();
})();
