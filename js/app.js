var shopTab = "all";
var shopQuery = "";
var shopTag = "";
var cart = [];

function loadCart() {
  try {
    var parsed = JSON.parse(localStorage.getItem(PAGANO_CART_KEY) || "[]");
    cart = Object.prototype.toString.call(parsed) === "[object Array]" ? parsed : [];
    for (var c = 0; c < cart.length; c++) {
      if (cart[c] && paganoIsRemovedPhoto(cart[c].image)) cart[c].image = PAGANO_DEFAULT_GALLERIES[cart[c].listingId] ? PAGANO_DEFAULT_GALLERIES[cart[c].listingId][0] : "";
    }
  } catch (err) {
    cart = [];
  }
}

function saveCart() {
  localStorage.setItem(PAGANO_CART_KEY, JSON.stringify(cart));
}

function cartCount() {
  var n = 0;
  var i;
  for (i = 0; i < cart.length; i++) n += cart[i].quantity;
  return n;
}

function cartTotal() {
  var n = 0;
  var i;
  for (i = 0; i < cart.length; i++) {
    n += cart[i].priceCents * cart[i].quantity;
  }
  return n;
}

function visibleListings() {
  return paganoAllListings().filter(function (item) { return item.active !== false; });
}

function render() {
  var store = paganoStore();
  var banner = document.getElementById("banner");
  if (store.announcement) {
    banner.textContent = store.announcement;
    banner.className = "wrap";
  } else {
    banner.className = "wrap hidden";
  }
  document.getElementById("contact-block").innerHTML =
    '<a href="' + paganoEsc(PAGANO.maps) + '">' + paganoEsc(PAGANO.address) + "</a><br>" +
    '<a href="tel:+15086788640">' + paganoEsc(store.phone) + "</a><br>" +
    '<a href="mailto:' + paganoEsc(store.email) + '">' + paganoEsc(store.email) + "</a><br>" +
    paganoEsc(store.hours) + "<br>" +
    '<a class="fb-link" href="' + PAGANO.social.facebook + '" target="_blank" rel="noreferrer"><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M14.2 8.5H17V5.2h-2.8C11.6 5.2 10 6.9 10 9.4v2.1H7.6V14.6H10V21h3.1v-6.4h2.5l.4-3.1h-2.9V9.6c0-.6.4-1.1 1.1-1.1z"></path></svg> Facebook</a> · ' +
    '<a href="' + PAGANO.social.etsy + '">Etsy</a><br>' +
    "US shipping and insurance are included in the price. We do not ship items to PO boxes, Alaska, or Hawaii.";
  document.getElementById("footer").innerHTML =
    '<div class="foot-grid"><div><h3>Studio</h3><p>Pagano Creations Ceramics<br>Somerset, MA · Est. 1988</p></div>' +
    "<div><h3>Visit</h3><p>" + paganoEsc(PAGANO.address) + "<br>" + paganoEsc(store.phone) + "<br>" + paganoEsc(store.email) + "</p></div>" +
    '<div><h3>Connect</h3><p><a class="fb-link" href="' + PAGANO.social.facebook + '" target="_blank" rel="noreferrer"><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M14.2 8.5H17V5.2h-2.8C11.6 5.2 10 6.9 10 9.4v2.1H7.6V14.6H10V21h3.1v-6.4h2.5l.4-3.1h-2.9V9.6c0-.6.4-1.1 1.1-1.1z"></path></svg> Facebook</a></p></div>' +
    "<div><h3>Shop policies</h3><p>Paid in full at purchase; no cancellations. Returns for damaged pieces only (proof within 48 hours). US shipping and insurance included. No PO boxes, Alaska, or Hawaii. 2-3 weeks for ready-to-ship pieces, 4-6 weeks for customized pieces; holiday seasons up to 8 weeks.</p></div></div>";
  var count = cartCount();
  document.getElementById("cart-count").textContent = count ? "(" + count + ")" : "";

  var tabs = document.querySelectorAll("[data-tab]");
  var t;
  for (t = 0; t < tabs.length; t++) {
    tabs[t].className = tabs[t].getAttribute("data-tab") === shopTab ? "on" : "";
  }

  var all = visibleListings();
  var pool = all;
  var i;
  var tagNames = [];
  var ti;
  for (i = 0; i < all.length; i++) {
    var itemTags = paganoListingTags(all[i]);
    for (ti = 0; ti < itemTags.length; ti++) if (!paganoHasTag(tagNames, itemTags[ti])) tagNames.push(itemTags[ti]);
  }
  tagNames.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
  if (shopTag && !paganoHasTag(tagNames, shopTag)) shopTag = "";
  var filterBar = document.getElementById("tag-filter");
  if (filterBar) {
    if (!tagNames.length) {
      filterBar.innerHTML = "";
      filterBar.className = "tag-filter hidden";
    } else {
      var pills = '<button type="button" class="tag-pill' + (shopTag ? "" : " on") + '" data-tag="" aria-pressed="' + (shopTag ? "false" : "true") + '">All</button>';
      for (ti = 0; ti < tagNames.length; ti++) {
        var on = shopTag && shopTag.toLowerCase() === tagNames[ti].toLowerCase();
        pills += '<button type="button" class="tag-pill' + (on ? " on" : "") + '" data-tag="' + paganoEsc(tagNames[ti]) + '" aria-pressed="' + (on ? "true" : "false") + '">' + paganoEsc(tagNames[ti]) + "</button>";
      }
      filterBar.innerHTML = pills;
      filterBar.className = "tag-filter";
    }
  }

  var shown = pool.filter(function (item) {
    if (shopTag && !paganoHasTag(paganoListingTags(item), shopTag)) return false;
    if (!shopQuery) return true;
    var hay = (item.title + " " + item.description + " " + paganoListingTags(item).join(" ")).toLowerCase();
    return hay.indexOf(shopQuery) !== -1;
  });

  var html = "";
  if (!shown.length) {
    html = '<p class="empty">No listings match that search.</p>';
  } else {
    html = '<div class="grid">';
    for (i = 0; i < shown.length; i++) html += cardHtml(shown[i]);
    html += "</div>";
  }
  document.getElementById("catalog").innerHTML = html;
}

