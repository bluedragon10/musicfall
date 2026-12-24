/* Musicfall — In-browser polyphonic piano Audio-to-MIDI FFT transcriber */
(function (global) {
  'use strict';

  /* In-place radix-2 Cooley-Tukey FFT */
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wlenR = Math.cos(ang);
      const wlenI = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let wr = 1, wi = 0;
        for (let j = 0; j < len / 2; j++) {
          const uR = re[i + j], uI = im[i + j];
          const vR = re[i + j + len / 2] * wr - im[i + j + len / 2] * wi;
          const vI = re[i + j + len / 2] * wi + im[i + j + len / 2] * wr;
          re[i + j] = uR + vR;
          im[i + j] = uI + vI;
          re[i + j + len / 2] = uR - vR;
          im[i + j + len / 2] = uI - vI;
          const nwR = wr * wlenR - wi * wlenI;
          wi = wr * wlenI + wi * wlenR;
          wr = nwR;
        }
      }
    }
  }

  function makeHann(size) {
    const w = new Float32Array(size);
    for (let i = 0; i < size; i++) w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
    return w;
  }

  /* Iterative harmonic-comb polyphonic pitch detector on a magnitude spectrum */
  const MIN_MIDI = 36; // C2 — excludes sub-bass rumble / kick drums
  const MAX_MIDI = 96; // C7 — excludes cymbal / hi-hat air noise

  /* Reject broadband percussive/noisy frames (drums, snares, hi-hats, applause, hiss) */
  function isTonalFrame(mag, loBin, hiBin, strictness = 0.7) {
    let sum = 0, sumSq = 0, peak = 0, count = 0;
    for (let i = loBin; i <= hiBin; i++) {
      const v = mag[i];
      sum += v;
      sumSq += v * v;
      if (v > peak) peak = v;
      count++;
    }
    if (!count || peak < 1e-5) return false;
    const mean = sum / count;
    const rms = Math.sqrt(sumSq / count);
    const crest = peak / (rms + 1e-9);
    const ratio = peak / (mean + 1e-9);
    // Pure piano notes have very high crest (> 6–12); snares/hi-hats sit low (< 3.5)
    const minCrest = 2.8 + strictness * 2.2;
    const minRatio = 4.5 + strictness * 3.5;
    return crest >= minCrest && ratio >= minRatio;
  }

  function detectPolyPitches(mag, sampleRate, fftSize, maxNotes = 5, energyFloor = 0.015, strictness = 0.7) {
    const res = mag.slice(); // working copy for iterative harmonic subtraction
    const binHz = sampleRate / fftSize;
    const nyquistBin = res.length - 1;
    const found = [];

    // Estimate overall frame energy
    let totalPeak = 0;
    const loBin = Math.max(1, Math.floor(60 / binHz));
    const hiBin = Math.min(nyquistBin, Math.ceil(4200 / binHz));
    for (let i = loBin; i <= hiBin; i++) if (res[i] > totalPeak) totalPeak = res[i];
    if (totalPeak < energyFloor) return found;

    // Skip noisy/percussive frames so drums & cymbals don't become junk piano keys
    if (strictness > 0.1 && !isTonalFrame(mag, loBin, hiBin, strictness)) return found;

    for (let k = 0; k < maxNotes; k++) {
      let bestMidi = -1;
      let bestScore = 0;

      for (let m = MIN_MIDI; m <= MAX_MIDI; m++) {
        const f0 = 440 * Math.pow(2, (m - 69) / 12);
        const b0 = Math.round(f0 / binHz);
        if (b0 < 2 || b0 >= nyquistBin) continue;

        // Read local peak near fundamental
        const peakAt = (bin, radius = 1) => {
          let mx = 0;
          const a = Math.max(1, bin - radius);
          const b = Math.min(nyquistBin, bin + radius);
          for (let i = a; i <= b; i++) if (res[i] > mx) mx = res[i];
          return mx;
        };

        const h1 = peakAt(b0, 1);
        if (h1 < totalPeak * (0.14 + strictness * 0.06)) continue;

        const h2 = b0 * 2 <= nyquistBin ? peakAt(Math.round(f0 * 2 / binHz), 1) : 0;
        const h3 = b0 * 3 <= nyquistBin ? peakAt(Math.round(f0 * 3 / binHz), 2) : 0;
        const h4 = b0 * 4 <= nyquistBin ? peakAt(Math.round(f0 * 4 / binHz), 2) : 0;

        // Real piano keys below C6 have clear harmonic overtones — reject lone noise spikes
        if (strictness >= 0.35 && m < 84 && (h2 + h3) < h1 * (0.12 + strictness * 0.12)) {
          continue;
        }

        // Penalize subharmonic errors (octave-below ghosts)
        const fSub = f0 * 0.5;
        const bSub = Math.round(fSub / binHz);
        const subPen = (m >= 48 && bSub >= 2) ? peakAt(bSub, 1) * (0.34 + strictness * 0.14) : 0;

        // Slightly reward fundamental clarity + harmonic stack
        let score = h1 * 1.1 + h2 * 0.58 + h3 * 0.34 + h4 * 0.16 - subPen;
        if (m > 74) score *= 1.12;
        if (m < 44) score *= 0.90;

        if (score > bestScore) {
          bestScore = score;
          bestMidi = m;
        }
      }

      const confFloor = k === 0 ? (0.55 + strictness * 0.12) : (0.46 + strictness * 0.16);
      if (bestMidi < 0 || bestScore < Math.max(energyFloor * 1.9, totalPeak * confFloor)) {
        break;
      }

      // Skip semitone-adjacent cluster ghosts right during live detection
      if (strictness >= 0.4 && found.some(x => Math.abs(x.midi - bestMidi) === 1)) {
        const fGhost = 440 * Math.pow(2, (bestMidi - 69) / 12);
        const bg = Math.round(fGhost / binHz);
        for (let i = Math.max(1, bg - 2); i <= Math.min(nyquistBin, bg + 2); i++) res[i] *= 0.1;
        continue;
      }

      const f0 = 440 * Math.pow(2, (bestMidi - 69) / 12);
      found.push({ midi: bestMidi, strength: bestScore / (totalPeak + 1e-6) });

      // Subtract harmonics of detected pitch so next chord tone surfaces cleanly
      for (let h = 1; h <= 6; h++) {
        const bh = Math.round((f0 * h) / binHz);
        const rad = h <= 2 ? 2 : 3;
        const atten = h === 1 ? 0.05 : h === 2 ? 0.18 : 0.35;
        for (let i = Math.max(1, bh - rad); i <= Math.min(nyquistBin, bh + rad); i++) {
          res[i] *= atten;
        }
      }
    }

    return found.sort((a, b) => a.midi - b.midi);
  }

  /* Build diatonic pitch-class set from detected key string e.g. "A min" or "C# maj" */
  function buildScaleSet(keyStr) {
    if (!keyStr || keyStr === '—') return null;
    const m = String(keyStr).match(/^([A-G]#?)\s+(maj|min)/i);
    if (!m) return null;
    const rootPc = global.MusicfallMidi.NOTE_NAMES.indexOf(m[1].toUpperCase());
    if (rootPc < 0) return null;
    const intervals = m[2].toLowerCase() === 'min'
      ? [0, 2, 3, 5, 7, 8, 10, 11] // natural + harmonic minor leading tone
      : [0, 2, 4, 5, 7, 9, 11];
    return new Set(intervals.map(iv => (rootPc + iv) % 12));
  }

  /* Piano-Smart Musicality Filter: keeps only clean, harmonious, playable piano notes */
  function filterForPiano(rawNotes, strictness = 0.7) {
    const rawCount = rawNotes.length;
    if (!rawCount || strictness <= 0.02) {
      return {
        notes: rawNotes.slice(),
        key: global.MusicfallMidi.detectKey(rawNotes),
        removedCount: 0
      };
    }

    const sorted = rawNotes.map(n => Object.assign({}, n))
      .filter(n => n.midi >= MIN_MIDI && n.midi <= MAX_MIDI)
      .sort((a, b) => a.time - b.time || a.midi - b.midi);

    // 1. Merge tiny identical-pitch splits within 75ms
    const merged = [];
    for (const n of sorted) {
      let prev = null;
      for (let i = merged.length - 1; i >= Math.max(0, merged.length - 28); i--) {
        if (merged[i].midi === n.midi && Math.abs(n.time - (merged[i].time + merged[i].dur)) < 0.075) {
          prev = merged[i];
          break;
        }
      }
      if (prev) {
        prev.dur = Math.max(prev.dur, n.time + n.dur - prev.time);
        prev.vel = Math.max(prev.vel, n.vel);
      } else {
        merged.push(n);
      }
    }

    // 2. Drop tiny glitch blips & quiet background bleed
    const minDur = 0.085 + strictness * 0.075; // 0.09s..0.16s
    const vels = merged.map(n => n.vel || 80).sort((a, b) => a - b);
    const medVel = vels.length ? vels[Math.floor(vels.length / 2)] : 75;
    const minVel = Math.max(36, Math.round(medVel * (0.48 + strictness * 0.24)));
    let kept = merged.filter(n => n.dur >= minDur && (n.vel || 80) >= minVel);

    // 3. Key-lock filter: remove weak/brief out-of-key stray notes that sound wrong on piano
    const detectedKey = global.MusicfallMidi.detectKey(kept.length >= 6 ? kept : merged);
    const scaleSet = buildScaleSet(detectedKey);
    if (scaleSet && kept.length >= 8) {
      kept = kept.filter(n => {
        const pc = ((n.midi % 12) + 12) % 12;
        if (scaleSet.has(pc)) return true;
        // At balanced strictness, allow only strong sustained intentional accidentals
        if (strictness >= 0.85) return false;
        return n.dur >= 0.28 + strictness * 0.2 && (n.vel || 80) >= medVel * (1.02 + strictness * 0.14);
      });
    }

    // 4. Bucket simultaneous notes (70ms) to kill semitone rubs, octave ghosts & unplayable clusters
    const maxPoly = Math.max(3, Math.round(6 - strictness * 2.5)); // 5..4..3 notes per chord
    const clean = [];
    let i = 0;
    while (i < kept.length) {
      const bucketStart = kept[i].time;
      const bucket = [];
      while (i < kept.length && kept[i].time - bucketStart <= 0.07) {
        bucket.push(kept[i]);
        i++;
      }

      // Drop weaker note in any dissonant semitone rub (|m1 - m2| === 1)
      const byStrength = bucket.slice().sort((a, b) => (b.vel * (0.6 + Math.min(1, b.dur))) - (a.vel * (0.6 + Math.min(1, a.dur))));
      const picked = [];
      for (const cand of byStrength) {
        if (picked.some(x => Math.abs(x.midi - cand.midi) === 1)) continue;
        // Drop weak octave ghost when another note ±12 is dramatically stronger
        const hasStrongerOct = picked.some(x => Math.abs(x.midi - cand.midi) === 12 && x.vel >= cand.vel * (1.42 - strictness * 0.12));
        if (hasStrongerOct && strictness >= 0.55) continue;
        picked.push(cand);
      }

      // Cap chord polyphony while preserving lowest bass + highest melody
      if (picked.length > maxPoly) {
        const sortedP = picked.slice().sort((a, b) => a.midi - b.midi);
        const keepSet = new Set([sortedP[0], sortedP[sortedP.length - 1]]);
        const middle = sortedP.slice(1, -1).sort((a, b) => b.vel - a.vel);
        for (const m of middle) {
          if (keepSet.size >= maxPoly) break;
          keepSet.add(m);
        }
        for (const n of keepSet) clean.push(n);
      } else {
        for (const n of picked) clean.push(n);
      }
    }

    clean.sort((a, b) => a.time - b.time || a.midi - b.midi);
    return {
      notes: clean,
      key: detectedKey,
      removedCount: Math.max(0, rawCount - clean.length)
    };
  }

  /* Autocorrelation BPM estimator from onset flux curve */
  function estimateBpm(flux, frameRate) {
    if (!flux || flux.length < 30) return 110;
    const minLag = Math.max(1, Math.round(frameRate * 60 / 170));
    const maxLag = Math.min(flux.length - 1, Math.round(frameRate * 60 / 60));
    let bestLag = Math.round(frameRate * 60 / 110);
    let bestVal = -1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0;
      for (let i = 0; i < flux.length - lag; i++) sum += flux[i] * flux[i + lag];
      if (sum > bestVal) { bestVal = sum; bestLag = lag; }
    }
    const bpm = Math.round(60 * frameRate / bestLag);
    return Math.max(60, Math.min(180, bpm));
  }

  /* Convert decoded AudioBuffer to polyphonic piano note events */
  async function transcribeAudioBuffer(audioBuffer, onProgress, options = {}) {
    const strictness = options.pianoFilter === false ? 0 : (typeof options.strictness === 'number' ? options.strictness : 0.72);
    const sampleRate = audioBuffer.sampleRate;
    const len = audioBuffer.length;
    const mono = new Float32Array(len);
    const numCh = audioBuffer.numberOfChannels;
    for (let c = 0; c < numCh; c++) {
      const ch = audioBuffer.getChannelData(c);
      for (let i = 0; i < len; i++) mono[i] += ch[i] / numCh;
    }

    // Normalize peak
    let peak = 0;
    for (let i = 0; i < len; i++) if (Math.abs(mono[i]) > peak) peak = Math.abs(mono[i]);
    if (peak > 1e-4) {
      const inv = 0.9 / peak;
      for (let i = 0; i < len; i++) mono[i] *= inv;
    }

    const fftSize = 4096; // ~10.8 Hz resolution at 44.1kHz — great for piano chords
    const hop = 1024;     // ~23 ms frame step
    const frameRate = sampleRate / hop;
    const hann = makeHann(fftSize);
    const re = new Float32Array(fftSize);
    const im = new Float32Array(fftSize);
    const mag = new Float32Array(fftSize / 2);
    const prevMag = new Float32Array(fftSize / 2);

    const numFrames = Math.max(1, Math.floor((len - fftSize) / hop));
    const fluxArr = new Float32Array(numFrames);
    const active = new Map(); // midi -> { startTime, lastTime, maxStrength }
    const notes = [];
    const maxAudioSec = 240; // cap very long files at 4 minutes for snappy UI
    const limitFrames = Math.min(numFrames, Math.floor(maxAudioSec * frameRate));

    for (let f = 0; f < limitFrames; f++) {
      const offset = f * hop;
      const t = offset / sampleRate;

      for (let i = 0; i < fftSize; i++) {
        re[i] = (mono[offset + i] || 0) * hann[i];
        im[i] = 0;
      }
      fft(re, im);

      let flux = 0;
      for (let i = 0; i < fftSize / 2; i++) {
        const m = Math.hypot(re[i], im[i]) / (fftSize * 0.25);
        mag[i] = m;
        const diff = m - prevMag[i];
        if (diff > 0) flux += diff;
        prevMag[i] = m;
      }
      fluxArr[f] = flux;

      const isOnset = f > 2 && flux > fluxArr[f - 1] * 1.42 && flux > 0.35;
      const detected = detectPolyPitches(mag, sampleRate, fftSize, 5, 0.022, strictness);
      const detMap = new Map(detected.map(d => [d.midi, d.strength]));

      // Close notes no longer present or re-articulated on sharp onset
      for (const [m, st] of Array.from(active.entries())) {
        const str = detMap.get(m);
        const age = t - st.startTime;
        const missingTooLong = !str && (t - st.lastTime) > 0.095;
        const reattack = str && isOnset && age > 0.14 && str > st.prevStrength * 1.35;
        if (missingTooLong || reattack) {
          const dur = Math.max(0.08, st.lastTime - st.startTime + 0.06);
          if (dur >= 0.085) {
            notes.push({
              midi: m,
              time: st.startTime,
              dur: Math.min(4.5, dur),
              vel: Math.max(42, Math.min(122, Math.round(52 + st.maxStrength * 56))),
              hand: m >= 60 ? 'right' : 'left'
            });
          }
          active.delete(m);
        }
      }

      // Start or extend detected pitches
      for (const d of detected) {
        if (active.has(d.midi)) {
          const st = active.get(d.midi);
          st.lastTime = t;
          st.prevStrength = d.strength;
          if (d.strength > st.maxStrength) st.maxStrength = d.strength;
        } else {
          active.set(d.midi, { startTime: t, lastTime: t, maxStrength: d.strength, prevStrength: d.strength });
        }
      }

      if (f % 24 === 0) {
        if (onProgress) onProgress(Math.round((f / limitFrames) * 100));
        await new Promise(r => setTimeout(r, 0));
      }
    }

    // Flush remaining active notes
    const endTime = limitFrames * hop / sampleRate;
    for (const [m, st] of active.entries()) {
      const dur = Math.max(0.1, endTime - st.startTime);
      if (dur >= 0.09) {
        notes.push({
          midi: m,
          time: st.startTime,
          dur: Math.min(4.5, dur),
          vel: Math.max(42, Math.min(122, Math.round(52 + st.maxStrength * 56))),
          hand: m >= 60 ? 'right' : 'left'
        });
      }
    }

    notes.sort((a, b) => a.time - b.time || a.midi - b.midi);

    // Light cleanup: merge tiny identical-pitch splits within 55ms
    const merged = [];
    for (const n of notes) {
      let prev = null;
      for (let i = merged.length - 1; i >= Math.max(0, merged.length - 28); i--) {
        if (merged[i].midi === n.midi && Math.abs(n.time - (merged[i].time + merged[i].dur)) < 0.055) {
          prev = merged[i];
          break;
        }
      }
      if (prev) {
        prev.dur = Math.max(prev.dur, n.time + n.dur - prev.time);
        prev.vel = Math.max(prev.vel, n.vel);
      } else {
        merged.push(n);
      }
    }

    const filtered = filterForPiano(merged, strictness);

    if (onProgress) onProgress(100);
    return {
      notes: filtered.notes,
      removedCount: filtered.removedCount,
      bpm: estimateBpm(fluxArr, frameRate),
      key: filtered.key,
      duration: filtered.notes.length ? Math.max(...filtered.notes.map(n => n.time + n.dur)) : audioBuffer.duration
    };
  }

  /* Live stream transcriber for YouTube Tab Audio / Mic */
  class LiveTranscriber {
    constructor(onFrame, onComplete, options = {}) {
      this.onFrame = onFrame;
      this.onComplete = onComplete;
      this.strictness = options.pianoFilter === false ? 0 : (typeof options.strictness === 'number' ? options.strictness : 0.72);
      this.running = false;
      this.ctx = null;
      this.stream = null;
      this.raf = null;
      this.active = new Map();
      this.notes = [];
      this.startTime = 0;
    }

    async start(mode = 'tab') {
      if (this.running) return;
      if (mode === 'tab') {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          throw new Error('Tab audio capture requires Chrome or Edge on http://localhost or https://.');
        }
        try {
          this.stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            preferCurrentTab: true,
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false
            }
          });
        } catch (err) {
          // Fallback for browsers that reject preferCurrentTab
          this.stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false
            }
          });
        }
        const audioTracks = this.stream.getAudioTracks();
        if (!audioTracks.length) {
          this.stop(true);
          throw new Error('No tab audio was shared. Check "Also share tab audio" and try again.');
        }
      } else {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Microphone capture requires http://localhost or https://.');
        }
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      const src = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 4096;
      this.analyser.smoothingTimeConstant = 0.2;
      src.connect(this.analyser);

      this.freqBuf = new Float32Array(this.analyser.frequencyBinCount);
      this.magBuf = new Float32Array(this.analyser.frequencyBinCount);
      this.active.clear();
      this.notes = [];
      this.startTime = performance.now();
      this.running = true;

      // Auto-stop if user stops sharing screen from browser bar
      this.stream.getTracks().forEach(tr => tr.addEventListener('ended', () => {
        if (this.running) this.stop(false);
      }));

      this._loop();
    }

    _loop() {
      if (!this.running) return;
      this.analyser.getFloatFrequencyData(this.freqBuf);
      let maxMag = 0;
      for (let i = 0; i < this.freqBuf.length; i++) {
        const db = this.freqBuf[i];
        const m = db > -95 ? Math.pow(10, db / 20) : 0;
        this.magBuf[i] = m;
        if (m > maxMag) maxMag = m;
      }

      const t = (performance.now() - this.startTime) / 1000;
      const detected = detectPolyPitches(this.magBuf, this.ctx.sampleRate, this.analyser.fftSize, 5, 0.01, this.strictness);
      const detSet = new Set(detected.map(d => d.midi));

      for (const [m, st] of Array.from(this.active.entries())) {
        if (!detSet.has(m) && (t - st.lastTime) > 0.11) {
          const dur = Math.max(0.08, st.lastTime - st.startTime + 0.05);
          this.notes.push({
            midi: m,
            time: st.startTime,
            dur: Math.min(4.0, dur),
            vel: Math.max(48, Math.min(120, Math.round(58 + st.maxStrength * 52))),
            hand: m >= 60 ? 'right' : 'left'
          });
          this.active.delete(m);
        }
      }

      for (const d of detected) {
        if (this.active.has(d.midi)) {
          const st = this.active.get(d.midi);
          st.lastTime = t;
          if (d.strength > st.maxStrength) st.maxStrength = d.strength;
        } else {
          this.active.set(d.midi, { startTime: t, lastTime: t, maxStrength: d.strength });
        }
      }

      if (this.onFrame) {
        const liveWindowStart = Math.max(0, t - 5.5);
        const recent = [];
        for (let i = this.notes.length - 1; i >= 0; i--) {
          const n = this.notes[i];
          if (n.time + n.dur < liveWindowStart) break;
          recent.push(n);
        }
        for (const [m, st] of this.active.entries()) {
          recent.push({
            midi: m,
            time: st.startTime,
            dur: Math.max(0.05, t - st.startTime),
            vel: Math.max(52, Math.min(120, Math.round(58 + st.maxStrength * 52))),
            hand: m >= 60 ? 'right' : 'left',
            live: true
          });
        }
        this.onFrame({
          time: t,
          level: Math.min(1, maxMag * 9),
          activeMidis: Array.from(this.active.keys()).sort((a, b) => a - b),
          noteCount: this.notes.length + this.active.size,
          liveNotes: recent
        });
      }

      this.raf = requestAnimationFrame(() => this._loop());
    }

    stop(discard = false) {
      if (!this.running && !this.stream) return;
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      const endT = (performance.now() - this.startTime) / 1000;
      for (const [m, st] of this.active.entries()) {
        const dur = Math.max(0.1, endT - st.startTime);
        this.notes.push({
          midi: m,
          time: st.startTime,
          dur: Math.min(4.0, dur),
          vel: Math.max(48, Math.min(120, Math.round(58 + st.maxStrength * 52))),
          hand: m >= 60 ? 'right' : 'left'
        });
      }
      this.active.clear();
      if (this.stream) {
        this.stream.getTracks().forEach(tr => tr.stop());
        this.stream = null;
      }
      if (this.ctx) {
        this.ctx.close().catch(() => {});
        this.ctx = null;
      }
      if (!discard && this.onComplete) {
        this.notes.sort((a, b) => a.time - b.time || a.midi - b.midi);
        // Merge fragmented identical-pitch blips within 65ms
        const cleaned = [];
        for (const n of this.notes) {
          let prev = null;
          for (let i = cleaned.length - 1; i >= Math.max(0, cleaned.length - 20); i--) {
            if (cleaned[i].midi === n.midi && Math.abs(n.time - (cleaned[i].time + cleaned[i].dur)) < 0.065) {
              prev = cleaned[i];
              break;
            }
          }
          if (prev) {
            prev.dur = Math.max(prev.dur, n.time + n.dur - prev.time);
            prev.vel = Math.max(prev.vel, n.vel);
          } else {
            cleaned.push(n);
          }
        }
        // Normalize start time slightly so converted song begins cleanly near 0.25s
        const firstT = cleaned.length ? cleaned[0].time : 0;
        const shift = firstT > 0.35 ? firstT - 0.25 : 0;
        const shifted = shift ? cleaned.map(n => Object.assign({}, n, { time: Math.max(0, n.time - shift) })) : cleaned;

        // Rough BPM from median inter-onset interval
        let bpm = 110;
        if (shifted.length >= 6) {
          const onsets = [];
          for (const n of shifted) {
            if (!onsets.length || n.time - onsets[onsets.length - 1] > 0.14) onsets.push(n.time);
          }
          const diffs = [];
          for (let i = 1; i < onsets.length; i++) {
            const d = onsets[i] - onsets[i - 1];
            if (d >= 0.22 && d <= 1.2) diffs.push(d);
          }
          if (diffs.length >= 3) {
            diffs.sort((a, b) => a - b);
            const med = diffs[Math.floor(diffs.length / 2)];
            let est = Math.round(60 / med);
            while (est < 65) est *= 2;
            while (est > 168) est = Math.round(est / 2);
            bpm = est;
          }
        }

        const filtered = filterForPiano(shifted, this.strictness);
        const finalNotes = filtered.notes;

        this.onComplete({
          notes: finalNotes,
          removedCount: filtered.removedCount,
          bpm,
          key: filtered.key,
          duration: finalNotes.length ? Math.max(...finalNotes.map(n => n.time + n.dur)) : 0
        });
      }
    }
  }

  global.MusicfallTranscriber = {
    transcribeAudioBuffer,
    filterForPiano,
    LiveTranscriber
  };
})(window);
