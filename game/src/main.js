// The Gloaming Catch — cast at dusk, hook the bite, mind the tension.
// A complete fishing game: three spots, twelve invented species, an
// almanac to fill, a tackle shop, and a daily quota to beat before dark.

import { SPECIES, RARITY_WEIGHT, RARITY_ORDER, SPOTS, UPGRADES,
  quotaForDay, castsForDay } from "./data.js";
import { drawScene, W, H, WATER_Y } from "./art.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

let rng = Math.random;
function seedRng(seed) {
  let a = seed >>> 0;
  rng = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = (lo, hi) => lo + rng() * (hi - lo);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

const SAVE_KEY = "gloaming-catch-save-v1";
const g = {
  mode: "menu", // menu | aim | charging | flying | waiting | bite | reeling | caught | between
  day: 1, spot: 0, coins: 0, dayCoins: 0, quota: quotaForDay(1),
  castsLeft: 10, caught: 0, score: 0, bestKg: 0,
  upgrades: { rod: 0, line: 0, lure: 0, creel: 0 },
  almanac: {}, history: [],
  rodAngle: 44, power: 0, powerDir: 1, charging: false, holding: false,
  bobber: { visible: false, x: 0, y: WATER_Y },
  fly: null, castDepth: 1, biteIn: 0, biteWindow: 0, nibbleIn: 0,
  hooked: null, tension: 0, tensionCap: 100, distance: 0, maxDistance: 1,
  stamina: 1, surge: 0, surgeDir: 1, surgeIn: 3, braceDir: 0, reelTickIn: 0,
  ambient: [], bubbles: [], particles: [], ripples: [],
  panel: "log", paused: false, message: "", rodTip: { x: 470, y: 250 },
  lastCatch: null, dayWon: false,
};
Object.defineProperty(g, "spotDef", { get: () => SPOTS[g.spot] });
g.castTarget = (power) => {
  const metres = Math.max(8, Math.min(48,
    10 + power * 0.36 + (g.rodAngle - 44) * 0.14));
  const x = 400 + (metres / 48) * 790;
  const depth = x < 650 ? 0 : x < 930 ? 1 : 2;
  return { x, y: WATER_Y, metres, depth,
    zone: ["🌿 The Shallows", "🌊 Mid-Water", "🌌 The Deep"][depth] };
};
g.lineAnchor = () => {
  if (g.hooked && (g.mode === "reeling" || g.mode === "caught"))
    return { x: g.hooked.x - g.hooked.len * 0.42, y: g.hooked.y - 6 };
  if (g.bobber.visible) return { x: g.bobber.x, y: g.bobber.y - 8 };
  return null;
};

function save() {
  if (SHOT) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: g.day, spot: g.spot, coins: g.coins, score: g.score,
      caught: g.caught, bestKg: g.bestKg, upgrades: g.upgrades,
      almanac: g.almanac, history: g.history.slice(0, 30),
    }));
  } catch { /* private mode: the lake forgets, the game goes on */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    Object.assign(g, { day: s.day || 1, coins: s.coins || 0,
      score: s.score || 0, caught: s.caught || 0, bestKg: s.bestKg || 0 });
    g.upgrades = { ...g.upgrades, ...(s.upgrades || {}) };
    g.almanac = s.almanac || {};
    g.history = s.history || [];
    g.spot = Math.min(s.spot || 0, unlockedSpots() - 1);
    return true;
  } catch { return false; }
}
function unlockedSpots() {
  return SPOTS.filter((s) => g.day >= s.unlockDay).length;
}

function makeAmbient() {
  const pool = SPECIES.filter((s) => s.spots.includes(g.spot));
  g.ambient = Array.from({ length: 9 }, () => {
    const species = pick(pool);
    return { species, x: rand(380, 1220), y: WATER_Y + 70 + species.depth * 78 + rand(-24, 24),
      len: rand(46, 96), dir: rng() < 0.5 ? -1 : 1, speed: rand(9, 26), p: rand(0, 6.28) };
  });
}

function announce(text) { $("sr-status").textContent = text; }
function setPrompt(html) { $("prompt").innerHTML = html; }

