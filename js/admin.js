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
      paganoEsc(item.title) + "</strong><div class='meta'>" + paganoMoney(item.priceCents) +
      " · " + (item.active === false ? "Hidden" : "On the website") + "</div>" + adminRowTags(item) + "</div>" +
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

function adminRowTags(item) {
  var tags = paganoListingTags(item);
  if (!tags.length) return "";
  var html = '<div class="row-tags">';
  var i;
  for (i = 0; i < tags.length; i++) html += '<span class="row-tag">' + paganoEsc(tags[i]) + "</span>";
  return html + "</div>";
}

function blankDraft() {
  return { id: "", title: "", price: "", category: "ceramics", subcategory: "", image: "", images: [], tags: [], active: true, description: "", fulfillment: "ready" };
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
    category: item.category || "ceramics",
    subcategory: item.subcategory,
    image: item.image,
    images: paganoListingImages(item),
    tags: paganoListingTags(item),
    createdAt: item.createdAt,
    leadTime: item.leadTime,
    active: item.active !== false,
    description: item.description,
    fulfillment: item.fulfillment || "ready"
  };
  renderPieces();
}

function renderForm() {
  var d = editing;
  if (!d.images) d.images = d.image ? [d.image] : [];
  var thumbs = "";
  var i;
  for (i = 0; i < d.images.length; i++) {
    thumbs += '<div class="admin-thumb"><img src="' + paganoEsc(d.images[i]) + '" alt="Photo ' + (i + 1) + '">' +
      (i === 0 ? '<span class="admin-thumb-main">Main</span>' : "") +
      '<button type="button" class="admin-thumb-remove" data-remove-photo="' + i + '" aria-label="Remove photo ' + (i + 1) + '" title="Remove photo">&times;</button>' +
      "</div>";
  }
  document.getElementById("desk").innerHTML =
    '<form id="piece-form" class="sheet"><h2>' + (d.id ? "Edit this piece" : "Add a new piece") + "</h2>" +
    '<div class="photo-manager" id="photo-manager"><p class="photo-manager-label">Photos</p>' +
    '<div class="admin-thumbs" id="admin-thumbs">' + thumbs +
    '<button type="button" class="btn add-photo-btn" id="add-photo">+ Add Photo</button></div>' +
    '<input id="photo" type="file" accept="image/*" multiple class="hidden">' +
    '<p class="meta photo-manager-hint">' + (d.images.length ? "The first photo is the main photo shown in the shop. You can add more photos anytime." : "Add one or more photos. The first photo becomes the main photo.") + "</p></div>" +
    '<label>Title<input name="title" required value="' + paganoEsc(d.title) + '"></label>' +
    tagsSectionHtml(d) +
    '<label>Price ($)<input name="price" required value="' + paganoEsc(d.price) + '"></label>' +
    '<label>Description<textarea name="description" required>' + paganoEsc(d.description) + "</textarea></label>" +
    '<label class="paint"><input type="checkbox" name="active"' + (d.active ? " checked" : "") + "> On the website</label>" +
    '<p class="error hidden" id="form-error"></p>' +
    '<button class="btn" type="submit">Save piece</button> <button type="button" id="cancel-form">Cancel</button></form>';
  var input = document.getElementById("photo");
  var manager = document.getElementById("photo-manager");
  document.getElementById("add-photo").onclick = function () { input.click(); };
  manager.ondragover = function (event) { event.preventDefault(); manager.classList.add("drag"); };
  manager.ondragleave = function () { manager.classList.remove("drag"); };
  manager.ondrop = function (event) {
    event.preventDefault();
    manager.classList.remove("drag");
    if (event.dataTransfer.files && event.dataTransfer.files.length) readPhotos(event.dataTransfer.files);
  };
  input.onchange = function () { if (input.files && input.files.length) readPhotos(input.files); };
  var removes = document.querySelectorAll("[data-remove-photo]");
  for (i = 0; i < removes.length; i++) {
    removes[i].onclick = function () {
      snapshotForm();
      editing.images.splice(Number(this.getAttribute("data-remove-photo")), 1);
      editing.image = editing.images[0] || "";
      renderForm();
    };
  }
  bindTagsSection();
  document.getElementById("cancel-form").onclick = function () { editing = null; renderPieces(); };
  document.getElementById("piece-form").onsubmit = savePiece;
}

