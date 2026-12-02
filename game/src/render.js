// Starlight Salvage — everything the player sees. Canvas 2D, neon on deep
// space, all sprites drawn from shapes (no image files, no network).
import { COLORS, PULSE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

function glowCircle(ctx, x, y, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawShipShape(ctx, x, y, angle, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.85, size * 0.72);
  ctx.lineTo(-size * 0.45, 0);
  ctx.lineTo(-size * 0.85, -size * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCore(ctx, core) {
  const bob = Math.sin(core.bob) * 3;
  const color = core.gold ? COLORS.gold : COLORS.cyan;
  glowCircle(ctx, core.x, core.y + bob, 30, color, 0.5);
  ctx.save();
  ctx.translate(core.x, core.y + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  const s = core.gold ? 9 : 7;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-s / 5, -s / 5, s / 2.5, s / 2.5);
  ctx.restore();
}

function drawMine(ctx, mine, time) {
  const throb = 1 + Math.sin(mine.pulse) * 0.08;
  glowCircle(ctx, mine.x, mine.y, 44 * throb, COLORS.danger, 0.4);
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.angle);
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * mine.radius * 0.7, Math.sin(a) * mine.radius * 0.7);
    ctx.lineTo(Math.cos(a) * mine.radius * 1.45, Math.sin(a) * mine.radius * 1.45);
    ctx.stroke();
  }
  ctx.fillStyle = '#2b0a12';
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.danger;
  ctx.beginPath();
  ctx.arc(0, 0, 5 + Math.sin(time * 5 + mine.pulse) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWreck(ctx, wreck) {
  ctx.save();
  ctx.translate(wreck.x, wreck.y);
  ctx.rotate(wreck.angle);
  ctx.fillStyle = COLORS.wreckDark;
  ctx.strokeStyle = COLORS.wreck;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < wreck.points; i += 1) {
    const a = (i / wreck.points) * Math.PI * 2;
    const r = wreck.radius * (0.72 + 0.28 * Math.sin(wreck.wobble + i * 1.7));
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.wreck;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, COLORS.spaceTop);
  gradient.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const star of world.stars) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 0.7 + star.twinkle));
    ctx.globalAlpha = alpha * star.depth;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // Faint ring of the shattered Halcyon station, far behind the field.
  ctx.strokeStyle = 'rgba(125,215,255,0.10)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(VIEW_WIDTH * 0.82, VIEW_HEIGHT * 1.28, 420, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '700 17px system-ui, sans-serif';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world) {
  const { ship } = world;
  if (ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return; // blink while invulnerable
  if (ship.thrusting) {
    const backX = ship.x - Math.cos(ship.angle) * 18;
    const backY = ship.y - Math.sin(ship.angle) * 18;
    glowCircle(ctx, backX, backY, 22, '#ff9d3c', 0.75);
  }
  glowCircle(ctx, ship.x, ship.y, 34, COLORS.shipGlow, 0.35);
  drawShipShape(ctx, ship.x, ship.y, ship.angle, 17, COLORS.ship);
  ctx.fillStyle = COLORS.cyan;
  ctx.beginPath();
  ctx.arc(ship.x + Math.cos(ship.angle) * 5, ship.y + Math.sin(ship.angle) * 5, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

// The HUD: score across the top, wave at top-left, lives at top-right,
// combo and pulse energy under the score. Always drawn in play states.
export function drawHud(ctx, world) {
  ctx.textBaseline = 'alphabetic';
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`SCORE ${String(world.score).padStart(6, '0')}`, VIEW_WIDTH / 2, 40);
  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`WAVE ${world.wave}`, 24, 38);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`${world.cores.length} CORES LEFT`, 24, 62);
  // Lives, top-right: one little skiff per life.
  ctx.textAlign = 'right';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', VIEW_WIDTH - 24, 26);
  for (let i = 0; i < world.lives; i += 1) {
    drawShipShape(ctx, VIEW_WIDTH - 36 - i * 30, 48, -Math.PI / 2, 11, COLORS.ship);
  }
  // Combo and pulse energy, under the score.
  if (world.combo > 1) {
    ctx.textAlign = 'center';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`COMBO x${world.combo}`, VIEW_WIDTH / 2, 66);
  }
  ctx.fillStyle = 'rgba(125,215,255,0.25)';
  ctx.fillRect(VIEW_WIDTH / 2 - 70, 74, 140, 5);
  ctx.fillStyle = world.energy >= PULSE.cost ? COLORS.cyan : COLORS.cyanDim;
  ctx.fillRect(VIEW_WIDTH / 2 - 70, 74, 140 * (world.energy / 100), 5);
  ctx.textAlign = 'center';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(world.energy >= PULSE.cost ? 'PULSE READY [SPACE]' : 'PULSE CHARGING', VIEW_WIDTH / 2, 94);
}