function updateHud() {
  $("chip-day").textContent = `🌆 Day ${g.day}`;
  $("chip-spot").textContent = `📍 ${g.spotDef.name}`;
  $("chip-casts").textContent = `🎣 ${g.castsLeft} cast${g.castsLeft === 1 ? "" : "s"} left`;
  $("chip-coins").textContent = `🪙 ${g.coins}`;
  const quota = $("chip-quota");
  quota.textContent = `Quota ${g.dayCoins} / ${g.quota}${g.dayCoins >= g.quota ? " ✓" : ""}`;
  quota.classList.toggle("met", g.dayCoins >= g.quota);
  $("chip-caught").textContent = `🐟 ${g.caught} caught`;
  $("chip-score").textContent = `Score ${g.score}`;
  const btn = $("btn-action");
  btn.textContent = {
    menu: `▶ Start Day ${g.day}`, between: `▶ Start Day ${g.day}`,
    aim: "🎣 Hold to charge cast", charging: "💨 Release to throw!",
    flying: "…", waiting: "👀 Wait for the bite…", bite: "❗ HOOK IT!",
    reeling: "🎣 Hold to reel", caught: "🐟 Nice catch!",
  }[g.mode] || "🎣";
}

function speciesById(id) { return SPECIES.find((s) => s.id === id); }

function renderPanel() {
  document.querySelectorAll(".tab").forEach((el) =>
    el.classList.toggle("active", el.dataset.tab === g.panel));
  const body = $("tab-body");
  if (g.panel === "log") {
    const known = SPECIES.filter((s) => g.almanac[s.id]).length;
    const cards = SPECIES.map((s) => {
      const rec = g.almanac[s.id];
      if (!rec) return `<div class="species unknown"><div class="name">？？？</div>
        <div class="rarity r-${s.rarity}">${s.rarity}</div>
        <div class="meta">${["shallows", "mid-water", "the deep"][s.depth]} · not yet caught</div></div>`;
      return `<div class="species"><div class="name">${s.icon} ${s.name}</div>
        <div class="rarity r-${s.rarity}">${s.rarity}</div>
        <div class="meta">×${rec.count} · best ${rec.bestKg.toFixed(1)} kg</div></div>`;
    }).join("");
    const hist = g.history.slice(0, 6).map((h) =>
      `<li>${h.icon} ${h.name} · ${h.kg.toFixed(1)} kg${h.shiny ? " ✨" : ""}
       <span class="coins">+${h.value} 🪙</span></li>`).join("");
    body.innerHTML = `<h3>📖 Catch Log — ${known} / ${SPECIES.length} species</h3>
      <p class="sub">Cast farther for deeper, rarer fish. ✨ shiny fish pay ×5.</p>
      <div class="almanac">${cards}</div>
      ${hist ? `<ul class="history">${hist}</ul>` : `<p class="sub" style="margin-top:10px">Nothing in the creel yet tonight.</p>`}`;
  } else if (g.panel === "shop") {
    const items = UPGRADES.map((u, i) => {
      const level = g.upgrades[u.id];
      const maxed = level >= u.max;
      const price = maxed ? null : u.prices[level];
      const afford = !maxed && g.coins >= price;
      const pips = "●".repeat(level) + "○".repeat(u.max - level);
      return `<button type="button" class="shop-item" data-buy="${u.id}" ${afford ? "" : "disabled"}>
        <span class="icon">${u.icon}</span>
        <span class="grow"><span class="name">${u.name}</span> <span class="pips">${pips}</span>
        <br><span class="desc">${u.desc}</span></span>
        <span class="price">${maxed ? "MAX" : `${price} 🪙`}<br><small>[${i + 1}]</small></span></button>`;
    }).join("");
    body.innerHTML = `<h3>🛒 Tackle Shop — 🪙 ${g.coins}</h3>
      <p class="sub">Upgrades are permanent and carry to every spot.</p>${items}
      <p class="sub">Spots: ${SPOTS.map((s, i) =>
        `${i === g.spot ? "📍" : ""}${s.name}${g.day >= s.unlockDay ? "" : ` (day ${s.unlockDay})`}`).join(" · ")}
        — press <kbd>Tab</kbd> to move.</p>`;
    body.querySelectorAll("[data-buy]").forEach((el) =>
      el.addEventListener("click", () => buy(el.dataset.buy)));
  } else {
    body.innerHTML = `<h3>❓ How to Fish</h3>
      <ol>
        <li><b>Aim</b> with ←/→ (or the mouse). The dotted arc shows where the bobber lands — shallows, mid-water, or the deep.</li>
        <li><b>Hold</b> <kbd>Space</kbd> / mouse to charge power, <b>release</b> to throw.</li>
        <li>Wait… when the <b>!</b> pops, press <kbd>Space</kbd> fast to hook. Too early scares the fish.</li>
        <li><b>Hold</b> to reel, <b>let go</b> to ease line tension. If the bar fills, the line snaps!</li>
        <li>When it surges, <b>brace</b> with <kbd>A</kbd>/<kbd>D</kbd> in the surge direction.</li>
      </ol>
      <ul>
        <li>Beat the day's coin quota before your casts run out.</li>
        <li>Rarer fish live deeper and fight harder. Shiny ✨ fish pay ×5.</li>
        <li>New spots unlock on days 2 and 3. <kbd>S</kbd> shop · <kbd>L</kbd> log · <kbd>M</kbd> mute · <kbd>P</kbd> pause.</li>
      </ul>
      <button type="button" id="btn-reset" class="shop-item"><span class="icon">🌅</span>
        <span class="grow"><span class="name">Start over</span><br>
        <span class="desc">Forget this save and begin again on day 1.</span></span></button>`;
    $("btn-reset").addEventListener("click", () => {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
      location.search = "";
    });
  }
}

