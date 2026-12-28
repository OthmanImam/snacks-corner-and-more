"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "scam_v1";
const DEVICE_KEY = "scam_device_v1";
const SESSION_KEY = "scam_session_v1";
const THEME_KEY = "scam_theme";

function uid() {
  return "id_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
function orderId() {
  return "SC-" + Date.now().toString().slice(-6);
}

const DEFAULT_SETTINGS = {
  shopName: "Snacks Corner and More",
  tagline: "Tasty snacks, good vibes, always!",
  bannerText: "Sample banner: order party packs 2 days ahead.",
  whatsappNumber: "",
  chefWhatsappNumber: "",
  adminPassword: "admin123",
  chefPassword: "chef123",
};

function defaultMenu() {
  return [
    { id: uid(), name: "Puff-puff (10 pieces)", category: "Small bites", price: 1000, emoji: "🧆", available: true, ingredients: "Flour 30 g, sugar 5 g, yeast 0.5 g, per piece. Contains wheat." },
    { id: uid(), name: "Meat pie", category: "Small bites", price: 1200, emoji: "🥧", available: true, ingredients: "Flour 70 g, margarine 25 g, beef 35 g, potato 20 g, per pie. Contains wheat; margarine may contain milk." },
    { id: uid(), name: "Sausage roll", category: "Small bites", price: 700, emoji: "🌭", available: true, ingredients: "Flour 40 g, margarine 15 g, sausage 30 g, egg wash, per roll. Contains wheat and egg." },
    { id: uid(), name: "Samosa (4 pieces)", category: "Small bites", price: 1500, emoji: "🥟", available: true, ingredients: "Flour wrap 15 g, beef 20 g, onion 8 g, per piece. Contains wheat." },
    { id: uid(), name: "Small chops pack", category: "Small bites", price: 3500, emoji: "🍢", available: true, ingredients: "Puff-puff 4, samosa 2, spring roll 2, chicken 2, per pack. Contains wheat." },
    { id: uid(), name: "Zobo", category: "Cold drinks", price: 800, emoji: "🥤", available: true, ingredients: "Hibiscus 8 g, ginger 3 g, sugar 20 g, per bottle." },
    { id: uid(), name: "Chapman", category: "Cold drinks", price: 2000, emoji: "🍹", available: true, ingredients: "Fruit soda 300 ml, grenadine 20 ml, bitters, per cup." },
  ];
}

function seedState() {
  return { settings: { ...DEFAULT_SETTINGS }, menu: defaultMenu(), orders: [] };
}

function loadState() {
  if (typeof window === "undefined") return seedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.menu) || !Array.isArray(parsed.orders) || !parsed.settings) return seedState();
    const defaults = defaultMenu();
    const defaultByName = {};
    defaults.forEach((d) => { defaultByName[d.name] = d; });
    parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    parsed.menu = parsed.menu.map((m) => ({
      ingredients: "",
      ...m,
      ingredients: m.ingredients || (defaultByName[m.name] ? defaultByName[m.name].ingredients : "") || "",
    }));
    return parsed;
  } catch {
    return seedState();
  }
}

function getDeviceId() {
  if (typeof window === "undefined") return "server";
  let d = localStorage.getItem(DEVICE_KEY);
  if (!d) { d = uid(); localStorage.setItem(DEVICE_KEY, d); }
  return d;
}

function loadSession() {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}

function naira(n) { return "₦" + (Number(n) || 0).toLocaleString("en-NG"); }
function fmtDate(iso) {
  try { return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }); }
  catch { return iso; }
}
function normalizeWhatsAppNumber(raw) { return String(raw || "").replace(/[^\d]/g, ""); }
function statusLabel(status) {
  const map = { pending: "Pending", preparing: "Preparing", ready: "Ready", delivered: "Delivered", cancelled: "Cancelled" };
  return map[status] || status;
}


