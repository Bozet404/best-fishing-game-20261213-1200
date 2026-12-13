// species.js — the twelve fish of the reedwater, and how each one is drawn.
// Every fish is painted from its own numbers: body depth, tail shape, pattern,
// fin colour and whiskers, so a catch reads as its species at a glance.

export const SPOTS = [
  {
    id: "reeds",
    name: "Reed Shallows",
    short: "Reeds",
    depth: "0.6 m",
    note: "Warm, bright, full of small quick fish.",
    water: ["#7fc7b8", "#2e7f86", "#175263"],
    deepBonus: 0.0,
  },
  {
    id: "lotus",
    name: "Lotus Pool",
    short: "Lotus",
    depth: "1.4 m",
    note: "Still water. Slow fish, patient bites.",
    water: ["#8fd0a8", "#35806f", "#1b4d4a"],
    deepBonus: 0.35,
  },
  {
    id: "jetty",
    name: "Fallen Jetty",
    short: "Jetty",
    depth: "2.2 m",
    note: "Shade and snags. Pike country.",
    water: ["#6fb3c4", "#2a6d8c", "#173f5c"],
    deepBonus: 0.6,
  },
  {
    id: "channel",
    name: "Deep Channel",
    short: "Channel",
    depth: "4.8 m",
    note: "Cold and dark. The big ones live here.",
    water: ["#5d9ec4", "#245e8c", "#122f52"],
    deepBonus: 1.0,
  },
];

export const BAITS = [
  { id: "worm", name: "River Worm", price: 2, luck: 0.0, bite: 1.0, note: "Honest. Everything eats it." },
  { id: "shrimp", name: "Pink Shrimp", price: 6, luck: 0.35, bite: 1.25, note: "Bream and perch cannot resist." },
  { id: "grub", name: "Glow Grub", price: 12, luck: 0.7, bite: 1.1, note: "Shines in deep, dark water." },
  { id: "corn", name: "Golden Corn", price: 20, luck: 1.15, bite: 0.95, note: "Carp royalty. Rare fish notice." },
];

// rarity: 1 common … 5 legendary.  weightKg / lengthCm are [small, large].
// spots: how much each spot favours the species.  fight: 0..1 stubbornness.
export const SPECIES = [
  { id: "minnow", name: "Reed Minnow", rarity: 1, value: 3, weightKg: [0.05, 0.22], lengthCm: [7, 14],
    spots: [5, 3, 1, 0.4], fight: 0.12, body: 0.30, tail: "fork", pattern: "stripe",
    back: "#7d9b6a", belly: "#e8efc8", fin: "#b7c98a", mark: "#47663c" },
  { id: "perch", name: "Ember Perch", rarity: 2, value: 9, weightKg: [0.3, 1.4], lengthCm: [18, 38],
    spots: [4, 2, 3, 1], fight: 0.38, body: 0.44, tail: "round", pattern: "bands",
    back: "#c96a2e", belly: "#f6d9a8", fin: "#e08a3c", mark: "#7a3c17" },
  { id: "bream", name: "Copper Bream", rarity: 2, value: 11, weightKg: [0.5, 2.2], lengthCm: [24, 46],
    spots: [2, 4, 3, 1.5], fight: 0.34, body: 0.58, tail: "fork", pattern: "scales",
    back: "#a86a35", belly: "#f2d7ae", fin: "#c98d4e", mark: "#7c4c20" },
  { id: "tench", name: "Velvet Tench", rarity: 3, value: 18, weightKg: [0.8, 3.0], lengthCm: [30, 55],
    spots: [1, 5, 2, 1], fight: 0.46, body: 0.42, tail: "round", pattern: "mottle",
    back: "#3f6b4a", belly: "#cfe0b2", fin: "#5d8a5e", mark: "#274a30" },
  { id: "carp", name: "Sun Carp", rarity: 3, value: 22, weightKg: [1.2, 5.5], lengthCm: [38, 74],
    spots: [2, 4, 2, 2], fight: 0.55, body: 0.46, tail: "fork", pattern: "scales",
    back: "#d19a2f", belly: "#fbeec2", fin: "#e5b84e", mark: "#9a6d18" },
  { id: "pike", name: "Thorn Pike", rarity: 3, value: 26, weightKg: [1.0, 4.6], lengthCm: [45, 88],
    spots: [0.6, 1, 5, 2], fight: 0.66, body: 0.26, tail: "fork", pattern: "spots",
    back: "#4d7048", belly: "#e6eec9", fin: "#7d9b5e", mark: "#e8f2c8" },
  { id: "catfish", name: "Moon Catfish", rarity: 4, value: 38, weightKg: [2.0, 8.5], lengthCm: [55, 110],
    spots: [0.4, 1.5, 3, 4], fight: 0.72, body: 0.40, tail: "round", pattern: "mottle",
    back: "#4a5a78", belly: "#cfd8e8", fin: "#66779c", mark: "#2e3c58", whiskers: true },
  { id: "eel", name: "Glass Eel", rarity: 4, value: 34, weightKg: [0.4, 1.8], lengthCm: [50, 95],
    spots: [0.8, 2, 2, 3.5], fight: 0.6, body: 0.16, tail: "eel", pattern: "stripe",
    back: "#9fc6c9", belly: "#eefbfb", fin: "#c4e2e2", mark: "#5d8f96" },
  { id: "sturgeon", name: "Star Sturgeon", rarity: 4, value: 55, weightKg: [3.5, 14], lengthCm: [70, 140],
    spots: [0.2, 0.6, 2, 5], fight: 0.8, body: 0.34, tail: "shark", pattern: "plates",
    back: "#5c6e7e", belly: "#e8e2d2", fin: "#7e93a6", mark: "#f4ecd4" },
  { id: "koi", name: "Lotus Koi", rarity: 4, value: 48, weightKg: [1.5, 6.0], lengthCm: [42, 82],
    spots: [0.5, 5, 0.8, 0.8], fight: 0.58, body: 0.44, tail: "veil", pattern: "patches",
    back: "#f3ead8", belly: "#fffaf0", fin: "#f6c9a8", mark: "#d8542e" },
  { id: "arowana", name: "Golden Arowana", rarity: 5, value: 120, weightKg: [2.5, 7.5], lengthCm: [60, 105],
    spots: [0.2, 1, 1, 3], fight: 0.88, body: 0.30, tail: "veil", pattern: "scales",
    back: "#e0aa2e", belly: "#fff0bc", fin: "#f0c44e", mark: "#a87a14" },
  { id: "king", name: "Mudskipper King", rarity: 5, value: 95, weightKg: [0.8, 2.6], lengthCm: [28, 52],
    spots: [3, 1, 2, 0.6], fight: 0.7, body: 0.5, tail: "round", pattern: "spots",
    back: "#8a6a4a", belly: "#f0dfbc", fin: "#c9a25e", mark: "#4a3826", crown: true },
];