function showOverlay(html) {
  $("overlay-card").innerHTML = html;
  $("overlay").hidden = false;
}
function hideOverlay() { $("overlay").hidden = true; }

function showMenu() {
  g.mode = "menu";
  const known = SPECIES.filter((s) => g.almanac[s.id]).length;
  showOverlay(`<div class="big-fish">🎣</div>
    <h1>The Gloaming Catch</h1>
    <p class="tagline">One lake, one lantern, the last light of the day.</p>
    <p>Cast into the shallows, mid-water or the deep. Hook the bite the instant
    it pops, then reel against the surge without snapping your line. Fill the
    almanac (${known}/${SPECIES.length} species so far), upgrade your tackle,
    and beat each day's quota before your casts run out.</p>
    <div class="stats">
      <div class="stat"><b>Day ${g.day}</b><span>${g.spotDef.name}</span></div>
      <div class="stat"><b>${castsForDay(g.upgrades.creel)}</b><span>casts</span></div>
      <div class="stat"><b>${quotaForDay(g.day)} 🪙</b><span>quota</span></div>
      <div class="stat"><b>${g.coins} 🪙</b><span>in purse</span></div>
    </div>
    <button type="button" id="ov-start">▶ Start Day ${g.day}</button>
    <button type="button" id="ov-how" class="ghost">How to fish</button>`);
  $("ov-start").addEventListener("click", startDay);
  $("ov-how").addEventListener("click", () => { g.panel = "help"; renderPanel(); sfx.click(); });
  setPrompt("");
  updateHud();
}

function startDay() {
  hideOverlay();
  g.quota = quotaForDay(g.day);
  g.dayCoins = 0;
  g.castsLeft = castsForDay(g.upgrades.creel);
  g.hooked = null;
  g.bobber.visible = false;
  makeAmbient();
  toAim(`🌆 Day ${g.day} at ${g.spotDef.name} — ${g.spotDef.tagline}`);
  sfx.click();
}

function toAim(message) {
  g.mode = "aim";
  g.charging = false; g.holding = false; g.power = 0; g.powerDir = 1;
  g.hooked = null; g.bobber.visible = false; g.surge = 0;
  setPrompt(`${message || "Aim your cast"}<span class="small">←/→ or mouse to aim · hold Space / mouse to charge, release to throw · ${g.castsLeft} casts left</span>`);
  announce(message || "Aim your cast");
  updateHud();
}

function afterCast(message) {
  save();
  if (g.castsLeft <= 0) endDay();
  else toAim(message);
}

