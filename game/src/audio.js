// Tiny WebAudio bleeps, created on first user gesture; silent if unavailable.
let ctx = null;
export function beep(kind) {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const notes = { cast: [520, 780], splash: [300, 180], bite: [980, 1240], catch: [660, 880, 1320], coin: [1180, 1560], snap: [220, 90], ping: [1420] };
    const seq = notes[kind] || [660];
    seq.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === 'ping' ? 'sine' : 'triangle'; o.frequency.value = f;
      const t = ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.24);
    });
  } catch { /* audio is decoration */ }
}
