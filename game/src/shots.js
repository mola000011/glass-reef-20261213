// Deterministic screenshot staging (?shot=cover|title|shop|night&seed=N):
// real game state, arranged so each frame proves a requirement — water, a
// line, a fish on the end of it, a counted catch, and the log/shop.
import { PHASE } from './world.js';
import { SPECIES, WATER_Y } from './config.js';

function seedLog(s) {
  s.catches = 4; s.questIdx = 3; s.coins = 86; s.earned = 141; s.combo = 2;
  s.log = [
    { name: 'Ember Koi', rarity: 'Rare', weight: 3.4, value: 41, color: '#ff5d47', size: 28 },
    { name: 'Indigo Tang', rarity: 'Uncommon', weight: 2.1, value: 18, color: '#4f7cff', size: 23 },
    { name: 'Coral Perch', rarity: 'Common', weight: 1.6, value: 11, color: '#ff9d5c', size: 21 },
    { name: 'Glass Minnow', rarity: 'Common', weight: 0.8, value: 5, color: '#bfe9ff', size: 15 },
  ];
}

export function stageShot(name, world) {
  const s = world.state;
  s.t = 7.3;
  if (name === 'title') { s.phase = PHASE.TITLE; s.dayT = 34; s.best = 212; return; }
  seedLog(s);
  if (name === 'shop') {
    s.phase = PHASE.SHOP; s.dayT = 96; s.shopSel = 1;
    s.upgrades = { rod: 1, lure: 0, sonar: 1 };
    s.msg = ''; s.msgT = 0; return;
  }
  if (name === 'night') {
    s.phase = PHASE.WAIT; s.dayT = 196; s.sonarT = 3.0;
    s.bobber = { x: 752, y: WATER_Y + 4, landed: true };
    s.msg = 'Sonar ping — species and values revealed.'; s.msgT = 3;
    const f = s.fish[2]; if (f) { f.state = 'curious'; s.hooked = f; f.x = 718; f.y = WATER_Y + 34; }
    return;
  }
  // cover: mid-reel fight with a Sun Marlin on the line at dusk, log visible.
  s.phase = PHASE.REEL; s.dayT = 128; s.tension = 58; s.distance = 330; s.sonarT = 0;
  let marlin = s.fish.find((f) => f.sp.id === 'marlin');
  if (!marlin) { marlin = world.spawnFish(SPECIES[6]); s.fish.push(marlin); }
  marlin.state = 'hooked'; marlin.x = 598; marlin.y = WATER_Y + 30; marlin.dir = -1;
  marlin.value = 96; marlin.weight = 6.2;
  s.hooked = marlin;
  s.msg = 'Hooked: Sun Marlin! Hold to reel — keep tension in the green.'; s.msgT = 3;
}
