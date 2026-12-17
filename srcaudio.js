window.FDAudio = (function () {
  let ctx = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineFilter = null;
  let engineGain = null;
  let screechGain = null;
  let nitroGain = null;
  let isInit = false;
  let muted = false;

  function unlock() {
    if (isInit) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();

    // Dual-oscillator engine synth
    engineOsc1 = ctx.createOscillator();
    engineOsc2 = ctx.createOscillator();
    engineOsc1.type = 'sawtooth';
    engineOsc2.type = 'triangle';

    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 320;

    engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    engineOsc1.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ctx.destination);

    engineOsc1.start();
    engineOsc2.start();

    // Noise buffer for tire screech & nitro whoosh
    const bufferSize = ctx.sampleRate * 1.5;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const screechSrc = ctx.createBufferSource();
    screechSrc.buffer = noiseBuf;
    screechSrc.loop = true;
    const screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1350;
    screechFilter.Q.value = 4.5;
    screechGain = ctx.createGain();
    screechGain.gain.value = 0;
    screechSrc.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(ctx.destination);
    screechSrc.start();

    const nitroSrc = ctx.createBufferSource();
    nitroSrc.buffer = noiseBuf;
    nitroSrc.loop = true;
    const nitroFilter = ctx.createBiquadFilter();
    nitroFilter.type = 'lowpass';
    nitroFilter.frequency.value = 650;
    nitroGain = ctx.createGain();
    nitroGain.gain.value = 0;
    nitroSrc.connect(nitroFilter);
    nitroFilter.connect(nitroGain);
    nitroGain.connect(ctx.destination);
    nitroSrc.start();

    isInit = true;
  }

  function setMuted(val) {
    muted = !!val;
    if (muted) stopLoop();
  }

  function stopLoop() {
    if (!isInit || !ctx) return;
    const now = ctx.currentTime;
    engineGain.gain.setTargetAtTime(0, now, 0.05);
    screechGain.gain.setTargetAtTime(0, now, 0.05);
    nitroGain.gain.setTargetAtTime(0, now, 0.05);
  }

  function updateRaceAudio(speedRatio, gear, isNitro, driftAmount) {
    if (!isInit || !ctx || muted) return;
    const now = ctx.currentTime;
    const gearFactor = (speedRatio * 6) % 1;
    const baseFreq = 46 + speedRatio * 105 + gearFactor * 48 + (isNitro ? 38 : 0);

    engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.04);
    engineFilter.frequency.setTargetAtTime(280 + speedRatio * 1400 + (isNitro ? 600 : 0), now, 0.05);
    engineGain.gain.setTargetAtTime(0.06 + speedRatio * 0.07, now, 0.05);

    const screechVol = driftAmount > 0.25 && speedRatio > 0.25 ? Math.min(0.09, driftAmount * 0.08) : 0;
    screechGain.gain.setTargetAtTime(screechVol, now, 0.04);
    nitroGain.gain.setTargetAtTime(isNitro ? 0.11 : 0, now, 0.06);
  }

  function playCrash() {
    if (!isInit || !ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.26);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  function playBeep(freq, dur) {
    if (!isInit || !ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq || 660, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.09));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (dur || 0.09));
  }

  function playCoin() {
    playBeep(880, 0.08);
    setTimeout(() => playBeep(1320, 0.12), 70);
  }

  return {
    unlock,
    setMuted,
    stopLoop,
    updateRaceAudio,
    playCrash,
    playBeep,
    playCoin
  };
})();
