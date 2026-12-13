// Boot + fixed-step loop. ?seed=N fixes the cove; ?shot=cover|title|shop|night
// stages a deterministic scene and sets window.__shotReady for screenshots.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
try { world.state.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { /* private mode */ }

if (shot) {
  stageShot(shot, world);
  let painted = 0;
  const paint = () => {
    renderer.draw(world.state);
    if (++painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas);
  let last = performance.now(), acc = 0, savedBest = world.state.best;
  const STEP = 1 / 60;
  function frame(now) {
    acc += Math.min(0.25, (now - last) / 1000); last = now;
    let inp = input.read();
    while (acc >= STEP) { world.update(STEP, inp); inp = { ...inp, pressed: false, sonar: false, shop: false, pause: false, confirm: false, up: false, down: false }; acc -= STEP; }
    renderer.draw(world.state);
    const s = world.state;
    status.textContent = `${s.phase}. Caught ${s.catches}. Coins ${s.coins}. ${s.msgT > 0 ? s.msg : ''}`;
    if (s.best !== savedBest) { savedBest = s.best; try { window.localStorage.setItem(BEST_KEY, String(s.best)); } catch { /* ignore */ } }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
