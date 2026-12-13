// world.js — sky, water and the four fishing spots, painted fresh each frame.
// The day runs from bright afternoon (phase 0) through ember dusk to first
// stars (phase 1); every colour in the scene is mixed from that one number.

import { SPOTS } from "./species.js";

export const SCENE_W = 880;
export const WATER_Y = 302;
export const ROD_TIP = { x: 272, y: 196 };
export const ANGLER = { x: 148, y: 300 };

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function ramp(stops, t) {
  // stops: [[phase, colour], ...] sorted by phase
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      return mix(c0, c1, (t - p0) / (p1 - p0));
    }
  }
  return stops[stops.length - 1][1];
}

export function skyPalette(phase) {
  return {
    top: ramp([[0, "#5aa7d6"], [0.45, "#6d9fc4"], [0.72, "#7a6a9e"], [0.88, "#3c3a63"], [1, "#1d2440"]], phase),
    mid: ramp([[0, "#a8d4e8"], [0.45, "#c4c9b8"], [0.72, "#e8956d"], [0.88, "#8a5570"], [1, "#2e3555"]], phase),
    low: ramp([[0, "#e8f2dc"], [0.45, "#f6e3ae"], [0.72, "#ffb066"], [0.88, "#e07a52"], [1, "#4a4468"]], phase),
    sun: ramp([[0, "#fff6d8"], [0.6, "#ffe9a8"], [0.8, "#ff9e57"], [1, "#ff8a5c"]], phase),
    hill: ramp([[0, "#4a7a63"], [0.6, "#4d6b58"], [0.85, "#3c4458"], [1, "#232c42"]], phase),
    hillFar: ramp([[0, "#7ba88d"], [0.6, "#7d8a76"], [0.85, "#5a5a72"], [1, "#313a55"]], phase),
  };
}

export function phaseName(phase) {
  if (phase < 0.3) return "afternoon";
  if (phase < 0.58) return "golden hour";
  if (phase < 0.82) return "ember dusk";
  if (phase < 0.95) return "last light";
  return "first stars";
}

