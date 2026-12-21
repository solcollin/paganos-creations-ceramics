var editing = null;

function authed() {
  var raw = localStorage.getItem(PAGANO_AUTH_KEY) || sessionStorage.getItem(PAGANO_AUTH_KEY);
  if (!raw) return false;
  try {
    var data = JSON.parse(raw);
    return data && data.exp > Date.now();
  } catch (err) {
    return false;
  }
}

function showLogin(message) {
  document.getElementById("app").innerHTML =
    '<main class="wrap page"><form class="sheet narrow" id="login-form">' +
    "<h1>Studio desk</h1>" +
    "<p>Preview password: pagano1988</p>" +
    '<label>Password<input type="password" name="password" required></label>' +
    '<label class="paint"><input type="checkbox" name="remember" checked> Keep me signed in for 30 days</label>' +
    (message ? '<p class="error">' + paganoEsc(message) + "</p>" : "") +
    '<button class="btn" type="submit">Sign in</button></form></main>';
  document.getElementById("login-form").onsubmit = function (event) {
    event.preventDefault();
    var form = event.target;
    if (form.password.value !== PAGANO.password) {
      showLogin("That password didn't match.");
      return;
    }
    var record = JSON.stringify({ exp: Date.now() + (form.remember.checked ? 30 : 0.5) * 24 * 60 * 60 * 1000 });
    if (form.remember.checked) localStorage.setItem(PAGANO_AUTH_KEY, record);
    else sessionStorage.setItem(PAGANO_AUTH_KEY, record);
    showDesk("pieces");
  };
}

function showDesk(tab) {
  var html = '<header class="desk-head"><div><strong>Studio desk</strong></div><div>' +
    '<a href="index.html">View the shop</a> <button type="button" id="sign-out">Sign out</button></div></header>' +
    '<main class="wrap page"><div class="tabs">' +
    '<button type="button" data-desk="pieces"' + (tab === "pieces" ? ' class="on"' : "") + ">Pieces</button>" +
    '<button type="button" data-desk="orders"' + (tab === "orders" ? ' class="on"' : "") + ">Orders</button>" +
    '<button type="button" data-desk="store"' + (tab === "store" ? ' class="on"' : "") + ">Shop details</button>" +
    "</div><div id=\"desk\"></div></main>";
  document.getElementById("app").innerHTML = html;
  document.getElementById("sign-out").onclick = function () {
    localStorage.removeItem(PAGANO_AUTH_KEY);
    sessionStorage.removeItem(PAGANO_AUTH_KEY);
    showLogin("");
  };
  var buttons = document.querySelectorAll("[data-desk]");
  var i;
  for (i = 0; i < buttons.length; i++) {
    buttons[i].onclick = function () { showDesk(this.getAttribute("data-desk")); };
  }
  if (tab === "orders") renderOrders();
  else if (tab === "store") renderStore();
  else renderPieces();
}

function renderPieces() {
  if (editing) {
    renderForm();
    return;
  }
  var list = paganoAllListings();
  var html = '<p><button type="button" class="btn" id="add-new">+ Add New Listing</button></p>';
  var i;
  for (i = 0; i < list.length; i++) {
    var item = list[i];
    html += '<article class="list-row"><img src="' + paganoEsc(item.image) + '" alt=""><div style="flex:1"><strong>' +
      paganoEsc(item.title) + "</strong><div class='meta'>" + (item.category === "molds" ? "Molds" : "Ceramics") +
      " · " + paganoMoney(item.priceCents) + " · " + (item.stock <= 0 ? "Out of stock (0)" : item.stock + " in stock") +
      " · " + (item.active === false ? "Hidden" : "On the website") + "</div></div>" +
      '<button type="button" data-edit="' + paganoEsc(item.id) + '">Edit</button> ' +
      '<button type="button" data-del="' + paganoEsc(item.id) + '">Delete</button></article>';
  }
  document.getElementById("desk").innerHTML = html;
  document.getElementById("add-new").onclick = function () {
    editing = blankDraft();
    renderPieces();
  };
  var edits = document.querySelectorAll("[data-edit]");
  var dels = document.querySelectorAll("[data-del]");
  for (i = 0; i < edits.length; i++) edits[i].onclick = function () { startEdit(this.getAttribute("data-edit")); };
  for (i = 0; i < dels.length; i++) dels[i].onclick = function () { removeListing(this.getAttribute("data-del")); };
}

function blankDraft() {
  return { id: "", title: "", price: "", category: "ceramics", subcategory: "", stock: "5", image: "", allowPaintAddon: true, active: true, description: "", fulfillment: "ready" };
}

