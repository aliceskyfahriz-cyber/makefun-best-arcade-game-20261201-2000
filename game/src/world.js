// Starlight Salvage — the simulation. The ship, the cores, the mines, the
// wreckage, the waves and the score all live here; nothing here draws.
import { COMBO, CORE, LIVES, INVULN_SECONDS, PULSE, SHIP, VIEW_HEIGHT, VIEW_WIDTH, waveCounts } from './config.js';
import { clamp, createRng, distance, range, rangeInt } from './random.js';
import { playExplosion, playGoldPickup, playPickup, playPulse, playWaveClear } from './audio.js';

const PLAY_MARGIN = 44;

export function createWorld(seed) {
  const rng = createRng(seed);
  const world = {
    rng,
    seed,
    time: 0,
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    energy: 100,
    waveState: 'intro', // 'intro' | 'play' | 'clear'
    waveTimer: 0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    over: false,
    stats: { bestCombo: 0, coresCollected: 0, nearMisses: 0, minesPulsed: 0 },
    ship: freshShip(),
    cores: [],
    mines: [],
    wrecks: [],
    particles: [],
    popups: [],
    stars: [],
  };
  for (let i = 0; i < 90; i += 1) {
    world.stars.push({
      x: rng() * VIEW_WIDTH,
      y: rng() * VIEW_HEIGHT,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      depth: 0.2 + rng() * 0.8,
    });
  }
  startWave(world, 1);
  return world;
}

function freshShip() {
  return {
    x: VIEW_WIDTH / 2,
    y: VIEW_HEIGHT - 130,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: SHIP.radius,
    invuln: 0,
    thrusting: false,
  };
}

function farFromShip(rng, ship, minDistance) {
  for (let tries = 0; tries < 40; tries += 1) {
    const x = range(rng, 60, VIEW_WIDTH - 60);
    const y = range(rng, 90, VIEW_HEIGHT - 90);
    if (distance(x, y, ship.x, ship.y) > minDistance) return { x, y };
  }
  return { x: range(rng, 60, VIEW_WIDTH - 60), y: range(rng, 90, VIEW_HEIGHT - 90) };
}

export function startWave(world, wave) {
  const counts = waveCounts(wave);
  const { rng, ship } = world;
  world.wave = wave;
  world.waveState = 'intro';
  world.waveTimer = 1.6;
  world.banner = `WAVE ${wave}`;
  world.bannerTimer = 1.6;
  world.cores = [];
  world.mines = [];
  world.wrecks = [];

  for (let i = 0; i < counts.mines; i += 1) {
    const p = farFromShip(rng, ship, 220);
    world.mines.push({
      x: p.x,
      y: p.y,
      vx: range(rng, -counts.mineSpeed, counts.mineSpeed),
      vy: range(rng, -counts.mineSpeed, counts.mineSpeed),
      radius: 17,
      spin: range(rng, -1.4, 1.4),
      angle: rng() * Math.PI * 2,
      pulse: rng() * Math.PI * 2,
      nearMissed: false,
    });
  }
  for (let i = 0; i < counts.cores; i += 1) {
    const gold = i < counts.goldCores;
    let p;
    if (gold && world.mines.length > 0) {
      // Hot cores sit beside a mine: the risk is the price of the reward.
      const mine = world.mines[rangeInt(rng, 0, world.mines.length - 1)];
      p = {
        x: clamp(mine.x + range(rng, -70, 70), 40, VIEW_WIDTH - 40),
        y: clamp(mine.y + range(rng, -70, 70), 70, VIEW_HEIGHT - 40),
      };
    } else {
      p = farFromShip(rng, ship, 160);
    }
    world.cores.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      radius: 12,
      gold,
      bob: rng() * Math.PI * 2,
      value: gold ? CORE.goldValue : CORE.cyanValue,
    });
  }
  for (let i = 0; i < counts.wrecks; i += 1) {
    const p = farFromShip(rng, ship, 260);
    world.wrecks.push({
      x: p.x,
      y: p.y,
      vx: range(rng, -counts.wreckSpeed, counts.wreckSpeed),
      vy: range(rng, -counts.wreckSpeed, counts.wreckSpeed),
      radius: rangeInt(rng, 22, 34),
      angle: rng() * Math.PI * 2,
      spin: range(rng, -0.9, 0.9),
      points: rangeInt(rng, 5, 7),
      wobble: rng() * Math.PI * 2,
    });
  }
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const velocity = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function raiseCombo(world) {
  world.combo = Math.min(world.combo + 1, COMBO.max);
  world.comboTimer = COMBO.windowSeconds;
  if (world.combo > world.stats.bestCombo) world.stats.bestCombo = world.combo;
}

