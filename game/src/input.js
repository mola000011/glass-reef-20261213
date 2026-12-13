// Keyboard + mouse. Held = Space or mouse button; pressed = fresh edge.
import { W, H } from './config.js';
export function createInput(canvas) {
  const st = { aimX: null, left: false, right: false, held: false, pressed: false, sonar: false, shop: false, pause: false, confirm: false, up: false, down: false };
  const keys = new Set();
  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / W, r.height / H);
    return { x: (e.clientX - r.left - (r.width - W * scale) / 2) / scale, y: (e.clientY - r.top - (r.height - H * scale) / 2) / scale };
  }
  canvas.addEventListener('pointermove', (e) => { st.aimX = toGame(e).x; });
  canvas.addEventListener('pointerdown', (e) => { st.aimX = toGame(e).x; if (!st.held) st.pressed = true; st.held = true; });
  window.addEventListener('pointerup', () => { st.held = false; });
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') { if (!st.held) st.pressed = true; st.held = true; }
    if (e.code === 'KeyQ') st.sonar = true;
    if (e.code === 'KeyB' || e.code === 'Tab' || e.code === 'Escape') st.shop = true;
    if (e.code === 'KeyP') st.pause = true;
    if (e.code === 'Enter') st.confirm = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') st.up = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') st.down = true;
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Space') st.held = false; });
  return {
    read() {
      st.left = keys.has('ArrowLeft') || keys.has('KeyA');
      st.right = keys.has('ArrowRight') || keys.has('KeyD');
      const out = { ...st };
      st.pressed = st.sonar = st.shop = st.pause = st.confirm = st.up = st.down = false;
      return out;
    },
  };
}
