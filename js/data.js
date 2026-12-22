var PAGANO = {
  password: "pagano1988",
  address: "105 North St, Somerset, MA 02726",
  maps: "https://www.google.com/maps/search/?api=1&query=105%20North%20St%2C%20Somerset%2C%20MA%2002726",
  social: {
    facebook: "https://www.facebook.com/Paganocreationsceramics",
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
    email: "paganocreations@comcast.net",
    hours: "Call ahead to confirm the studio is open.",
    announcement: "",
    about: "Pagano Creations Ceramics is a ceramics studio located at 105 North Street, Somerset, Massachusetts. Dale and Richard Pagano opened the shop in 1988 selling unique hand-crafted items, in addition to offering classes, supplies, and special events. We sell finished pieces that can often be customized and made to order. All items are hand poured and hand painted in the shop. Dale Pagano has been creating painted pieces for 33+ years."
  },
  listings: [
    { id: "1797442443", title: "17\" Poinsettia Tree", priceCents: 28000, category: "ceramics", subcategory: "Holiday", image: "images/tree-white-measurements.jpg", images: ["images/tree-white-measurements.jpg", "images/tree-cardinal-base.jpg", "images/tree-glitter-lights.jpg"], tags: ["Christmas"], active: true, fulfillment: "made-to-order", leadTime: "Made to order · about 4–6 weeks", createdAt: "2026-08-26T14:50:00.000Z", description: "Hand poured and hand painted 17\" ceramic Poinsettia Tree. Includes light kit and base. Finished pieces can often be customized and made to order (please allow 4–6 weeks for customized pieces). Because the items are handmade, no two pieces are exactly alike." }
  ]
};

var PAGANO_CART_ICON = '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="20" r="1.25" fill="currentColor" stroke="none"></circle><circle cx="18" cy="20" r="1.25" fill="currentColor" stroke="none"></circle><path d="M3 4h2.2l2.1 11h11.2l1.8-7H7.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
var PAGANO_LOCK_ICON = '<svg class="icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="9" rx="1.5"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke-linecap="round"></path></svg>';
var PAGANO_DB_KEY = "pagano-db-v3";
var PAGANO_CART_KEY = "pagano-cart-v4";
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
  return next;
}

// Photo galleries for the built-in listings. A saved copy of a built-in listing that
// has no gallery of its own (older single-photo cache, or saved before galleries
// existed) picks up the built-in gallery.
var PAGANO_DEFAULT_GALLERIES = {
  "1797442443": ["images/tree-white-measurements.jpg", "images/tree-cardinal-base.jpg", "images/tree-glitter-lights.jpg"]
};

function paganoListingImages(item) {
  var out = [];
  var i;
  if (item && Object.prototype.toString.call(item.images) === "[object Array]") {
    for (i = 0; i < item.images.length; i++) if (item.images[i]) out.push(item.images[i]);
  }
  if (!out.length && item && item.image) out.push(item.image);
  return out;
}

// The original photo of the built-in tree listing was removed from the site.
var PAGANO_REMOVED_PHOTOS = ["images/1797442443" + ".jpg"];

function paganoIsRemovedPhoto(src) {
  return PAGANO_REMOVED_PHOTOS.indexOf(String(src || "")) !== -1;
}

function paganoUpgradeListing(saved) {
  var item = paganoCopy(saved);
  var gallery = PAGANO_DEFAULT_GALLERIES[item.id];
  var photos = paganoListingImages(item);
  var kept = [];
  var i;
  for (i = 0; i < photos.length; i++) if (!paganoIsRemovedPhoto(photos[i])) kept.push(photos[i]);
  if (gallery && !kept.length) kept = gallery.slice();
  if (kept.length !== photos.length || (kept.length && item.image !== kept[0])) {
    item.images = kept;
    item.image = kept[0] || "";
  }
  return item;
}

var PAGANO_TAGS_KEY = "pagano_custom_tags_v1";
// Built-in listings get their starter tags once; after that her choices win.
var PAGANO_TAG_SEEDS = { "1797442443": ["Christmas"] };

function paganoCleanTag(value) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
}

function paganoNormalizeTags(list) {
  var out = [];
  var seen = {};
  var i;
  if (typeof list === "string") list = list.split(",");
  if (Object.prototype.toString.call(list) !== "[object Array]") return out;
  for (i = 0; i < list.length; i++) {
    var tag = paganoCleanTag(list[i]);
    if (!tag) continue;
    var key = tag.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(tag);
  }
  return out;
}

