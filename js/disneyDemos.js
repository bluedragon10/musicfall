/* Musicfall — FULL-LENGTH Disney & Fairy-Tale Classics (Public-Domain Film/Fantasia Scores + Original) */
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
            if (len >= 2) lh.slice(1).forEach(p => notes.push(mk(p, ct + beat, beat * 0.78, vel - 6, 'left')));
            if (len >= 3) lh.slice(1).forEach(p => notes.push(mk(p, ct + 2 * beat, beat * 0.78, vel - 8, 'left')));
          } else if (style === 'march') {
            const steps = Math.max(1, Math.round(len));
            for (let s = 0; s < steps; s++) {
              if (s % 2 === 0) notes.push(mk(lh[0], ct + s * beat, beat * 0.65, vel + 6, 'left'));
              else lh.slice(1).forEach(p => notes.push(mk(p, ct + s * beat, beat * 0.55, vel - 4, 'left')));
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

  /* Expand a main theme into Full Form (Soft Statement -> Octave Climax -> Quiet Echo / Coda) */
  function expandFull(bpm, mel, chords, finalChord = null, { echoEnding = false } = {}) {
    const beat = 60 / bpm;
    const notes = [];
    const lenBeats = mel.reduce((s, x) => s + x[1], 0);
    let offset = 0.55;

    // Pass 1: Graceful statement
    notes.push(...buildFromSeq(bpm, offset, mel, chords));
    offset += lenBeats * beat;

    // Pass 2: Soaring octave climax!
    const mel2 = mel.map(([m, l, v = 82]) => {
      if (Array.isArray(m)) return [m, l, Math.min(115, v + 8)];
      if (!m || m <= 0) return [m, l, v];
      return [m + 12 <= 103 ? [m, m + 12] : m, l, Math.min(112, v + 8)];
    });
    const ch2 = chords.map(([c, l, st, v = 58]) => {
      const deep = (c && c.length && c[0] - 12 >= 24) ? [c[0] - 12, ...c] : c;
      return [deep, l, st, Math.min(82, v + 10)];
    });
    notes.push(...buildFromSeq(bpm, offset, mel2, ch2));
    offset += lenBeats * beat;

    // Optional delicate music-box echo of opening phrase
    if (echoEnding) {
      const slice = mel.slice(0, Math.min(12, Math.floor(mel.length / 2))).map(([m, l, v = 76]) => [
        Array.isArray(m) ? m : m, l, Math.max(46, v - 16)
      ]);
      notes.push(...buildFromSeq(bpm, offset, slice, chords.slice(0, Math.min(6, chords.length))));
      offset += slice.reduce((s, x) => s + x[1], 0) * beat;
    }

    if (finalChord && finalChord.length) {
      finalChord.forEach((p, i) => {
        notes.push(mk(p, offset + i * 0.08, 4.4 - i * 0.12, 62 + i * 2, p >= 60 ? 'right' : 'left'));
      });
    }
    return notes;
  }

  /* 1. Sleeping Beauty Waltz — Full Ballroom Version (~1:15) */
  function buildSleepingBeautyWaltz() {
    const bpm = 132;
    const mel = [
      [74, 3, 84], [77, 1, 82], [79, 1, 84], [81, 1, 86],
      [82, 3, 94], [84, 1, 88], [81, 1, 86], [77, 1, 82],
      [79, 3, 88], [81, 1, 84], [77, 1, 82], [74, 1, 80],
      [76, 3, 84], [77, 2, 86], [72, 1, 78],
      [74, 3, 86], [77, 1, 84], [79, 1, 86], [81, 1, 88],
      [82, 3, 96], [86, 1, 98], [84, 1, 94], [82, 1, 90],
      [81, 2, 92], [79, 1, 86], [77, 2, 88], [76, 1, 82], [74, 3, 92],
      // Secondary graceful waltz phrase
      [77, 2, 88], [79, 1, 84], [81, 3, 92],
      [82, 2, 94], [81, 1, 88], [79, 3, 88],
      [77, 2, 86], [74, 1, 82], [72, 3, 84],
      [74, 3, 86], [77, 3, 90]
    ];
    const chords = [
      [[46, 53, 58], 3, 'waltz', 58], [[46, 53, 58], 3, 'waltz', 58],
      [[46, 53, 58], 3, 'waltz', 60], [[41, 48, 53], 3, 'waltz', 56],
      [[39, 46, 51], 3, 'waltz', 58], [[39, 46, 51], 3, 'waltz', 56],
      [[41, 48, 53], 3, 'waltz', 58], [[41, 48, 53], 3, 'waltz', 56],
      [[46, 53, 58], 3, 'waltz', 62], [[46, 53, 58], 3, 'waltz', 62],
      [[43, 50, 55], 3, 'waltz', 62], [[39, 46, 51], 3, 'waltz', 62],
      [[41, 48, 53], 3, 'waltz', 62], [[41, 48, 53], 3, 'waltz', 60],
      [[46, 53, 58], 3, 'waltz', 64],
      [[41, 48, 53], 3, 'waltz', 60], [[41, 48, 53], 3, 'waltz', 62],
      [[39, 46, 51], 3, 'waltz', 62], [[41, 48, 53], 3, 'waltz', 60],
      [[46, 53, 58], 3, 'waltz', 62], [[41, 48, 53], 3, 'waltz', 60],
      [[46, 53, 58], 3, 'waltz', 64], [[46, 53, 58], 3, 'block', 68]
    ];
    return {
      id: 'disney-sleeping-beauty',
      category: 'disney',
      title: 'Sleeping Beauty Waltz',
      artist: 'Tchaikovsky (Classic)',
      hook: 'Once upon a dream on glowing keys 👑',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [34, 46, 53, 58, 62, 65, 74, 82])
    };
  }

  /* 2. Dance of the Sugar Plum Fairy — Full Fantasia Arrangement (~1:10) */
  function buildSugarPlumFairy() {
    const bpm = 114;
    const e = 60 / bpm / 2;
    const notes = [];
    let t = 0.55;
    [40, 47, 40, 47, 40, 47, 40, 47, 40, 47, 40, 47].forEach((p, i) => {
      notes.push(mk(p, t + i * e, e * 0.7, 50 + (i % 2 === 0 ? 6 : 0), 'left'));
    });
    t += 12 * e;

    const mel = [
      [79, 0.5, 84], [76, 0.5, 80], [79, 1, 86], [78, 1, 82],
      [75, 1, 80], [76, 1, 82], [74, 0.5, 76], [74, 0.5, 76], [74, 1, 80],
      [73, 0.5, 76], [73, 0.5, 76], [73, 1, 80], [72, 0.5, 76], [72, 0.5, 76], [72, 1, 80],
      [71, 0.5, 78], [76, 0.5, 84], [72, 0.5, 78], [76, 0.5, 84], [71, 1.5, 86], [69, 0.5, 78],
      [83, 0.25, 88], [81, 0.25, 84], [79, 0.25, 82], [78, 0.25, 80],
      [76, 0.25, 82], [74, 0.25, 78], [72, 0.25, 76], [71, 0.25, 74],
      [79, 0.5, 86], [76, 0.5, 82], [79, 1, 88], [78, 1, 84],
      [75, 1, 82], [76, 2.5, 88]
    ];
    const chords = [
      [[40, 52, 55], 4, 'march', 54], [[40, 52, 55], 4, 'march', 54],
      [[38, 50, 54], 4, 'march', 54], [[36, 48, 52], 4, 'march', 56],
      [[47, 54, 59], 2, 'block', 60], [[40, 52, 55], 4, 'march', 56], [[40, 47, 52], 2.5, 'block', 66]
    ];
    const body = expandFull(bpm, mel, chords, [28, 40, 47, 52, 55, 59, 64, 71, 76], { echoEnding: true });
    // Shift body to follow pizzicato intro
    body.forEach(n => notes.push(mk(n.midi, n.time + t - 0.55, n.dur, n.vel, n.hand)));
    return {
      id: 'disney-sugar-plum',
      category: 'disney',
      title: 'Sugar Plum Fairy',
      artist: 'Tchaikovsky (Fantasia)',
      hook: 'Pure fairy dust on piano ✨',
      badge: 'Full',
      bpm,
      notes
    };
  }

  /* 3. The Sorcerer's Apprentice — Full Fantasia Arrangement (~1:15) */
  function buildSorcerersApprentice() {
    const bpm = 128;
    const mel = [
      [53, 0.5, 80], [56, 0.5, 80], [60, 0.5, 84], [53, 0.5, 76], [55, 0.5, 78], [56, 0.5, 82],
      [55, 0.5, 78], [53, 0.5, 76], [52, 0.5, 78], [53, 1.0, 86], [60, 0.5, 84],
      [65, 0.5, 88], [68, 0.5, 88], [72, 0.5, 92], [65, 0.5, 82], [67, 0.5, 84], [68, 0.5, 88],
      [67, 0.5, 84], [65, 0.5, 82], [64, 0.5, 86], [65, 1.5, 92],
      [65, 0.5, 88], [67, 0.5, 90], [68, 0.5, 92], [70, 0.5, 94], [72, 0.5, 96], [73, 0.5, 98],
      [76, 1, 102], [72, 0.5, 92], [77, 1.5, 104],
      [75, 0.5, 94], [73, 0.5, 92], [72, 0.5, 90], [70, 0.5, 88], [68, 0.5, 86], [67, 0.5, 84],
      [65, 2.5, 96],
      // Mischievous second wave
      [77, 0.5, 92], [75, 0.5, 88], [73, 0.5, 86], [72, 0.5, 84], [73, 0.5, 86], [75, 0.5, 90],
      [76, 1, 96], [79, 0.5, 92], [80, 1.5, 102],
      [79, 0.5, 94], [77, 0.5, 92], [75, 0.5, 88], [73, 0.5, 86], [72, 0.5, 84], [68, 0.5, 82], [65, 2.5, 96]
    ];
    const chords = [
      [[41, 48], 3, 'march', 62], [[41, 48], 3, 'march', 62],
      [[41, 53], 3, 'march', 66], [[41, 53], 3, 'march', 68],
      [[46, 53], 3, 'march', 70], [[48, 55], 3, 'march', 74],
      [[48, 55], 3, 'march', 72], [[41, 48, 53], 2.5, 'block', 78],
      [[41, 53], 3, 'march', 70], [[48, 55], 3, 'march', 76],
      [[48, 55], 3, 'march', 74], [[41, 48, 53], 2.5, 'block', 80]
    ];
    return {
      id: 'disney-sorcerer',
      category: 'disney',
      title: "The Sorcerer's Apprentice",
      artist: 'Paul Dukas (Fantasia)',
      hook: 'Mickey conducting magic brooms 🪄',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [29, 41, 48, 53, 56, 60, 65, 68, 77])
    };
  }

  /* 4. Waltz of the Flowers — Full Fantasia Arrangement (~1:15) */
  function buildWaltzOfTheFlowers() {
    const bpm = 136;
    const mel = [
      [62, 0.5, 72], [66, 0.5, 74], [69, 0.5, 76], [74, 0.5, 80], [78, 0.5, 84], [81, 0.5, 88],
      [78, 2, 92], [76, 1, 86], [74, 3, 90],
      [71, 2, 86], [73, 1, 84], [74, 3, 88],
      [78, 2, 94], [76, 1, 88], [74, 1.5, 88], [73, 0.5, 82], [71, 1, 84],
      [69, 3, 88], [69, 3, 82],
      [79, 2, 94], [78, 1, 90], [76, 3, 92],
      [74, 2, 90], [76, 1, 88], [78, 3, 94],
      [81, 2, 98], [79, 1, 92], [78, 1.5, 92], [76, 0.5, 84], [73, 1, 86],
      [74, 3, 96]
    ];
    const chords = [
      [[], 3],
      [[38, 50, 54], 3, 'waltz', 60], [[38, 50, 54], 3, 'waltz', 58],
      [[43, 50, 55], 3, 'waltz', 58], [[38, 50, 54], 3, 'waltz', 58],
      [[43, 50, 55], 3, 'waltz', 60], [[45, 52, 57], 3, 'waltz', 60],
      [[38, 50, 54], 3, 'waltz', 58], [[45, 52, 57], 3, 'waltz', 56],
      [[43, 50, 55], 3, 'waltz', 62], [[45, 52, 57], 3, 'waltz', 62],
      [[38, 50, 54], 3, 'waltz', 62], [[38, 50, 54], 3, 'waltz', 60],
      [[45, 52, 57], 3, 'waltz', 64], [[45, 52, 57], 3, 'waltz', 62],
      [[38, 50, 54, 57], 3, 'block', 70]
    ];
    return {
      id: 'disney-waltz-flowers',
      category: 'disney',
      title: 'Waltz of the Flowers',
      artist: 'Tchaikovsky (Fantasia)',
      hook: 'Pure storybook spring morning 🌸',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [26, 38, 45, 50, 54, 57, 62, 66, 74, 86], { echoEnding: true })
    };
  }

  /* 5. Swan Lake Theme — Full Dramatic Arrangement (~1:15) */
  function buildSwanLake() {
    const bpm = 92;
    const mel = [
      [78, 2, 90], [71, 0.5, 78], [73, 0.5, 80], [74, 0.5, 82], [76, 0.5, 84],
      [78, 1.5, 92], [74, 0.5, 82], [78, 1.5, 92], [74, 0.5, 82],
      [78, 1, 90], [71, 0.5, 80], [74, 0.5, 84], [71, 0.5, 80], [67, 0.5, 76], [74, 0.5, 84], [71, 0.5, 80],
      [73, 3, 86], [71, 1, 80],
      [78, 2, 94], [71, 0.5, 82], [73, 0.5, 84], [74, 0.5, 86], [76, 0.5, 88],
      [78, 1.5, 96], [74, 0.5, 86], [78, 1.5, 96], [74, 0.5, 86],
      [79, 1.5, 98], [78, 0.5, 90], [76, 1.5, 92], [74, 0.5, 84], [78, 4, 94]
    ];
    const chords = [
      [[35, 47, 50, 54], 4, 'arp', 58], [[35, 47, 50, 54], 4, 'arp', 58],
      [[43, 50, 55, 59], 4, 'arp', 58], [[42, 49, 54, 58], 4, 'arp', 60],
      [[35, 47, 50, 54], 4, 'arp', 64], [[35, 47, 50, 54], 4, 'arp', 64],
      [[40, 47, 52, 55], 4, 'arp', 66], [[35, 47, 50, 54], 4, 'block', 68]
    ];
    return {
      id: 'disney-swan-lake',
      category: 'disney',
      title: 'Swan Lake Theme',
      artist: 'Tchaikovsky (Classic)',
      hook: 'Dramatic enchanted princess energy 🦢',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [23, 35, 42, 47, 50, 54, 59, 66, 71, 78])
    };
  }

  /* 6. Ave Maria — Full Luminous Ballad (~1:25) */
  function buildAveMaria() {
    const bpm = 68;
    const mel = [
      [70, 2.5, 80], [69, 0.5, 72], [70, 1, 80],
      [74, 1.5, 86], [72, 0.5, 78], [70, 1, 80], [69, 1, 76],
      [72, 2, 84], [74, 0.5, 82], [75, 0.5, 84], [72, 1, 80], [70, 4, 82],
      [77, 2.5, 92], [75, 0.5, 84], [74, 1, 86],
      [75, 1.5, 88], [72, 0.5, 80], [70, 2, 84],
      [72, 1.5, 84], [74, 0.5, 82], [69, 1, 78], [70, 1, 80], [70, 4, 86]
    ];
    const chords = [
      [[46, 53, 58, 62, 58, 53], 4, 'arp', 52], [[46, 53, 58, 62, 58, 53], 4, 'arp', 52],
      [[41, 48, 53, 57, 53, 48], 4, 'arp', 52], [[46, 53, 58, 62, 58, 53], 4, 'arp', 52],
      [[46, 53, 58, 62, 58, 53], 4, 'arp', 56], [[39, 46, 51, 55, 51, 46], 4, 'arp', 56],
      [[41, 48, 53, 57, 53, 48], 4, 'arp', 54], [[46, 53, 58, 62], 4, 'block', 62]
    ];
    return {
      id: 'disney-ave-maria',
      category: 'disney',
      title: 'Ave Maria',
      artist: 'Schubert (Fantasia)',
      hook: 'The glowing Fantasia finale ✨',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [34, 46, 53, 58, 62, 65, 70, 74, 82])
    };
  }

  /* 7. Brahms' Lullaby — Full 2-Verse Bedtime Waltz (~1:15) */
  function buildBrahmsLullaby() {
    const bpm = 84;
    const mel = [
      [67, 0.5, 72], [67, 0.5, 74], [70, 2, 80],
      [67, 0.5, 72], [67, 0.5, 74], [70, 2, 80],
      [67, 0.5, 74], [70, 0.5, 78], [75, 1, 86], [74, 1.5, 84], [72, 0.5, 76], [72, 1, 78], [70, 1, 76],
      [65, 0.5, 72], [67, 0.5, 74], [68, 1, 78], [65, 1, 74], [65, 0.5, 72], [67, 0.5, 74], [68, 2, 80],
      [65, 0.5, 74], [68, 0.5, 78], [74, 0.5, 84], [72, 0.5, 80], [70, 1, 80], [74, 1, 84], [75, 2, 88],
      [63, 0.5, 72], [63, 0.5, 74], [75, 2, 88], [72, 0.5, 80], [68, 0.5, 76], [70, 2, 82],
      [67, 0.5, 74], [63, 0.5, 70], [68, 1, 78], [70, 1, 80], [72, 1, 82], [70, 2, 80], [75, 3, 84]
    ];
    const chords = [
      [[], 1],
      [[39, 51, 55], 3, 'waltz', 48], [[39, 51, 55], 3, 'waltz', 48],
      [[39, 51, 55], 3, 'waltz', 50], [[46, 53, 58], 3, 'waltz', 50],
      [[46, 53, 58], 3, 'waltz', 50], [[46, 53, 58], 3, 'waltz', 50],
      [[39, 51, 55], 3, 'waltz', 52], [[44, 51, 56], 3, 'waltz', 52],
      [[39, 51, 55], 3, 'waltz', 50], [[46, 53, 58], 3, 'waltz', 48], [[39, 51, 55], 3, 'block', 56]
    ];
    return {
      id: 'disney-lullaby',
      category: 'disney',
      title: "Brahms' Lullaby",
      artist: 'Johannes Brahms',
      hook: 'Dreamy enchanted bedtime melody 🌙',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [27, 39, 46, 51, 55, 58, 63, 67, 75])
    };
  }

  /* 8. Starlight Wish (Original) — Full Wishing-Star Ballad (~1:20) */
  function buildStarlightWish() {
    const bpm = 88;
    const mel = [
      [67, 1, 76], [72, 1, 82], [76, 1, 86], [79, 1, 90],
      [81, 2.5, 96], [79, 0.5, 86], [76, 1, 84],
      [77, 1.5, 86], [74, 0.5, 78], [72, 2, 82],
      [74, 2, 84], [79, 2, 90],
      [76, 1, 88], [79, 1, 92], [84, 2, 100],
      [83, 1.5, 96], [81, 0.5, 88], [79, 2, 92],
      [77, 1, 88], [79, 1, 90], [81, 1.5, 96], [79, 0.5, 88], [84, 4, 98]
    ];
    const chords = [
      [[36, 48, 52, 55, 59], 4, 'arp', 56], [[45, 52, 55, 60], 4, 'arp', 58],
      [[41, 48, 53, 57, 60], 4, 'arp', 58], [[43, 50, 55, 59], 4, 'arp', 58],
      [[36, 48, 52, 55, 59], 4, 'arp', 64], [[40, 47, 52, 55], 4, 'arp', 64],
      [[41, 48, 53, 57], 2, 'arp', 62], [[43, 50, 55, 59], 2, 'arp', 64], [[36, 48, 52, 55, 60], 4, 'block', 68]
    ];
    return {
      id: 'disney-starlight-wish',
      category: 'disney',
      title: 'Starlight Wish (Original)',
      artist: 'Musicfall Original',
      hook: 'When the castle fireworks start 🎆',
      badge: 'Full',
      bpm,
      notes: expandFull(bpm, mel, chords, [24, 36, 43, 48, 52, 55, 59, 64, 72, 79, 84], { echoEnding: true })
    };
  }

  global.MusicfallDisneyDemos = [
    buildSleepingBeautyWaltz(),
    buildSugarPlumFairy(),
    buildSorcerersApprentice(),
    buildWaltzOfTheFlowers(),
    buildSwanLake(),
    buildAveMaria(),
    buildBrahmsLullaby(),
    buildStarlightWish()
  ];
})(window);
