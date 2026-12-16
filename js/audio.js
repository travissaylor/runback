/* Runback: sound effects synthesized with WebAudio. No audio files. */
(function (RB) {
  'use strict';

  let ctx = null, master = null, crowdGain = null, noiseBuf = null, muted = false, crowdTarget = 0;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Crowd bed: looping noise through a band-pass, level follows the play.
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0;
    src.connect(bp); bp.connect(crowdGain); crowdGain.connect(master);
    src.start();
    return true;
  }

  function tone(freq, dur, opts) {
    if (!ensure()) return;
    opts = opts || {};
    const t0 = ctx.currentTime + (opts.delay || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.gain || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, opts) {
    if (!ensure()) return;
    opts = opts || {};
    const t0 = ctx.currentTime + (opts.delay || 0);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = opts.filter || 'lowpass';
    f.frequency.setValueAtTime(opts.freq || 800, t0);
    if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    g.gain.setValueAtTime(opts.gain || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.02);
  }

  function whistle(long) {
    const dur = long ? 0.7 : 0.25;
    tone(2350, dur, { type: 'square', gain: 0.07 });
    tone(2480, dur, { type: 'square', gain: 0.07 });
  }

  const handlers = {
    kick: function () { whistle(false); tone(140, 0.18, { to: 50, gain: 0.5, delay: 0.3 }); noise(0.08, { freq: 2000, gain: 0.2, delay: 0.3 }); },
    catch: function (ev) { noise(0.07, { freq: 1500, gain: 0.3 }); tone(ev.clean ? 660 : 520, 0.12, { type: 'triangle', gain: 0.2 }); },
    scoop: function () { noise(0.07, { freq: 1500, gain: 0.3 }); },
    alert: function () { tone(196, 0.09, { type: 'triangle', gain: 0.1 }); tone(294, 0.12, { type: 'triangle', gain: 0.1, delay: 0.07 }); },
    bounce: function () { tone(180, 0.1, { to: 90, gain: 0.3 }); },
    juke: function () { noise(0.14, { filter: 'bandpass', freq: 900, to: 2600, gain: 0.25 }); },
    spin: function () { noise(0.4, { filter: 'bandpass', freq: 500, to: 2200, gain: 0.22 }); },
    hurdle: function () { tone(260, 0.3, { to: 620, type: 'triangle', gain: 0.15 }); },
    land: function () { tone(110, 0.1, { to: 60, gain: 0.3 }); },
    lungeMiss: function () { noise(0.2, { freq: 500, gain: 0.25 }); tone(880, 0.1, { type: 'triangle', gain: 0.12, delay: 0.05 }); },
    breakTackle: function () { noise(0.16, { freq: 700, gain: 0.4 }); tone(990, 0.14, { type: 'triangle', gain: 0.14, delay: 0.05 }); },
    blockStart: function () { noise(0.1, { freq: 420, gain: 0.22 }); },
    pancake: function () { noise(0.22, { freq: 300, gain: 0.4 }); tone(90, 0.2, { to: 45, gain: 0.4 }); },
    splash: function () { noise(0.25, { filter: 'highpass', freq: 1800, gain: 0.14 }); },
    exhausted: function () { tone(300, 0.25, { to: 150, type: 'sawtooth', gain: 0.08 }); },
    tackle: function () { noise(0.25, { freq: 380, gain: 0.5 }); tone(80, 0.25, { to: 40, gain: 0.5 }); whistleLater(); },
    oob: function () { whistleLater(); },
    muff: function () { whistleLater(); },
    touchdown: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.28, { type: 'triangle', gain: 0.2, delay: i * 0.11 }); });
      tone(1047, 0.6, { type: 'triangle', gain: 0.2, delay: 0.5 });
      noise(2.2, { filter: 'bandpass', freq: 1100, gain: 0.3 });
    }
  };
  function whistleLater() { setTimeout(function () { whistle(true); }, 250); }

  function frame() {
    if (!ctx || !crowdGain) return;
    crowdGain.gain.setTargetAtTime(crowdTarget, ctx.currentTime, 0.5);
  }

  RB.Audio = {
    unlock: ensure,
    event: function (ev) { if (handlers[ev.type]) handlers[ev.type](ev); },
    ui: function () { tone(700, 0.06, { type: 'triangle', gain: 0.1 }); },
    setCrowd: function (level) { crowdTarget = Math.max(0, Math.min(1, level)) * 0.12; frame(); },
    setMuted: function (m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; },
    isMuted: function () { return muted; }
  };
})(globalThis.RB = globalThis.RB || {});