function collectCore(world, index) {
  const core = world.cores[index];
  raiseCombo(world);
  const points = core.value * Math.max(1, world.combo);
  world.score += points;
  world.stats.coresCollected += 1;
  addPopup(world, core.x, core.y - 18, `+${points}`, core.gold ? '#ffc93c' : '#37f2ff');
  burst(world, core.x, core.y, core.gold ? '#ffc93c' : '#37f2ff', core.gold ? 22 : 12, 190);
  if (core.gold) playGoldPickup();
  else playPickup(world.combo);
  world.cores.splice(index, 1);
  if (world.cores.length === 0 && world.waveState === 'play') {
    clearWave(world);
  }
}

function clearWave(world) {
  const bonus = waveCounts(world.wave).clearBonus;
  world.score += bonus;
  world.waveState = 'clear';
  world.waveTimer = 2.2;
  world.banner = `WAVE ${world.wave} CLEAR  +${bonus}`;
  world.bannerTimer = 2.2;
  playWaveClear();
}

function destroyMine(world, index, byPulse) {
  const mine = world.mines[index];
  burst(world, mine.x, mine.y, '#ff4d6d', 18, 240);
  if (byPulse) {
    world.score += PULSE.mineScore;
    world.stats.minesPulsed += 1;
    addPopup(world, mine.x, mine.y - 18, `+${PULSE.mineScore}`, '#ff8fa3');
  }
  world.mines.splice(index, 1);
}

export function firePulse(world) {
  if (world.energy < PULSE.cost || world.waveState !== 'play') return false;
  world.energy = 0;
  const { ship } = world;
  burst(world, ship.x, ship.y, '#7dd7ff', 30, 420);
  for (let i = world.mines.length - 1; i >= 0; i -= 1) {
    const mine = world.mines[i];
    if (distance(ship.x, ship.y, mine.x, mine.y) <= PULSE.radius + mine.radius) {
      destroyMine(world, i, true);
    }
  }
  world.shake = Math.max(world.shake, 6);
  playPulse();
  return true;
}

function loseLife(world, x, y) {
  const { ship } = world;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.shake = 14;
  burst(world, x, y, '#ff4d6d', 34, 320);
  burst(world, x, y, '#e8f6ff', 18, 200);
  playExplosion();
  if (world.lives <= 0) {
    world.over = true;
    return;
  }
  ship.x = VIEW_WIDTH / 2;
  ship.y = VIEW_HEIGHT - 130;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.invuln = INVULN_SECONDS;
}