function cardHtml(item) {
  var photos = paganoListingImages(item);
  return '<button type="button" class="card" data-id="' + paganoEsc(item.id) + '">' +
    '<span class="photo"><img src="' + paganoEsc(photos[0] || item.image) + '" alt="' + paganoEsc(item.title) + '"></span>' +
    '<span class="info"><h2>' + paganoEsc(item.title) + "</h2>" +
    '<p class="price">' + paganoMoney(item.priceCents) + "</p></span></button>";
}

function modalTagsHtml(item) {
  var tags = paganoListingTags(item);
  if (!tags.length) return "";
  var html = '<p class="listing-tags">';
  var i;
  for (i = 0; i < tags.length; i++) html += '<span class="listing-tag">' + paganoEsc(tags[i]) + "</span>";
  return html + "</p>";
}

function openListing(id) {
  var list = paganoAllListings();
  var item = null;
  var i;
  for (i = 0; i < list.length; i++) if (list[i].id === id) item = list[i];
  if (!item) return;
  var qty = 1;
  var photos = paganoListingImages(item);
  if (!photos.length) photos = [item.image];
  var photoIndex = 0;
  var root = document.getElementById("modal-root");
  function draw() {
    var unit = item.priceCents;
    var notesEl = document.getElementById("order-notes");
    var savedNotes = notesEl ? notesEl.value : null;
    var thumbs = "";
    var p;
    if (photos.length > 1) {
      thumbs = '<div class="gallery-thumbs" role="group" aria-label="Photos">';
      for (p = 0; p < photos.length; p++) {
        thumbs += '<button type="button" class="gallery-thumb' + (p === photoIndex ? " on" : "") + '" data-photo="' + p + '" aria-label="Photo ' + (p + 1) + ' of ' + photos.length + '" aria-pressed="' + (p === photoIndex ? "true" : "false") + '"><img src="' + paganoEsc(photos[p]) + '" alt=""></button>';
      }
      thumbs += "</div>";
    }
    root.innerHTML =
      '<div class="overlay" id="listing-overlay"><div class="sheet" role="dialog" aria-modal="true"><div class="listing">' +
      '<div class="gallery"><img class="full-photo" id="gallery-main" src="' + paganoEsc(photos[photoIndex]) + '" alt="' + paganoEsc(item.title) + '">' + thumbs + "</div>" +
      "<div><div class='row'><h2>" + paganoEsc(item.title) + "</h2><button type='button' id='close-listing'>Close</button></div>" +
      "<p class='meta'>" + paganoEsc(item.leadTime || "") + "</p>" +
      modalTagsHtml(item) +
      "<p class='price' id='live-price'>" + paganoMoney(unit) + "</p>" +
      "<p>This order · <strong id='line-total'>" + paganoMoney(unit * qty) + "</strong></p>" +
      "<p class='meta'>US shipping & insurance included. No PO boxes.</p>" +
      "<p>" + paganoEsc(item.description) + "</p>" +
      '<label class="note">Order Notes<textarea id="order-notes" placeholder="Custom colors, lettering, gift note, or special instructions"></textarea></label>' +
      '<div class="qty"><button type="button" id="qty-minus">−</button><span id="qty-num">' + qty + '</span><button type="button" id="qty-plus">+</button></div>' +
      '<button type="button" class="btn cart-btn add-cart" id="add-cart">' + PAGANO_CART_ICON + " Add to Cart</button></div></div></div></div>";
    if (savedNotes != null) document.getElementById("order-notes").value = savedNotes;
    document.getElementById("close-listing").onclick = closeModal;
    document.getElementById("listing-overlay").onclick = function (event) {
      if (event.target.id === "listing-overlay") closeModal();
    };
    var thumbButtons = root.querySelectorAll("[data-photo]");
    var t;
    for (t = 0; t < thumbButtons.length; t++) {
      thumbButtons[t].onclick = function () {
        photoIndex = Number(this.getAttribute("data-photo")) || 0;
        draw();
        var again = root.querySelector('[data-photo="' + photoIndex + '"]');
        if (again) again.focus();
      };
    }
    document.getElementById("qty-minus").onclick = function () { qty = Math.max(1, qty - 1); var notes = document.getElementById("order-notes").value; draw(); document.getElementById("order-notes").value = notes; };
    document.getElementById("qty-plus").onclick = function () { qty = Math.min(24, qty + 1); var notes = document.getElementById("order-notes").value; draw(); document.getElementById("order-notes").value = notes; };
    document.getElementById("add-cart").onclick = function () {
      var notes = document.getElementById("order-notes").value.trim();
      var key = item.id + "|" + notes;
      var found = -1;
      var n;
      for (n = 0; n < cart.length; n++) {
        if (cart[n].key === key) found = n;
      }
      if (found === -1) {
        cart.push({ key: key, listingId: item.id, title: item.title, image: photos[0] || item.image, priceCents: item.priceCents, quantity: qty, notes: notes });
      } else {
        cart[found].quantity = Math.min(24, cart[found].quantity + qty);
      }
      saveCart();
      closeModal();
      render();
      openCart();
    };
  }
  draw();
}

