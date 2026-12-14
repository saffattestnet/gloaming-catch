// The Gloaming Catch — the painted lake. Everything is drawn with canvas
// paths each frame: gradient sky, layered hills, a dock, the angler, and a
// cutaway underwater world so the fish on your line is always visible.

export const W = 1280;
export const H = 800;
export const WATER_Y = 438;
export const DOCK_X = 268;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fixed scenery layouts (same lake every visit; only light changes).
const STARS = (() => { const r = mulberry(71); return Array.from({ length: 130 },
  () => ({ x: r() * W, y: r() * 330, s: 0.6 + r() * 1.7, p: r() * 6.28 })); })();
const PINES = (() => { const r = mulberry(97); return Array.from({ length: 46 },
  (_, i) => ({ x: i * 29 + r() * 16, h: 34 + r() * 58, w: 13 + r() * 12 })); })();
const WEEDS = (() => { const r = mulberry(131); return Array.from({ length: 34 },
  () => ({ x: 330 + r() * 920, h: 46 + r() * 130, lean: r() * 6.28, blades: 3 + (r() * 3 | 0) })); })();
const ROCKS = (() => { const r = mulberry(53); return Array.from({ length: 16 },
  () => ({ x: 320 + r() * 930, w: 30 + r() * 90, h: 12 + r() * 30 })); })();
const FLIES = (() => { const r = mulberry(211); return Array.from({ length: 26 },
  () => ({ x: 60 + r() * 1140, y: 300 + r() * 150, p: r() * 6.28, s: 0.5 + r() })); })();

function ridge(ctx, baseY, amp, seed, colour) {
  const r = mulberry(seed);
  const pts = [];
  for (let x = -40; x <= W + 40; x += 80) pts.push([x, baseY - r() * amp]);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-40, WATER_Y + 4);
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.lineTo(x, y);
    else {
      const [px, py] = pts[i - 1];
      ctx.quadraticCurveTo(px + 40, py, x, y);
    }
  });
  ctx.lineTo(W + 40, WATER_Y + 4);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h, w, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - 2, baseY - h * 0.22, 4, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const y = baseY - h * (0.18 + i * 0.27);
    const half = w * (1 - i * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(x, y - h * 0.42);
    ctx.lineTo(x + half, y);
    ctx.closePath();
    ctx.fill();
  }
}