function makeParticles() {
  const out = [];
  for (let i = 0; i < 42; i++) {
    const isStar = i % 2 === 0;
    const size = 9 + ((i * 7) % 12); // 9-20
    const left = (i * 23) % 96; // 0-95
    const duration = 7 + ((i * 9) % 10); // 7-16
    const delay = -((i * 11) % 17); // -0..-16
    out.push({ id: i, kind: isStar ? "star" : "snow", char: isStar ? "\u2605" : "\u2744", size, left, duration, delay });
  }
  return out;
}
const PARTICLES = makeParticles();
export default function Home() {
  const [state, setState] = useState(seedState());
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState("light");
  const [fabPos, setFabPos] = useState({ top: null, left: null }); // null = default middle-right
  const fabDrag = useRef({ dragging: false, moved: false, startX: 0, startY: 0, origTop: 0, origLeft: 0 });
  const [session, setSession] = useState(null);
  const [view, setView] = useState("menuView");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [toast, setToast] = useState("");
  const [deviceId, setDeviceId] = useState("");

  // customer form
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custNote, setCustNote] = useState("");
  const [orderHint, setOrderHint] = useState("Your order is saved and WhatsApp opens with the details.");

  // bulk
  const [bulkName, setBulkName] = useState("");
  const [bulkDetails, setBulkDetails] = useState("");
  const [bulkHint, setBulkHint] = useState("Sends your request on WhatsApp to the Chief Chef.");

  // staff
  const [loginRole, setLoginRole] = useState("admin");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");
  const [staffTab, setStaffTab] = useState("tabOrders");
  const [orderFilter, setOrderFilter] = useState("all");

  // modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({ name: "", category: "", emoji: "", price: "", available: "true", ingredients: "" });
  const [itemError, setItemError] = useState("");

  // settings form
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS);
  const [settingsHint, setSettingsHint] = useState("");

  useEffect(() => {
    const loaded = loadState();
    setState(loaded);
    setSettingsForm(loaded.settings);
    setSession(loadSession());
    setDeviceId(getDeviceId());
    const savedTheme = typeof window !== "undefined" ? localStorage.getItem(THEME_KEY) : null;
    if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
    setHydrated(true);
  }, []);

  // Apply theme to <html data-theme> and persist it whenever it changes.
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  function showToast(msg) { setToast(msg); }
  useEffect(() => {
    try {
      const raw = localStorage.getItem("scam_theme_fab_pos");
      if (raw) {
        const pos = JSON.parse(raw);
        if (pos && typeof pos.top === "number" && typeof pos.left === "number") setFabPos({ top: pos.top, left: pos.left });
      }
    } catch {}
  }, []);

  function clampFab(top, left) {
    const size = 52;
    const maxTop = (typeof window !== "undefined" ? window.innerHeight : 800) - size - 8;
    const maxLeft = (typeof window !== "undefined" ? window.innerWidth : 400) - size - 8;
    return { top: Math.min(Math.max(8, top), Math.max(8, maxTop)), left: Math.min(Math.max(8, left), Math.max(8, maxLeft)) };
  }
  function onFabPointerDown(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    fabDrag.current = { dragging: true, moved: false, startX: e.clientX, startY: e.clientY, origTop: rect.top, origLeft: rect.left, pointerId: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function onFabPointerMove(e) {
    const d = fabDrag.current;
    if (!d.dragging) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
    if (!d.moved) return;
    e.preventDefault();
    setFabPos(clampFab(d.origTop + dy, d.origLeft + dx));
  }
  function onFabPointerUp(e) {
    const d = fabDrag.current;
    if (!d.dragging) return;
    d.dragging = false;
    try { e.currentTarget.releasePointerCapture?.(d.pointerId); } catch {}
    if (d.moved) {
      setFabPos((cur) => {
        if (cur.top !== null && cur.left !== null) {
          try { localStorage.setItem("scam_theme_fab_pos", JSON.stringify(cur)); } catch {}
        }
        return cur;
      });
    }
  }
  function onFabClick(e) {
    if (fabDrag.current.moved) {
      fabDrag.current.moved = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    toggleTheme();
  }

  function toggleTheme() { setTheme((t) => (t === "dark" ? "light" : "dark")); }
  const isDark = theme === "dark";
  const themeLabel = isDark ? "Switch to Light mode" : "Switch to Dark mode";
  function persistSession(sess) {
    setSession(sess);
    if (typeof window !== "undefined") {
      if (sess) sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      else sessionStorage.removeItem(SESSION_KEY);
    }
  }

  const categories = useMemo(() => {
    const cats = [];
    state.menu.forEach((m) => { if (!cats.includes(m.category)) cats.push(m.category); });
    return ["All", ...cats];
  }, [state.menu]);

  const visibleItems = useMemo(() => {
    return state.menu.filter((m) => activeCategory === "All" || m.category === activeCategory);
  }, [state.menu, activeCategory]);

  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const cartTotal = cart.reduce((sum, l) => {
    const item = state.menu.find((m) => m.id === l.itemId);
    return sum + (item ? item.price * l.qty : 0);
  }, 0);

  const myOrders = useMemo(() => state.orders.filter((o) => o.deviceId === deviceId), [state.orders, deviceId]);
  const isAdmin = session?.role === "admin";
  const isChef = session?.role === "chef";
  const isStaff = isAdmin || isChef;

  function addToCart(itemId) {
    const item = state.menu.find((m) => m.id === itemId);
    if (!item || !item.available) { showToast("This item is not available right now."); return; }
    setCart((prev) => {
      const found = prev.find((l) => l.itemId === itemId);
      if (found) return prev.map((l) => l.itemId === itemId ? { ...l, qty: l.qty + 1 } : l);
      return [...prev, { itemId, qty: 1 }];
    });
    showToast(`${item.name} added to your box.`);
  }
  function changeQty(itemId, delta) {
    setCart((prev) => prev.map((l) => l.itemId === itemId ? { ...l, qty: l.qty + delta } : l).filter((l) => l.qty > 0));
  }

  function placeOrder() {
    if (cart.length === 0) { showToast("Add at least one item to your box first."); return; }
    if (!custName.trim()) { showToast("Please enter your name."); return; }
    if (!custPhone.trim()) { showToast("Please enter your phone number."); return; }
    const items = cart.map((l) => {
      const item = state.menu.find((m) => m.id === l.itemId);
      return item ? { itemId: item.id, name: item.name, price: item.price, qty: l.qty } : null;
    }).filter(Boolean);
    if (items.length === 0) { showToast("Your cart has unavailable items. Please review it."); return; }

    const order = {
      id: orderId(),
      deviceId,
      customerName: custName.trim(),
      phone: custPhone.trim(),
      note: custNote.trim(),
      items,
      total: items.reduce((s, it) => s + it.price * it.qty, 0),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({ ...prev, orders: [order, ...prev.orders] }));

    const msg = [
      `Hello ${state.settings.shopName}! I'd like to place an order.`,
      "",
      `Order: ${order.id}`,
      `Name: ${order.customerName}`,
      `Phone: ${order.phone}`,
      "",
      "Items:",
      ...order.items.map((it) => `- ${it.name} x${it.qty} (${naira(it.price * it.qty)})`),
      "",
      `Total: ${naira(order.total)}`,
      ...(order.note ? [`Note: ${order.note}`] : []),
      "",
      "Thank you!",
    ].join("\n");

    const waNumber = normalizeWhatsAppNumber(state.settings.whatsappNumber);
    const waUrl = waNumber ? `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, "_blank", "noopener");

    setCart([]);
    setCustNote("");
    if (!waNumber) {
      showToast(`Order ${order.id} saved. Admin should set a WhatsApp number in Settings.`);
      setOrderHint("Order saved. WhatsApp opened without a shop number because admin has not set one yet.");
    } else {
      showToast(`Order ${order.id} placed! WhatsApp opened with your order.`);
      setOrderHint(`Order ${order.id} saved. If WhatsApp didn't open, check your popup blocker.`);
    }
  }

  function handleBulkRequest() {
    if (!bulkName.trim()) { showToast("Please enter your name for the bulk request."); return; }
    if (!bulkDetails.trim()) { showToast("Please describe what you need (date, quantity, event)."); return; }
    const msg = [
      `Hello ${state.settings.shopName}! I have a bulk/service request.`,
      "",
      `Name: ${bulkName.trim()}`,
      `Request: ${bulkDetails.trim()}`,
      "",
      "Please confirm what is possible and the price. Thank you!",
    ].join("\n");
    const num = normalizeWhatsAppNumber(state.settings.chefWhatsappNumber) || normalizeWhatsAppNumber(state.settings.whatsappNumber);
    const url = num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener");
    if (!num) {
      setBulkHint("WhatsApp opened, but no Chief Chef/Shop number is configured in Admin Settings yet.");
      showToast("Request opened in WhatsApp. Set Chief Chef WhatsApp number in Settings.");
    } else {
      setBulkHint("Request sent to WhatsApp. The Chief Chef will confirm availability.");
      showToast("Bulk request opened in WhatsApp for the Chief Chef.");
    }
  }

  function login() {
    const expected = loginRole === "admin" ? state.settings.adminPassword : state.settings.chefPassword;
    if (!loginPass) { setLoginError("Please enter a password."); return; }
    if (loginPass !== expected) { setLoginError("Incorrect password for the selected role."); return; }
    persistSession({ role: loginRole });
    setLoginPass("");
    setLoginError("");
    setStaffTab("tabOrders");
    showToast(`Signed in as ${loginRole === "admin" ? "Admin" : "Chief Chef"}.`);
  }
  function logout() { persistSession(null); showToast("Signed out."); }

  function updateOrderStatus(orderIdToUpdate, status) {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => o.id === orderIdToUpdate ? { ...o, status } : o),
    }));
    showToast(`Order ${orderIdToUpdate} marked as ${statusLabel(status)}.`);
  }

  function openItemModal(item = null) {
    setEditingItem(item);
    setItemForm(item ? {
      name: item.name, category: item.category, emoji: item.emoji || "", price: String(item.price),
      available: item.available ? "true" : "false", ingredients: item.ingredients || ""
    } : { name: "", category: "", emoji: "", price: "", available: "true", ingredients: "" });
    setItemError("");
    setModalOpen(true);
  }
  function saveItem() {
    const name = itemForm.name.trim();
    const category = itemForm.category.trim();
    const emoji = itemForm.emoji.trim() || "🍴";
    const price = Number(itemForm.price);
    const available = itemForm.available === "true";
    const ingredients = itemForm.ingredients.trim();
    if (!name) { setItemError("Item name is required."); return; }
    if (!category) { setItemError("Category is required."); return; }
    if (!Number.isFinite(price) || price < 0) { setItemError("Enter a valid price (0 or more)."); return; }
    setState((prev) => {
      if (editingItem) {
        return { ...prev, menu: prev.menu.map((m) => m.id === editingItem.id ? { ...m, name, category, emoji, price, available, ingredients } : m) };
      }
      return { ...prev, menu: [...prev.menu, { id: uid(), name, category, emoji, price, available, ingredients }] };
    });
    setModalOpen(false);
    showToast(editingItem ? "Menu item updated." : "Menu item added.");
  }
  function deleteItem(itemId) {
    const item = state.menu.find((m) => m.id === itemId);
    if (!item) return;
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    setState((prev) => ({ ...prev, menu: prev.menu.filter((m) => m.id !== itemId) }));
    setCart((prev) => prev.filter((l) => l.itemId !== itemId));
    showToast("Menu item deleted.");
  }

  function saveSettings() {
    const next = {
      ...state.settings,
      whatsappNumber: normalizeWhatsAppNumber(settingsForm.whatsappNumber),
      chefWhatsappNumber: normalizeWhatsAppNumber(settingsForm.chefWhatsappNumber),
      bannerText: (settingsForm.bannerText || "").trim(),
      shopName: (settingsForm.shopName || "").trim() || DEFAULT_SETTINGS.shopName,
      tagline: (settingsForm.tagline || "").trim() || DEFAULT_SETTINGS.tagline,
      adminPassword: (settingsForm.adminPassword || "").trim(),
      chefPassword: (settingsForm.chefPassword || "").trim(),
    };
    if (!next.adminPassword || !next.chefPassword) {
      setSettingsHint("Passwords cannot be empty.");
      return;
    }
    setState((prev) => ({ ...prev, settings: next }));
    setSettingsForm(next);
    setSettingsHint("Settings saved.");
    showToast("Settings saved.");
  }

  // assistant derived
  const activeOrders = state.orders.filter((o) => o.status === "pending" || o.status === "preparing");
  const countsByStatus = {
    pending: state.orders.filter((o) => o.status === "pending").length,
    preparing: state.orders.filter((o) => o.status === "preparing").length,
    ready: state.orders.filter((o) => o.status === "ready").length,
    delivered: state.orders.filter((o) => o.status === "delivered").length,
  };
  const prepCounts = {};
  activeOrders.forEach((o) => o.items.forEach((it) => { prepCounts[it.name] = (prepCounts[it.name] || 0) + (Number(it.qty) || 0); }));
  const prepEntries = Object.entries(prepCounts).sort((a, b) => b[1] - a[1]);
  const alerts = activeOrders
    .filter((o) => (o.note || "").trim())
    .map((o) => ({
      type: /allerg|peanut|nut|milk|dairy|egg|wheat|gluten|soy|fish|shrimp|pepper|spicy/i.test(o.note) ? "allergy" : "note",
      orderId: o.id, customer: o.customerName, text: o.note,
    }));
  const allergenInfo = state.menu.filter((m) => m.ingredients && /contains|may contain|allerg/i.test(m.ingredients)).map((m) => m.name);
  const filteredStaffOrders = orderFilter === "all" ? state.orders : state.orders.filter((o) => o.status === orderFilter);

  const brand = state.settings.shopName;
  const brandParts = (() => {
    const name = brand;
    const idx = name.toLowerCase().lastIndexOf(" and more");
    if (idx !== -1) return { main: name.slice(0, idx), and: name.slice(idx + 1) };
    return { main: name, and: "" };
  })();
  return (
    <>
      <div className="bg-blobs" aria-hidden="true">
        <span className="blob b1"></span><span className="blob b2"></span><span className="blob b3"></span>
      </div>

      {isDark ? (
      <div className="fall-layer" aria-hidden="true">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className={`particle ${p.kind}`}
            style={{
              left: `${p.left}%`,
              fontSize: `${p.size}px`,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          >
            {p.char}
          </span>
        ))}
      </div>
      ) : null}

      <button
        type="button"
        className="theme-fab"
        onClick={onFabClick}
        onPointerDown={onFabPointerDown}
        onPointerMove={onFabPointerMove}
        onPointerUp={onFabPointerUp}
        onPointerCancel={onFabPointerUp}
        aria-pressed={isDark}
        aria-label={themeLabel}
        title={themeLabel + " (drag to move)"}
        style={fabPos.top !== null && fabPos.left !== null ? { top: fabPos.top, left: fabPos.left, right: "auto", transform: "none" } : undefined}
      >
        <span key={theme} className="theme-fab-icon" aria-hidden="true">{isDark ? "\u2600" : "\u263E"}</span>
      </button>

      <header className="site-header">
        <div className="brand" role="button" tabIndex={0} aria-label="Go to menu" onClick={() => setView("menuView")} onKeyDown={(e)=>e.key==="Enter"&&setView("menuView")} title="Go to menu">
          <img src="/snacks-corner-logo-2400.png" alt="Snacks Corner and More logo" className="brand-logo" />
          <div>
            <p className="brand-name">{brandParts.main} {brandParts.and ? <span className="brand-and">{brandParts.and}</span> : null}</p>
            <p className="brand-tag">{state.settings.tagline}</p>
          </div>
        </div>
        <nav className="top-nav" aria-label="Main">
          <button className={`nav-btn ${view==="menuView"?"active":""}`} aria-pressed={view==="menuView"} onClick={() => setView("menuView")}>Menu</button>
          <button className={`nav-btn ${view==="trackView"?"active":""}`} aria-pressed={view==="trackView"} onClick={() => setView("trackView")}>My Orders</button>
        </nav>
      </header>


      <main>
        {view === "menuView" && (
          <section className="view active">
            <section className="hero">
              <div className="hero-copy">
                <p className="eyebrow">Freshly made • Made with love</p>
                <h1>Pick your cravings,<br /><span className="highlight">we&apos;ll handle the rest.</span></h1>
                <p className="hero-sub">Small bites and cold drinks made to brighten your day. Build your box and send your order on WhatsApp in one tap.</p>
                <div className="hero-stats">
                  <div className="stat"><span className="stat-num">{state.menu.filter(m=>m.available).length}</span><span className="stat-label">treats</span></div>
                  <div className="stat"><span className="stat-num">100%</span><span className="stat-label">good vibes</span></div>
                  <div className="stat"><span className="stat-num">Fast</span><span className="stat-label">WhatsApp order</span></div>
                </div>
              </div>
              <div className="hero-card">
                <div className="hero-card-inner">
                  <p className="hero-card-top">Today&apos;s mood</p>
                  <p className="hero-card-big">Sweet. <br />Crunchy. <br /><span className="warm">Yours.</span></p>
                  <p className="hero-card-note">Hand-packed with care.</p>
                  <div className="hero-emojis" aria-hidden="true">🧆 🥧 🥤</div>
                </div>
              </div>
            </section>

            {state.settings.bannerText ? (
              <div className="banner-strip">
                <span className="banner-icon">📣</span>
                <p>{state.settings.bannerText}</p>
              </div>
            ) : null}

            <div className="menu-layout">
              <div className="menu-main">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">The menu</p>
                    <h2>Small bites</h2>
                  </div>
                  <div className="category-pills">
                    {categories.map((c) => (
                      <button key={c} className={`pill ${activeCategory===c?"active":""}`} aria-pressed={activeCategory===c} onClick={() => setActiveCategory(c)}>{c}</button>
                    ))}
                  </div>
                </div>
                <div className="items-grid">
                  {visibleItems.length === 0 ? (
                    <div className="empty-state" style={{gridColumn:"1/-1"}}><div className="empty-icon">🍽️</div><p>No items in this category yet.</p></div>
                  ) : visibleItems.map((item) => (
                    <article key={item.id} className={`item-card ${!item.available ? "unavailable" : ""}`}>
                      <div className="item-emoji">{item.emoji || "🍴"}</div>
                      <div className="item-cat">{item.category}</div>
                      <h3 className="item-name">{item.name}</h3>
                      {item.ingredients ? (
                        <details className="ingredients">
                          <summary>Ingredients (sample)</summary>
                          <p>{item.ingredients}</p>
                        </details>
                      ) : null}
                      <div className="item-bottom">
                        <div className="item-price">{naira(item.price)}</div>
                        {!item.available ? <span className="sold-out">Sold out</span> : (() => {
                          const inCart = cart.find((l) => l.itemId === item.id)?.qty || 0;
                          return (
                            <button className="add-btn" aria-label={`Add ${item.name}${inCart ? `, ${inCart} in box` : ""}`} onClick={() => addToCart(item.id)}>
                              +
                              {inCart > 0 && <span className="add-count">{inCart}</span>}
                            </button>
                          );
                        })()}
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <aside className="cart-panel">
                <div className="cart-card">
                  <div className="cart-head">
                    <h3>Your box</h3>
                    <span className="cart-count">{cartCount}</span>
                  </div>
                  <div className="cart-items">
                    {cart.length === 0 ? (
                      <div className="cart-empty">
                        <div className="empty-icon">🧺</div>
                        <p className="empty-title">Your box is empty</p>
                        <p className="empty-sub">Add a treat or two to get started.</p>
                      </div>
                    ) : cart.map((l) => {
                      const item = state.menu.find((m) => m.id === l.itemId);
                      if (!item) return null;
                      return (
                        <div className="cart-line" key={l.itemId}>
                          <div className="cart-line-info">
                            <p className="cart-line-name">{item.name}</p>
                            <p className="cart-line-price">{naira(item.price)}</p>
                          </div>
                          <div className="qty-ctrl">
                            <button className="qty-btn" aria-label={`Decrease quantity of ${item.name}`} onClick={() => changeQty(l.itemId, -1)}>−</button>
                            <span className="qty-num" aria-label={`Quantity ${l.qty}`}>{l.qty}</span>
                            <button className="qty-btn" aria-label={`Increase quantity of ${item.name}`} onClick={() => changeQty(l.itemId, 1)}>+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="cart-divider"></div>
                  <div className="cart-total-row">
                    <span>Total</span>
                    <span className="cart-total">{naira(cartTotal)}</span>
                  </div>
                  <div className="checkout-form">
                    <label className="field"><span>Your name</span><input type="text" value={custName} onChange={(e)=>setCustName(e.target.value)} placeholder="e.g. Amina" /></label>
                    <label className="field"><span>Phone number</span><input type="tel" value={custPhone} onChange={(e)=>setCustPhone(e.target.value)} placeholder="e.g. 080..." /></label>
                    <label className="field"><span>Note (optional)</span><textarea rows={2} value={custNote} onChange={(e)=>setCustNote(e.target.value)} placeholder="Allergies or special requests (e.g. no pepper, milk allergy)..." /></label>
                    <button className="btn-primary btn-whatsapp" onClick={placeOrder}>
                      <span className="wa-dot" aria-hidden="true">💬</span>
                      <span>Place order on WhatsApp</span>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </button>
                    <p className="form-hint">{orderHint}</p>
                  </div>
                </div>

                <div className="info-card">
                  <p className="info-card-title">Allergies or special requests</p>
                  <p className="info-card-text">Tell us about any allergy. We&apos;ll confirm what&apos;s possible before preparing your order.</p>
                </div>

                <div className="info-card bulk-card">
                  <p className="info-card-title">Bulk orders and services</p>
                  <p className="info-card-text">Feeding a crowd or planning an event?</p>
                  <div className="bulk-actions">
                    <input type="text" className="inline-input" aria-label="Your name for bulk request" placeholder="Your name" value={bulkName} onChange={(e)=>setBulkName(e.target.value)} />
                    <input type="text" className="inline-input" aria-label="Bulk request details" placeholder="What do you need? (date, quantity, event)" value={bulkDetails} onChange={(e)=>setBulkDetails(e.target.value)} />
                    <button className="btn-secondary" onClick={handleBulkRequest}>Send to the Chief Chef</button>
                  </div>
                  <p className="form-hint">{bulkHint}</p>
                </div>

                <div className="info-card">
                  <p className="info-card-title">Staff access</p>
                  <p className="info-card-text">Admin or Chief Chef? Sign in to manage orders, menu, and kitchen updates.</p>
                  <button className="btn-secondary" style={{marginTop:"12px"}} onClick={() => setView("staffView")}>Staff login</button>
                </div>

                <div className="dedication-card">
                  <p className="dedication-label">A little note</p>
                  <p className="dedication-text">For Aisha Aminu,<br /><span className="dedication-title">Hafizah, B.sc, CEO, CSV</span><span>You put love into every snack. I put a little into every line of this. I&apos;m so proud of you.</span></p>
                </div>
              </aside>
            </div>
          </section>
        )}

        {view === "trackView" && (
          <section className="view active">
            <div className="page-head">
              <div>
                <p className="eyebrow">Order tracking</p>
                <h2>My orders</h2>
                <p className="page-sub">Track orders placed from this device.</p>
              </div>
            </div>
            <div className="orders-list">
              {myOrders.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🧾</div>
                  <p><strong>No orders yet.</strong></p>
                  <p style={{marginTop:6,color:"#755b4e"}}>When you place an order from this device, it will show up here.</p>
                </div>
              ) : myOrders.map((o) => (
                <article className="order-card" key={o.id}>
                  <div className="order-top">
                    <div>
                      <p className="order-id">Order {o.id}</p>
                      <p className="order-meta">{fmtDate(o.createdAt)}</p>
                    </div>
                    <span className={`status-badge status-${o.status}`}>{statusLabel(o.status)}</span>
                  </div>
                  <ul className="order-items">
                    {o.items.map((it, i) => <li key={i}>{it.name} × {it.qty} <span style={{color:"#755b4e"}}>({naira(it.price*it.qty)})</span></li>)}
                  </ul>
                  {o.note ? <p className="order-note"><strong>Note:</strong> {o.note}</p> : null}
                  <div className="order-bottom"><div className="order-total">{naira(o.total)}</div></div>
                </article>
              ))}
            </div>
          </section>
        )}

        {view === "staffView" && (
          <section className="view active">
            {!isStaff ? (
              <div className="staff-login">
                <div className="login-card">
                  <p className="eyebrow">Staff access</p>
                  <h2>Sign in</h2>
                  <p className="page-sub">Admin and Chief Chef access. Use the demo credentials below to explore.</p>
                  <label className="field"><span>Role</span>
                    <select value={loginRole} onChange={(e)=>setLoginRole(e.target.value)}>
                      <option value="admin">Admin</option>
                      <option value="chef">Chief Chef</option>
                    </select>
                  </label>
                  <label className="field"><span>Password</span><input type="password" value={loginPass} onChange={(e)=>setLoginPass(e.target.value)} placeholder="Enter password" onKeyDown={(e)=>e.key==="Enter"&&login()} /></label>
                  <button className="btn-primary" onClick={login}>Sign in</button>
                  <p className="form-hint">Demo: Admin password <code>admin123</code> · Chief Chef password <code>chef123</code></p>
                  {loginError ? <p className="form-error">{loginError}</p> : null}
                </div>
              </div>
            ) : (
              <div className="staff-panel">
                <div className="panel-top">
                  <div>
                    <p className="eyebrow">{isAdmin ? "Admin" : "Chief Chef"} workspace</p>
                    <h2>{isAdmin ? "Admin dashboard" : "Kitchen dashboard"}</h2>
                    <p className="page-sub">{isAdmin ? "Manage orders, menu items, and shop settings." : "View incoming orders and update their status as you work."}</p>
                  </div>
                  <div className="panel-top-actions">
                    <span className="role-badge">{isAdmin ? "Admin" : "Chief Chef"}</span>
                    <button className="btn-ghost" onClick={logout}>Sign out</button>
                  </div>
                </div>

                <div className="panel-tabs">
                  {(isAdmin
                    ? [{id:"tabOrders",label:"Orders"},{id:"tabMenu",label:"Menu management"},{id:"tabAssistant",label:"Kitchen assistant"},{id:"tabSettings",label:"Settings"}]
                    : [{id:"tabOrders",label:"Orders"},{id:"tabAssistant",label:"Kitchen assistant"}]
                  ).map((t) => (
                    <button key={t.id} className={`tab-btn ${staffTab===t.id?"active":""}`} aria-pressed={staffTab===t.id} onClick={()=>setStaffTab(t.id)}>{t.label}</button>
                  ))}
                </div>

                {staffTab === "tabOrders" && (
                  <div className="panel-tab">
                    <div className="tab-head">
                      <h3>Orders</h3>
                      <div className="tab-head-actions">
                        <select className="filter-select" aria-label="Filter orders by status" value={orderFilter} onChange={(e)=>setOrderFilter(e.target.value)}>
                          <option value="all">All orders</option>
                          <option value="pending">Pending</option>
                          <option value="preparing">Preparing</option>
                          <option value="ready">Ready</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                    <div className="orders-list">
                      {filteredStaffOrders.length === 0 ? (
                        <div className="empty-state"><div className="empty-icon">📭</div><p>No orders {orderFilter!=="all" ? "with this status" : "yet"}.</p></div>
                      ) : filteredStaffOrders.map((o) => (
                        <article className="order-card" key={o.id}>
                          <div className="order-top">
                            <div>
                              <p className="order-id">Order {o.id}</p>
                              <p className="order-meta"><strong>{o.customerName}</strong> · {o.phone} · {fmtDate(o.createdAt)}</p>
                            </div>
                            <span className={`status-badge status-${o.status}`}>{statusLabel(o.status)}</span>
                          </div>
                          <ul className="order-items">
                            {o.items.map((it,i)=><li key={i}>{it.name} × {it.qty} <span style={{color:"#755b4e"}}>({naira(it.price*it.qty)})</span></li>)}
                          </ul>
                          {o.note ? <p className="order-note"><strong>Note:</strong> {o.note}</p> : null}
                          <div className="order-bottom">
                            <div className="order-total">{naira(o.total)}</div>
                            <div className="order-actions">
                              <select className="status-select" aria-label={`Status for order ${o.id}`} value={o.status} onChange={(e)=>updateOrderStatus(o.id, e.target.value)}>
                                {["pending","preparing","ready","delivered","cancelled"].map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
                              </select>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                {staffTab === "tabMenu" && isAdmin && (
                  <div className="panel-tab">
                    <div className="tab-head">
                      <h3>Menu items</h3>
                      <button className="btn-primary btn-small" onClick={() => openItemModal(null)}>+ Add item</button>
                    </div>
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead><tr><th>Item</th><th>Category</th><th>Price (₦)</th><th>Available</th><th>Actions</th></tr></thead>
                        <tbody>
                          {state.menu.length === 0 ? (
                            <tr><td colSpan={5} style={{padding:28,textAlign:"center",color:"#755b4e"}}>No menu items yet. Add one to get started.</td></tr>
                          ) : state.menu.map((item) => (
                            <tr key={item.id}>
                              <td><div className="table-item"><div className="table-emoji">{item.emoji || "🍴"}</div><div className="table-name">{item.name}</div></div></td>
                              <td>{item.category}</td>
                              <td>{naira(item.price)}</td>
                              <td>{item.available ? <span className="avail-pill avail-yes">Available</span> : <span className="avail-pill avail-no">Unavailable</span>}</td>
                              <td><div className="table-actions">
                                <button className="btn-sm" onClick={()=>openItemModal(item)}>Edit</button>
                                <button className="btn-sm danger" onClick={()=>deleteItem(item.id)}>Delete</button>
                              </div></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {staffTab === "tabAssistant" && (
                  <div className="panel-tab">
                    <div className="tab-head">
                      <h3>Kitchen assistant (automated)</h3>
                      <span className="assist-badge">Auto</span>
                    </div>
                    <div className="assistant-grid">
                      <div className="assist-card">
                        <p className="assist-card-title">At a glance</p>
                        <div className="assist-summary">
                          <div className="assist-stats">
                            <div className="assist-stat"><span className="assist-stat-num">{countsByStatus.pending}</span><span className="assist-stat-label">Pending</span></div>
                            <div className="assist-stat"><span className="assist-stat-num">{countsByStatus.preparing}</span><span className="assist-stat-label">Preparing</span></div>
                            <div className="assist-stat"><span className="assist-stat-num">{countsByStatus.ready}</span><span className="assist-stat-label">Ready</span></div>
                            <div className="assist-stat"><span className="assist-stat-num">{countsByStatus.delivered}</span><span className="assist-stat-label">Delivered</span></div>
                          </div>
                          <p className="assist-note">{activeOrders.length === 0 ? "No active orders right now. Good time to prep ingredients." : `You have ${activeOrders.length} active order(s) to handle.`}</p>
                        </div>
                      </div>
                      <div className="assist-card">
                        <p className="assist-card-title">Prep checklist (pending/preparing)</p>
                        <div className="assist-prep">
                          {prepEntries.length === 0 ? <p className="assist-empty">Nothing to prep right now.</p> : (
                            <ul className="assist-list">
                              {prepEntries.map(([name, qty]) => <li key={name}><span className="assist-item-name">{name}</span><span className="assist-item-qty">x{qty}</span></li>)}
                            </ul>
                          )}
                        </div>
                      </div>
                      <div className="assist-card">
                        <p className="assist-card-title">Allergy / note alerts</p>
                        <div className="assist-alerts">
                          {alerts.length === 0 ? <p className="assist-empty">No special requests or allergy notes on active orders.</p> : (
                            <ul className="assist-alert-list">
                              {alerts.map((a, i) => (
                                <li className={`assist-alert ${a.type==="allergy"?"is-allergy":""}`} key={i}>
                                  <div className="assist-alert-top">
                                    <span className="assist-alert-badge">{a.type==="allergy"?"Allergy/alert":"Note"}</span>
                                    <span className="assist-alert-order">{a.orderId} · {a.customer}</span>
                                  </div>
                                  <p className="assist-alert-text">{a.text}</p>
                                </li>
                              ))}
                            </ul>
                          )}
                          {allergenInfo.length > 0 ? <p className="assist-note small">Menu items with allergen info: {allergenInfo.join(", ")}.</p> : null}
                        </div>
                      </div>
                    </div>
                    <p className="form-hint" style={{textAlign:"left",marginTop:14}}>This assistant is automated from current order data. It flags notes/allergies and summarizes what to prep.</p>
                  </div>
                )}

                {staffTab === "tabSettings" && isAdmin && (
                  <div className="panel-tab">
                    <div className="tab-head"><h3>Settings</h3></div>
                    <div className="settings-card">
                      <label className="field"><span>WhatsApp number for orders (international format, no +)</span><input type="text" value={settingsForm.whatsappNumber} onChange={(e)=>setSettingsForm({...settingsForm, whatsappNumber:e.target.value})} placeholder="e.g. 2348012345678" /><small className="field-help">Customer orders will be sent to this WhatsApp number.</small></label>
                      <label className="field"><span>Chief Chef WhatsApp number (for bulk/service requests)</span><input type="text" value={settingsForm.chefWhatsappNumber} onChange={(e)=>setSettingsForm({...settingsForm, chefWhatsappNumber:e.target.value})} placeholder="e.g. 2348012345678" /><small className="field-help">Bulk/service requests go here. Falls back to the order number if empty.</small></label>
                      <label className="field"><span>Banner message</span><input type="text" value={settingsForm.bannerText} onChange={(e)=>setSettingsForm({...settingsForm, bannerText:e.target.value})} placeholder="e.g. Order party packs 2 days ahead." /></label>
                      <label className="field"><span>Shop name</span><input type="text" value={settingsForm.shopName} onChange={(e)=>setSettingsForm({...settingsForm, shopName:e.target.value})} /></label>
                      <label className="field"><span>Tagline</span><input type="text" value={settingsForm.tagline} onChange={(e)=>setSettingsForm({...settingsForm, tagline:e.target.value})} /></label>
                      <div className="settings-row">
                        <label className="field"><span>Admin password</span><input type="text" value={settingsForm.adminPassword} onChange={(e)=>setSettingsForm({...settingsForm, adminPassword:e.target.value})} /></label>
                        <label className="field"><span>Chief Chef password</span><input type="text" value={settingsForm.chefPassword} onChange={(e)=>setSettingsForm({...settingsForm, chefPassword:e.target.value})} /></label>
                      </div>
                      <button className="btn-primary btn-small" onClick={saveSettings}>Save settings</button>
                      {settingsHint ? <p className="form-hint" style={{color: settingsHint.includes("saved") ? "#1f7047" : "#b03a3a"}}>{settingsHint}</p> : null}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="site-footer">
        <p>{"\u00A9"} {new Date().getFullYear()} {state.settings.shopName} {"\u00B7"} Made with love.</p>
      </footer>

      {modalOpen && (
        <div className="modal-overlay" onClick={(e)=>{ if(e.target===e.currentTarget) setModalOpen(false); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-label={editingItem ? "Edit menu item" : "Add menu item"}>
            <div className="modal-head">
              <h3>{editingItem ? "Edit item" : "Add item"}</h3>
              <button className="icon-btn" aria-label="Close" onClick={()=>setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <label className="field"><span>Name</span><input type="text" value={itemForm.name} onChange={(e)=>setItemForm({...itemForm,name:e.target.value})} placeholder="e.g. Puff-puff (10 pieces)" /></label>
              <div className="settings-row">
                <label className="field"><span>Category</span><input type="text" value={itemForm.category} onChange={(e)=>setItemForm({...itemForm,category:e.target.value})} placeholder="e.g. Small bites" /></label>
                <label className="field"><span>Emoji</span><input type="text" value={itemForm.emoji} onChange={(e)=>setItemForm({...itemForm,emoji:e.target.value})} placeholder="e.g. 🥟" /></label>
              </div>
              <div className="settings-row">
                <label className="field"><span>Price (₦)</span><input type="number" min="0" value={itemForm.price} onChange={(e)=>setItemForm({...itemForm,price:e.target.value})} /></label>
                <label className="field"><span>Available</span>
                  <select value={itemForm.available} onChange={(e)=>setItemForm({...itemForm,available:e.target.value})}>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
              </div>
              <label className="field"><span>Ingredients (sample / info)</span><textarea rows={3} value={itemForm.ingredients} onChange={(e)=>setItemForm({...itemForm,ingredients:e.target.value})} placeholder="e.g. Flour 30 g, sugar 5 g... Contains wheat." /></label>
              {itemError ? <p className="form-error">{itemError}</p> : null}
            </div>
            <div className="modal-foot">
              <button className="btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
              <button className="btn-primary btn-small" onClick={saveItem}>Save item</button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast ${toast ? "show" : ""}`} aria-live="polite">{toast}</div>
    </>
  );
}
