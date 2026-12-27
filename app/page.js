"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "scam_v2";

const SAMPLE_MENU = [
  { id: "puff", group: "Small bites", name: "Puff-puff", price: 1000, emoji: "🧆", photo: "", available: true, ingredients: "Flour, sugar, yeast, water, vegetable oil.", amounts: "About 10 pieces per serving (sample).", allergens: "Contains wheat/gluten. Fried in shared oil." },
  { id: "meatpie", group: "Small bites", name: "Meat pie", price: 1200, emoji: "🥧", photo: "", available: true, ingredients: "Flour, margarine, minced beef, potato, carrot, seasoning.", amounts: "1 piece (sample).", allergens: "Contains wheat/gluten; may contain milk/egg." },
  { id: "sausage", group: "Small bites", name: "Sausage roll", price: 700, emoji: "🌭", photo: "", available: true, ingredients: "Flour, margarine, sausage, egg wash.", amounts: "1 roll (sample).", allergens: "Contains wheat/gluten and egg." },
  { id: "samosa", group: "Small bites", name: "Samosa", price: 1500, emoji: "🥟", photo: "", available: true, ingredients: "Flour wrap, minced beef/veg, onion, spices.", amounts: "4 pieces per serving (sample).", allergens: "Contains wheat/gluten." },
  { id: "zobo", group: "Cold drinks", name: "Zobo", price: 800, emoji: "🥤", photo: "", available: true, ingredients: "Hibiscus leaves, ginger, pineapple peel, sugar (sample).", amounts: "1 bottle/cup (sample).", allergens: "No common allergens declared (sample)." },
  { id: "chapman", group: "Cold drinks", name: "Chapman", price: 2000, emoji: "🍹", photo: "", available: true, ingredients: "Mixed fruit soda, grenadine, bitters, citrus, cucumber (sample).", amounts: "1 cup (sample).", allergens: "May contain traces depending on mixer/bitters (sample)." },
];

const SAMPLE_ORDERS = [
  { id: "SC-1001", customer: "Amaka (sample)", time: "Today, 10:15 AM", items: [{ name: "Puff-puff", qty: 2 }, { name: "Zobo", qty: 1 }], total: 2800, note: "No pepper please.", status: "Pending" },
  { id: "SC-1002", customer: "Tunde (sample)", time: "Today, 11:40 AM", items: [{ name: "Meat pie", qty: 1 }, { name: "Chapman", qty: 2 }], total: 5200, note: "", status: "Preparing" },
  { id: "SC-1003", customer: "Chioma (sample)", time: "Today, 12:05 PM", items: [{ name: "Samosa", qty: 1 }], total: 1500, note: "Allergy: no egg.", status: "Ready" },
];

const SAMPLE_REQUESTS = [
  { id: "RQ-2001", type: "Bulk order", name: "Ngozi (sample)", date: "2026-12-31", qty: "30 guests", details: "Small chops for office meeting. Please confirm options.", status: "New" },
  { id: "RQ-2002", type: "Service request", name: "Ibrahim (sample)", date: "2027-01-05", qty: "50 snack packs", details: "Birthday party service. Need delivery quote.", status: "New" },
];

const DEFAULT_SHOP = {
  open: true,
  bannerReleased: false,
  bannerText: "Fresh snacks today — order before 4 PM! (sample banner)",
  whatsappNumber: "", // do not invent real contact details
  hours: "Mon–Sat, 9:00 AM – 6:00 PM (sample)",
  deliveryFee: "₦1,500 within city (sample)",
};

function naira(n) { return "₦" + Number(n || 0).toLocaleString("en-NG"); }

function loadSaved() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

function makeParticles() {
  // 42 particles alternating star/snowflake
  const out = [];
  for (let i = 0; i < 42; i++) {
    const isStar = i % 2 === 0;
    const size = 9 + Math.round((i * 37 % 12)); // 9-20 deterministic spread
    const left = (i * 23) % 96; // 0-95
    const duration = 7 + (i * 13 % 10); // 7-16
    const delay = -((i * 29 % 160) / 10); // 0 to -15.9s
    out.push({
      id: i,
      kind: isStar ? "star" : "snow",
      char: isStar ? "★" : "❄",
      size,
      left,
      duration,
      delay,
    });
  }
  return out;
}

