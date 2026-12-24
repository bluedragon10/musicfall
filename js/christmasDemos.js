/* Musicfall — Top 10 FULL-LENGTH Christmas Piano Arrangements */
(function (global) {
  'use strict';

  function mk(midi, time, dur, vel, hand) {
    return { midi, time: +time.toFixed(4), dur: +dur.toFixed(4), vel, hand };
  }

  function buildFromSeq(bpm, offsetSec, mel, chords) {
    const beat = 60 / bpm;
    const notes = [];
    let t = offsetSec;
    for (const [m, len, vel = 82] of mel) {
      if (Array.isArray(m)) {
        m.forEach((p, idx) => notes.push(mk(p, t + idx * 0.01, len * beat * 0.94, Math.min(115, vel + idx * 2), 'right')));
      } else if (m !== null && m > 0) {
        notes.push(mk(m, t, len * beat * 0.94, vel, 'right'));
      }
      t += len * beat;
    }
    if (chords) {
      let ct = offsetSec;
      for (const [lh, len, style = 'arp', vel = 58] of chords) {
        if (lh && lh.length) {
          if (style === 'block') {
            lh.forEach((p, i) => notes.push(mk(p, ct + i * 0.008, len * beat * 0.92, vel, 'left')));
          } else if (style === 'waltz') {
            notes.push(mk(lh[0], ct, beat * 0.95, vel + 6, 'left'));
            if (len >= 2) lh.slice(1).forEach(p => notes.push(mk(p, ct + beat, beat * 0.8, vel - 6, 'left')));
            if (len >= 3) lh.slice(1).forEach(p => notes.push(mk(p, ct + 2 * beat, beat * 0.8, vel - 8, 'left')));
          } else if (style === 'bounce') {
            const steps = Math.max(1, Math.round(len));
            for (let s = 0; s < steps; s++) {
              if (s % 2 === 0) notes.push(mk(lh[0], ct + s * beat, beat * 0.78, vel + 6, 'left'));
              else lh.slice(1).forEach(p => notes.push(mk(p, ct + s * beat, beat * 0.65, vel - 6, 'left')));
            }
          } else {
            const step = Math.min(beat * 0.5, (len * beat) / Math.max(lh.length, 2));
            lh.forEach((p, i) => notes.push(mk(p, ct + i * step, Math.max(beat * 0.9, len * beat - i * step), vel + (i === 0 ? 6 : -4), 'left')));
          }
        }
        ct += len * beat;
      }
    }
    return notes;
  }

  /* Helper: repeat a song's verse/chorus with lush octave elevation & rolled finale */
  function expandFull(bpm, mel, chords, finalChord = null, { includeSoft = true, includeOctave = true } = {}) {
    const beat = 60 / bpm;
    const notes = [];
    const baseLenBeats = mel.reduce((s, x) => s + x[1], 0);
    let offset = 0.55;

    // Pass 1: Intimate / Classic statement
    const p1Mel = includeSoft ? mel.map(([m, l, v = 80]) => [m, l, Math.max(48, v - 10)]) : mel;
    const p1Ch = includeSoft ? chords.map(([c, l, st, v = 56]) => [c, l, st, Math.max(38, v - 8)]) : chords;
    notes.push(...buildFromSeq(bpm, offset, p1Mel, p1Ch));
    offset += baseLenBeats * beat;

    // Pass 2: Full singing octave climax!
    if (includeOctave) {
      const p2Mel = mel.map(([m, l, v = 82]) => {
        if (Array.isArray(m)) return [m, l, Math.min(115, v + 8)];
        if (!m || m <= 0) return [m, l, v];
        return [m + 12 <= 103 ? [m, m + 12] : m, l, Math.min(112, v + 8)];
      });
      const p2Ch = chords.map(([c, l, st, v = 58]) => {
        const deep = (c && c.length && c[0] - 12 >= 24) ? [c[0] - 12, ...c] : c;
        return [deep, l, st, Math.min(82, v + 10)];
      });
      notes.push(...buildFromSeq(bpm, offset, p2Mel, p2Ch));
      offset += baseLenBeats * beat;
    }

    // Pass 3: Tender brief ending chord roll
    if (finalChord && finalChord.length) {
      finalChord.forEach((p, i) => {
        notes.push(mk(p, offset + i * 0.08, 4.2 - i * 0.12, 62 + i * 2, p >= 60 ? 'right' : 'left'));
      });
    }
    return notes;
  }

  /* 1. Carol of the Bells — Full Concert Version (~1:15) */
  function buildCarolOfTheBells() {
    const bpm = 152;
    const beat = 60 / bpm;
    const notes = [];
    let t = 0.5;

    const ost = (octShift = 0, vel = 76) => {
      notes.push(mk(71 + octShift, t, beat * 0.92, vel + 6, 'right'));
      notes.push(mk(69 + octShift, t + beat, beat * 0.46, vel - 6, 'right'));
      notes.push(mk(71 + octShift, t + beat * 1.5, beat * 0.46, vel - 2, 'right'));
      notes.push(mk(67 + octShift, t + beat * 2, beat * 0.92, vel, 'right'));
      t += beat * 3;
    };
    const bass = (list, vel = 62) => {
      list.forEach(p => notes.push(mk(p, t, beat * 2.8, vel, 'left')));
    };

    // Quiet bell awakening (4 bars)
    [46, 50, 56, 60].forEach(v => { bass([52], v); ost(0, v + 16); });
    // Classic descending bass E - D - C - B (x2)
    const desc = [[40, 52], [38, 50], [36, 48], [35, 47]];
    desc.forEach(b => { bass(b, 64); ost(0, 80); });
    desc.forEach(b => { bass(b, 70); ost(12, 82); });

    // Interlude: dramatic low bells & rising melody (8 bars)
    [[40, 47, 52], [40, 47, 52], [38, 45, 50], [38, 45, 50],
     [36, 43, 48], [36, 43, 48], [35, 42, 47], [35, 42, 47]].forEach((b, i) => {
      bass(b, 66 + i * 2);
      const top = [76, 78, 79, 81, 83, 81, 79, 78][i];
      notes.push(mk(top, t, beat * 1.8, 84 + i * 2, 'right'));
      notes.push(mk(top - 12, t + beat * 2, beat * 0.9, 72, 'right'));
      t += beat * 3;
    });

    // Full octave fortissimo bell storm (x2)
    [0, 1].forEach(() => {
      desc.forEach(b => {
        bass([b[0] - 12, ...b], 82);
        notes.push(mk(71, t, beat * 0.9, 84, 'right'));
        notes.push(mk(83, t, beat * 0.9, 102, 'right'));
        notes.push(mk(81, t + beat, beat * 0.45, 90, 'right'));
        notes.push(mk(83, t + beat * 1.5, beat * 0.45, 94, 'right'));
        notes.push(mk(79, t + beat * 2, beat * 0.9, 96, 'right'));
        notes.push(mk(67, t + beat * 2, beat * 0.9, 80, 'right'));
        t += beat * 3;
      });
    });

    // Rapid cascading high bell coda
    [83, 81, 79, 78, 79, 76, 74, 72, 71, 69, 67, 66, 67, 64, 62, 59, 60, 59, 55, 52].forEach((p, i) => {
      notes.push(mk(p, t + i * beat * 0.5, beat * 0.65, 88 - i * 1.2, p >= 60 ? 'right' : 'left'));
    });
    bass([40, 47, 52], 76);
    t += 10 * beat;

    // Quiet final bells + thunderous Em chord
    ost(0, 62);
    [28, 40, 47, 52, 55, 59, 64, 71, 76, 83].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.045, 3.8 - i * 0.08, 78 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'xmas-carol-bells',
      category: 'christmas',
      title: 'Carol of the Bells',
      artist: 'Mykola Leontovych',
      hook: 'POV: it’s December and this hits ❄️🔔',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 2. Jingle Bells — Full Verse + Chorus + Verse + Grand Chorus (~1:10) */
  function buildJingleBells() {
    const bpm = 138;
    const verseMel = [
      // Dashing through the snow...
      [60, 1, 78], [69, 1, 84], [67, 1, 80], [65, 1, 80], [60, 3, 82], [60, 0.5, 72], [60, 0.5, 72],
      [60, 1, 78], [69, 1, 84], [67, 1, 80], [65, 1, 80], [62, 4, 84],
      [62, 1, 80], [70, 1, 86], [69, 1, 82], [67, 1, 82], [64, 4, 84],
      [72, 1, 88], [72, 1, 86], [70, 1, 84], [67, 1, 82], [69, 4, 86],
      [60, 1, 80], [69, 1, 84], [67, 1, 80], [65, 1, 80], [60, 4, 84],
      [60, 1, 80], [69, 1, 84], [67, 1, 80], [65, 1, 80], [62, 4, 84],
      [62, 1, 82], [70, 1, 88], [69, 1, 84], [67, 1, 84], [72, 1, 90], [72, 1, 90], [72, 1, 90], [72, 1, 90],
      [74, 1, 92], [72, 1, 88], [70, 1, 86], [67, 1, 82], [65, 4, 92]
    ];
    const verseCh = [
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[46, 53, 58], 4, 'bounce'],
      [[46, 53, 58], 4, 'bounce'], [[48, 52, 55], 4, 'bounce'],
      [[48, 52, 55], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[46, 53, 58], 4, 'bounce'],
      [[46, 53, 58], 4, 'bounce'], [[48, 55, 58], 4, 'bounce'],
      [[48, 55, 58], 4, 'bounce'], [[41, 53, 57], 4, 'block', 70]
    ];
    const chorusMel = [
      [69, 1, 88], [69, 1, 84], [69, 2, 90],
      [69, 1, 88], [69, 1, 84], [69, 2, 90],
      [69, 1, 88], [72, 1, 92], [65, 1.5, 86], [67, 0.5, 78], [69, 4, 94],
      [70, 1, 88], [70, 1, 86], [70, 1.5, 88], [70, 0.5, 82],
      [70, 1, 86], [69, 1, 86], [69, 1, 86], [69, 0.5, 78], [69, 0.5, 78],
      [69, 1, 88], [67, 1, 86], [67, 1, 86], [69, 1, 88], [67, 2, 90], [72, 2, 94],
      [69, 1, 90], [69, 1, 86], [69, 2, 92],
      [69, 1, 90], [69, 1, 86], [69, 2, 92],
      [69, 1, 90], [72, 1, 94], [65, 1.5, 88], [67, 0.5, 80], [69, 4, 96],
      [70, 1, 90], [70, 1, 88], [70, 1.5, 90], [70, 0.5, 84],
      [70, 1, 88], [69, 1, 88], [69, 1, 88], [69, 0.5, 80], [69, 0.5, 80],
      [72, 1, 96], [72, 1, 94], [70, 1, 90], [67, 1, 86], [65, 4, 100]
    ];
    const chorusCh = [
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[46, 53, 58], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[43, 55, 59], 4, 'bounce'], [[48, 52, 55], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[46, 53, 58], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[48, 55, 58], 4, 'bounce'], [[41, 53, 57, 60], 4, 'block', 74]
    ];
    const beat = 60 / bpm;
    let notes = [];
    let t = 0.5;
    notes.push(...buildFromSeq(bpm, t, verseMel, verseCh)); t += 64 * beat;
    notes.push(...buildFromSeq(bpm, t, chorusMel, chorusCh)); t += 64 * beat;
    // Octave Grand Chorus Finale!
    const grandMel = chorusMel.map(([m, l, v]) => [[m, m + 12], l, Math.min(115, v + 8)]);
    notes.push(...buildFromSeq(bpm, t, grandMel, chorusCh)); t += 64 * beat;
    [29, 41, 48, 53, 57, 60, 65, 69, 72, 77].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.04, 3.2 - i * 0.06, 84 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'xmas-jingle-bells',
      category: 'christmas',
      title: 'Jingle Bells',
      artist: 'James Lord Pierpont',
      hook: 'Instant holiday energy 🎄',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 3. Silent Night — Full 2-Verse Lullaby (~1:25) */
  function buildSilentNight() {
    const bpm = 78;
    const mel = [
      [67, 1.5, 72], [69, 0.5, 66], [67, 1, 68], [64, 3, 74],
      [67, 1.5, 74], [69, 0.5, 68], [67, 1, 70], [64, 3, 74],
      [74, 2, 82], [74, 1, 76], [71, 3, 80],
      [72, 2, 80], [72, 1, 74], [67, 3, 76],
      [69, 2, 78], [69, 1, 74], [72, 1.5, 82], [71, 0.5, 76], [69, 1, 74],
      [67, 1.5, 76], [69, 0.5, 70], [67, 1, 72], [64, 3, 76],
      [74, 2, 84], [74, 1, 78], [77, 1.5, 88], [74, 0.5, 80], [71, 1, 78],
      [72, 3, 86], [76, 3, 84],
      [72, 1.5, 76], [67, 0.5, 68], [64, 1, 66], [67, 1.5, 72], [65, 0.5, 64], [62, 1, 62],
      [60, 3, 74]
    ];
    const chords = [
      [[36, 48, 52, 55], 3, 'arp', 52], [[36, 48, 52, 55], 3, 'arp', 52],
      [[36, 48, 52, 55], 3, 'arp', 52], [[36, 48, 52, 55], 3, 'arp', 52],
      [[43, 50, 55, 59], 3, 'arp', 56], [[43, 50, 55, 59], 3, 'arp', 54],
      [[36, 48, 52, 55], 3, 'arp', 54], [[36, 48, 52, 55], 3, 'arp', 52],
      [[41, 48, 53, 57], 3, 'arp', 56], [[41, 48, 53, 57], 3, 'arp', 54],
      [[36, 48, 52, 55], 3, 'arp', 54], [[36, 48, 52, 55], 3, 'arp', 52],
      [[43, 50, 55, 59], 3, 'arp', 58], [[43, 50, 55, 59], 3, 'arp', 58],
      [[36, 48, 52, 55], 3, 'arp', 56], [[36, 48, 52, 55], 3, 'arp', 52],
      [[36, 48, 52, 55], 3, 'arp', 50], [[43, 50, 55], 3, 'arp', 48]
    ];
    return {
      id: 'xmas-silent-night',
      category: 'christmas',
      title: 'Silent Night',
      artist: 'Franz Xaver Gruber',
      hook: 'Best played with Felt Piano 🤍',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [24, 36, 48, 52, 55, 60, 64, 67, 72])
    };
  }

  /* 4. We Wish You a Merry Christmas — Full Version (~1:00) */
  function buildWeWishYou() {
    const bpm = 128;
    const mel = [
      [62, 1, 80],
      [67, 1, 86], [67, 0.5, 78], [69, 0.5, 80], [67, 0.5, 80], [66, 0.5, 78],
      [64, 1, 84], [64, 1, 82], [64, 1, 84],
      [69, 1, 88], [69, 0.5, 80], [71, 0.5, 82], [69, 0.5, 82], [67, 0.5, 80],
      [66, 1, 84], [62, 1, 80], [62, 1, 80],
      [71, 1, 90], [71, 0.5, 82], [72, 0.5, 84], [71, 0.5, 84], [69, 0.5, 82],
      [67, 1, 86], [64, 1, 82], [62, 0.5, 78], [62, 0.5, 78],
      [64, 1, 84], [69, 1, 86], [66, 1, 84], [67, 2, 90],
      // Good tidings we bring...
      [62, 1, 80], [67, 1, 86], [67, 1, 84], [67, 1, 86], [66, 2, 84],
      [66, 1, 82], [67, 1, 86], [66, 1, 84], [64, 1, 82], [62, 2, 84],
      [69, 1, 88], [71, 1, 90], [69, 1, 86], [67, 1, 84], [74, 1, 94], [62, 1, 82],
      [62, 0.5, 78], [62, 0.5, 78], [64, 1, 84], [69, 1, 86], [66, 1, 84], [67, 3, 92]
    ];
    const chords = [
      [[], 1],
      [[43, 50, 55], 3, 'waltz'], [[48, 55, 60], 3, 'waltz'],
      [[45, 52, 57], 3, 'waltz'], [[38, 50, 54], 3, 'waltz'],
      [[47, 54, 59], 3, 'waltz'], [[48, 55, 60], 3, 'waltz'],
      [[48, 55, 60], 2, 'waltz'], [[38, 50, 54], 1, 'block'], [[43, 50, 55], 2, 'waltz'],
      [[], 1], [[43, 50, 55], 3, 'waltz'], [[38, 50, 54], 3, 'waltz'],
      [[38, 50, 54], 3, 'waltz'], [[43, 50, 55], 3, 'waltz'],
      [[43, 50, 55], 3, 'waltz'], [[48, 55, 60], 2, 'waltz'], [[38, 50, 54], 1, 'block'],
      [[43, 50, 55], 3, 'block', 68]
    ];
    return {
      id: 'xmas-we-wish-you',
      category: 'christmas',
      title: 'We Wish You a Merry Christmas',
      artist: 'Traditional English',
      hook: 'Merry Christmas from the keys 🎄',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [31, 43, 50, 55, 59, 62, 67, 71, 79])
    };
  }

  /* 5. Deck the Halls — Full Multi-Verse Carol (~1:05) */
  function buildDeckTheHalls() {
    const bpm = 126;
    const mel = [
      [72, 1.5, 86], [70, 0.5, 78], [69, 1, 82], [67, 1, 80],
      [65, 1, 82], [67, 1, 80], [69, 1, 84], [65, 1, 80],
      [67, 0.5, 80], [69, 0.5, 82], [70, 0.5, 84], [67, 0.5, 80], [69, 1.5, 86], [67, 0.5, 78],
      [65, 1, 82], [64, 1, 80], [65, 2, 88],
      [72, 1.5, 88], [70, 0.5, 80], [69, 1, 84], [67, 1, 82],
      [65, 1, 84], [67, 1, 82], [69, 1, 86], [65, 1, 82],
      [67, 0.5, 82], [69, 0.5, 84], [70, 0.5, 86], [67, 0.5, 82], [69, 1.5, 88], [67, 0.5, 80],
      [65, 1, 84], [64, 1, 82], [65, 2, 90],
      // Don we now our gay apparel...
      [67, 1.5, 84], [69, 0.5, 82], [70, 1, 86], [67, 1, 82],
      [69, 1.5, 86], [70, 0.5, 84], [72, 1, 90], [67, 1, 82],
      [69, 0.5, 84], [71, 0.5, 86], [72, 1, 90], [74, 0.5, 90], [76, 0.5, 92], [77, 1, 94], [76, 1, 90], [74, 1, 88], [72, 2, 90],
      [72, 1.5, 88], [70, 0.5, 80], [69, 1, 84], [67, 1, 82],
      [65, 1, 84], [67, 1, 82], [69, 1, 86], [65, 1, 82],
      [74, 0.5, 92], [74, 0.5, 92], [74, 0.5, 92], [74, 0.5, 92], [72, 1.5, 92], [70, 0.5, 84],
      [69, 1, 86], [67, 1, 84], [65, 2, 92]
    ];
    const chords = [
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[46, 53, 58], 2, 'bounce'], [[41, 53, 57], 2, 'bounce'],
      [[48, 52, 55], 2, 'bounce'], [[41, 53, 57], 2, 'block'],
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[46, 53, 58], 2, 'bounce'], [[41, 53, 57], 2, 'bounce'],
      [[48, 55, 58], 2, 'bounce'], [[41, 53, 57], 2, 'block'],
      [[48, 55, 58], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[43, 55, 59], 4, 'bounce'], [[48, 52, 55], 4, 'bounce'],
      [[41, 53, 57], 4, 'bounce'], [[41, 53, 57], 4, 'bounce'],
      [[46, 53, 58], 2, 'bounce'], [[41, 53, 57], 2, 'bounce'],
      [[48, 55, 58], 2, 'bounce'], [[41, 53, 57], 2, 'block', 68]
    ];
    return {
      id: 'xmas-deck-halls',
      category: 'christmas',
      title: 'Deck the Halls',
      artist: 'Traditional Welsh',
      hook: 'Fa-la-la-la-la in falling notes 🎶',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [29, 41, 48, 53, 57, 60, 65, 69, 77])
    };
  }

  /* 6. O Holy Night — Full Sweeping Ballad (~1:25) */
  function buildOHolyNight() {
    const bpm = 84;
    const mel = [
      [64, 1.5, 76], [64, 0.5, 70], [64, 1, 74], [67, 2, 82], [67, 1, 76],
      [69, 1, 80], [69, 0.5, 74], [65, 0.5, 74], [69, 1, 80], [72, 3, 88],
      [67, 1, 78], [67, 0.5, 74], [64, 0.5, 72], [60, 1, 74], [64, 1, 76], [65, 1, 78], [67, 1, 82],
      [65, 1.5, 78], [62, 1.5, 72], [60, 3, 80],
      [64, 1.5, 78], [64, 0.5, 72], [64, 1, 76], [67, 2, 84], [67, 1, 78],
      [69, 1, 82], [69, 0.5, 76], [65, 0.5, 76], [69, 1, 82], [72, 3, 90],
      [67, 1.5, 82], [66, 0.5, 76], [67, 1, 82], [71, 2, 88], [69, 1, 82], [67, 3, 86],
      // Fall on your knees!
      [[67, 79], 3, 98], [[69, 81], 1.5, 92], [[62, 74], 1.5, 86],
      [[67, 79], 3, 96], [[72, 84], 3, 104],
      [[71, 83], 1.5, 92], [[69, 81], 1.5, 88], [[67, 79], 3, 94],
      [[64, 76], 2, 88], [[67, 79], 1, 90], [[72, 84], 4, 100]
    ];
    const chords = [
      [[36, 48, 52, 55, 60], 6, 'arp', 56], [[41, 48, 53, 57, 60], 6, 'arp', 58],
      [[36, 48, 52, 55], 6, 'arp', 56], [[43, 50, 55, 59], 3, 'arp', 56], [[36, 48, 52, 55], 3, 'arp', 54],
      [[36, 48, 52, 55, 60], 6, 'arp', 58], [[41, 48, 53, 57, 60], 6, 'arp', 60],
      [[43, 50, 55, 59], 6, 'arp', 60], [[43, 50, 55, 59], 3, 'arp', 60],
      [[43, 50, 55, 59], 6, 'arp', 66], [[36, 48, 52, 55, 60], 6, 'arp', 70],
      [[41, 48, 53, 57], 3, 'arp', 66], [[43, 50, 55, 59], 3, 'arp', 66],
      [[36, 48, 52, 55, 60], 7, 'arp', 68]
    ];
    return {
      id: 'xmas-o-holy-night',
      category: 'christmas',
      title: 'O Holy Night',
      artist: 'Adolphe Adam',
      hook: 'Wait for “Fall on your knees”… ✨',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [24, 36, 48, 52, 55, 60, 64, 67, 72, 84])
    };
  }

  /* 7. Joy to the World — Full Version (~1:15) */
  function buildJoyToTheWorld() {
    const bpm = 108;
    const mel = [
      [74, 1, 92], [73, 0.75, 86], [71, 0.25, 80], [69, 1.5, 88], [67, 0.5, 80],
      [66, 1, 86], [64, 1, 82], [62, 1.5, 88], [69, 0.5, 84],
      [71, 1.5, 90], [71, 0.5, 84], [73, 1.5, 92], [73, 0.5, 86],
      [74, 2, 96], [74, 0.5, 86], [74, 0.5, 86], [73, 0.5, 84], [71, 0.5, 82],
      [69, 0.75, 86], [67, 0.25, 80], [66, 0.5, 82], [66, 0.5, 82],
      [74, 0.5, 88], [74, 0.5, 88], [73, 0.5, 86], [71, 0.5, 84],
      [69, 0.75, 88], [67, 0.25, 82], [66, 1, 86],
      [66, 0.5, 84], [66, 0.5, 84], [66, 0.5, 84], [66, 0.5, 86], [67, 0.5, 88], [69, 1.5, 92],
      [67, 0.5, 84], [66, 0.5, 82], [64, 0.5, 82], [64, 0.5, 82], [64, 0.5, 82], [66, 0.5, 84], [67, 1.5, 90],
      [66, 0.5, 84], [64, 0.5, 82], [62, 1, 86], [74, 1, 94], [71, 0.5, 86],
      [69, 0.75, 90], [67, 0.25, 84], [66, 0.5, 86], [67, 0.5, 86], [66, 1, 88], [64, 1, 84], [62, 3, 96]
    ];
    const chords = [
      [[38, 50, 54, 57], 4, 'block', 64], [[43, 50, 55], 2, 'block', 60], [[38, 50, 54], 2, 'block', 62],
      [[43, 50, 55], 2, 'arp', 58], [[45, 52, 57], 2, 'arp', 60], [[38, 50, 54, 57], 4, 'block', 64],
      [[43, 50, 55], 2, 'block', 60], [[38, 50, 54], 2, 'block', 62], [[38, 50, 54], 4, 'arp', 58],
      [[45, 52, 57], 4, 'arp', 60], [[38, 50, 54], 2, 'block', 62], [[43, 50, 55], 2, 'block', 62],
      [[38, 50, 54], 2, 'block', 62], [[45, 52, 57], 1, 'block', 60], [[38, 50, 54, 57], 3, 'block', 68]
    ];
    return {
      id: 'xmas-joy-world',
      category: 'christmas',
      title: 'Joy to the World',
      artist: 'Lowell Mason',
      hook: 'Pure Christmas fanfare on piano ✨',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [26, 38, 45, 50, 54, 57, 62, 66, 74])
    };
  }

  /* 8. O Christmas Tree — Full 2-Verse Waltz (~1:05) */
  function buildOChristmasTree() {
    const bpm = 104;
    const mel = [
      [60, 1, 76],
      [65, 0.75, 82], [65, 0.25, 76], [65, 1, 82], [67, 1, 80],
      [69, 0.75, 84], [69, 0.25, 78], [69, 1.5, 86], [69, 0.5, 78],
      [67, 0.5, 80], [69, 0.5, 82], [70, 1, 86], [64, 1, 80], [67, 1, 82], [65, 2, 84],
      [72, 0.5, 84], [72, 0.5, 84], [69, 0.5, 82], [74, 1.5, 90],
      [72, 0.5, 86], [72, 0.5, 86], [70, 0.5, 84], [70, 2, 88],
      [70, 0.5, 84], [70, 0.5, 84], [67, 0.5, 80], [72, 1.5, 88],
      [70, 0.5, 84], [70, 0.5, 84], [69, 0.5, 82], [69, 2, 86],
      [60, 1, 78], [65, 0.75, 84], [65, 0.25, 78], [65, 1, 84], [67, 1, 82],
      [69, 0.75, 86], [69, 0.25, 80], [69, 1.5, 88], [69, 0.5, 80],
      [67, 0.5, 82], [69, 0.5, 84], [70, 1, 88], [64, 1, 82], [67, 1, 84], [65, 3, 90]
    ];
    const chords = [
      [[], 1],
      [[41, 53, 57], 3, 'waltz'], [[41, 53, 57], 3, 'waltz'], [[48, 55, 58], 3, 'waltz'], [[41, 53, 57], 3, 'waltz'],
      [[41, 53, 57], 3, 'waltz'], [[46, 53, 58], 3, 'waltz'], [[48, 55, 58], 3, 'waltz'], [[41, 53, 57], 3, 'waltz'],
      [[41, 53, 57], 3, 'waltz'], [[41, 53, 57], 3, 'waltz'], [[48, 55, 58], 3, 'waltz'], [[41, 53, 57], 3, 'block', 66]
    ];
    return {
      id: 'xmas-tannenbaum',
      category: 'christmas',
      title: 'O Christmas Tree',
      artist: 'Traditional German',
      hook: 'Cozy fireplace piano vibes 🎄',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [29, 41, 48, 53, 57, 60, 65, 69, 77])
    };
  }

  /* 9. The First Noel — Full 2-Verse Ballad (~1:20) */
  function buildFirstNoel() {
    const bpm = 102;
    const mel = [
      [66, 0.5, 76], [64, 0.5, 72],
      [62, 1.5, 80], [64, 0.5, 74], [66, 0.5, 78], [67, 0.5, 78],
      [69, 2, 86], [71, 0.5, 82], [73, 0.5, 84],
      [74, 1, 90], [73, 1, 86], [71, 1, 84], [69, 2, 86],
      [71, 0.5, 82], [73, 0.5, 84], [74, 1, 90], [73, 1, 86], [71, 1, 84],
      [69, 1, 86], [71, 1, 86], [73, 1, 88], [74, 1, 92], [69, 1, 84], [67, 1, 82], [66, 2, 86],
      [66, 0.5, 80], [64, 0.5, 76], [62, 1.5, 84], [64, 0.5, 78], [66, 0.5, 82], [67, 0.5, 82],
      [69, 2, 90], [74, 0.5, 92], [73, 0.5, 88], [71, 2, 88], [71, 1, 84], [69, 2, 88],
      [74, 1, 92], [73, 1, 88], [71, 1, 86], [69, 1, 88], [71, 1, 88], [73, 1, 90],
      [74, 1, 94], [69, 1, 86], [67, 1, 84], [66, 3, 92]
    ];
    const chords = [
      [[], 1],
      [[38, 50, 54], 3, 'arp', 52], [[45, 52, 57], 3, 'arp', 54],
      [[43, 50, 55], 3, 'arp', 56], [[38, 50, 54], 3, 'arp', 54],
      [[43, 50, 55], 3, 'arp', 56], [[38, 50, 54], 3, 'arp', 54],
      [[45, 52, 57], 3, 'arp', 56], [[38, 50, 54], 3, 'arp', 54],
      [[38, 50, 54], 3, 'arp', 56], [[45, 52, 57], 3, 'arp', 56],
      [[43, 50, 55], 3, 'arp', 58], [[38, 50, 54], 3, 'arp', 56],
      [[43, 50, 55], 3, 'arp', 58], [[45, 52, 57], 3, 'arp', 58], [[38, 50, 54, 57], 3, 'block', 68]
    ];
    return {
      id: 'xmas-first-noel',
      category: 'christmas',
      title: 'The First Noel',
      artist: 'Traditional English',
      hook: 'Peaceful Christmas night on piano 🕊️',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [26, 38, 45, 50, 54, 57, 62, 66, 74])
    };
  }

  /* 10. Auld Lang Syne — Full 2-Verse Ballad (~1:05) */
  function buildAuldLangSyne() {
    const bpm = 86;
    const mel = [
      [60, 1, 74],
      [65, 1.5, 80], [65, 0.5, 74], [65, 1, 80], [69, 1, 82],
      [67, 1.5, 80], [65, 0.5, 74], [67, 1, 78], [69, 1, 82],
      [65, 1.5, 80], [65, 0.5, 74], [69, 1, 84], [72, 1, 86],
      [74, 3, 90], [74, 1, 84],
      [72, 1.5, 86], [69, 0.5, 78], [69, 1, 82], [65, 1, 80],
      [67, 1.5, 82], [65, 0.5, 76], [67, 1, 80], [69, 0.5, 82], [67, 0.5, 78],
      [65, 1.5, 82], [62, 0.5, 74], [62, 1, 76], [60, 1, 74], [65, 4, 88]
    ];
    const chords = [
      [[], 1],
      [[41, 53, 57], 4, 'arp', 52], [[48, 55, 58], 4, 'arp', 52],
      [[41, 53, 57], 4, 'arp', 54], [[46, 53, 58], 4, 'arp', 56],
      [[41, 53, 57], 4, 'arp', 54], [[48, 55, 58], 4, 'arp', 54],
      [[46, 53, 58], 2, 'arp', 54], [[48, 52, 55], 2, 'arp', 52], [[41, 48, 53, 57], 4, 'block', 64]
    ];
    return {
      id: 'xmas-auld-lang-syne',
      category: 'christmas',
      title: 'Auld Lang Syne',
      artist: 'Traditional Scottish',
      hook: 'End-of-year nostalgia on felt keys 🥂',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [29, 41, 48, 53, 57, 60, 65, 69, 77])
    };
  }

  global.MusicfallChristmasDemos = [
    buildCarolOfTheBells(),
    buildJingleBells(),
    buildSilentNight(),
    buildWeWishYou(),
    buildDeckTheHalls(),
    buildOHolyNight(),
    buildJoyToTheWorld(),
    buildOChristmasTree(),
    buildFirstNoel(),
    buildAuldLangSyne()
  ];
})(window);
