// Keyboard and mouse input. Keys are tracked by code, the mouse in canvas
// pixels, and a press is an edge: it fires once until the key is released.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

const MOVE_KEYS = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2, down: false, clicked: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW_WIDTH / rect.width;
    const scaleY = VIEW_HEIGHT / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code in MOVE_KEYS || event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
    }
    if (!event.repeat) {
      down.add(event.code);
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  window.addEventListener('blur', () => {
    down.clear();
    mouse.down = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    // Normalised thrust direction from held movement keys, or null.
    moveAxis() {
      let x = 0;
      let y = 0;
      for (const code of down) {
        const dir = MOVE_KEYS[code];
        if (dir) {
          x += dir[0];
          y += dir[1];
        }
      }
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    isDown(code) {
      return down.has(code);
    },
    // True once per physical press; consumes the edge.
    wasPressed(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    // True once per mouse click; consumes the edge.
    wasClicked() {
      if (!mouse.clicked) return false;
      mouse.clicked = false;
      return true;
    },
    mouse,
    // Called at the end of a frame so edges do not leak into the next one.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
