// ---------- default options (admin can change these) ----------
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

function load(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- styles ----------
const style = document.createElement("style");
style.textContent = `
  .popup-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;z-index:999}
  .popup-bg.open{display:flex}
  .popup{background:#fff;color:#2b1d14;padding:24px;border-radius:12px;width:min(92vw,400px);max-height:90vh;overflow:auto}
  .popup h3{margin-top:0}
  .popup label{display:block;margin:6px 0}
  .popup select,.popup input[type=number]{padding:6px;margin:4px 0 10px;width:100%}
  .popup-actions{display:flex;gap:10px;margin-top:14px}
  .popup-actions button{flex:1;padding:10px;cursor:pointer}
  .card-add{margin:0 14px 14px;padding:10px;cursor:pointer}

  .cart-fab{position:fixed;right:18px;bottom:18px;z-index:900;background:#3b2417;color:#fff;border:none;border-radius:999px;padding:14px 18px;font-size:16px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}
  .drawer-bg{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;z-index:1000}
  .drawer-bg.open{display:block}
  .drawer{position:fixed;top:0;right:0;height:100%;width:min(92vw,380px);background:#fff;color:#2b1d14;z-index:1001;transform:translateX(100%);transition:transform .3s;display:flex;flex-direction:column}
  .drawer.open{transform:translateX(0)}
  .drawer-head{display:flex;justify-content:space-between;align-items:center;padding:16px;border-bottom:1px solid #d6c0a9}
  .drawer-head h3{margin:0}
  .drawer-body{flex:1;overflow:auto;padding:12px 16px}
  .drawer-foot{padding:16px;border-top:1px solid #d6c0a9}
  .drawer-foot button{width:100%;padding:12px;cursor:pointer;font-size:15px}
  .cart-row{border-bottom:1px solid #eee;padding:10px 0}
  .cart-row button{margin-top:6px;cursor:pointer}
`;
document.head.appendChild(style);

// ---------- customize popup ----------
const popupBg = document.createElement("div");
popupBg.className = "popup-bg";
popupBg.innerHTML = `
  <div class="popup">
    <h3 id="popName"></h3>
    <strong>Size</strong>
    <select id="popSize"></select>
    <strong>Add-ons</strong>
    <div id="popAddons"></div>
    <strong>Quantity</strong>
    <input type="number" id="popQty" value="1" min="1">
    <p id="popTotal"></p>
    <div class="popup-actions">
      <button type="button" id="popCancel">Cancel</button>
      <button type="button" id="popAdd">Add to cart</button>
    </div>
  </div>`;
document.body.appendChild(popupBg);

// ---------- cart drawer (slides in from the right) ----------
const fab = document.createElement("button");
fab.className = "cart-fab";
fab.type = "button";
document.body.appendChild(fab);

const drawerBg = document.createElement("div");
drawerBg.className = "drawer-bg";
document.body.appendChild(drawerBg);

const drawer = document.createElement("div");
drawer.className = "drawer";
drawer.innerHTML = `
  <div class="drawer-head">
    <h3>Your Cart</h3>
    <button type="button" id="drawerClose">✕</button>
  </div>
  <div class="drawer-body" id="drawerItems"></div>
  <div class="drawer-foot">
    <h3 id="drawerTotal">Total: ₱0</h3>
    <button type="button" id="drawerCheckout">CHECKOUT</button>
    <p id="drawerMsg"></p>
  </div>`;
document.body.appendChild(drawer);

function openDrawer() {
  drawer.classList.add("open");
  drawerBg.classList.add("open");
}
function closeDrawer() {
  drawer.classList.remove("open");
  drawerBg.classList.remove("open");
}
fab.onclick = openDrawer;
drawerBg.onclick = closeDrawer;
document.getElementById("drawerClose").onclick = closeDrawer;

// ---------- popup logic ----------
let current = null; // the drink being customised

function calcPrice() {
  const sizes = load("sizes", DEFAULT_SIZES);
  const addons = load("addons", DEFAULT_ADDONS);
  const size = sizes[document.getElementById("popSize").value];
  let unit = current.base + size.extra;
  document.querySelectorAll("#popAddons input:checked").forEach(box => {
    unit += addons[box.value].price;
  });
  const qty = Math.max(1, parseInt(document.getElementById("popQty").value) || 1);
  document.getElementById("popTotal").textContent = "Total: ₱" + unit * qty;
  return { unit, qty, size };
}

function openPopup(name, base) {
  current = { name, base };
  const sizes = load("sizes", DEFAULT_SIZES);
  const addons = load("addons", DEFAULT_ADDONS);

  document.getElementById("popName").textContent = name;
  document.getElementById("popQty").value = 1;

  document.getElementById("popSize").innerHTML = sizes
    .map((s, i) => `<option value="${i}">${s.name} (+₱${s.extra})</option>`).join("");

  document.getElementById("popAddons").innerHTML = addons
    .map((a, i) => `<label><input type="checkbox" value="${i}"> ${a.name} (+₱${a.price})</label>`).join("");

  calcPrice();
  popupBg.classList.add("open");
}

popupBg.addEventListener("input", calcPrice);
popupBg.addEventListener("change", calcPrice);
document.getElementById("popCancel").onclick = () => popupBg.classList.remove("open");

document.getElementById("popAdd").onclick = function () {
  const addons = load("addons", DEFAULT_ADDONS);
  const { unit, qty, size } = calcPrice();
  const chosen = [];
  document.querySelectorAll("#popAddons input:checked").forEach(box => {
    chosen.push(addons[box.value].name);
  });

  const cart = load("cart", []);
  cart.push({ name: current.name, size: size.name, addons: chosen, quantity: qty, unitPrice: unit });
  save("cart", cart);

  popupBg.classList.remove("open");
  document.getElementById("drawerMsg").textContent = "";
  renderCart();
  openDrawer();            // cart slides in right after adding
};

// ---------- "Add to cart" button on every menu card ----------
document.querySelectorAll(".menu-card").forEach(card => {
  const name = card.querySelector("h3").textContent;
  const base = parseInt(card.querySelector("strong").textContent.replace(/[^\d]/g, ""));
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "button button-dark card-add";
  btn.textContent = "ADD TO CART";
  btn.onclick = () => openPopup(name, base);
  card.appendChild(btn);
});

// ---------- draw the cart ----------
function renderCart() {
  const cart = load("cart", []);
  const box = document.getElementById("drawerItems");
  box.innerHTML = "";
  let total = 0;
  let count = 0;

  if (cart.length === 0) box.textContent = "Your cart is empty.";

  cart.forEach((item, index) => {
    total += item.unitPrice * item.quantity;
    count += item.quantity;

    const row = document.createElement("div");
    row.className = "cart-row";

    const text = document.createElement("div");
    const extras = item.addons.length ? "Add-ons: " + item.addons.join(", ") : "No add-ons";
    text.innerHTML = "<strong></strong><br><small></small><br>";
    text.querySelector("strong").textContent = item.name + " x" + item.quantity;
    text.querySelector("small").textContent = item.size + " | " + extras + " | ₱" + item.unitPrice * item.quantity;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.onclick = () => {
      cart.splice(index, 1);
      save("cart", cart);
      renderCart();
    };

    row.append(text, remove);
    box.appendChild(row);
  });

  document.getElementById("drawerTotal").textContent = "Total: ₱" + total;
  fab.textContent = "🛒 " + count;
}

// ---------- checkout (inside the cart panel) ----------
document.getElementById("drawerCheckout").onclick = function () {
  const msg = document.getElementById("drawerMsg");
  const user = load("loggedInUser", null);
  const cart = load("cart", []);

  if (cart.length === 0) {
    msg.textContent = "Your cart is empty.";
    return;
  }
  if (!user || user.role !== "customer") {
    msg.innerHTML = 'Please <a href="login.html">log in</a> or <a href="register.html">register</a> as a customer to check out.';
    return;
  }

  const orders = load("orders", []);
  orders.push({
    id: Date.now(),
    email: user.email,
    name: user.name,
    items: cart,
    total: cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    status: "Pending",
    date: new Date().toLocaleString()
  });
  save("orders", orders);
  save("cart", []);
  renderCart();
  msg.textContent = "Order placed! Thank you, " + user.name + ".";
};

renderCart();