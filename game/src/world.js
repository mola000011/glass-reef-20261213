// The Glass Reef world: fish you can SEE under clear water, a bobber they
// investigate, a strike window, then a tension-zone reel fight. Coins feed
// a little pier shop; every catch is counted in the day log.
import { W, H, WATER_Y, ROD_TIP, DAY_SECONDS, SPECIES, UPGRADES, QUESTS } from './config.js';
import { beep } from './audio.js';

export const PHASE = { TITLE: 'title', AIM: 'aim', CHARGE: 'charge', CAST: 'cast', WAIT: 'wait', BITE: 'bite', REEL: 'reel', CAUGHT: 'caught', SHOP: 'shop', OVER: 'over', PAUSED: 'paused' };

export function createWorld(rng) {
  const s = {
    phase: PHASE.TITLE, t: 0, dayT: 0, aimX: 760, power: 0, powerDir: 1,
    bobber: null, fish: [], hooked: null, tension: 0, distance: 0, stamina: 0,
    surge: 0, surgeT: 0, biteT: 0, waitT: 0, msg: '', msgT: 0, sonarT: 0, sonarCd: 0,
    coins: 0, earned: 0, catches: 0, log: [], best: 0, combo: 0,
    upgrades: { rod: 0, lure: 0, sonar: 0 }, questIdx: 0, questDone: [],
    ripples: [], splashes: [], lastCatch: null, shopSel: 0, escaped: 0,
  };

  function spawnFish(force) {
    // Weighted by rarity; Prism Lure + night tilt the table toward treasure.
    const night = s.dayT / DAY_SECONDS;
    const weights = SPECIES.map((sp, i) => Math.max(0.4, 26 - i * 3.4) * (1 + (s.upgrades.lure * 0.45 + night * 0.5) * i * 0.35));
    let roll = rng.next() * weights.reduce((a, b) => a + b, 0), idx = 0;
    while (roll > weights[idx]) { roll -= weights[idx]; idx++; }
    const sp = force || SPECIES[idx];
    const dir = rng.next() < 0.5 ? 1 : -1;
    return {
      sp, x: rng.range(330, W - 60), y: WATER_Y + 34 + sp.depth * (H - WATER_Y - 86) + rng.range(-12, 12),
      vx: dir * rng.range(14, 34) * (1.6 - sp.size / 60), dir, phase: rng.range(0, 6.28),
      state: 'swim', weight: +(sp.size * rng.range(0.7, 1.6) / 10).toFixed(1),
      value: Math.round(sp.value * rng.range(0.85, 1.5)),
    };
  }
  for (let i = 0; i < 11; i++) s.fish.push(spawnFish());
  // Guarantee the cove reads at a glance: one showpiece cruiser.
  s.fish.push(spawnFish(SPECIES[6]));

  function say(m, dur = 2.6) { s.msg = m; s.msgT = dur; }
  function ripple(x, y, big) { s.ripples.push({ x, y, r: big ? 8 : 4, a: 0.85 }); }
  function splash(x, y, n = 14) {
    for (let i = 0; i < n; i++) s.splashes.push({ x, y, vx: rng.range(-70, 70), vy: rng.range(-150, -40), life: rng.range(0.35, 0.8) });
  }

  function startDay() {
    s.dayT = 0; s.coins = 0; s.earned = 0; s.catches = 0; s.log = []; s.combo = 0;
    s.upgrades = { rod: 0, lure: 0, sonar: 0 }; s.questIdx = 0; s.questDone = [];
    s.hooked = null; s.bobber = null; s.escaped = 0; s.phase = PHASE.AIM;
    say('Dawn on the Glass Reef. Aim with mouse or ← →, hold SPACE to cast.', 4);
  }

  function cast() {
    const tx = 330 + (s.power / 100) * (W - 420);
    s.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, tx, ty: WATER_Y + 4, t: 0, dur: 0.55 + s.power / 220, landed: false };
    s.phase = PHASE.CAST; beep('cast');
  }

  function landBobber() {
    s.bobber.landed = true; s.phase = PHASE.WAIT; s.waitT = 0;
    ripple(s.bobber.x, WATER_Y + 4, true); splash(s.bobber.x, WATER_Y + 2, 10); beep('splash');
    // Nearest visible fish investigates — you cast AT what you can see.
    let bestF = null, bestD = 1e9;
    for (const f of s.fish) {
      const d = Math.abs(f.x - s.bobber.x) + Math.abs(f.y - WATER_Y) * 0.35 - s.upgrades.lure * 26;
      if (d < bestD) { bestD = d; bestF = f; }
    }
    if (bestF && bestD < 560) { bestF.state = 'curious'; s.hooked = bestF; }
    say(s.hooked ? 'Something is circling your bobber…' : 'Too far from any fish — reel in and cast at a shadow.', 3);
  }

  function strike() {
    if (s.phase === PHASE.BITE && s.hooked) {
      s.phase = PHASE.REEL; s.tension = 42; s.distance = Math.max(120, Math.abs(s.hooked.x - 250));
      s.stamina = 55 + s.hooked.sp.fight * 55; s.surgeT = rng.range(0.8, 1.8); s.surge = 0;
      s.hooked.state = 'hooked'; splash(s.hooked.x, WATER_Y + 4, 22); beep('bite');
      say(`Hooked: ${s.hooked.sp.name}! Hold to reel — keep tension in the green.`, 3.4);
    } else if (s.phase === PHASE.WAIT) {
      say('Too soon — wait for the bobber to plunge and the ! to flash.', 2.2);
      if (s.hooked) { s.hooked.state = 'swim'; s.hooked = null; }
      s.bobber = null; s.phase = PHASE.AIM;
    }
  }

  function landCatch() {
    const f = s.hooked;
    s.catches++; s.combo++;
    const bonus = s.combo >= 3 ? Math.round(f.value * 0.25) : 0;
    const total = f.value + bonus;
    s.coins += total; s.earned += total;
    s.lastCatch = { name: f.sp.name, rarity: f.sp.rarity, weight: f.weight, value: total, color: f.sp.color, size: f.sp.size };
    s.log.unshift({ ...s.lastCatch });
    s.fish = s.fish.filter((x) => x !== f); s.fish.push(spawnFish());
    s.hooked = null; s.bobber = null; s.phase = PHASE.CAUGHT;
    splash(300, WATER_Y + 2, 26); beep('catch'); setTimeout(() => beep('coin'), 180);
    checkQuests(f);
  }

  function checkQuests(f) {
    const q = QUESTS[s.questIdx]; if (!q) return;
    const prog = q.kind === 'catch' ? s.catches : q.kind === 'coins' ? s.earned
      : (['Rare', 'Epic', 'Legendary'].includes(f.sp.rarity) ? 1 : 0);
    if (prog >= q.goal) {
      s.coins += q.reward; s.earned += q.reward; s.questDone.push(q.text); s.questIdx++;
      say(`Quest complete: ${q.text}  +${q.reward} coins`, 4);
    }
  }

  function loseFish(why) {
    if (s.hooked) { s.hooked.state = 'swim'; s.hooked.vx = Math.abs(s.hooked.vx) * 2.4; }
    s.hooked = null; s.bobber = null; s.combo = 0; s.escaped++; s.phase = PHASE.AIM;
    say(why, 3); beep('snap');
  }

  function buy() {
    const up = UPGRADES[s.shopSel]; const lvl = s.upgrades[up.id];
    if (lvl >= 3) { say(`${up.name} is already maxed.`); return; }
    const cost = up.base * (lvl + 1);
    if (s.coins < cost) { say(`Need ${cost} coins for ${up.name} Lv${lvl + 1}.`); return; }
    s.coins -= cost; s.upgrades[up.id]++; beep('coin');
    say(`${up.name} upgraded to Lv${s.upgrades[up.id]}!`);
  }

  // input: {aimX|null, left,right, held (space/mouse down), pressed, sonar, shop, pause, confirm, up, down}
  function update(dt, input) {
    s.t += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.sonarT > 0) s.sonarT -= dt;
    if (s.sonarCd > 0) s.sonarCd -= dt;
    for (const r of s.ripples) { r.r += dt * 46; r.a -= dt * 0.9; }
    s.ripples = s.ripples.filter((r) => r.a > 0);
    for (const p of s.splashes) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
    s.splashes = s.splashes.filter((p) => p.life > 0);

    // Ambient fish always swim — the cove is alive on every screen.
    for (const f of s.fish) {
      f.phase += dt * (2 + Math.abs(f.vx) / 22);
      if (f.state === 'curious' && s.bobber) {
        const tx = s.bobber.x + Math.sin(s.t * 1.7) * 26, ty = WATER_Y + 30;
        f.x += (tx - f.x) * dt * 1.5; f.y += (ty - f.y) * dt * 1.5;
        f.dir = tx >= f.x ? 1 : -1;
      } else if (f.state === 'hooked') {
        const targetX = 268 + s.distance, targetY = WATER_Y + 26 + Math.sin(s.t * 6) * 12;
        f.x += (targetX - f.x) * dt * 3.2; f.y += (targetY - f.y) * dt * 3.2; f.dir = -1;
        if (rng.next() < dt * 7) splash(f.x, WATER_Y + 3, 5);
      } else {
        f.x += f.vx * dt; f.y += Math.sin(f.phase) * dt * 7;
        if (f.x < 300) { f.x = 300; f.vx = Math.abs(f.vx); }
        if (f.x > W - 40) { f.x = W - 40; f.vx = -Math.abs(f.vx); }
        f.dir = f.vx >= 0 ? 1 : -1;
        f.vx *= (1 - dt * 0.12); if (Math.abs(f.vx) < 13) f.vx = f.dir * rng.range(15, 30);
      }
    }

    if (input.pause && [PHASE.AIM, PHASE.WAIT, PHASE.REEL].includes(s.phase)) { s.phase = PHASE.PAUSED; return; }
    if (s.phase === PHASE.PAUSED) { if (input.pause || input.confirm) s.phase = PHASE.AIM; return; }

    if (s.phase === PHASE.TITLE) { if (input.confirm || input.pressed) startDay(); return; }
    if (s.phase === PHASE.OVER) { if (input.confirm || input.pressed) { s.phase = PHASE.TITLE; } return; }

    // The day clock runs while you fish.
    if ([PHASE.AIM, PHASE.CHARGE, PHASE.CAST, PHASE.WAIT, PHASE.BITE, PHASE.REEL, PHASE.CAUGHT].includes(s.phase)) {
      s.dayT += dt;
      if (s.dayT >= DAY_SECONDS) {
        s.phase = PHASE.OVER; s.best = Math.max(s.best, s.earned);
        say('Night falls on the Glass Reef.', 5); return;
      }
    }

    if (input.sonar && s.sonarCd <= 0 && s.phase !== PHASE.SHOP) {
      s.sonarT = 3.2 + s.upgrades.sonar * 1.4; s.sonarCd = Math.max(3, 8 - s.upgrades.sonar * 1.6);
      ripple(250, WATER_Y + 6, true); beep('ping');
      say('Sonar ping — species and values revealed.', 2.2);
    }
    if (input.shop && [PHASE.AIM, PHASE.CAUGHT, PHASE.SHOP].includes(s.phase)) {
      s.phase = s.phase === PHASE.SHOP ? PHASE.AIM : PHASE.SHOP; return;
    }
    if (s.phase === PHASE.SHOP) {
      if (input.up) s.shopSel = (s.shopSel + UPGRADES.length - 1) % UPGRADES.length;
      if (input.down) s.shopSel = (s.shopSel + 1) % UPGRADES.length;
      if (input.confirm || input.pressed) buy();
      return;
    }
    if (s.phase === PHASE.CAUGHT) { if (input.confirm || input.pressed) s.phase = PHASE.AIM; return; }

    if (s.phase === PHASE.AIM) {
      if (input.aimX != null) s.aimX = Math.max(330, Math.min(W - 50, input.aimX));
      if (input.left) s.aimX = Math.max(330, s.aimX - dt * 520);
      if (input.right) s.aimX = Math.min(W - 50, s.aimX + dt * 520);
      if (input.pressed) { s.phase = PHASE.CHARGE; s.power = 0; s.powerDir = 1; }
    } else if (s.phase === PHASE.CHARGE) {
      s.power += s.powerDir * dt * 115;
      if (s.power >= 100) { s.power = 100; s.powerDir = -1; }
      if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
      if (!input.held) cast();
    } else if (s.phase === PHASE.CAST) {
      const b = s.bobber; b.t += dt / b.dur;
      const k = Math.min(1, b.t);
      b.x = ROD_TIP.x + (b.tx - ROD_TIP.x) * k;
      b.y = ROD_TIP.y + (b.ty - ROD_TIP.y) * k - Math.sin(k * Math.PI) * 130;
      if (k >= 1) landBobber();
    } else if (s.phase === PHASE.WAIT) {
      s.waitT += dt;
      if (s.bobber) { s.bobber.y = WATER_Y + 4 + Math.sin(s.t * 3.2) * 2.5; if (rng.next() < dt * 2.4) ripple(s.bobber.x, WATER_Y + 5); }
      if (input.pressed) { strike(); return; }
      if (s.hooked && s.waitT > 1.5 + rng.range(0, 0.02)) {
        // bite chance grows as the curious fish commits
        if (rng.next() < dt * (0.55 + s.upgrades.lure * 0.12)) {
          s.phase = PHASE.BITE; s.biteT = 0.85; beep('bite');
          splash(s.bobber.x, WATER_Y + 2, 12);
        }
      } else if (!s.hooked && s.waitT > 4) { s.bobber = null; s.phase = PHASE.AIM; say('Nothing out there. Cast at a visible shadow.'); }
    } else if (s.phase === PHASE.BITE) {
      s.biteT -= dt;
      if (s.bobber) s.bobber.y = WATER_Y + 13;
      if (input.pressed) { strike(); return; }
      if (s.biteT <= 0) loseFish('It spat the hook — strike the instant the ! flashes.');
    } else if (s.phase === PHASE.REEL) {
      const f = s.hooked; if (!f) { s.phase = PHASE.AIM; return; }
      s.surgeT -= dt;
      if (s.surgeT <= 0) { s.surge = rng.range(0.7, 1.5) * f.sp.fight; s.surgeT = rng.range(1.1, 2.4); }
      s.surge = Math.max(0, s.surge - dt * 1.5);
      const safeHi = 74 + s.upgrades.rod * 5;
      if (input.held) {
        s.tension += dt * (30 + s.surge * 34);
        const gain = (46 + s.upgrades.rod * 16) * (s.tension > safeHi ? 0.35 : 1);
        s.distance -= dt * gain; s.stamina -= dt * (7 + s.upgrades.rod * 2.5);
      } else {
        s.tension -= dt * 46;
        s.distance += dt * (10 + s.surge * 26);
        s.stamina -= dt * 1.6;
      }
      s.tension = Math.max(0, s.tension);
      if (s.tension >= 100) { loseFish(`The line snapped! Ease off when ${f.sp.name} surges.`); return; }
      if (s.distance > 880) { loseFish(`${f.sp.name} ran to deep water and shook free.`); return; }
      if (s.distance <= 26 || s.stamina <= 0) landCatch();
    }
  }

  return { state: s, update, startDay, spawnFish, say };
}
