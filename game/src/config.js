// Starlight Salvage — tuning and palette. One place for every number the
// game balances on, so a wave or a score value is a one-line change.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const COLORS = {
  spaceTop: '#070a1a',
  spaceBottom: '#03040a',
  star: '#cfe4ff',
  cyan: '#37f2ff',
  cyanDim: '#1b8fa3',
  gold: '#ffc93c',
  goldDim: '#a67c00',
  danger: '#ff4d6d',
  dangerDim: '#8f1d33',
  wreck: '#8d99ae',
  wreckDark: '#4a5568',
  ship: '#e8f6ff',
  shipGlow: '#7dd7ff',
  hud: '#eaf6ff',
  hudDim: '#7d93ad',
  banner: '#ffe66d',
};

export const SHIP = {
  radius: 14,
  thrust: 620, // px/s^2 while a direction is held
  maxSpeed: 340,
  drag: 0.86, // velocity kept per second at rest (exponential)
  turnRate: 9, // radians per second toward the aim direction
};

export const PULSE = {
  radius: 150,
  cost: 100, // energy out of 100
  regen: 26, // energy per second
  mineScore: 5,
};

export const COMBO = {
  windowSeconds: 2.5,
  max: 8,
};

export const CORE = {
  cyanValue: 10,
  goldValue: 50,
  magnetRadius: 110,
  magnetPull: 420,
  collectRadius: 26,
};

export const LIVES = 3;
export const INVULN_SECONDS = 2.0;

// Wave n spawns 6+n cores, 3+2n mines and 2+n wrecks; speeds grow with n.
export function waveCounts(wave) {
  return {
    cores: 6 + wave,
    goldCores: 1 + Math.floor(wave / 2),
    mines: 3 + 2 * wave,
    wrecks: 2 + wave,
    mineSpeed: 14 + wave * 4,
    wreckSpeed: 22 + wave * 5,
    clearBonus: 100 * wave,
  };
}
