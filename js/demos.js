/* Musicfall — Expressive FULL-LENGTH built-in piano arrangements */
(function (global) {
  'use strict';

  function mk(midi, time, dur, vel, hand) {
    return { midi, time: +time.toFixed(4), dur: +dur.toFixed(4), vel, hand };
  }

  function shiftSection(src, offsetSec, { oct = 0, velDelta = 0, addOctaveRH = false, addBassOctave = false } = {}) {
    const out = [];
    for (const n of src) {
      const m = Math.max(21, Math.min(108, n.midi + oct * 12));
      const v = Math.max(28, Math.min(122, n.vel + velDelta));
      out.push(mk(m, n.time + offsetSec, n.dur, v, n.hand));
      if (addOctaveRH && n.hand === 'right' && n.vel >= 68 && m + 12 <= 104) {
        out.push(mk(m + 12, n.time + offsetSec, n.dur, Math.min(118, v + 4), 'right'));
      }
      if (addBassOctave && n.hand === 'left' && m <= 52 && m - 12 >= 21) {
        out.push(mk(m - 12, n.time + offsetSec, n.dur, Math.min(110, v - 4), 'left'));
      }
    }
    return out;
  }

  function endOf(notes) {
    return notes.length ? Math.max(...notes.map(n => n.time + n.dur)) : 0;
  }

  /* 1. Golden Hour Arpeggio — Full Cinematic Showpiece (~1:35) */
  function buildGoldenHour() {
    const notes = [];
    const bpm = 94;
    const step = 60 / bpm / 4; // 16th note
    const barDur = step * 16;

    const chords = [
      { bass: [40, 47, 52, 56, 59], top: [64, 68, 71, 76, 75, 71, 68, 71, 76, 78, 80, 76, 71, 68, 71, 75] },
      { bass: [39, 47, 51, 54, 59], top: [66, 71, 75, 78, 75, 71, 66, 71, 75, 78, 83, 78, 75, 71, 66, 71] },
      { bass: [37, 44, 49, 52, 56], top: [64, 68, 73, 76, 73, 68, 64, 68, 73, 76, 80, 76, 73, 68, 64, 68] },
      { bass: [33, 40, 45, 49, 52], top: [61, 64, 69, 73, 69, 64, 61, 64, 69, 73, 76, 73, 69, 64, 61, 64] },
      { bass: [40, 47, 52, 56, 59], top: [68, 71, 76, 80, 76, 71, 68, 71, 76, 80, 83, 80, 76, 71, 68, 71] },
      { bass: [35, 42, 47, 51, 54], top: [66, 71, 75, 78, 83, 78, 75, 71, 66, 71, 75, 78, 83, 85, 83, 78] },
      { bass: [37, 44, 49, 52, 56], top: [68, 73, 76, 80, 85, 80, 76, 73, 68, 73, 76, 80, 83, 80, 76, 73] },
      { bass: [33, 40, 45, 49, 52], top: [64, 69, 73, 76, 81, 76, 73, 69, 64, 69, 73, 76, 80, 76, 73, 69] }
    ];

    let t = 0.6;

    // Section A: Delicate shimmering intro (bars 1-8)
    chords.forEach((ch, idx) => {
      notes.push(mk(ch.bass[0], t, barDur, 58 + idx * 2, 'left'));
      notes.push(mk(ch.bass[1], t + step * 2, step * 12, 48 + idx, 'left'));
      notes.push(mk(ch.bass[2], t + step * 4, step * 10, 52 + idx, 'left'));
      notes.push(mk(ch.bass[3], t + step * 6, step * 8, 48 + idx, 'left'));
      ch.top.forEach((p, i) => {
        const vel = 54 + Math.round(Math.sin((i / 15) * Math.PI) * 24) + idx * 2;
        notes.push(mk(p, t + i * step, step * 2.4, vel, 'right'));
      });
      t += barDur;
    });

    // Section B: Dramatic octave melody build (bars 9-16)
    const melodies = [80, 83, 85, 88, 83, 80, 78, 76];
    const sectionB = [];
    let bt = 0;
    chords.forEach((ch, idx) => {
      const m = melodies[idx];
      sectionB.push(mk(ch.bass[0], bt, step * 15, 84, 'left'));
      if (ch.bass[0] - 12 >= 21) sectionB.push(mk(ch.bass[0] - 12, bt, step * 15, 70, 'left'));
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        sectionB.push(mk(ch.bass[1 + (i % 4)], bt + s * step, step * 2.6, 64 + (i % 2) * 8, 'left'));
      });
      sectionB.push(mk(m, bt, step * 7.5, 98, 'right'));
      sectionB.push(mk(m - 12, bt, step * 7.5, 78, 'right'));
      sectionB.push(mk(m - 2, bt + step * 8, step * 7.5, 92, 'right'));
      sectionB.push(mk(m - 14, bt + step * 8, step * 7.5, 74, 'right'));
      ch.top.forEach((p, i) => {
        if (i % 2 === 1) sectionB.push(mk(p, bt + i * step, step * 1.9, 68 + (i % 4) * 5, 'right'));
      });
      bt += barDur;
    });
    notes.push(...shiftSection(sectionB, t));
    t += bt;

    // Section C: Intimate quiet music-box breakdown (bars 17-24)
    chords.slice(0, 8).forEach((ch, idx) => {
      notes.push(mk(ch.bass[0], t, barDur * 0.95, 50, 'left'));
      notes.push(mk(ch.bass[2], t + step * 4, barDur * 0.65, 44, 'left'));
      const highMel = [76, 78, 80, 81, 80, 78, 76, 73][idx];
      notes.push(mk(highMel + 12, t, step * 7, 68, 'right'));
      notes.push(mk(ch.top[4] + 12, t + step * 8, step * 7, 64, 'right'));
      [0, 4, 8, 12].forEach(s => {
        notes.push(mk(ch.top[s], t + s * step, step * 3.2, 46, 'right'));
      });
      t += barDur;
    });

    // Section D: Grand fortissimo octave climax! (bars 25-32)
    notes.push(...shiftSection(sectionB, t, { velDelta: 12, addOctaveRH: false, addBassOctave: false }));
    chords.forEach((ch, idx) => {
      const m = melodies[idx] + 12;
      if (m <= 103) {
        notes.push(mk(m, t + idx * barDur, step * 7.5, 108, 'right'));
        notes.push(mk(m - 2, t + idx * barDur + step * 8, step * 7.5, 102, 'right'));
      }
    });
    t += bt;

    // Outro: Slow gentle descending E major cadence & rolled chord
    [76, 75, 71, 68, 64, 59, 56, 52].forEach((p, i) => {
      notes.push(mk(p, t + i * step * 2.2, step * 6, 72 - i * 4, p >= 60 ? 'right' : 'left'));
    });
    t += step * 18;
    [28, 40, 47, 52, 56, 59, 64, 68, 71, 76, 80, 88].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.095, 4.4 - i * 0.1, 64 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'golden-hour',
      title: 'Golden Hour Arpeggio',
      artist: 'Musicfall Original',
      hook: 'Wait for the drop at 0:20 ✨',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 2. The Four Seasons — Winter (Full Concert Version, ~1:28) */
  function buildFourSeasonsWinter() {
    const notes = [];
    const bpm = 132;
    const eighth = 60 / bpm / 2;
    const sixteenth = eighth / 2;
    let t = 0.55;

    const pulseBar = (bass, chord, count, velBase) => {
      for (let i = 0; i < count; i++) {
        const vel = velBase + (i === 0 ? 16 : (i % 4 === 0 ? 8 : (i % 2 === 0 ? 2 : -4)));
        notes.push(mk(bass, t + i * eighth, eighth * 0.72, vel - 6, 'left'));
        chord.forEach((p, ci) => notes.push(mk(p, t + i * eighth, eighth * 0.68, vel + ci * 2, p >= 60 ? 'right' : 'left')));
      }
      t += count * eighth;
    };

    const stormRun = (bassPair, rhRun, velBase = 80) => {
      for (let q = 0; q < 4; q++) {
        const b = bassPair[q < 2 ? 0 : 1];
        notes.push(mk(b, t + q * eighth * 2, eighth * 1.4, velBase + 6 + (q === 0 ? 8 : 0), 'left'));
        notes.push(mk(b + 12, t + q * eighth * 2, eighth * 1.1, velBase - 8, 'left'));
      }
      rhRun.forEach((p, i) => {
        const vel = velBase + (i % 4 === 0 ? 16 : (i % 2 === 0 ? 4 : -4)) + Math.round((i / 15) * 6);
        notes.push(mk(p, t + i * sixteenth, sixteenth * 1.15, Math.min(114, vel), 'right'));
      });
      t += 16 * sixteenth;
    };

    // Part I: Shivering F-minor opening
    pulseBar(41, [53, 56, 60], 8, 54);
    pulseBar(41, [53, 56, 60, 65], 4, 66);
    pulseBar(41, [52, 55, 61, 64], 4, 72);
    pulseBar(41, [53, 56, 60, 65, 68], 8, 80);
    pulseBar(40, [52, 55, 60, 67], 4, 84);
    pulseBar(41, [53, 56, 60, 65], 4, 88);

    // Part II: First storm arpeggio blizzard
    const runs = [
      { bass: [41, 41], rh: [77, 72, 68, 65, 77, 72, 68, 65, 79, 73, 70, 67, 79, 73, 70, 67] },
      { bass: [41, 40], rh: [80, 77, 72, 68, 80, 77, 72, 68, 76, 72, 67, 64, 76, 72, 67, 64] },
      { bass: [37, 36], rh: [77, 73, 68, 65, 77, 73, 68, 65, 79, 72, 67, 64, 79, 72, 67, 64] },
      { bass: [41, 41], rh: [80, 77, 72, 68, 84, 80, 77, 72, 85, 82, 79, 73, 84, 79, 76, 72] }
    ];
    runs.forEach(r => stormRun(r.bass, r.rh, 78));

    // Part III: Solo violin dramatic episode in C minor / Ab major
    pulseBar(36, [48, 51, 55], 8, 60);
    stormRun([36, 36], [79, 75, 72, 67, 79, 75, 72, 67, 80, 77, 72, 68, 80, 77, 72, 68], 82);
    stormRun([39, 39], [82, 79, 75, 70, 82, 79, 75, 70, 84, 80, 75, 72, 84, 80, 75, 72], 84);
    stormRun([44, 43], [80, 75, 72, 68, 80, 75, 72, 68, 79, 74, 71, 67, 79, 74, 71, 67], 86);
    stormRun([36, 41], [79, 75, 72, 67, 84, 79, 75, 72, 85, 80, 77, 72, 84, 80, 77, 72], 88);

    // Part IV: Shivering reprise crescendo
    pulseBar(41, [53, 56, 60, 65], 8, 70);
    pulseBar(40, [52, 55, 61, 67], 8, 82);

    // Part V: Blistering high-octave blizzard finale!
    runs.forEach(r => stormRun(r.bass, r.rh.map(p => Math.min(96, p + (p < 76 ? 12 : 0))), 92));

    // Chromatic descending storm coda
    const climax = [89, 88, 85, 84, 82, 80, 79, 77, 76, 77, 79, 80, 77, 72, 68, 65];
    stormRun([41, 36], climax, 96);
    const climax2 = [84, 82, 80, 79, 77, 76, 77, 79, 80, 79, 77, 73, 72, 70, 68, 67];
    stormRun([41, 36], climax2, 98);

    // Thunderous final F minor chord roll
    [29, 41, 48, 53, 56, 60, 65, 68, 72, 77, 80, 89].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.04, 3.8 - i * 0.08, 88 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'four-seasons-winter',
      title: 'The Four Seasons — Winter',
      artist: 'Antonio Vivaldi',
      hook: 'Vivaldi Winter on piano hits like a storm ❄️',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 3. Moonlight Sonata (Op. 27 No. 2, Mvt. I — Extended Full Form, ~2:10) */
  function buildMoonlightSonata() {
    const notes = [];
    const bpm = 54;
    const trip = 60 / bpm / 3;
    let t = 0.65;

    const playBar = (bassPair, triplets, melody = [], len = 12, velBoost = 0) => {
      bassPair.forEach(p => notes.push(mk(p, t, trip * (len - 0.3), 54 + velBoost, 'left')));
      triplets.forEach((p, i) => {
        notes.push(mk(p, t + i * trip, trip * 1.45, 42 + velBoost + (i % 3 === 0 ? 7 : 0), p >= 60 ? 'right' : 'left'));
      });
      melody.forEach(([p, off, d, v = 76]) => {
        notes.push(mk(p, t + off * trip, d * trip, Math.min(115, v + velBoost), 'right'));
      });
      t += len * trip;
    };

    const gCshE = [56, 61, 64];
    const intro = () => {
      playBar([37, 49], [...gCshE, ...gCshE, ...gCshE, ...gCshE]);
      playBar([35, 47], [...gCshE, ...gCshE, ...gCshE, ...gCshE]);
      playBar([33, 45], [57, 61, 64, 57, 61, 64], [], 6);
      playBar([30, 42], [57, 62, 66, 57, 62, 66], [], 6);
      playBar([32, 44], [56, 60, 66, 56, 61, 64, 56, 61, 63, 54, 60, 63]);
    };

    // Exposition: Bars 1-9
    intro();
    playBar([37, 49], [...gCshE, ...gCshE, ...gCshE, ...gCshE], [[68, 8, 2.2, 74], [68, 11, 1.0, 68]]);
    playBar([35, 47], [...gCshE, ...gCshE, ...gCshE, ...gCshE], [[68, 0, 8.2, 82], [68, 8, 2.2, 76], [68, 11, 1.0, 70]]);
    playBar([33, 45], [57, 61, 64, 57, 61, 64], [[68, 0, 5.8, 80]], 6);
    playBar([30, 42], [57, 62, 66, 57, 62, 66], [[69, 0, 5.8, 84]], 6);
    playBar([35, 47], [56, 59, 64, 56, 59, 64, 56, 59, 63, 54, 57, 63], [[68, 0, 5.6, 80], [71, 6, 3.0, 82], [69, 9, 2.8, 74]]);
    playBar([40, 52], [56, 59, 64, 56, 59, 64, 56, 59, 64, 56, 59, 64], [[67, 0, 11.4, 78]]);

    // Modulating B section (G minor / E major / B major swell)
    playBar([35, 47], [59, 63, 66, 59, 63, 66, 59, 63, 66, 59, 63, 66], [[71, 0, 5.6, 80], [73, 6, 2.6, 84], [75, 9, 2.8, 86]], 12, 4);
    playBar([40, 52], [59, 64, 67, 59, 64, 67, 59, 64, 68, 59, 64, 68], [[76, 0, 8.2, 92], [75, 9, 2.8, 84]], 12, 8);
    playBar([33, 45], [57, 61, 64, 57, 61, 64, 57, 62, 66, 57, 62, 66], [[73, 0, 5.6, 88], [74, 6, 5.8, 90]], 12, 8);
    playBar([32, 44], [56, 61, 64, 56, 61, 64, 56, 60, 63, 56, 60, 63], [[73, 0, 5.6, 84], [72, 6, 5.8, 82]], 12, 6);

    // Dramatic pedal-point G# build (bars 14-16)
    playBar([32, 44], [56, 61, 64, 56, 61, 64, 54, 60, 63, 54, 60, 63], [[68, 0, 8.0, 88], [66, 9, 2.8, 80]], 12, 6);
    playBar([32, 44], [56, 60, 63, 56, 60, 64, 56, 61, 64, 56, 61, 63], [[68, 0, 5.8, 78], [64, 6, 5.8, 72]], 12, 2);

    // Full Haunting Recapitulation
    playBar([37, 49], [...gCshE, ...gCshE, ...gCshE, ...gCshE], [[68, 8, 2.2, 74], [68, 11, 1.0, 68]]);
    playBar([35, 47], [...gCshE, ...gCshE, ...gCshE, ...gCshE], [[68, 0, 8.2, 84], [68, 8, 2.2, 78], [68, 11, 1.0, 72]]);
    playBar([33, 45], [57, 61, 64, 57, 61, 64], [[68, 0, 5.8, 82]], 6);
    playBar([30, 42], [57, 62, 66, 57, 62, 66], [[69, 0, 5.8, 86]], 6);
    playBar([32, 44], [56, 61, 64, 56, 61, 64, 56, 60, 63, 54, 60, 63], [[68, 0, 5.6, 80], [66, 6, 5.8, 74]]);
    playBar([37, 49], [...gCshE, ...gCshE, ...gCshE, ...gCshE], [[64, 0, 11.5, 72]]);

    // Lingering final C#m coda
    playBar([37, 49], [56, 61, 64, 56, 61, 64, 52, 56, 61, 52, 56, 61], [], 12, -6);
    [25, 37, 49, 56, 61, 64, 68, 73].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.1, 5.2 - i * 0.14, 54 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'moonlight-sonata',
      title: 'Moonlight Sonata (Mvt. I)',
      artist: 'Ludwig van Beethoven',
      hook: 'The saddest opening in piano history… 🌙',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 4. Great Fairy's Fountain — Full Arrangement (~1:25) */
  function buildFairyFountain() {
    const notes = [];
    const bpm = 112;
    const eighth = 60 / bpm / 2;
    const sixteenth = eighth / 2;
    let t = 0.55;

    const bars = [
      { lh: [46, 53, 57, 62, 57, 53], rh: [81, 74, 79, 74, 78, 74, 79, 74, 81, 77, 74, 70], top: 81 },
      { lh: [45, 52, 55, 60, 55, 52], rh: [79, 72, 77, 72, 76, 72, 77, 72, 79, 76, 72, 69], top: 79 },
      { lh: [43, 50, 53, 58, 53, 50], rh: [77, 70, 76, 70, 75, 70, 76, 70, 77, 74, 70, 67], top: 77 },
      { lh: [41, 48, 52, 57, 52, 48], rh: [76, 69, 74, 69, 73, 69, 74, 69, 76, 72, 69, 65], top: 76 }
    ];

    const playCycle = (velBase, withBassRoot = false, withBellOct = false, octShift = 0) => {
      bars.forEach(bar => {
        bar.lh.forEach((p, i) => {
          notes.push(mk(p, t + i * eighth, eighth * 2.2, velBase - 16 + (i === 0 ? 10 : 0), p >= 60 ? 'right' : 'left'));
        });
        if (withBassRoot) notes.push(mk(bar.lh[0] - 12, t, 11 * sixteenth, velBase, 'left'));
        bar.rh.forEach((p, i) => {
          const isMel = i % 2 === 0 && i < 10;
          const v = (isMel ? velBase + (i === 0 ? 10 : 2) : velBase - 20);
          notes.push(mk(Math.min(104, p + octShift), t + i * sixteenth, sixteenth * (isMel ? 2.4 : 1.5), v, 'right'));
        });
        if (withBellOct) notes.push(mk(Math.min(104, bar.top + 12), t, 4.5 * sixteenth, velBase + 12, 'right'));
        t += 12 * sixteenth;
      });
    };

    const playLift = (velBase) => {
      const lift = [
        { lh: [43, 50, 53, 58, 62, 65], rh: [74, 77, 79, 82, 86, 82] },
        { lh: [48, 55, 58, 62, 64, 67], rh: [76, 79, 82, 84, 86, 84] },
        { lh: [41, 48, 53, 57, 60, 65], rh: [77, 81, 84, 86, 84, 81] },
        { lh: [48, 55, 58, 62, 64, 67], rh: [76, 79, 82, 84, 88, 84] }
      ];
      lift.forEach(bar => {
        bar.lh.forEach((p, i) => notes.push(mk(p, t + i * eighth, eighth * 2.4, velBase - 12 + (i === 0 ? 10 : 0), p >= 60 ? 'right' : 'left')));
        bar.rh.forEach((p, i) => notes.push(mk(p, t + i * eighth, eighth * 1.9, velBase + i * 2, 'right')));
        t += 6 * eighth;
      });
    };

    // Full multi-pass magical fountain cycle
    playCycle(66, false, false, 0);
    playCycle(74, true, false, 0);
    playLift(76);
    playCycle(86, true, true, 0);
    playCycle(80, true, false, 12); // sparkling celesta high octave!
    playLift(82);
    playCycle(90, true, true, 0);

    // Grand cascading Fmaj9 fairy harp glissando finale
    [41, 48, 53, 57, 60, 64, 65, 67, 69, 72, 76, 77, 79, 81, 84, 88, 89, 93].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.068, 4.6 - i * 0.1, 60 + Math.round(i * 1.8), p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'fairy-fountain',
      title: "Great Fairy's Fountain",
      artist: 'Koji Kondo (Zelda)',
      hook: 'Instant childhood nostalgia in 1 second ✨',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 5. Für Elise — Full Rondo Form A-A-B-A-C-A-A-Coda (~1:55) */
  function buildFurElise() {
    const notes = [];
    const e = 0.21;
    let t = 0.5;
    const add = (midi, offset, len, vel, hand) => notes.push(mk(midi, t + offset * e, len * e, vel, hand));

    const playA = (ending2 = false, velShift = 0) => {
      add(76, 0, 1.1, 78 + velShift, 'right'); add(75, 1, 1.1, 70 + velShift, 'right');
      add(76, 2, 1.1, 80 + velShift, 'right'); add(75, 3, 1.1, 68 + velShift, 'right');
      add(76, 4, 1.1, 78 + velShift, 'right'); add(71, 5, 1.1, 72 + velShift, 'right');
      add(74, 6, 1.1, 76 + velShift, 'right'); add(72, 7, 1.1, 72 + velShift, 'right');
      add(69, 8, 2.2, 82 + velShift, 'right');
      add(45, 8, 1.3, 60, 'left'); add(52, 9, 1.3, 56, 'left'); add(57, 10, 1.3, 58, 'left');
      add(60, 11, 1.1, 68 + velShift, 'right'); add(64, 12, 1.1, 72 + velShift, 'right');
      add(69, 13, 1.1, 76 + velShift, 'right'); add(71, 14, 2.2, 82 + velShift, 'right');
      add(40, 14, 1.3, 60, 'left'); add(52, 15, 1.3, 56, 'left'); add(56, 16, 1.3, 58, 'left');
      add(64, 17, 1.1, 68 + velShift, 'right');
      if (!ending2) {
        add(68, 18, 1.1, 72 + velShift, 'right'); add(71, 19, 1.1, 76 + velShift, 'right');
        add(72, 20, 2.2, 82 + velShift, 'right');
        add(45, 20, 1.3, 60, 'left'); add(52, 21, 1.3, 56, 'left'); add(57, 22, 1.3, 58, 'left');
        add(64, 23, 1.1, 66 + velShift, 'right');
      } else {
        add(72, 18, 1.1, 76 + velShift, 'right'); add(71, 19, 1.1, 72 + velShift, 'right');
        add(69, 20, 2.6, 86 + velShift, 'right');
        add(45, 20, 1.4, 64, 'left'); add(52, 21, 1.4, 58, 'left'); add(57, 22, 2.4, 60, 'left');
      }
      t += 24 * e;
    };

    const playB = () => {
      const rh = [[71, 0], [72, 1], [74, 2], [76, 3, 2.8], [67, 6], [77, 7], [76, 8], [74, 9, 2.8],
                  [65, 12], [76, 13], [74, 14], [72, 15, 2.8], [64, 18], [74, 19], [72, 20], [71, 21, 2.6]];
      const lh = [[48, 3], [55, 4], [60, 5], [43, 9], [55, 10], [59, 11],
                  [45, 15], [52, 16], [57, 17], [40, 21], [52, 22], [56, 23]];
      rh.forEach(([p, off, l = 1.1]) => add(p, off, l, 78 + (p > 74 ? 8 : 0), 'right'));
      lh.forEach(([p, off]) => add(p, off, 1.4, 60, 'left'));
      t += 24 * e;
    };

    // Dramatic C episode (F major / D minor storm!)
    const playC = () => {
      const chordsLH = [41, 41, 41, 41, 41, 41, 41, 41, 41, 41, 41, 41, 45, 45, 45, 45, 45, 45, 38, 38, 38, 38, 38, 38];
      chordsLH.forEach((b, i) => add(b, i, 0.72, 62 + (i % 6 === 0 ? 12 : 0), 'left'));
      add(65, 0, 2.6, 86, 'right'); add(69, 0, 2.6, 78, 'right');
      add(72, 3, 2.6, 92, 'right'); add(70, 6, 1.2, 84, 'right'); add(69, 7, 1.2, 82, 'right');
      add(67, 8, 2.8, 86, 'right'); add(65, 12, 2.4, 84, 'right'); add(64, 15, 2.4, 82, 'right');
      add(62, 18, 2.6, 86, 'right'); add(65, 21, 2.6, 88, 'right');
      t += 24 * e;
      // Chromatic A-minor arpeggio turnaround into A
      [57, 60, 64, 69, 72, 76, 81, 80, 79, 78, 77, 76, 75, 76, 75, 76].forEach((p, i) => {
        add(p, i * 0.9, 1.1, 74 + Math.round(Math.sin(i / 4) * 10), p >= 60 ? 'right' : 'left');
      });
      t += 16 * e;
    };

    playA(false, 0);
    playA(true, 2);
    playB();
    playA(false, 4);
    playA(true, 6);
    playC();
    playA(false, 6);
    playA(true, 8);
    playB();
    playA(false, 4);
    playA(true, 0);

    // Gentle quiet A minor coda
    add(33, 0, 7.0, 66, 'left'); add(45, 0, 7.0, 68, 'left');
    add(52, 0.2, 6.8, 64, 'left'); add(57, 0.4, 6.6, 68, 'left');
    add(64, 0.6, 6.4, 72, 'right'); add(69, 0.8, 6.2, 76, 'right');

    return {
      id: 'fur-elise',
      title: 'Für Elise',
      artist: 'Ludwig van Beethoven',
      hook: 'Can you name this masterpiece in 1 second?',
      badge: 'Full',
      bpm: 138,
      notes
    };
  }

  /* 6. Clair de Lune — Full Expressive Arrangement (~1:50) */
  function buildClairDeLune() {
    const notes = [];
    let t = 0.7;
    const b = 0.56;

    const chord = (rhList, lhList, dur, vel, arp = 0.045) => {
      lhList.forEach((p, i) => notes.push(mk(p, t + i * arp, dur * b, vel - 14 + i * 2, 'left')));
      rhList.forEach((p, i) => notes.push(mk(p, t + i * arp + 0.015, dur * b, vel + i * 3, 'right')));
      t += dur * b;
    };

    // Section A: Opening Db major chords
    chord([], [53, 56], 2.2, 56);
    chord([77, 80], [53, 56], 1.8, 68, 0.05);
    chord([73, 77], [51, 56], 2.4, 66, 0.05);
    chord([70, 73], [49, 53], 1.6, 60);
    chord([72, 75], [49, 53], 1.6, 62);
    chord([70, 73], [49, 53], 2.2, 58);
    chord([68, 72], [46, 53], 1.6, 56);
    chord([70, 73], [46, 53], 1.5, 60);
    chord([68, 72], [46, 53], 2.6, 54);

    // Repeat A phrase an octave higher with richer bass
    chord([89, 92], [41, 49, 53, 56], 2.0, 72, 0.05);
    chord([85, 89], [39, 46, 51, 56], 2.4, 70, 0.05);
    chord([82, 85], [37, 44, 49, 53], 1.8, 66);
    chord([84, 87], [37, 44, 49, 53], 1.8, 68);
    chord([82, 85], [37, 44, 49, 53], 2.4, 64);
    chord([80, 84], [34, 41, 46, 53], 2.8, 62);

    // Section B: Iconic flowing arpeggiated middle section
    const bars = [
      { lh: [37, 44, 49, 53, 56, 61], rh: [[77, 0], [80, 1.5], [77, 3], [75, 4.5]] },
      { lh: [34, 41, 46, 49, 53, 58], rh: [[73, 0], [77, 1.5], [73, 3], [70, 4.5]] },
      { lh: [42, 49, 54, 58, 61, 66], rh: [[78, 0], [75, 1.5], [73, 3], [70, 4.5]] },
      { lh: [44, 51, 56, 60, 63, 68], rh: [[75, 0], [73, 1.5], [72, 3], [68, 4.5]] },
      { lh: [37, 44, 49, 53, 56, 61], rh: [[80, 0], [85, 1.5], [80, 3], [77, 4.5]] },
      { lh: [39, 46, 51, 54, 58, 63], rh: [[82, 0], [78, 1.5], [75, 3], [73, 4.5]] },
      { lh: [42, 49, 54, 58, 61, 66], rh: [[85, 0], [82, 1.5], [78, 3], [75, 4.5]] },
      { lh: [44, 51, 56, 60, 63, 68], rh: [[80, 0], [78, 1.5], [75, 3], [72, 4.5]] }
    ];
    bars.forEach((bar, bi) => {
      const unit = 0.36;
      const vb = bi >= 4 ? 10 : 0;
      bar.lh.forEach((p, i) => notes.push(mk(p, t + i * unit, unit * 5.2, 50 + vb + i * 3, 'left')));
      bar.rh.forEach(([p, off]) => {
        notes.push(mk(p, t + off * unit, unit * 2.4, 72 + vb + (p > 76 ? 8 : 0), 'right'));
        notes.push(mk(p - 4, t + off * unit + 0.03, unit * 2.2, 58 + vb, 'right'));
      });
      t += unit * 6.4;
    });

    // Section A Reprise: Whispered return
    chord([77, 80], [37, 49, 53, 56], 2.2, 60, 0.06);
    chord([73, 77], [37, 46, 51, 56], 2.4, 58, 0.06);
    chord([70, 73], [37, 44, 49, 53], 2.2, 54, 0.06);
    chord([68, 72], [37, 44, 49, 53], 2.6, 50, 0.06);

    // Final ethereal cadence
    chord([73, 77, 80, 85, 89], [25, 37, 44, 49, 56], 6.4, 58, 0.11);

    return {
      id: 'clair-de-lune',
      title: 'Clair de Lune',
      artist: 'Claude Debussy',
      hook: 'Close your eyes and just listen…',
      badge: 'Full',
      bpm: 64,
      notes
    };
  }

  /* 7. Nocturne Op. 9 No. 2 — Full Lyrical Arrangement (~1:45) */
  function buildNocturne() {
    const notes = [];
    const e = 0.27;
    let t = 0.6;

    const addBar = (lhPatterns, rhNotes, barLen = 12, velShift = 0) => {
      lhPatterns.forEach(([p, off, d, v = 60]) => notes.push(mk(p, t + off * e, d * e, v + velShift, 'left')));
      rhNotes.forEach(([p, off, d, v = 80]) => notes.push(mk(p, t + off * e, d * e, v + velShift, 'right')));
      t += barLen * e;
    };

    const bar1 = (vs = 0) => addBar(
      [[39, 0, 2.8, 66], [51, 1, 1.8, 52], [55, 1, 1.8, 54], [58, 2, 1.5, 50],
       [46, 3, 2.6, 60], [50, 4, 1.8, 52], [55, 4, 1.8, 54], [58, 5, 1.5, 50],
       [48, 6, 2.6, 62], [51, 7, 1.8, 54], [55, 7, 1.8, 54], [58, 8, 1.5, 50],
       [44, 9, 2.6, 60], [51, 10, 1.8, 54], [56, 10, 1.8, 54], [60, 11, 1.5, 50]],
      [[79, 0, 4.8, 90], [77, 5, 1.0, 74], [79, 6, 1.8, 84], [77, 8, 1.0, 72], [75, 9, 2.5, 86], [70, 11, 1.0, 70]],
      12, vs
    );
    const bar2 = (vs = 0) => addBar(
      [[39, 0, 2.8, 66], [51, 1, 1.8, 54], [55, 1, 1.8, 54], [58, 2, 1.5, 50],
       [43, 3, 2.6, 60], [50, 4, 1.8, 52], [55, 4, 1.8, 54], [59, 5, 1.5, 50],
       [48, 6, 2.6, 64], [51, 7, 1.8, 54], [55, 7, 1.8, 54], [60, 8, 1.5, 52],
       [46, 9, 2.6, 62], [50, 10, 1.8, 54], [56, 10, 1.8, 54], [58, 11, 1.5, 52]],
      [[79, 0, 2.8, 88], [84, 3, 2.2, 96], [82, 5, 1.0, 78], [79, 6, 2.0, 86], [77, 8, 1.0, 72], [75, 9, 2.8, 88]],
      12, vs
    );
    const bar3 = (vs = 0) => addBar(
      [[41, 0, 2.8, 64], [53, 1, 1.8, 54], [56, 1, 1.8, 54], [60, 2, 1.5, 50],
       [46, 3, 2.6, 62], [50, 4, 1.8, 54], [56, 4, 1.8, 54], [62, 5, 1.5, 52],
       [39, 6, 5.5, 68], [51, 7, 4.5, 56], [55, 8, 4.0, 58], [58, 9, 3.8, 58]],
      [[82, 0, 2.8, 98], [80, 3, 1.0, 82], [79, 4, 1.0, 78], [77, 5, 1.0, 74], [75, 6, 6.2, 92], [79, 6.08, 6.0, 74]],
      12, vs
    );
    const barB = () => addBar(
      [[46, 0, 2.8, 64], [53, 1, 1.8, 54], [58, 1, 1.8, 54], [62, 2, 1.5, 52],
       [48, 3, 2.8, 66], [55, 4, 1.8, 54], [60, 4, 1.8, 54], [63, 5, 1.5, 52],
       [44, 6, 2.8, 64], [51, 7, 1.8, 54], [56, 7, 1.8, 54], [60, 8, 1.5, 52],
       [46, 9, 2.8, 66], [53, 10, 1.8, 54], [56, 10, 1.8, 54], [62, 11, 1.5, 52]],
      [[82, 0, 2.6, 92], [84, 3, 2.6, 96], [87, 6, 2.4, 100], [86, 9, 1.2, 90], [82, 10.5, 1.4, 84]]
    );

    notes.push(mk(70, t - e, e * 1.2, 72, 'right'));
    bar1(0); bar2(0); bar3(0);
    // Ornamented repeat
    bar1(4); bar2(6);
    // Contrasting B theme
    barB(); bar3(6);
    // Quiet soulful return & Coda
    bar1(-4); bar2(-2);
    // Final lingering Eb chord roll
    [27, 39, 46, 51, 55, 58, 63, 67, 70, 75].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.09, 5.2 - i * 0.14, 60 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'nocturne-eb',
      title: 'Nocturne in E♭, Op. 9 No. 2',
      artist: 'Frédéric Chopin',
      hook: 'Late night Chopin hits different 🌙',
      badge: 'Full',
      bpm: 74,
      notes
    };
  }

  global.MusicfallDemos = [
    buildGoldenHour(),
    buildFourSeasonsWinter(),
    buildMoonlightSonata(),
    buildFairyFountain(),
    buildFurElise(),
    buildClairDeLune(),
    buildNocturne()
  ];
})(window);
