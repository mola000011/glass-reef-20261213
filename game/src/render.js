// Renderer: a side-view glass cove. Sky melts dawn -> noon -> dusk -> night
// across the day; the water stays clear enough to watch every fish decide.
import { W, H, WATER_Y, ROD_TIP, DAY_SECONDS, SPECIES, UPGRADES, QUESTS } from './config.js';
import { PHASE } from './world.js';

const lerp = (a, b, k) => a + (b - a) * k;
function mix(c1, c2, k) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
}
// keyframes: [dayK, skyTop, skyLow, seaTop, seaDeep, sun]
const SKY = [
  [0.00, '#3a4a8f', '#ffb37a', '#2e8fb8', '#0d4a6e', '#ffd9a0'],
  [0.30, '#4aa8e8', '#cdeffd', '#27b3c9', '#0e6e8f', '#fff3b0'],
  [0.62, '#5a6fd6', '#ffb37a', '#2b93b5', '#0d5478', '#ffb37a'],
  [0.85, '#2b2a63', '#ff7e67', '#1d6f96', '#083a5c', '#ff8c5a'],
  [1.00, '#101433', '#3a3f7d', '#14506e', '#052a44', '#e8ecff'],
];
function skyAt(k) {
  for (let i = 1; i < SKY.length; i++) if (k <= SKY[i][0]) {
    const a = SKY[i - 1], b = SKY[i], f = (k - a[0]) / (b[0] - a[0]);
    return { top: mix(a[1], b[1], f), low: mix(a[2], b[2], f), sea: mix(a[3], b[3], f), deep: mix(a[4], b[4], f), sun: mix(a[5], b[5], f) };
  }
  const l = SKY[SKY.length - 1];
  return { top: l[1], low: l[2], sea: l[3], deep: l[4], sun: l[5] };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }
  resize(); window.addEventListener('resize', resize);

  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function text(str, x, y, size, color, align = 'left', weight = 700) {
    ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.fillStyle = color;
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
  }
  function panel(x, y, w, h, alpha = 0.78) {
    ctx.fillStyle = `rgba(8,24,42,${alpha})`; rr(x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(160,225,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawFish(f, t, reveal) {
    const s = f.sp.size, wig = Math.sin(f.phase * 2.2) * 0.16;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.dir, 1); ctx.rotate(wig * 0.4);
    // tail
    ctx.fillStyle = f.sp.color; ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.moveTo(-s * 0.85, 0);
    ctx.lineTo(-s * 1.45, -s * 0.52 + wig * s); ctx.lineTo(-s * 1.45, s * 0.52 + wig * s);
    ctx.closePath(); ctx.fill();
    // body
    const g = ctx.createLinearGradient(0, -s * 0.6, 0, s * 0.6);
    g.addColorStop(0, f.sp.color); g.addColorStop(1, f.sp.belly);
    ctx.fillStyle = g; ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.52, 0, 0, 6.29); ctx.fill();
    // fin + stripes + eye
    ctx.fillStyle = f.sp.color; ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.45); ctx.lineTo(s * 0.25, -s * 0.95); ctx.lineTo(s * 0.45, -s * 0.4); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
    for (const dx of [-0.35, 0.05]) { ctx.beginPath(); ctx.ellipse(s * dx, 0, s * 0.11, s * 0.44, 0.25, 0, 6.29); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#10233a';
    ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.12, Math.max(2.4, s * 0.1), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.66, -s * 0.17, Math.max(1, s * 0.04), 0, 6.29); ctx.fill();
    ctx.restore();
    if (reveal) {
      const label = `${f.sp.name} · ${f.value}c`;
      ctx.font = '700 12px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(6,30,52,0.82)'; rr(f.x - w / 2, f.y - s - 26, w, 19, 9); ctx.fill();
      text(label, f.x, f.y - s - 16, 12, '#bff1ff', 'center');
    }
  }

  function drawScene(s) {
    const k = Math.min(1, s.dayT / DAY_SECONDS), sky = skyAt(k), t = s.t;
    // sky
    const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    g.addColorStop(0, sky.top); g.addColorStop(1, sky.low);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
    // stars at night
    if (k > 0.8) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 70; i++) { const x = (i * 173) % W, y = (i * 61) % 150; ctx.globalAlpha = (k - 0.8) * 5 * (0.4 + (i % 5) / 8); ctx.fillRect(x, y, 2, 2); } ctx.globalAlpha = 1; }
    // sun / moon arc
    const sunX = lerp(180, W - 220, k), sunY = 150 - Math.sin(k * Math.PI) * 105;
    ctx.fillStyle = sky.sun; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(sunX, sunY, k > 0.92 ? 22 : 30, 0, 6.29); ctx.fill();
    if (k > 0.92) { ctx.fillStyle = sky.top; ctx.beginPath(); ctx.arc(sunX + 12, sunY - 6, 19, 0, 6.29); ctx.fill(); }
    // clouds + islands + birds
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i++) { const cx = ((i * 311 + t * (4 + i)) % (W + 220)) - 110, cy = 34 + i * 22; for (const [dx, dy, r] of [[0, 0, 26], [30, 4, 20], [-30, 5, 18]]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, 6.29); ctx.fill(); } }
    ctx.fillStyle = mix('#2c5f7c', '#101c3d', k);
    ctx.beginPath(); ctx.moveTo(880, WATER_Y); ctx.quadraticCurveTo(1010, WATER_Y - 64, 1140, WATER_Y); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(560, WATER_Y); ctx.quadraticCurveTo(640, WATER_Y - 34, 730, WATER_Y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,70,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const bx = 420 + i * 90 + Math.sin(t * 0.7 + i) * 22, by = 52 + i * 13 + Math.cos(t * 2 + i) * 4, f = Math.sin(t * 7 + i * 2) * 5; ctx.beginPath(); ctx.moveTo(bx - 9, by + f); ctx.quadraticCurveTo(bx, by - 5, bx + 1, by); ctx.quadraticCurveTo(bx + 3, by - 5, bx + 11, by + f); ctx.stroke(); }

    // water body
    const wg = ctx.createLinearGradient(0, WATER_Y, 0, H);
    wg.addColorStop(0, sky.sea); wg.addColorStop(1, sky.deep);
    ctx.fillStyle = wg; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    // god rays
    ctx.fillStyle = 'rgba(255,255,240,0.07)';
    for (let i = 0; i < 6; i++) { const x = 360 + i * 155 + Math.sin(t * 0.5 + i) * 18; ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 44, WATER_Y); ctx.lineTo(x + 96, H); ctx.lineTo(x + 6, H); ctx.closePath(); ctx.fill(); }
    // sandy floor, coral, seaweed, shells
    ctx.fillStyle = mix('#e8d29a', '#5d5a6e', k);
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H - 26);
    for (let x = 0; x <= W; x += 80) ctx.quadraticCurveTo(x + 40, H - 40 - Math.sin(x * 0.02) * 7, x + 80, H - 28);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    const coralCols = ['#ff7e8a', '#ffab5c', '#c77dff', '#ff5d8f'];
    for (let i = 0; i < 9; i++) {
      const x = 350 + i * 105, base = H - 30 - (i % 3) * 5;
      ctx.strokeStyle = coralCols[i % 4]; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + a * 26, base - 20, x + a * 40, base - 34 - (i % 4) * 5); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(38,190,140,0.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + 42, base + 4);
      ctx.quadraticCurveTo(x + 42 + Math.sin(t * 1.6 + i) * 12, base - 30, x + 42 + Math.sin(t * 1.6 + i + 1) * 18, base - 56);
      ctx.stroke();
    }
    // bubbles
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 26; i++) { const x = 320 + ((i * 137) % 920), y = H - 40 - ((t * (14 + i % 9) + i * 53) % 220); ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 6.29); ctx.stroke(); }

    // fish (hooked last, on top)
    for (const f of s.fish) if (f.state !== 'hooked') drawFish(f, t, s.sonarT > 0);
    if (s.hooked && s.hooked.state === 'hooked') drawFish(s.hooked, t, true);

    // surface waves + sun glitter
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let x = 0; x <= W; x += 14) { const y = WATER_Y + Math.sin(x * 0.045 + t * 2.6) * 3; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,190,0.5)';
    for (let i = 0; i < 22; i++) { const x = sunX - 90 + ((i * 47 + Math.floor(t * 3) * 13) % 180); ctx.fillRect(x, WATER_Y + 6 + (i % 5) * 9, 16, 2.5); }

    // ripples + splashes + sonar ring
    for (const r of s.ripples) { ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.9, r.r * 0.5, 0, 0, 6.29); ctx.stroke(); }
    ctx.fillStyle = 'rgba(235,250,255,0.95)';
    for (const p of s.splashes) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 6.29); ctx.fill(); }
    if (s.sonarT > 0) {
      const rr2 = (3.4 - Math.min(3.4, s.sonarT)) * 260;
      ctx.strokeStyle = 'rgba(126,240,226,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(250, WATER_Y + 8, rr2 * 1.7, rr2 * 0.42, 0, 0, 6.29); ctx.stroke();
    }

    drawPier(s, k);

    // aim marker / charge arc
    if (s.phase === PHASE.AIM || s.phase === PHASE.CHARGE) {
      const tx = s.phase === PHASE.CHARGE ? 330 + (s.power / 100) * (W - 420) : s.aimX;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.setLineDash([6, 7]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ROD_TIP.x, ROD_TIP.y);
      ctx.quadraticCurveTo((ROD_TIP.x + tx) / 2, ROD_TIP.y - 120, tx, WATER_Y + 4); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 5, 30, 8, 0, 0, 6.29); ctx.stroke();
      if (s.phase === PHASE.CHARGE) {
        panel(ROD_TIP.x - 10, 56, 230, 34);
        text('CAST POWER', ROD_TIP.x + 2, 66, 11, '#bff1ff');
        ctx.fillStyle = 'rgba(255,255,255,0.2)'; rr(ROD_TIP.x + 2, 76, 206, 9, 5); ctx.fill();
        ctx.fillStyle = s.power > 82 ? '#ff7e67' : '#ffd166'; rr(ROD_TIP.x + 2, 76, 206 * s.power / 100, 9, 5); ctx.fill();
      }
    }

    // line + bobber / hooked fish
    const lineTo = s.phase === PHASE.REEL && s.hooked ? { x: s.hooked.x - s.hooked.sp.size * 0.7, y: s.hooked.y - 4 }
      : s.bobber ? { x: s.bobber.x, y: s.bobber.y } : null;
    if (lineTo) {
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 1.8; ctx.beginPath();
      ctx.moveTo(ROD_TIP.x, ROD_TIP.y);
      const sag = s.phase === PHASE.REEL ? 6 : 42;
      ctx.quadraticCurveTo((ROD_TIP.x + lineTo.x) / 2, Math.max(ROD_TIP.y, lineTo.y) + sag, lineTo.x, lineTo.y);
      ctx.stroke();
      if (s.bobber && s.phase !== PHASE.REEL) {
        ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.arc(s.bobber.x, s.bobber.y, 8, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s.bobber.x, s.bobber.y, 8, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = '#20344d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.bobber.x, s.bobber.y, 8, 0, 6.29); ctx.stroke();
      }
      if (s.phase === PHASE.BITE) {
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(lineTo.x, lineTo.y - 46, 19, 0, 6.29); ctx.fill();
        text('!', lineTo.x, lineTo.y - 45, 30, '#7a2d12', 'center', 900);
      }
    }
  }

  function drawPier(s, k) {
    // posts + planks
    ctx.fillStyle = '#6b4a2f';
    for (const x of [36, 128, 220]) ctx.fillRect(x, WATER_Y - 6, 15, 150);
    ctx.fillStyle = '#8a623d'; ctx.fillRect(0, WATER_Y - 22, 292, 17);
    ctx.strokeStyle = 'rgba(60,38,20,0.55)'; ctx.lineWidth = 2;
    for (let x = 8; x < 292; x += 34) { ctx.beginPath(); ctx.moveTo(x, WATER_Y - 22); ctx.lineTo(x, WATER_Y - 5); ctx.stroke(); }
    // lantern post (glows as night comes)
    ctx.fillStyle = '#4a3421'; ctx.fillRect(28, 96, 7, 82);
    const glow = 0.25 + k * 0.75;
    ctx.fillStyle = `rgba(255,190,90,${0.35 * glow})`; ctx.beginPath(); ctx.arc(31, 90, 34, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd98a'; rr(20, 76, 23, 28, 6); ctx.fill();
    ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 2.5; rr(20, 76, 23, 28, 6); ctx.stroke();
    // crate + bucket of the day's catch
    ctx.fillStyle = '#a9743f'; ctx.fillRect(52, WATER_Y - 52, 44, 30);
    ctx.strokeStyle = '#6b4a2f'; ctx.strokeRect(52, WATER_Y - 52, 44, 30);
    ctx.beginPath(); ctx.moveTo(52, WATER_Y - 52); ctx.lineTo(96, WATER_Y - 22); ctx.moveTo(96, WATER_Y - 52); ctx.lineTo(52, WATER_Y - 22); ctx.stroke();
    ctx.fillStyle = '#3d7ea6'; ctx.beginPath(); ctx.moveTo(104, WATER_Y - 44); ctx.lineTo(134, WATER_Y - 44); ctx.lineTo(129, WATER_Y - 20); ctx.lineTo(109, WATER_Y - 20); ctx.closePath(); ctx.fill();
    if (s.catches > 0) { const f = { sp: { color: '#ff9d5c', belly: '#ffe3c2', size: 13 }, x: 119, y: WATER_Y - 47, dir: 1, phase: s.t * 3 }; drawFish(f, s.t, false); }
    // fisher: hat, body, arms to rod
    const fx = 168, fy = WATER_Y - 22, lean = s.phase === PHASE.REEL ? -0.14 : s.phase === PHASE.CHARGE ? 0.1 : 0.03;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(lean);
    ctx.strokeStyle = '#2c3e63'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-11, 0); ctx.moveTo(0, -52); ctx.lineTo(15, 0); ctx.stroke(); // legs
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(4, -96); ctx.stroke(); // torso
    ctx.strokeStyle = '#f2b98a'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(4, -88); ctx.lineTo(34, -70); ctx.lineTo(56, -78); ctx.stroke(); // arms
    ctx.fillStyle = '#f2b98a'; ctx.beginPath(); ctx.arc(7, -110, 14, 0, 6.29); ctx.fill(); // head
    ctx.fillStyle = '#f4c95d'; ctx.beginPath(); ctx.ellipse(7, -119, 25, 7, -0.08, 0, 6.29); ctx.fill(); // hat brim
    ctx.beginPath(); ctx.ellipse(5, -126, 14, 9, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
    // rod (bends under tension)
    const bend = s.phase === PHASE.REEL ? s.tension * 0.35 : s.phase === PHASE.CHARGE ? s.power * 0.12 : 4;
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(fx + 42, fy - 72);
    ctx.quadraticCurveTo(ROD_TIP.x - 18, ROD_TIP.y - 26 + bend * 0.4, ROD_TIP.x, ROD_TIP.y + bend * 0.22);
    ctx.stroke();
  }

  function drawHUD(s) {
    // top-left: day clock + coins + catch count
    panel(W - 362, 12, 348, 58);
    const k = Math.min(1, s.dayT / DAY_SECONDS);
    const label = k < 0.25 ? 'Dawn' : k < 0.55 ? 'Midday' : k < 0.82 ? 'Dusk' : 'Night';
    text(label, W - 348, 30, 16, '#ffffff');
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; rr(W - 272, 24, 130, 11, 6); ctx.fill();
    ctx.fillStyle = '#ffd166'; rr(W - 272, 24, 130 * k, 11, 6); ctx.fill();
    text(`${s.coins} coins`, W - 128, 30, 16, '#ffd166', 'left', 800);
    text(`Caught: ${s.catches}${s.combo >= 2 ? `   x${s.combo} streak` : ''}`, W - 348, 56, 15, '#bff1ff');
    text(`Day worth: ${s.earned}c`, W - 28, 56, 14, '#9fe8c9', 'right');
    // quest ribbon
    const q = QUESTS[s.questIdx];
    if (q && s.phase !== PHASE.TITLE) {
      panel(W - 362, 78, 348, 30, 0.62);
      text(`★ ${q.text}  (+${q.reward}c)`, W - 348, 94, 13.5, '#ffe9a8');
    }
    // controls hint bottom-left
    panel(14, H - 40, 612, 30, 0.55);
    text('Mouse/←→ aim · HOLD+release SPACE cast · click on ! to strike · HOLD reel · Q sonar · B shop/log · P pause', 26, H - 25, 13, '#d8f4ff', 'left', 600);
    // message toast
    if (s.msgT > 0 && s.msg) {
      ctx.font = '700 16px system-ui, sans-serif';
      const w = Math.min(W - 420, ctx.measureText(s.msg).width + 36);
      panel((W - w) / 2 - 70, 14, w, 38, 0.85);
      text(s.msg, (W) / 2 - 70, 34, 16, '#ffffff', 'center');
    }
    // tension meter while reeling
    if (s.phase === PHASE.REEL && s.hooked) {
      const x = 400, y = 96, w = 420;
      panel(x - 14, y - 26, w + 28, 86, 0.88);
      text(`REELING: ${s.hooked.sp.name} (${s.hooked.rarity ?? s.hooked.sp.rarity}) — hold to reel, ease off on surges!`, x + w / 2, y - 8, 14.5, '#ffffff', 'center', 800);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(x, y + 8, w, 17, 8); ctx.fill();
      ctx.fillStyle = '#37d99a'; rr(x + w * 0.28, y + 8, w * (0.46 + s.upgrades.rod * 0.05), 17, 8); ctx.fill();
      ctx.fillStyle = '#ff4757'; rr(x + w * 0.9, y + 8, w * 0.1, 17, 8); ctx.fill();
      const tx = x + w * Math.min(1, s.tension / 100);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(tx, y + 27); ctx.lineTo(tx - 8, y + 38); ctx.lineTo(tx + 8, y + 38); ctx.closePath(); ctx.fill();
      text('LINE TENSION', x, y + 40, 11, '#bff1ff');
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(x + 108, y + 34, 200, 10, 5); ctx.fill();
      ctx.fillStyle = '#4cc9f0'; rr(x + 108, y + 34, 200 * Math.max(0, Math.min(1, 1 - s.distance / 700)), 10, 5); ctx.fill();
      text('CATCH PROGRESS', x + 316, y + 40, 11, '#bff1ff');
    }
    if (s.phase === PHASE.BITE) text('STRIKE NOW!', W / 2 - 70, 128, 34, '#ffd166', 'center', 900);
    if (s.phase === PHASE.WAIT) text('…watch the bobber…', W / 2 - 70, 120, 17, 'rgba(255,255,255,0.92)', 'center', 700);
  }

  function drawLogPanel(s, x, y, w) {
    panel(x, y, w, 252, 0.88);
    text('DAY LOG — what the day was worth', x + 16, y + 24, 15, '#ffffff', 'left', 800);
    text(`Caught ${s.catches} · Earned ${s.earned}c · Coins ${s.coins}`, x + 16, y + 48, 13.5, '#9fe8c9');
    if (!s.log.length) text('No catches yet — cast at a visible shadow.', x + 16, y + 78, 13, '#bff1ff', 'left', 600);
    s.log.slice(0, 6).forEach((e, i) => {
      const yy = y + 78 + i * 27;
      ctx.fillStyle = e.color; ctx.beginPath(); ctx.ellipse(x + 26, yy, 13, 7, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 14, yy); ctx.lineTo(x + 4, yy - 7); ctx.lineTo(x + 4, yy + 7); ctx.closePath(); ctx.fill();
      text(`${e.name}`, x + 48, yy, 13.5, '#ffffff');
      text(`${e.rarity} · ${e.weight}kg`, x + w - 64, yy, 11.5, '#bff1ff', 'right', 600);
      text(`+${e.value}c`, x + w - 16, yy, 13.5, '#ffd166', 'right', 800);
    });
    const seen = new Set(s.log.map((e) => e.name)).size;
    text(`Species found: ${seen}/${SPECIES.length}`, x + 16, y + 232, 13, '#ffe9a8');
  }

  function drawShop(s) {
    ctx.fillStyle = 'rgba(4,14,28,0.45)'; ctx.fillRect(0, 0, W, H);
    panel(330, 52, 620, 376, 0.94);
    text('🛒 PIER SHOP & DAY LOG', W / 2, 84, 24, '#ffffff', 'center', 900);
    text(`Coins: ${s.coins}   ·   Caught: ${s.catches}   ·   Day worth: ${s.earned}c`, W / 2, 112, 15, '#ffd166', 'center', 800);
    UPGRADES.forEach((up, i) => {
      const y = 148 + i * 62, lvl = s.upgrades[up.id], cost = lvl >= 3 ? null : up.base * (lvl + 1);
      if (i === s.shopSel) { ctx.fillStyle = 'rgba(76,201,240,0.22)'; rr(356, y - 24, 568, 52, 12); ctx.fill(); ctx.strokeStyle = '#4cc9f0'; ctx.stroke(); }
      text(`${i === s.shopSel ? '▶ ' : '   '}${up.name}  ${'●'.repeat(lvl)}${'○'.repeat(3 - lvl)}`, 376, y - 6, 17, '#ffffff', 'left', 800);
      text(up.desc, 376, y + 15, 13, '#bff1ff', 'left', 600);
      text(cost ? `${cost}c` : 'MAX', 904, y, 17, cost && s.coins >= cost ? '#ffd166' : '#8aa5b8', 'right', 800);
    });
    const recent = s.log.slice(0, 3).map((e) => `${e.name} +${e.value}c`).join('   ·   ') || 'No catches yet today.';
    text(`Recent: ${recent}`, W / 2, 356, 13.5, '#9fe8c9', 'center', 600);
    text('↑↓ choose · ENTER buy · B / ESC back to fishing', W / 2, 396, 14, '#d8f4ff', 'center', 700);
  }

  function drawCaught(s) {
    const c = s.lastCatch; if (!c) return;
    panel(430, 96, 420, 196, 0.92);
    text('🎉 CAUGHT!', W / 2, 128, 30, '#ffd166', 'center', 900);
    drawFish({ sp: { color: c.color, belly: '#ffffff', size: Math.min(52, c.size + 14) }, x: W / 2, y: 182, dir: 1, phase: s.t * 4 }, s.t, false);
    text(`${c.name} — ${c.rarity} · ${c.weight} kg`, W / 2, 232, 19, '#ffffff', 'center', 800);
    text(`+${c.value} coins   ·   Caught today: ${s.catches}   ·   Day worth: ${s.earned}c`, W / 2, 258, 14.5, '#9fe8c9', 'center', 700);
    text('ENTER / click to cast again · B for shop & log', W / 2, 280, 13, '#bff1ff', 'center', 600);
  }

  function drawTitle(s) {
    ctx.fillStyle = 'rgba(4,16,34,0.34)'; ctx.fillRect(0, 0, W, H);
    panel(316, 58, 648, 330, 0.9);
    text('THE GLASS REEF', W / 2, 112, 54, '#ffffff', 'center', 900);
    text('a clear-water fishing day', W / 2, 150, 19, '#7ef0e2', 'center', 700);
    const lines = [
      'The water is glass: every fish is visible. Cast at the shadow you want.',
      'Hold + release SPACE (or mouse) to cast · click the instant ! flashes.',
      'Hold to reel, but ease off when the fish surges or the line snaps.',
      'Q sonar ping reveals species & value · B opens the pier shop & day log.',
      'One day, dawn to night. Rarer fish bite after dusk. Beat your best day!',
    ];
    lines.forEach((l, i) => text(l, W / 2, 192 + i * 27, 15.5, '#eaf7ff', 'center', 600));
    const pulse = 0.75 + Math.sin(s.t * 4) * 0.25;
    ctx.globalAlpha = pulse; text('▶  PRESS ENTER OR CLICK TO FISH', W / 2, 348, 21, '#ffd166', 'center', 900); ctx.globalAlpha = 1;
    if (s.best) text(`Best day so far: ${s.best}c`, W / 2, 374, 14, '#9fe8c9', 'center', 700);
  }

  function drawOver(s) {
    ctx.fillStyle = 'rgba(3,10,24,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(356, 62, 568, 356, 0.94);
    text('🌙 THE DAY IS DONE', W / 2, 104, 34, '#ffffff', 'center', 900);
    text(`Caught: ${s.catches} fish   ·   Escaped: ${s.escaped}`, W / 2, 146, 17, '#bff1ff', 'center', 700);
    text(`Day worth: ${s.earned} coins`, W / 2, 180, 26, '#ffd166', 'center', 900);
    text(s.earned >= s.best && s.earned > 0 ? '🏆 New best day!' : `Best day: ${s.best}c`, W / 2, 212, 15, '#9fe8c9', 'center', 700);
    s.log.slice(0, 5).forEach((e, i) => {
      text(`${e.name} (${e.rarity}, ${e.weight}kg)`, W / 2 - 190, 248 + i * 26, 14.5, '#ffffff');
      text(`+${e.value}c`, W / 2 + 190, 248 + i * 26, 14.5, '#ffd166', 'right', 800);
    });
    text('ENTER for a new dawn', W / 2, 392, 16, '#7ef0e2', 'center', 800);
  }

  function draw(s) {
    const scale = Math.min(canvas.width / W, canvas.height / H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#08182c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
    drawScene(s);
    if (s.phase !== PHASE.TITLE) drawHUD(s);
    // Day log rides along on the right during play so the catch record is always visible.
    if ([PHASE.AIM, PHASE.REEL, PHASE.WAIT, PHASE.BITE].includes(s.phase) && s.catches > 0) drawLogPanel(s, W - 362, 116, 348);
    if (s.phase === PHASE.TITLE) drawTitle(s);
    if (s.phase === PHASE.CAUGHT) { drawCaught(s); drawLogPanel(s, W - 362, 116, 348); }
    if (s.phase === PHASE.SHOP) drawShop(s);
    if (s.phase === PHASE.OVER) drawOver(s);
    if (s.phase === PHASE.PAUSED) { ctx.fillStyle = 'rgba(4,14,28,0.5)'; ctx.fillRect(0, 0, W, H); text('⏸ PAUSED — P to resume', W / 2, H / 2, 34, '#ffffff', 'center', 900); }
  }
  return { draw };
}