function paganoHasTag(list, tag) {
  var key = paganoCleanTag(tag).toLowerCase();
  var i;
  for (i = 0; i < list.length; i++) if (paganoCleanTag(list[i]).toLowerCase() === key) return true;
  return false;
}

function paganoListingTags(item) {
  return paganoNormalizeTags(item && item.tags);
}

function paganoReadTagStore() {
  try {
    var parsed = JSON.parse(localStorage.getItem(PAGANO_TAGS_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return { saved: [], removed: [], seeded: [] };
    return {
      saved: paganoNormalizeTags(parsed.saved),
      removed: paganoNormalizeTags(parsed.removed),
      seeded: Object.prototype.toString.call(parsed.seeded) === "[object Array]" ? parsed.seeded : []
    };
  } catch (err) {
    return { saved: [], removed: [], seeded: [] };
  }
}

function paganoWriteTagStore(store) {
  try { localStorage.setItem(PAGANO_TAGS_KEY, JSON.stringify(store)); } catch (err) {}
}

// Seed starter tags once, and give older saved listings a tags array.
function paganoMigrateTags() {
  var store = paganoReadTagStore();
  var db = paganoReadDb();
  var changedDb = false;
  var changedStore = false;
  var id;
  for (id in PAGANO_TAG_SEEDS) {
    if (store.seeded.indexOf(id) !== -1) continue;
    var target = null;
    var i;
    for (i = 0; i < db.listings.length; i++) if (db.listings[i].id === id) target = db.listings[i];
    if (target && Object.prototype.toString.call(target.tags) !== "[object Array]") {
      target.tags = PAGANO_TAG_SEEDS[id].slice();
      changedDb = true;
    }
    for (i = 0; i < PAGANO_TAG_SEEDS[id].length; i++) {
      if (!paganoHasTag(store.saved, PAGANO_TAG_SEEDS[id][i])) store.saved.push(PAGANO_TAG_SEEDS[id][i]);
    }
    store.seeded.push(id);
    changedStore = true;
  }
  for (var j = 0; j < db.listings.length; j++) {
    if (Object.prototype.toString.call(db.listings[j].tags) !== "[object Array]") {
      db.listings[j].tags = [];
      changedDb = true;
    }
  }
  if (changedDb) paganoWriteDb(db);
  if (changedStore) paganoWriteTagStore(store);
}

// Saved tags plus every tag currently used on a listing (unless she removed it).
function paganoAllTags() {
  paganoMigrateTags();
  var store = paganoReadTagStore();
  var list = paganoAllListings();
  var out = [];
  var i;
  var k;
  for (i = 0; i < store.saved.length; i++) {
    if (!paganoHasTag(store.removed, store.saved[i])) out.push(store.saved[i]);
  }
  for (i = 0; i < list.length; i++) {
    var tags = paganoListingTags(list[i]);
    for (k = 0; k < tags.length; k++) {
      if (!paganoHasTag(out, tags[k]) && !paganoHasTag(store.removed, tags[k])) out.push(tags[k]);
    }
  }
  out.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
  return out;
}

function paganoRememberTags(tags) {
  var store = paganoReadTagStore();
  var clean = paganoNormalizeTags(tags);
  var i;
  for (i = 0; i < clean.length; i++) {
    if (!paganoHasTag(store.saved, clean[i])) store.saved.push(clean[i]);
    store.removed = store.removed.filter(function (t) { return t.toLowerCase() !== clean[i].toLowerCase(); });
  }
  paganoWriteTagStore(store);
}

function paganoTagInUse(tag) {
  var list = paganoAllListings();
  var i;
  for (i = 0; i < list.length; i++) if (paganoHasTag(paganoListingTags(list[i]), tag)) return true;
  return false;
}

// Forget a saved tag. Returns false if a listing still uses it.
function paganoForgetTag(tag) {
  if (paganoTagInUse(tag)) return false;
  var store = paganoReadTagStore();
  var key = paganoCleanTag(tag).toLowerCase();
  store.saved = store.saved.filter(function (t) { return t.toLowerCase() !== key; });
  if (!paganoHasTag(store.removed, tag)) store.removed.push(paganoCleanTag(tag));
  paganoWriteTagStore(store);
  return true;
}

function paganoAllListings() {
  paganoMigrateTags();
  var db = paganoReadDb();
  var map = {};
  var i;
  for (i = 0; i < PAGANO.listings.length; i++) map[PAGANO.listings[i].id] = paganoCopy(PAGANO.listings[i]);
  for (i = 0; i < db.listings.length; i++) map[db.listings[i].id] = paganoUpgradeListing(db.listings[i]);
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
