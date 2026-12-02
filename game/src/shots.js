// Deterministic scenes for screenshots. `?shot=start|play|wave|over&seed=7`
// builds one fixed scene from the seeded RNG and renders it once, so a
// headless screenshot is a real render of the game's own code, stable
// across runs. Shot mode never starts the game loop.
import { createWorld, startWave } from './world.js';
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { range } from './random.js';

function scatterCores(world, count, goldEvery) {
  const { rng } = world;
  for (let i = 0; i < count; i += 1) {
    world.cores.push({
      x: range(rng, 80, VIEW_WIDTH - 80),
      y: range(rng, 130, VIEW_HEIGHT - 120),
      vx: 0,
      vy: 0,
      radius: 12,
      gold: goldEvery > 0 && i % goldEvery === 0,
      bob: rng() * Math.PI * 2,
      value: goldEvery > 0 && i % goldEvery === 0 ? 50 : 10,
    });
  }
}

function scatterMines(world, count) {
  const { rng, ship } = world;
  for (let i = 0; i < count; i += 1) {
    let x;
    let y;
    do {
      x = range(rng, 90, VIEW_WIDTH - 90);
      y = range(rng, 130, VIEW_HEIGHT - 130);
    } while (Math.hypot(x - ship.x, y - ship.y) < 190);
    world.mines.push({
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 17,
      spin: 0.8,
      angle: rng() * Math.PI * 2,
      pulse: rng() * Math.PI * 2,
      nearMissed: false,
    });
  }
}

function scatterWrecks(world, count) {
  const { rng, ship } = world;
  for (let i = 0; i < count; i += 1) {
    let x;
    let y;
    do {
      x = range(rng, 90, VIEW_WIDTH - 90);
      y = range(rng, 130, VIEW_HEIGHT - 130);
    } while (Math.hypot(x - ship.x, y - ship.y) < 220);
    world.wrecks.push({
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 26,
      angle: rng() * Math.PI * 2,
      spin: 0.5,
      points: 6,
      wobble: rng() * Math.PI * 2,
    });
  }
}

// Returns { world, screen } where screen is 'title' | 'play' | 'over'.
export function buildShotScene(kind, seed) {
  const world = createWorld(seed);
  world.time = 4.2; // a settled starfield twinkle, not frame zero
  world.waveState = 'play';

  if (kind === 'start') {
    world.score = 0;
    world.lives = 3;
    world.wave = 1;
    world.combo = 0;
    world.energy = 100;
    world.cores = [];
    world.mines = [];
    world.wrecks = [];
    scatterCores(world, 7, 0);
    scatterMines(world, 4);
    scatterWrecks(world, 2);
    world.ship.x = VIEW_WIDTH / 2;
    world.ship.y = VIEW_HEIGHT - 130;
    return { world, screen: 'title' };
  }

  if (kind === 'wave') {
    world.score = 2480;
    world.lives = 2;
    world.wave = 2;
    world.combo = 5;
    world.comboTimer = 2.0;
    world.energy = 100;
    world.waveState = 'clear';
    world.waveTimer = 1.4;
    world.banner = 'WAVE 2 CLEAR  +200';
    world.bannerTimer = 1.4;
    world.cores = [];
    world.mines = [];
    world.wrecks = [];
    scatterCores(world, 5, 0);
    scatterMines(world, 5);
    world.ship.x = 430;
    world.ship.y = 380;
    world.ship.angle = -0.6;
    world.ship.thrusting = true;
    world.particles.push(
      { x: 470, y: 350, vx: 60, vy: -40, life: 0.6, maxLife: 0.8, size: 4, color: '#37f2ff' },
      { x: 455, y: 365, vx: -30, vy: 70, life: 0.5, maxLife: 0.8, size: 3, color: '#ffc93c' },
      { x: 490, y: 340, vx: 90, vy: 10, life: 0.7, maxLife: 0.8, size: 5, color: '#37f2ff' },
    );
    world.popups.push({ x: 760, y: 460, text: '+250', color: '#37f2ff', life: 0.9, maxLife: 1.1 });
    return { world, screen: 'play' };
  }

  if (kind === 'over') {
    world.score = 3420;
    world.lives = 0;
    world.wave = 4;
    world.combo = 0;
    world.energy = 40;
    world.over = true;
    world.stats.coresCollected = 41;
    world.stats.bestCombo = 5;
    world.stats.nearMisses = 6;
    world.cores = [];
    world.mines = [];
    world.wrecks = [];
    scatterCores(world, 4, 0);
    scatterMines(world, 6);
    scatterWrecks(world, 3);
    world.particles.push(
      { x: 640, y: 360, vx: 40, vy: -60, life: 0.6, maxLife: 0.8, size: 5, color: '#ff4d6d' },
      { x: 620, y: 380, vx: -50, vy: 30, life: 0.5, maxLife: 0.8, size: 4, color: '#e8f6ff' },
      { x: 660, y: 350, vx: 70, vy: 50, life: 0.7, maxLife: 0.8, size: 4, color: '#ff4d6d' },
    );
    return { world, screen: 'over' };
  }

  // 'play' (default): mid-wave action, wave 3, combo running.
  world.score = 1240;
  world.lives = 3;
  world.wave = 3;
  world.combo = 3;
  world.comboTimer = 2.0;
  world.energy = 100;
  world.banner = ''; // no stale WAVE 1 banner from the fresh world
  world.bannerTimer = 0;
  world.cores = [];
  world.mines = [];
  world.wrecks = [];
  scatterCores(world, 9, 4);
  scatterMines(world, 8);
  scatterWrecks(world, 4);
  world.ship.x = 470;
  world.ship.y = 430;
  world.ship.angle = -0.9;
  world.ship.thrusting = true;
  world.particles.push(
    { x: 510, y: 400, vx: 70, vy: -30, life: 0.6, maxLife: 0.8, size: 4, color: '#37f2ff' },
    { x: 500, y: 415, vx: -40, vy: 60, life: 0.5, maxLife: 0.8, size: 3, color: '#ffc93c' },
  );
  world.popups.push({ x: 540, y: 390, text: '+30', color: '#37f2ff', life: 0.9, maxLife: 1.1 });
  return { world, screen: 'play' };
}
