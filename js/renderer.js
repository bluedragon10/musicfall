/* Musicfall — Cinematic Falling-Notes Piano Visualizer (Little Louis / Falling Note style) */
(function (global) {
  'use strict';

  const THEMES = {
    'midnight-gold': {
      name: 'Midnight Gold',
      bgTop: '#06070c',
      bgMid: '#0d0b10',
      bgBot: '#18100a',
      ambientA: 'rgba(255, 186, 73, 0.16)',
      ambientB: 'rgba(72, 188, 255, 0.12)',
      felt: '#5a131c',
      rh: { fill: '#f6b856', light: '#fff0c2', dark: '#c9721e', glow: '#ffaa3b' },
      lh: { fill: '#57d2f7', light: '#d6f7ff', dark: '#1e78b4', glow: '#3cc4ff' },
      spark: '#ffd98e',
      particleType: 'ember',
      swatch: 'linear-gradient(135deg, #f6b856 0%, #fff0c2 35%, #57d2f7 100%)'
    },
    'neon-pulse': {
      name: 'Neon Pulse',
      bgTop: '#04050c',
      bgMid: '#09071a',
      bgBot: '#140924',
      ambientA: 'rgba(0, 240, 255, 0.16)',
      ambientB: 'rgba(217, 70, 239, 0.18)',
      felt: '#2d0d42',
      rh: { fill: '#35e8ff', light: '#d6fbff', dark: '#0284c7', glow: '#00e5ff' },
      lh: { fill: '#e056fd', light: '#ffd9ff', dark: '#8b1ec4', glow: '#d946ef' },
      spark: '#ffffff',
      particleType: 'spark',
      swatch: 'linear-gradient(135deg, #35e8ff 0%, #7c3aed 50%, #e056fd 100%)'
    },
    'winter-snow': {
      name: 'Winter Snow',
      bgTop: '#060c18',
      bgMid: '#0c182c',
      bgBot: '#142642',
      ambientA: 'rgba(176, 224, 255, 0.18)',
      ambientB: 'rgba(110, 168, 255, 0.14)',
      felt: '#243c5e',
      rh: { fill: '#8fd8ff', light: '#f4fbff', dark: '#3182ce', glow: '#bfe8ff' },
      lh: { fill: '#a8b8ff', light: '#eef2ff', dark: '#4f5fd1', glow: '#8fa4ff' },
      spark: '#e8f7ff',
      particleType: 'snow',
      swatch: 'linear-gradient(135deg, #f4fbff 0%, #8fd8ff 48%, #4f5fd1 100%)'
    },
    'sakura-felt': {
      name: 'Sakura Felt',
      bgTop: '#0f0710',
      bgMid: '#1a0c1c',
      bgBot: '#291224',
      ambientA: 'rgba(255, 160, 198, 0.18)',
      ambientB: 'rgba(167, 139, 250, 0.14)',
      felt: '#5e1a36',
      rh: { fill: '#ff96be', light: '#ffe8f1', dark: '#be3b70', glow: '#ff7fb2' },
      lh: { fill: '#b89eff', light: '#f0ebff', dark: '#6d4cd1', glow: '#a485ff' },
      spark: '#ffd6e7',
      particleType: 'petal',
      swatch: 'linear-gradient(135deg, #ff96be 0%, #ffe8f1 45%, #b89eff 100%)'
    },
    'candy-cane': {
      name: 'Candy Cane',
      bgTop: '#0a0812',
      bgMid: '#180a10',
      bgBot: '#1d1216',
      ambientA: 'rgba(255, 76, 97, 0.18)',
      ambientB: 'rgba(94, 234, 180, 0.14)',
      felt: '#6b111d',
      rh: { fill: '#ff4d61', light: '#fff2f4', dark: '#b31b2e', glow: '#ff5266' },
      lh: { fill: '#5eeab4', light: '#e8fff5', dark: '#1a8f63', glow: '#4ce0a8' },
      spark: '#ffe4a8',
      particleType: 'snow',
      swatch: 'linear-gradient(135deg, #ff4d61 0%, #ffffff 48%, #5eeab4 100%)'
    },
    'aurora': {
      name: 'Aurora',
      bgTop: '#040910',
      bgMid: '#07141f',
      bgBot: '#0c1c28',
      ambientA: 'rgba(52, 211, 153, 0.2)',
      ambientB: 'rgba(139, 92, 246, 0.18)',
      felt: '#12383a',
      rh: { fill: '#34d399', light: '#d1fae5', dark: '#059669', glow: '#2be09e' },
      lh: { fill: '#a78bfa', light: '#ede9fe', dark: '#6d28d9', glow: '#9d7aff' },
      spark: '#b8ffea',
      particleType: 'ember',
      swatch: 'linear-gradient(135deg, #34d399 0%, #38bdf8 50%, #a78bfa 100%)'
    }
  };

  const MIDI_BLACK = new Set([1, 3, 6, 8, 10]);
  const WHITE_PC_INDEX = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function hexToRgba(hex, a) {
    const c = hex.replace('#', '');
    const n = parseInt(c, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  class VisualizerRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.width = 640;
      this.height = 960;

      this.particles = [];
      this.ambient = [];
      this.rings = [];
      this.keyGlow = new Float32Array(128);
      this.prevActive = new Set();
      this.lastChord = '';
      this.chordAlpha = 0;
      this.lastDt = 0.016;
      this.clock = 0;

      // Key geometry cache for hit testing
      this.keyRects = [];
      this.minMidi = 36;
      this.maxMidi = 84;
      this.keyboardTop = 0;

      this._seedAmbient();
    }

    _seedAmbient() {
      this.ambient = [];
      for (let i = 0; i < 65; i++) {
        this.ambient.push({
          x: Math.random(),
          y: Math.random(),
          size: 0.9 + Math.random() * 2.8,
          speed: 0.015 + Math.random() * 0.045,
          drift: (Math.random() - 0.5) * 0.03,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.18 + Math.random() * 0.52,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 1.4
        });
      }
    }

    resize(cssWidth, cssHeight) {
      this.width = Math.max(240, Math.floor(cssWidth));
      this.height = Math.max(240, Math.floor(cssHeight));
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
    }

    computeRange(notes, autoRange, transpose = 0) {
      if (!autoRange || !notes || !notes.length) {
        this.minMidi = 21; // A0
        this.maxMidi = 108; // C8
        return;
      }
      let lo = 127, hi = 0;
      for (const n of notes) {
        const m = n.midi + transpose;
        if (m < lo) lo = m;
        if (m > hi) hi = m;
      }
      lo = Math.max(21, lo - 4);
      hi = Math.min(108, hi + 4);
      // Ensure range always starts/ends on white keys and spans at least 3 octaves
      while (hi - lo < 36) {
        if (lo > 21) lo--;
        if (hi < 108) hi++;
      }
      while (MIDI_BLACK.has(lo % 12) && lo > 21) lo--;
      while (MIDI_BLACK.has(hi % 12) && hi < 108) hi++;
      this.minMidi = lo;
      this.maxMidi = hi;
    }

    _buildKeyGeometry(kbTop, kbHeight) {
      const rects = [];
      let whiteCount = 0;
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        if (!MIDI_BLACK.has(m % 12)) whiteCount++;
      }
      const whiteW = this.width / Math.max(1, whiteCount);
      const blackW = whiteW * 0.62;
      const blackH = kbHeight * 0.63;

      let wi = 0;
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const pc = m % 12;
        if (!MIDI_BLACK.has(pc)) {
          rects[m] = { midi: m, isBlack: false, x: wi * whiteW, y: kbTop, w: whiteW, h: kbHeight, cx: wi * whiteW + whiteW / 2 };
          wi++;
        }
      }
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const pc = m % 12;
        if (MIDI_BLACK.has(pc)) {
          const prevWhite = rects[m - 1];
          const x = prevWhite ? prevWhite.x + prevWhite.w - blackW / 2 : 0;
          rects[m] = { midi: m, isBlack: true, x, y: kbTop, w: blackW, h: blackH, cx: x + blackW / 2 };
        }
      }
      this.keyRects = rects;
      this.keyboardTop = kbTop;
      return { whiteW, blackW, blackH };
    }

    getMidiAt(x, y) {
      if (y < this.keyboardTop || y > this.height) return null;
      // Check black keys first (on top)
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const r = this.keyRects[m];
        if (r && r.isBlack && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return m;
      }
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const r = this.keyRects[m];
        if (r && !r.isBlack && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return m;
      }
      return null;
    }

    _spawnImpact(x, y, color, intensity, count) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.12 - Math.random() * Math.PI * 0.76;
        const speed = (55 + Math.random() * 190) * (0.65 + intensity * 0.6);
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.55,
          size: 1.4 + Math.random() * 3.1,
          color
        });
      }
    }

    _spawnRing(x, y, color) {
      this.rings.push({ x, y, r: 4, maxR: 38 + Math.random() * 22, life: 0, maxLife: 0.45, color });
    }

    render(state, dt = 0.016) {
      this.lastDt = Math.min(0.05, Math.max(0.001, dt));
      this.clock += this.lastDt;

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const theme = THEMES[state.theme] || THEMES['midnight-gold'];
      const W = this.width;
      const H = this.height;
      const kbH = Math.round(H * state.keyHeightRatio);
      const kbTop = H - kbH;
      const lookahead = state.lookahead;
      const glowAmt = state.glow; // 0..1.5
      const particleAmt = state.particles; // 0..1.5

      this.computeRange(state.notes, state.autoRange, state.transpose);
      const { whiteW } = this._buildKeyGeometry(kbTop, kbH);

      // 1. Deep Atmospheric Backdrop
      this._drawBackground(ctx, W, H, kbTop, theme, state);

      // 2. Ambient seasonal particles (back layer)
      if (particleAmt > 0.05) {
        this._updateAndDrawAmbient(ctx, W, kbTop, theme, particleAmt);
      }

      // 3. Subtle beat grid lines cascading behind notes
      if (state.showBeatGrid && state.bpm > 0) {
        this._drawBeatGrid(ctx, W, kbTop, state, theme);
      }

      // Determine active playback notes & live user-pressed keys
      const t = state.currentTime;
      const activeKeyInfo = new Map(); // midi -> { hand, vel, isUser }
      const activeMidis = [];

      // Check song notes sounding at t
      for (const n of state.notes) {
        if (state.handMode === 'right' && n.hand !== 'right') continue;
        if (state.handMode === 'left' && n.hand !== 'left') continue;
        const m = n.midi + state.transpose;
        if (t >= n.time && t <= n.time + n.dur) {
          activeKeyInfo.set(m, { hand: n.hand, vel: n.vel || 85, isUser: false });
          activeMidis.push(m);
        }
      }
      // Check live user MIDI / keyboard / mouse pressed keys
      if (state.userKeys) {
        for (const m of state.userKeys) {
          const hand = m >= state.splitMidi ? 'right' : 'left';
          activeKeyInfo.set(m, { hand, vel: 105, isUser: true });
          activeMidis.push(m);
        }
      }

      // Smooth key glow decay + spawn fresh strike sparks
      const newActiveSet = new Set(activeKeyInfo.keys());
      for (let m = 0; m < 128; m++) {
        if (newActiveSet.has(m)) {
          this.keyGlow[m] = Math.min(1, this.keyGlow[m] + this.lastDt * 18);
          const info = activeKeyInfo.get(m);
          const r = this.keyRects[m];
          if (r) {
            const pal = info.hand === 'left' ? theme.lh : theme.rh;
            if (!this.prevActive.has(m) && particleAmt > 0.05) {
              this._spawnImpact(r.cx, kbTop, pal.light, info.vel / 127, Math.round(9 * particleAmt));
              this._spawnRing(r.cx, kbTop, pal.glow);
            } else if (state.playing && particleAmt > 0.1 && Math.random() < 0.28 * particleAmt) {
              this._spawnImpact(r.cx, kbTop, pal.fill, 0.5, 1);
            }
          }
        } else {
          this.keyGlow[m] = Math.max(0, this.keyGlow[m] - this.lastDt * 4.5);
        }
      }
      this.prevActive = newActiveSet;

      // 4. Volumetric Light Beams rising behind pressed keys
      if (state.showBeams) {
        this._drawLightBeams(ctx, kbTop, theme, glowAmt, activeKeyInfo);
      }

      // 5. Falling Notes Waterfall (or Live Rising Roll during YouTube/Mic capture)
      if (state.liveCapturing) {
        this._drawLiveNotes(ctx, kbTop, lookahead, theme, state);
      } else {
        this._drawFallingNotes(ctx, kbTop, lookahead, theme, state);
      }

      // 6. Optional Live Sheet Music Ribbon (Dual-View)
      if (state.showSheet) {
        this._drawSheetRibbon(ctx, W, kbTop, state, theme);
      }

      // 7. Hit-line Laser Bar + Shockwave Rings + Impact Sparks
      this._drawHitLine(ctx, W, kbTop, theme, glowAmt, activeKeyInfo);
      this._updateAndDrawRings(ctx);
      this._updateAndDrawParticles(ctx);

      // 8. Piano Keyboard (Ivory + Ebony + Felt + Glow reflections)
      this._drawKeyboard(ctx, W, kbTop, kbH, whiteW, theme, state, activeKeyInfo);

      // 9. Minimalist Reels Hook Title & Live Chord Badge
      if (state.showTitleOverlay) {
        this._drawTitleOverlay(ctx, W, state, theme);
      }
      if (state.showChordBadge) {
        this._drawChordBadge(ctx, W, kbTop, activeMidis, theme, state);
      }

      // 10. Subtle edge vignette
      const vig = ctx.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.28, W / 2, H * 0.48, Math.max(W, H) * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, kbTop);

      ctx.restore();
    }

    _drawBackground(ctx, W, H, kbTop, theme, state) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(0.55, theme.bgMid);
      grad.addColorStop(1, theme.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Soft pulsing ambient glow pools
      const sway = Math.sin(this.clock * 0.45) * W * 0.1;
      const g1 = ctx.createRadialGradient(W * 0.28 + sway, kbTop * 0.92, 10, W * 0.28 + sway, kbTop * 0.85, W * 0.58);
      g1.addColorStop(0, theme.ambientB);
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, kbTop);

      const g2 = ctx.createRadialGradient(W * 0.72 - sway, kbTop * 0.92, 10, W * 0.72 - sway, kbTop * 0.85, W * 0.58);
      g2.addColorStop(0, theme.ambientA);
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, kbTop);

      // Extra undulating northern-lights wave for Aurora theme
      if (state.theme === 'aurora') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          const baseY = kbTop * (0.22 + i * 0.14);
          ctx.moveTo(0, baseY);
          for (let x = 0; x <= W; x += 24) {
            const y = baseY + Math.sin(x * 0.008 + this.clock * (0.5 + i * 0.18) + i * 1.9) * 34;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(W, kbTop);
          ctx.lineTo(0, kbTop);
          ctx.closePath();
          const ag = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 130);
          ag.addColorStop(0, 'rgba(0,0,0,0)');
          ag.addColorStop(0.35, i === 1 ? 'rgba(139, 92, 246, 0.13)' : 'rgba(52, 211, 153, 0.13)');
          ag.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ag;
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle vertical octave guide lines (at C keys)
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        if (m % 12 === 0 && this.keyRects[m]) {
          const x = Math.round(this.keyRects[m].x) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, kbTop);
          ctx.stroke();
        }
      }
    }

    _drawBeatGrid(ctx, W, kbTop, state, theme) {
      const beatSec = 60 / state.bpm;
      const t0 = state.currentTime;
      const t1 = t0 + state.lookahead;
      const firstBeat = Math.floor(t0 / beatSec);
      const lastBeat = Math.ceil(t1 / beatSec);

      ctx.save();
      for (let b = firstBeat; b <= lastBeat; b++) {
        const bt = b * beatSec;
        if (bt < t0) continue;
        const y = kbTop - ((bt - t0) / state.lookahead) * kbTop;
        const isBar = b % 4 === 0;
        ctx.strokeStyle = isBar ? 'rgba(255,255,255,0.085)' : 'rgba(255,255,255,0.028)';
        ctx.lineWidth = isBar ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _updateAndDrawAmbient(ctx, W, kbTop, theme, amt) {
      ctx.save();
      const count = Math.min(this.ambient.length, Math.round(this.ambient.length * Math.min(1.4, amt)));
      for (let i = 0; i < count; i++) {
        const p = this.ambient[i];
        const dir = theme.particleType === 'ember' ? -1 : 1;
        p.y += dir * p.speed * this.lastDt * (0.7 + amt * 0.3);
        p.x += (Math.sin(this.clock * 0.9 + p.phase) * 0.014 + p.drift) * this.lastDt;
        p.rot += p.vrot * this.lastDt;

        if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;

        const px = p.x * W;
        const py = p.y * kbTop;
        const fade = Math.min(1, Math.min(p.y * 4, (1 - p.y) * 3));
        const a = p.alpha * fade * Math.min(1, amt);

        if (theme.particleType === 'snow') {
          ctx.fillStyle = `rgba(235, 246, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.95, 0, Math.PI * 2);
          ctx.fill();
        } else if (theme.particleType === 'petal') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(255, 185, 214, ${a * 0.85})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.9, p.size * 0.95, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = hexToRgba(i % 2 === 0 ? theme.rh.light : theme.lh.light, a * 0.78);
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawLightBeams(ctx, kbTop, theme, glowAmt, activeKeyInfo) {
      if (glowAmt <= 0.05) return;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const g = this.keyGlow[m];
        if (g < 0.04) continue;
        const r = this.keyRects[m];
        if (!r) continue;
        const info = activeKeyInfo.get(m);
        const pal = info && info.hand === 'left' ? theme.lh : (m < 60 ? theme.lh : theme.rh);
        const beamH = kbTop * (0.28 + g * 0.42);
        const grad = ctx.createLinearGradient(0, kbTop, 0, kbTop - beamH);
        grad.addColorStop(0, hexToRgba(pal.glow, 0.34 * g * glowAmt));
        grad.addColorStop(0.45, hexToRgba(pal.fill, 0.1 * g * glowAmt));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(r.x - r.w * 0.35, kbTop - beamH, r.w * 1.7, beamH);
      }
      ctx.restore();
    }

    _drawLiveNotes(ctx, kbTop, lookahead, theme, state) {
      const list = state.liveNotes || [];
      if (!list.length) return;
      const t = state.liveTime || 0;
      const pxPerSec = kbTop / Math.max(2.0, lookahead);
      const glowAmt = state.glow;

      ctx.save();
      for (const n of list) {
        const m = n.midi + (state.transpose || 0);
        if (m < this.minMidi || m > this.maxMidi) continue;
        const r = this.keyRects[m];
        if (!r) continue;
        const ageStart = t - n.time;
        const ageEnd = n.live ? 0 : Math.max(0, t - (n.time + n.dur));
        if (ageEnd > lookahead + 0.1) continue;

        const yTop = Math.max(-16, kbTop - ageStart * pxPerSec);
        const yBot = Math.min(kbTop, kbTop - ageEnd * pxPerSec);
        const h = Math.max(6, yBot - yTop);
        const pad = r.isBlack ? 1.0 : 1.6;
        const x = r.x + pad;
        const w = Math.max(4, r.w - pad * 2);
        const pal = m < state.splitMidi ? theme.lh : theme.rh;

        if (glowAmt > 0.05) {
          ctx.shadowColor = pal.glow;
          ctx.shadowBlur = (n.live ? 24 : 12) * glowAmt;
        }
        const grad = ctx.createLinearGradient(x, yTop, x + w, yTop);
        grad.addColorStop(0, pal.dark);
        grad.addColorStop(0.5, n.live ? pal.light : pal.fill);
        grad.addColorStop(1, pal.dark);
        roundRectPath(ctx, x, yTop, w, h, Math.min(8, w * 0.36));
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexToRgba(pal.light, n.live ? 0.95 : 0.45);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawFallingNotes(ctx, kbTop, lookahead, theme, state) {
      const t = state.currentTime;
      const glowAmt = state.glow;
      const style = state.noteStyle;
      const pxPerSec = kbTop / lookahead;

      ctx.save();
      // Draw white-key notes behind black-key notes for crisp depth
      for (let pass = 0; pass < 2; pass++) {
        const drawBlack = pass === 1;
        for (const n of state.notes) {
          if (state.handMode === 'right' && n.hand !== 'right') continue;
          if (state.handMode === 'left' && n.hand !== 'left') continue;
          const m = n.midi + state.transpose;
          if (m < this.minMidi || m > this.maxMidi) continue;
          const r = this.keyRects[m];
          if (!r || r.isBlack !== drawBlack) continue;

          const startT = n.time;
          const endT = n.time + n.dur;
          if (endT < t - 0.04 || startT > t + lookahead + 0.1) continue;

          const yBottom = kbTop - (startT - t) * pxPerSec;
          const yTop = kbTop - (endT - t) * pxPerSec;
          const clampedBot = Math.min(kbTop, yBottom);
          const clampedTop = Math.max(-20, yTop);
          const rawH = clampedBot - clampedTop;
          if (rawH <= 1) continue;

          const pad = r.isBlack ? 1.0 : 1.6;
          const x = r.x + pad;
          const w = Math.max(4, r.w - pad * 2);
          const h = Math.max(5, rawH);
          const pal = n.hand === 'left' ? theme.lh : theme.rh;
          const isHit = t >= startT && t <= endT;
          const velNorm = Math.max(0.45, Math.min(1, (n.vel || 85) / 115));

          // Outer glow halo
          if (glowAmt > 0.05) {
            ctx.shadowColor = pal.glow;
            ctx.shadowBlur = (isHit ? 26 : 13) * glowAmt * velNorm;
          } else {
            ctx.shadowBlur = 0;
          }

          if (style === 'neon') {
            roundRectPath(ctx, x, clampedTop, w, h, Math.min(7, w * 0.35));
            ctx.fillStyle = isHit ? hexToRgba(pal.fill, 0.48) : hexToRgba(pal.dark, 0.32);
            ctx.fill();
            ctx.lineWidth = isHit ? 2.4 : 1.7;
            ctx.strokeStyle = isHit ? pal.light : pal.fill;
            ctx.stroke();
          } else if (style === 'sketch') {
            ctx.shadowBlur = Math.min(10, 6 * glowAmt);
            roundRectPath(ctx, x, clampedTop, w, h, 5);
            ctx.fillStyle = hexToRgba(pal.fill, isHit ? 0.92 : 0.72);
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = pal.light;
            ctx.stroke();
            // Playful chalk second outline offset
            ctx.beginPath();
            ctx.moveTo(x + 1.5, clampedTop + 1);
            ctx.lineTo(x + w - 1, clampedTop + 2);
            ctx.lineTo(x + w - 2, clampedTop + h - 1);
            ctx.lineTo(x + 2, clampedTop + h - 2);
            ctx.closePath();
            ctx.strokeStyle = hexToRgba('#ffffff', 0.4);
            ctx.lineWidth = 0.9;
            ctx.stroke();
          } else if (style === 'crystal') {
            const tip = Math.min(12, w * 0.65, h * 0.42);
            ctx.beginPath();
            ctx.moveTo(x + w / 2, clampedTop);
            ctx.lineTo(x + w, clampedTop + tip);
            ctx.lineTo(x + w, clampedBot - tip * 0.6);
            ctx.lineTo(x + w / 2, clampedBot);
            ctx.lineTo(x, clampedBot - tip * 0.6);
            ctx.lineTo(x, clampedTop + tip);
            ctx.closePath();
            const cg = ctx.createLinearGradient(x, clampedTop, x + w, clampedBot);
            cg.addColorStop(0, pal.light);
            cg.addColorStop(0.45, pal.fill);
            cg.addColorStop(1, pal.dark);
            ctx.fillStyle = cg;
            ctx.fill();
            ctx.strokeStyle = hexToRgba('#ffffff', 0.65);
            ctx.lineWidth = 1;
            ctx.stroke();
            // Inner crystal facet line
            ctx.beginPath();
            ctx.moveTo(x + w / 2, clampedTop + 2);
            ctx.lineTo(x + w / 2, clampedBot - 2);
            ctx.strokeStyle = hexToRgba('#ffffff', 0.42);
            ctx.lineWidth = 1;
            ctx.stroke();
          } else {
            // Default signature 'glass' Little Louis / Falling Note look
            const rad = Math.min(8, w * 0.36);
            const grad = ctx.createLinearGradient(x, clampedTop, x + w, clampedTop);
            if (isHit) {
              grad.addColorStop(0, pal.fill);
              grad.addColorStop(0.5, pal.light);
              grad.addColorStop(1, pal.fill);
            } else {
              grad.addColorStop(0, pal.dark);
              grad.addColorStop(0.32, pal.fill);
              grad.addColorStop(0.55, pal.light);
              grad.addColorStop(1, pal.dark);
            }
            roundRectPath(ctx, x, clampedTop, w, h, rad);
            ctx.fillStyle = grad;
            ctx.fill();

            // Specular inner rim highlight
            ctx.shadowBlur = 0;
            if (state.theme === 'candy-cane' && h > 16) {
              ctx.save();
              ctx.clip();
              ctx.strokeStyle = 'rgba(255,255,255,0.42)';
              ctx.lineWidth = Math.max(3, w * 0.24);
              for (let sy = clampedTop - w; sy < clampedBot + w; sy += 16) {
                ctx.beginPath();
                ctx.moveTo(x - 2, sy);
                ctx.lineTo(x + w + 2, sy - w * 0.8);
                ctx.stroke();
              }
              ctx.restore();
            }

            // Crisp luminous border
            roundRectPath(ctx, x + 0.5, clampedTop + 0.5, w - 1, h - 1, rad);
            ctx.strokeStyle = hexToRgba(pal.light, isHit ? 0.95 : 0.48);
            ctx.lineWidth = 1;
            ctx.stroke();

            // Bright leading edge cap hitting the keyboard
            if (isHit) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(x + 2, clampedBot - 3, Math.max(2, w - 4), 3);
            }
          }

          // Optional note name label on bar
          if (state.showBarLabels && h >= 19 && w >= 12) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = style === 'neon' ? '#ffffff' : 'rgba(10, 12, 18, 0.9)';
            const fs = Math.max(8, Math.min(12, Math.floor(w * 0.48)));
            ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(global.MusicfallMidi.noteName(m, false), x + w / 2, clampedBot - 5);
          }
        }
      }
      ctx.restore();
    }

    /* Live scrolling Grand Staff Sheet Music Ribbon */
    _drawSheetRibbon(ctx, W, kbTop, state, theme) {
      const boxTop = state.showTitleOverlay ? Math.max(66, Math.round(kbTop * 0.14)) : 18;
      const boxH = Math.min(118, Math.max(82, Math.round(kbTop * 0.19)));
      const boxX = 18;
      const boxW = W - 36;
      if (boxW < 180 || boxH < 70) return;

      ctx.save();
      roundRectPath(ctx, boxX, boxTop, boxW, boxH, 12);
      ctx.fillStyle = 'rgba(7, 9, 15, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.clip();

      const midY = boxTop + boxH / 2;
      const stepY = boxH / 26; // vertical spacing per staff step
      const trebleCenterY = midY - boxH * 0.19;
      const bassCenterY = midY + boxH * 0.19;

      // Staff lines
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        const ty = trebleCenterY + i * stepY * 2;
        ctx.beginPath(); ctx.moveTo(boxX + 12, ty); ctx.lineTo(boxX + boxW - 12, ty); ctx.stroke();
        const by = bassCenterY + i * stepY * 2;
        ctx.beginPath(); ctx.moveTo(boxX + 12, by); ctx.lineTo(boxX + boxW - 12, by); ctx.stroke();
      }

      // Playhead line
      const playX = boxX + Math.min(110, boxW * 0.24);
      ctx.strokeStyle = hexToRgba(theme.rh.fill, 0.75);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playX, boxTop + 8);
      ctx.lineTo(playX, boxTop + boxH - 8);
      ctx.stroke();

      // Clef glyphs
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `${Math.round(stepY * 9)}px Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('𝄞', boxX + 14, trebleCenterY + stepY * 0.5);
      ctx.font = `${Math.round(stepY * 7.2)}px Georgia, serif`;
      ctx.fillText('𝄢', boxX + 15, bassCenterY - stepY * 0.3);

      // Diatonic mapping C=0, D=1, E=2, F=3, G=4, A=5, B=6
      const diatonic = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
      const sharpPc = new Set([1, 3, 6, 8, 10]);
      const pxPerSec = Math.max(70, (boxW - (playX - boxX) - 24) / Math.max(2.6, state.lookahead * 1.15));
      const t = state.currentTime;

      for (const n of state.notes) {
        const dtStart = n.time - t;
        if (dtStart < -0.5 || dtStart > (boxW - (playX - boxX)) / pxPerSec + 0.2) continue;
        const m = n.midi + state.transpose;
        const nx = playX + dtStart * pxPerSec;
        if (nx < boxX + 38) continue;

        const oct = Math.floor(m / 12) - 1;
        const pc = ((m % 12) + 12) % 12;
        const dPos = oct * 7 + diatonic[pc]; // C4 = 28, B4 = 34, D3 = 22
        const isTreble = n.hand === 'right' || m >= 60;
        const refD = isTreble ? 34 : 22; // B4 for treble middle, D3 for bass middle
        const refY = isTreble ? trebleCenterY : bassCenterY;
        const ny = refY - (dPos - refD) * stepY;
        if (ny < boxTop + 6 || ny > boxTop + boxH - 6) continue;

        const pal = isTreble ? theme.rh : theme.lh;
        const isActive = t >= n.time && t <= n.time + n.dur;
        ctx.fillStyle = isActive ? '#ffffff' : pal.fill;
        ctx.beginPath();
        ctx.ellipse(nx, ny, stepY * 1.28, stepY * 0.92, -0.25, 0, Math.PI * 2);
        ctx.fill();

        if (sharpPc.has(pc)) {
          ctx.fillStyle = hexToRgba(pal.light, 0.85);
          ctx.font = `600 ${Math.round(stepY * 2.4)}px sans-serif`;
          ctx.textAlign = 'right';
          ctx.fillText('♯', nx - stepY * 1.5, ny + 1);
        }
      }

      ctx.restore();
    }

    _drawHitLine(ctx, W, kbTop, theme, glowAmt, activeKeyInfo) {
      ctx.save();
      // Deep felt strip right below hit line + 3D fallboard cast shadow
      ctx.fillStyle = theme.felt;
      ctx.fillRect(0, kbTop, W, 6);
      const feltShadow = ctx.createLinearGradient(0, kbTop + 5, 0, kbTop + 18);
      feltShadow.addColorStop(0, 'rgba(0,0,0,0.52)');
      feltShadow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = feltShadow;
      ctx.fillRect(0, kbTop + 5, W, 13);

      // Luminous laser edge
      const hasActive = activeKeyInfo.size > 0;
      ctx.shadowColor = theme.rh.glow;
      ctx.shadowBlur = hasActive ? 18 * glowAmt : 8 * glowAmt;
      const lineGrad = ctx.createLinearGradient(0, 0, W, 0);
      lineGrad.addColorStop(0, hexToRgba(theme.lh.fill, 0.55));
      lineGrad.addColorStop(0.5, hasActive ? '#ffffff' : hexToRgba(theme.rh.light, 0.85));
      lineGrad.addColorStop(1, hexToRgba(theme.rh.fill, 0.55));
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, kbTop - 1.5, W, 3);

      // Intense contact flare dots at active keys
      if (glowAmt > 0.05) {
        ctx.globalCompositeOperation = 'screen';
        for (const [m, info] of activeKeyInfo.entries()) {
          const r = this.keyRects[m];
          if (!r) continue;
          const pal = info.hand === 'left' ? theme.lh : theme.rh;
          const rad = (r.isBlack ? 18 : 24) * (0.7 + glowAmt * 0.4);
          const fg = ctx.createRadialGradient(r.cx, kbTop, 1, r.cx, kbTop, rad);
          fg.addColorStop(0, 'rgba(255,255,255,0.95)');
          fg.addColorStop(0.35, hexToRgba(pal.light, 0.72));
          fg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(r.cx, kbTop, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _updateAndDrawRings(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.life += this.lastDt;
        if (ring.life >= ring.maxLife) { this.rings.splice(i, 1); continue; }
        const p = ring.life / ring.maxLife;
        const rad = ring.r + (ring.maxR - ring.r) * (1 - Math.pow(1 - p, 2.5));
        ctx.strokeStyle = hexToRgba(ring.color, (1 - p) * 0.65);
        ctx.lineWidth = Math.max(0.8, (1 - p) * 2.5);
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y, rad, rad * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _updateAndDrawParticles(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += this.lastDt;
        if (p.life >= p.maxLife) { this.particles.splice(i, 1); continue; }
        p.x += p.vx * this.lastDt;
        p.y += p.vy * this.lastDt;
        p.vy += 120 * this.lastDt; // gentle gravity arc
        p.vx *= 0.985;
        const a = 1 - p.life / p.maxLife;
        ctx.fillStyle = hexToRgba(p.color, a * 0.92);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.6, p.size * a), 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500);
      ctx.restore();
    }

    _drawKeyboard(ctx, W, kbTop, kbH, whiteW, theme, state, activeKeyInfo) {
      ctx.save();
      // White keys
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const r = this.keyRects[m];
        if (!r || r.isBlack) continue;
        const info = activeKeyInfo.get(m);
        const isDown = !!info;
        const pressOffset = isDown ? 3 : 0;

        const g = ctx.createLinearGradient(r.x, kbTop, r.x, kbTop + kbH);
        if (isDown) {
          const pal = info.hand === 'left' ? theme.lh : theme.rh;
          g.addColorStop(0, pal.dark);
          g.addColorStop(0.28, pal.fill);
          g.addColorStop(0.75, pal.light);
          g.addColorStop(1, pal.fill);
        } else {
          g.addColorStop(0, '#c8ccd4');
          g.addColorStop(0.06, '#eceef2');
          g.addColorStop(0.86, '#fbfcfd');
          g.addColorStop(0.95, '#d5d8e0');
          g.addColorStop(1, '#9ca2af');
        }

        ctx.fillStyle = g;
        roundRectPath(ctx, r.x + 0.6, kbTop + 3 + pressOffset, r.w - 1.2, kbH - 4 - pressOffset, 4);
        ctx.fill();

        // Key divider shadow
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Optional key labels
        if (state.showKeyLabels && (m % 12 === 0 || whiteW >= 24)) {
          ctx.fillStyle = isDown ? 'rgba(10,12,18,0.85)' : (m % 12 === 0 ? '#3a3f4c' : 'rgba(60,65,80,0.55)');
          const fs = Math.max(8, Math.min(11, Math.floor(whiteW * 0.4)));
          ctx.font = `${m % 12 === 0 ? 700 : 600} ${fs}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          const lbl = m % 12 === 0 ? global.MusicfallMidi.noteName(m, true) : global.MusicfallMidi.noteName(m, false);
          ctx.fillText(lbl, r.cx, kbTop + kbH - (isDown ? 6 : 9));
        }
      }

      // Black keys (drawn over white keys)
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const r = this.keyRects[m];
        if (!r || !r.isBlack) continue;
        const info = activeKeyInfo.get(m);
        const isDown = !!info;
        const pressOffset = isDown ? 2.5 : 0;

        // Cast drop shadow on neighboring white keys
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        roundRectPath(ctx, r.x + 1.5, kbTop + 5 + pressOffset, r.w + 1, r.h, 3.5);
        ctx.fill();

        const g = ctx.createLinearGradient(r.x, kbTop, r.x, kbTop + r.h);
        if (isDown) {
          const pal = info.hand === 'left' ? theme.lh : theme.rh;
          g.addColorStop(0, pal.dark);
          g.addColorStop(0.55, pal.fill);
          g.addColorStop(1, pal.light);
        } else {
          g.addColorStop(0, '#090a0e');
          g.addColorStop(0.18, '#262933');
          g.addColorStop(0.84, '#111319');
          g.addColorStop(1, '#313644');
        }
        ctx.fillStyle = g;
        roundRectPath(ctx, r.x, kbTop + 2 + pressOffset, r.w, r.h - pressOffset * 0.4, 3.5);
        ctx.fill();

        // Subtle ebony sheen highlight
        if (!isDown) {
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          roundRectPath(ctx, r.x + r.w * 0.2, kbTop + 5, r.w * 0.6, r.h * 0.72, 2);
          ctx.fill();
        }
        ctx.strokeStyle = isDown ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 0.8;
        roundRectPath(ctx, r.x, kbTop + 2 + pressOffset, r.w, r.h - pressOffset * 0.4, 3.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTitleOverlay(ctx, W, state, theme) {
      const hook = (state.hookText || '').trim();
      const title = (state.title || '').trim();
      const artist = (state.artist || '').trim();
      if (!hook && !title) return;

      ctx.save();
      // Subtle top atmospheric fade so notes dissolve cleanly behind the hook title
      const fadeH = Math.max(68, Math.round(this.height * 0.108));
      const topFade = ctx.createLinearGradient(0, 0, 0, fadeH);
      topFade.addColorStop(0, hexToRgba(theme.bgTop, 0.88));
      topFade.addColorStop(0.55, hexToRgba(theme.bgTop, 0.52));
      topFade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topFade;
      ctx.fillRect(0, 0, W, fadeH);

      ctx.textAlign = 'center';
      let y = Math.max(26, Math.round(this.height * 0.042));

      if (hook) {
        const hookFs = Math.max(13, Math.min(22, Math.round(W * 0.036)));
        ctx.font = `700 ${hookFs}px Inter, system-ui, sans-serif`;
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(hook, W / 2, y, W - 40);
        y += hookFs + 10;
      }

      if (title) {
        const titleFs = Math.max(11, Math.min(15, Math.round(W * 0.025)));
        ctx.font = `600 ${titleFs}px Inter, system-ui, sans-serif`;
        const meta = artist ? `${title}  •  ${artist}` : title;
        ctx.fillStyle = hexToRgba(theme.rh.light, 0.88);
        ctx.shadowBlur = 10;
        ctx.fillText(meta, W / 2, y, W - 48);
      }
      ctx.restore();
    }

    _drawChordBadge(ctx, W, kbTop, activeMidis, theme) {
      const chord = global.MusicfallMidi.detectChord(activeMidis);
      if (chord) {
        this.lastChord = chord;
        this.chordAlpha = Math.min(1, this.chordAlpha + this.lastDt * 12);
      } else {
        this.chordAlpha = Math.max(0, this.chordAlpha - this.lastDt * 2.2);
      }
      if (!this.lastChord || this.chordAlpha < 0.03) return;

      ctx.save();
      const fs = Math.max(14, Math.min(22, Math.round(W * 0.035)));
      ctx.font = `800 ${fs}px Inter, system-ui, sans-serif`;
      const tw = ctx.measureText(this.lastChord).width;
      const pw = tw + 24;
      const ph = fs + 14;
      const x = W / 2 - pw / 2;
      const y = kbTop - ph - 26;

      ctx.globalAlpha = this.chordAlpha;
      roundRectPath(ctx, x, y, pw, ph, ph / 2);
      ctx.fillStyle = 'rgba(8, 10, 16, 0.76)';
      ctx.fill();
      ctx.strokeStyle = hexToRgba(theme.rh.fill, 0.6);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.lastChord, W / 2, y + ph / 2 + 1);
      ctx.restore();
    }
  }

  global.MusicfallThemes = THEMES;
  global.MusicfallRenderer = VisualizerRenderer;
})(window);