export function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = COLORS.banner;
  ctx.shadowColor = COLORS.banner;
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 40);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const core of world.cores) drawCore(ctx, core);
  for (const mine of world.mines) drawMine(ctx, mine, world.time);
  for (const wreck of world.wrecks) drawWreck(ctx, wreck);
  if (!world.over) drawShip(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
}

function dimOverlay(ctx, alpha) {
  ctx.fillStyle = `rgba(3,4,10,${alpha})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function centerTitle(ctx, text, y, size, color) {
  ctx.textAlign = 'center';
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ctx.fillText(text, VIEW_WIDTH / 2, y);
  ctx.shadowBlur = 0;
}

function centerLine(ctx, text, y, size, color) {
  ctx.textAlign = 'center';
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_WIDTH / 2, y);
}

export function drawTitle(ctx, world) {
  drawWorld(ctx, world);
  dimOverlay(ctx, 0.62);
  centerTitle(ctx, 'STARLIGHT', 250, 74, COLORS.cyan);
  centerTitle(ctx, 'SALVAGE', 330, 74, COLORS.gold);
  centerLine(ctx, 'Pilot the skiff Kestrel through the wreck of the Halcyon Ring.', 382, 20, COLORS.hud);
  centerLine(ctx, 'Grab every salvage core. Dodge the mines. Do not kiss the wreckage.', 412, 20, COLORS.hud);
  centerLine(ctx, 'Gold cores hide beside mines — worth 50, if you dare.', 442, 20, COLORS.gold);
  centerLine(ctx, 'ARROWS / WASD or hold MOUSE to fly  •  SPACE or CLICK for pulse blast', 512, 18, COLORS.hudDim);
  centerLine(ctx, 'Chain pickups for a combo up to x8  •  Near misses pay +5', 542, 18, COLORS.hudDim);
  ctx.textAlign = 'center';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillStyle = world.time % 1 < 0.6 ? COLORS.hud : COLORS.hudDim;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 620);
}

export function drawGameOver(ctx, world) {
  drawWorld(ctx, world);
  dimOverlay(ctx, 0.72);
  centerTitle(ctx, 'GAME OVER', 250, 68, COLORS.danger);
  centerLine(ctx, 'The Kestrel is scrap. The Ring keeps its salvage.', 312, 20, COLORS.hudDim);
  ctx.textAlign = 'center';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`FINAL SCORE  ${world.score.toLocaleString('en-US')}`, VIEW_WIDTH / 2, 400);
  centerLine(ctx, `WAVE REACHED  ${world.wave}    •    CORES SALVAGED  ${world.stats.coresCollected}`, 452, 20, COLORS.hud);
  centerLine(ctx, `BEST COMBO  x${Math.max(1, world.stats.bestCombo)}    •    NEAR MISSES  ${world.stats.nearMisses}`, 486, 20, COLORS.hud);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = world.time % 1 < 0.6 ? COLORS.hud : COLORS.hudDim;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_WIDTH / 2, 570);
}

export function drawPaused(ctx) {
  dimOverlay(ctx, 0.55);
  centerTitle(ctx, 'PAUSED', 330, 60, COLORS.hud);
  centerLine(ctx, 'Press P to resume', 390, 20, COLORS.hudDim);
}