function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
}

function openCart() {
  var root = document.getElementById("modal-root");
  var html = '<div class="overlay" id="cart-overlay"><aside class="drawer" role="dialog" aria-label="Cart"><div class="row"><h2>Cart</h2><button type="button" id="close-cart">Close</button></div>';
  if (!cart.length) {
    html += "<p>Your cart is empty.</p>";
  } else {
    var i;
    for (i = 0; i < cart.length; i++) {
      var line = cart[i];
      var unit = line.priceCents;
      html += '<div class="line"><img src="' + paganoEsc(line.image) + '" alt=""><div><strong>' + paganoEsc(line.title) + "</strong>" +
        (line.notes ? '<div class="note-line">Note: ' + paganoEsc(line.notes) + "</div>" : "") +
        '<div class="qty"><button type="button" data-dec="' + i + '">−</button><span>' + line.quantity + '</span><button type="button" data-inc="' + i + '">+</button></div>' +
        "<div>" + paganoMoney(unit * line.quantity) + '</div><button type="button" data-remove="' + i + '">Remove</button></div></div>';
    }
    html += '<p><strong>Subtotal ' + paganoMoney(cartTotal()) + "</strong><br>US shipping & insurance included.</p>";
    html += '<button type="button" class="btn" id="go-checkout">Checkout</button>';
  }
  html += "</aside></div>";
  root.innerHTML = html;
  document.getElementById("close-cart").onclick = closeModal;
  document.getElementById("cart-overlay").onclick = function (event) {
    if (event.target.id === "cart-overlay") closeModal();
  };
  var dec = root.querySelectorAll("[data-dec]");
  var inc = root.querySelectorAll("[data-inc]");
  var rem = root.querySelectorAll("[data-remove]");
  var n;
  for (n = 0; n < dec.length; n++) dec[n].onclick = function () { changeQty(Number(this.getAttribute("data-dec")), -1); };
  for (n = 0; n < inc.length; n++) inc[n].onclick = function () { changeQty(Number(this.getAttribute("data-inc")), 1); };
  for (n = 0; n < rem.length; n++) rem[n].onclick = function () { cart.splice(Number(this.getAttribute("data-remove")), 1); saveCart(); render(); openCart(); };
  var go = document.getElementById("go-checkout");
  if (go) go.onclick = openCheckout;
}

