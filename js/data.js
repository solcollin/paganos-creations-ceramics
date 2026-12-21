var PAGANO = {
  password: "pagano1988",
  paintCents: 2000,
  address: "105 North St, Somerset, MA 02726",
  maps: "https://www.google.com/maps/search/?api=1&query=105%20North%20St%2C%20Somerset%2C%20MA%2002726",
  social: {
    facebook: "https://www.facebook.com/Paganocreationsceramics",
    instagram: "https://instagram.com/paganoceramics",
    etsy: "https://www.etsy.com/shop/PaganosCeramics"
  },
  states: [
    ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
    ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
    ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
    ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
    ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
    ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
    ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
    ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
    ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
    ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
    ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"]
  ],
  store: {
    phone: "(508) 678-8640",
    secondaryPhone: "(508) 847-6302",
    email: "paganocreations@comcast.net",
    hours: "Call ahead to confirm the studio is open.",
    announcement: "",
    about: "Pagano's Creations Ceramics is a ceramics studio at 105 North St, Somerset, Massachusetts, started in 1988 by Dale and Richard Pagano. All molds are poured and painted by me. Pieces are hand-poured, ready-to-paint ceramic bisque and are made to order. US shipping and insurance are included. We do not ship to PO boxes. We do not accept refunds or cancellations."
  },
  listings: [
    { id: "1797442443", title: "17\" Poinsettia Tree", priceCents: 28000, category: "ceramics", subcategory: "Holiday", image: "images/1797442443.jpg", allowPaintAddon: true, active: true, stock: 5, fulfillment: "made-to-order", leadTime: "Made to order · about 4–6 weeks", createdAt: "2026-08-26T14:50:00.000Z", description: "Hand-poured 17\" ceramic bisque Poinsettia Tree, sold unpainted and ready for you to paint. Includes light kit and base; all molds are poured and painted by me. Made to order (please allow 4–6 weeks for shipping). Painted photos are for reference only." }
  ]
};

var PAGANO_CART_ICON = '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="20" r="1.25" fill="currentColor" stroke="none"></circle><circle cx="18" cy="20" r="1.25" fill="currentColor" stroke="none"></circle><path d="M3 4h2.2l2.1 11h11.2l1.8-7H7.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
var PAGANO_LOCK_ICON = '<svg class="icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="9" rx="1.5"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke-linecap="round"></path></svg>';
var PAGANO_DB_KEY = "pagano-db-v3";
var PAGANO_CART_KEY = "pagano-cart-v3";
var PAGANO_AUTH_KEY = "pagano-auth-v1";

function paganoMoney(cents) {
  return "$" + (cents / 100).toFixed(2);
}

function paganoReadDb() {
  try {
    var raw = localStorage.getItem(PAGANO_DB_KEY);
    if (!raw) return { listings: [], deletedIds: [], store: null, orders: [] };
    var parsed = JSON.parse(raw);
    parsed.listings = parsed.listings || [];
    parsed.deletedIds = parsed.deletedIds || [];
    parsed.orders = parsed.orders || [];
    return parsed;
  } catch (err) {
    return { listings: [], deletedIds: [], store: null, orders: [] };
  }
}

function paganoWriteDb(db) {
  localStorage.setItem(PAGANO_DB_KEY, JSON.stringify(db));
}

function paganoStore() {
  var db = paganoReadDb();
  var store = {};
  var key;
  for (key in PAGANO.store) store[key] = PAGANO.store[key];
  if (db.store) {
    for (key in db.store) if (db.store[key] != null) store[key] = db.store[key];
  }
  return store;
}

function paganoCopy(item) {
  var next = {};
  var key;
  for (key in item) next[key] = item[key];
  if (typeof next.stock !== "number" || next.stock < 0) next.stock = 5;
  return next;
}

function paganoAllListings() {
  var db = paganoReadDb();
  var map = {};
  var i;
  for (i = 0; i < PAGANO.listings.length; i++) map[PAGANO.listings[i].id] = paganoCopy(PAGANO.listings[i]);
  for (i = 0; i < db.listings.length; i++) map[db.listings[i].id] = paganoCopy(db.listings[i]);
  var list = [];
  for (var id in map) {
    if (db.deletedIds.indexOf(id) === -1) list.push(map[id]);
  }
  list.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  return list;
}

function paganoSaveListing(listing) {
  var db = paganoReadDb();
  var found = false;
  var i;
  for (i = 0; i < db.listings.length; i++) {
    if (db.listings[i].id === listing.id) {
      db.listings[i] = listing;
      found = true;
    }
  }
  if (!found) db.listings.unshift(listing);
  paganoWriteDb(db);
}

function paganoEsc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
