/* Musicfall — Video Games Piano Library (Public-Domain Game Classics + Original Tributes) */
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
        m.forEach((p, idx) => notes.push(mk(p, t + idx * 0.008, len * beat * 0.92, Math.min(115, vel + idx * 2), 'right')));
      } else if (m !== null && m > 0) {
        notes.push(mk(m, t, len * beat * 0.92, vel, 'right'));
      }
      t += len * beat;
    }
    if (chords) {
      let ct = offsetSec;
      for (const [lh, len, style = 'arp', vel = 58] of chords) {
        if (lh && lh.length) {
          if (style === 'block') {
            lh.forEach((p, i) => notes.push(mk(p, ct + i * 0.008, len * beat * 0.9, vel, 'left')));
          } else if (style === 'bounce') {
            const steps = Math.max(1, Math.round(len));
            for (let s = 0; s < steps; s++) {
              if (s % 2 === 0) notes.push(mk(lh[0], ct + s * beat, beat * 0.72, vel + 8, 'left'));
              else lh.slice(1).forEach(p => notes.push(mk(p, ct + s * beat, beat * 0.62, vel - 4, 'left')));
            }
          } else if (style === 'pump') {
            const steps = Math.max(1, Math.round(len * 2));
            for (let s = 0; s < steps; s++) {
              const p = s % 2 === 0 ? lh[0] : (lh[1] || lh[0] + 12);
              notes.push(mk(p, ct + s * beat * 0.5, beat * 0.42, vel + (s % 2 === 0 ? 8 : -2), 'left'));
            }
          } else {
            const step = Math.min(beat * 0.5, (len * beat) / Math.max(lh.length, 2));
            lh.forEach((p, i) => notes.push(mk(p, ct + i * step, Math.max(beat * 0.85, len * beat - i * step), vel + (i === 0 ? 6 : -4), 'left')));
          }
        }
        ct += len * beat;
      }
    }
    return notes;
  }

  /* 1. Korobeiniki (Tetris Theme) — Traditional Russian 1861, Public Domain (A minor) */
  function buildKorobeiniki() {
    const bpm = 144;
    const partA = [
      [76,1,88],[71,0.5,80],[72,0.5,82],[74,1,88],[72,0.5,82],[71,0.5,80],
      [69,1,88],[69,0.5,80],[72,0.5,84],[76,1,92],[74,0.5,86],[72,0.5,82],
      [71,1.5,88],[72,0.5,84],[74,1,90],[76,1,94],
      [72,1,86],[69,1,84],[69,2,88],
      // Part A2
      [74,1.5,90],[77,0.5,90],[81,1,96],[79,0.5,90],[77,0.5,88],
      [76,1.5,92],[72,0.5,84],[76,1,94],[74,0.5,88],[72,0.5,84],
      [71,1,86],[71,0.5,80],[72,0.5,84],[74,1,90],[76,1,94],
      [72,1,86],[69,1,84],[69,2,88]
    ];
    const chA = [
      [[40,52,56],4,'bounce',62], [[45,52,57],4,'bounce',62],
      [[40,52,56],4,'bounce',62], [[45,52,57],4,'bounce',62],
      [[38,50,53],4,'bounce',64], [[45,52,57],4,'bounce',62],
      [[40,52,56],4,'bounce',64], [[45,52,57],4,'block',68]
    ];
    const partB = [
      [76,2,86],[72,2,82],[74,2,84],[71,2,80],
      [72,2,84],[69,2,80],[68,2,82],[71,2,84],
      [76,2,90],[72,2,86],[74,2,88],[71,2,84],
      [72,1,88],[76,1,92],[81,2,96],[80,4,94]
    ];
    const chB = [
      [[45,52,57],4,'arp',56], [[40,52,56],4,'arp',56],
      [[45,52,57],4,'arp',56], [[40,52,56],4,'arp',58],
      [[45,52,57],4,'arp',58], [[40,52,56],4,'arp',58],
      [[45,52,57],4,'arp',60], [[40,52,56],4,'block',68]
    ];
    const beat = 60 / bpm;
    let notes = [];
    let t = 0.5;
    notes.push(...buildFromSeq(bpm, t, partA, chA)); t += 32 * beat;
    notes.push(...buildFromSeq(bpm, t, partB, chB)); t += 32 * beat;
    // Level-Up Octave Finale!
    const partAOct = partA.map(([m, l, v]) => [[m, m + 12], l, Math.min(115, v + 8)]);
    const chAFast = chA.map(([c, l, , v]) => [c, l, 'pump', v + 6]);
    notes.push(...buildFromSeq(bpm, t, partAOct, chAFast)); t += 32 * beat;
    [33, 45, 52, 57, 60, 64, 69, 76, 81].forEach((p, i) => {
      notes.push(mk(p, t + i * 0.04, 3.2 - i * 0.08, 86 + i * 2, p >= 60 ? 'right' : 'left'));
    });

    return {
      id: 'game-korobeiniki',
      category: 'games',
      title: 'Korobeiniki (Tetris Theme)',
      artist: 'Traditional (1861, PD)',
      hook: 'Level 9 speed-run on piano 🧱⚡',
      badge: 'Tetris',
      bpm,
      notes
    };
  }

  /* 2. In the Hall of the Mountain King — Edvard Grieg, 1875, Public Domain (B minor) */
  function buildMountainKing() {
    const bpm = 122;
    const melBase = [
      [59,0.5,64],[61,0.5,64],[62,0.5,66],[64,0.5,66],[66,0.5,68],[62,0.5,66],[66,1,72],
      [65,0.5,68],[61,0.5,66],[65,1,72],[64,0.5,68],[60,0.5,66],[64,1,72],
      [59,0.5,64],[61,0.5,64],[62,0.5,66],[64,0.5,66],[66,0.5,68],[62,0.5,66],[66,0.5,72],[71,0.5,76],
      [69,0.5,74],[66,0.5,70],[62,0.5,68],[66,0.5,72],[69,2,78]
    ];
    const chBase = [
      [[35,42],4,'bounce',48], [[34,41],2,'bounce',48], [[33,40],2,'bounce',48],
      [[35,42],4,'bounce',50], [[38,45],4,'bounce',52]
    ];
    const beat = 60 / bpm;
    let notes = [];
    let t = 0.5;
    // Pass 1: Sneaky low piano
    notes.push(...buildFromSeq(bpm, t, melBase, chBase)); t += 16 * beat;
    // Pass 2: Up an octave, louder
    notes.push(...buildFromSeq(bpm, t, melBase.map(([m,l,v]) => [m+12,l,v+12]), chBase.map(([c,l,s,v]) => [c,l,s,v+12]))); t += 16 * beat;
    // Pass 3: Thunderous octaves!
    notes.push(...buildFromSeq(bpm, t, melBase.map(([m,l,v]) => [[m+12,m+24],l,Math.min(115,v+26)]), chBase.map(([c,l,,v]) => [c,l,'pump',v+22]))); t += 16 * beat;
    // Wild finale chord slams
    [[35,47,54,59,66,71], [30,42,49,54,61,66], [35,47,54,59,66,71,83]].forEach((ch, idx) => {
      ch.forEach(p => notes.push(mk(p, t + idx * beat * 1.2, beat * 1.1, 108, p >= 60 ? 'right' : 'left')));
    });

    return {
      id: 'game-mountain-king',
      category: 'games',
      title: 'Hall of the Mountain King',
      artist: 'Edvard Grieg (1875, PD)',
      hook: 'From sneaky stealth to total chaos 🏰',
      badge: 'Classic',
      bpm,
      notes
    };
  }

  /* 3. Calm Village — Original Cozy RPG Town Tribute (G major) */
  function buildCalmVillage() {
    const bpm = 92;
    const mel = [
      [71,1,74],[74,1,78],[79,1.5,84],[78,0.5,78],[76,2,80],
      [74,1,76],[71,1,74],[72,1.5,78],[74,0.5,74],[71,2,76],
      [69,1,74],[72,1,78],[76,1.5,82],[74,0.5,76],[71,2,78],
      [72,1,76],[69,1,72],[67,2,76],[74,2,80],
      // Bright second phrase
      [79,1.5,86],[78,0.5,80],[76,1,82],[74,1,78],[79,2,86],
      [81,1.5,88],[79,0.5,82],[76,1,84],[74,3,84],
      [76,1,82],[74,1,78],[72,1,76],[71,1,74],[69,2,78],
      [67,4,82]
    ];
    const ch = [
      [[43,50,55,59],4,'arp',50], [[40,47,52,55],4,'arp',50],
      [[48,55,60,64],4,'arp',50], [[43,50,55,59],4,'arp',50],
      [[45,52,57,60],4,'arp',50], [[43,50,55,59],4,'arp',50],
      [[48,55,60,64],4,'arp',50], [[38,45,50,54],4,'arp',50],
      [[43,50,55,59],4,'arp',54], [[48,55,60,64],4,'arp',54],
      [[45,52,57,60],4,'arp',54], [[38,45,50,54],4,'arp',52],
      [[40,47,52,55],4,'arp',52], [[48,55,60,64],4,'arp',50],
      [[43,50,55,59],4,'block',58]
    ];
    const beat = 60 / bpm;
    let notes = [];
    notes.push(...buildFromSeq(bpm, 0.6, mel, ch));
    const offset = 0.6 + mel.reduce((s, x) => s + x[1], 0) * beat;
    notes.push(...buildFromSeq(bpm, offset, mel.map(([m,l,v]) => [[m,m+12],l,v+4]), ch.map(([c,l,s,v]) => [c,l,s,v+6])));

    return {
      id: 'game-calm-village',
      category: 'games',
      title: 'Calm Village (RPG Tribute)',
      artist: 'Game Tribute (Original)',
      hook: 'Cozy save-point town vibes 🏡✨',
      badge: 'RPG',
      bpm,
      notes
    };
  }

  /* 4. Final Boss Tower — Original JRPG Boss Tribute (C minor) */
  function buildFinalBossTower() {
    const bpm = 158;
    const mel = [
      [72,0.5,94],[75,0.5,90],[79,1,98],[78,0.5,90],[79,0.5,94],[84,1,104],
      [83,1,98],[79,1,94],[75,1,90],[79,1,96],
      [80,0.5,96],[79,0.5,92],[75,1,92],[72,0.5,88],[75,0.5,92],[80,1,100],
      [79,1.5,98],[77,0.5,92],[74,2,96],
      [84,0.5,102],[83,0.5,98],[80,1,98],[79,0.5,94],[80,0.5,98],[87,1,108],
      [86,1,102],[84,1,100],[83,1,98],[79,1,94],
      [84,1,102],[80,1,98],[79,1,96],[74,1,94],[72,4,104]
    ];
    const ch = [
      [[36,48],4,'pump',68], [[36,48],4,'pump',70],
      [[44,56],4,'pump',72], [[43,55],4,'pump',74],
      [[41,53],4,'pump',76], [[43,55],4,'pump',78],
      [[44,56],2,'pump',76], [[43,55],2,'pump',76], [[36,48,55],4,'block',86]
    ];
    const beat = 60 / bpm;
    let notes = [];
    let t = 0.5;
    notes.push(...buildFromSeq(bpm, t, mel, ch)); t += 32 * beat;
    notes.push(...buildFromSeq(bpm, t, mel.map(([m,l,v]) => [[m,m+12],l,Math.min(115,v+6)]), ch.map(([c,l,s,v]) => [c,l,s,v+8])));

    return {
      id: 'game-boss-tower',
      category: 'games',
      title: 'Final Boss Tower (Tribute)',
      artist: 'Game Tribute (Original)',
      hook: 'Phase 2 just started on piano ⚔️🔥',
      badge: 'Boss',
      bpm,
      notes
    };
  }

  /* 5. Starway Drift — Original Arcade Kart Tribute (F major) */
  function buildStarwayDrift() {
    const bpm = 138;
    const mel = [
      [77,1,90],[79,0.5,84],[81,0.5,88],[84,1,96],[81,0.5,88],[79,0.5,84],
      [77,1,90],[74,1,84],[72,2,88],
      [79,1,92],[81,0.5,88],[82,0.5,90],[86,1,98],[82,0.5,90],[81,0.5,88],
      [79,1,92],[76,1,86],[72,2,88],
      [81,1,94],[84,1,98],[86,1,100],[89,1,104],
      [88,1,98],[86,0.5,94],[84,0.5,92],[81,2,94],
      [82,1,96],[81,0.5,90],[79,0.5,88],[76,1,88],[79,1,92],[77,4,98]
    ];
    const ch = [
      [[41,53,57],4,'bounce',62], [[46,53,58],4,'bounce',62],
      [[48,55,58],4,'bounce',64], [[41,53,57],4,'bounce',62],
      [[41,53,57],4,'bounce',66], [[46,53,58],4,'bounce',66],
      [[48,55,58],4,'bounce',68], [[41,53,57,60],4,'block',76]
    ];
    const beat = 60 / bpm;
    let notes = [];
    let t = 0.5;
    notes.push(...buildFromSeq(bpm, t, mel, ch)); t += 32 * beat;
    notes.push(...buildFromSeq(bpm, t, mel.map(([m,l,v]) => [[m,m+12],l,Math.min(115,v+6)]), ch.map(([c,l,,v]) => [c,l,'pump',v+6])));

    return {
      id: 'game-starway-drift',
      category: 'games',
      title: 'Starway Drift (Kart Tribute)',
      artist: 'Game Tribute (Original)',
      hook: 'Rainbow-road final lap energy 🌈🏎️',
      badge: 'Arcade',
      bpm,
      notes
    };
  }

  /* 6. Pixel Dawn — Original Indie Felt Piano Tribute (D major) */
  function buildPixelDawn() {
    const bpm = 84;
    const mel = [
      [74,1.5,76],[78,0.5,72],[81,2,82],
      [79,1.5,78],[76,0.5,72],[74,2,76],
      [71,1.5,74],[74,0.5,70],[78,2,80],
      [76,2,76],[73,2,72],
      [74,1.5,78],[81,0.5,78],[83,2,86],
      [81,1.5,82],[78,0.5,76],[76,2,78],
      [74,1,78],[76,1,80],[78,1.5,84],[76,0.5,76],[74,4,82]
    ];
    const ch = [
      [[38,45,50,54],4,'arp',48], [[43,50,55,59],4,'arp',48],
      [[47,54,59,62],4,'arp',48], [[45,52,57,61],4,'arp',48],
      [[38,45,50,54],4,'arp',52], [[43,50,55,59],4,'arp',52],
      [[45,52,57,61],4,'arp',50], [[38,45,50,54],4,'block',58]
    ];
    const beat = 60 / bpm;
    let notes = [];
    let t = 0.6;
    notes.push(...buildFromSeq(bpm, t, mel, ch)); t += 32 * beat;
    notes.push(...buildFromSeq(bpm, t, mel.map(([m,l,v]) => [[m,m+12],l,v+4]), ch.map(([c,l,s,v]) => [c,l,s,v+6])));

    return {
      id: 'game-pixel-dawn',
      category: 'games',
      title: 'Pixel Dawn (Indie Tribute)',
      artist: 'Game Tribute (Original)',
      hook: 'Sunrise over a peaceful world 🌅',
      badge: 'Indie',
      bpm,
      notes
    };
  }

  global.MusicfallGameDemos = [
    buildKorobeiniki(),
    buildMountainKing(),
    buildCalmVillage(),
    buildFinalBossTower(),
    buildStarwayDrift(),
    buildPixelDawn()
  ];
})(window);