function tagsSectionHtml(d) {
  if (!d.tags) d.tags = [];
  var i;
  var selected = "";
  for (i = 0; i < d.tags.length; i++) {
    selected += '<span class="tag-chip">' + paganoEsc(d.tags[i]) +
      '<button type="button" class="tag-chip-remove" data-remove-tag="' + paganoEsc(d.tags[i]) + '" aria-label="Remove tag ' + paganoEsc(d.tags[i]) + '">&times;</button></span>';
  }
  if (!selected) selected = '<span class="meta">No tags yet.</span>';
  var saved = paganoAllTags();
  var savedHtml = "";
  for (i = 0; i < saved.length; i++) {
    if (paganoHasTag(d.tags, saved[i])) continue;
    var inUse = paganoTagInUse(saved[i]);
    savedHtml += '<span class="saved-tag"><button type="button" class="saved-tag-add" data-add-tag="' + paganoEsc(saved[i]) + '">+ ' + paganoEsc(saved[i]) + "</button>" +
      (inUse ? "" : '<button type="button" class="saved-tag-delete" data-forget-tag="' + paganoEsc(saved[i]) + '" aria-label="Delete saved tag ' + paganoEsc(saved[i]) + '" title="Delete saved tag">&times;</button>') +
      "</span>";
  }
  return '<div class="tags-section" id="tags-section"><p class="photo-manager-label">Tags</p>' +
    '<div class="tag-entry"><input id="tag-input" type="text" placeholder="e.g. Christmas, Snowman, Halloween" autocomplete="off" aria-label="New tag">' +
    '<button type="button" class="btn" id="add-tag">+ Add Tag</button></div>' +
    '<div class="tag-chips" id="tag-chips">' + selected + "</div>" +
    (savedHtml ? '<p class="saved-tags-label">Your saved tags (click to add)</p><div class="saved-tags">' + savedHtml + "</div>" : "") +
    '<p class="meta tags-hint">Tags let customers filter the shop. Press Enter or type a comma to add a tag.</p></div>';
}

function addTagsFromInput() {
  var input = document.getElementById("tag-input");
  if (!input) return;
  var parts = paganoNormalizeTags(input.value);
  if (!parts.length) { input.value = ""; return; }
  snapshotForm();
  if (!editing.tags) editing.tags = [];
  var saved = paganoAllTags();
  var i;
  for (i = 0; i < parts.length; i++) {
    var tag = parts[i];
    var k;
    for (k = 0; k < saved.length; k++) if (saved[k].toLowerCase() === tag.toLowerCase()) tag = saved[k];
    for (k = 0; k < editing.tags.length; k++) if (editing.tags[k].toLowerCase() === tag.toLowerCase()) tag = editing.tags[k];
    if (!paganoHasTag(editing.tags, tag)) editing.tags.push(tag);
  }
  paganoRememberTags(parts);
  refreshTagsSection("");
}

function refreshTagsSection(keepValue) {
  var section = document.getElementById("tags-section");
  if (!section) return;
  var holder = document.createElement("div");
  holder.innerHTML = tagsSectionHtml(editing);
  section.parentNode.replaceChild(holder.firstChild, section);
  bindTagsSection();
  var input = document.getElementById("tag-input");
  if (input) { input.value = keepValue || ""; input.focus(); }
}

