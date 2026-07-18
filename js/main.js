/* ==========================================================================
   PlantVerse — main.js
   Covers: Event Handling, DOM Manipulation, Dynamic Content, Form
   Validation, Local Storage, Geolocation API, Canvas
   ========================================================================== */

/* ---------- small utilities ---------------------------------------------- */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function showToast(msg) {
  let toast = $("#toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ---------- Local Storage helpers -----------------------------------------
   Firefox throws a SecurityError when a page is opened via file:// and it
   tries to touch localStorage — this wraps every call so a blocked store
   degrades gracefully instead of silently breaking login/favorites/posts. */
const Store = {
  available: (() => {
    try {
      const k = "__plantverse_test__";
      localStorage.setItem(k, "1");
      localStorage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  })(),
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};

/* Warn once per page if storage is blocked, so login/favorites/posts don't
   just silently fail to persist — this is what happens when the site is
   opened directly as a file:// page in Firefox. */
function warnIfStorageBlocked() {
  if (Store.available) return;
  const banner = document.createElement("div");
  banner.className = "storage-warning";
  banner.innerHTML = `
    <span>Your browser is blocking local storage for this page (common when opening the file directly in Firefox), so login, favourites and posts won't be saved. Serve the folder from a local web server instead — see the README.</span>
    <button type="button" aria-label="Dismiss">&times;</button>
  `;
  banner.querySelector("button").addEventListener("click", () => banner.remove());
  document.body.prepend(banner);
}

/* ==========================================================================
   NAVIGATION — shared across every page (Event Handling + DOM Manipulation)
   ========================================================================== */
function initNav() {
  const toggle = $(".nav-toggle");
  const links  = $(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => links.classList.toggle("open"));
    $$(".nav-links a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
  }

  initAccountMenu();
}

/* ---------- Account dropdown (avatar click) ------------------------------ */
function initAccountMenu() {
  const trigger = $("#navAvatar");
  const wrap = $(".account-wrap");
  if (!trigger || !wrap) return;

  const user = Store.get("plantverse_user", null);
  $("#navAvatarInitial").textContent = user ? user.name.trim().charAt(0).toUpperCase() : "?";

  const panel = document.createElement("div");
  panel.className = "account-panel";
  panel.setAttribute("role", "menu");
  renderAccountPanel(panel, user);
  wrap.appendChild(panel);

  function open() {
    panel.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");
  }
  function close() {
    panel.classList.remove("open");
    trigger.setAttribute("aria-expanded", "false");
  }

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    panel.classList.contains("open") ? close() : open();
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
}

function renderAccountPanel(panel, user) {
  if (user) {
    const favCount = getFavorites().length;
    const joined = Store.get("plantverse_joined", null);
    panel.innerHTML = `
      <div class="account-head">
        <div class="account-avatar">${user.name.trim().charAt(0).toUpperCase()}</div>
        <div>
          <p class="account-name">${user.name}</p>
          <p class="account-email">${user.email}</p>
        </div>
      </div>
      <dl class="account-stats">
        <div><dt>Favourites</dt><dd>${favCount}</dd></div>
        <div><dt>Member since</dt><dd>${joined ? new Date(joined).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "Today"}</dd></div>
      </dl>
      <a class="account-link" href="plants.html?view=favorites">View favourite plants</a>
      <a class="account-link" href="community.html?view=mine">Your community posts</a>
      <button class="account-link account-logout" id="logoutBtn" type="button">Log out</button>
    `;
    if (!joined) Store.set("plantverse_joined", Date.now());
    $("#logoutBtn", panel).addEventListener("click", () => {
      localStorage.removeItem("plantverse_user");
      localStorage.removeItem("plantverse_joined");
      showToast("Logged out.");
      setTimeout(() => (window.location.href = "index.html"), 500);
    });
  } else {
    panel.innerHTML = `
      <div class="account-guest">
        <p>You're browsing as a guest.</p>
        <p class="account-sub">Log in to save favourites and post in the community.</p>
      </div>
      <a class="account-link account-login" href="index.html">Log in / Register</a>
    `;
  }
}

/* ==========================================================================
   AUTH PAGE — Form Validation + Event Handling + Local Storage
   ========================================================================== */
function initAuthPage() {
  const loginForm    = $("#loginForm");
  const registerForm = $("#registerForm");
  if (!loginForm && !registerForm) return;

  const showRegister = $("#showRegister");
  const showLogin    = $("#showLogin");
  const loginPanel   = $("#loginPanel");
  const registerPanel = $("#registerPanel");

  showRegister?.addEventListener("click", () => {
    loginPanel.classList.add("hidden");
    registerPanel.classList.remove("hidden");
  });
  showLogin?.addEventListener("click", () => {
    registerPanel.classList.add("hidden");
    loginPanel.classList.remove("hidden");
  });

  // Pre-fill "remember me" email from Local Storage
  const rememberedEmail = Store.get("plantverse_remember", null);
  if (rememberedEmail && loginForm) {
    loginForm.email.value = rememberedEmail;
    loginForm.remember.checked = true;
  }

  function markInvalid(field, message) {
    field.closest(".field").classList.add("invalid");
    $(".error-msg", field.closest(".field")).textContent = message;
  }
  function clearInvalid(field) {
    field.closest(".field").classList.remove("invalid");
  }

  function validateField(field) {
    field.classList.add("touched");
    if (field.validity.valid) {
      clearInvalid(field);
      return true;
    }
    let msg = "Please check this field.";
    if (field.validity.valueMissing) msg = "This field is required.";
    else if (field.validity.typeMismatch && field.type === "email") msg = "Enter a valid email address.";
    else if (field.validity.tooShort) msg = `Needs at least ${field.minLength} characters.`;
    else if (field.validity.patternMismatch) msg = field.dataset.patternHint || "Format looks wrong.";
    markInvalid(field, msg);
    return false;
  }

  // Live validation as the user types / blurs (Event Handling)
  // Scoped to inputs that live inside a .field wrapper — the "remember me"
  // checkbox lives in .remember-row instead and has no validity rules to check.
  [loginForm, registerForm].forEach(form => {
    if (!form) return;
    $$(".field input", form).forEach(input => {
      input.addEventListener("blur", () => validateField(input));
      input.addEventListener("input", () => { if (input.closest(".field").classList.contains("invalid")) validateField(input); });
    });
  });

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = $$("input[required]", loginForm);
    const valid = fields.map(validateField).every(Boolean);
    if (!valid) { showToast("Please fix the highlighted fields."); return; }

    if (loginForm.remember.checked) Store.set("plantverse_remember", loginForm.email.value);
    else localStorage.removeItem("plantverse_remember");

    const saved = Store.set("plantverse_user", { name: loginForm.email.value.split("@")[0], email: loginForm.email.value });
    showToast(saved ? "Welcome back! Redirecting\u2026" : "Logged in, but this browser is blocking storage \u2014 you'll appear as a guest on other pages.");
    setTimeout(() => (window.location.href = "home.html"), 900);
  });

  registerForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = $$("input[required]", registerForm);
    const valid = fields.map(validateField).every(Boolean);

    // Custom cross-field validation: passwords must match
    const pw = registerForm.password.value;
    const cpw = registerForm.confirmPassword.value;
    const confirmField = registerForm.confirmPassword;
    if (pw !== cpw) {
      markInvalid(confirmField, "Passwords do not match.");
      confirmField.classList.add("touched");
    }
    if (!valid || pw !== cpw) { showToast("Please fix the highlighted fields."); return; }

    const saved = Store.set("plantverse_user", { name: registerForm.fullname.value, email: registerForm.email.value });
    showToast(saved ? "Account created! Logging you in\u2026" : "Account created, but this browser is blocking storage \u2014 you'll appear as a guest on other pages.");
    setTimeout(() => (window.location.href = "home.html"), 900);
  });
}

