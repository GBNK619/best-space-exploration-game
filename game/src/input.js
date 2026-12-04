// Keyboard and mouse input. Keys are tracked as a held set; clicks are
// converted from screen pixels to canvas pixels and handed to the game
// as a one-shot action the main loop consumes.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
    click: null,
    scanKey: false,
    harvestKey: false,
    restartKey: false,
    muteKey: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
  };

  window.addEventListener('keydown', (event) => {
    if (keyMap[event.code] !== undefined) {
      input[keyMap[event.code]] = true;
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) input.scanKey = true;
    if (event.code === 'KeyF' && !event.repeat) input.harvestKey = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartKey = true;
    if (event.code === 'KeyM' && !event.repeat) input.muteKey = true;
  });
  window.addEventListener('keyup', (event) => {
    if (keyMap[event.code] !== undefined) input[keyMap[event.code]] = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  });

  return input;
}