function startEdit(id) {
  var list = paganoAllListings();
  var item = null;
  var i;
  for (i = 0; i < list.length; i++) if (list[i].id === id) item = list[i];
  if (!item) return;
  editing = {
    id: item.id,
    title: item.title,
    price: (item.priceCents / 100).toFixed(2),
    category: item.category,
    subcategory: item.subcategory,
    stock: String(typeof item.stock === "number" ? item.stock : 5),
    image: item.image,
    allowPaintAddon: !!item.allowPaintAddon,
    active: item.active !== false,
    description: item.description,
    fulfillment: item.fulfillment || "ready"
  };
  renderPieces();
}

function renderForm() {
  var d = editing;
  document.getElementById("desk").innerHTML =
    '<form id="piece-form" class="sheet"><h2>' + (d.id ? "Edit this piece" : "Add a new piece") + "</h2>" +
    '<div class="drop" id="drop">Tap to add a photo, or drop one here<input id="photo" type="file" accept="image/*" class="hidden">' +
    (d.image ? '<img src="' + paganoEsc(d.image) + '" alt="Preview">' : "") + "</div>" +
    '<label>Title<input name="title" required value="' + paganoEsc(d.title) + '"></label>' +
    '<p>Category</p><label><input type="radio" name="category" value="ceramics"' + (d.category === "ceramics" ? " checked" : "") + "> Ceramics</label>" +
    '<label><input type="radio" name="category" value="molds"' + (d.category === "molds" ? " checked" : "") + "> Molds</label>" +
    '<label>Price ($)<input name="price" required value="' + paganoEsc(d.price) + '"></label>' +
    '<label>Stock quantity<input name="stock" required inputmode="numeric" value="' + paganoEsc(d.stock == null ? "5" : d.stock) + '"></label>' +
    '<label class="paint"><input type="checkbox" name="paint"' + (d.allowPaintAddon ? " checked" : "") + "> Allow “+$20 Add Paint”</label>" +
    '<label>Description<textarea name="description" required>' + paganoEsc(d.description) + "</textarea></label>" +
    '<label class="paint"><input type="checkbox" name="active"' + (d.active ? " checked" : "") + "> In stock / on the website</label>" +
    '<p class="error hidden" id="form-error"></p>' +
    '<button class="btn" type="submit">Save piece</button> <button type="button" id="cancel-form">Cancel</button></form>';
  var input = document.getElementById("photo");
  document.getElementById("drop").onclick = function (event) { if (event.target.id !== "photo") input.click(); };
  document.getElementById("drop").ondragover = function (event) { event.preventDefault(); };
  document.getElementById("drop").ondrop = function (event) {
    event.preventDefault();
    if (event.dataTransfer.files[0]) readPhoto(event.dataTransfer.files[0]);
  };
  input.onchange = function () { if (input.files[0]) readPhoto(input.files[0]); };
  document.getElementById("cancel-form").onclick = function () { editing = null; renderPieces(); };
  document.getElementById("piece-form").onsubmit = savePiece;
}

function snapshotForm() {
  var form = document.getElementById("piece-form");
  if (!form || !editing) return;
  editing.title = form.title.value;
  editing.price = form.price.value;
  editing.stock = form.stock.value;
  editing.description = form.description.value;
  editing.allowPaintAddon = !!form.paint.checked;
  editing.active = !!form.active.checked;
  var category = form.querySelector('input[name="category"]:checked');
  if (category) editing.category = category.value;
}