/* ==========================================================================
   FAVORITES — used on home.html + plants.html (Local Storage + DOM)
   ========================================================================== */
function getFavorites() { return Store.get("plantverse_favs", []); }
function toggleFavorite(id) {
  const favs = getFavorites();
  const idx = favs.indexOf(id);
  if (idx > -1) favs.splice(idx, 1); else favs.push(id);
  Store.set("plantverse_favs", favs);
  return favs.includes(id);
}

function heartIcon() {
  return `<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.1 2.4 4.5 6 4.1c2-.2 3.7.8 6 3 2.3-2.2 4-3.2 6-3 3.6.4 5.6 4 4 7.6C19.5 16.4 12 21 12 21z"/></svg>`;
}

function renderPlantCard(plant) {
  const isFav = getFavorites().includes(plant.id);
  const el = document.createElement("article");
  el.className = "card plant-card fade-up";
  el.innerHTML = `
    <button class="fav-btn ${isFav ? "active" : ""}" data-fav="${plant.id}" aria-label="Toggle favorite for ${plant.name}">
      ${heartIcon()}
    </button>
    <div class="thumb">${plant.img
      ? `<img src="${plant.img}" alt="${plant.name} in a pot" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{innerHTML:plantSVG('${plant.color}')}).firstChild)">`
      : plantSVG(plant.color)}</div>
    <div class="body">
      <span class="chip" style="margin-bottom:.5rem;">${plant.tag}</span>
      <h3>${plant.name.toUpperCase()}</h3>
      <p>${plant.blurb}</p>
      <a class="view-link" href="care-guide.html?plant=${plant.id}">View Care Guide &rarr;</a>
    </div>`;
  el.querySelector(".fav-btn").addEventListener("click", (e) => {
    e.preventDefault();
    const active = toggleFavorite(plant.id);
    e.currentTarget.classList.toggle("active", active);
    showToast(active ? `${plant.name} added to favourites` : `${plant.name} removed from favourites`);
    document.dispatchEvent(new CustomEvent("favorites:changed"));
  });
  return el;
}

/* ==========================================================================
   HOME PAGE — Dynamic Content
   ========================================================================== */
function initHomePage() {
  const grid = $("#featuredGrid");
  if (!grid) return;
  PLANT_DATA.slice(0, 4).forEach(p => grid.appendChild(renderPlantCard(p)));
}

/* ==========================================================================
   PLANTS PAGE — Search filter, chips (Event Handling + DOM Manipulation)
   ========================================================================== */
function initPlantsPage() {
  const grid = $("#plantsGrid");
  if (!grid) return;

  const searchInput = $("#plantSearch");
  const chips = $$(".filter-chip");
  const emptyState = $("#emptyState");
  const pageTitle = $("#plantsPageTitle");

  // Arriving from "View favourite plants" in the account menu pre-selects
  // the Favourites chip, so the link actually does what it says.
  const params = new URLSearchParams(window.location.search);
  let activeTag = params.get("view") === "favorites" ? "favorites" : "all";
  chips.forEach(c => c.classList.toggle("active", c.dataset.tag === activeTag));

  function draw() {
    const term = searchInput.value.trim().toLowerCase();
    const favs = getFavorites();
    const filtered = PLANT_DATA.filter(p => {
      const matchesTerm = p.name.toLowerCase().includes(term) || p.blurb.toLowerCase().includes(term);
      const matchesTag = activeTag === "all" ? true : activeTag === "favorites" ? favs.includes(p.id) : p.tag === activeTag;
      return matchesTerm && matchesTag;
    });
    grid.innerHTML = "";
    filtered.forEach(p => grid.appendChild(renderPlantCard(p)));
    emptyState.classList.toggle("show", filtered.length === 0);
    if (pageTitle) pageTitle.textContent = activeTag === "favorites" ? "MY FAVOURITE PLANTS" : "PLANTS";
    if (emptyState) {
      $("h3", emptyState).textContent = activeTag === "favorites" ? "No favourites yet" : "No plants found";
      $("p", emptyState).textContent = activeTag === "favorites"
        ? "Tap the heart on any plant to save it here."
        : "Try a different search term or filter.";
    }
  }

  searchInput.addEventListener("input", draw);
  document.addEventListener("favorites:changed", () => { if (activeTag === "favorites") draw(); });
  chips.forEach(chip => chip.addEventListener("click", () => {
    chips.forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    activeTag = chip.dataset.tag;
    draw();
  }));

  draw();
}

/* ==========================================================================
   CARE GUIDE PAGE — DOM Manipulation from query string, Canvas, Geolocation
   ========================================================================== */
function initCareGuidePage() {
  const root = $("#careRoot");
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("plant") || PLANT_DATA[0].id;
  const plant = PLANT_DATA.find(p => p.id === id) || PLANT_DATA[0];

  $("#careThumb").innerHTML = plant.img
    ? `<img src="${plant.img}" alt="${plant.name} in a pot" loading="lazy">`
    : plantSVG(plant.color);
  $("#careName").textContent = plant.name.toUpperCase();
  $("#careLatin").textContent = plant.latin;
  $("#careDesc").textContent = plant.desc;
  $("#statLight").textContent = plant.light;
  $("#statWater").textContent = plant.water;
  $("#statHumidity").textContent = plant.humidity;
  $("#statTemp").textContent = plant.temp;
  $("#statPet").textContent = plant.pet;
  document.title = `${plant.name} \u2014 Care Guide \u2014 PlantVerse`;

  // populate "more plants" strip
  const more = $("#morePlants");
  if (more) {
    PLANT_DATA.filter(p => p.id !== plant.id).slice(0, 5).forEach(p => {
      const a = document.createElement("a");
      a.href = `care-guide.html?plant=${p.id}`;
      a.className = "card plant-card";
      const thumbContent = p.img ? `<img src="${p.img}" alt="${p.name} in a pot" loading="lazy">` : plantSVG(p.color);
      a.innerHTML = `<div class="thumb">${thumbContent}</div><div class="body"><h3>${p.name}</h3></div>`;
      more.appendChild(a);
    });
  }

  initGrowthCanvas(plant);
  initGeolocation();
}

/* ---------- Canvas: interactive growth simulation --------------------- */
function initGrowthCanvas(plant) {
  const canvas = $("#growthCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const slider = $("#growthSlider");
  const weekLabel = $("#growthWeekLabel");

  function draw(weeks) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // sky/soil background
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f4faef");
    grad.addColorStop(1, "#eaf3e4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c8b088";
    ctx.fillRect(0, h - 22, w, 22);

    const growth = Math.min(weeks / 12, 1);
    const stemHeight = 30 + growth * (h - 90);
    const baseX = w / 2, baseY = h - 22;

    // stem
    ctx.strokeStyle = plant.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX, baseY - stemHeight);
    ctx.stroke();

    // leaves — more pairs the more it has grown
    const leafPairs = Math.max(1, Math.round(growth * 6));
    for (let i = 0; i < leafPairs; i++) {
      const t = (i + 1) / (leafPairs + 0.4);
      const y = baseY - stemHeight * t;
      const size = 14 + growth * 22;
      ctx.fillStyle = plant.color;
      ctx.globalAlpha = 0.55 + 0.4 * (i / leafPairs);
      ctx.beginPath();
      ctx.ellipse(baseX - size, y, size, size * 0.55, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(baseX + size, y, size, size * 0.55, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    weekLabel.textContent = `Week ${weeks} \u2014 ${Math.round(growth * 100)}% mature`;
  }

  draw(Number(slider.value));
  slider.addEventListener("input", () => draw(Number(slider.value)));
}

/* ---------- Geolocation API -----------------------------------------------
   Demonstrates: getCurrentPosition (one-shot), watchPosition (continuous),
   clearWatch, coords.accuracy, and deriving useful content (climate zone,
   hemisphere-aware season, plant recommendations) from raw coordinates.
   ---------------------------------------------------------------------- */
function climateZone(lat) {
  const abs = Math.abs(lat);
  if (abs < 23.5) return "tropical";
  if (abs < 45) return "temperate";
  return "cold";
}

function hemisphereSeason(lat) {
  const month = new Date().getMonth(); // 0 = Jan
  const north = lat >= 0;
  // meteorological seasons, Northern hemisphere baseline
  const northSeasons = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
  const season = northSeasons[month];
  if (north) return season;
  const flip = { winter: "summer", summer: "winter", spring: "autumn", autumn: "spring" };
  return flip[season];
}

const ZONE_PLANT_IDS = {
  tropical: ["monstera", "peace-lily", "spring-of-turtles"],
  temperate: ["aglaonema", "pothos", "jade-plant"],
  cold: ["snake-plant", "aloe-vera", "jade-plant"],
};

const ZONE_COPY = {
  tropical: "You're near the tropics, so ambient humidity is naturally high — humidity-loving plants will thrive with minimal misting.",
  temperate: "You're in a temperate zone with real seasonal swings — expect to water more in summer and rotate plants toward windows as winter light drops.",
  cold: "You're at a higher latitude with cooler, drier air for parts of the year — lean on drought-tolerant plants and consider a grow light in winter.",
};

const SEASON_TIP = {
  spring: "growth is picking up — a good time to repot or start light fertilising.",
  summer: "plants are actively growing and drinking more — check soil moisture more often.",
  autumn: "growth naturally slows — start easing off both water and fertiliser.",
  winter: "most houseplants are semi-dormant — water sparingly and hold off on fertiliser.",
}

function renderGeoRecommendations(zone) {
  const container = $("#geoRecommend");
  if (!container) return;
  const ids = ZONE_PLANT_IDS[zone] || [];
  const plants = ids.map(id => PLANT_DATA.find(p => p.id === id)).filter(Boolean);
  const cardsHtml = plants.map(p => `
    <a class="geo-plant-card" href="care-guide.html?plant=${p.id}">
      <span class="geo-plant-thumb">${p.img ? `<img src="${p.img}" alt="${p.name}">` : plantSVG(p.color)}</span>
      <span>
        <span class="geo-plant-name">${p.name}</span>
        <span class="geo-plant-why" style="display:block;">Suited to a ${zone} climate</span>
      </span>
    </a>`).join("");
  container.innerHTML = `<p class="geo-recommend-title">Recommended for your climate</p><div class="geo-recommend" style="margin-top:0;">${cardsHtml}</div>`;
}

function renderGeoResult(coords, opts = {}) {
  const result = $("#geoResult");
  if (!result) return;
  const { latitude, longitude, accuracy } = coords;
  const zone = climateZone(latitude);
  const season = hemisphereSeason(latitude);
  const hemisphere = latitude >= 0 ? "Northern" : "Southern";

  result.innerHTML = `
    <p class="geo-line"><b>Location:</b> ${latitude.toFixed(3)}\u00b0, ${longitude.toFixed(3)}\u00b0 ${accuracy ? `(\u00b1${Math.round(accuracy)}m accuracy)` : ""}</p>
    <p class="geo-line"><b>Estimated climate zone:</b> ${zone[0].toUpperCase() + zone.slice(1)} \u2014 ${hemisphere} Hemisphere</p>
    <p class="geo-line"><b>Right now:</b> it's roughly ${season} where you are \u2014 ${SEASON_TIP[season]}</p>
    <p class="geo-line">${ZONE_COPY[zone]}</p>
    ${opts.live ? `<p class="geo-line" style="opacity:.85;">Updated ${new Date().toLocaleTimeString()} \u2014 tracking live.</p>` : ""}
  `;
  renderGeoRecommendations(zone);
  Store.set("plantverse_last_geo", { latitude, longitude, at: Date.now() });
}

function initGeolocation() {
  const btn = $("#geoBtn");
  const liveBtn = $("#geoLiveBtn");
  const result = $("#geoResult");
  if (!btn) return;

  let watchId = null;

  function handleError(err) {
    result.innerHTML = `<p class="geo-line geo-error">Couldn't get your location (${err.message}). You can still browse the general care tips above.</p>`;
  }

  btn.addEventListener("click", () => {
    if (!("geolocation" in navigator)) {
      result.innerHTML = `<p class="geo-line geo-error">Geolocation isn't supported in this browser.</p>`;
      return;
    }
    result.innerHTML = `<p class="geo-line">Locating you\u2026</p>`;
    navigator.geolocation.getCurrentPosition(
      (pos) => renderGeoResult(pos.coords),
      handleError,
      { enableHighAccuracy: false, timeout: 10000 }
    );
  });

  liveBtn?.addEventListener("click", () => {
    if (!("geolocation" in navigator)) {
      result.innerHTML = `<p class="geo-line geo-error">Geolocation isn't supported in this browser.</p>`;
      return;
    }
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
      liveBtn.classList.remove("active");
      liveBtn.innerHTML = "Track live location";
      showToast("Stopped live tracking.");
      return;
    }
    liveBtn.classList.add("active");
    liveBtn.innerHTML = `<span class="geo-live-dot"></span>Stop tracking`;
    result.innerHTML = `<p class="geo-line">Starting live tracking\u2026</p>`;
    watchId = navigator.geolocation.watchPosition(
      (pos) => renderGeoResult(pos.coords, { live: true }),
      (err) => { handleError(err); liveBtn.classList.remove("active"); liveBtn.innerHTML = "Track live location"; watchId = null; },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  });

  // Replay last known location on load, if any, so the panel isn't empty
  const last = Store.get("plantverse_last_geo", null);
  if (last) {
    renderGeoResult({ latitude: last.latitude, longitude: last.longitude, accuracy: null });
    const ago = Math.round((Date.now() - last.at) / 60000);
    const note = document.createElement("p");
    note.className = "geo-line";
    note.style.opacity = ".8";
    note.textContent = ago < 1 ? "(just now)" : `(last checked ${ago} minute${ago === 1 ? "" : "s"} ago \u2014 click \u201cUse my location\u201d to refresh)`;
    result.appendChild(note);
  }
}