function drawSky(ctx, state, t) {
  const pal = skyPalette(state.phase);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y);

  // stars fade in at the end of the day
  if (state.phase > 0.8) {
    const a = Math.min(1, (state.phase - 0.8) / 0.18);
    ctx.fillStyle = `rgba(255,250,230,${0.85 * a})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % SCENE_W;
      const y = (i * 97) % 190;
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.globalAlpha = a * (0.35 + 0.65 * tw);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // sun sinking toward the hills, moon rising opposite
  const sunX = 150 + state.phase * 560;
  const sunY = 74 + Math.pow(state.phase, 1.7) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, "rgba(255,190,110,0.55)");
  glow.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fill();
  if (state.phase > 0.55) {
    const mx = 800 - (state.phase - 0.55) * 260;
    const my = 150 - (state.phase - 0.55) * 120;
    ctx.fillStyle = "rgba(245,242,225,0.95)";
    ctx.beginPath();
    ctx.arc(mx, my, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(mx + 8, my - 5, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // drifting clouds, lit from below at dusk
  ctx.fillStyle = state.phase > 0.6 ? "rgba(255,196,160,0.75)" : "rgba(255,255,255,0.82)";
  for (let i = 0; i < 6; i++) {
    const speed = 4 + i * 1.6 + state.wind * 14;
    const cx = ((i * 211 + t * speed) % (SCENE_W + 240)) - 120;
    const cy = 42 + (i % 3) * 44 + Math.sin(t * 0.3 + i) * 4;
    const s = 0.75 + (i % 3) * 0.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * s, cy + 5 * s, 42 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 38 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // birds heading home
  ctx.strokeStyle = "rgba(35,45,60,0.75)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 167 + t * (16 + i * 3)) % (SCENE_W + 120)) - 60;
    const by = 66 + i * 17 + Math.sin(t * 1.3 + i * 2) * 6;
    const flap = Math.sin(t * 7 + i * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }

  // two hill ridges and a tree line
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 44) {
    ctx.lineTo(x, 238 - Math.sin(x * 0.008 + 1.2) * 30 - Math.sin(x * 0.021) * 10);
  }
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 36) {
    ctx.lineTo(x, 272 - Math.sin(x * 0.011 + 4) * 18 - Math.sin(x * 0.03 + 2) * 6);
  }
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.hill;
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 34 + ((i * 53) % 13);
    const base = 282 - Math.sin(x * 0.011 + 4) * 14;
    const hgt = 20 + ((i * 37) % 16);
    ctx.beginPath();
    ctx.moveTo(x - 9, base);
    ctx.lineTo(x, base - hgt);
    ctx.lineTo(x + 9, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, t) {
  const spot = SPOTS[state.spot];
  const dusk = Math.min(1, Math.max(0, (state.phase - 0.5) / 0.5));
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, 720);
  grad.addColorStop(0, mix(spot.water[0], "#8a6a8c", dusk * 0.45));
  grad.addColorStop(0.35, mix(spot.water[1], "#3c4468", dusk * 0.5));
  grad.addColorStop(1, mix(spot.water[2], "#141e38", dusk * 0.55));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, 720 - WATER_Y);

  // sun glitter path
  const sunX = 150 + state.phase * 560;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 9;
    const spread = 26 + i * 3.2;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.6 + i * 1.3) * 7;
    const w = 12 + ((i * 29) % 26);
    ctx.fillStyle = `rgba(255,${190 - i * 2},110,${0.34 - i * 0.006})`;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }

  // moving ripple strokes
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 14 + ((i * 61) % 380);
    const speed = 9 + (i % 5) * 4 + state.wind * 26;
    const x = ((i * 197 + t * speed) % (SCENE_W + 90)) - 45;
    const w = 16 + ((i * 41) % 30) * (0.5 + (y - WATER_Y) / 420);
    ctx.globalAlpha = 0.35 + 0.4 * Math.sin(t * 1.4 + i * 2.1) ** 2;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y - 2.5, x + w / 2, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // underwater light shafts in the shallows
  if (state.spot === 0 || state.spot === 1) {
    ctx.fillStyle = "rgba(255,246,200,0.07)";
    for (let i = 0; i < 5; i++) {
      const x = 330 + i * 115 + Math.sin(t * 0.4 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 42, WATER_Y);
      ctx.lineTo(x + 130, 720);
      ctx.lineTo(x + 40, 720);
      ctx.closePath();
      ctx.fill();
    }
  }

  // weed beds swaying on the bottom
  ctx.strokeStyle = state.spot === 3 ? "rgba(30,70,80,0.8)" : "rgba(35,105,80,0.75)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 30; i++) {
    const x = 250 + ((i * 83) % 610);
    const hgt = 34 + ((i * 47) % 58);
    const sway = Math.sin(t * 0.9 + i * 1.4) * 9 + state.wind * 12;
    ctx.beginPath();
    ctx.moveTo(x, 722);
    ctx.quadraticCurveTo(x + sway * 0.4, 722 - hgt * 0.6, x + sway, 722 - hgt);
    ctx.stroke();
  }
  // pebbles
  ctx.fillStyle = "rgba(20,40,50,0.35)";
  for (let i = 0; i < 22; i++) {
    const x = 260 + ((i * 131) % 600);
    const y = 690 + ((i * 29) % 24);
    ctx.beginPath();
    ctx.ellipse(x, y, 12 + ((i * 17) % 14), 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpotProps(ctx, state, t) {
  const spot = SPOTS[state.spot].id;
  if (spot === "reeds") {
    for (let i = 0; i < 42; i++) {
      const x = 300 + ((i * 67) % 560);
      const inFront = i % 3 === 0;
      const base = inFront ? 700 + ((i * 23) % 16) : WATER_Y + 26 + ((i * 31) % 60);
      const hgt = inFront ? 90 + ((i * 41) % 70) : 56 + ((i * 41) % 44);
      const sway = Math.sin(t * 1.1 + i * 1.6) * 6 + state.wind * 16;
      ctx.strokeStyle = inFront ? "#2e6b4a" : "#3f8460";
      ctx.lineWidth = inFront ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + sway * 0.4, base - hgt * 0.6, x + sway, base - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = "#7a5230";
        ctx.fillRect(x + sway - 3, base - hgt - 16, 6, 20);
      }
    }
  } else if (spot === "lotus") {
    for (let i = 0; i < 17; i++) {
      const x = 320 + ((i * 113) % 520);
      const y = WATER_Y + 34 + ((i * 71) % 250);
      const r = 20 + ((i * 37) % 26) * (0.6 + (y - WATER_Y) / 320);
      const bob = Math.sin(t * 1.2 + i * 2.2) * 2.5;
      ctx.fillStyle = i % 3 ? "#3d8a5c" : "#4da06a";
      ctx.beginPath();
      ctx.ellipse(x, y + bob, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(x, y + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(20,70,45,0.5)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + bob);
      ctx.lineTo(x + r * 0.8, y + bob - r * 0.12);
      ctx.stroke();
      if (i % 4 === 1) {
        // a lotus flower: five pink petals
        for (let p = -2; p <= 2; p++) {
          ctx.fillStyle = p === 0 ? "#f7c8d8" : "#efaec6";
          ctx.beginPath();
          ctx.ellipse(x + p * 7, y + bob - 9 - (2 - Math.abs(p)) * 3, 6, 11, p * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#f6d06a";
        ctx.beginPath();
        ctx.arc(x, y + bob - 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spot === "jetty") {
    // sunken posts and a half-drowned plank walkway on the right
    for (let i = 0; i < 6; i++) {
      const x = 560 + i * 54;
      const top = WATER_Y - 26 - (i % 2) * 14;
      ctx.fillStyle = "#5c4630";
      ctx.fillRect(x, top, 13, 190);
      ctx.fillStyle = "#77593c";
      ctx.fillRect(x, top, 4, 190);
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.beginPath();
      ctx.ellipse(x + 6, WATER_Y + 4, 22 + Math.sin(t * 2 + i) * 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(548, WATER_Y - 34);
    ctx.rotate(0.045);
    ctx.fillStyle = "#6e5338";
    ctx.fillRect(0, 0, 330, 13);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let i = 0; i < 9; i++) ctx.fillRect(8 + i * 37, 0, 3, 13);
    ctx.restore();
    // a heron standing watch
    const hx = 806, hy = WATER_Y - 40;
    ctx.strokeStyle = "#3c4a56";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 22);
    ctx.lineTo(hx - 2, hy + 44);
    ctx.moveTo(hx + 6, hy + 22);
    ctx.lineTo(hx + 8, hy + 44);
    ctx.stroke();
    ctx.fillStyle = "#8fa8ba";
    ctx.beginPath();
    ctx.ellipse(hx + 2, hy + 14, 21, 12, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8fa8ba";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hx + 16, hy + 8);
    ctx.quadraticCurveTo(hx + 30, hy - 8, hx + 26, hy - 20 + Math.sin(t * 0.8) * 2);
    ctx.stroke();
    ctx.fillStyle = "#e8b34e";
    ctx.beginPath();
    ctx.moveTo(hx + 28, hy - 22);
    ctx.lineTo(hx + 46, hy - 17);
    ctx.lineTo(hx + 28, hy - 15);
    ctx.closePath();
    ctx.fill();
  } else {
    // deep channel: a marker buoy and rising bubble strings
    const bx = 742, by = WATER_Y + 16 + Math.sin(t * 1.5) * 4;
    ctx.fillStyle = "#c94f38";
    ctx.beginPath();
    ctx.moveTo(bx - 17, by + 14);
    ctx.lineTo(bx, by - 26);
    ctx.lineTo(bx + 17, by + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f2e4c8";
    ctx.fillRect(bx - 11, by - 4, 22, 8);
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 18, 34 + Math.sin(t * 2) * 4, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 26; i++) {
      const x = 360 + ((i * 149) % 470);
      const y = 700 - ((t * (16 + (i % 4) * 7) + i * 67) % 360);
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 2 + i) * 4, y, 1.6 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // rain shower, when the weather turns
  if (state.raining) {
    ctx.strokeStyle = "rgba(220,238,250,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 97 + t * 260) % (SCENE_W + 60)) - 30;
      const y = ((i * 61 + t * 620) % 720);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    for (let i = 0; i < 22; i++) {
      const x = (i * 173 + Math.floor(t * 3) * 61) % SCENE_W;
      const y = WATER_Y + 12 + ((i * 89) % 330);
      const r = 3 + ((t * 26 + i * 7) % 9);
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// The angler on the bank: hat, coat, bent rod. `bend` 0..1 pulls the tip down
// and toward the fish; `lean` shifts the shoulders into the fight.
export function drawAngler(ctx, state, t) {
  const bend = state.rodBend || 0;
  const lean = state.anglerLean || 0;
  const bob = Math.sin(t * 1.6) * 1.6;

  // bank and little jetty the angler stands on
  ctx.fillStyle = "#4d6b4a";
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 316);
  ctx.quadraticCurveTo(120, 300, 238, 330);
  ctx.quadraticCurveTo(268, 420, 238, 560);
  ctx.quadraticCurveTo(210, 680, 150, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d7f56";
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 330);
  ctx.quadraticCurveTo(110, 316, 205, 344);
  ctx.quadraticCurveTo(215, 470, 180, 600);
  ctx.quadraticCurveTo(140, 690, 90, 720);
  ctx.closePath();
  ctx.fill();
  // grass tufts
  ctx.strokeStyle = "#3d6b44";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 26; i++) {
    const x = 12 + ((i * 71) % 200);
    const y = 348 + ((i * 97) % 330);
    const sway = Math.sin(t * 1.8 + i * 2) * 3 + state.wind * 7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * 0.5, y - 12, x + sway, y - 20);
    ctx.moveTo(x + 5, y);
    ctx.quadraticCurveTo(x + 5 + sway * 0.5, y - 9, x + 9 + sway, y - 15);
    ctx.stroke();
  }
  // planks underfoot
  ctx.fillStyle = "#7a5a3c";
  ctx.fillRect(84, 318, 168, 12);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  for (let i = 0; i < 6; i++) ctx.fillRect(96 + i * 27, 318, 3, 12);
  ctx.fillStyle = "#5c4630";
  ctx.fillRect(104, 330, 11, 66);
  ctx.fillRect(222, 330, 11, 84);

  const ax = ANGLER.x + lean * 10;
  const ay = 318 + bob;
  // legs and boots
  ctx.strokeStyle = "#3c4a5c";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ax - 4, ay - 52);
  ctx.lineTo(ax - 14, ay - 4);
  ctx.moveTo(ax + 8, ay - 52);
  ctx.lineTo(ax + 20 + lean * 8, ay - 4);
  ctx.stroke();
  ctx.fillStyle = "#2c2620";
  ctx.fillRect(ax - 24, ay - 8, 22, 8);
  ctx.fillRect(ax + 12 + lean * 8, ay - 8, 22, 8);
  // coat
  const coat = ctx.createLinearGradient(ax - 22, ay - 118, ax + 24, ay - 44);
  coat.addColorStop(0, "#c96a35");
  coat.addColorStop(1, "#a04e24");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(ax - 20, ay - 46);
  ctx.quadraticCurveTo(ax - 26, ay - 96, ax - 12 + lean * 12, ay - 112);
  ctx.quadraticCurveTo(ax + 14 + lean * 12, ay - 118, ax + 22 + lean * 10, ay - 96);
  ctx.quadraticCurveTo(ax + 26, ay - 66, ax + 20, ay - 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,230,190,0.85)";
  ctx.fillRect(ax - 3 + lean * 11, ay - 112, 5, 62);
  // head, hat, scarf
  const hx = ax + 4 + lean * 13, hy = ay - 128;
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath();
  ctx.arc(hx, hy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2d06a";
  ctx.fillRect(hx - 13, hy + 8, 26, 9);
  ctx.fillStyle = "#8a6a3c";
  ctx.beginPath();
  ctx.ellipse(hx, hy - 9, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(hx, hy - 15, 15, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c94f38";
  ctx.fillRect(hx - 15, hy - 13, 30, 5);

  // arms to the rod handle
  const handX = ax + 44 + lean * 8, handY = ay - 86 + bend * 10;
  ctx.strokeStyle = "#b85c2c";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(ax + 14 + lean * 10, ay - 102);
  ctx.quadraticCurveTo(ax + 34, ay - 96, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = "#a04e24";
  ctx.beginPath();
  ctx.moveTo(ax + 8 + lean * 10, ay - 96);
  ctx.quadraticCurveTo(ax + 26, ay - 78, handX - 14, handY + 9);
  ctx.stroke();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath();
  ctx.arc(handX, handY, 6.5, 0, Math.PI * 2);
  ctx.arc(handX - 14, handY + 9, 6, 0, Math.PI * 2);
  ctx.fill();

  // the rod: a curve whose tip is dragged down by the bend
  const tipX = ROD_TIP.x + bend * 46 + lean * 6;
  const tipY = ROD_TIP.y + bend * 74;
  const buttX = handX - 34, buttY = handY + 20;
  ctx.strokeStyle = "#4a3520";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(
    handX + 62, handY - 58 + bend * 26,
    tipX, tipY
  );
  ctx.stroke();
  ctx.strokeStyle = "#8a6a44";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(handX + 30, handY - 34 + bend * 12);
  ctx.quadraticCurveTo(handX + 84, handY - 66 + bend * 34, tipX, tipY);
  ctx.stroke();
  // reel
  ctx.fillStyle = "#2e3c48";
  ctx.beginPath();
  ctx.arc(handX - 8, handY + 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c9d4dc";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(handX - 8, handY + 16, 6, t * (state.reeling ? 14 : 0.6), t * (state.reeling ? 14 : 0.6) + 4.2);
  ctx.stroke();

  return { tipX, tipY, handX, handY };
}

export function drawWorld(ctx, state, t) {
  drawSky(ctx, state, t);
  drawWater(ctx, state, t);
  drawSpotProps(ctx, state, t);
}
