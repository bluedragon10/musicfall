/* Musicfall — 4-voice Web Audio Piano Engine (Grand, Felt, Upright, Rhodes) */
(function (global) {
  'use strict';

  class PianoSynth {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.dryGain = null;
      this.wetGain = null;
      this.convolver = null;
      this.recordDest = null;
      this.noiseBuf = null;
      this.voice = 'grand';
      this.volume = 0.82;
      this.reverb = 0.36;
      this.activeVoices = new Map();
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 20;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;

      this.dryGain = this.ctx.createGain();
      this.wetGain = this.ctx.createGain();
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this._buildHallImpulse(2.4, 2.7);

      this._updateMix();

      this.dryGain.connect(this.compressor);
      this.wetGain.connect(this.convolver);
      this.convolver.connect(this.compressor);
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);

      this.recordDest = this.ctx.createMediaStreamDestination();
      this.master.connect(this.recordDest);

      this.noiseBuf = this._buildNoiseBuffer(0.08);
      return this.ctx;
    }

    _buildHallImpulse(duration, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * duration);
      const impulse = this.ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const env = Math.pow(1 - i / length, decay);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.72 + white * 0.28; // warm concert hall damping
          data[i] = lp * env * 0.6;
        }
      }
      return impulse;
    }

    _buildNoiseBuffer(dur) {
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
      }
      return buf;
    }

    _updateMix() {
      if (!this.dryGain || !this.wetGain) return;
      this.dryGain.gain.value = 1 - this.reverb * 0.28;
      this.wetGain.gain.value = this.reverb * 0.85;
    }

    setVoice(voice) { this.voice = voice; }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setReverb(r) {
      this.reverb = Math.max(0, Math.min(1, r));
      this._updateMix();
    }

    getMediaStream() {
      this.ensureContext();
      return this.recordDest.stream;
    }

    playNote(midi, velocity = 85, duration = 0.8) {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const vel = Math.max(0.08, Math.min(1, velocity / 127));
      const holdDur = Math.max(0.12, Math.min(7.5, duration));

      const panVal = Math.max(-0.62, Math.min(0.62, (midi - 60) / 48));
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const outGain = ctx.createGain();
      outGain.gain.value = 0.0001;

      if (panner) {
        panner.pan.value = panVal;
        outGain.connect(panner);
        panner.connect(this.dryGain);
        panner.connect(this.wetGain);
      } else {
        outGain.connect(this.dryGain);
        outGain.connect(this.wetGain);
      }

      const nodes = [];
      let peak = 0.28 * Math.pow(vel, 1.35);
      // Slight high-key attenuation like a real acoustic piano
      const registerScale = midi > 76 ? Math.max(0.62, 1 - (midi - 76) * 0.015) : (midi < 40 ? 1.1 : 1.0);
      peak *= registerScale;

      if (this.voice === 'rhodes') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400 + vel * 2400, now);
        filter.connect(outGain);

        const body = ctx.createOscillator();
        body.type = 'sine';
        body.frequency.value = freq;
        const bodyG = ctx.createGain();
        bodyG.gain.value = 0.82;
        body.connect(bodyG).connect(filter);

        // FM bell tine
        const mod = ctx.createOscillator();
        mod.type = 'sine';
        mod.frequency.value = freq * 7;
        const modG = ctx.createGain();
        modG.gain.setValueAtTime(freq * 1.15 * vel, now);
        modG.gain.exponentialRampToValueAtTime(0.5, now + 0.26);
        mod.connect(modG).connect(body.frequency);

        const over = ctx.createOscillator();
        over.type = 'triangle';
        over.frequency.value = freq * 2;
        const overG = ctx.createGain();
        overG.gain.setValueAtTime(0.24 * vel, now);
        overG.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
        over.connect(overG).connect(filter);

        outGain.gain.setValueAtTime(0.0001, now);
        outGain.gain.linearRampToValueAtTime(peak * 1.1, now + 0.012);
        const rel = holdDur + 0.9;
        outGain.gain.exponentialRampToValueAtTime(0.0001, now + rel);

        body.start(now); mod.start(now); over.start(now);
        body.stop(now + rel + 0.05); mod.stop(now + rel + 0.05); over.stop(now + rel + 0.05);
        nodes.push(body, mod, over);
      } else {
        // Acoustic Piano synthesis: Grand / Felt / Upright
        const isFelt = this.voice === 'felt';
        const isUpright = this.voice === 'upright';

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        const baseCut = isFelt
          ? Math.min(1800, 420 + freq * 1.6 + vel * 600)
          : isUpright
            ? Math.min(5800, 850 + freq * 3.1 + vel * 1800)
            : Math.min(8200, 950 + freq * 3.6 + vel * 2600);
        filter.frequency.setValueAtTime(baseCut, now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(220, baseCut * (isFelt ? 0.38 : 0.28)), now + Math.min(1.6, holdDur + 0.5));
        filter.Q.value = isUpright ? 1.1 : 0.65;
        filter.connect(outGain);

        // Detuned unison string pair + harmonic partials
        const detuneCents = isUpright ? 5.5 : isFelt ? 2.4 : 3.2;
        const partials = isFelt
          ? [{ mul: 1, type: 'sine', g: 0.72, det: -detuneCents }, { mul: 1, type: 'triangle', g: 0.3, det: detuneCents }, { mul: 2, type: 'sine', g: 0.14, det: 1.5 }]
          : isUpright
            ? [{ mul: 1, type: 'triangle', g: 0.56, det: -detuneCents }, { mul: 1, type: 'sawtooth', g: 0.22, det: detuneCents }, { mul: 2, type: 'sine', g: 0.26, det: 2.0 }, { mul: 3, type: 'sine', g: 0.11, det: -1.5 }]
            : [{ mul: 1, type: 'triangle', g: 0.62, det: -detuneCents }, { mul: 1, type: 'sawtooth', g: 0.16, det: detuneCents }, { mul: 2, type: 'sine', g: 0.28, det: 1.8 }, { mul: 3, type: 'sine', g: 0.12, det: -2.0 }, { mul: 4, type: 'sine', g: 0.055, det: 3.1 }];

        const stopTime = now + holdDur + (isFelt ? 1.3 : 1.05);
        for (const p of partials) {
          if (freq * p.mul > ctx.sampleRate * 0.44) continue;
          const osc = ctx.createOscillator();
          osc.type = p.type;
          osc.frequency.value = freq * p.mul;
          osc.detune.value = p.det;
          const pg = ctx.createGain();
          const decayFactor = p.mul === 1 ? 1.0 : 1 / (p.mul * 0.9);
          pg.gain.setValueAtTime(p.g, now);
          if (p.mul >= 2) {
            pg.gain.exponentialRampToValueAtTime(p.g * 0.08, now + Math.max(0.25, holdDur * decayFactor));
          }
          osc.connect(pg).connect(filter);
          osc.start(now);
          osc.stop(stopTime + 0.06);
          nodes.push(osc);
        }

        // Subtle hammer strike / felt key thump
        if (this.noiseBuf) {
          const ns = ctx.createBufferSource();
          ns.buffer = this.noiseBuf;
          const nFilter = ctx.createBiquadFilter();
          nFilter.type = isFelt ? 'lowpass' : 'bandpass';
          nFilter.frequency.value = isFelt ? 380 + freq * 0.3 : 1200 + freq * 0.9;
          nFilter.Q.value = isFelt ? 1.0 : 2.2;
          const ng = ctx.createGain();
          ng.gain.value = (isFelt ? 0.18 : 0.11) * vel;
          ns.connect(nFilter).connect(ng).connect(outGain);
          ns.start(now);
          nodes.push(ns);
        }

        const atk = isFelt ? 0.018 : 0.005;
        const naturalDecay = Math.max(0.8, 3.8 - (midi - 24) * 0.035);
        outGain.gain.setValueAtTime(0.0001, now);
        outGain.gain.linearRampToValueAtTime(peak, now + atk);
        outGain.gain.exponentialRampToValueAtTime(Math.max(0.0004, peak * 0.34), now + Math.min(holdDur, naturalDecay * 0.55));
        outGain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
      }

      const token = { outGain, nodes, midi };
      if (!this.activeVoices.has(midi)) this.activeVoices.set(midi, []);
      this.activeVoices.get(midi).push(token);

      // Garbage collect reference after stop
      setTimeout(() => {
        const list = this.activeVoices.get(midi);
        if (!list) return;
        const idx = list.indexOf(token);
        if (idx >= 0) list.splice(idx, 1);
      }, (holdDur + 1.5) * 1000);

      return token;
    }

    stopAll() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      for (const list of this.activeVoices.values()) {
        for (const v of list) {
          try {
            v.outGain.gain.cancelScheduledValues(now);
            v.outGain.gain.setValueAtTime(Math.max(0.0001, v.outGain.gain.value), now);
            v.outGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
          } catch {}
        }
      }
      this.activeVoices.clear();
    }

    playClick(accent = false) {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 1320 : 880, now);
      osc.frequency.exponentialRampToValueAtTime(accent ? 660 : 440, now + 0.035);
      gain.gain.setValueAtTime(accent ? 0.18 : 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain).connect(this.master);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  global.MusicfallSynth = new PianoSynth();
})(window);