/* ==========================================================================
   COMMUNITY PAGE — CRUD posts via Local Storage, Form Validation
   ========================================================================== */
const DEFAULT_POSTS = [
  { id: "p1", user: "User_1", text: "My Monstera just pushed out a new fenestrated leaf, so happy!", likes: 4 },
  { id: "p2", user: "User_2", text: "PSA: yellow leaves on a snake plant usually means overwatering, not underwatering.", likes: 7 },
  { id: "p3", user: "User_3", text: "Repotted my jade plant into terracotta today, hoping it roots well before winter.", likes: 2 },
];

function getPosts() { return Store.get("plantverse_posts", DEFAULT_POSTS); }
function savePosts(posts) { Store.set("plantverse_posts", posts); }
function getLikedSet() { return new Set(Store.get("plantverse_liked", [])); }
function saveLikedSet(set) { Store.set("plantverse_liked", [...set]); }

function initCommunityPage() {
  const feed = $("#postFeed");
  if (!feed) return;

  const form = $("#postForm");
  const liked = getLikedSet();
  const emptyState = $("#communityEmptyState");
  const banner = $("#communityFilterBanner");
  const pageTitle = $("#communityPageTitle");

  // Arriving from "Your community posts" in the account menu shows only
  // posts created in this browser session, so the link does what it says.
  const params = new URLSearchParams(window.location.search);
  const mineOnly = params.get("view") === "mine";
  if (banner) banner.style.display = mineOnly ? "flex" : "none";
  if (pageTitle) pageTitle.textContent = mineOnly ? "YOUR POSTS" : "PLANT COMMUNITY";

  function renderPosts() {
    const posts = getPosts();
    const visible = mineOnly ? posts.filter(p => p.mine) : posts;
    feed.innerHTML = "";
    visible.forEach(post => feed.appendChild(renderPostCard(post)));
    if (emptyState) {
      emptyState.classList.toggle("show", visible.length === 0);
      $("h3", emptyState).textContent = mineOnly ? "No posts yet" : "No posts to show";
      $("p", emptyState).textContent = mineOnly
        ? "You haven't posted anything yet — share your first update below."
        : "Be the first to post in the community.";
    }
  }

  function renderPostCard(post) {
    const el = document.createElement("article");
    el.className = "card post-card fade-up";
    const isLiked = liked.has(post.id);
    el.innerHTML = `
      <div class="pfp">${post.user.replace("User_", "U")}</div>
      <div class="post-body">
        <h3>${post.user}</h3>
        <div class="meta">Plant Community member</div>
        <p class="content">${post.text}</p>
        <div class="post-actions">
          <button class="like-btn ${isLiked ? "liked" : ""}" data-id="${post.id}">
            <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.1 2.4 4.5 6 4.1c2-.2 3.7.8 6 3 2.3-2.2 4-3.2 6-3 3.6.4 5.6 4 4 7.6C19.5 16.4 12 21 12 21z"/></svg>
            <span>${post.likes}</span>
          </button>
          ${post.mine ? `<button class="del-btn" data-del="${post.id}">Delete</button>` : ""}
        </div>
      </div>`;
    el.querySelector(".like-btn").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const posts = getPosts();
      const p = posts.find(x => x.id === post.id);
      if (liked.has(post.id)) {
        liked.delete(post.id); p.likes -= 1; btn.classList.remove("liked");
      } else {
        liked.add(post.id); p.likes += 1; btn.classList.add("liked");
      }
      saveLikedSet(liked);
      savePosts(posts);
      btn.querySelector("span").textContent = p.likes;
    });
    el.querySelector(".del-btn")?.addEventListener("click", () => {
      savePosts(getPosts().filter(x => x.id !== post.id));
      renderPosts();
      showToast("Post deleted.");
    });
    return el;
  }

  renderPosts();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const textField = form.postText;
    if (!textField.value.trim()) {
      textField.closest(".field").classList.add("invalid");
      $(".error-msg", textField.closest(".field")).textContent = "Write something before posting.";
      return;
    }
    textField.closest(".field").classList.remove("invalid");

    const user = Store.get("plantverse_user", null);
    const posts = getPosts();
    posts.unshift({
      id: "p" + Date.now(),
      user: user ? user.name : "You",
      text: textField.value.trim(),
      likes: 0,
      mine: true,
    });
    savePosts(posts);
    textField.value = "";
    renderPosts();
    showToast("Post published to the community!");
  });
}

/* ==========================================================================
   INIT — runs on every page
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  warnIfStorageBlocked();
  initNav();
  initAuthPage();
  initHomePage();
  initPlantsPage();
  initCareGuidePage();
  initCommunityPage();
});