function changeQty(index, delta) {
  var next = cart[index].quantity + delta;
  if (next > 24) next = 24;
  cart[index].quantity = next;
  if (cart[index].quantity < 1) cart.splice(index, 1);
  saveCart();
  render();
  openCart();
}

function stateOptions(selected) {
  var html = "";
  var i;
  for (i = 0; i < PAGANO.states.length; i++) {
    var code = PAGANO.states[i][0];
    html += '<option value="' + code + '"' + (code === selected ? " selected" : "") + ">" + paganoEsc(PAGANO.states[i][1]) + "</option>";
  }
  return html;
}

function openCheckout() {
  var root = document.getElementById("modal-root");
  var summary = "";
  var i;
  for (i = 0; i < cart.length; i++) {
    var line = cart[i];
    summary += '<div class="sum-line"><img src="' + paganoEsc(line.image) + '" alt=""><div><strong>' + paganoEsc(line.title) + "</strong><div>Qty " + line.quantity + "</div>" +
      (line.notes ? '<div class="note-line">Note: ' + paganoEsc(line.notes) + "</div>" : "") + "</div></div>";
  }
  root.innerHTML =
    '<div class="overlay" id="check-overlay"><div class="sheet checkout-sheet" role="dialog" aria-label="Shipping and payment">' +
    '<div class="row"><h2>Checkout</h2><button type="button" class="text-btn" id="close-check">Close</button></div>' +
    '<form id="check-form" class="checkout"><div class="checkout-main">' +
    '<section class="step"><h3>1. Contact</h3><div class="form-grid">' +
    '<label>Email<input name="customerEmail" type="email" required autocomplete="email"></label>' +
    '<label>Phone<input name="customerPhone" type="tel" required autocomplete="tel"></label></div></section>' +
    '<section class="step"><h3>2. Shipping address</h3><div class="form-grid">' +
    '<label>First name<input name="firstName" required autocomplete="given-name"></label>' +
    '<label>Last name<input name="lastName" required autocomplete="family-name"></label>' +
    '<label class="full">Street address<input name="shipLine1" required autocomplete="address-line1"></label>' +
    '<label class="full">Apt/Unit (optional)<input name="shipLine2" autocomplete="address-line2"></label>' +
    '<div class="full trio"><label>City<input name="shipCity" required autocomplete="address-level2"></label>' +
    '<label>State<select name="shipState">' + stateOptions("MA") + "</select></label>" +
    '<label>ZIP code<input name="shipPostalCode" required inputmode="numeric" autocomplete="postal-code"></label></div></div></section>' +
    '<section class="step"><h3>' + PAGANO_LOCK_ICON + ' 3. Payment</h3>' +
    '<p class="meta">Stripe Preview / Test Checkout — no card will be charged.</p><div class="form-grid">' +
    '<label class="full">Card number<input name="card" inputmode="numeric" required placeholder="4242 4242 4242 4242" autocomplete="off"></label>' +
    '<label>Expiration<input name="exp" required placeholder="MM/YY" autocomplete="off"></label>' +
    '<label>CVC<input name="cvc" required placeholder="123" autocomplete="off"></label></div></section></div>' +
    '<aside class="summary"><h3>Order summary</h3>' + summary +
    '<div class="sum-row"><span>Shipping</span><span>Included</span></div>' +
    '<div class="sum-row total"><span>Total</span><span>' + paganoMoney(cartTotal()) + "</span></div>" +
    '<p class="error hidden" id="check-error"></p>' +
    '<button class="btn pay-btn" type="submit" id="pay-btn">Pay ' + paganoMoney(cartTotal()) + "</button></aside></form></div></div>";
  document.getElementById("close-check").onclick = closeModal;
  document.getElementById("check-form").onsubmit = placeOrder;
}