function endDay() {
  g.mode = "between";
  g.hooked = null; g.bobber.visible = false;
  g.dayWon = g.dayCoins >= g.quota;
  const bonus = g.dayWon ? 50 + g.day * 25 : 0;
  g.coins += bonus;
  const finishedDay = g.day;
  g.day += 1;
  const newSpot = SPOTS.find((s) => s.unlockDay === g.day);
  if (g.dayWon) sfx.dayWin(); else sfx.dayLose();
  showOverlay(`<div class="big-fish">${g.dayWon ? "🏆" : "🌙"}</div>
    <h2>${g.dayWon ? `Day ${finishedDay} quota beaten!` : `Day ${finishedDay} slips into dark`}</h2>
    <p>${g.dayWon
      ? `The creel is heavy and the lantern still lit. Bonus <b>+${bonus} 🪙</b>.`
      : `The quota was ${g.quota} 🪙 — the fish keep their secrets tonight. No bonus, but the lake always gives another evening.`}</p>
    ${newSpot ? `<p>🗺️ <b>New spot unlocked: ${newSpot.name}</b> — ${newSpot.tagline} Press Tab to move there.</p>` : ""}
    <div class="stats">
      <div class="stat"><b>${g.dayCoins} 🪙</b><span>earned</span></div>
      <div class="stat"><b>${g.caught}</b><span>fish all-time</span></div>
      <div class="stat"><b>${g.bestKg.toFixed(1)} kg</b><span>heaviest</span></div>
      <div class="stat"><b>${g.coins} 🪙</b><span>in purse</span></div>
    </div>
    <button type="button" id="ov-next">▶ Start Day ${g.day}</button>
    <button type="button" id="ov-shop" class="ghost">🛒 Tackle shop first</button>`);
  $("ov-next").addEventListener("click", startDay);
  $("ov-shop").addEventListener("click", () => {
    hideOverlay(); g.panel = "shop"; renderPanel(); updateHud();
    setPrompt(`Spend your coins, then start Day ${g.day}<span class="small">Press Enter or the green button when ready</span>`);
  });
  setPrompt("");
  save(); updateHud(); renderPanel();
}