export function rarityStars(rarity) {
  return "★".repeat(rarity) + "☆".repeat(5 - rarity);
}

export function rarityWord(rarity) {
  return ["", "common", "uncommon", "rare", "epic", "legendary"][rarity] || "common";
}

// Pick a species for a bite: spot weights, bait luck and cast depth all push
// the table toward rarer fish; dusk (phase 0.62..0.9) is the golden hour.
export function rollSpecies(rng, spotIndex, baitLuck, depthRing, dayPhase) {
  const duskBoost = dayPhase > 0.6 && dayPhase < 0.92 ? 0.8 : 0;
  const weights = SPECIES.map((s) => {
    let w = s.spots[spotIndex] * Math.pow(0.55, s.rarity - 1);
    w *= 1 + baitLuck * (s.rarity - 1) * 0.55;
    w *= 1 + depthRing * s.rarity * 0.22;
    w *= 1 + duskBoost * (s.rarity - 1) * 0.4;
    return Math.max(0.001, w);
  });
  let total = 0;
  for (const w of weights) total += w;
  let pick = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6); // most fish are modest, a few are trophies
  const weightKg = species.weightKg[0] + t * (species.weightKg[1] - species.weightKg[0]);
  const lengthCm = species.lengthCm[0] + t * (species.lengthCm[1] - species.lengthCm[0]);
  const value = Math.max(1, Math.round(species.value * (0.55 + t * 1.5)));
  return { species, weightKg, lengthCm, value, trophy: t > 0.82 };
}

