// The Gloaming Catch — species, spots and tackle. All names and fish are
// invented for this game; colours drive the canvas painter in art.js.

export const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary"];

// depth: 0 = shallows by the dock, 1 = mid-water, 2 = the far deep.
// strength: how hard it pulls while reeling (1 gentle … 5 a freight train).
export const SPECIES = [
  { id: "duskminnow", name: "Dusk Minnow", icon: "🐟", rarity: "common",
    depth: 0, spots: [0, 1, 2], kg: [0.1, 0.6], base: 6, strength: 1,
    body: "#9fc7d9", belly: "#e8f4f8", fin: "#5e93ad", stripe: "#cfe6ef",
    blurb: "Comes up silvering, all apology." },
  { id: "reedperch", name: "Reed Perch", icon: "🐠", rarity: "common",
    depth: 0, spots: [0, 1], kg: [0.3, 1.4], base: 10, strength: 1,
    body: "#7fae6d", belly: "#e6efc8", fin: "#4c7a3f", stripe: "#3f6634",
    blurb: "Striped like light through the reeds." },
  { id: "copperdace", name: "Copper Dace", icon: "🐟", rarity: "common",
    depth: 1, spots: [0, 1, 2], kg: [0.4, 1.8], base: 13, strength: 2,
    body: "#c98a4b", belly: "#f7e3c2", fin: "#9a5f2c", stripe: "#e8b877",
    blurb: "Worth its weight in small change." },
  { id: "moonbleak", name: "Moon Bleak", icon: "🌙", rarity: "uncommon",
    depth: 1, spots: [0, 2], kg: [0.5, 2.2], base: 22, strength: 2,
    body: "#b9c4e8", belly: "#f2f4ff", fin: "#7d8cc4", stripe: "#e3e9ff",
    blurb: "Only bites when the moon is up early." },
  { id: "embertrout", name: "Ember Trout", icon: "🔥", rarity: "uncommon",
    depth: 1, spots: [0, 1], kg: [0.8, 3.4], base: 30, strength: 3,
    body: "#d96f4e", belly: "#ffe3c2", fin: "#a8432a", stripe: "#ffb45e",
    blurb: "Fights like it remembers the sunset." },
  { id: "marshcat", name: "Marsh Catfish", icon: "🐱", rarity: "uncommon",
    depth: 0, spots: [1], kg: [1.2, 5.5], base: 34, strength: 3,
    body: "#6d7a5e", belly: "#d8dcbc", fin: "#47543c", stripe: "#98a483",
    blurb: "Whiskers first, questions later." },
  { id: "glasspike", name: "Glass Pike", icon: "🗡️", rarity: "rare",
    depth: 2, spots: [0, 2], kg: [1.5, 6.5], base: 55, strength: 4,
    body: "#8fd8d2", belly: "#e6fffc", fin: "#4fa8a2", stripe: "#c8fff8",
    blurb: "You see through it, briefly, to the deep." },
  { id: "velveteel", name: "Velvet Eel", icon: "🪱", rarity: "rare",
    depth: 2, spots: [1, 2], kg: [1.0, 4.8], base: 62, strength: 4,
    body: "#5e4a8a", belly: "#c9bce8", fin: "#3d2f63", stripe: "#9a83d6",
    blurb: "A ribbon that decided to be a fish." },
  { id: "lanternkoi", name: "Lantern Koi", icon: "🏮", rarity: "rare",
    depth: 1, spots: [0, 1, 2], kg: [0.9, 4.2], base: 70, strength: 3,
    body: "#f2f0e6", belly: "#ffffff", fin: "#e88a4e", stripe: "#f07f3c",
    blurb: "Carries its own small light home." },
  { id: "stormsturgeon", name: "Storm Sturgeon", icon: "⛈️", rarity: "epic",
    depth: 2, spots: [2], kg: [4, 14], base: 130, strength: 5,
    body: "#54677d", belly: "#c2d2e0", fin: "#33465c", stripe: "#8fb0cc",
    blurb: "Armoured, ancient, unimpressed by you." },
  { id: "aurorasalm", name: "Aurora Salmon", icon: "🌌", rarity: "epic",
    depth: 2, spots: [0, 2], kg: [2.5, 9], base: 150, strength: 5,
    body: "#4ec9a8", belly: "#ffe9f4", fin: "#c95e9a", stripe: "#8fe3ff",
    blurb: "Wears the northern sky into the lake." },
  { id: "gloamingking", name: "The Gloaming King", icon: "👑", rarity: "legendary",
    depth: 2, spots: [0, 1, 2], kg: [6, 20], base: 320, strength: 5,
    body: "#e8b84e", belly: "#fff3d0", fin: "#b07f24", stripe: "#8a4ec9",
    blurb: "One per lake. Tonight, perhaps, yours." },
];

// Relative bite weights by rarity before lure/depth adjustments.
export const RARITY_WEIGHT = {
  common: 100, uncommon: 46, rare: 18, epic: 6, legendary: 1.6,
};

export const SPOTS = [
  { id: "lake", name: "Mirror Lake", unlockDay: 1,
    tagline: "Still water, first stars, forgiving fish.",
    sky: ["#2b2a5e", "#7a4a7d", "#f08a4e", "#ffd9a0"],
    hills: "#3d3566", hillsFar: "#584a80", water: ["#3a6ea8", "#1d3a66", "#101f42"],
    sun: "#ffd97a", sunY: 392 },
  { id: "marsh", name: "Reed Marsh", unlockDay: 2,
    tagline: "Catfish country. Mind the reeds, mind the midges.",
    sky: ["#1f3a4a", "#3d6e6a", "#c9a86a", "#ffe9b8"],
    hills: "#2c4a3d", hillsFar: "#476b52", water: ["#3d8a7a", "#1f5049", "#0f2f33"],
    sun: "#fff0b8", sunY: 368 },
  { id: "pier", name: "Deepwater Pier", unlockDay: 3,
    tagline: "Night water over the old drop-off. Big shapes below.",
    sky: ["#0b1030", "#23255e", "#4a3d7d", "#8a6ab0"],
    hills: "#1a1c44", hillsFar: "#2c2c5e", water: ["#2a4a8a", "#142a56", "#08142e"],
    sun: "#f2f4ff", sunY: 120 },
];

export const UPGRADES = [
  { id: "rod", icon: "🎣", name: "Willow Rod", max: 5, prices: [40, 70, 110, 160, 230],
    desc: "Reels faster and tires fish sooner." },
  { id: "line", icon: "🧵", name: "Moonthread Line", max: 5, prices: [35, 60, 95, 140, 200],
    desc: "Holds more tension before it snaps." },
  { id: "lure", icon: "✨", name: "Firefly Lure", max: 5, prices: [45, 75, 115, 165, 235],
    desc: "Quicker bites, rarer fish, wider hook window." },
  { id: "creel", icon: "🧺", name: "Deep Creel", max: 5, prices: [50, 85, 130, 185, 260],
    desc: "+2 casts every day, +10% on every sale." },
];

export function quotaForDay(day) {
  return Math.round(120 * Math.pow(1.45, day - 1));
}
export function castsForDay(creelLevel) {
  return 10 + creelLevel * 2;
}
