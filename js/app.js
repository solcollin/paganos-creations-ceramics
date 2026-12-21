var shopTab = "all";
var shopQuery = "";
var cart = [];

function loadCart() {
  try {
    var parsed = JSON.parse(localStorage.getItem(PAGANO_CART_KEY) || "[]");
    cart = Object.prototype.toString.call(parsed) === "[object Array]" ? parsed : [];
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
    n += (cart[i].priceCents + (cart[i].paint ? PAGANO.paintCents : 0)) * cart[i].quantity;
  }
  return n;
}

function visibleListings() {
  return paganoAllListings().filter(function (item) { return item.active !== false && item.stock > 0; });
}

function stockLabel(stock) {
  if (stock <= 3) return "Only " + stock + " left";
  return stock + " available";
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
  document.getElementById("about-text").textContent = store.about;
  document.getElementById("contact-block").innerHTML =
    '<a href="' + paganoEsc(PAGANO.maps) + '">' + paganoEsc(PAGANO.address) + "</a><br>" +
    '<a href="tel:+15086788640">' + paganoEsc(store.phone) + "</a><br>" +
    (store.secondaryPhone ? paganoEsc(store.secondaryPhone) + "<br>" : "") +
    '<a href="mailto:' + paganoEsc(store.email) + '">' + paganoEsc(store.email) + "</a><br>" +
    paganoEsc(store.hours) + "<br>" +
    '<a class="fb-link" href="' + PAGANO.social.facebook + '" target="_blank" rel="noreferrer"><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M14.2 8.5H17V5.2h-2.8C11.6 5.2 10 6.9 10 9.4v2.1H7.6V14.6H10V21h3.1v-6.4h2.5l.4-3.1h-2.9V9.6c0-.6.4-1.1 1.1-1.1z"></path></svg> Facebook</a> · ' +
    '<a href="' + PAGANO.social.instagram + '">Instagram</a> · ' +
    '<a href="' + PAGANO.social.etsy + '">Etsy</a><br>' +
    "US shipping and insurance included. No PO boxes.";
  document.getElementById("footer").innerHTML =
    '<div class="foot-grid"><div><h3>Studio</h3><p>Pagano\'s Creations Ceramics<br>Somerset, MA · Est. 1988</p></div>' +
    "<div><h3>Visit</h3><p>" + paganoEsc(PAGANO.address) + "<br>" + paganoEsc(store.phone) + "<br>" + paganoEsc(store.email) + "</p></div>" +
    '<div><h3>Connect</h3><p><a class="fb-link" href="' + PAGANO.social.facebook + '" target="_blank" rel="noreferrer"><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M14.2 8.5H17V5.2h-2.8C11.6 5.2 10 6.9 10 9.4v2.1H7.6V14.6H10V21h3.1v-6.4h2.5l.4-3.1h-2.9V9.6c0-.6.4-1.1 1.1-1.1z"></path></svg> Facebook</a></p></div>' +
    "<div><h3>Shop policies</h3><p>US shipping and insurance included. No PO boxes. Made to order, about 4–6 weeks. We do not accept refunds or cancellations.</p></div></div>";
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
  var shown = pool.filter(function (item) {
    if (!shopQuery) return true;
    var hay = (item.title + " " + item.description).toLowerCase();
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
  return '<button type="button" class="card" data-id="' + paganoEsc(item.id) + '">' +
    '<span class="photo"><img src="' + paganoEsc(item.image) + '" alt=""></span>' +
    '<span class="info"><h2>' + paganoEsc(item.title) + "</h2>" +
    '<p class="price">' + paganoMoney(item.priceCents) + "</p></span></button>";
}

function openListing(id) {
  var list = paganoAllListings();
  var item = null;
  var i;
  for (i = 0; i < list.length; i++) if (list[i].id === id) item = list[i];
  if (!item) return;
  var paint = false;
  var qty = 1;
  var root = document.getElementById("modal-root");
  function draw() {
    var unit = item.priceCents + (paint && item.allowPaintAddon ? PAGANO.paintCents : 0);
    root.innerHTML =
      '<div class="overlay" id="listing-overlay"><div class="sheet" role="dialog" aria-modal="true"><div class="listing">' +
      '<img class="full-photo" src="' + paganoEsc(item.image) + '" alt="' + paganoEsc(item.title) + '">' +
      "<div><div class='row'><h2>" + paganoEsc(item.title) + "</h2><button type='button' id='close-listing'>Close</button></div>" +
      "<p class='meta'>" + paganoEsc(item.leadTime || "") + "</p>" +
      "<p class='price' id='live-price'>" + paganoMoney(unit) + "</p>" +
      (paint && item.allowPaintAddon ? "<p class='meta'>" + paganoMoney(item.priceCents) + " + $20.00 paint</p>" : "") +
      "<p>This order · <strong id='line-total'>" + paganoMoney(unit * qty) + "</strong></p>" +
      "<p>" + stockLabel(item.stock) + "</p>" +
      "<p class='meta'>US shipping & insurance included. No PO boxes.</p>" +
      "<p>" + paganoEsc(item.description) + "</p>" +
      (item.allowPaintAddon ? '<label class="paint"><input type="checkbox" id="paint-box"' + (paint ? " checked" : "") + "> Add Paint (+$20)</label>" : "") +
      '<label class="note">Order Notes<textarea id="order-notes" placeholder="Custom colors, lettering, gift note, or special instructions"></textarea></label>' +
      '<div class="qty"><button type="button" id="qty-minus">−</button><span id="qty-num">' + qty + '</span><button type="button" id="qty-plus">+</button></div>' +
      '<button type="button" class="btn cart-btn add-cart" id="add-cart">' + PAGANO_CART_ICON + " Add to Cart</button></div></div></div></div>";
    document.getElementById("close-listing").onclick = closeModal;
    document.getElementById("listing-overlay").onclick = function (event) {
      if (event.target.id === "listing-overlay") closeModal();
    };
    var box = document.getElementById("paint-box");
    if (box) box.onchange = function () { paint = box.checked; var notes = document.getElementById("order-notes").value; draw(); document.getElementById("order-notes").value = notes; };
    document.getElementById("qty-minus").onclick = function () { qty = Math.max(1, qty - 1); var notes = document.getElementById("order-notes").value; draw(); document.getElementById("order-notes").value = notes; };
    document.getElementById("qty-plus").onclick = function () { qty = Math.min(item.stock, qty + 1); var notes = document.getElementById("order-notes").value; draw(); document.getElementById("order-notes").value = notes; };
    document.getElementById("add-cart").onclick = function () {
      var notes = document.getElementById("order-notes").value.trim();
      var key = item.id + "|" + (paint ? "1" : "0") + "|" + notes;
      var found = -1;
      var n;
      for (n = 0; n < cart.length; n++) {
        if (cart[n].key === key) found = n;
      }
      if (found === -1) {
        cart.push({ key: key, listingId: item.id, title: item.title, image: item.image, priceCents: item.priceCents, quantity: qty, paint: !!(paint && item.allowPaintAddon), notes: notes });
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
      var unit = line.priceCents + (line.paint ? PAGANO.paintCents : 0);
      html += '<div class="line"><img src="' + paganoEsc(line.image) + '" alt=""><div><strong>' + paganoEsc(line.title) + "</strong>" +
        (line.paint ? "<div>Add Paint (+$20)</div>" : "") +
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

function listingStock(id) {
  var list = paganoAllListings();
  var i;
  for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i].stock;
  return 0;
}

function changeQty(index, delta) {
  var next = cart[index].quantity + delta;
  var cap = listingStock(cart[index].listingId);
  if (next > cap) next = cap;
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
      (line.paint ? "<div>+$20 Paint</div>" : "") +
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
  var needed = {};
  var i;
  for (i = 0; i < cart.length; i++) needed[cart[i].listingId] = (needed[cart[i].listingId] || 0) + cart[i].quantity;
  var stockError = "";
  for (var needId in needed) {
    var left = listingStock(needId);
    if (needed[needId] > left) stockError = left <= 0 ? "That piece is no longer available." : "Only " + left + " left.";
  }
  if (stockError) {
    box.textContent = stockError;
    box.className = "error";
    return;
  }
  var items = [];
  var total = 0;
  for (i = 0; i < cart.length; i++) {
    var line = cart[i];
    var lineCents = (line.priceCents + (line.paint ? PAGANO.paintCents : 0)) * line.quantity;
    total += lineCents;
    items.push({
      listingId: line.listingId,
      title: line.title,
      image: line.image,
      quantity: line.quantity,
      priceCents: line.priceCents,
      paint: line.paint,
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
  for (needId in needed) {
    var current = null;
    var all = paganoAllListings();
    for (i = 0; i < all.length; i++) if (all[i].id === needId) current = all[i];
    if (current) {
      current.stock = Math.max(0, current.stock - needed[needId]);
      paganoSaveListing(current);
    }
  }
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
      (item.paint ? "<br>Add Paint (+$20)" : "") +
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

var FAQS = [
  ["Custom and personalized orders", "A lot of items can be modified to customer requests."],
  ["Wholesale availability", "Ceramic studios receive a total order discount with proof of business."],
  ["How long until I receive my items?", "Because all pieces are custom-made (unless stated as “ready to ship”), please allow about 4–6 weeks during normal times. In October, November, and December, shipping time is extended to a 4–8 week minimum."],
  ["Is there a minimum order?", "No minimum orders."],
  ["Will my order arrive in time for Christmas?", "You must order prior to November 1—shipping is approximately 6 weeks at that time of year, so later orders will probably not arrive in time for Christmas."],
  ["What is shipping time normally?", "Shipping is 4–8 weeks depending on the time of year. For large orders and items containing numerous pieces or multiple pieces in a set, please count on 6 weeks."]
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
  var faq = "";
  for (i = 0; i < FAQS.length; i++) {
    var open = i === 0;
    faq += '<div class="faq-row' + (open ? " open" : "") + '"><h3><button type="button" class="faq-q" aria-expanded="' + (open ? "true" : "false") + '" aria-controls="faq-panel-' + i + '" id="faq-btn-' + i + '"><span>' + paganoEsc(FAQS[i][0]) + '</span><span class="faq-icon" aria-hidden="true">' + (open ? "−" : "+") + "</span></button></h3>" +
      '<div class="faq-panel" id="faq-panel-' + i + '" role="region" aria-labelledby="faq-btn-' + i + '"><div><p>' + paganoEsc(FAQS[i][1]) + "</p></div></div></div>";
  }
  document.getElementById("faq-list").innerHTML = faq;
}

function currentView() {
  var hash = (location.hash || "#home").toLowerCase();
  if (hash === "#shop" || hash === "#molds") return "shop";
  if (hash === "#about") return "about";
  if (hash === "#contact") return "contact";
  return "home";
}

function setShown(id, on) {
  var el = document.getElementById(id);
  if (el) el.classList.toggle("hidden", !on);
}

function applyRoute() {
  var view = currentView();
  var shopOn = view === "shop";
  setShown("home", view === "home");
  setShown("shop", shopOn);
  setShown("flourish", shopOn);
  setShown("about", shopOn || view === "about");
  setShown("contact", shopOn || view === "about" || view === "contact");
  var links = document.querySelectorAll("[data-nav]");
  var i;
  for (i = 0; i < links.length; i++) {
    links[i].classList.toggle("nav-on", links[i].getAttribute("data-nav") === view);
  }
  if (view === "about" || view === "contact") {
    var target = document.getElementById(view);
    if (target) target.scrollIntoView();
  }
}

function boot() {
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
  document.getElementById("catalog").onclick = function (event) {
    var card = event.target.closest ? event.target.closest("[data-id]") : null;
    if (!card) return;
    openListing(card.getAttribute("data-id"));
  };
  document.getElementById("faq-list").onclick = function (event) {
    var button = event.target.closest ? event.target.closest(".faq-q") : null;
    if (!button) return;
    var row = button.closest(".faq-row");
    var wasOpen = row.classList.contains("open");
    var rows = document.querySelectorAll(".faq-row");
    var n;
    for (n = 0; n < rows.length; n++) {
      rows[n].classList.remove("open");
      var q = rows[n].querySelector(".faq-q");
      q.setAttribute("aria-expanded", "false");
      q.querySelector(".faq-icon").textContent = "+";
    }
    if (!wasOpen) {
      row.classList.add("open");
      button.setAttribute("aria-expanded", "true");
      button.querySelector(".faq-icon").textContent = "−";
    }
  };
  var mobileLinks = document.querySelectorAll("#mobile-nav a");
  for (i = 0; i < mobileLinks.length; i++) {
    mobileLinks[i].addEventListener("click", function () {
      document.getElementById("mobile-nav").className = "wrap hidden";
    });
  }
  window.addEventListener("hashchange", function () { applyRoute(); render(); });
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
