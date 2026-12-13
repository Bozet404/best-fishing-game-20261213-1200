// engine.js — the rules of Embercurrent: casting, reading a bite, the fight
// on the line, bait and tackle, the creel, and the length of one day.
// Rendering lives in world.js and hud.js; this file only decides what happens.

import { SPOTS, BAITS, SPECIES, rollSpecies, rollCatch } from "./species.js";
import { WATER_Y } from "./world.js";

export const DAY_SECONDS = 240;

export const UPGRADES = [
  { id: "line", name: "Braided Line", note: "+12 tension before it snaps", costs: [30, 55, 90] },
  { id: "reel", name: "Swift Reel", note: "winds fish in faster", costs: [28, 50, 85] },
  { id: "charm", name: "Heron Charm", note: "rarer fish take notice", costs: [35, 65, 110] },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Embercurrent {
  constructor(seed = 20261213, audio = null) {
    this.rng = mulberry32(seed);
    this.audio = audio;
    this.day = 1;
    this.coins = 46;
    this.baitCounts = [12, 3, 1, 0];
    this.baitIndex = 0;
    this.upgradeLevels = { line: 0, reel: 0, charm: 0 };
    this.spot = 1;
    this.totalCaught = 0;
    this.bestCatch = null;
    this.resetDay();
  }

  resetDay() {
    this.phase = 0.06;
    this.elapsed = 0;
    this.mode = "idle"; // idle|charging|casting|waiting|bite|fighting|landed|dayend
    this.paused = false;
    this.helpOpen = false;
    this.charge = 0;
    this.chargeDir = 1;
    this.aimX = 620;
    this.bobber = null;
    this.hooked = null;
    this.lastCatch = null;
    this.log = [];
    this.creel = [];
    this.caughtToday = 0;
    this.earnedToday = 0;
    this.escapedToday = 0;
    this.wind = 0.2;
    this.windTarget = 0.2;
    this.windTimer = 6;
    this.raining = false;
    this.rainTimer = 34;
    this.rodBend = 0;
    this.anglerLean = 0;
    this.reeling = false;
    this.steer = 0;
    this.message = "Hold mouse or SPACE to charge your cast.";
    this.messageTimer = 6;
    this.particles = [];
    this.ripples = [];
    this.floaters = [];
    this.shadows = [];
    for (let i = 0; i < 8; i++) this.shadows.push(this.newShadow(true));
    this.waitTimer = 0;
    this.nibbleTimer = 0;
    this.biteTimer = 0;
    this.pendingCatch = null;
    this.fight = null;
    this.dayOverPending = false;
  }

  newShadow(anywhere = false) {
    const species = SPECIES[Math.floor(this.rng() * SPECIES.length)];
    const dir = this.rng() < 0.5 ? -1 : 1;
    return {
      species,
      x: anywhere ? 300 + this.rng() * 540 : (dir > 0 ? 270 : 870),
      y: WATER_Y + 90 + this.rng() * 300,
      dir,
      speed: 14 + this.rng() * 26,
      len: 44 + this.rng() * 66,
      swim: this.rng() * 9,
      curious: false,
    };
  }

  say(text, seconds = 4) {
    this.message = text;
    this.messageTimer = seconds;
  }

  get bait() { return BAITS[this.baitIndex]; }
  get creelValue() { return this.creel.reduce((sum, c) => sum + c.value, 0); }
  get dayWorth() { return this.earnedToday + this.creelValue; }
  get tensionCap() { return 100 + this.upgradeLevels.line * 12; }

  splash(x, y, count = 16, colour = "rgba(255,255,255,0.9)") {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (this.rng() - 0.5) * 1.7;
      const sp = 60 + this.rng() * 190;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.55 + this.rng() * 0.5, age: 0, r: 1.6 + this.rng() * 3.2, colour,
      });
    }
    this.ripples.push({ x, y, r: 6, age: 0, life: 1.5 });
  }

  floater(x, y, text, colour = "#ffe9a8") {
    this.floaters.push({ x, y, text, colour, age: 0, life: 1.7 });
  }

  // ---- player actions -----------------------------------------------------

  changeSpot(index) {
    if (index === this.spot) return false;
    if (["charging", "casting", "fighting"].includes(this.mode)) {
      this.say("Finish this cast before moving spots.");
      this.audio?.denied();
      return false;
    }
    this.spot = index;
    this.mode = "idle";
    this.bobber = null;
    this.pendingCatch = null;
    this.shadows = [];
    for (let i = 0; i < 8; i++) this.shadows.push(this.newShadow(true));
    this.say(`${SPOTS[index].name} — ${SPOTS[index].note}`);
    this.audio?.uiClick();
    return true;
  }

  selectBait(index) {
    this.baitIndex = index;
    this.say(`${BAITS[index].name} on the hook. ${BAITS[index].note}`);
    this.audio?.uiClick();
  }

  buyBait(index) {
    const bait = BAITS[index];
    if (this.coins < bait.price) {
      this.say(`Not enough coins for ${bait.name} (${bait.price}). Sell the creel first.`);
      this.audio?.denied();
      return false;
    }
    this.coins -= bait.price;
    this.baitCounts[index] += 3;
    this.baitIndex = index;
    this.say(`Bought 3 × ${bait.name} for ${bait.price} coins.`);
    this.audio?.coin();
    return true;
  }

  buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    const level = this.upgradeLevels[id];
    if (!up || level >= 3) { this.say("That tackle is already the best on the river."); return false; }
    const cost = up.costs[level];
    if (this.coins < cost) {
      this.say(`${up.name} level ${level + 1} costs ${cost} coins — sell some fish.`);
      this.audio?.denied();
      return false;
    }
    this.coins -= cost;
    this.upgradeLevels[id] += 1;
    this.say(`${up.name} level ${level + 1}: ${up.note}.`);
    this.audio?.coin();
    return true;
  }

  sellCreel() {
    if (!this.creel.length) {
      this.say("The creel is empty — catch something first.");
      this.audio?.denied();
      return false;
    }
    const value = this.creelValue;
    const count = this.creel.length;
    this.coins += value;
    this.earnedToday += value;
    this.creel = [];
    this.say(`Sold ${count} fish for ${value} coins. The day is worth ${this.dayWorth}.`);
    this.floater(1060, 150, `+${value} coins`, "#ffd696");
    this.audio?.coin();
    return true;
  }

  beginCharge() {
    if (this.paused || this.helpOpen) return false;
    if (this.mode === "landed") { this.dismissCatch(); return true; }
    if (this.mode !== "idle") return false;
    if (this.baitCounts[this.baitIndex] <= 0) {
      const fallback = this.baitCounts.findIndex((n) => n > 0);
      if (fallback < 0) {
        this.say("Out of bait! Buy more in the shop panel (keys 5–8).");
        this.audio?.denied();
        return false;
      }
      this.baitIndex = fallback;
      this.say(`Out of that bait — ${this.bait.name} it is.`);
    }
    this.mode = "charging";
    this.charge = 0;
    this.chargeDir = 1;
    return true;
  }

  releaseCast() {
    if (this.mode !== "charging") return false;
    const power = Math.max(8, this.charge);
    this.baitCounts[this.baitIndex] -= 1;
    const drift = this.wind * 46;
    const targetX = Math.min(848, Math.max(330, 330 + (power / 100) * 500 + drift));
    const targetY = 356 + (power / 100) * 176;
    this.bobber = {
      x: 272, y: 196, sx: 272, sy: 196, tx: targetX, ty: targetY,
      t: 0, dur: 0.55 + power / 220, power, dip: 0, settled: false,
    };
    this.mode = "casting";
    this.rodBend = 0.55;
    this.audio?.castWhoosh();
    return true;
  }

  depthRing() {
    if (!this.bobber) return 0;
    if (this.bobber.tx < 500) return 0;
    if (this.bobber.tx < 680) return 0.55;
    return 1;
  }

  scheduleBite() {
    const ring = this.depthRing();
    const spotBonus = SPOTS[this.spot].deepBonus;
    const base = 2.4 + this.rng() * 4.6;
    this.waitTimer = base / (this.bait.bite * (1 + ring * 0.25 + spotBonus * 0.15));
    this.nibblesLeft = Math.floor(this.rng() * 3);
    this.nibbleTimer = this.waitTimer * (0.35 + this.rng() * 0.3);
    const luck = this.bait.luck + this.upgradeLevels.charm * 0.28;
    const species = rollSpecies(this.rng, this.spot, luck, ring, this.phase);
    this.pendingCatch = rollCatch(this.rng, species);
    const shadow = this.shadows[0];
    shadow.species = species;
    shadow.len = 58 + species.rarity * 13 + this.rng() * 22;
    shadow.curious = true;
  }

  strike() {
    if (this.mode === "bite") {
      this.mode = "fighting";
      const c = this.pendingCatch;
      this.fight = {
        catch: c,
        distance: 0.72 + c.species.fight * 0.18,
        tension: 34,
        dir: this.rng() < 0.5 ? -1 : 1,
        dirTimer: 1.1 + this.rng() * 1.4,
        slackTimer: 0,
        x: this.bobber.x, y: this.bobber.y + 46,
        leap: 0, leapTimer: 2.2, age: 0,
      };
      this.hooked = c;
      this.say(`Hooked! A ${c.species.name} — hold to reel, steer with A / D.`, 5);
      this.splash(this.bobber.x, this.bobber.y, 26);
      this.audio?.hookSet();
      return true;
    }
    if (this.mode === "waiting") {
      this.mode = "idle";
      this.escapedToday += 1;
      this.say("Too soon — you struck at a nibble and scared it off. Wait for the big dip.");
      this.splash(this.bobber.x, this.bobber.y, 12);
      this.bobber = null;
      this.pendingCatch = null;
      this.audio?.escape();
      return true;
    }
    return false;
  }

  loseFish(reason) {
    this.escapedToday += 1;
    this.mode = "idle";
    this.fight = null;
    this.hooked = null;
    this.bobber = null;
    this.pendingCatch = null;
    this.rodBend = 0;
    this.say(reason, 5);
    if (this.dayOverPending) this.endDay();
  }

  landFish() {
    const c = this.fight.catch;
    this.mode = "landed";
    this.lastCatch = c;
    this.caughtToday += 1;
    this.totalCaught += 1;
    this.creel.push(c);
    this.log.unshift(c);
    if (!this.bestCatch || c.value > this.bestCatch.value) this.bestCatch = c;
    this.fight = null;
    this.hooked = null;
    this.bobber = null;
    this.pendingCatch = null;
    this.rodBend = 0.25;
    this.splash(330, 420, 34, "rgba(255,240,200,0.95)");
    this.floater(430, 300, `+${c.value} coins in the creel`, "#ffe9a8");
    this.say(`${c.species.name} landed — ${c.weightKg.toFixed(2)} kg, worth ${c.value} coins.`);
    this.audio?.landed(c.species.rarity);
  }

  dismissCatch() {
    if (this.mode !== "landed") return false;
    this.mode = "idle";
    this.rodBend = 0;
    if (this.dayOverPending) { this.endDay(); return true; }
    this.say("Cast again — the light is changing and so are the fish.");
    return true;
  }

  endDay() {
    this.mode = "dayend";
    this.dayOverPending = false;
    this.bobber = null;
    this.fight = null;
    this.audio?.dayBell();
  }

  nextDay() {
    this.day += 1;
    const keep = {
      coins: this.coins, baitCounts: this.baitCounts, baitIndex: this.baitIndex,
      upgradeLevels: this.upgradeLevels, spot: this.spot,
      totalCaught: this.totalCaught, bestCatch: this.bestCatch,
    };
    this.resetDay();
    Object.assign(this, keep);
    this.say(`Day ${this.day} on the reedwater. Yesterday's tackle, today's fish.`);
    this.audio?.uiClick();
  }

  restartDay() {
    const keep = {
      day: this.day, coins: this.coins, baitCounts: this.baitCounts,
      baitIndex: this.baitIndex, upgradeLevels: this.upgradeLevels,
      spot: this.spot, totalCaught: this.totalCaught, bestCatch: this.bestCatch,
    };
    this.resetDay();
    Object.assign(this, keep);
    this.say("A fresh start to the same day — creel emptied, light reset.");
    this.audio?.uiClick();
  }

  // ---- simulation ---------------------------------------------------------

  update(dt) {
    if (this.frozen) {
      // a staged screenshot moment: splash and ripples live, the moment holds
      for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
      this.particles = this.particles.filter((p) => p.age < p.life);
      for (const r of this.ripples) { r.age += dt; r.r += dt * 52; }
      this.ripples = this.ripples.filter((r) => r.age < r.life);
      return;
    }
    if (this.paused || this.helpOpen) return;
    this.messageTimer = Math.max(0, this.messageTimer - dt);

    if (this.mode !== "dayend") {
      this.elapsed += dt;
      this.phase = Math.min(1, 0.06 + (this.elapsed / DAY_SECONDS) * 0.94);
      if (this.elapsed >= DAY_SECONDS && !this.dayOverPending) {
        if (["fighting", "landed", "bite"].includes(this.mode)) {
          this.dayOverPending = true;
          this.say("Last light! Finish this fish, then the day is done.", 6);
        } else {
          this.endDay();
        }
      }
    }

    // weather: wind wanders, rain showers pass through and wake the fish
    this.windTimer -= dt;
    if (this.windTimer <= 0) {
      this.windTimer = 5 + this.rng() * 7;
      this.windTarget = (this.rng() * 2 - 1) * 0.9;
    }
    this.wind += (this.windTarget - this.wind) * dt * 0.5;
    this.rainTimer -= dt;
    if (this.rainTimer <= 0) {
      this.raining = !this.raining;
      this.rainTimer = this.raining ? 14 + this.rng() * 10 : 30 + this.rng() * 36;
      if (this.raining) this.say("A shower passes — rain on the water wakes the fish up.");
    }

    // ambient fish shadows
    for (const s of this.shadows) {
      s.swim += dt * (3 + s.speed * 0.12);
      if (s.curious && this.bobber && this.mode === "waiting") {
        const tx = this.bobber.x + Math.sin(s.swim * 0.4) * 46;
        const ty = this.bobber.y + 52;
        s.x += (tx - s.x) * dt * 0.9;
        s.y += (ty - s.y) * dt * 0.9;
        s.dir = tx >= s.x ? 1 : -1;
      } else {
        s.x += s.dir * s.speed * dt;
        s.y += Math.sin(s.swim * 0.55) * dt * 7;
        if (s.x < 262 || s.x > 884) Object.assign(s, this.newShadow(false));
      }
    }

    // particles, ripples, floaters
    for (const p of this.particles) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const r of this.ripples) { r.age += dt; r.r += dt * 52; }
    this.ripples = this.ripples.filter((r) => r.age < r.life);
    for (const f of this.floaters) { f.age += dt; f.y -= dt * 34; }
    this.floaters = this.floaters.filter((f) => f.age < f.life);

    if (this.mode === "charging") {
      this.charge += this.chargeDir * dt * 118;
      if (this.charge >= 100) { this.charge = 100; this.chargeDir = -1; }
      if (this.charge <= 0) { this.charge = 0; this.chargeDir = 1; }
      this.rodBend = 0.18 + (this.charge / 100) * 0.4;
    } else if (this.mode === "casting" && this.bobber) {
      const b = this.bobber;
      b.t += dt / b.dur;
      const t = Math.min(1, b.t);
      b.x = b.sx + (b.tx - b.sx) * t;
      b.y = b.sy + (b.ty - b.sy) * t - Math.sin(t * Math.PI) * 150;
      this.rodBend = Math.max(0.08, this.rodBend - dt * 1.4);
      if (t >= 1) {
        b.x = b.tx; b.y = b.ty; b.settled = true;
        this.mode = "waiting";
        this.splash(b.x, b.y, 14);
        this.audio?.plop();
        const ring = this.depthRing();
        this.say(ring === 1 ? "Deep water. Big shadows live out there."
          : ring > 0 ? "Mid-water cast. Watch the bobber, not the sky."
          : "Shallow cast — quick little fish, quick little bites.");
        this.scheduleBite();
      }
    } else if (this.mode === "waiting" && this.bobber) {
      const b = this.bobber;
      b.dip = Math.max(0, b.dip - dt * 26);
      this.waitTimer -= dt * (this.raining ? 1.45 : 1);
      this.nibbleTimer -= dt;
      if (this.nibblesLeft > 0 && this.nibbleTimer <= 0 && this.waitTimer > 0.7) {
        this.nibblesLeft -= 1;
        this.nibbleTimer = 0.8 + this.rng() * 1.3;
        b.dip = 7;
        this.ripples.push({ x: b.x, y: b.y, r: 5, age: 0, life: 1.1 });
        this.audio?.nibble();
        this.say("A nibble… not yet. The real bite pulls it under.", 2.2);
      }
      if (this.waitTimer <= 0) {
        this.mode = "bite";
        const rarity = this.pendingCatch?.species.rarity || 1;
        this.biteTimer = 1.05 - rarity * 0.09;
        b.dip = 17;
        this.splash(b.x, b.y, 20);
        this.floater(b.x, b.y - 54, "!", "#ffdf6b");
        this.say("NOW! Click or press SPACE to strike!", 1.4);
        this.audio?.bite();
      }
    } else if (this.mode === "bite" && this.bobber) {
      this.bobber.dip = 15 + Math.sin(this.biteTimer * 26) * 4;
      this.biteTimer -= dt;
      if (this.biteTimer <= 0) {
        const name = this.pendingCatch?.species.name || "fish";
        this.escapedToday += 1;
        this.mode = "idle";
        this.bobber = null;
        this.pendingCatch = null;
        this.say(`Too slow — the ${name} spat the hook and took the bait.`);
        this.audio?.escape();
        if (this.dayOverPending) this.endDay();
      }
    } else if (this.mode === "fighting" && this.fight) {
      this.updateFight(dt);
    } else {
      this.rodBend = Math.max(0, this.rodBend - dt * 0.8);
      this.anglerLean *= Math.max(0, 1 - dt * 3);
    }
  }

  updateFight(dt) {
    const f = this.fight;
    const species = f.catch.species;
    f.age += dt;
    f.dirTimer -= dt;
    if (f.dirTimer <= 0) {
      f.dirTimer = 0.9 + this.rng() * 1.5;
      f.dir = [-1, 0, 1][Math.floor(this.rng() * 3)];
      if (f.dir !== 0) this.splash(f.x, WATER_Y + 120 + f.distance * 160, 7);
    }
    const steerMatch = this.steer !== 0 && this.steer === f.dir;
    const steerWrong = this.steer !== 0 && f.dir !== 0 && this.steer !== f.dir;

    if (this.reeling) {
      const pull = 0.105 + this.upgradeLevels.reel * 0.02;
      f.distance -= dt * pull * (1 - species.fight * 0.42) * (steerMatch ? 1.18 : 1);
      let gain = 24 + species.fight * 34;
      if (steerMatch) gain *= 0.45;
      if (steerWrong) gain *= 1.45;
      if (f.dir !== 0) gain += 7;
      f.tension += dt * gain;
      if (Math.random() < dt * 9) this.audio?.reelClick();
    } else {
      f.tension -= dt * 40;
      f.distance += dt * 0.02 * (0.5 + species.fight) * (f.dir !== 0 ? 1.5 : 0.7);
    }
    f.distance = Math.min(1.02, f.distance);
    f.tension = Math.max(0, f.tension);
    this.rodBend = 0.3 + (f.tension / this.tensionCap) * 0.65;
    this.anglerLean = this.steer * 0.7 + (this.reeling ? 0.25 : 0);

    // where the fish is drawn: distance maps across the water, runs pull sideways
    const targetX = 318 + f.distance * 500 + f.dir * 34;
    const targetY = 452 + f.distance * 130 + Math.sin(f.age * 2.1) * 16;
    f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
    f.y += (targetY - f.y) * Math.min(1, dt * 3.2);

    // leaps when it is close and angry
    f.leapTimer -= dt;
    if (f.leapTimer <= 0 && f.distance < 0.42) {
      f.leap = 1;
      f.leapTimer = 2.4 + this.rng() * 2.4;
      this.splash(f.x, f.y - 30, 22);
      this.audio?.splash(false);
    }
    f.leap = Math.max(0, f.leap - dt * 1.5);

    if (f.tension >= this.tensionCap) {
      this.splash(f.x, f.y - 20, 24);
      this.audio?.snap();
      this.loseFish(`SNAP! The line gave way — ease off when the tension bar reddens. The ${species.name} is gone.`);
      return;
    }
    if (f.tension < 5) {
      f.slackTimer += dt;
      if (f.slackTimer > 1.1) this.say("Slack line! Reel gently or it will shake the hook.", 1.2);
      if (f.slackTimer > 2.6) {
        this.audio?.escape();
        this.loseFish(`It shook free on a slack line. Keep some tension on a ${species.name}.`);
        return;
      }
    } else {
      f.slackTimer = 0;
    }
    if (f.distance <= 0.02) this.landFish();
  }

  // Deterministic staged scenes for screenshots (?shot=1..4). These use the
  // real state and renderer; they only set up a moment worth photographing.
  stage(n) {
    const byId = (id) => SPECIES.find((s) => s.id === id);
    const mk = (id, t) => {
      const species = byId(id);
      return {
        species,
        weightKg: species.weightKg[0] + t * (species.weightKg[1] - species.weightKg[0]),
        lengthCm: species.lengthCm[0] + t * (species.lengthCm[1] - species.lengthCm[0]),
        value: Math.round(species.value * (0.55 + t * 1.5)),
        trophy: t > 0.82,
      };
    };
    if (n === 1) {
      // cover: ember dusk, a Sun Carp leaping on a taut line, ledger filling
      this.spot = 1; this.phase = 0.74; this.elapsed = 168;
      this.coins = 88; this.caughtToday = 5; this.earnedToday = 41;
      this.log = [mk("koi", 0.62), mk("perch", 0.55), mk("bream", 0.48), mk("tench", 0.4), mk("minnow", 0.7)];
      this.creel = [this.log[0], this.log[1]];
      this.baitCounts = [9, 4, 2, 1]; this.baitIndex = 1;
      this.upgradeLevels = { line: 1, reel: 1, charm: 0 };
      const c = mk("carp", 0.86);
      this.mode = "fighting";
      this.bobber = { x: 612, y: 512, tx: 612, ty: 512, dip: 14, settled: true, power: 62 };
      this.fight = { catch: c, distance: 0.34, tension: 63, dir: 1, dirTimer: 2, slackTimer: 0, x: 560, y: 520, leap: 0.82, leapTimer: 3, age: 4 };
      this.hooked = c; this.rodBend = 0.82; this.anglerLean = 0.6; this.reeling = true; this.steer = 1;
      this.say("A Sun Carp runs for the lotus — steer right and ease the tension!");
      this.splash(560, 500, 30, "rgba(255,240,200,0.95)");
    } else if (n === 2) {
      // the bite at the fallen jetty, heron watching, bobber pulled under
      this.spot = 2; this.phase = 0.42; this.elapsed = 92;
      this.coins = 57; this.caughtToday = 3; this.earnedToday = 24;
      this.log = [mk("pike", 0.58), mk("perch", 0.44), mk("bream", 0.66)];
      this.creel = [this.log[0]];
      this.baitCounts = [10, 3, 1, 0]; this.baitIndex = 0;
      this.mode = "bite";
      this.pendingCatch = mk("pike", 0.74);
      this.bobber = { x: 648, y: 486, tx: 648, ty: 486, dip: 17, settled: true, power: 68 };
      this.biteTimer = 0.8;
      this.shadows[0].species = byId("pike");
      this.shadows[0].x = 612; this.shadows[0].y = 548; this.shadows[0].len = 118; this.shadows[0].dir = 1; this.shadows[0].curious = true;
      this.say("NOW! Click or press SPACE to strike!", 9);
      this.splash(648, 486, 22);
      this.floater(648, 424, "!", "#ffdf6b");
    } else if (n === 3) {
      // landed card: a legendary catch over the lotus pool
      this.spot = 1; this.phase = 0.63; this.elapsed = 141;
      this.coins = 73; this.caughtToday = 6; this.earnedToday = 58;
      const c = mk("arowana", 0.9);
      this.log = [c, mk("koi", 0.7), mk("carp", 0.52), mk("tench", 0.61), mk("perch", 0.38), mk("minnow", 0.5)];
      this.creel = [c, this.log[1]];
      this.lastCatch = c;
      this.mode = "landed";
      this.baitCounts = [8, 2, 1, 2]; this.baitIndex = 3;
      this.upgradeLevels = { line: 1, reel: 0, charm: 1 };
      this.rodBend = 0.3;
      this.say("Golden Arowana landed — a fish of the deep channel, in the lotus pool!");
      this.splash(330, 430, 30, "rgba(255,240,200,0.95)");
    } else if (n === 4) {
      // day's end at the deep channel: the ledger tells the whole story
      this.spot = 3; this.phase = 0.97; this.elapsed = DAY_SECONDS;
      this.coins = 164; this.caughtToday = 9; this.earnedToday = 118; this.escapedToday = 2;
      this.log = [mk("sturgeon", 0.78), mk("catfish", 0.66), mk("eel", 0.57), mk("carp", 0.71),
        mk("pike", 0.49), mk("bream", 0.62), mk("perch", 0.8), mk("tench", 0.44), mk("minnow", 0.9)];
      this.creel = [this.log[0], this.log[1]];
      this.bestCatch = this.log[0];
      this.baitCounts = [5, 2, 1, 1]; this.baitIndex = 2;
      this.upgradeLevels = { line: 2, reel: 1, charm: 1 };
      this.mode = "dayend";
      this.say("First stars. The creel is heavy and the river keeps its secrets.");
    }
    this.messageTimer = 99;
    this.frozen = true;
  }
}