// One fish, drawn facing +x, centred on (0,0). `len` is nose-to-tail pixels.
export function drawFish(ctx, species, len, wiggle, alpha = 1, shiny = false) {
  const h = len * 0.34;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(wiggle) * 0.06);
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const wag = Math.sin(wiggle * 2.2) * len * 0.07;
  ctx.moveTo(-len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.58, -h * 0.62 + wag, -len * 0.62, -h * 0.78 + wag);
  ctx.quadraticCurveTo(-len * 0.5, wag * 0.4, -len * 0.62, h * 0.78 + wag);
  ctx.quadraticCurveTo(-len * 0.58, h * 0.62 + wag, -len * 0.36, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, shiny ? "#ffe066" : species.body);
  grad.addColorStop(0.55, shiny ? "#fff3b0" : species.stripe);
  grad.addColorStop(1, shiny ? "#fffbe0" : species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.08, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.34, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.34, -len * 0.08, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();
  // stripes
  ctx.strokeStyle = species.fin;
  ctx.globalAlpha = alpha * 0.55;
  ctx.lineWidth = Math.max(2, len * 0.035);
  for (let i = 0; i < 3; i++) {
    const x = len * (0.16 - i * 0.17);
    ctx.beginPath();
    ctx.moveTo(x, -h * 0.42);
    ctx.quadraticCurveTo(x - len * 0.05, 0, x, h * 0.42);
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  // dorsal + side fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -h * 0.46);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.95, -len * 0.26, -h * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, h * 0.12);
  ctx.quadraticCurveTo(-len * 0.02, h * 0.62, -len * 0.16, h * 0.2);
  ctx.closePath(); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = "rgba(20,24,48,.45)";
  ctx.lineWidth = Math.max(1.6, len * 0.022);
  ctx.beginPath();
  ctx.moveTo(len * 0.3, -h * 0.36);
  ctx.quadraticCurveTo(len * 0.2, 0, len * 0.3, h * 0.36);
  ctx.stroke();
  ctx.fillStyle = "#141a33";
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(2.4, len * 0.045), 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.18, Math.max(1, len * 0.018), 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(20,24,48,.6)";
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.06, len * 0.05, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawDockAndAngler(ctx, g, t) {
  // shore + dock planks
  ctx.fillStyle = "#241d3d";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 6);
  ctx.quadraticCurveTo(150, WATER_Y - 26, 330, WATER_Y + 2);
  ctx.quadraticCurveTo(300, WATER_Y + 64, 190, WATER_Y + 92);
  ctx.quadraticCurveTo(80, WATER_Y + 118, 0, WATER_Y + 104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(28, WATER_Y - 16, 300, 13);
  ctx.fillStyle = "#6e4f3a";
  for (let x = 34; x < 322; x += 36) ctx.fillRect(x, WATER_Y - 16, 30, 5);
  ctx.fillStyle = "#43301f";
  [52, 168, 300].forEach((x) => ctx.fillRect(x, WATER_Y - 4, 12, 92));
  // lantern on a post — the gloaming light
  const flicker = 0.85 + Math.sin(t * 7) * 0.08 + Math.sin(t * 13.7) * 0.05;
  const glow = ctx.createRadialGradient(66, WATER_Y - 92, 4, 66, WATER_Y - 92, 130);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * flicker})`);
  glow.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-70, WATER_Y - 230, 280, 280);
  ctx.strokeStyle = "#2c2138"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(66, WATER_Y - 14); ctx.lineTo(66, WATER_Y - 108); ctx.stroke();
  ctx.fillStyle = "#ffcf7d";
  ctx.beginPath(); ctx.arc(66, WATER_Y - 92, 11, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#2c2138"; ctx.lineWidth = 3;
  ctx.strokeRect(53, WATER_Y - 108, 26, 32);
  // tackle box + creel
  ctx.fillStyle = "#7d4a2d"; ctx.fillRect(112, WATER_Y - 44, 54, 28);
  ctx.fillStyle = "#96603a"; ctx.fillRect(112, WATER_Y - 44, 54, 9);
  ctx.fillStyle = "#c9a86a";
  ctx.beginPath();
  ctx.moveTo(196, WATER_Y - 16); ctx.lineTo(204, WATER_Y - 46);
  ctx.lineTo(240, WATER_Y - 46); ctx.lineTo(248, WATER_Y - 16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#8a6c3c"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(222, WATER_Y - 46, 17, Math.PI, 0); ctx.stroke();

  // the angler, rod angle follows the aim / the fight
  const ax = DOCK_X, ay = WATER_Y - 16;
  const lean = g.mode === "reeling" ? -0.14 - g.tension / 900 : 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean);
  ctx.strokeStyle = "#1d1836"; ctx.lineCap = "round";
  ctx.lineWidth = 13; // legs
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-14, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(16, -2); ctx.stroke();
  ctx.lineWidth = 19; // coat
  ctx.strokeStyle = "#33406e";
  ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(-2, -50); ctx.stroke();
  ctx.fillStyle = "#f0c8a0"; // head
  ctx.beginPath(); ctx.arc(3, -122, 14, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8a4a2d"; // hat
  ctx.beginPath(); ctx.ellipse(3, -132, 24, 6, -0.08, 0, 6.29); ctx.fill();
  ctx.fillRect(-9, -148, 25, 17);
  ctx.fillStyle = "#e88a4e"; // scarf
  ctx.fillRect(-8, -112, 22, 9);
  ctx.restore();

  // rod: from hands to tip, bending under tension
  const hand = { x: ax + 22, y: ay - 92 };
  const bend = g.mode === "reeling" ? g.tension * 0.55 : g.charging ? g.power * 0.35 : 6;
  const tipAngle = -(g.rodAngle * Math.PI) / 180;
  const tip = {
    x: hand.x + Math.cos(tipAngle) * 215,
    y: hand.y + Math.sin(tipAngle) * 215 + bend * 0.55,
  };
  ctx.strokeStyle = "#1d1836"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax + 2, ay - 100); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = "#7d5a34"; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 16);
  ctx.quadraticCurveTo(hand.x + 90, hand.y - 78 + bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,210,.85)"; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 16);
  ctx.quadraticCurveTo(hand.x + 90, hand.y - 78 + bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  return tip;
}

export function drawScene(ctx, g, t) {
  const spot = g.spotDef;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  spot.sky.forEach((c, i) => sky.addColorStop(i / (spot.sky.length - 1), c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // stars fade in away from the horizon
  STARS.forEach((s) => {
    const a = Math.max(0, 0.9 - s.y / 340) * (0.55 + 0.45 * Math.sin(t * 1.6 + s.p));
    ctx.fillStyle = `rgba(255,250,230,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.29); ctx.fill();
  });
  // sun / moon and its halo
  const sunX = 845;
  const halo = ctx.createRadialGradient(sunX, spot.sunY, 8, sunX, spot.sunY, 210);
  halo.addColorStop(0, "rgba(255,214,140,.5)");
  halo.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 220, spot.sunY - 220, 440, 440);
  ctx.fillStyle = spot.sun;
  ctx.beginPath(); ctx.arc(sunX, spot.sunY, g.spot === 2 ? 34 : 46, 0, 6.29); ctx.fill();
  if (g.spot === 2) { // moon craters
    ctx.fillStyle = "rgba(160,170,210,.5)";
    [[-12, -6, 8], [10, 10, 6], [14, -14, 5]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(sunX + dx, spot.sunY + dy, r, 0, 6.29); ctx.fill();
    });
  }
  // clouds drifting
  ctx.fillStyle = "rgba(255,220,190,.16)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 310 + t * (4 + i)) % (W + 320)) - 160;
    const cy = 70 + i * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110, 17, 0, 0, 6.29);
    ctx.ellipse(cx + 60, cy + 8, 80, 13, 0, 0, 6.29);
    ctx.fill();
  }
  ridge(ctx, WATER_Y - 96, 120, 17, spot.hillsFar);
  ridge(ctx, WATER_Y - 34, 74, 29, spot.hills);
  PINES.forEach((p) => pine(ctx, p.x, WATER_Y + 2, p.h, p.w, "rgba(18,20,48,.9)"));

  // water body (cutaway)
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  spot.water.forEach((c, i) => water.addColorStop(i / (spot.water.length - 1), c));
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light rays under the surface
  ctx.fillStyle = "rgba(255,220,160,.07)";
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 52, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  // sun glitter path
  ctx.fillStyle = "rgba(255,217,122,.28)";
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 8 + i * 7;
    const wdt = 26 + i * 5 + Math.sin(t * 3 + i * 1.7) * 16;
    ctx.fillRect(845 - wdt / 2 + Math.sin(t * 2 + i) * 10, y, wdt, 3);
  }
  // lake bed, rocks, weeds
  ctx.fillStyle = "rgba(8,12,34,.55)";
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H - 26);
  for (let x = 0; x <= W; x += 90) ctx.lineTo(x, H - 22 - Math.sin(x * 0.011) * 14);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ROCKS.forEach((r) => {
    ctx.fillStyle = "rgba(40,48,86,.9)";
    ctx.beginPath(); ctx.ellipse(r.x, H - 16, r.w / 2, r.h, 0, Math.PI, 0); ctx.fill();
  });
  WEEDS.forEach((wd) => {
    ctx.strokeStyle = "rgba(64,160,120,.55)";
    ctx.lineWidth = 3.4; ctx.lineCap = "round";
    for (let b = 0; b < wd.blades; b++) {
      const sway = Math.sin(t * 1.1 + wd.lean + b) * 12;
      ctx.beginPath();
      ctx.moveTo(wd.x + b * 7 - 10, H - 14);
      ctx.quadraticCurveTo(wd.x + b * 7 - 10 + sway * 0.4, H - 14 - wd.h * 0.6,
        wd.x + b * 7 - 10 + sway, H - 14 - wd.h);
      ctx.stroke();
    }
  });
  // ambient fish drifting in the cutaway
  g.ambient.forEach((f) => {
    ctx.save();
    ctx.translate(f.x, f.y + Math.sin(t * 1.3 + f.p) * 6);
    if (f.dir < 0) ctx.scale(-1, 1);
    drawFish(ctx, f.species, f.len, t * 3 + f.p, 0.5);
    ctx.restore();
  });
  // bubbles
  ctx.fillStyle = "rgba(220,245,255,.5)";
  g.bubbles.forEach((b) => {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill();
  });

  const tip = drawDockAndAngler(ctx, g, t);
  g.rodTip = tip;

  // cast aim arc while aiming / charging
  if (g.mode === "aim" || g.mode === "charging") {
    const power = g.mode === "charging" ? g.power : 46;
    const target = g.castTarget(power);
    ctx.strokeStyle = "rgba(255,240,210,.55)";
    ctx.setLineDash([3, 9]); ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = tip.x + (target.x - tip.x) * u;
      const y = tip.y + (target.y - tip.y) * u - Math.sin(u * Math.PI) * (90 + power * 1.5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,217,122,.9)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(target.x, WATER_Y + 4, 30, 8, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "#ffd97a";
    ctx.font = "700 15px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(target.zone, target.x, WATER_Y + 34);
  }

  // the line itself
  const anchor = g.lineAnchor();
  if (anchor) {
    const sag = g.mode === "reeling" ? 6 : 42;
    ctx.strokeStyle = "rgba(255,248,230,.92)"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + anchor.x) / 2, Math.max(tip.y, anchor.y) + sag, anchor.x, anchor.y);
    ctx.stroke();
  }
  // bobber
  if (g.bobber.visible) {
    const dip = g.mode === "bite" ? 9 : Math.sin(t * 2.4) * 3;
    const { x } = g.bobber;
    const y = g.mode === "flying" ? g.bobber.y : WATER_Y + dip;
    ctx.fillStyle = "#e84e4e";
    ctx.beginPath(); ctx.arc(x, y - 4, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff6e6";
    ctx.beginPath(); ctx.arc(x, y - 4, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#ffd97a";
    ctx.fillRect(x - 1.6, y - 26, 3.2, 13);
    ctx.beginPath(); ctx.arc(x, y - 28, 4.4, 0, 6.29); ctx.fill();
    if (g.mode === "bite") {
      ctx.fillStyle = "#ffe066";
      ctx.font = "900 52px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("!", x, y - 52 + Math.sin(t * 14) * 4);
    }
  }
  // ripples
  g.ripples.forEach((r) => {
    ctx.strokeStyle = `rgba(230,248,255,${(0.55 * (1 - r.age / r.life)).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, WATER_Y + 5, r.age * 46, r.age * 11, 0, 0, 6.29); ctx.stroke();
  });
  // the hooked fish, fighting in the cutaway (leaping when it surges)
  if (g.hooked) {
    const f = g.hooked;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(-1, 1); // faces the dock
    ctx.rotate(f.leap > 0 ? -0.5 : Math.sin(t * 6) * 0.12);
    drawFish(ctx, f.species, f.len, t * 9, 1, f.shiny);
    ctx.restore();
    if (f.shiny) {
      ctx.fillStyle = "#ffe066"; ctx.font = "20px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("✨", f.x, f.y - f.len * 0.42);
    }
  }
  // surface line + sparkle
  ctx.strokeStyle = "rgba(220,245,255,.75)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.02 + t * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // fireflies over the shore
  FLIES.forEach((f) => {
    const x = f.x + Math.sin(t * 0.5 * f.s + f.p) * 26;
    const y = f.y + Math.cos(t * 0.7 * f.s + f.p) * 14;
    const a = 0.25 + 0.65 * Math.max(0, Math.sin(t * 1.8 + f.p * 3));
    ctx.fillStyle = `rgba(255,230,140,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.29); ctx.fill();
  });
  // splash particles
  g.particles.forEach((p) => {
    ctx.fillStyle = `rgba(230,248,255,${Math.max(0, 1 - p.age / p.life).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  });
  // power meter while charging
  if (g.mode === "charging") meter(ctx, 430, 706, 420, g.power / 100,
    ["#8fe3a8", "#ffd97a", "#ff8a5e"], "CAST POWER — release to throw");
  // tension meter while reeling
  if (g.mode === "reeling" && g.hooked) {
    const cap = g.tensionCap;
    meter(ctx, 430, 690, 420, Math.min(1, g.tension / cap),
      ["#8fe3a8", "#ffd97a", "#ff5e5e"],
      `LINE TENSION ${Math.round(g.tension)} / ${cap} — hold Space to reel, let go to ease`);
    // distance + stamina bars
    bar(ctx, 430, 736, 420, 1 - g.distance / g.maxDistance, "#8fd0ff",
      `Reeling in… ${Math.max(0, g.distance).toFixed(1)} m to the dock`);
    if (g.surge > 0) {
      ctx.fillStyle = "#ffe066";
      ctx.font = "900 30px Georgia, serif"; ctx.textAlign = "center";
      const arrow = g.surgeDir > 0 ? "▶ brace with D / →" : "◀ brace with A / ←";
      ctx.fillText(`💨 It surges ${g.surgeDir > 0 ? "right" : "left"} — ${arrow}`, W / 2 - 90, 574);
    }
  }
}

function meter(ctx, x, y, w, frac, colours, label) {
  ctx.fillStyle = "rgba(13,15,40,.78)";
  roundRect(ctx, x - 14, y - 30, w + 28, 62, 14); ctx.fill();
  ctx.fillStyle = "#ffe9c4";
  ctx.font = "700 14.5px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y - 10);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  colours.forEach((c, i) => grad.addColorStop(i / (colours.length - 1), c));
  ctx.fillStyle = "rgba(255,255,255,.16)";
  roundRect(ctx, x, y, w, 17, 8); ctx.fill();
  ctx.fillStyle = grad;
  if (frac > 0.01) { roundRect(ctx, x, y, w * Math.min(1, frac), 17, 8); ctx.fill(); }
  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 17, 8); ctx.stroke();
}

function bar(ctx, x, y, w, frac, colour, label) {
  ctx.fillStyle = "rgba(13,15,40,.7)";
  roundRect(ctx, x - 14, y - 24, w + 28, 50, 12); ctx.fill();
  ctx.fillStyle = "#d9ecff";
  ctx.font = "700 13.5px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y - 7);
  ctx.fillStyle = "rgba(255,255,255,.16)";
  roundRect(ctx, x, y, w, 12, 6); ctx.fill();
  ctx.fillStyle = colour;
  if (frac > 0.01) { roundRect(ctx, x, y, w * Math.min(1, frac), 12, 6); ctx.fill(); }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