function bindTagsSection() {
  var input = document.getElementById("tag-input");
  if (!input) return;
  var i;
  document.getElementById("add-tag").onclick = function () { addTagsFromInput(); };
  input.onkeydown = function (event) {
    if (event.key === "Enter" || event.key === "," || event.keyCode === 13) {
      event.preventDefault();
      addTagsFromInput();
    }
  };
  input.oninput = function () {
    if (input.value.indexOf(",") !== -1) addTagsFromInput();
  };
  var removes = document.querySelectorAll("[data-remove-tag]");
  for (i = 0; i < removes.length; i++) {
    removes[i].onclick = function () {
      var tag = this.getAttribute("data-remove-tag");
      var typed = input.value;
      snapshotForm();
      editing.tags = (editing.tags || []).filter(function (t) { return t.toLowerCase() !== tag.toLowerCase(); });
      refreshTagsSection(typed);
    };
  }
  var adds = document.querySelectorAll("[data-add-tag]");
  for (i = 0; i < adds.length; i++) {
    adds[i].onclick = function () {
      var tag = this.getAttribute("data-add-tag");
      var typed = input.value;
      snapshotForm();
      if (!editing.tags) editing.tags = [];
      if (!paganoHasTag(editing.tags, tag)) editing.tags.push(tag);
      refreshTagsSection(typed);
    };
  }
  var forgets = document.querySelectorAll("[data-forget-tag]");
  for (i = 0; i < forgets.length; i++) {
    forgets[i].onclick = function () {
      var typed = input.value;
      snapshotForm();
      paganoForgetTag(this.getAttribute("data-forget-tag"));
      refreshTagsSection(typed);
    };
  }
}

function snapshotForm() {
  var form = document.getElementById("piece-form");
  if (!form || !editing) return;
  editing.title = form.title.value;
  editing.price = form.price.value;
  editing.description = form.description.value;
  editing.active = !!form.active.checked;
  var tagInput = document.getElementById("tag-input");
  if (tagInput) editing.tagDraft = tagInput.value;
}

function resizePhoto(file, done) {
  var reader = new FileReader();
  reader.onload = function () {
    var img = new Image();
    img.onload = function () {
      var max = 1200;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      done(canvas.toDataURL("image/jpeg", 0.84));
    };
    img.onerror = function () { done(null); };
    img.src = reader.result;
  };
  reader.onerror = function () { done(null); };
  reader.readAsDataURL(file);
}

function readPhotos(fileList) {
  snapshotForm();
  var files = [];
  var i;
  for (i = 0; i < fileList.length; i++) {
    if (!fileList[i].type || fileList[i].type.indexOf("image/") === 0) files.push(fileList[i]);
  }
  var results = new Array(files.length);
  var pending = files.length;
  if (!pending) return;
  function finish() {
    pending--;
    if (pending > 0) return;
    if (!editing.images) editing.images = [];
    for (var k = 0; k < results.length; k++) if (results[k]) editing.images.push(results[k]);
    editing.image = editing.images[0] || "";
    renderForm();
  }
  for (i = 0; i < files.length; i++) {
    (function (index) {
      resizePhoto(files[index], function (data) { results[index] = data; finish(); });
    })(i);
  }
}

function savePiece(event) {
  event.preventDefault();
  var form = event.target;
  var price = Number(String(form.price.value).replace(/[$,\s]/g, ""));
  var box = document.getElementById("form-error");
  if (!editing.images || !editing.images.length) { box.textContent = "Please add a photo."; box.className = "error"; return; }
  if (!form.title.value.trim()) { box.textContent = "Please add a title."; box.className = "error"; return; }
  if (!price || price <= 0) { box.textContent = "Please enter a price greater than zero."; box.className = "error"; return; }
  var pendingTags = document.getElementById("tag-input");
  if (pendingTags && pendingTags.value.trim()) {
    editing.tags = paganoNormalizeTags((editing.tags || []).concat(paganoNormalizeTags(pendingTags.value)));
  }
  paganoRememberTags(editing.tags || []);
  var listing = {
    id: editing.id || ("piece-" + Math.random().toString(36).slice(2, 10)),
    title: form.title.value.trim(),
    description: form.description.value.trim(),
    priceCents: Math.round(price * 100),
    category: editing.category || "ceramics",
    subcategory: editing.subcategory || "",
    image: editing.images[0],
    images: editing.images.slice(),
    tags: paganoNormalizeTags(editing.tags || []),
    active: !!form.active.checked,
    fulfillment: editing.fulfillment || "ready",
    leadTime: editing.leadTime || ((editing.fulfillment === "made-to-order") ? "Made to order · about 4–6 weeks" : "Ready to ship · about 2–3 weeks"),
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