function placeOrder(event) {
  event.preventDefault();
  var form = event.target;
  var data = {
    customerName: (form.firstName.value.trim() + " " + form.lastName.value.trim()).trim(),
    customerEmail: form.customerEmail.value.trim(),
    customerPhone: form.customerPhone.value.trim(),
    shipLine1: form.shipLine1.value.trim(),
    shipLine2: form.shipLine2.value.trim(),
    shipCity: form.shipCity.value.trim(),
    shipState: form.shipState.value,
    shipPostalCode: form.shipPostalCode.value.trim()
  };
  var error = "";
  if (form.firstName.value.trim().length < 1 || form.lastName.value.trim().length < 1) error = "Please enter your first and last name.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.customerEmail)) error = "Please enter an email address.";
  else if (data.customerPhone.replace(/\D/g, "").length < 10) error = "Please enter a phone number.";
  else if (data.shipLine1.length < 4) error = "Please enter a street address.";
  else if (/\bP\.?\s*O\.?\s*Box\b/i.test(data.shipLine1 + " " + data.shipLine2)) error = "We can't ship to PO boxes.";
  else if (data.shipCity.length < 2) error = "Please enter a city.";
  else if (!/^\d{5}(-\d{4})?$/.test(data.shipPostalCode)) error = "Please enter a ZIP code.";
  else if (!/^\d{12,19}$/.test(form.card.value.replace(/\s/g, ""))) error = "Please enter a card number for this preview.";
  else if (!form.exp.value.trim() || !form.cvc.value.trim()) error = "Please enter the card expiration and CVC.";
  var box = document.getElementById("check-error");
  if (error) {
    box.textContent = error;
    box.className = "error";
    return;
  }
  var items = [];
  var total = 0;
  var i;
  for (i = 0; i < cart.length; i++) {
    var line = cart[i];
    var lineCents = line.priceCents * line.quantity;
    total += lineCents;
    items.push({
      listingId: line.listingId,
      title: line.title,
      image: line.image,
      quantity: line.quantity,
      priceCents: line.priceCents,
      notes: line.notes,
      lineCents: lineCents
    });
  }
  var db = paganoReadDb();
  var order = {
    id: "PC-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    createdAt: new Date().toISOString(),
    paymentStatus: "preview",
    fulfilled: false,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    shipLine1: data.shipLine1,
    shipLine2: data.shipLine2,
    shipCity: data.shipCity,
    shipState: data.shipState,
    shipPostalCode: data.shipPostalCode,
    items: items,
    totalCents: total
  };
  db.orders.unshift(order);
  paganoWriteDb(db);
  cart = [];
  saveCart();
  render();
  showConfirmation(order);
}

function showConfirmation(order) {
  var lines = "";
  var i;
  for (i = 0; i < order.items.length; i++) {
    var item = order.items[i];
    lines += "<p><strong>" + paganoEsc(item.title) + "</strong> · qty " + item.quantity +
      (item.notes ? "<br>Order notes: " + paganoEsc(item.notes) : "") +
      "<br>" + paganoMoney(item.lineCents) + "</p>";
  }
  document.getElementById("modal-root").innerHTML =
    '<div class="overlay"><div class="sheet" role="dialog"><h2>Order confirmation</h2>' +
    '<p class="meta">Stripe Preview / Test Checkout — no card was charged.</p>' +
    "<p>Thank you. Your order <strong>" + paganoEsc(order.id) + "</strong> is saved.</p>" +
    "<p>" + paganoEsc(order.customerName) + "<br>" + paganoEsc(order.shipLine1) +
    (order.shipLine2 ? ", " + paganoEsc(order.shipLine2) : "") + "<br>" +
    paganoEsc(order.shipCity) + ", " + paganoEsc(order.shipState) + " " + paganoEsc(order.shipPostalCode) + "</p>" +
    lines +
    "<p><strong>Total " + paganoMoney(order.totalCents) + "</strong></p>" +
    '<button type="button" class="btn" id="done-order">Back to the shop</button></div></div>';
  document.getElementById("done-order").onclick = closeModal;
}

