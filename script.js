const SUPABASE_URL = "https://njokjetyvazyyrgfmxbc.supabase.co";

const SUPABASE_KEY = "sb_publishable_e0U8Wg_KjZ6t4AXdDSrSXA_kirNcKIR";

const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
const siteIntro = document.querySelector("#siteIntro");
const enterSite = document.querySelector("#enterSite");

if (siteIntro instanceof HTMLDialogElement && enterSite instanceof HTMLButtonElement) {
  siteIntro.showModal();
  siteIntro.addEventListener("close", () => {
    document.body.classList.add("site-entered");
    document.querySelector("#mainContent")?.focus({ preventScroll: true });
  });
  siteIntro.addEventListener("keydown", (event) => {
    if (event.key === "Escape") siteIntro.close();
  });
  enterSite.addEventListener("click", () => siteIntro.close());
}

const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const logoLink = document.querySelector(".navbar .logo");

if (logoLink) {
  logoLink.addEventListener("click", (event) => {
    if (!window.confirm("Open Jea's Brew & Bites on Facebook?")) {
      event.preventDefault();
    }
  });
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const revealTextElements = document.querySelectorAll(
  "main h1, main h2, main h3, main p, main blockquote, main li, main figcaption, main .button, main .filter-button, main .menu-card-info > strong, .navbar .logo, .nav-links a, .site-footer a, .site-footer p, .site-footer small"
);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (revealTextElements.length && "IntersectionObserver" in window && !prefersReducedMotion) {
  const textObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("scroll-revealed", entry.isIntersecting);
    });
  }, { threshold: 0.15 });

  revealTextElements.forEach((element) => {
    element.classList.add("scroll-reveal");
    textObserver.observe(element);
  });
}

// HOMEPAGE MENU FILTERS (if present on this page)
const filterButtons = document.querySelectorAll(".filter-button");
const menuCards = document.querySelectorAll(".menu-card");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedCategory = button.dataset.filter;
    filterButtons.forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    menuCards.forEach((card) => {
      card.hidden = !(selectedCategory === "all" || card.dataset.category === selectedCategory);
    });
  });
});

const moodButtons = document.querySelectorAll(".mood-button");
const moodDrink = document.querySelector("#moodDrink");
const moodNote = document.querySelector("#moodNote");
const moodAddButton = document.querySelector("#moodAddToCart");

if (moodDrink && moodNote) {
  moodButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const isDeselecting = button.classList.contains("is-active");
      moodButtons.forEach((item) => {
        item.classList.remove("is-active");
        item.setAttribute("aria-pressed", "false");
      });
      if (isDeselecting) {
        moodDrink.textContent = "Choose a mood";
        moodNote.textContent = "Select a mood above to find a drink that fits.";
        if (moodAddButton) moodAddButton.disabled = true;
        return;
      }
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      moodDrink.textContent = button.dataset.drink;
      moodNote.textContent = button.dataset.note;
      if (moodAddButton) moodAddButton.disabled = false;
    });
  });
}

