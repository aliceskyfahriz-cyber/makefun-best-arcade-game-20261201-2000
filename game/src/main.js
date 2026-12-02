// Starlight Salvage — bootstrap, the frame loop and the screen state
// machine (title -> play -> game over, plus pause). The simulation lives
// in world.js, the drawing in render.js; this file only wires them up.
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { createInput } from './input.js';
import { drawGameOver, drawHud, drawPaused, drawTitle, drawWorld, drawBanner } from './render.js';
import { buildShotScene } from './shots.js';
import { initAudio, playGameOver, playStart, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  const width = Math.floor(VIEW_WIDTH * scale);
  const height = Math.floor(VIEW_HEIGHT * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - width) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - height) / 2)}px`;
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

if (shotKind) {
  // Screenshot mode: one deterministic frame, no loop, no timers.
  fitCanvas();
  const { world, screen } = buildShotScene(shotKind, seed);
  if (screen === 'title') drawTitle(ctx, world);
  else if (screen === 'over') drawGameOver(ctx, world);
  else {
    drawWorld(ctx, world);
    drawHud(ctx, world);
    drawBanner(ctx, world);
  }
  announce(`Starlight Salvage screenshot: ${shotKind}`);
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const input = createInput(canvas);
  let world = createWorld(seed);
  let screen = 'title'; // 'title' | 'play' | 'over'
  let paused = false;
  let wasOver = false;
  let lastTime = performance.now();

  function startGame() {
    initAudio();
    world = createWorld((Date.now() % 2147483647) || 7);
    screen = 'play';
    paused = false;
    wasOver = false;
    playStart();
    announce('Starlight Salvage started. Wave 1.');
  }

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (input.wasPressed('KeyM')) toggleMute();
    if (screen === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked()) {
        startGame();
      } else {
        world.time += dt;
      }
    } else if (screen === 'play') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) paused = !paused;
      if (input.wasPressed('KeyR')) startGame();
      if (!paused) {
        updateWorld(world, input, dt);
        if (world.over && !wasOver) {
          wasOver = true;
          screen = 'over';
          playGameOver();
          announce(`Game over. Final score ${world.score}. Wave ${world.wave}.`);
        }
      }
    } else if (screen === 'over') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasClicked()) {
        startGame();
      }
    }
    input.endFrame();

    if (screen === 'title') drawTitle(ctx, world);
    else if (screen === 'over') drawGameOver(ctx, world);
    else {
      drawWorld(ctx, world);
      drawHud(ctx, world);
      drawBanner(ctx, world);
      if (paused) drawPaused(ctx);
    }
    requestAnimationFrame(frame);
  }

  announce('Starlight Salvage. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}