const PARTICLES = makeParticles();

export default function Home() {
  const [view, setView] = useState("customer");
  const [adminTab, setAdminTab] = useState("today");
  const [menu, setMenu] = useState(SAMPLE_MENU);
  const [cart, setCart] = useState({}); // id -> qty
  const [specialRequest, setSpecialRequest] = useState("");
  const [shop, setShop] = useState(DEFAULT_SHOP);
  const [orders, setOrders] = useState(SAMPLE_ORDERS);
  const [requests, setRequests] = useState(SAMPLE_REQUESTS);
  const [openIngredients, setOpenIngredients] = useState({});
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({ type: "Bulk order", name: "", date: "", qty: "", details: "" });
  const [bulkSent, setBulkSent] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([
    { from: "bot", text: "Hi! I'm the Snacks Corner automated assistant. I can help with prices, delivery, payment, bulk orders, and placing an order." },
  ]);
  const [chatTyping, setChatTyping] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    const saved = loadSaved();
    if (saved) {
      if (saved.menu) setMenu(saved.menu);
      if (saved.cart) setCart(saved.cart);
      if (typeof saved.specialRequest === "string") setSpecialRequest(saved.specialRequest);
      if (saved.shop) setShop({ ...DEFAULT_SHOP, ...saved.shop });
      if (saved.orders) setOrders(saved.orders);
      if (saved.requests) setRequests(saved.requests);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload = { menu, cart, specialRequest, shop, orders, requests };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [menu, cart, specialRequest, shop, orders, requests, hydrated]);

  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatTyping, chatOpen]);

  const groupedMenu = useMemo(() => {
    const groups = [];
    for (const item of menu) {
      let g = groups.find((x) => x.name === item.group);
      if (!g) { g = { name: item.group, items: [] }; groups.push(g); }
      g.items.push(item);
    }
    // Ensure requested groups order
    const order = ["Small bites", "Cold drinks"];
    groups.sort((a,b) => {
      const ia = order.indexOf(a.name); const ib = order.indexOf(b.name);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return groups;
  }, [menu]);

  const total = useMemo(() => {
    return menu.reduce((sum, item) => sum + (cart[item.id] || 0) * item.price, 0);
  }, [menu, cart]);

  const totalCount = useMemo(() => Object.values(cart).reduce((a,b)=>a + (Number(b)||0), 0), [cart]);

  function setQty(id, delta) {
    setCart((prev) => {
      const next = { ...prev };
      const cur = Number(next[id] || 0);
      const val = Math.max(0, cur + delta);
      if (val === 0) delete next[id]; else next[id] = val;
      return next;
    });
  }

  function toggleIngredients(id) {
    setOpenIngredients((p) => ({ ...p, [id]: !p[id] }));
  }

  function placeWhatsAppOrder() {
    if (totalCount === 0) return;
    const lines = [];
    lines.push("Hello Snacks Corner and More! I would like to place an order.");
    lines.push("");
    lines.push("Order:");
    for (const item of menu) {
      const qty = cart[item.id] || 0;
      if (qty > 0) lines.push(`- ${item.name} x${qty} (${naira(item.price * qty)})`);
    }
    lines.push("");
    lines.push(`Total: ${naira(total)}`);
    if (specialRequest.trim()) {
      lines.push(`Allergies / special request: ${specialRequest.trim()}`);
    }
    lines.push("");
    lines.push("Please confirm availability and delivery/payment details. Thank you!");
    const msg = encodeURIComponent(lines.join("\n"));
    const num = (shop.whatsappNumber || "").replace(/[^\d]/g, "");
    const url = num ? `https://wa.me/${num}?text=${msg}` : `https://wa.me/?text=${msg}`;
    window.open(url, "_blank", "noopener");

    // add to local orders list for admin demo
    const order = {
      id: "SC-" + Math.floor(1000 + Math.random() * 9000),
      customer: "Website customer (sample)",
      time: "Just now",
      items: menu.filter(m => (cart[m.id]||0) > 0).map(m => ({ name: m.name, qty: cart[m.id] })),
      total,
      note: specialRequest.trim(),
      status: "Pending",
    };
    setOrders((prev) => [order, ...prev]);
    setCart({});
    setSpecialRequest("");
  }

  function submitBulk(e) {
    e.preventDefault();
    const text = [
      "Hello Chief Chef (Snacks Corner and More), I have a request.",
      "",
      `Type: ${bulkForm.type}`,
      `Name: ${bulkForm.name || "(not provided)"}`,
      `Date: ${bulkForm.date || "(not provided)"}`,
      `Quantity/guests: ${bulkForm.qty || "(not provided)"}`,
      `Details: ${bulkForm.details || "(not provided)"}`,
      "",
      "Please let me know if this is possible. Thank you!"
    ].join("\n");
    const num = (shop.whatsappNumber || "").replace(/[^\d]/g, "");
    const url = num ? `https://wa.me/${num}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;

    const req = {
      id: "RQ-" + Math.floor(2000 + Math.random() * 9000),
      type: bulkForm.type,
      name: bulkForm.name || "Website customer (sample)",
      date: bulkForm.date || "Not set",
      qty: bulkForm.qty || "Not set",
      details: bulkForm.details || "",
      status: "New",
    };
    setRequests((prev) => [req, ...prev]);
    window.open(url, "_blank", "noopener");
    setBulkSent("Sent to WhatsApp (sample request saved for the Chef tab).");
    setBulkForm({ type: "Bulk order", name: "", date: "", qty: "", details: "" });
  }

  function getBotReply(input) {
    const q = input.toLowerCase();
    const has = (...words) => words.some(w => q.includes(w));
    if (has("allerg", "allergy", "gluten", "nut", "milk", "egg")) {
      return "For allergies or special ingredients, please use the allergies/special request box or send your question to the Chief Chef. We don’t want to guess — the Chef can confirm what’s safe for you. Would you like to place an order now?";
    }
    if (has("price", "cost", "how much")) {
      const lines = menu.map(m => `${m.name}: ${naira(m.price)}`).join(". ");
      return `Here are our current prices (sample menu): ${lines}. Ready to add something to your box?`;
    }
    if (has("deliver", "pickup", "pick up")) {
      return `Delivery/pickup info (sample): ${shop.hours}. Delivery fee: ${shop.deliveryFee}. For exact delivery timing, please confirm on WhatsApp when ordering. Want to start an order?`;
    }
    if (has("pay", "payment", "transfer", "cash")) {
      return "Payment details are confirmed on WhatsApp (sample). We don’t show real payment/contact details here. Tap “Order on WhatsApp” when your box is ready and we’ll confirm payment with you.";
    }
    if (has("bulk", "party", "event", "cater", "service", "guest")) {
      return "For bulk orders or services, tap “Request a bulk order or service” below the menu. It opens a form you can send to the Chief Chef. I can also help you pick items for your box now.";
    }
    if (has("order", "buy", "whatsapp", "hungry", "menu")) {
      return "To order: add items with the + buttons, type any allergies/special request, then tap “Order on WhatsApp” in the gold footer. I can help with prices or delivery questions too!";
    }
    if (has("hello", "hi", "hey", "good")) {
      return "Hello! Welcome to Snacks Corner and More 😊 I can help with prices, delivery, payment, bulk orders, or how to place an order. What would you like to know?";
    }
    return "I’m an automated assistant. I can help with prices, delivery, payment, bulk orders, and placing an order. For allergy confirmations, I’ll refer you to the Chief Chef. Would you like to order on WhatsApp?";
  }

  function sendChat(text) {
    const msg = (text ?? chatInput).trim();
    if (!msg || chatTyping) return;
    setChatMessages((prev) => [...prev, { from: "user", text: msg }]);
    setChatInput("");
    setChatTyping(true);
    setTimeout(() => {
      const reply = getBotReply(msg);
      setChatMessages((prev) => [...prev, { from: "bot", text: reply }]);
      setChatTyping(false);
    }, 400);
  }

  const salesTotal = useMemo(() => orders.reduce((s,o)=>s + Number(o.total||0), 0), [orders]);
  const statusOptions = ["Pending", "Preparing", "Ready", "Delivered"];

  return (
    <div className="page-shell">
      {/* Falling gold stars and white snowflakes (decorative) */}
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

      <div className="top-switch">
        <button
          type="button"
          className={`switch-pill ${view === "customer" ? "active" : ""}`}
          onClick={() => setView("customer")}
          aria-pressed={view === "customer"}
        >
          Customer page
        </button>
        <button
          type="button"
          className={`switch-pill ${view === "admin" ? "active" : ""}`}
          onClick={() => setView("admin")}
          aria-pressed={view === "admin"}
        >
          Admin page
        </button>
      </div>

      {view === "customer" ? (
        <>
          <main className="customer-page">
            <div className="logo-wrap">
              <img
                src="/snacks-corner-logo-2400.png"
                alt="Snacks Corner and More logo"
                className="logo-circle"
              />
            </div>

            {shop.bannerReleased && shop.bannerText.trim() ? (
              <div className="gold-banner" role="status">
                {shop.bannerText}
              </div>
            ) : null}

            {groupedMenu.map((group) => (
              <section key={group.name} aria-labelledby={`group-${group.name}`}>
                <h2 className="group-title" id={`group-${group.name}`}>{group.name}</h2>
                <div className="menu-list">
                  {group.items.map((item) => {
                    const qty = cart[item.id] || 0;
                    const open = !!openIngredients[item.id];
                    return (
                      <article className="menu-row" key={item.id}>
                        <div className="menu-row-main">
                          <div className="food-circle" aria-hidden="true">
                            {item.photo ? <img src={item.photo} alt="" /> : <span>{item.emoji || "🍽️"}</span>}
                          </div>
                          <div>
                            <p className="item-name">{item.name}</p>
                            <p className="item-price">{naira(item.price)}</p>
                            {!item.available ? <span className="sold-out-tag">Sold out</span> : <p className="item-meta">Tap + to add to your box</p>}
                          </div>
                          <div className="qty-controls" aria-label={`${item.name} quantity controls`}>
                            <button
                              type="button"
                              className="qty-btn"
                              aria-label={`Decrease ${item.name}`}
                              onClick={() => setQty(item.id, -1)}
                              disabled={qty === 0}
                            >
                              −
                            </button>
                            <span className="qty-num" aria-label={`${item.name} quantity`}>{qty}</span>
                            <button
                              type="button"
                              className="qty-btn"
                              aria-label={`Increase ${item.name}`}
                              onClick={() => setQty(item.id, 1)}
                              disabled={!item.available}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="ingredients-toggle"
                          onClick={() => toggleIngredients(item.id)}
                          aria-expanded={open}
                          aria-controls={`ingredients-${item.id}`}
                        >
                          {open ? "Hide ingredients & allergens" : "View ingredients & allergens"}
                        </button>
                        {open && (
                          <div className="ingredients-panel" id={`ingredients-${item.id}`}>
                            <p><strong>Ingredients:</strong> {item.ingredients}</p>
                            <p><strong>Amount:</strong> {item.amounts}</p>
                            <p><strong>Allergens:</strong> {item.allergens}</p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}

            <div className="field-box">
              <label className="field-label" htmlFor="special-request">Allergies or special requests</label>
              <textarea
                id="special-request"
                className="textarea-input"
                placeholder="Tell us about allergies or any special request..."
                value={specialRequest}
                onChange={(e) => setSpecialRequest(e.target.value)}
              />
              <p className="helper-text">For allergy confirmation, the Chief Chef will confirm on WhatsApp.</p>
            </div>

            <div className="bulk-cta-wrap">
              <button type="button" className="btn-outline btn-block" onClick={() => { setBulkSent(""); setBulkOpen(true); }}>
                Request a bulk order or service
              </button>
            </div>

            <p className="helper-text" style={{ marginTop: "1rem", textAlign: "center" }}>
              Menu shown with sample data. Contact details are confirmed by the shop.
            </p>
          </main>

          <button type="button" className="ask-us-btn" onClick={() => setChatOpen(true)} aria-haspopup="dialog">
            Ask us
          </button>

          <footer className="order-footer">
            <div className="order-footer-inner">
              <div>
                <p className="footer-total-label">Total</p>
                <p className="footer-total-value">{naira(total)}</p>
              </div>
              <button
                type="button"
                className="whatsapp-pill"
                onClick={placeWhatsAppOrder}
                disabled={totalCount === 0}
                aria-disabled={totalCount === 0}
              >
                Order on WhatsApp
              </button>
            </div>
          </footer>
        </>
      ) : (
        <>
          <main className="admin-page">
            <div className="admin-header">
              <p className="helper-text" style={{ marginBottom: "0.35rem", fontWeight: 800, color: "#f6d47a" }}>Snacks Corner and More</p>
              <h1 className="admin-title">Admin</h1>
              <div className="sample-note">Sample data shown for demo. Do not invent real contact details.</div>
            </div>

            {adminTab === "today" && (
              <section aria-label="Today">
                <div className="stat-card">
                  <p className="stat-label">Today&apos;s sales total</p>
                  <p className="stat-value">{naira(salesTotal)}</p>
                  <p className="helper-text">{orders.length} order(s)</p>
                </div>

                <div className="admin-list">
                  {orders.map((order) => (
                    <article className="admin-card" key={order.id}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", alignItems: "flex-start", flexWrap: "wrap" }}>
                        <div>
                          <p className="admin-card-title">{order.id} — {order.customer}</p>
                          <p className="admin-card-meta">{order.time}</p>
                        </div>
                        <p className="item-price" style={{ marginTop: 0 }}>{naira(order.total)}</p>
                      </div>
                      <ul className="admin-card-items">
                        {order.items.map((it, idx) => <li key={idx}>{it.name} × {it.qty}</li>)}
                      </ul>
                      {order.note ? <p className="admin-card-meta" style={{ marginTop: "0.6rem" }}><strong style={{ color: "#fff8e8" }}>Note:</strong> {order.note}</p> : null}
                      <div className="status-row" aria-label={`Status for ${order.id}`}>
                        {statusOptions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            className={`status-btn ${order.status === s ? "active" : ""}`}
                            onClick={() => setOrders((prev) => prev.map((o) => o.id === order.id ? { ...o, status: s } : o))}
                            aria-pressed={order.status === s}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {adminTab === "menu" && (
              <section aria-label="Menu">
                <div className="admin-list">
                  {menu.map((item) => (
                    <article className="admin-card" key={item.id}>
                      <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
                        <div className="food-circle" aria-hidden="true" style={{ width: "3rem", height: "3rem", fontSize: "1.3rem" }}>
                          <span>{item.emoji || "🍽️"}</span>
                        </div>
                        <div>
                          <p className="admin-card-title">{item.name}</p>
                          <p className="admin-card-meta">{item.group}</p>
                        </div>
                      </div>
                      <div className="admin-field-row">
                        <div>
                          <label className="admin-inline-label" htmlFor={`price-${item.id}`}>Price (₦)</label>
                          <input
                            id={`price-${item.id}`}
                            className="text-input"
                            type="number"
                            min="0"
                            value={item.price}
                            onChange={(e) => setMenu((prev) => prev.map((m) => m.id === item.id ? { ...m, price: Number(e.target.value || 0) } : m))}
                          />
                        </div>
                        <div>
                          <span className="admin-inline-label">Availability</span>
                          <button
                            type="button"
                            className={`mini-toggle ${item.available ? "on" : "off"}`}
                            onClick={() => setMenu((prev) => prev.map((m) => m.id === item.id ? { ...m, available: !m.available } : m))}
                            aria-pressed={item.available}
                          >
                            {item.available ? "Available" : "Sold out"}
                          </button>
                        </div>
                      </div>
                      <div className="admin-field-row single">
                        <div>
                          <label className="admin-inline-label" htmlFor={`ing-${item.id}`}>Ingredients</label>
                          <input
                            id={`ing-${item.id}`}
                            className="text-input"
                            value={item.ingredients}
                            onChange={(e) => setMenu((prev) => prev.map((m) => m.id === item.id ? { ...m, ingredients: e.target.value } : m))}
                          />
                        </div>
                      </div>
                      <div className="admin-field-row single">
                        <div>
                          <label className="admin-inline-label" htmlFor={`amt-${item.id}`}>Amount / portion</label>
                          <input
                            id={`amt-${item.id}`}
                            className="text-input"
                            value={item.amounts}
                            onChange={(e) => setMenu((prev) => prev.map((m) => m.id === item.id ? { ...m, amounts: e.target.value } : m))}
                          />
                        </div>
                      </div>
                      <div className="admin-field-row single">
                        <div>
                          <label className="admin-inline-label" htmlFor={`alg-${item.id}`}>Allergens</label>
                          <input
                            id={`alg-${item.id}`}
                            className="text-input"
                            value={item.allergens}
                            onChange={(e) => setMenu((prev) => prev.map((m) => m.id === item.id ? { ...m, allergens: e.target.value } : m))}
                          />
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {adminTab === "chef" && (
              <section aria-label="Chef">
                <div className="admin-list">
                  {requests.length === 0 ? (
                    <div className="admin-card"><p className="admin-card-meta">No bulk/service requests yet.</p></div>
                  ) : requests.map((r) => (
                    <article className="admin-card" key={r.id}>
                      <p className="admin-card-title">{r.type} — {r.name}</p>
                      <p className="admin-card-meta">Date: {r.date} · Qty/guests: {r.qty}</p>
                      <p className="admin-card-meta" style={{ marginTop: "0.6rem" }}>{r.details || "No details."}</p>
                      <p className="admin-card-meta" style={{ marginTop: "0.6rem" }}><strong style={{ color: "#fff8e8" }}>Status:</strong> {r.status}</p>
                      <div className="status-row">
                        <button type="button" className={`status-btn ${r.status === "Accepted" ? "active" : ""}`} onClick={() => setRequests((prev) => prev.map((x) => x.id === r.id ? { ...x, status: "Accepted" } : x))}>Accept</button>
                        <button type="button" className={`status-btn ${r.status === "Declined" ? "active" : ""}`} onClick={() => setRequests((prev) => prev.map((x) => x.id === r.id ? { ...x, status: "Declined" } : x))}>Decline</button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {adminTab === "shop" && (
              <section aria-label="Shop settings">
                <div className="shop-stack">
                  <div className="admin-card">
                    <p className="admin-card-title">Shop status</p>
                    <p className="admin-card-meta" style={{ marginBottom: "0.8rem" }}>Show customers whether the shop is open.</p>
                    <button
                      type="button"
                      className={`mini-toggle ${shop.open ? "on" : "off"}`}
                      onClick={() => setShop((p) => ({ ...p, open: !p.open }))}
                      aria-pressed={shop.open}
                    >
                      {shop.open ? "Open" : "Closed"}
                    </button>
                  </div>

                  <div className="admin-card">
                    <p className="admin-card-title">Banner</p>
                    <p className="admin-card-meta" style={{ marginBottom: "0.8rem" }}>Release the banner to show it on the customer page.</p>
                    <button
                      type="button"
                      className={`mini-toggle ${shop.bannerReleased ? "on" : "off"}`}
                      onClick={() => setShop((p) => ({ ...p, bannerReleased: !p.bannerReleased }))}
                      aria-pressed={shop.bannerReleased}
                      style={{ marginBottom: "0.8rem" }}
                    >
                      {shop.bannerReleased ? "Banner released" : "Banner hidden"}
                    </button>
                    <label className="admin-inline-label" htmlFor="banner-text">Banner text</label>
                    <input id="banner-text" className="text-input" value={shop.bannerText} onChange={(e) => setShop((p) => ({ ...p, bannerText: e.target.value }))} />
                  </div>

                  <div className="admin-card">
                    <p className="admin-card-title">Contact & details</p>
                    <div className="admin-field-row single">
                      <div>
                        <label className="admin-inline-label" htmlFor="wa-num">WhatsApp number (international format, no +)</label>
                        <input id="wa-num" className="text-input" value={shop.whatsappNumber} onChange={(e) => setShop((p) => ({ ...p, whatsappNumber: e.target.value }))} placeholder="e.g. 2348012345678" />
                        <p className="helper-text">Do not invent real contact details. Enter the shop number when ready.</p>
                      </div>
                    </div>
                    <div className="admin-field-row single" style={{ marginTop: "0.8rem" }}>
                      <div>
                        <label className="admin-inline-label" htmlFor="hours">Hours</label>
                        <input id="hours" className="text-input" value={shop.hours} onChange={(e) => setShop((p) => ({ ...p, hours: e.target.value }))} />
                      </div>
                    </div>
                    <div className="admin-field-row single" style={{ marginTop: "0.8rem" }}>
                      <div>
                        <label className="admin-inline-label" htmlFor="delivery">Delivery fee</label>
                        <input id="delivery" className="text-input" value={shop.deliveryFee} onChange={(e) => setShop((p) => ({ ...p, deliveryFee: e.target.value }))} />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </main>

          <nav className="bottom-tabs" aria-label="Admin tabs">
            <div className="bottom-tabs-inner">
              {[
                { id: "today", label: "Today" },
                { id: "menu", label: "Menu" },
                { id: "chef", label: "Chef" },
                { id: "shop", label: "Shop" },
              ].map((t) => (
                <button key={t.id} type="button" className={`tab-btn ${adminTab === t.id ? "active" : ""}`} onClick={() => setAdminTab(t.id)} aria-pressed={adminTab === t.id}>
                  {t.label}
                </button>
              ))}
            </div>
          </nav>
        </>
      )}

      {/* Bulk order modal */}
      {bulkOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Request a bulk order or service" onClick={(e) => { if (e.target === e.currentTarget) setBulkOpen(false); }}>
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <h2 className="modal-title">Bulk order or service</h2>
                <p className="modal-sub">Send your request to the Chief Chef on WhatsApp.</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setBulkOpen(false)} aria-label="Close">×</button>
            </div>
            <form onSubmit={submitBulk}>
              <div className="modal-fields">
                <div>
                  <label className="field-label" htmlFor="bulk-type">Request type</label>
                  <select id="bulk-type" className="select-input" value={bulkForm.type} onChange={(e) => setBulkForm((p) => ({ ...p, type: e.target.value }))}>
                    <option>Bulk order</option>
                    <option>Service request</option>
                    <option>Event catering</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="bulk-name">Name</label>
                  <input id="bulk-name" className="text-input" value={bulkForm.name} onChange={(e) => setBulkForm((p) => ({ ...p, name: e.target.value }))} placeholder="Your name" />
                </div>
                <div>
                  <label className="field-label" htmlFor="bulk-date">Date</label>
                  <input id="bulk-date" className="text-input" type="date" value={bulkForm.date} onChange={(e) => setBulkForm((p) => ({ ...p, date: e.target.value }))} />
                </div>
                <div>
                  <label className="field-label" htmlFor="bulk-qty">Quantity or guests</label>
                  <input id="bulk-qty" className="text-input" value={bulkForm.qty} onChange={(e) => setBulkForm((p) => ({ ...p, qty: e.target.value }))} placeholder="e.g. 40 guests / 60 snack packs" />
                </div>
                <div>
                  <label className="field-label" htmlFor="bulk-details">Details</label>
                  <textarea id="bulk-details" className="textarea-input" value={bulkForm.details} onChange={(e) => setBulkForm((p) => ({ ...p, details: e.target.value }))} placeholder="Tell us what you need..." />
                </div>
              </div>
              {bulkSent ? <p className="helper-text" style={{ marginTop: "0.8rem", color: "#f6d47a" }}>{bulkSent}</p> : null}
              <div className="modal-actions">
                <button type="submit" className="btn-gold">Send to the Chief Chef</button>
                <button type="button" className="btn-dark" onClick={() => setBulkOpen(false)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Chat modal */}
      {chatOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Ask us chat" onClick={(e) => { if (e.target === e.currentTarget) setChatOpen(false); }}>
          <div className="chat-card">
            <div className="chat-head">
              <div>
                <h2 className="modal-title" style={{ fontSize: "1.35rem" }}>Ask us</h2>
                <span className="chat-label">Automated assistant</span>
              </div>
              <button type="button" className="modal-close" onClick={() => setChatOpen(false)} aria-label="Close chat">×</button>
            </div>
            <div className="chat-messages" aria-live="polite">
              {chatMessages.map((m, i) => (
                <div key={i} className={`chat-bubble ${m.from === "user" ? "user" : "bot"}`}>{m.text}</div>
              ))}
              {chatTyping ? <div className="chat-bubble bot">Typing...</div> : null}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-quick" aria-label="Quick questions">
              {["Prices", "Delivery", "Payment", "Bulk order"].map((q) => (
                <button key={q} type="button" className="quick-chip" onClick={() => sendChat(q)}>{q}</button>
              ))}
            </div>
            <div className="chat-input-row">
              <input
                className="text-input"
                aria-label="Type your question"
                placeholder="Ask a question..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendChat(); } }}
              />
              <button type="button" className="send-btn" onClick={() => sendChat()} aria-label="Send message">Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