// COPYRIGHT YEAR
const yearElement = document.querySelector("#year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

// ===== CART & ORDERING =====
(function () {
  if (!document.querySelector(".menu-card, #moodAddToCart")) return;

  const peso = (n) => "₱" + Number(n || 0).toLocaleString("en-PH");
  const MAX_QTY = 10;   // most of one drink per order. Change this number.
  const PICKUP_NAME = "Jea's Brew & Bites";
  const PICKUP_ADDRESS = "Block 1, Lot 16 Katipunan Avenue, Brgy. San Bartolome, Quezon City";

  // sizes and add-ons (the admin can change these on admin.html)
  const DEFAULT_SIZES = [
    { name: "Small", extra: 0 },
    { name: "Medium", extra: 20 },
    { name: "Large", extra: 40 }
  ];
  const DEFAULT_ADDONS = [
    { name: "Extra Espresso", price: 25 },
    { name: "Coffee Jelly", price: 15 },
    { name: "Whipped Cream", price: 20 },
    { name: "Biscoff Drizzle", price: 25 }
  ];

  function read(key, fallback) {
    try {
      const s = localStorage.getItem(key);
      return s ? JSON.parse(s) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- styles ----------
  const style = document.createElement("style");
  style.textContent = `
    .jc-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;z-index:1200}
    .jc-bg.open{display:flex}
    .jc-box{background:#fffdfa;color:#2b1d14;padding:24px;border-radius:12px;width:min(92vw,400px);max-height:90vh;overflow:auto}
    .jc-box h3{margin:0 0 12px}
    .jc-box strong{display:block;margin-top:10px}
    .jc-box label{display:block;margin:6px 0}
    .jc-box select,.jc-box input[type=number]{padding:8px;margin:4px 0 6px;width:100%;box-sizing:border-box}
    .jc-actions{display:flex;gap:10px;margin-top:14px}
    .jc-actions button{flex:1;padding:12px;cursor:pointer;border:1px solid #6f4e37;border-radius:6px;background:#fff}
    .jc-actions .jc-primary{background:#6f4e37;color:#fff}

    .cart-drawer .cart-foot{max-height:64vh;overflow:auto;padding-top:4px}
    .co-label{font-size:11px;font-weight:700;letter-spacing:.16em;color:#7a6656;margin-top:6px}
    .co-box{border:1px solid #e6d5c3;border-radius:12px;padding:10px 12px;background:#fff}
    .co-box b{display:block}
    .co-box small{color:#7a6656}
    .co-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .co-opt{position:relative;border:1.5px solid #e0d2c2;border-radius:12px;padding:13px 8px;background:#fff;color:#7a6656;font-weight:700;font-size:13px;letter-spacing:.06em;cursor:pointer}
    .co-opt.on{background:#6f4e37;border-color:#6f4e37;color:#fff}
    .co-opt:disabled{opacity:.6;cursor:not-allowed;background:#f6f1ea}
    .co-soon{position:absolute;top:-9px;right:6px;background:#e9e1d6;color:#7a6656;font-size:10px;padding:2px 8px;border-radius:999px;letter-spacing:.08em}
    .co-help{margin:0;font-size:12px;color:#7a6656}
    .co-promo{display:flex;gap:8px}
    .co-promo input{flex:1;min-width:0;text-transform:uppercase;letter-spacing:.08em}
    .co-promo button{border:0;border-radius:10px;padding:0 18px;background:#6f4e37;color:#fff;font-weight:700;cursor:pointer}
    .co-promo-msg{margin:0;font-size:12px;min-height:1em}
    .co-promo-msg.ok{color:#2f855a}
    .co-promo-msg.bad{color:#b83232}
    .co-sum{display:flex;justify-content:space-between;color:#7a6656}
    .co-total{border-top:1px solid #e6d5c3;padding-top:10px;color:#2b1d14;font-size:18px;font-weight:700}
    .co-total strong{color:#6f4e37;font-size:22px}
    .cart-place{background:#6f4e37;color:#fff;border:0;border-radius:12px;padding:15px;font-size:15px;font-weight:700;letter-spacing:.1em;cursor:pointer}
    .cart-place:hover{background:#3b2417}
  `;
  document.head.appendChild(style);

  // ---------- cart button, slide-in cart, customize popup ----------
  document.body.insertAdjacentHTML("beforeend", `
    <button class="cart-fab" type="button" aria-label="Open cart">🛒 <span class="cart-count">0</span></button>
    <div class="cart-backdrop"></div>
    <aside class="cart-drawer" aria-label="Your order">
      <div class="cart-head"><h3>Your order</h3><button class="cart-close" type="button" aria-label="Close cart">✕</button></div>
      <div class="cart-items"></div>
      <div class="cart-foot">
        <div class="co-label">PICKUP AT</div>
        <div class="co-box"><b>${PICKUP_NAME}</b><small>${PICKUP_ADDRESS}</small></div>

        <div class="co-label">ORDER TYPE</div>
        <div class="co-opts">
          <button type="button" class="co-opt on">📍 PICKUP</button>
          <button type="button" class="co-opt" disabled>🚚 DELIVERY <span class="co-soon">SOON</span></button>
        </div>

        <div class="co-label">PAYMENT</div>
        <div class="co-opts">
          <button type="button" class="co-opt on" data-pay="QR PH">▣ QR PH</button>
          <button type="button" class="co-opt" data-pay="GCASH">▦ GCASH QR</button>
        </div>
        <p class="co-help" id="payHelp"></p>

        <div class="co-label">YOUR NAME</div>
        <input id="orderName" type="text" placeholder="Your name">
        <textarea id="orderNote" rows="2" placeholder="Notes (e.g. less sweet, no ice)"></textarea>

        <div class="co-label">PROMO CODE</div>
        <div class="co-promo">
          <input id="promoCode" type="text" placeholder="ENTER CODE" autocomplete="off">
          <button type="button" id="promoApply">APPLY</button>
        </div>
        <p class="co-promo-msg" id="promoMsg"></p>

        <div class="co-sum"><span>Subtotal</span><span id="sumSub">₱0</span></div>
        <div class="co-sum" id="sumDiscRow" hidden><span>Discount</span><span id="sumDisc">-₱0</span></div>
        <div class="co-sum co-total"><span>Total</span><strong id="sumTotal">₱0</strong></div>

        <button class="cart-send cart-place" type="button">PLACE ORDER ›</button>
        <p class="cart-hint"></p>
      </div>
    </aside>
    <div class="jc-bg" id="jcBg">
      <div class="jc-box">
        <h3 id="jcName"></h3>
        <strong>Size</strong>
        <select id="jcSize"></select>
        <strong>Add-ons</strong>
        <div id="jcAddons"></div>
        <strong id="jcQtyLabel">Quantity</strong>
        <input type="number" id="jcQty" value="1" min="1">
        <p id="jcTotal"></p>
        <div class="jc-actions">
          <button type="button" id="jcCancel">Cancel</button>
          <button type="button" class="jc-primary" id="jcAdd">Add to cart</button>
        </div>
      </div>
    </div>`);

  const drawer = document.querySelector(".cart-drawer");
  const backdrop = document.querySelector(".cart-backdrop");
  const hint = document.querySelector(".cart-hint");
  const nameInput = document.querySelector("#orderName");
  const jcBg = document.querySelector("#jcBg");

  let cart = read("jeaCartV2", []);
  if (!Array.isArray(cart)) cart = [];
  let selectedPay = "QR PH";
  let promo = null;

  const saveCart = () => write("jeaCartV2", cart);
  const openCart = () => { drawer.classList.add("open"); backdrop.classList.add("open"); };
  const closeCart = () => { drawer.classList.remove("open"); backdrop.classList.remove("open"); };

  document.querySelector(".cart-fab").addEventListener("click", openCart);
  document.querySelector(".cart-close").addEventListener("click", closeCart);
  backdrop.addEventListener("click", closeCart);

  const loggedIn = read("loggedInUser", null);
  if (loggedIn && loggedIn.name) nameInput.value = loggedIn.name;

  // ---------- payment method buttons ----------
  function updatePayHelp() {
    document.querySelector("#payHelp").textContent = selectedPay === "QR PH"
      ? "Pay with any bank or e-wallet that supports QR Ph. You'll scan our QR on the next page, then upload your receipt."
      : "Pay with GCash. You'll scan our GCash QR on the next page, then upload your receipt.";
  }
  document.querySelectorAll("[data-pay]").forEach((b) => {
    b.addEventListener("click", () => {
      selectedPay = b.dataset.pay;
      document.querySelectorAll("[data-pay]").forEach((x) => x.classList.toggle("on", x === b));
      updatePayHelp();
    });
  });
  updatePayHelp();

  // ---------- totals + promo ----------
  function totals() {
    const sub = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    let disc = 0;
    if (promo) {
      disc = promo.type === "percent"
        ? Math.round(sub * Number(promo.value) / 100)
        : Math.min(Number(promo.value), sub);
    }
    return { sub: sub, disc: disc, total: Math.max(0, sub - disc) };
  }

  document.querySelector("#promoApply").addEventListener("click", () => {
    const code = document.querySelector("#promoCode").value.trim().toUpperCase();
    const msg = document.querySelector("#promoMsg");
    if (!code) {
      promo = null;
      msg.textContent = "";
      msg.className = "co-promo-msg";
      render();
      return;
    }
    const found = read("promos", []).find((p) => String(p.code).toUpperCase() === code);
    if (!found) {
      promo = null;
      msg.textContent = "That code isn't valid.";
      msg.className = "co-promo-msg bad";
    } else {
      promo = found;
      msg.textContent = "✓ Code applied: " + (found.type === "percent" ? found.value + "% off" : peso(found.value) + " off");
      msg.className = "co-promo-msg ok";
    }
    render();
  });

  // ---------- customize popup ----------
  let current = null;

  function calc() {
    const sizes = read("sizes", DEFAULT_SIZES);
    const addons = read("addons", DEFAULT_ADDONS);
    const size = sizes[Number(document.querySelector("#jcSize").value)] || sizes[0];
    let unit = current.base + size.extra;
    document.querySelectorAll("#jcAddons input:checked").forEach((box) => {
      unit += addons[Number(box.value)].price;
    });
    const raw = parseInt(document.querySelector("#jcQty").value, 10) || 1;
    const qty = Math.min(MAX_QTY, Math.max(1, raw));
    if (raw > MAX_QTY) document.querySelector("#jcQty").value = MAX_QTY;
    document.querySelector("#jcTotal").textContent = "Total: " + peso(unit * qty);
    return { unit, qty, size };
  }

  function openPopup(name, base) {
    current = { name, base };
    const sizes = read("sizes", DEFAULT_SIZES);
    const addons = read("addons", DEFAULT_ADDONS);

    document.querySelector("#jcName").textContent = name;
    document.querySelector("#jcQty").value = 1;
    document.querySelector("#jcQty").max = MAX_QTY;
    document.querySelector("#jcQtyLabel").textContent = "Quantity (max " + MAX_QTY + ")";

    const sizeSelect = document.querySelector("#jcSize");
    sizeSelect.innerHTML = "";
    sizes.forEach((s, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = s.name + " (+" + peso(s.extra) + ")";
      sizeSelect.appendChild(opt);
    });

    const addonBox = document.querySelector("#jcAddons");
    addonBox.innerHTML = "";
    addons.forEach((a, i) => {
      const label = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.value = i;
      label.append(check, " " + a.name + " (+" + peso(a.price) + ")");
      addonBox.appendChild(label);
    });

    calc();
    jcBg.classList.add("open");
  }

  jcBg.addEventListener("input", calc);
  jcBg.addEventListener("change", calc);
  document.querySelector("#jcCancel").addEventListener("click", () => jcBg.classList.remove("open"));

  // small "added" message so customers can keep ordering
  let addedTimer;
  function showAdded(name) {
    let t = document.querySelector("#addedToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "addedToast";
      t.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#3b2417;color:#fff;padding:12px 20px;border-radius:999px;z-index:1300;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.3);transition:opacity .3s;max-width:90vw;text-align:center;pointer-events:none";
      document.body.appendChild(t);
    }
    t.textContent = "✓ " + name + " added to your cart";
    t.style.opacity = "1";
    clearTimeout(addedTimer);
    addedTimer = setTimeout(function () { t.style.opacity = "0"; }, 2200);
  }

  document.querySelector("#jcAdd").addEventListener("click", () => {
    const addons = read("addons", DEFAULT_ADDONS);
    const { unit, qty, size } = calc();
    const chosen = [];
    document.querySelectorAll("#jcAddons input:checked").forEach((box) => {
      chosen.push(addons[Number(box.value)].name);
    });

    const key = current.name + "|" + size.name + "|" + chosen.join(",");
    const same = cart.find((i) => i.name + "|" + i.size + "|" + i.addons.join(",") === key);
    let capped = false;
    if (same) {
      if (same.quantity + qty > MAX_QTY) capped = true;
      same.quantity = Math.min(MAX_QTY, same.quantity + qty);
    } else {
      cart.push({ name: current.name, size: size.name, addons: chosen, quantity: qty, unitPrice: unit });
    }

    saveCart();
    render();
    jcBg.classList.remove("open");
    hint.textContent = capped ? "Maximum of " + MAX_QTY + " per drink. Your cart was set to " + MAX_QTY + "." : "";
    showAdded(current.name);
  });

  // ---------- draw the cart ----------
  function render() {
    const list = document.querySelector(".cart-items");
    let count = 0;
    list.innerHTML = cart.length ? "" : "<p class='cart-empty'>Your cart is empty.</p>";

    cart.forEach((item, i) => {
      count += item.quantity;
      const extras = item.addons.length ? " + " + item.addons.join(", ") : "";

      const row = document.createElement("div");
      row.className = "cart-row";
      row.innerHTML = `<div class="cart-info"><b></b><small></small></div>
        <div class="qty"><button type="button" data-i="${i}" data-d="-1">−</button><span>${item.quantity}</span><button type="button" data-i="${i}" data-d="1">+</button></div>`;
      row.querySelector("b").textContent = item.name;
      row.querySelector("small").textContent = item.size + extras + " | " + peso(item.unitPrice * item.quantity);
      list.appendChild(row);
    });

    const t = totals();
    document.querySelector("#sumSub").textContent = peso(t.sub);
    document.querySelector("#sumDiscRow").hidden = !t.disc;
    document.querySelector("#sumDisc").textContent = "-" + peso(t.disc);
    document.querySelector("#sumTotal").textContent = peso(t.total);
    document.querySelector(".cart-count").textContent = count;
  }

  // + and − buttons inside the cart
  document.querySelector(".cart-items").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    const item = cart[Number(b.dataset.i)];
    if (Number(b.dataset.d) > 0 && item.quantity >= MAX_QTY) {
      hint.textContent = "Maximum of " + MAX_QTY + " per drink.";
      return;
    }
    item.quantity += Number(b.dataset.d);
    if (item.quantity <= 0) cart.splice(Number(b.dataset.i), 1);
    saveCart();
    render();
  });

  // ---------- "+ Add to cart" on every menu card ----------
  document.querySelectorAll(".menu-card").forEach((card, index) => {
    const name = card.querySelector("h3").textContent.trim();
    const price = parseInt(card.querySelector("strong").textContent.replace(/\D/g, ""), 10);
    const details = card.querySelector(".menu-card-info");
    const toggle = document.createElement("button");
    const detailsId = `menu-card-details-${index + 1}`;
    toggle.type = "button";
    toggle.className = "menu-card-toggle";
    toggle.textContent = name;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", detailsId);
    toggle.setAttribute("aria-label", `Show details for ${name}`);
    details.id = detailsId;
    toggle.addEventListener("click", () => {
      const expanded = card.classList.toggle("details-open");
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.setAttribute("aria-label", `${expanded ? "Hide" : "Show"} details for ${name}`);
    });
    card.insertBefore(toggle, details);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "add-btn";
    btn.textContent = "+ Add to cart";
    btn.addEventListener("click", () => openPopup(name, price));
    card.appendChild(btn);
  });

  // ---------- "Add to your basket" on the home page mood finder ----------
  const moodAdd = document.querySelector("#moodAddToCart");
  if (moodAdd) {
    moodAdd.addEventListener("click", () => {
      const selectedMood = document.querySelector(".mood-button.is-active");
      const name = selectedMood ? selectedMood.dataset.drink : "";
      const price = selectedMood ? Number(selectedMood.dataset.price) : NaN;
      if (!name || !Number.isFinite(price) || price <= 0) {
        hint.textContent = "Please choose a valid drink before adding it.";
        openCart();
        return;
      }
      openPopup(name, price);
    });
  }

  // ---------- place the order ----------
  function showLoginRequired() {
    const returnTo = window.location.pathname.endsWith("/menu.html") ? "menu.html" : "index.html";
    const loginLink = document.createElement("a");
    loginLink.href = "login.html?returnTo=" + encodeURIComponent(returnTo);
    loginLink.textContent = "Log in";
    const registerLink = document.createElement("a");
    registerLink.href = "register.html";
    registerLink.textContent = "register";
    hint.replaceChildren(
      document.createTextNode("Please "),
      loginLink,
      document.createTextNode(" or "),
      registerLink,
      document.createTextNode(" as a customer before placing your order.")
    );
  }

  document.querySelector(".cart-place").addEventListener("click", () => {
    if (!cart.length) {
      hint.textContent = "Please add an item first.";
      return;
    }
    const user = read("loggedInUser", null);
    if (!user || user.role !== "customer") {
      showLoginRequired();
      return;
    }
    const name = nameInput.value.trim();
    if (!name) {
      hint.textContent = "Please enter your name.";
      return;
    }

    const t = totals();
    const counter = Number(localStorage.getItem("orderCounter") || 1000) + 1;
    const id = Date.now();
    const orders = read("orders", []);

    orders.push({
      id: id,
      code: "JB-" + counter,
      email: user.email,
      name: name,
      type: "Pickup",
      note: document.querySelector("#orderNote").value.trim(),
      items: cart,
      subtotal: t.sub,
      discount: t.disc,
      promo: promo ? promo.code : "",
      total: t.total,
      status: "Awaiting payment",
      payment: { method: selectedPay, status: "Awaiting payment", receipt: null },
      date: new Date().toLocaleString()
    });

    if (!write("orders", orders)) {
      hint.textContent = "Your order could not be saved. Please try again.";
      return;
    }
    localStorage.setItem("orderCounter", String(counter));

    cart = [];
    saveCart();
    window.location.href = "checkout.html?order=" + id;
  });

  render();
  if (new URLSearchParams(window.location.search).get("openCart") === "1") openCart();
})();
