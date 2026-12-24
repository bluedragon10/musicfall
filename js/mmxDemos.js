/* Musicfall — Original SNES-Style Rock-Piano Tributes Inspired by Mega Man X */
(function (global) {
  'use strict';

  function mk(midi, time, dur, vel, hand) {
    return { midi, time: +time.toFixed(4), dur: +dur.toFixed(4), vel, hand };
  }

  /* Driving rock-piano engine: tight 8th/16th bass + heroic riff + soaring octave chorus */
  function buildRockTrack({ bpm, bassProg, riffBars, chorusBars, bridgeBars, finalChord, id, title, hook, badge }) {
    const step = 60 / bpm / 4; // 16th note
    const barDur = step * 16;
    const notes = [];
    let t = 0.5;

    const playBassGallop = (root, barT, vel = 76, drive = 'gallop') => {
      if (drive === 'oct') {
        for (let i = 0; i < 8; i++) {
          const p = i % 2 === 0 ? root : root + 12;
          notes.push(mk(p, barT + i * step * 2, step * 1.6, vel + (i % 4 === 0 ? 8 : 0), 'left'));
        }
      } else if (drive === 'fast') {
        for (let i = 0; i < 16; i++) {
          const p = i % 4 === 2 ? root + 12 : root;
          notes.push(mk(p, barT + i * step, step * 0.78, vel - 4 + (i % 4 === 0 ? 12 : 0), 'left'));
        }
      } else {
        // Classic 16-bit gallop: root (8th) - root+oct (16th) - root (16th)
        for (let q = 0; q < 4; q++) {
          const qt = barT + q * step * 4;
          notes.push(mk(root, qt, step * 1.5, vel + 6, 'left'));
          notes.push(mk(root + 12, qt + step * 2, step * 0.85, vel - 2, 'left'));
          notes.push(mk(root, qt + step * 3, step * 0.85, vel, 'left'));
        }
      }
    };

    const playRiff = (bars, bassRoots, drive = 'gallop', velBase = 84, octDouble = false) => {
      bars.forEach((bar, bi) => {
        const root = bassRoots[bi % bassRoots.length];
        playBassGallop(root, t, velBase - 12, drive);
        bar.forEach(([p, s, len = 2, v = velBase]) => {
          notes.push(mk(p, t + s * step, len * step * 0.9, v, 'right'));
          if (octDouble && p + 12 <= 103) {
            notes.push(mk(p + 12, t + s * step, len * step * 0.9, Math.min(116, v + 6), 'right'));
          }
        });
        t += barDur;
      });
    };

    // 1. Punchy intro stabs (4 bars)
    for (let i = 0; i < 4; i++) {
      const root = bassProg[i % bassProg.length];
      playBassGallop(root, t, 74 + i * 3, 'oct');
      notes.push(mk(root + 19, t, step * 3, 76 + i * 4, 'right'));
      notes.push(mk(root + 24, t, step * 3, 82 + i * 4, 'right'));
      notes.push(mk(root + 24, t + step * 6, step * 2, 78 + i * 4, 'right'));
      notes.push(mk(root + 27, t + step * 10, step * 2, 82 + i * 4, 'right'));
      notes.push(mk(root + 24, t + step * 14, step * 2, 84 + i * 4, 'right'));
      t += barDur;
    }

    // 2. Main A-section riff (x2)
    playRiff(riffBars, bassProg, 'gallop', 84, false);
    playRiff(riffBars, bassProg, 'oct', 88, false);

    // 3. Soaring Chorus (x1)
    playRiff(chorusBars, bassProg, 'oct', 92, true);

    // 4. Driving Bridge / Solo
    playRiff(bridgeBars, bassProg.slice().reverse(), 'fast', 86, false);

    // 5. Blistering Final Octave Chorus!
    playRiff(chorusBars, bassProg, 'fast', 96, true);

    // 6. Heroic final power chord ring
    finalChord.forEach((p, i) => {
      notes.push(mk(p, t + i * 0.035, 3.8 - i * 0.06, 92 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id,
      category: 'mmx',
      title,
      artist: 'SNES Tribute (Original)',
      hook,
      badge,
      bpm,
      notes
    };
  }

  /* 1. Highway Zero (Intro Stage Tribute) — E minor, 152 BPM */
  const highwayZero = buildRockTrack({
    id: 'mmx-highway-zero',
    title: 'Highway Zero (Tribute)',
    hook: 'Charging the X-Buster on piano ⚡',
    badge: 'Intro',
    bpm: 152,
    bassProg: [40, 36, 38, 40], // E - C - D - E
    riffBars: [
      [[76, 0, 2, 90], [74, 2, 2, 84], [76, 4, 2, 92], [79, 6, 2, 96], [76, 8, 4, 92], [71, 12, 2, 82], [74, 14, 2, 86]],
      [[72, 0, 3, 88], [74, 4, 2, 86], [76, 6, 2, 92], [79, 8, 3, 96], [76, 12, 4, 88]],
      [[74, 0, 2, 88], [76, 2, 2, 90], [78, 4, 4, 94], [79, 8, 2, 96], [78, 10, 2, 90], [74, 12, 4, 88]],
      [[76, 0, 4, 94], [79, 4, 2, 96], [83, 6, 4, 102], [81, 10, 2, 94], [79, 12, 2, 92], [78, 14, 2, 88]]
    ],
    chorusBars: [
      [[83, 0, 4, 100], [81, 4, 2, 94], [79, 6, 2, 92], [76, 8, 4, 94], [79, 12, 4, 96]],
      [[84, 0, 4, 102], [83, 4, 2, 96], [79, 6, 2, 92], [76, 8, 4, 92], [72, 12, 4, 88]],
      [[81, 0, 4, 98], [78, 4, 2, 92], [74, 6, 2, 90], [78, 8, 4, 96], [81, 12, 4, 98]],
      [[83, 0, 6, 104], [81, 6, 2, 94], [79, 8, 4, 96], [76, 12, 4, 94]]
    ],
    bridgeBars: [
      [[76, 0, 1], [79, 1, 1], [83, 2, 1], [88, 3, 1], [83, 4, 1], [79, 5, 1], [76, 6, 1], [79, 7, 1],
       [74, 8, 1], [78, 9, 1], [81, 10, 1], [86, 11, 1], [81, 12, 1], [78, 13, 1], [74, 14, 1], [78, 15, 1]],
      [[72, 0, 1], [76, 1, 1], [79, 2, 1], [84, 3, 1], [79, 4, 1], [76, 5, 1], [72, 6, 1], [76, 7, 1],
       [71, 8, 1], [74, 9, 1], [78, 10, 1], [83, 11, 1], [78, 12, 1], [74, 13, 1], [71, 14, 1], [74, 15, 1]]
    ],
    finalChord: [28, 40, 47, 52, 55, 59, 64, 71, 76]
  });

  /* 2. Frost Mountain (Ice Stage Tribute) — C minor, 144 BPM */
  const frostMountain = buildRockTrack({
    id: 'mmx-frost-mountain',
    title: 'Frost Mountain (Tribute)',
    hook: '16-bit ice stage nostalgia ❄️⚡',
    badge: 'Ice',
    bpm: 144,
    bassProg: [36, 44, 41, 43], // C - Ab - F - G
    riffBars: [
      [[79, 0, 2, 88], [75, 2, 2, 82], [72, 4, 2, 80], [79, 6, 2, 90], [82, 8, 4, 94], [79, 12, 4, 88]],
      [[80, 0, 2, 90], [75, 2, 2, 84], [72, 4, 2, 82], [80, 6, 2, 92], [84, 8, 4, 96], [80, 12, 4, 90]],
      [[77, 0, 2, 88], [72, 2, 2, 82], [68, 4, 2, 80], [77, 6, 2, 90], [80, 8, 4, 94], [77, 12, 4, 88]],
      [[79, 0, 3, 92], [77, 4, 2, 88], [75, 6, 2, 86], [74, 8, 4, 92], [71, 12, 4, 86]]
    ],
    chorusBars: [
      [[84, 0, 4, 100], [82, 4, 2, 94], [79, 6, 2, 90], [75, 8, 4, 92], [79, 12, 4, 94]],
      [[80, 0, 4, 96], [84, 4, 2, 98], [87, 6, 2, 102], [84, 8, 4, 98], [80, 12, 4, 92]],
      [[82, 0, 4, 98], [80, 4, 2, 94], [77, 6, 2, 90], [74, 8, 4, 92], [79, 12, 4, 96]],
      [[79, 0, 6, 100], [82, 6, 2, 96], [84, 8, 8, 102]]
    ],
    bridgeBars: [
      [[84, 0, 1], [79, 1, 1], [75, 2, 1], [72, 3, 1], [84, 4, 1], [79, 5, 1], [75, 6, 1], [72, 7, 1],
       [86, 8, 1], [80, 9, 1], [77, 10, 1], [74, 11, 1], [86, 12, 1], [80, 13, 1], [77, 14, 1], [74, 15, 1]],
      [[87, 0, 1], [84, 1, 1], [79, 2, 1], [75, 3, 1], [86, 4, 1], [82, 5, 1], [79, 6, 1], [74, 7, 1],
       [84, 8, 1], [80, 9, 1], [77, 10, 1], [72, 11, 1], [83, 12, 1], [79, 13, 1], [74, 14, 1], [71, 15, 1]]
    ],
    finalChord: [24, 36, 43, 48, 51, 55, 60, 67, 72]
  });

  /* 3. Volt Factory (Electric Stage Tribute) — D minor, 156 BPM */
  const voltFactory = buildRockTrack({
    id: 'mmx-volt-factory',
    title: 'Volt Factory (Tribute)',
    hook: 'High-voltage SNES boss riff ⚡🔥',
    badge: 'Volt',
    bpm: 156,
    bassProg: [38, 34, 36, 33], // D - Bb - C - A
    riffBars: [
      [[74, 0, 2, 92], [77, 2, 1, 86], [76, 3, 1, 84], [74, 4, 2, 90], [69, 6, 2, 84], [74, 8, 2, 92], [81, 10, 3, 98], [79, 14, 2, 90]],
      [[77, 0, 2, 92], [74, 2, 2, 86], [70, 4, 2, 84], [74, 6, 2, 88], [77, 8, 4, 94], [76, 12, 4, 90]],
      [[72, 0, 2, 88], [76, 2, 2, 90], [79, 4, 2, 94], [76, 6, 2, 88], [81, 8, 4, 98], [79, 12, 4, 92]],
      [[76, 0, 3, 92], [74, 4, 2, 88], [73, 6, 2, 88], [76, 8, 4, 94], [81, 12, 4, 98]]
    ],
    chorusBars: [
      [[86, 0, 3, 102], [84, 4, 2, 96], [81, 6, 2, 94], [77, 8, 4, 96], [81, 12, 4, 98]],
      [[82, 0, 3, 98], [81, 4, 2, 94], [77, 6, 2, 92], [74, 8, 4, 94], [77, 12, 4, 96]],
      [[84, 0, 3, 100], [81, 4, 2, 96], [79, 6, 2, 94], [76, 8, 4, 94], [79, 12, 4, 96]],
      [[81, 0, 6, 102], [79, 6, 2, 94], [76, 8, 4, 96], [73, 12, 4, 92]]
    ],
    bridgeBars: [
      [[74, 0, 1], [77, 1, 1], [81, 2, 1], [86, 3, 1], [85, 4, 1], [84, 5, 1], [81, 6, 1], [79, 7, 1],
       [77, 8, 1], [76, 9, 1], [74, 10, 1], [76, 11, 1], [77, 12, 1], [79, 13, 1], [81, 14, 1], [84, 15, 1]],
      [[86, 0, 1], [81, 1, 1], [77, 2, 1], [81, 3, 1], [84, 4, 1], [79, 5, 1], [76, 6, 1], [79, 7, 1],
       [82, 8, 1], [77, 9, 1], [74, 10, 1], [77, 11, 1], [81, 12, 1], [76, 13, 1], [73, 14, 1], [76, 15, 1]]
    ],
    finalChord: [26, 38, 45, 50, 53, 57, 62, 69, 74]
  });

  /* 4. Sky Storm (Air Stage Tribute) — A minor, 148 BPM */
  const skyStorm = buildRockTrack({
    id: 'mmx-sky-storm',
    title: 'Sky Storm (Tribute)',
    hook: 'Soaring through the clouds on piano 🦅',
    badge: 'Sky',
    bpm: 148,
    bassProg: [33, 41, 36, 31], // A - F - C - G
    riffBars: [
      [[81, 0, 3, 92], [79, 4, 2, 88], [76, 6, 2, 86], [72, 8, 3, 86], [76, 12, 4, 92]],
      [[77, 0, 3, 90], [76, 4, 2, 86], [72, 6, 2, 84], [69, 8, 3, 84], [72, 12, 4, 90]],
      [[79, 0, 3, 92], [76, 4, 2, 88], [72, 6, 2, 86], [76, 8, 4, 92], [84, 12, 4, 98]],
      [[83, 0, 4, 96], [81, 4, 2, 92], [79, 6, 2, 90], [74, 8, 8, 92]]
    ],
    chorusBars: [
      [[88, 0, 4, 102], [84, 4, 2, 96], [81, 6, 2, 94], [76, 8, 4, 94], [81, 12, 4, 98]],
      [[89, 0, 4, 104], [88, 4, 2, 98], [84, 6, 2, 96], [81, 8, 4, 96], [77, 12, 4, 92]],
      [[86, 0, 4, 100], [84, 4, 2, 96], [79, 6, 2, 94], [76, 8, 4, 94], [79, 12, 4, 96]],
      [[83, 0, 6, 102], [79, 6, 2, 94], [83, 8, 4, 100], [81, 12, 4, 96]]
    ],
    bridgeBars: [
      [[69, 0, 1], [72, 1, 1], [76, 2, 1], [81, 3, 1], [76, 4, 1], [72, 5, 1], [76, 6, 1], [81, 7, 1],
       [65, 8, 1], [69, 9, 1], [72, 10, 1], [77, 11, 1], [72, 12, 1], [69, 13, 1], [72, 14, 1], [77, 15, 1]],
      [[72, 0, 1], [76, 1, 1], [79, 2, 1], [84, 3, 1], [79, 4, 1], [76, 5, 1], [79, 6, 1], [84, 7, 1],
       [71, 8, 1], [74, 9, 1], [79, 10, 1], [83, 11, 1], [79, 12, 1], [74, 13, 1], [79, 14, 1], [83, 15, 1]]
    ],
    finalChord: [21, 33, 40, 45, 48, 52, 57, 64, 69]
  });

  /* 5. Volcano Core (Boss Battle Tribute) — F# minor, 164 BPM */
  const volcanoCore = buildRockTrack({
    id: 'mmx-volcano-core',
    title: 'Volcano Core (Boss Tribute)',
    hook: 'WARNING! Maverick boss energy 🔥🚨',
    badge: 'Boss',
    bpm: 164,
    bassProg: [42, 42, 38, 40], // F# - F# - D - E
    riffBars: [
      [[78, 0, 1, 94], [78, 2, 1, 90], [81, 4, 2, 98], [78, 6, 1, 90], [76, 8, 2, 94], [73, 10, 2, 90], [76, 12, 4, 96]],
      [[78, 0, 1, 94], [81, 2, 1, 96], [85, 4, 2, 102], [83, 6, 2, 98], [81, 8, 4, 96], [78, 12, 4, 92]],
      [[81, 0, 2, 96], [78, 2, 2, 92], [74, 4, 2, 90], [78, 6, 2, 94], [83, 8, 4, 100], [81, 12, 4, 96]],
      [[80, 0, 3, 96], [76, 4, 2, 92], [73, 6, 2, 90], [80, 8, 4, 98], [83, 12, 4, 102]]
    ],
    chorusBars: [
      [[85, 0, 3, 104], [83, 4, 2, 98], [81, 6, 2, 96], [78, 8, 4, 98], [81, 12, 4, 100]],
      [[86, 0, 3, 106], [85, 4, 2, 100], [81, 6, 2, 96], [78, 8, 4, 96], [81, 12, 4, 98]],
      [[83, 0, 3, 102], [81, 4, 2, 98], [78, 6, 2, 94], [74, 8, 4, 96], [78, 12, 4, 98]],
      [[85, 0, 4, 106], [83, 4, 4, 102], [80, 8, 4, 100], [78, 12, 4, 98]]
    ],
    bridgeBars: [
      [[78, 0, 1], [81, 1, 1], [85, 2, 1], [81, 3, 1], [78, 4, 1], [81, 5, 1], [85, 6, 1], [88, 7, 1],
       [86, 8, 1], [81, 9, 1], [78, 10, 1], [74, 11, 1], [78, 12, 1], [81, 13, 1], [85, 14, 1], [86, 15, 1]],
      [[88, 0, 1], [83, 1, 1], [80, 2, 1], [76, 3, 1], [80, 4, 1], [83, 5, 1], [88, 6, 1], [83, 7, 1],
       [85, 8, 1], [81, 9, 1], [78, 10, 1], [73, 11, 1], [78, 12, 1], [81, 13, 1], [85, 14, 1], [88, 15, 1]]
    ],
    finalChord: [30, 42, 49, 54, 57, 61, 66, 73, 78]
  });

  /* 6. Maverick Select (Menu Groove Tribute) — G minor, 136 BPM */
  const maverickSelect = buildRockTrack({
    id: 'mmx-maverick-select',
    title: 'Maverick Select (Tribute)',
    hook: 'Pick your stage & press start 🎮',
    badge: 'Menu',
    bpm: 136,
    bassProg: [43, 39, 41, 43], // G - Eb - F - G
    riffBars: [
      [[79, 0, 2, 88], [79, 4, 2, 86], [82, 6, 2, 92], [81, 8, 2, 88], [79, 10, 2, 86], [74, 12, 4, 88]],
      [[75, 0, 2, 86], [79, 4, 2, 88], [82, 6, 2, 92], [79, 8, 4, 90], [75, 12, 4, 86]],
      [[77, 0, 2, 88], [81, 4, 2, 92], [84, 6, 2, 96], [81, 8, 4, 92], [77, 12, 4, 88]],
      [[79, 0, 3, 94], [77, 4, 2, 88], [74, 6, 2, 86], [79, 8, 8, 94]]
    ],
    chorusBars: [
      [[86, 0, 3, 100], [82, 4, 2, 94], [79, 6, 2, 92], [74, 8, 4, 92], [79, 12, 4, 96]],
      [[87, 0, 3, 102], [82, 4, 2, 96], [79, 6, 2, 92], [75, 8, 4, 92], [79, 12, 4, 96]],
      [[84, 0, 3, 98], [81, 4, 2, 94], [77, 6, 2, 92], [74, 8, 4, 90], [77, 12, 4, 94]],
      [[86, 0, 6, 102], [82, 6, 2, 96], [79, 8, 8, 98]]
    ],
    bridgeBars: [
      [[79, 0, 2], [74, 2, 2], [79, 4, 2], [82, 6, 2], [81, 8, 2], [77, 10, 2], [74, 12, 2], [77, 14, 2]],
      [[75, 0, 2], [79, 2, 2], [82, 4, 2], [87, 6, 2], [86, 8, 2], [82, 10, 2], [79, 12, 2], [74, 14, 2]]
    ],
    finalChord: [31, 43, 50, 55, 58, 62, 67, 74, 79]
  });

  global.MusicfallMmxDemos = [
    highwayZero,
    frostMountain,
    voltFactory,
    skyStorm,
    volcanoCore,
    maverickSelect
  ];
})(window);