var STAR = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path fill="#c6a15b" d="M10 1.6l2.3 5.4 5.8.5-4.4 3.8 1.4 5.6L10 14.1 5 17l1.4-5.6L2 7.5l5.8-.5z"></path></svg>';

var REVIEWS = [
  ["Adam", "https://www.etsy.com/people/hrompmc5", "Jul 25, 2025", "Always amazing doing business. Will be ordering again and again.", "Witches on stump Unpainted with Blank signs", "https://www.etsy.com/listing/939456144/witches-on-stump-unpainted-with-blank"],
  ["Sherry", "https://www.etsy.com/people/sherryd74", "Jul 17, 2025", "This is such a unique and beautiful piece. Arrived in perfect condition. Awesome shop.", "Ornaments Basket Tree", "https://www.etsy.com/listing/1880433473/ornaments-basket-tree-no-stars-please"],
  ["Sherry", "https://www.etsy.com/people/sherryd74", "Jul 17, 2025", "Such a cool ornament lantern. Very well packaged and beautifully made. Highly recommend this shop.", "Lighted Christmas Ball Ornament", "https://www.etsy.com/listing/1866897412/lighted-christmas-ball-ornament-please"],
  ["Chad", "https://www.etsy.com/people/ndkswu5fr3gz31cf", "Jul 2, 2025", "And yet again, time after time, Paganos provides the best molded, cleaned and shipped products ready for paint. This one was no exception! Well done Dale!! Rita", "Ghost Village - Unpainted", "https://www.etsy.com/listing/1187873395/ghost-village-unpainted-speakhearsee", "Dale", "Jul 3, 2025", "BEAUTIFUL as usual!!"],
  ["Chad", "https://www.etsy.com/people/ndkswu5fr3gz31cf", "Jun 26, 2025", "And once again, Paganos comes thru with another awesome molded and cleaned bisque set. Absolutely love their work and always a joy to paint and finish. Thanks Dale and Dick, you two are the BEST! Rita", "Haunted House Village", "https://www.etsy.com/listing/1011587167/haunted-house-village-with-monsters-and"],
  ["Bridget", "https://www.etsy.com/people/bridgetdamratoski", "Jun 21, 2025", "Talked on phone about other bisque they offered and was very pleased with the selection and the kindness from the owner. Thank you, Bridget", "Christmas Angel Pair", "https://www.etsy.com/listing/1862687144/christmas-angel-pair-please-read"],
  ["dmd16501", "https://www.etsy.com/people/dmd16501", "Jun 20, 2025", "Very well packaged. Exactly as pictured", "Gnome with pipe TL713 12\" - Unpainted", "https://www.etsy.com/listing/1005511514/gnome-with-pipe-tl713-12-unpainted"],
  ["Chad", "https://www.etsy.com/people/ndkswu5fr3gz31cf", "Jun 13, 2025", "Dale and Team Paganos always excellent in mold, prep and timely shipment. So great to work with and painting the pieces is a joy! Rita", "Bunny Family with Hutch Door - Unpainted", "https://www.etsy.com/listing/1381962349/bunny-family-with-hutch-door-unpainted"]
];

function renderHome() {
  var stars = '<span class="stars" aria-label="5 stars">' + STAR + STAR + STAR + STAR + STAR + "</span>";
  var html = "";
  var i;
  for (i = 0; i < REVIEWS.length; i++) {
    var review = REVIEWS[i];
    html += '<article class="review"><div class="review-top"><a class="reviewer" href="' + review[1] + '" target="_blank" rel="noopener noreferrer">' + paganoEsc(review[0]) + "</a>" + stars + "<time>" + paganoEsc(review[2]) + "</time></div>" +
      "<p>" + paganoEsc(review[3]) + "</p>" +
      '<a class="review-item" href="' + review[5] + '" target="_blank" rel="noopener noreferrer">' + paganoEsc(review[4]) + "</a>";
    if (review[6]) {
      html += '<p class="reply"><strong>' + paganoEsc(review[6]) + "</strong> · " + paganoEsc(review[7]) + "<br>" + paganoEsc(review[8]) + "</p>";
    }
    html += "</article>";
  }
  document.getElementById("reviews").innerHTML = html;
}

