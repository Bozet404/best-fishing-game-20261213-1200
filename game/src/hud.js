// hud.js — everything the player reads: the day ledger and tackle shop on the
// right, the line and bobber on the water, tension while a fish runs, and the
// cards for a landed catch, help, and the end of the day. Buttons are rebuilt
// each frame into BUTTONS so main.js can route mouse clicks to engine actions.

import { SPOTS, BAITS, drawFish, rarityStars, rarityWord } from "./species.js";
import { UPGRADES, DAY_SECONDS } from "./engine.js";
import { SCENE_W, WATER_Y, drawAngler, phaseName } from "./world.js";

export const BUTTONS = [];
const PANEL_X = SCENE_W;
const PANEL_W = 1280 - SCENE_W;

function button(x, y, w, h, action, label, opts = {}) {
  BUTTONS.push({ x, y, w, h, action });
  return { x, y, w, h, label, ...opts };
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

function drawButton(ctx, b, mouse) {
  const hover = mouse && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  ctx.fillStyle = b.disabled ? "rgba(90,100,110,0.55)"
    : b.primary ? (hover ? "#e08a3c" : "#c96a2e")
    : b.selected ? "#3f7a68"
    : hover ? "rgba(255,230,190,0.28)" : "rgba(255,240,214,0.14)";
  roundRect(ctx, b.x, b.y, b.w, b.h, 7);
  ctx.fill();
  ctx.strokeStyle = b.selected ? "#ffd696" : "rgba(255,214,150,0.45)";
  ctx.lineWidth = b.selected ? 2 : 1.2;
  ctx.stroke();
  ctx.fillStyle = b.disabled ? "#aab4bc" : "#fff3dc";
  ctx.font = `${b.fontSize || 14}px Georgia, serif`;
  ctx.textAlign = b.align || "center";
  ctx.textBaseline = "middle";
  const tx = b.align === "left" ? b.x + 9 : b.x + b.w / 2;
  ctx.fillText(b.label, tx, b.y + b.h / 2 + 1);
  ctx.textAlign = "left";
}

export function drawSceneEntities(ctx, state, t, mouse) {
  // fish shadows cruising under the surface
  for (const s of state.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.dir, 1);
    drawFish(ctx, s.species, s.len, s.swim, 0.34);
    ctx.restore();
  }

  const { tipX, tipY } = drawAngler(ctx, state, t);

  // depth rings while charging: where the cast will land
  if (state.mode === "charging") {
    const power = Math.max(8, state.charge);
    const tx = Math.min(848, Math.max(330, 330 + (power / 100) * 500 + state.wind * 46));
    const ty = 356 + (power / 100) * 176;
    ctx.strokeStyle = "rgba(255,233,168,0.9)";
    ctx.lineWidth = 2.4;
    for (const r of [16, 30, 46]) {
      ctx.beginPath();
      ctx.ellipse(tx, ty, r * 1.7, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + tx) / 2, Math.min(tipY, ty) - 130, tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    // power meter
    const mx = 330, my = 648, mw = 380;
    ctx.fillStyle = "rgba(13,27,38,0.72)";
    roundRect(ctx, mx - 12, my - 30, mw + 24, 62, 10);
    ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText(`CAST POWER  ${Math.round(state.charge)}%`, mx, my - 8);
    const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, "#7fc7b8");
    grad.addColorStop(0.55, "#f6d06a");
    grad.addColorStop(1, "#e0683c");
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    roundRect(ctx, mx, my + 4, mw, 15, 7);
    ctx.fill();
    ctx.fillStyle = grad;
    roundRect(ctx, mx, my + 4, (mw * state.charge) / 100, 15, 7);
    ctx.fill();
    ctx.fillStyle = "#cfe0ea";
    ctx.font = "12.5px Georgia, serif";
    ctx.fillText("shallow · quick fish", mx, my + 33);
    ctx.textAlign = "right";
    ctx.fillText("deep · big shadows", mx + mw, my + 33);
    ctx.textAlign = "left";
  }

  // the line, bobber and hooked fish
  const fight = state.fight;
  const bob = state.bobber;
  let lineEnd = null;
  if (fight) {
    const leapY = Math.sin(Math.min(1, fight.leap) * Math.PI) * 96;
    lineEnd = { x: fight.x + 30, y: fight.y - leapY - 6 };
  } else if (bob) {
    lineEnd = { x: bob.x, y: bob.y - (bob.settled ? bob.dip * 0.4 : 0) };
  }
  if (lineEnd) {
    const tension = fight ? fight.tension / state.tensionCap : 0.12;
    const sag = (1 - tension) * 46;
    ctx.strokeStyle = fight && tension > 0.78 ? "rgba(255,120,90,0.95)" : "rgba(255,250,235,0.88)";
    ctx.lineWidth = fight ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + lineEnd.x) / 2, (tipY + lineEnd.y) / 2 + sag, lineEnd.x, lineEnd.y);
    ctx.stroke();
  }

  if (bob && !fight) {
    const by = bob.y + (bob.settled ? bob.dip : 0);
    if (bob.settled) {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(bob.x, bob.y + 3, 20 + Math.sin(t * 3) * 3, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#f4efe2";
    ctx.beginPath();
    ctx.arc(bob.x, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d8402e";
    ctx.beginPath();
    ctx.arc(bob.x, by, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bob.x - 1.6, by - 20, 3.2, 13);
    ctx.fillStyle = "#ffd696";
    ctx.beginPath();
    ctx.arc(bob.x, by - 21, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (fight) {
    const c = fight.catch;
    const leapY = Math.sin(Math.min(1, fight.leap) * Math.PI) * 96;
    const len = 92 + c.species.rarity * 17 + c.weightKg * 4;
    ctx.save();
    ctx.translate(fight.x, fight.y - leapY);
    ctx.rotate(Math.sin(t * 6) * 0.14 + (fight.leap > 0.05 ? -0.5 * Math.sin(fight.leap * Math.PI) : 0));
    ctx.scale(fight.dir === -1 ? -1 : 1, 1);
    drawFish(ctx, c.species, len, t * 13, 1);
    ctx.restore();
    if (leapY > 8) {
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.ellipse(fight.x, fight.y + 26, 54, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawTensionBar(ctx, state);
  }

  // ripples and splash particles
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 1.8, r.r * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  for (const f of state.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.fillStyle = f.colour;
    ctx.font = f.text === "!" ? "bold 54px Georgia, serif" : "bold 19px Georgia, serif";
    ctx.strokeStyle = "rgba(20,30,40,0.65)";
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";

  // message banner
  if (state.messageTimer > 0 && state.message) {
    ctx.font = "16.5px Georgia, serif";
    const w = Math.min(760, ctx.measureText(state.message).width + 36);
    ctx.fillStyle = "rgba(13,27,38,0.78)";
    roundRect(ctx, 26, 24, w, 40, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,214,150,0.4)";
    ctx.stroke();
    ctx.fillStyle = "#fff3dc";
    ctx.textBaseline = "middle";
    ctx.fillText(state.message, 44, 45);
  }

  // the one big action button, its label follows the moment
  const labels = {
    idle: "HOLD TO CAST", charging: "RELEASE!", casting: "…",
    waiting: "WAIT FOR THE DIP", bite: "STRIKE!", fighting: "HOLD TO REEL",
    landed: "KEEP FISHING", dayend: "NEXT DAY",
  };
  const b = button(672, 648, 184, 54, "cast", labels[state.mode] || "CAST",
    { primary: state.mode === "bite" || state.mode === "idle", fontSize: 17 });
  drawButton(ctx, b, mouse);
  if (state.mode === "fighting") {
    ctx.fillStyle = "rgba(255,243,220,0.9)";
    ctx.font = "13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("steer A / D with the run", 764, 636);
    ctx.textAlign = "left";
  }
}

function drawTensionBar(ctx, state) {
  const f = state.fight;
  const x = 300, y = 122, w = 480, h = 22;
  ctx.fillStyle = "rgba(13,27,38,0.78)";
  roundRect(ctx, x - 14, y - 34, w + 28, 84, 11);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.4)";
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillText(`LINE TENSION — ${f.catch.species.name}`, x, y - 12);
  ctx.textAlign = "right";
  ctx.fillText(`${Math.round(f.tension)} / ${state.tensionCap}`, x + w, y - 12);
  ctx.textAlign = "left";
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#5da86e");
  grad.addColorStop(0.55, "#f6d06a");
  grad.addColorStop(0.82, "#e08a3c");
  grad.addColorStop(1, "#d8402e");
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, (w * Math.min(1, f.tension / state.tensionCap)), h, 8);
  ctx.fill();
  // distance-to-bank pips
  ctx.fillStyle = "#cfe0ea";
  ctx.font = "13px Georgia, serif";
  ctx.fillText("bank", x, y + 40);
  ctx.textAlign = "right";
  ctx.fillText("deep water", x + w, y + 40);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(ctx, x + 44, y + 31, w - 150, 9, 4);
  ctx.fill();
  ctx.fillStyle = "#7fc7b8";
  roundRect(ctx, x + 44, y + 31, (w - 150) * (1 - Math.min(1, f.distance)), 9, 4);
  ctx.fill();
  const arrow = f.dir === -1 ? "◀ running left — steer A" : f.dir === 1 ? "running right — steer D ▶" : "holding deep — reel steady";
  ctx.fillStyle = "#ffe9a8";
  ctx.textAlign = "center";
  ctx.fillText(arrow, x + w / 2 + 40, y + 40);
  ctx.textAlign = "left";
}

export function drawPanel(ctx, state, t, mouse, audio) {
  BUTTONS.length = 0;
  const x = PANEL_X;
  const grad = ctx.createLinearGradient(x, 0, 1280, 720);
  grad.addColorStop(0, "#1d3040");
  grad.addColorStop(1, "#12222f");
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, PANEL_W, 720);
  ctx.fillStyle = "rgba(255,214,150,0.5)";
  ctx.fillRect(x, 0, 2, 720);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffd696";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("EMBERCURRENT", x + 20, 38);
  ctx.fillStyle = "#c9d8e2";
  ctx.font = "14.5px Georgia, serif";
  const minsLeft = Math.max(0, Math.ceil((DAY_SECONDS - state.elapsed) / 60));
  ctx.fillText(`Day ${state.day} · ${phaseName(state.phase)} · ${state.mode === "dayend" ? "day done" : `${minsLeft} min of light`}`, x + 20, 60);
  // sun-path progress
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, x + 20, 70, PANEL_W - 40, 8, 4);
  ctx.fill();
  const sunGrad = ctx.createLinearGradient(x + 20, 0, x + PANEL_W - 20, 0);
  sunGrad.addColorStop(0, "#a8d4e8");
  sunGrad.addColorStop(0.65, "#ffb066");
  sunGrad.addColorStop(1, "#5a5a8c");
  ctx.fillStyle = sunGrad;
  roundRect(ctx, x + 20, 70, (PANEL_W - 40) * state.phase, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#fff3dc";
  ctx.beginPath();
  ctx.arc(x + 20 + (PANEL_W - 40) * state.phase, 74, 6, 0, Math.PI * 2);
  ctx.fill();

  // the day in four numbers
  const stats = [
    ["CAUGHT", String(state.caughtToday)],
    ["COINS", String(state.coins)],
    ["CREEL", `${state.creelValue}c`],
    ["DAY WORTH", `${state.dayWorth}c`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 16 + i * 94;
    ctx.fillStyle = "rgba(255,240,214,0.09)";
    roundRect(ctx, sx, 90, 88, 50, 8);
    ctx.fill();
    ctx.fillStyle = "#9fb6c4";
    ctx.font = "10.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(label, sx + 44, 108);
    ctx.fillStyle = i === 3 ? "#ffd696" : "#fff3dc";
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(value, sx + 44, 132);
    ctx.textAlign = "left";
  });

  // spots
  ctx.fillStyle = "#ffd696";
  ctx.font = "bold 14px Georgia, serif";
  ctx.fillText("FISHING SPOT  (keys 1–4)", x + 20, 162);
  SPOTS.forEach((spot, i) => {
    const bx = x + 16 + (i % 2) * 188;
    const by = 170 + Math.floor(i / 2) * 40;
    const b = button(bx, by, 180, 34, `spot:${i}`,
      `${i + 1} ${spot.name} · ${spot.depth}`,
      { selected: state.spot === i, fontSize: 13.5 });
    drawButton(ctx, b, mouse);
  });

  // bait shop
  ctx.fillStyle = "#ffd696";
  ctx.font = "bold 14px Georgia, serif";
  ctx.fillText("BAIT  (click to rig, + buys 3)", x + 20, 266);
  BAITS.forEach((bait, i) => {
    const by = 273 + i * 34;
    const b = button(x + 16, by, 292, 31, `bait:${i}`,
      `${bait.name}  ×${state.baitCounts[i]}   luck ${"●".repeat(1 + Math.round(bait.luck * 2))}`,
      { selected: state.baitIndex === i, fontSize: 13.5, align: "left" });
    drawButton(ctx, b, mouse);
    const buy = button(x + 314, by, 70, 31, `buybait:${i}`, `+ ${bait.price}c`,
      { fontSize: 13.5, disabled: state.coins < bait.price });
    drawButton(ctx, buy, mouse);
  });

  // tackle upgrades
  ctx.fillStyle = "#ffd696";
  ctx.font = "bold 14px Georgia, serif";
  ctx.fillText("TACKLE", x + 20, 424);
  UPGRADES.forEach((up, i) => {
    const by = 431 + i * 33;
    const level = state.upgradeLevels[up.id];
    ctx.fillStyle = "#fff3dc";
    ctx.font = "13.5px Georgia, serif";
    ctx.fillText(`${up.name} ${"●".repeat(level)}${"○".repeat(3 - level)}`, x + 20, by + 14);
    ctx.fillStyle = "#9fb6c4";
    ctx.font = "11.5px Georgia, serif";
    ctx.fillText(up.note, x + 20, by + 28);
    const label = level >= 3 ? "MAX" : `${up.costs[level]}c`;
    const b = button(x + 314, by, 70, 30, `upgrade:${up.id}`, label,
      { fontSize: 13.5, disabled: level >= 3 || state.coins < (up.costs[level] || 0) });
    drawButton(ctx, b, mouse);
  });

  const sell = button(x + 16, 534, 368, 38, "sell",
    state.creel.length
      ? `SELL CREEL — ${state.creel.length} fish for ${state.creelValue} coins  (L)`
      : "SELL CREEL — empty  (L)",
    { primary: state.creel.length > 0, fontSize: 15, disabled: !state.creel.length });
  drawButton(ctx, sell, mouse);

  // catch log
  ctx.fillStyle = "#ffd696";
  ctx.font = "bold 14px Georgia, serif";
  ctx.fillText(`CATCH LOG — ${state.caughtToday} today, ${state.escapedToday} got away`, x + 20, 594);
  if (!state.log.length) {
    ctx.fillStyle = "#9fb6c4";
    ctx.font = "13.5px Georgia, serif";
    ctx.fillText("Nothing yet. The first cast is the hardest.", x + 20, 618);
  }
  state.log.slice(0, 3).forEach((c, i) => {
    const ly = 604 + i * 24;
    ctx.save();
    ctx.translate(x + 54, ly + 4);
    drawFish(ctx, c.species, 42, t * 5 + i * 2, 1);
    ctx.restore();
    ctx.fillStyle = "#fff3dc";
    ctx.font = "13.5px Georgia, serif";
    ctx.fillText(`${c.species.name} ${rarityStars(c.species.rarity)}`, x + 82, ly + 9);
    ctx.fillStyle = "#c9d8e2";
    ctx.textAlign = "right";
    ctx.fillText(`${c.weightKg.toFixed(2)} kg · ${c.value}c`, x + PANEL_W - 18, ly + 9);
    ctx.textAlign = "left";
  });

  // small controls row
  const small = [
    ["pause", state.paused ? "▶ Resume" : "❚❚ Pause"],
    ["mute", audio && audio.muted ? "🔇 Muted" : "🔊 Sound"],
    ["help", "? Help"],
    ["restart", "↺ Restart day"],
  ];
  small.forEach(([action, label], i) => {
    const b = button(x + 16 + i * 94, 680, 88, 30, action, label, { fontSize: 12 });
    drawButton(ctx, b, mouse);
  });
}

export function drawOverlays(ctx, state, t, mouse) {
  if (state.mode === "landed" && state.lastCatch) {
    const c = state.lastCatch;
    ctx.fillStyle = "rgba(10,20,30,0.45)";
    ctx.fillRect(0, 0, SCENE_W, 720);
    const cx = 440, cy = 330;
    ctx.fillStyle = "rgba(24,42,56,0.96)";
    roundRect(ctx, cx - 260, cy - 190, 520, 380, 16);
    ctx.fill();
    ctx.strokeStyle = "#ffd696";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd696";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(c.trophy ? "★ TROPHY CATCH ★" : "LANDED!", cx, cy - 148);
    ctx.save();
    ctx.translate(cx, cy - 52);
    ctx.rotate(Math.sin(t * 3) * 0.05);
    drawFish(ctx, c.species, 300, t * 6, 1);
    ctx.restore();
    ctx.fillStyle = "#fff3dc";
    ctx.font = "bold 34px Georgia, serif";
    ctx.fillText(c.species.name, cx, cy + 52);
    ctx.fillStyle = "#f6d06a";
    ctx.font = "20px Georgia, serif";
    ctx.fillText(`${rarityStars(c.species.rarity)}  ${rarityWord(c.species.rarity)}`, cx, cy + 82);
    ctx.fillStyle = "#c9d8e2";
    ctx.font = "17px Georgia, serif";
    ctx.fillText(`${c.weightKg.toFixed(2)} kg · ${Math.round(c.lengthCm)} cm · worth ${c.value} coins`, cx, cy + 112);
    ctx.fillText(`Catch #${state.caughtToday} today — creel now holds ${state.creelValue} coins of fish.`, cx, cy + 138);
    ctx.textAlign = "left";
    const b = button(cx - 110, cy + 152, 220, 42, "dismiss", "Keep fishing  (Space)", { primary: true, fontSize: 16 });
    drawButton(ctx, b, mouse);
  }

  if (state.mode === "dayend") {
    ctx.fillStyle = "rgba(10,18,34,0.55)";
    ctx.fillRect(0, 0, SCENE_W, 720);
    const cx = 440, cy = 340;
    ctx.fillStyle = "rgba(24,42,56,0.97)";
    roundRect(ctx, cx - 280, cy - 215, 560, 430, 16);
    ctx.fill();
    ctx.strokeStyle = "#ffd696";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd696";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(`DAY ${state.day} — THE LEDGER`, cx, cy - 172);
    ctx.fillStyle = "#fff3dc";
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText(`The day was worth ${state.dayWorth} coins`, cx, cy - 128);
    ctx.font = "16.5px Georgia, serif";
    ctx.fillStyle = "#c9d8e2";
    ctx.fillText(`${state.caughtToday} caught · ${state.escapedToday} got away · ${state.coins} coins in pocket`, cx, cy - 96);
    if (state.bestCatch) {
      const c = state.bestCatch;
      ctx.save();
      ctx.translate(cx, cy - 18);
      drawFish(ctx, c.species, 230, t * 5, 1);
      ctx.restore();
      ctx.fillStyle = "#ffe9a8";
      ctx.font = "17px Georgia, serif";
      ctx.fillText(`Best fish: ${c.species.name} ${rarityStars(c.species.rarity)} — ${c.weightKg.toFixed(2)} kg, ${c.value} coins`, cx, cy + 34);
    }
    state.log.slice(0, 4).forEach((c, i) => {
      ctx.fillStyle = "#e8eef2";
      ctx.font = "15px Georgia, serif";
      ctx.fillText(`${c.species.name} — ${c.weightKg.toFixed(2)} kg — ${c.value}c`, cx, cy + 66 + i * 24);
    });
    ctx.textAlign = "left";
    const b = button(cx - 120, cy + 168, 240, 44, "nextday", `Start day ${state.day + 1}`, { primary: true, fontSize: 17 });
    drawButton(ctx, b, mouse);
  }

  if (state.helpOpen) {
    ctx.fillStyle = "rgba(10,20,30,0.72)";
    ctx.fillRect(0, 0, 1280, 720);
    const cx = 640, cy = 360;
    ctx.fillStyle = "rgba(24,42,56,0.98)";
    roundRect(ctx, cx - 350, cy - 268, 700, 536, 16);
    ctx.fill();
    ctx.strokeStyle = "#ffd696";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd696";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText("How to fish the Embercurrent", cx, cy - 218);
    ctx.textAlign = "left";
    const lines = [
      ["Cast", "Hold mouse / SPACE to charge, release to throw. Farther casts reach deeper, rarer water; wind drifts the bobber."],
      ["Read the bite", "Small dips are nibbles — striking then scares the fish. Strike (click / SPACE) only on the big dip and the “!”."],
      ["The fight", "Hold to reel, release to ease tension. Steer A / D (or mouse) with the fish's run to keep tension in the green."],
      ["Too much / too little", "Red tension snaps the line. A slack line lets it shake free. Land it before the bank pips fill."],
      ["Spots 1–4", "Reed Shallows (quick small fish) · Lotus Pool (koi, tench) · Fallen Jetty (pike) · Deep Channel (sturgeon, catfish)."],
      ["Bait 5–8", "Rig bait in the shop; + buys 3. Better bait and the Heron Charm draw rarer species."],
      ["Sell (L)", "The creel holds your catch; sell it for coins, then upgrade line, reel and charm."],
      ["The day", "Four minutes of light, afternoon to first stars. Dusk is the golden hour — rare fish bite then."],
      ["Keys", "P pause · M mute · H help · R restart day · Esc closes panels."],
    ];
    lines.forEach(([head, body], i) => {
      const ly = cy - 176 + i * 46;
      ctx.fillStyle = "#ffd696";
      ctx.font = "bold 15.5px Georgia, serif";
      ctx.fillText(head, cx - 318, ly);
      ctx.fillStyle = "#e8eef2";
      ctx.font = "14.5px Georgia, serif";
      // wrap the body to the card width
      const words = body.split(" ");
      let line = "", yy = ly;
      for (const word of words) {
        if (ctx.measureText(line + word).width > 470 && line) {
          ctx.fillText(line, cx - 150, yy);
          yy += 19; line = "";
        }
        line += word + " ";
      }
      ctx.fillText(line, cx - 150, yy);
    });
    const b = button(cx - 100, cy + 216, 200, 40, "closehelp", "Back to the river", { primary: true, fontSize: 16 });
    drawButton(ctx, b, mouse);
  }

  if (state.paused && !state.helpOpen) {
    ctx.fillStyle = "rgba(10,20,30,0.55)";
    ctx.fillRect(0, 0, SCENE_W, 720);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff3dc";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("Paused", 440, 340);
    ctx.font = "17px Georgia, serif";
    ctx.fillStyle = "#c9d8e2";
    ctx.fillText("The river waits. Press P or Resume to fish on.", 440, 378);
    ctx.textAlign = "left";
  }
}