function updateShip(world, input, dt) {
  const { ship } = world;
  const axis = input.moveAxis();
  ship.thrusting = false;
  if (axis) {
    ship.vx += axis.x * SHIP.thrust * dt;
    ship.vy += axis.y * SHIP.thrust * dt;
    ship.thrusting = true;
  } else if (input.mouse.down) {
    // Hold the mouse to steer the skiff toward the cursor.
    const dx = input.mouse.x - ship.x;
    const dy = input.mouse.y - ship.y;
    const len = Math.hypot(dx, dy);
    if (len > 12) {
      ship.vx += (dx / len) * SHIP.thrust * dt;
      ship.vy += (dy / len) * SHIP.thrust * dt;
      ship.thrusting = true;
    }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  // Exponential drag so the skiff glides instead of stopping dead.
  const drag = Math.pow(SHIP.drag, dt * 60);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x = clamp(ship.x + ship.vx * dt, PLAY_MARGIN, VIEW_WIDTH - PLAY_MARGIN);
  ship.y = clamp(ship.y + ship.vy * dt, PLAY_MARGIN + 28, VIEW_HEIGHT - PLAY_MARGIN);
  if (ship.x === PLAY_MARGIN || ship.x === VIEW_WIDTH - PLAY_MARGIN) ship.vx = 0;
  if (ship.y === PLAY_MARGIN + 28 || ship.y === VIEW_HEIGHT - PLAY_MARGIN) ship.vy = 0;
  if (speed > 24) {
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += clamp(diff, -SHIP.turnRate * dt, SHIP.turnRate * dt);
  }
  if (ship.invuln > 0) ship.invuln -= dt;
}

function updateCores(world, dt) {
  const { ship } = world;
  for (let i = world.cores.length - 1; i >= 0; i -= 1) {
    const core = world.cores[i];
    core.bob += dt * 3;
    const d = distance(core.x, core.y, ship.x, ship.y);
    if (d < CORE.magnetRadius && d > 1) {
      core.vx += ((ship.x - core.x) / d) * CORE.magnetPull * dt;
      core.vy += ((ship.y - core.y) / d) * CORE.magnetPull * dt;
    }
    core.vx *= Math.pow(0.9, dt * 60);
    core.vy *= Math.pow(0.9, dt * 60);
    core.x += core.vx * dt;
    core.y += core.vy * dt;
    if (d < CORE.collectRadius + ship.radius) collectCore(world, i);
  }
}

function updateMines(world, dt) {
  const { ship } = world;
  for (let i = world.mines.length - 1; i >= 0; i -= 1) {
    const mine = world.mines[i];
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.angle += mine.spin * dt;
    mine.pulse += dt * 4;
    if (mine.x < 30 || mine.x > VIEW_WIDTH - 30) mine.vx *= -1;
    if (mine.y < 70 || mine.y > VIEW_HEIGHT - 30) mine.vy *= -1;
    const d = distance(mine.x, mine.y, ship.x, ship.y);
    // A close shave pays for the risk, once per mine.
    if (!mine.nearMissed && d < 52 && d > mine.radius + ship.radius) {
      mine.nearMissed = true;
      world.score += 5;
      world.stats.nearMisses += 1;
      addPopup(world, ship.x, ship.y - 26, 'CLOSE +5', '#ffe66d');
    }
    if (ship.invuln <= 0 && d < mine.radius + ship.radius - 4) {
      destroyMine(world, i, false);
      loseLife(world, mine.x, mine.y);
      if (world.over) return;
    }
  }
}

function updateWrecks(world, dt) {
  const { ship } = world;
  for (const wreck of world.wrecks) {
    wreck.x += wreck.vx * dt;
    wreck.y += wreck.vy * dt;
    wreck.angle += wreck.spin * dt;
    wreck.wobble += dt * 2;
    if (wreck.x < 30 || wreck.x > VIEW_WIDTH - 30) wreck.vx *= -1;
    if (wreck.y < 70 || wreck.y > VIEW_HEIGHT - 30) wreck.vy *= -1;
    const d = distance(wreck.x, wreck.y, ship.x, ship.y);
    if (ship.invuln <= 0 && d < wreck.radius * 0.82 + ship.radius - 4) {
      loseLife(world, wreck.x, wreck.y);
      if (world.over) return;
    }
  }
}

function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.92, dt * 60);
    p.vy *= Math.pow(0.92, dt * 60);
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const p = world.popups[i];
    p.y -= 34 * dt;
    p.life -= dt;
    if (p.life <= 0) world.popups.splice(i, 1);
  }
}

// One fixed step of the game. Returns nothing; the caller reads world.over.
export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.energy < 100) world.energy = Math.min(100, world.energy + PULSE.regen * dt);
  updateParticles(world, dt);

  if (world.waveState === 'intro') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) world.waveState = 'play';
    return;
  }
  if (world.waveState === 'clear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
    return;
  }
  if (world.over) return;

  if (input.wasPressed('Space') || input.wasClicked()) firePulse(world);
  updateShip(world, input, dt);
  updateCores(world, dt);
  if (world.over) return;
  updateMines(world, dt);
  if (world.over) return;
  updateWrecks(world, dt);
}
