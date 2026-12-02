// Keyboard and pointer input. The canvas is a fixed 1280x720 logical area
// scaled to the window, so every pointer event is mapped back into logical
// coordinates before the game reads it. Clicks queue up and are taken once
// by the loop, so a fast click is never lost or counted twice.

import { FIELD } from './config.js';

export function createInput(canvas) {
  const input = {
    mouse: { x: -1, y: -1, inside: false },
    clicks: [],
    keys: [],
    held: new Set(),
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.inside = p.x >= 0 && p.x <= FIELD.width && p.y >= 0 && p.y <= FIELD.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    input.clicks.push(p);
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouse.inside = false;
  });

  const KEYMAP = {
    Digit1: 'tool:trowel', Digit2: 'tool:can', Digit3: 'tool:shears',
    Digit4: 'tool:net', Digit5: 'tool:compost',
    Space: 'endDay', KeyM: 'market', KeyP: 'pause', Enter: 'confirm',
  };
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.held.add(event.code);
    const action = KEYMAP[event.code];
    if (action) {
      input.keys.push(action);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });

  input.takeClicks = () => input.clicks.splice(0);
  input.takeKeys = () => input.keys.splice(0);
  return input;
}
