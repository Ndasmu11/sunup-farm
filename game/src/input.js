// Keyboard and mouse, read into the few actions the game understands. Nothing here knows the rules.

export const ACTION = {
  START: 'start',
  SELL: 'sell',
  SLEEP: 'sleep',
  PAUSE: 'pause',
  SEED: 'seed',
};

/** Listen on the canvas and the window; call the handler with each action as it happens. */
export function createInput(canvas, onAction, onClick, onMove) {
  const toField = (event) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) / r.width) * canvas.width,
      y: ((event.clientY - r.top) / r.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (k === 'enter' || k === ' ') { onAction(ACTION.START); event.preventDefault(); }
    else if (k === 's') onAction(ACTION.SELL);
    else if (k === 'n') onAction(ACTION.SLEEP);
    else if (k === 'p' || k === 'escape') onAction(ACTION.PAUSE);
    else if (k >= '1' && k <= '5') onAction(ACTION.SEED, Number(k) - 1);
  });

  canvas.addEventListener('click', (event) => {
    const p = toField(event);
    onClick(p.x, p.y);
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toField(event);
    onMove(p.x, p.y);
  });
}