function chooseSpecies(depth) {
  const pool = SPECIES.filter((s) => s.spots.includes(g.spot));
  let total = 0;
  const weights = pool.map((s) => {
    const depthFactor = s.depth === depth ? 3.4 : Math.abs(s.depth - depth) === 1 ? 1 : 0.32;
    const rarityIdx = RARITY_ORDER.indexOf(s.rarity);
    const lureFactor = 1 + g.upgrades.lure * 0.22 * rarityIdx;
    const w = RARITY_WEIGHT[s.rarity] * depthFactor * lureFactor;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function throwCast() {
  const target = g.castTarget(g.power);
  g.castsLeft -= 1;
  g.castDepth = target.depth;
  g.mode = "flying";
  g.charging = false;
  g.fly = { u: 0, fromX: g.rodTip.x, fromY: g.rodTip.y,
    toX: target.x, metres: target.metres, power: g.power };
  g.bobber = { visible: true, x: g.rodTip.x, y: g.rodTip.y };
  setPrompt(`💨 Away it goes — ${target.zone}<span class="small">${target.metres.toFixed(0)} m out · ${g.castsLeft} casts left after this</span>`);
  sfx.cast();
  updateHud();
}

function landBobber() {
  g.mode = "waiting";
  g.bobber.y = WATER_Y;
  g.ripples.push({ x: g.bobber.x, age: 0, life: 1.6 });
  splash(g.bobber.x, WATER_Y, 14);
  const lure = g.upgrades.lure;
  g.biteIn = rand(1.7, 5.2) * (1 - lure * 0.09);
  g.nibbleIn = rand(0.8, 1.6);
  setPrompt(`👀 The bobber settles…<span class="small">Wait for the ! — pressing early scares the fish</span>`);
  sfx.plop();
  updateHud();
}

function splash(x, y, n) {
  for (let i = 0; i < n; i++) {
    g.particles.push({ x: x + rand(-16, 16), y, vx: rand(-70, 70),
      vy: rand(-190, -60), r: rand(1.6, 3.6), age: 0, life: rand(0.4, 0.8) });
  }
}

function hookFish() {
  const species = chooseSpecies(g.castDepth);
  const [lo, hi] = species.kg;
  const kg = lo + (hi - lo) * Math.pow(rng(), 1.55);
  const shiny = rng() < 0.02 + g.upgrades.lure * 0.004;
  const sizeFrac = (kg - lo) / (hi - lo);
  g.hooked = { species, kg, shiny,
    len: 92 + sizeFrac * 130 + RARITY_ORDER.indexOf(species.rarity) * 16,
    x: g.bobber.x, y: WATER_Y + 84 + species.depth * 62, leap: 0 };
  g.mode = "reeling";
  g.bobber.visible = false;
  g.maxDistance = g.fly ? g.fly.metres : 30;
  g.distance = g.maxDistance;
  g.tension = 18;
  g.tensionCap = 100 + g.upgrades.line * 13;
  g.stamina = 1;
  g.surge = 0;
  g.surgeIn = rand(1.6, 2.8);
  g.holding = false;
  splash(g.hooked.x, WATER_Y, 22);
  setPrompt(`🎣 Hooked! Something ${species.strength >= 4 ? "heavy" : "lively"} is on…<span class="small">Hold Space / mouse to reel · release to ease tension · brace surges with A/D</span>`);
  announce("Hooked a fish. Hold to reel, release to ease tension.");
  sfx.hook(); sfx.splash();
  updateHud();
}

function catchFish() {
  const { species, kg, shiny } = g.hooked;
  const sizeFrac = (kg - species.kg[0]) / (species.kg[1] - species.kg[0]);
  const value = Math.round(species.base * (0.7 + sizeFrac * 1.05)
    * (shiny ? 5 : 1) * (1 + g.upgrades.creel * 0.1));
  g.coins += value;
  g.dayCoins += value;
  g.caught += 1;
  g.bestKg = Math.max(g.bestKg, kg);
  g.score += value * 10 + RARITY_ORDER.indexOf(species.rarity) * 250;
  const rec = g.almanac[species.id] || { count: 0, bestKg: 0 };
  rec.count += 1;
  rec.bestKg = Math.max(rec.bestKg, kg);
  g.almanac[species.id] = rec;
  const entry = { id: species.id, name: species.name, icon: species.icon, kg, value, shiny };
  g.history.unshift(entry);
  g.lastCatch = { ...entry, species, trophy: sizeFrac > 0.85 };
  g.mode = "caught";
  g.hooked.x = 392;
  g.hooked.y = WATER_Y - 66;
  g.hooked.leap = 1;
  splash(392, WATER_Y, 30);
  const rare = RARITY_ORDER.indexOf(species.rarity) >= 2;
  sfx.caught(rare);
  setTimeout(() => sfx.coin(), 420);
  showOverlay(`<div class="big-fish">${species.icon}</div>
    <h2>${shiny ? "✨ Shiny " : ""}${species.name}</h2>
    <p><span class="rarity r-${species.rarity}">${species.rarity}</span>
    ${g.lastCatch.trophy ? " · 🏆 trophy size!" : ""}<br><i>${species.blurb}</i></p>
    <div class="stats">
      <div class="stat"><b>${kg.toFixed(1)} kg</b><span>weight</span></div>
      <div class="stat"><b>+${value} 🪙</b><span>sold</span></div>
      <div class="stat"><b>${g.dayCoins}/${g.quota}</b><span>quota</span></div>
      <div class="stat"><b>${g.castsLeft}</b><span>casts left</span></div>
    </div>
    <button type="button" id="ov-keep">${g.castsLeft > 0 ? "🎣 Keep fishing" : "🌙 End the day"}</button>
    <button type="button" id="ov-shop2" class="ghost">🛒 Shop</button>`);
  $("ov-keep").addEventListener("click", () => {
    hideOverlay();
    afterCast(`🐟 ${species.name} in the creel (+${value} 🪙)`);
  });
  $("ov-shop2").addEventListener("click", () => {
    hideOverlay(); g.panel = "shop"; renderPanel();
    afterCast(`🐟 ${species.name} in the creel (+${value} 🪙)`);
  });
  announce(`Caught a ${species.name}, ${kg.toFixed(1)} kilograms, sold for ${value} coins.`);
  save(); updateHud(); renderPanel();
}

function loseFish(kind) {
  const name = g.hooked ? "the fish" : "it";
  g.hooked = null;
  g.bobber.visible = false;
  if (kind === "snap") {
    sfx.snap();
    afterCast(`💥 The line snapped — ${name} keeps the lure and the story`);
  } else if (kind === "escape") {
    sfx.escape();
    afterCast(`🌊 It shook free at the last moment…`);
  } else if (kind === "scared") {
    sfx.escape();
    afterCast(`😬 Too eager — the splash scared everything off`);
  } else {
    sfx.escape();
    afterCast(`👻 The bite faded before you struck`);
  }
  renderPanel();
}

function buy(id) {
  const u = UPGRADES.find((x) => x.id === id);
  const level = g.upgrades[id];
  if (!u || level >= u.max) return;
  const price = u.prices[level];
  if (g.coins < price) return;
  g.coins -= price;
  g.upgrades[id] += 1;
  sfx.buy();
  announce(`${u.name} upgraded to level ${g.upgrades[id]}.`);
  save(); updateHud(); renderPanel();
}

function cycleSpot() {
  if (!["aim", "menu", "between"].includes(g.mode)) return;
  const unlocked = unlockedSpots();
  g.spot = (g.spot + 1) % unlocked;
  makeAmbient();
  sfx.click();
  if (g.mode === "aim") toAim(`📍 ${g.spotDef.name} — ${g.spotDef.tagline}`);
  else if (g.mode === "menu") showMenu();
  save(); updateHud(); renderPanel();
}

// ---- input -------------------------------------------------------------
function press() {
  if (g.paused) return;
  if (g.mode === "aim") {
    g.mode = "charging";
    g.charging = true;
    g.power = 0; g.powerDir = 1;
    setPrompt(`💪 Charging…<span class="small">Release at the power you want — farther casts reach deeper, rarer fish</span>`);
    updateHud();
  } else if (g.mode === "waiting") {
    loseFish("scared");
  } else if (g.mode === "bite") {
    hookFish();
  } else if (g.mode === "reeling") {
    g.holding = true;
  }
}
function release() {
  if (g.mode === "charging") throwCast();
  else if (g.mode === "reeling") g.holding = false;
}

canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
window.addEventListener("pointerup", release);
canvas.addEventListener("pointermove", (e) => {
  if (g.mode !== "aim" && g.mode !== "charging") return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  g.rodAngle = Math.max(26, Math.min(64, 26 + x * 46));
});
const actionBtn = $("btn-action");
actionBtn.addEventListener("pointerdown", (e) => {
  if (g.mode === "menu" || g.mode === "between") { startDay(); return; }
  e.preventDefault(); press();
});
actionBtn.addEventListener("pointerup", release);

$("btn-shop").addEventListener("click", () => { g.panel = "shop"; renderPanel(); sfx.click(); });
$("btn-log").addEventListener("click", () => { g.panel = "log"; renderPanel(); sfx.click(); });
$("btn-spot").addEventListener("click", cycleSpot);
$("btn-mute").addEventListener("click", toggleMute);
document.querySelectorAll(".tab").forEach((el) =>
  el.addEventListener("click", () => { g.panel = el.dataset.tab; renderPanel(); sfx.click(); }));

function toggleMute() {
  setMuted(!isMuted());
  $("btn-mute").textContent = isMuted() ? "🔇" : "🔊";
}

const keys = new Set();
window.addEventListener("keydown", (e) => {
  if (e.repeat) { if (e.code === "Space") e.preventDefault(); return; }
  keys.add(e.code);
  if (e.code === "Space") { e.preventDefault(); press(); }
  else if (e.code === "Enter") {
    const primary = document.querySelector("#overlay:not([hidden]) button");
    if (primary) primary.click();
    else if (g.mode === "between" || g.mode === "menu") startDay();
  } else if (e.code === "Tab") { e.preventDefault(); cycleSpot(); }
  else if (e.code === "KeyS") { g.panel = "shop"; renderPanel(); }
  else if (e.code === "KeyL") { g.panel = "log"; renderPanel(); }
  else if (e.code === "KeyH") { g.panel = "help"; renderPanel(); }
  else if (e.code === "KeyM") toggleMute();
  else if (e.code === "KeyP") {
    g.paused = !g.paused;
    setPrompt(g.paused ? "⏸ Paused<span class=\"small\">Press P to resume</span>" : "");
    if (!g.paused && g.mode === "aim") toAim();
  } else if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code) && g.panel === "shop") {
    buy(UPGRADES[Number(e.code.slice(-1)) - 1].id);
  }
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "Space") release();
});

