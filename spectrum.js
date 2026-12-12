// A short oscilloscope trace lives only in the empty part of a wide player.
// It reuses the analyser's existing PCM samples and the spectrum's clock.
function createTrace(player, samples, floatingPoint) {
  const wide = window.matchMedia("(min-width:861px) and (min-height:451px) and (hover:hover) and (pointer:fine)");
  const width = 320, height = 44, mid = height / 2;
  const count = 65, step = width / (count - 1);
  const curve = new Float32Array(count);
  const envelope = curve.map((_, i) => Math.sin(Math.PI * i / (count - 1)));
  const stride = Math.floor(samples.length / (count * 2));
  const read = floatingPoint ? index => samples[index] : index => (samples[index] - 128) / 128;
  let ctx, ink, mood, lastDraw = 0, unavailable = false;
  let pulseTime = -Infinity, pulseStrength = 0;

  const prepare = () => {
    if (!ctx) {
      const surface = document.createElement("canvas");
      surface.className = "audioTrace";
      surface.setAttribute("aria-hidden", "true");
      surface.width = width * 2; surface.height = height * 2;
      try { ctx = surface.getContext("2d"); } catch {}
      if (!ctx) { unavailable = true; return false; }
      ctx.scale(2, 2);
      ctx.lineJoin = "round";
      surface.addEventListener("contextrestored", () => { ctx.scale(2, 2); mood = null; });
      player.dock.querySelector(".dockLeft").appendChild(surface);
    }
    const selected = document.documentElement.dataset.mood;
    if (mood !== selected) {
      mood = selected;
      const theme = getComputedStyle(player.dock);
      ink = ctx.createLinearGradient(0, 0, width, 0);
      ink.addColorStop(0, "transparent");
      ink.addColorStop(.22, theme.getPropertyValue("--a1"));
      ink.addColorStop(.5, "#fff");
      ink.addColorStop(.78, theme.getPropertyValue("--a3"));
      ink.addColorStop(1, "transparent");
    }
    return true;
  };

  const stroke = scale => {
    ctx.beginPath();
    ctx.moveTo(0, mid);
    for (let i = 1; i < count - 1; i++) {
      ctx.quadraticCurveTo(i * step, mid + scale * curve[i],
        (i + .5) * step, mid + scale * .5 * (curve[i] + curve[i + 1]));
    }
    ctx.lineTo(width, mid);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  };
  // Two highlights leave the centre on a musical onset. They sample the
  // current trace, including its vertical displacement, with no extra clock.
  const drawPulse = (time, beat, kick) => {
    if (beat && beat - pulseTime > 380 && time - beat < 110 && kick > .25) {
      pulseTime = beat;
      pulseStrength = kick;
    }
    const phase = (time - pulseTime) / 530;
    if (phase >= 1) return;
    ctx.fillStyle = ink;
    const middle = (count - 1) / 2;
    for (let trail = 0; trail < 4; trail++) {
      const age = phase - trail * .034;
      if (age < 0) break;
      const distance = middle * age * (1.45 - age * .45);
      ctx.beginPath();
      for (let side = -1; side <= 1; side += 2) {
        const pos = middle + side * distance, i = Math.floor(pos);
        const x = pos * step, y = mid - curve[i] - (pos - i) * (curve[i + 1] - curve[i]);
        const radius = 1.7 - .3 * trail;
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
      ctx.globalAlpha = pulseStrength * (1 - phase) / (1 + trail * 1.6);
      ctx.fill();
    }
  };
  const draw = (time, rms, gain, kick, beat) => {
    if (!wide.matches || unavailable || !player.effectsEnabled() || player.motionQuery.matches ||
        time - lastDraw < (player.constrainedDevice ? 80 : 40) || !prepare()) return;
    lastDraw = time;
    // Lock onto a rising zero crossing. Average short sample windows and
    // smooth consecutive traces so a steady note doesn't jump between frames.
    let start = 1;
    while (start < samples.length / 2 && (read(start - 1) > 0 || read(start) <= 0)) start++;
    const amplitude = gain * 16 / Math.max(.18, rms * 1.5);
    for (let i = 1; i < count - 1; i++) {
      let sum = 0;
      const offset = start + i * stride;
      for (let j = 0; j < stride; j++) sum += read(offset + j);
      const y = Math.max(-20, Math.min(20, sum * amplitude / stride));
      curve[i] += (envelope[i] * y - curve[i]) * .56;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = ink;
    ctx.globalAlpha = .22;
    stroke(.65);
    ctx.globalAlpha = .62 + kick * .25;
    stroke(-1);
    ctx.lineWidth = 4;
    ctx.globalAlpha = .09 + kick * .08;
    ctx.stroke();
    if (!player.constrainedDevice) drawPulse(time, beat, kick);
  };
  return { draw, reset: () => { curve.fill(0); lastDraw = 0; pulseTime = -Infinity; } };
}

// Loaded on first playback. The player owns the audio graph and its lifecycle.
export function createSpectrum(player) {
  const analyser = player.analyser;
  const eqEl = player.eqEl;
  const dock = player.dock;
  const toggleBtn = player.toggleBtn;
  const motionQuery = player.motionQuery;
  const finePointerQuery = player.finePointerQuery;
  const constrainedDevice = player.constrainedDevice;
  const effectsEnabled = player.effectsEnabled;
  const canVisualize = player.canVisualize;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const bars = Array.from(eqEl.querySelectorAll("i"));
  const freq = new Uint8Array(analyser.frequencyBinCount);
  const floatSamples = typeof analyser.getFloatTimeDomainData === "function";
  const waveform = floatSamples ? new Float32Array(analyser.fftSize) : new Uint8Array(analyser.fftSize);
  const trace = createTrace(player, waveform, floatSamples);
  // A media element applies its volume before the analyser. Keep the default
  // look at 90%, compensate quieter settings by at most 18 dB, and leave
  // both the audible path and true silence untouched.
  const minDb = analyser.minDecibels, maxDb = analyser.maxDecibels;
  let displayGain = 1;
  const calibrate = () => {
    const volume = player.audio.volume;
    displayGain = volume > 0 ? clamp(0.9 / volume, 1, 8) : 1;
    const offset = 20 * Math.log10(displayGain);
    analyser.minDecibels = minDb - offset;
    analyser.maxDecibels = maxDb - offset;
  };
  player.audio.addEventListener("volumechange", () => {
    calibrate();
    if (!player.audio.muted && player.audio.volume && canVisualize() && !vizRAF && !vizTimer) syncViz();
  });
  calibrate();
  const binHz = analyser.context.sampleRate / analyser.fftSize;
  // Logarithmic bands separate bass, voices and treble instead of
  // sampling one widely spaced bin per bar.
  const lowHz = 45, highHz = Math.min(16000, analyser.context.sampleRate / 2);
  const bands = bars.map((_, i) => {
    const start = Math.max(1, Math.floor(lowHz * (highHz / lowHz) ** (i / bars.length) / binHz));
    const end = Math.min(freq.length, Math.max(start + 1, Math.ceil(lowHz * (highHz / lowHz) ** ((i + 1) / bars.length) / binHz)));
    return { start, end };
  });

  const REST_LEVEL = 0.055;
  const ARRIVAL_MS = 240;
  let arrivalElapsed = 0;
  let releaseLayer = null;
  const levels = new Float32Array(bars.length).fill(REST_LEVEL);
  const echoes = new Float32Array(bars.length).fill(REST_LEVEL);
  const peaks = new Float32Array(bars.length).fill(REST_LEVEL);
  const peakHolds = new Float32Array(bars.length);
  const previousBandEnergy = new Float32Array(bars.length);
  const previousBars = new Array(bars.length).fill("");
  let hasSpectrum = false;
  let vizRAF = 0;
  let vizTimer = 0;
  let lastAnimationFrame = 0;
  let lastFrame = 0;
  let nextFrame = 0;
  let quietMs = 0;
  let lastAccentFrame = 0;
  let previousEnergy = "";
  let previousKick = "";
  let lastBeat = 0;
  let bassAverage = 0;
  let rmsAverage = 0;
  let fluxAverage = 0;
  let glowEnergy = 0;
  let kick = 0;
  // One small, pixel-ratio-capped canvas replaces dozens of per-frame style
  // writes. Keep the HTML bars as a fallback if Canvas 2D is unavailable.
  let spectrumCanvas = null, spectrumContext = null, canvasUnavailable = false;
  let spectrumWidth = 0, spectrumHeight = 0, spectrumDpr = 0;
  let spectrumDirty = true;
  let canvasVisible = false;
  const columnOrder = bars.map((_, i) => i < bars.length / 2 ? bars.length - 2 - i * 2 : (i - bars.length / 2) * 2 + 1);
  const columnColors = columnOrder.map(band => `hsl(${315 - band / Math.max(1, bars.length - 1) * 135}, 100%, 65%)`);
  const particles = Array.from({ length: 16 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0 }));
  let particleIndex = 0;
  let lastSpectrumBeat = 0;
  let spectrumGradients = [];
  let columnGradient = null;
  let floorGradient = null;
  let segmentPattern = null;
  let spectrumFloor = 0, spectrumTravel = 0, spectrumStep = 0, spectrumBarWidth = 0;
  const columnPositions = new Float64Array(bars.length);
  const columnTops = new Float64Array(bars.length);
  const particleColumns = [5, 11, 16, 22];
  const setSpectrumSize = (width, height) => {
    if (width === spectrumWidth && height === spectrumHeight) return;
    spectrumWidth = width; spectrumHeight = height; spectrumDirty = true;
  };
  const measureSpectrum = () => {
    // A tilted dock changes getBoundingClientRect without changing the Canvas
    // content box. Measure layout dimensions so the texture stays sharp.
    const style = window.getComputedStyle(eqEl);
    setSpectrumSize(Number.parseFloat(style.width) || eqEl.clientWidth, Number.parseFloat(style.height) || eqEl.clientHeight);
  };

  const prepareSpectrum = () => {
    if (canvasUnavailable || !eqEl) return false;
    if (!spectrumCanvas) {
      spectrumCanvas = document.createElement("canvas");
      spectrumCanvas.className = "eqCanvas";
      spectrumCanvas.setAttribute("aria-hidden", "true");
      try { spectrumContext = spectrumCanvas.getContext("2d"); } catch { canvasUnavailable = true; }
      if (!spectrumContext) { canvasUnavailable = true; return false; }
      spectrumCanvas.addEventListener("contextrestored", () => { spectrumDirty = true; });
      eqEl.appendChild(spectrumCanvas);
      measureSpectrum();
      if (window.ResizeObserver) {
        new ResizeObserver(entries => {
          const box = entries[0].contentRect;
          setSpectrumSize(box.width, box.height);
        }).observe(eqEl);
      } else {
        window.addEventListener("resize", measureSpectrum, { passive: true });
      }
    }
    const dpr = Math.min(window.devicePixelRatio || 1, constrainedDevice || !finePointerQuery.matches ? 1.5 : 2);
    if (spectrumDirty || spectrumDpr !== dpr) {
      spectrumDpr = dpr; spectrumDirty = false;
      spectrumCanvas.width = Math.max(1, Math.round(spectrumWidth * dpr));
      spectrumCanvas.height = Math.max(1, Math.round(spectrumHeight * dpr));
      spectrumContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      spectrumFloor = spectrumHeight - 6;
      spectrumTravel = spectrumFloor - 2;
      spectrumStep = spectrumWidth / bars.length;
      spectrumBarWidth = Math.max(1, spectrumStep - (spectrumWidth < 150 ? 1 : 1.8));
      for (let column = 0; column < bars.length; column++) {
        columnPositions[column] = column * spectrumStep + (spectrumStep - spectrumBarWidth) / 2;
      }
      columnGradient = spectrumContext.createLinearGradient(0, 0, spectrumWidth, 0);
      spectrumGradients = columnColors.map((color, column) => {
        columnGradient.addColorStop((column + .5) / bars.length, color);
        const gradient = spectrumContext.createLinearGradient(0, spectrumHeight, 0, 0);
        gradient.addColorStop(0, color); gradient.addColorStop(0.72, color); gradient.addColorStop(1, "#ffffff");
        return gradient;
      });
      floorGradient = spectrumContext.createLinearGradient(0, 0, spectrumWidth, 0);
      floorGradient.addColorStop(0, "#00e5ff"); floorGradient.addColorStop(0.5, "#ff36bb"); floorGradient.addColorStop(1, "#00e5ff");
      // Segment gaps are static. Rasterize one strip on resize, then reuse it
      // for every column instead of painting each tiny gap on every frame.
      const strip = document.createElement("canvas");
      strip.width = 1; strip.height = Math.max(1, Math.ceil(spectrumHeight));
      const stripContext = strip.getContext("2d");
      segmentPattern = null;
      if (stripContext) {
        stripContext.fillStyle = "#09091b";
        for (let y = spectrumHeight - 9; y > 0; y -= 3.5) stripContext.fillRect(0, y, 1, 0.7);
        segmentPattern = spectrumContext.createPattern(strip, "repeat");
      }
    }
    if (!canvasVisible) { eqEl.classList.add("is-canvas"); canvasVisible = true; }
    return true;
  };

  const renderSpectrum = dt => {
    if (!prepareSpectrum()) {
      for (let i = 0; i < bars.length; i++) {
        const value = `scaleY(${levels[i].toFixed(3)})`;
        if (value !== previousBars[i]) { bars[i].style.transform = value; previousBars[i] = value; }
      }
      return;
    }
    const ctx = spectrumContext, w = spectrumWidth, h = spectrumHeight;
    const floor = spectrumFloor, travel = spectrumTravel, step = spectrumStep, barWidth = spectrumBarWidth;
    const decorativeMotion = effectsEnabled() && !motionQuery.matches;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = floorGradient;
    ctx.globalAlpha = glowEnergy * 0.12;
    ctx.fillRect(0, h * 0.48, w, h * 0.52);

    // The expanding arcs are driven by detected onsets, never a timer.
    if (decorativeMotion && kick > 0.02) {
      ctx.strokeStyle = floorGradient;
      ctx.globalAlpha = kick * 0.65;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(w / 2, floor, w * (0.1 + (1 - kick) * 0.5), travel * (0.25 + (1 - kick) * 0.85), 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    if (decorativeMotion && lastBeat !== lastSpectrumBeat && kick > 0.1) {
      lastSpectrumBeat = lastBeat;
      for (const column of particleColumns) {
        const band = columnOrder[Math.min(column, bars.length - 1)];
        if (levels[band] < 0.18) continue;
        const particle = particles[particleIndex++ % particles.length];
        particle.x = (column + 0.5) * step; particle.y = floor - levels[band] * travel;
        particle.vx = (column - bars.length / 2) * 0.0014; particle.vy = -0.035;
        particle.life = 1;
      }
    }
    // Draw trails, reflections and halos in two batches. The cached horizontal
    // gradient retains the column hues without changing paint 84 times.
    ctx.fillStyle = columnGradient;
    ctx.globalAlpha = .18;
    ctx.beginPath();
    for (let column = 0; column < bars.length; column++) {
      const band = columnOrder[column], x = columnPositions[column];
      ctx.rect(x, floor - echoes[band] * travel, barWidth, echoes[band] * travel);
      ctx.rect(x, floor + 2, barWidth, levels[band] * 4);
    }
    ctx.fill();
    ctx.globalAlpha = .16 + kick * .1;
    ctx.beginPath();
    for (let column = 0; column < bars.length; column++) {
      const band = columnOrder[column], x = columnPositions[column];
      const top = columnTops[column] = floor - levels[band] * travel;
      ctx.rect(x - 1.4, top - .5, barWidth + 2.8, floor - top + 1);
    }
    ctx.fill();
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    for (let column = 0; column < bars.length; column++) {
      const x = columnPositions[column], top = columnTops[column];
      ctx.fillStyle = spectrumGradients[column];
      ctx.fillRect(x, top, barWidth, Math.max(1, floor - top));
      if (segmentPattern) {
        ctx.rect(x, top + 1, barWidth, Math.max(0, floor - top - 1));
      } else {
        for (let y = floor - 3; y > top + 1; y -= 3.5) ctx.rect(x, y, barWidth, 0.7);
      }
    }
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = segmentPattern || "#09091b";
    ctx.fill();
    ctx.beginPath();
    for (let column = 0; column < bars.length; column++) {
      ctx.rect(columnPositions[column], floor - peaks[columnOrder[column]] * travel - 1.2, barWidth, 1.1);
    }
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#e9fbff";
    ctx.fill();
    // Smooth the real band envelope into a neon ribbon without blur filters
    // or extra DOM layers. Midpoints preserve peaks while softening corners.
    ctx.beginPath();
    let ridgeX = 0, ridgeY = 0;
    for (let column = 0; column < bars.length; column++) {
      const x = (column + 0.5) * step, y = columnTops[column];
      if (!column) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(ridgeX, ridgeY, (ridgeX + x) / 2, (ridgeY + y) / 2);
      ridgeX = x; ridgeY = y;
    }
    ctx.lineTo(ridgeX, ridgeY);
    ctx.strokeStyle = floorGradient; ctx.lineWidth = 3; ctx.globalAlpha = 0.2; ctx.stroke();
    ctx.strokeStyle = "#edffff"; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.72; ctx.stroke();
    let particlePaintReady = false;
    for (const particle of particles) {
      if (particle.life <= 0) continue;
      if (!decorativeMotion) { particle.life = 0; continue; }
      // Particle colors and stroke width are identical. Set them once per
      // batch, retaining each particle's own opacity and original draw order.
      if (!particlePaintReady) {
        ctx.strokeStyle = floorGradient; ctx.lineWidth = 0.8; ctx.fillStyle = "#f3fdff";
        particlePaintReady = true;
      }
      particle.life = Math.max(0, particle.life - dt / 340);
      particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += dt * 0.00006;
      ctx.beginPath();
      ctx.moveTo(particle.x - particle.vx * 32, particle.y - particle.vy * 32);
      ctx.lineTo(particle.x, particle.y);
      ctx.globalAlpha = particle.life * 0.45; ctx.stroke();
      ctx.globalAlpha = particle.life * 0.85;
      ctx.fillRect(particle.x, particle.y, 1.4, 1.4);
    }
    ctx.globalAlpha = 0.3 + kick * 0.45; ctx.fillStyle = floorGradient;
    ctx.fillRect(0, floor + 0.5, w, 0.8);
    ctx.globalAlpha = 1;
  };

  const canTransition = () => player.isPageActive() && effectsEnabled() && !motionQuery.matches;
  const discardRelease = () => {
    if (releaseLayer) releaseLayer.remove();
    releaseLayer = null;
  };
  const releaseLastFrame = () => {
    // Keep at most one outgoing frame, including when several tracks are skipped.
    if (!hasSpectrum || releaseLayer) return;
    let frame;
    if (canvasVisible) {
      frame = document.createElement("canvas");
      frame.width = spectrumCanvas.width;
      frame.height = spectrumCanvas.height;
      const context = frame.getContext("2d");
      if (!context) return;
      context.drawImage(spectrumCanvas, 0, 0);
    } else {
      frame = document.createElement("div");
      for (const bar of bars) frame.appendChild(bar.cloneNode(false));
    }
    frame.className = "eqRelease";
    const finish = () => { if (releaseLayer === frame) discardRelease(); };
    frame.addEventListener("animationend", finish, { once: true });
    frame.addEventListener("animationcancel", finish, { once: true });
    releaseLayer = frame;
    eqEl.appendChild(frame);
  };

  const haltSampling = () => {
    cancelAnimationFrame(vizRAF);
    clearTimeout(vizTimer);
    vizRAF = 0;
    vizTimer = 0;
    lastAnimationFrame = 0;
    lastFrame = nextFrame = quietMs = 0;
    lastAccentFrame = 0;
    kick = 0;
    bassAverage = 0;
    rmsAverage = 0;
    fluxAverage = 0;
    glowEnergy = 0;
    trace.reset();
    dock.classList.remove("visual-active");
    if (previousEnergy !== "0") toggleBtn.style.setProperty("--energy", "0");
    if (previousKick !== "0") toggleBtn.style.setProperty("--kick", "0");
    previousEnergy = previousKick = "0";
  };

  const resetBands = () => {
    hasSpectrum = false;
    eqEl.dataset.state = "idle";
    eqEl.classList.remove("is-canvas");
    canvasVisible = false;
    if (spectrumContext) spectrumContext.clearRect(0, 0, spectrumWidth, spectrumHeight);
    for (const particle of particles) particle.life = 0;
    lastBeat = lastSpectrumBeat = 0;
    for (let i = 0; i < bars.length; i++) {
      if (previousBars[i]) bars[i].style.removeProperty("transform");
      levels[i] = REST_LEVEL;
      echoes[i] = peaks[i] = REST_LEVEL;
      peakHolds[i] = 0;
      previousBandEnergy[i] = 0;
      previousBars[i] = "";
    }
  };

  const stopViz = (reset = false) => {
    haltSampling();
    if (reset || !player.wantsPlayback() || !canTransition()) discardRelease();
    if (reset) resetBands();
    else eqEl.dataset.state = hasSpectrum ? "frozen" : "idle";
  };
  const changeTrack = () => {
    const animate = canTransition();
    if (animate) releaseLastFrame();
    else discardRelease();
    haltSampling();
    resetBands();
    arrivalElapsed = animate ? 0 : ARRIVAL_MS;
  };

  const visualFrame = time => {
    vizRAF = 0;
    if (!canVisualize()) { stopViz(); return; }
    lastAnimationFrame = time;
    if (draw(time) !== false) vizRAF = requestAnimationFrame(visualFrame);
  };
  const watchVisualFrames = () => {
    vizTimer = 0;
    if (!canVisualize()) { stopViz(); return; }
    const time = performance.now();
    const stalled = time - lastAnimationFrame >= 150;
    // Keep the real RAF alive so normal browser scheduling resumes immediately.
    // A visible embedded preview still gets its bounded fallback when needed.
    if (stalled && draw(time) === false) return;
    vizTimer = setTimeout(watchVisualFrames, stalled ? 34 : 150);
  };
  const scheduleViz = () => {
    // One low-frequency watchdog replaces creating/cancelling a timer per RAF.
    lastAnimationFrame = performance.now();
    vizRAF = requestAnimationFrame(visualFrame);
    vizTimer = setTimeout(watchVisualFrames, 150);
  };
  const draw = ts => {
    const reducedMotion = motionQuery.matches;
    const frameInterval = reducedMotion || constrainedDevice || !finePointerQuery.matches ? 1000 / 30 : 1000 / 60;
    if (ts < nextFrame - 1) return;
    // Keep the fractional remainder on 90/144 Hz displays, without trying to
    // catch up with a burst of frames after a stall.
    nextFrame = (ts - nextFrame >= frameInterval ? ts : nextFrame) + frameInterval;
    const elapsed = lastFrame ? ts - lastFrame : frameInterval;
    lastFrame = ts;
    const muted = player.audio.muted || player.audio.volume === 0;
    const dt = Math.min(elapsed, 64);
    const center = floatSamples ? 0 : 128;
    let squareSum = 0;
    if (muted) {
      if (!quietMs) waveform.fill(center);
    } else {
      if (floatSamples) analyser.getFloatTimeDomainData(waveform);
      else analyser.getByteTimeDomainData(waveform);
      for (let i = 0; i < waveform.length; i++) {
        const sample = waveform[i] - center;
        squareSum += sample * sample;
      }
    }
    // Let the last peaks settle. Explicit mute can sleep until volumechange,
    // while a quiet passage still needs occasional input samples.
    quietMs = squareSum ? 0 : quietMs + dt;
    if (quietMs > 1000 && (canvasUnavailable || !spectrumDirty)) {
      if (muted) {
        haltSampling();
        eqEl.dataset.state = "silent";
        return false;
      }
      nextFrame = ts + 50;
      return;
    }
    if (squareSum) analyser.getByteFrequencyData(freq);
    else if (quietMs === dt) freq.fill(0);
    let arrival = 1;
    if (arrivalElapsed < ARRIVAL_MS) {
      arrivalElapsed = canTransition() ? Math.min(ARRIVAL_MS, arrivalElapsed + dt) : ARRIVAL_MS;
      const t = arrivalElapsed / ARRIVAL_MS;
      arrival = t * t * (3 - 2 * t);
    }
    const rms = Math.sqrt(squareSum / waveform.length) * displayGain / (floatSamples ? 1 : 128);
    const signal = clamp(rms / 0.025, 0, 1);
    let flux = 0;
    let bass = 0;
    // All 28 bands share their attack/release time constants for this frame.
    // Compute the exact smoothing coefficients once instead of 28 exponentials.
    const attackBlend = 1 - Math.exp(-dt / (reducedMotion ? 14 : 8));
    const releaseBlend = 1 - Math.exp(-dt / (reducedMotion ? 95 : 65));

    for (let i = 0; i < bars.length; i++) {
      const start = bands[i].start, end = bands[i].end;
      let sum = 0, peak = 0;
      for (let bin = start; bin < end; bin++) { const value = freq[bin]; sum += value; if (value > peak) peak = value; }
      const value = (sum / (end - start) * 0.65 + peak * 0.35) / 255;
      const strength = Math.pow(clamp((value - 0.08) / 0.87, 0, 1), 1.9) * signal;
      const onset = Math.max(0, strength - previousBandEnergy[i]);
      flux += onset;
      if (i < 7) bass += strength / 7;
      previousBandEnergy[i] = strength;
      const punch = clamp(strength * (0.88 + kick * 0.18) + onset * 2.8, 0, 1);
      const target = REST_LEVEL + punch * arrival * (1 - REST_LEVEL);
      levels[i] += (target - levels[i]) * (target > levels[i] ? attackBlend : releaseBlend);
      echoes[i] = Math.max(levels[i], echoes[i] - dt / 720);
      if (levels[i] >= peaks[i]) { peaks[i] = levels[i]; peakHolds[i] = 110; }
      else if (peakHolds[i] > 0) peakHolds[i] -= dt;
      else peaks[i] = Math.max(levels[i], peaks[i] - dt / 460);
    }
    hasSpectrum = true;

    // Compare a transient with the recent spectral change of this recording.
    // Scale for the analysis interval so a 30Hz phone is not twice as eager.
    flux /= bars.length * Math.sqrt(Math.max(1, dt * .06));
    const loudness = (1 - Math.exp(-rms * 3.5)) * arrival;
    glowEnergy += (loudness - glowEnergy) * (1 - Math.exp(-dt / 70));
    bassAverage += (bass - bassAverage) * (1 - Math.exp(-dt / 450));
    rmsAverage += (rms - rmsAverage) * (1 - Math.exp(-dt / 550));
    const onset = flux / Math.max(.016, fluxAverage * 1.55);
    const thump = rms > rmsAverage * 1.04 ? bass / Math.max(.2, bassAverage * 1.12) : 0;
    fluxAverage += (flux - fluxAverage) * (1 - Math.exp(-dt / 400));
    if (rms > .012 && ts - lastBeat > 190 && Math.max(onset, thump) > 1) {
      const accent = clamp(.34 + .38 * Math.max(onset, thump) + .8 * rms, 0, 1);
      kick = accent * (reducedMotion ? .45 : 1) * arrival;
      lastBeat = ts;
    } else {
      kick *= Math.exp(-dt / 150);
    }
    if (kick < 0.005) kick = 0;
    // CSS accents need less bandwidth than the small canvas. Quantize and
    // cap their paint-triggering writes at 25 Hz instead of every display frame.
    if (ts - lastAccentFrame >= 40) {
      lastAccentFrame = ts;
      const energy = (effectsEnabled() ? glowEnergy * (reducedMotion ? 0.65 : 1) : 0).toFixed(2);
      const pulse = effectsEnabled() && kick ? kick.toFixed(2) : "0";
      if (energy !== previousEnergy) { toggleBtn.style.setProperty("--energy", energy); previousEnergy = energy; }
      if (pulse !== previousKick) { toggleBtn.style.setProperty("--kick", pulse); previousKick = pulse; }
    }
    renderSpectrum(dt);
    trace.draw(ts, rms, displayGain, kick, lastBeat);
  };

  const syncViz = () => {
    if (!canVisualize()) { stopViz(); return; }
    if (!vizRAF && !vizTimer && (player.audio.muted || !player.audio.volume)) return;
    if (eqEl) eqEl.dataset.state = "active";
    dock.classList.add("visual-active");
    if (!vizRAF && !vizTimer) scheduleViz();
  };

  return { start: syncViz, stop: stopViz, changeTrack };
}