// Draw one fish centred on (0,0), facing +x, `len` pixels nose to tail.
// `swim` is a phase for the body wave; `alpha` lets shadows swim under water.
export function drawFish(ctx, species, len, swim, alpha = 1) {
  const h = len * species.body;
  const wave = Math.sin(swim) * len * 0.045;
  const wave2 = Math.sin(swim - 1.1) * len * 0.07;
  ctx.save();
  ctx.globalAlpha = alpha;

  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const tailX = -len * 0.42;
  if (species.tail === "fork") {
    ctx.moveTo(tailX, wave2 * 0.4);
    ctx.lineTo(tailX - len * 0.24, -h * 0.62 + wave2);
    ctx.lineTo(tailX - len * 0.15, wave2);
    ctx.lineTo(tailX - len * 0.24, h * 0.62 + wave2);
  } else if (species.tail === "veil") {
    ctx.moveTo(tailX, 0);
    ctx.quadraticCurveTo(tailX - len * 0.3, -h * 0.75 + wave2, tailX - len * 0.34, wave2);
    ctx.quadraticCurveTo(tailX - len * 0.3, h * 0.75 + wave2, tailX, 0);
  } else if (species.tail === "shark") {
    ctx.moveTo(tailX, 0);
    ctx.lineTo(tailX - len * 0.26, -h * 0.85 + wave2);
    ctx.lineTo(tailX - len * 0.12, wave2 * 0.6);
    ctx.lineTo(tailX - len * 0.18, h * 0.45 + wave2);
  } else if (species.tail === "eel") {
    ctx.moveTo(tailX + len * 0.1, -h * 0.4);
    ctx.quadraticCurveTo(tailX - len * 0.28, wave2 - h * 0.2, tailX - len * 0.34, wave2);
    ctx.quadraticCurveTo(tailX - len * 0.28, wave2 + h * 0.2, tailX + len * 0.1, h * 0.4);
  } else {
    ctx.moveTo(tailX, 0);
    ctx.quadraticCurveTo(tailX - len * 0.26, -h * 0.6 + wave2, tailX - len * 0.22, wave2);
    ctx.quadraticCurveTo(tailX - len * 0.26, h * 0.6 + wave2, tailX, 0);
  }
  ctx.closePath();
  ctx.fill();

  // body: a tapered leaf shape, bent by the swim wave
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.back);
  grad.addColorStop(0.55, species.back);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 0.58 + wave * 0.3, -len * 0.2, -h * 0.34 + wave);
  ctx.quadraticCurveTo(-len * 0.42, -h * 0.12 + wave2 * 0.7, tailX, wave2 * 0.5);
  ctx.quadraticCurveTo(-len * 0.42, h * 0.12 + wave2 * 0.7, -len * 0.2, h * 0.34 + wave);
  ctx.quadraticCurveTo(len * 0.18, h * 0.58 + wave * 0.3, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // pattern, clipped to the body
  ctx.save();
  ctx.clip();
  ctx.fillStyle = species.mark;
  if (species.pattern === "bands") {
    for (let i = 0; i < 5; i++) {
      const x = len * (0.32 - i * 0.16);
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillRect(x - len * 0.035, -h * 0.6, len * 0.07, h * 1.2);
    }
  } else if (species.pattern === "stripe") {
    ctx.globalAlpha = alpha * 0.7;
    ctx.fillRect(-len * 0.45, -h * 0.09 + wave * 0.4, len * 0.95, h * 0.18);
  } else if (species.pattern === "spots" || species.pattern === "mottle") {
    ctx.globalAlpha = alpha * 0.65;
    for (let i = 0; i < 14; i++) {
      const x = len * (0.38 - (i % 7) * 0.13);
      const y = ((i * 37) % 10) / 10 * h * 0.7 - h * 0.35 + wave * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.028 + (i % 3) * len * 0.008, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "scales") {
    ctx.globalAlpha = alpha * 0.4;
    ctx.strokeStyle = species.mark;
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        const x = len * (0.36 - c * 0.12) + (r % 2) * len * 0.05;
        const y = -h * 0.3 + r * h * 0.2 + wave * 0.4;
        ctx.beginPath();
        ctx.arc(x, y, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === "patches") {
    ctx.globalAlpha = alpha * 0.9;
    const blobs = [[0.28, -0.18, 0.16], [0.02, 0.14, 0.2], [-0.24, -0.1, 0.14], [0.4, 0.16, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, h * by + wave * 0.4, len * br, h * br * 1.4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "plates") {
    ctx.globalAlpha = alpha * 0.95;
    for (let i = 0; i < 6; i++) {
      const x = len * (0.34 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.3 + wave * 0.4);
      ctx.lineTo(x + len * 0.05, -h * 0.05 + wave * 0.4);
      ctx.lineTo(x, h * 0.2 + wave * 0.4);
      ctx.lineTo(x - len * 0.05, -h * 0.05 + wave * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.42 + wave * 0.3);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.85 + wave * 0.5, -len * 0.24, -h * 0.3 + wave);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.38 + wave * 0.5, len * 0.12, -h * 0.42 + wave * 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.3, len * 0.11, h * 0.16, 0.7 + Math.sin(swim * 1.4) * 0.25, 0, Math.PI * 2);
  ctx.fill();

  // gill curve, eye, mouth
  ctx.strokeStyle = "rgba(20,30,35,0.35)";
  ctx.lineWidth = Math.max(1, len * 0.01);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = "#fffdf4";
  ctx.beginPath();
  ctx.arc(len * 0.37, -h * 0.14, Math.max(2, len * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#17242c";
  ctx.beginPath();
  ctx.arc(len * 0.385, -h * 0.14, Math.max(1.2, len * 0.019), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,30,35,0.55)";
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.05, len * 0.045, 0.4, 2.2);
  ctx.stroke();

  if (species.whiskers) {
    ctx.strokeStyle = species.mark;
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.66, h * 0.3 * s, len * 0.78, h * 0.18 * s + Math.sin(swim + s) * 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.16 * s);
      ctx.quadraticCurveTo(len * 0.6, h * 0.45 * s, len * 0.7, h * 0.5 * s);
      ctx.stroke();
    }
  }
  if (species.crown) {
    ctx.fillStyle = "#f0c44e";
    const cx = len * 0.3, cy = -h * 0.52;
    ctx.beginPath();
    ctx.moveTo(cx - len * 0.09, cy);
    ctx.lineTo(cx - len * 0.09, cy - len * 0.09);
    ctx.lineTo(cx - len * 0.03, cy - len * 0.04);
    ctx.lineTo(cx, cy - len * 0.12);
    ctx.lineTo(cx + len * 0.04, cy - len * 0.04);
    ctx.lineTo(cx + len * 0.09, cy - len * 0.09);
    ctx.lineTo(cx + len * 0.09, cy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