// ---- simulation --------------------------------------------------------
function update(dt, t) {
  // ambient life always drifts
  g.ambient.forEach((f) => {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1260) { f.x = 1260; f.dir = -1; }
    if (f.x < 350) { f.x = 350; f.dir = 1; }
  });
  if (rng() < dt * 2.2) g.bubbles.push({ x: rand(380, 1240), y: H - 30, r: rand(1.4, 3.4) });
  g.bubbles = g.bubbles.filter((b) => (b.y -= 26 * dt) > WATER_Y + 8);
  g.particles = g.particles.filter((p) => {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.age < p.life;
  });
  g.ripples = g.ripples.filter((r) => (r.age += dt) < r.life);
  if (g.paused || SHOT) return;

  if (g.mode === "aim" || g.mode === "charging") {
    if (keys.has("ArrowLeft") || keys.has("KeyA")) g.rodAngle = Math.max(26, g.rodAngle - 34 * dt);
    if (keys.has("ArrowRight") || keys.has("KeyD")) g.rodAngle = Math.min(64, g.rodAngle + 34 * dt);
    if (keys.has("ArrowUp")) g.rodAngle = Math.min(64, g.rodAngle + 34 * dt);
    if (keys.has("ArrowDown")) g.rodAngle = Math.max(26, g.rodAngle - 34 * dt);
  }
  if (g.mode === "charging") {
    g.power += g.powerDir * 92 * dt;
    if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.mode === "flying") {
    g.fly.u += dt / 0.95;
    const u = Math.min(1, g.fly.u);
    g.bobber.x = g.fly.fromX + (g.fly.toX - g.fly.fromX) * u;
    g.bobber.y = g.fly.fromY + (WATER_Y - g.fly.fromY) * u
      - Math.sin(u * Math.PI) * (90 + g.fly.power * 1.5);
    if (u >= 1) landBobber();
  } else if (g.mode === "waiting") {
    g.biteIn -= dt;
    g.nibbleIn -= dt;
    if (g.nibbleIn <= 0 && g.biteIn > 0.7) {
      g.nibbleIn = rand(0.9, 1.8);
      g.ripples.push({ x: g.bobber.x + rand(-24, 24), age: 0, life: 1.1 });
      sfx.nibble();
    }
    if (g.biteIn <= 0) {
      g.mode = "bite";
      g.biteWindow = 0.85 + g.upgrades.lure * 0.13;
      splash(g.bobber.x, WATER_Y, 10);
      setPrompt(`❗ <b>BITE!</b><span class="small">Press Space / click NOW to hook it!</span>`);
      announce("Bite! Press space now to hook.");
      sfx.bite();
      updateHud();
    }
  } else if (g.mode === "bite") {
    g.biteWindow -= dt;
    if (g.biteWindow <= 0) loseFish("missed");
  } else if (g.mode === "reeling" && g.hooked) {
    const f = g.hooked;
    const strength = f.species.strength * (0.8 + f.kg / f.species.kg[1] * 0.55);
    g.braceDir = (keys.has("KeyD") || keys.has("ArrowRight")) ? 1
      : (keys.has("KeyA") || keys.has("ArrowLeft")) ? -1 : 0;
    g.surgeIn -= dt;
    if (g.surge > 0) g.surge -= dt;
    else if (g.surgeIn <= 0) {
      g.surge = rand(0.8, 1.25);
      g.surgeDir = rng() < 0.5 ? -1 : 1;
      g.surgeIn = rand(2.1, 3.6) * (1.25 - g.stamina * 0.45);
      f.leap = rng() < 0.45 ? 0.55 : 0;
      splash(f.x, WATER_Y, 16);
      sfx.splash();
    }
    const braced = g.surge > 0 && g.braceDir === g.surgeDir;
    if (g.holding) {
      const reelSpeed = (4.1 + g.upgrades.rod * 0.7) * (1.42 - g.stamina * 0.55);
      g.distance -= reelSpeed * dt;
      let rise = 9 + strength * 3.2 - g.upgrades.rod * 1.1;
      if (g.surge > 0) rise += braced ? strength * 1.6 : strength * 6.2;
      g.tension += rise * dt;
      g.stamina = Math.max(0.12, g.stamina - dt * (0.06 + g.upgrades.rod * 0.013));
      g.reelTickIn -= dt;
      if (g.reelTickIn <= 0) { g.reelTickIn = 0.09; sfx.reelTick(); }
    } else {
      g.tension -= (braced ? 46 : 35) * dt;
      g.distance += (g.surge > 0 && !braced ? 1.5 : 0.5) * strength * 0.42 * dt;
      g.stamina = Math.min(1, g.stamina + dt * 0.02);
    }
    g.tension = Math.max(0, g.tension);
    if (f.leap > 0) f.leap -= dt;
    const frac = Math.max(0, Math.min(1, g.distance / g.maxDistance));
    f.x = 405 + frac * 760;
    f.y = f.leap > 0
      ? WATER_Y - 40 - Math.sin((0.55 - f.leap) / 0.55 * Math.PI) * 46
      : WATER_Y + 84 + f.species.depth * 62 + Math.sin(t * 2.6) * 13;
    if (rng() < dt * (g.surge > 0 ? 9 : 2.5)) splash(f.x, WATER_Y, 5);
    if (g.tension >= g.tensionCap) { loseFish("snap"); return; }
    if (g.distance <= 0.4) { catchFish(); return; }
    if (g.distance > g.maxDistance + 15) { loseFish("escape"); return; }
  }
}