function readPhoto(file) {
  snapshotForm();
  var reader = new FileReader();
  reader.onload = function () {
    var img = new Image();
    img.onload = function () {
      var max = 900;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      editing.image = canvas.toDataURL("image/jpeg", 0.82);
      renderForm();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function savePiece(event) {
  event.preventDefault();
  var form = event.target;
  var price = Number(String(form.price.value).replace(/[$,\s]/g, ""));
  var box = document.getElementById("form-error");
  if (!editing.image) { box.textContent = "Please add a photo."; box.className = "error"; return; }
  if (!form.title.value.trim()) { box.textContent = "Please add a title."; box.className = "error"; return; }
  if (!price || price <= 0) { box.textContent = "Please enter a price greater than zero."; box.className = "error"; return; }
  var category = form.querySelector('input[name="category"]:checked').value;
  var listing = {
    id: editing.id || ("piece-" + Math.random().toString(36).slice(2, 10)),
    title: form.title.value.trim(),
    description: form.description.value.trim(),
    priceCents: Math.round(price * 100),
    category: category,
    subcategory: editing.subcategory || "",
    stock: Math.max(0, parseInt(form.stock.value, 10) || 0),
    image: editing.image,
    allowPaintAddon: !!form.paint.checked,
    active: !!form.active.checked,
    fulfillment: editing.fulfillment || "ready",
    leadTime: (editing.fulfillment === "made-to-order") ? "Made to order · about 4–6 weeks" : "Ready to ship · about 2–3 weeks",
    createdAt: editing.createdAt || new Date().toISOString()
  };
  var db = paganoReadDb();
  var replaced = false;
  var i;
  for (i = 0; i < db.listings.length; i++) {
    if (db.listings[i].id === listing.id) { db.listings[i] = listing; replaced = true; }
  }
  if (!replaced) db.listings.unshift(listing);
  var del = db.deletedIds.indexOf(listing.id);
  if (del !== -1) db.deletedIds.splice(del, 1);
  paganoWriteDb(db);
  editing = null;
  renderPieces();
}

function removeListing(id) {
  if (!window.confirm("Remove this piece from the shop?")) return;
  var db = paganoReadDb();
  db.deletedIds.push(id);
  db.listings = db.listings.filter(function (item) { return item.id !== id; });
  paganoWriteDb(db);
  renderPieces();
}

function renderOrders() {
  var orders = paganoReadDb().orders || [];
  if (!orders.length) {
    document.getElementById("desk").innerHTML = '<p class="empty">No orders yet.</p>';
    return;
  }
  var html = "";
  var i;
  for (i = 0; i < orders.length; i++) {
    var order = orders[i];
    html += '<article class="sheet" style="margin-top:12px"><h3>' + paganoEsc(order.id) + "</h3>" +
      "<p>" + paganoEsc(order.customerName) + "<br>" + paganoEsc(order.customerEmail) + "<br>" + paganoEsc(order.customerPhone) + "<br>" +
      paganoEsc(order.shipLine1) + (order.shipLine2 ? ", " + paganoEsc(order.shipLine2) : "") + "<br>" +
      paganoEsc(order.shipCity) + ", " + paganoEsc(order.shipState) + " " + paganoEsc(order.shipPostalCode) + "</p>";
    var n;
    for (n = 0; n < order.items.length; n++) {
      var item = order.items[n];
      html += "<p><strong>" + paganoEsc(item.title) + "</strong> · qty " + item.quantity + "<br>" +
        (item.paint ? "Add Paint (+$20)<br>" : "") +
        (item.notes ? "Order notes: " + paganoEsc(item.notes) + "<br>" : "") +
        paganoMoney(item.lineCents) + "</p>";
    }
    html += "<p><strong>" + (order.paymentStatus === "preview" ? "Test total " : "Total ") + paganoMoney(order.totalCents) + "</strong></p>" +
      '<button type="button" data-fulfill="' + paganoEsc(order.id) + '">' + (order.fulfilled ? "Mark as still open" : "Mark fulfilled") + "</button></article>";
  }
  document.getElementById("desk").innerHTML = html;
  var buttons = document.querySelectorAll("[data-fulfill]");
  for (i = 0; i < buttons.length; i++) {
    buttons[i].onclick = function () { toggleFulfilled(this.getAttribute("data-fulfill")); };
  }
}

function toggleFulfilled(id) {
  var db = paganoReadDb();
  var i;
  for (i = 0; i < db.orders.length; i++) {
    if (db.orders[i].id === id) db.orders[i].fulfilled = !db.orders[i].fulfilled;
  }
  paganoWriteDb(db);
  renderOrders();
}

function renderStore() {
  var store = paganoStore();
  document.getElementById("desk").innerHTML =
    '<form id="store-form" class="sheet"><h2>Shop details</h2>' +
    '<label>Announcement banner<input name="announcement" value="' + paganoEsc(store.announcement) + '"></label>' +
    '<label>Studio phone<input name="phone" value="' + paganoEsc(store.phone) + '"></label>' +
    '<label>Studio hours<textarea name="hours">' + paganoEsc(store.hours) + "</textarea></label>" +
    '<label>About text<textarea name="about">' + paganoEsc(store.about) + "</textarea></label>" +
    '<button class="btn" type="submit">Save shop details</button><p id="saved" class="hidden">Saved. The website is updated.</p></form>';
  document.getElementById("store-form").onsubmit = function (event) {
    event.preventDefault();
    var form = event.target;
    var db = paganoReadDb();
    db.store = {
      announcement: form.announcement.value.trim(),
      phone: form.phone.value.trim(),
      hours: form.hours.value.trim(),
      about: form.about.value.trim()
    };
    paganoWriteDb(db);
    document.getElementById("saved").className = "";
  };
}

if (authed()) showDesk("pieces");
else showLogin("");
