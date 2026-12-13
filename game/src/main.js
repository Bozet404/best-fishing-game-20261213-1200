// main.js — boot, input and the frame loop for Embercurrent.
// Mouse and keyboard both play the whole game: hold to charge and reel,
// click to strike, steer with A/D or by moving the mouse during a fight.

import { Embercurrent } from "./engine.js";
import { RiverAudio } from "./audio.js";
import { drawWorld } from "./world.js";
import { BUTTONS, drawPanel, drawSceneEntities, drawOverlays } from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = new RiverAudio();

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261213;
const game = new Embercurrent(seed, audio);
const shot = Number(params.get("shot"));
if (shot >= 1 && shot <= 4) game.stage(shot);

const mouse = { x: 0, y: 0, down: false };
const keys = new Set();
let holdingAction = false;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

function buttonAt(x, y) {
  for (let i = BUTTONS.length - 1; i >= 0; i--) {
    const b = BUTTONS[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function runAction(action) {
  audio.wake();
  if (action.startsWith("spot:")) game.changeSpot(Number(action.slice(5)));
  else if (action.startsWith("bait:")) game.selectBait(Number(action.slice(5)));
  else if (action.startsWith("buybait:")) game.buyBait(Number(action.slice(8)));
  else if (action.startsWith("upgrade:")) game.buyUpgrade(action.slice(8));
  else if (action === "sell") game.sellCreel();
  else if (action === "pause") { game.paused = !game.paused; audio.uiClick(); }
  else if (action === "mute") { audio.toggleMute(); }
  else if (action === "help") { game.helpOpen = true; audio.uiClick(); }
  else if (action === "closehelp") { game.helpOpen = false; audio.uiClick(); }
  else if (action === "restart") game.restartDay();
  else if (action === "nextday") game.nextDay();
  else if (action === "dismiss") game.dismissCatch();
}

// One press, whatever the moment asks for: charge, strike, or reel.
function pressAction() {
  audio.wake();
  if (game.helpOpen) return;
  if (game.mode === "bite" || game.mode === "waiting") { game.strike(); return; }
  if (game.mode === "landed") { game.dismissCatch(); return; }
  if (game.mode === "dayend") { game.nextDay(); return; }
  if (game.mode === "fighting") { game.reeling = true; holdingAction = true; return; }
  if (game.beginCharge()) holdingAction = true;
}

function releaseAction() {
  if (game.mode === "charging") game.releaseCast();
  game.reeling = false;
  holdingAction = false;
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.focus();
  const p = canvasPoint(event);
  mouse.x = p.x; mouse.y = p.y; mouse.down = true;
  const b = buttonAt(p.x, p.y);
  if (b && b.action !== "cast") { runAction(b.action); return; }
  if (p.x < 880 || (b && b.action === "cast")) pressAction();
});
canvas.addEventListener("pointerup", () => {
  mouse.down = false;
  if (holdingAction || game.mode === "charging") releaseAction();
});
canvas.addEventListener("pointerleave", () => {
  mouse.down = false;
  if (holdingAction) releaseAction();
});
canvas.addEventListener("pointermove", (event) => {
  const p = canvasPoint(event);
  mouse.x = p.x; mouse.y = p.y;
  game.aimX = p.x;
  // steering with the mouse while a fish runs
  if (game.mode === "fighting" && game.fight) {
    if (p.x < game.fight.x - 70) game.steer = keys.has("d") ? 1 : -1;
    else if (p.x > game.fight.x + 70) game.steer = keys.has("a") ? -1 : 1;
    else if (!keys.has("a") && !keys.has("d")) game.steer = 0;
  }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  audio.wake();
  if (key === " " || key === "enter") pressAction();
  else if (key >= "1" && key <= "4") game.changeSpot(Number(key) - 1);
  else if (key >= "5" && key <= "8") game.buyBait(Number(key) - 5);
  else if (key === "a" || key === "arrowleft") game.steer = -1;
  else if (key === "d" || key === "arrowright") game.steer = 1;
  else if (key === "b") game.buyBait(game.baitIndex);
  else if (key === "l") game.sellCreel();
  else if (key === "p") game.paused = !game.paused;
  else if (key === "m") audio.toggleMute();
  else if (key === "h") game.helpOpen = !game.helpOpen;
  else if (key === "r") game.restartDay();
  else if (key === "escape") {
    if (game.helpOpen) game.helpOpen = false;
    else game.paused = !game.paused;
  }
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === " " || key === "enter") releaseAction();
  if ((key === "a" || key === "arrowleft") && game.steer === -1) game.steer = keys.has("d") ? 1 : 0;
  if ((key === "d" || key === "arrowright") && game.steer === 1) game.steer = keys.has("a") ? -1 : 0;
});

let last = performance.now();
let clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  game.update(dt);
  drawWorld(ctx, game, clock);
  drawPanel(ctx, game, clock, mouse, audio); // clears and rebuilds BUTTONS
  drawSceneEntities(ctx, game, clock, mouse);
  drawOverlays(ctx, game, clock, mouse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// a small handle for automated play-testing; harmless in normal play
window.__embercurrent = { game, audio, buttons: BUTTONS };