// ---- screenshot showcases (?shot=…) ------------------------------------
function showcase(kind) {
  seedRng(20261214);
  g.day = kind === "night" ? 3 : 2;
  g.spot = kind === "night" ? 2 : 0;
  g.coins = 186; g.dayCoins = 214; g.quota = quotaForDay(g.day);
  g.castsLeft = 6; g.caught = 17; g.score = 8420; g.bestKg = 6.4;
  g.upgrades = { rod: 2, line: 2, lure: 1, creel: 1 };
  g.almanac = {
    duskminnow: { count: 5, bestKg: 0.5 }, reedperch: { count: 4, bestKg: 1.2 },
    copperdace: { count: 3, bestKg: 1.6 }, moonbleak: { count: 2, bestKg: 1.9 },
    embertrout: { count: 2, bestKg: 3.1 }, lanternkoi: { count: 1, bestKg: 3.8 },
  };
  g.history = [
    { id: "lanternkoi", name: "Lantern Koi", icon: "🏮", kg: 3.8, value: 118, shiny: false },
    { id: "embertrout", name: "Ember Trout", icon: "🔥", kg: 3.1, value: 52, shiny: false },
    { id: "moonbleak", name: "Moon Bleak", icon: "🌙", kg: 1.9, value: 37, shiny: true },
  ];
  makeAmbient();
  hideOverlay();
  if (kind === "shop") {
    g.mode = "waiting";
    g.panel = "shop";
    g.bobber = { visible: true, x: 905, y: WATER_Y };
    g.ripples.push({ x: 905, age: 0.5, life: 1.6 });
    setPrompt(`👀 The bobber settles in Mid-Water…<span class="small">Spend coins between casts — upgrades are permanent</span>`);
  } else if (kind === "catch") {
    g.mode = "caught";
    g.panel = "log";
    const species = speciesById("aurorasalm");
    g.hooked = { species, kg: 7.6, shiny: false, len: 238, x: 430, y: WATER_Y - 92, leap: 1 };
    g.almanac.aurorasalm = { count: 1, bestKg: 7.6 };
    g.history.unshift({ id: "aurorasalm", name: "Aurora Salmon", icon: "🌌", kg: 7.6, value: 264, shiny: false });
    g.dayCoins = 478; g.caught = 18;
    showOverlay(`<div class="big-fish">🌌</div><h2>Aurora Salmon</h2>
      <p><span class="rarity r-epic">epic</span> · 🏆 trophy size!<br>
      <i>Wears the northern sky into the lake.</i></p>
      <div class="stats">
        <div class="stat"><b>7.6 kg</b><span>weight</span></div>
        <div class="stat"><b>+264 🪙</b><span>sold</span></div>
        <div class="stat"><b>${g.dayCoins}/${g.quota}</b><span>quota</span></div>
        <div class="stat"><b>${g.castsLeft}</b><span>casts left</span></div>
      </div>
      <button type="button">🎣 Keep fishing</button>
      <button type="button" class="ghost">🛒 Shop</button>`);
    setPrompt("");
  } else {
    g.mode = "reeling";
    g.panel = "log";
    const species = speciesById(kind === "night" ? "gloamingking" : "lanternkoi");
    g.hooked = { species, kg: kind === "night" ? 14.2 : 3.8, shiny: kind === "night",
      len: kind === "night" ? 272 : 216, x: 790, y: WATER_Y - 58, leap: 0.4 };
    g.maxDistance = 38; g.distance = 17.4;
    g.tensionCap = 126; g.tension = kind === "night" ? 94 : 72;
    g.surge = 0.9; g.surgeDir = 1;
    splash(790, WATER_Y, 18);
    setPrompt(kind === "night"
      ? `👑 Something golden is on the line…<span class="small">Hold to reel · release to ease · brace the surge with D</span>`
      : `🎣 Hooked! A Lantern Koi is fighting the light…<span class="small">Hold Space to reel · release to ease tension · brace surges with A/D</span>`);
  }
  updateHud(); renderPanel();
}

// ---- boot + loop ---------------------------------------------------------
if (SHOT) showcase(SHOT);
else {
  load();
  makeAmbient();
  showMenu();
  renderPanel();
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  drawScene(ctx, g, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless play-testing (harmless in normal play).
window.__gloaming = { g, startDay, press, release, hookFish, catchFish, buy,
  speciesById, setPower: (p) => { g.power = p; } };