function currentView() {
  var hash = (location.hash || "#home").toLowerCase();
  if (hash === "#shop" || hash === "#molds") return "shop";
  if (hash === "#policies" || hash === "#policy" || hash === "#about") return "policies";
  if (hash === "#contact") return "contact";
  return "home";
}

function setShown(id, on) {
  var el = document.getElementById(id);
  if (el) el.classList.toggle("hidden", !on);
}

function applyRoute() {
  var view = currentView();
  setShown("home", view === "home");
  setShown("shop", view === "shop");
  setShown("flourish", false);
  setShown("policies", view === "policies");
  setShown("contact", view === "contact");
  document.getElementById("contact").classList.toggle("contact-solo", view === "contact");
  var links = document.querySelectorAll("[data-nav]");
  var i;
  for (i = 0; i < links.length; i++) {
    links[i].classList.toggle("nav-on", links[i].getAttribute("data-nav") === view);
  }
  scrollPageToTop();
}

// Every tab is its own page, so switching tabs always starts at the very top.
// The browser also jumps to the element matching the #hash (and restores the old
// scroll position on reload), so reset again after those run.
function scrollPageToTop() {
  function top() {
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
    catch (err) { window.scrollTo(0, 0); }
  }
  top();
  if (window.requestAnimationFrame) window.requestAnimationFrame(top);
  setTimeout(top, 0);
  setTimeout(top, 120);
}

function boot() {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  loadCart();
  var params = {};
  var search = location.search.replace(/^\?/, "").split("&");
  var i;
  for (i = 0; i < search.length; i++) {
    var pair = search[i].split("=");
    if (pair[0]) params[pair[0]] = decodeURIComponent(pair[1] || "");
  }
  if (!location.hash && (params.tab || params.category || params.listing)) {
    location.hash = "#shop";
  }
  renderHome();
  applyRoute();
  render();
  if (params.listing) openListing(params.listing);

  document.getElementById("search").oninput = function () {
    shopQuery = this.value.trim().toLowerCase();
    render();
  };
  var tagFilter = document.getElementById("tag-filter");
  if (tagFilter) tagFilter.onclick = function (event) {
    var pill = event.target.closest ? event.target.closest("[data-tag]") : null;
    if (!pill) return;
    shopTag = pill.getAttribute("data-tag") || "";
    render();
    var again = tagFilter.querySelector('[data-tag="' + shopTag.replace(/"/g, '\\"') + '"]');
    if (again) again.focus();
  };
  document.getElementById("catalog").onclick = function (event) {
    var card = event.target.closest ? event.target.closest("[data-id]") : null;
    if (!card) return;
    openListing(card.getAttribute("data-id"));
  };
  var mobileLinks = document.querySelectorAll("#mobile-nav a");
  for (i = 0; i < mobileLinks.length; i++) {
    mobileLinks[i].addEventListener("click", function () {
      document.getElementById("mobile-nav").className = "wrap hidden";
    });
  }
  window.addEventListener("hashchange", function () { applyRoute(); render(); });
  window.addEventListener("load", scrollPageToTop);
  window.addEventListener("pageshow", scrollPageToTop);
  var tabLinks = document.querySelectorAll('a[href^="#"]');
  for (i = 0; i < tabLinks.length; i++) {
    tabLinks[i].addEventListener("click", function (event) {
      var href = (this.getAttribute("href") || "").toLowerCase();
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      // Handle tab links ourselves so the browser never jumps to the #hash element.
      event.preventDefault();
      if (href === (location.hash || "#home").toLowerCase()) scrollPageToTop();
      else location.hash = href;
    });
  }
  document.getElementById("open-cart").onclick = openCart;
  document.getElementById("open-cart-m").onclick = function () { document.getElementById("mobile-nav").className = "wrap hidden"; openCart(); };
  document.getElementById("menu-btn").onclick = function () {
    var nav = document.getElementById("mobile-nav");
    nav.className = nav.className.indexOf("hidden") === -1 ? "wrap hidden" : "wrap";
  };
  window.addEventListener("storage", render);
  window.addEventListener("focus", function () { loadCart(); render(); });
}

boot();
