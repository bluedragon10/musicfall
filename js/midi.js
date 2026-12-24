/* Musicfall — Standard MIDI parser/exporter & music theory helpers */
(function (global) {
  'use strict';

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const BLACK_SET = new Set([1, 3, 6, 8, 10]);

  function isBlackKey(midi) {
    return BLACK_SET.has(((midi % 12) + 12) % 12);
  }

  function noteName(midi, includeOctave = true) {
    const n = Math.round(midi);
    const pc = NOTE_NAMES[((n % 12) + 12) % 12];
    if (!includeOctave) return pc;
    return pc + (Math.floor(n / 12) - 1);
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* Krumhansl-Schmuckler key profiles */
  const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  function corr(a, b) {
    const n = a.length;
    let ma = 0, mb = 0;
    for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
    ma /= n; mb /= n;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < n; i++) {
      const xa = a[i] - ma, xb = b[i] - mb;
      num += xa * xb; da += xa * xa; db += xb * xb;
    }
    return da && db ? num / Math.sqrt(da * db) : 0;
  }

  function detectKey(notes) {
    if (!notes || !notes.length) return '—';
    const hist = new Array(12).fill(0);
    for (const n of notes) {
      const pc = ((n.midi % 12) + 12) % 12;
      hist[pc] += Math.max(0.05, n.dur || 0.25) * (0.4 + (n.vel || 80) / 127);
    }
    let bestScore = -Infinity, bestName = 'C maj';
    for (let root = 0; root < 12; root++) {
      const rot = hist.slice(root).concat(hist.slice(0, root));
      const maj = corr(rot, MAJOR_PROFILE);
      if (maj > bestScore) { bestScore = maj; bestName = NOTE_NAMES[root] + ' maj'; }
      const min = corr(rot, MINOR_PROFILE);
      if (min > bestScore) { bestScore = min; bestName = NOTE_NAMES[root] + ' min'; }
    }
    return bestName;
  }

  /* Chord recognition from currently sounding MIDI pitches */
  const CHORD_TEMPLATES = [
    { suffix: '', intervals: [0, 4, 7], weight: 1.0 },
    { suffix: 'm', intervals: [0, 3, 7], weight: 1.0 },
    { suffix: 'dim', intervals: [0, 3, 6], weight: 0.9 },
    { suffix: 'aug', intervals: [0, 4, 8], weight: 0.9 },
    { suffix: 'sus2', intervals: [0, 2, 7], weight: 0.85 },
    { suffix: 'sus4', intervals: [0, 5, 7], weight: 0.85 },
    { suffix: 'maj7', intervals: [0, 4, 7, 11], weight: 1.12 },
    { suffix: '7', intervals: [0, 4, 7, 10], weight: 1.08 },
    { suffix: 'm7', intervals: [0, 3, 7, 10], weight: 1.12 },
    { suffix: 'm7b5', intervals: [0, 3, 6, 10], weight: 1.0 },
    { suffix: 'add9', intervals: [0, 2, 4, 7], weight: 1.05 },
    { suffix: '6', intervals: [0, 4, 7, 9], weight: 0.95 },
    { suffix: 'm6', intervals: [0, 3, 7, 9], weight: 0.95 },
  ];

  function detectChord(activeMidis) {
    if (!activeMidis || activeMidis.length < 2) return '';
    const unique = Array.from(new Set(activeMidis.map(m => ((m % 12) + 12) % 12)));
    const bassPc = ((Math.min(...activeMidis) % 12) + 12) % 12;

    if (unique.length === 2) {
      const diff = (unique[1] - unique[0] + 12) % 12;
      if (diff === 7) return NOTE_NAMES[unique[0]] + '5';
      if (diff === 5) return NOTE_NAMES[unique[1]] + '5';
      return '';
    }

    let best = null, bestScore = 0;
    for (let root = 0; root < 12; root++) {
      const pcs = unique.map(p => (p - root + 12) % 12);
      const pcSet = new Set(pcs);
      for (const tpl of CHORD_TEMPLATES) {
        let matched = 0;
        for (const iv of tpl.intervals) if (pcSet.has(iv)) matched++;
        if (matched < Math.min(3, tpl.intervals.length)) continue;
        const missing = tpl.intervals.length - matched;
        const extra = unique.length - matched;
        let score = (matched / tpl.intervals.length) * tpl.weight - missing * 0.25 - extra * 0.12;
        if (root === bassPc) score += 0.18;
        if (score > bestScore) {
          bestScore = score;
          best = NOTE_NAMES[root] + tpl.suffix;
        }
      }
    }
    return bestScore >= 0.72 ? best : '';
  }

  /* Apply LH/RH split based on midi pitch threshold */
  function assignHands(notes, splitMidi = 60, keepExisting = false) {
    return notes.map(n => {
      if (keepExisting && (n.hand === 'left' || n.hand === 'right')) return n;
      return Object.assign({}, n, { hand: n.midi >= splitMidi ? 'right' : 'left' });
    });
  }

  /* Binary SMF Parser (Format 0 & 1) */
  function parseMidi(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const len = view.byteLength;
    let pos = 0;

    function readStr(n) {
      let s = '';
      for (let i = 0; i < n && pos < len; i++) s += String.fromCharCode(view.getUint8(pos++));
      return s;
    }
    function readU32() { const v = view.getUint32(pos); pos += 4; return v; }
    function readU16() { const v = view.getUint16(pos); pos += 2; return v; }
    function readU8() { return view.getUint8(pos++); }
    function readVLQ() {
      let value = 0, b;
      do {
        if (pos >= len) break;
        b = readU8();
        value = (value << 7) | (b & 0x7f);
      } while (b & 0x80);
      return value;
    }

    if (readStr(4) !== 'MThd') {
      throw new Error('Invalid MIDI file (missing MThd header).');
    }
    const headerLen = readU32();
    const format = readU16();
    const numTracks = readU16();
    const division = readU16();
    if (division & 0x8000) {
      throw new Error('SMPTE time division MIDI files are not supported.');
    }
    const ppq = division || 480;
    pos = 8 + headerLen;

    const tempoChanges = []; // { tick, usPerBeat }
    const rawNotes = [];
    const trackNames = [];

    for (let t = 0; t < numTracks; t++) {
      if (pos + 8 > len) break;
      const chunkId = readStr(4);
      const chunkLen = readU32();
      const chunkEnd = Math.min(len, pos + chunkLen);
      if (chunkId !== 'MTrk') {
        pos = chunkEnd;
        continue;
      }

      let tick = 0;
      let runningStatus = 0;
      let trackName = '';
      const active = new Map(); // key: ch*128+note -> stack of { tick, vel }
      const sustain = new Array(16).fill(false);
      const sustainedNotes = new Map(); // ch -> array of note objects awaiting pedal release

      while (pos < chunkEnd) {
        const delta = readVLQ();
        tick += delta;
        if (pos >= chunkEnd) break;

        let status = view.getUint8(pos);
        if (status & 0x80) {
          pos++;
          if (status < 0xf0) runningStatus = status;
        } else {
          status = runningStatus;
        }

        if (status === 0xff) {
          const metaType = readU8();
          const mLen = readVLQ();
          if (metaType === 0x51 && mLen === 3 && pos + 3 <= chunkEnd) {
            const us = (view.getUint8(pos) << 16) | (view.getUint8(pos + 1) << 8) | view.getUint8(pos + 2);
            tempoChanges.push({ tick, usPerBeat: us });
          } else if (metaType === 0x03 && mLen > 0) {
            let name = '';
            for (let i = 0; i < mLen && pos + i < chunkEnd; i++) {
              name += String.fromCharCode(view.getUint8(pos + i));
            }
            trackName = name.trim();
          }
          pos = Math.min(chunkEnd, pos + mLen);
        } else if (status === 0xf0 || status === 0xf7) {
          const sLen = readVLQ();
          pos = Math.min(chunkEnd, pos + sLen);
        } else {
          const type = status & 0xf0;
          const ch = status & 0x0f;
          if (type === 0x90 || type === 0x80) {
            const note = readU8();
            const vel = readU8();
            const key = ch * 128 + note;
            if (type === 0x90 && vel > 0) {
              if (!active.has(key)) active.set(key, []);
              active.get(key).push({ tick, vel, ch, note, track: t, trackName });
            } else {
              const stack = active.get(key);
              if (stack && stack.length) {
                const start = stack.shift();
                if (sustain[ch]) {
                  if (!sustainedNotes.has(ch)) sustainedNotes.set(ch, []);
                  sustainedNotes.get(ch).push({ start, endTick: tick });
                } else {
                  rawNotes.push({
                    startTick: start.tick,
                    endTick: Math.max(start.tick + 1, tick),
                    midi: start.note,
                    vel: start.vel,
                    track: start.track,
                    channel: ch,
                    trackName
                  });
                }
              }
            }
          } else if (type === 0xb0) {
            const cc = readU8();
            const val = readU8();
            if (cc === 64) {
              const on = val >= 64;
              if (sustain[ch] && !on) {
                const list = sustainedNotes.get(ch) || [];
                for (const item of list) {
                  rawNotes.push({
                    startTick: item.start.tick,
                    endTick: Math.max(item.start.tick + 1, tick),
                    midi: item.start.note,
                    vel: item.start.vel,
                    track: item.start.track,
                    channel: ch,
                    trackName: item.start.trackName
                  });
                }
                sustainedNotes.set(ch, []);
              }
              sustain[ch] = on;
            }
          } else if (type === 0xc0 || type === 0xd0) {
            readU8();
          } else if (type === 0xa0 || type === 0xe0) {
            readU8(); readU8();
          }
        }
      }

      // Flush remaining sustained/active notes
      for (const list of sustainedNotes.values()) {
        for (const item of list) {
          rawNotes.push({
            startTick: item.start.tick,
            endTick: Math.max(item.start.tick + 1, item.endTick),
            midi: item.start.note,
            vel: item.start.vel,
            track: item.start.track,
            channel: item.start.ch,
            trackName: item.start.trackName
          });
        }
      }
      if (trackName) trackNames.push({ track: t, name: trackName });
      pos = chunkEnd;
    }

    // Build tempo map
    tempoChanges.sort((a, b) => a.tick - b.tick);
    const segments = [];
    let curTick = 0, curSec = 0, curUs = 500000;
    for (const tc of tempoChanges) {
      if (tc.tick > curTick) {
        curSec += ((tc.tick - curTick) / ppq) * (curUs / 1e6);
        curTick = tc.tick;
      }
      curUs = tc.usPerBeat;
      segments.push({ tick: curTick, sec: curSec, usPerBeat: curUs });
    }
    if (!segments.length || segments[0].tick > 0) {
      segments.unshift({ tick: 0, sec: 0, usPerBeat: 500000 });
    }

    function tickToSec(tick) {
      let seg = segments[0];
      for (let i = 1; i < segments.length; i++) {
        if (segments[i].tick <= tick) seg = segments[i];
        else break;
      }
      return seg.sec + ((tick - seg.tick) / ppq) * (seg.usPerBeat / 1e6);
    }

    // Skip percussion channel 9
    const filtered = rawNotes.filter(n => n.channel !== 9 && n.midi >= 21 && n.midi <= 108);

    // Heuristic: determine if MIDI already has clear 2-hand tracks
    const trackSet = new Set(filtered.map(n => n.track));
    const trackAvgs = new Map();
    if (trackSet.size >= 2) {
      for (const tr of trackSet) {
        const subset = filtered.filter(n => n.track === tr);
        const avg = subset.reduce((s, n) => s + n.midi, 0) / subset.length;
        trackAvgs.set(tr, avg);
      }
    }
    const sortedTracks = Array.from(trackAvgs.entries()).sort((a, b) => b[1] - a[1]);
    const useTwoTrackHands = sortedTracks.length === 2 && (sortedTracks[0][1] - sortedTracks[1][1] >= 5);

    const notes = filtered.map(n => {
      const start = tickToSec(n.startTick);
      const end = tickToSec(n.endTick);
      const dur = Math.max(0.05, Math.min(8, end - start));
      let hand = n.midi >= 60 ? 'right' : 'left';
      if (useTwoTrackHands) {
        hand = n.track === sortedTracks[0][0] ? 'right' : 'left';
      } else if (/left|bass|lh/i.test(n.trackName || '')) {
        hand = 'left';
      } else if (/right|melody|rh|treble/i.test(n.trackName || '')) {
        hand = 'right';
      }
      return {
        midi: n.midi,
        time: start,
        dur,
        vel: Math.max(20, Math.min(127, n.vel)),
        hand
      };
    }).sort((a, b) => a.time - b.time || a.midi - b.midi);

    const avgUs = segments[0].usPerBeat || 500000;
    const bpm = Math.round(60e6 / avgUs);
    const duration = notes.length ? Math.max(...notes.map(n => n.time + n.dur)) : 0;

    return {
      format,
      ppq,
      bpm,
      duration,
      key: detectKey(notes),
      notes,
      title: (trackNames[0] && trackNames[0].name) || ''
    };
  }

  /* Export arrangement to Format 1 Standard MIDI (.mid) */
  function writeVLQ(value) {
    let buffer = value & 0x7f;
    const bytes = [];
    while ((value >>= 7) > 0) {
      buffer <<= 8;
      buffer |= ((value & 0x7f) | 0x80);
    }
    while (true) {
      bytes.push(buffer & 0xff);
      if (buffer & 0x80) buffer >>= 8;
      else break;
    }
    return bytes;
  }

  function strBytes(s) {
    const arr = [];
    for (let i = 0; i < s.length; i++) arr.push(s.charCodeAt(i) & 0x7f);
    return arr;
  }

  function u32Bytes(n) { return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]; }
  function u16Bytes(n) { return [(n >>> 8) & 0xff, n & 0xff]; }

  function buildTrack(events) {
    events.sort((a, b) => a.tick - b.tick || a.order - b.order);
    let bytes = [];
    let lastTick = 0;
    for (const ev of events) {
      const delta = Math.max(0, Math.round(ev.tick - lastTick));
      lastTick = ev.tick;
      bytes.push(...writeVLQ(delta), ...ev.data);
    }
    bytes.push(0x00, 0xff, 0x2f, 0x00); // End of track
    return [...strBytes('MTrk'), ...u32Bytes(bytes.length), ...bytes];
  }

  function exportMidi(arrangement) {
    const ppq = 480;
    const bpm = Math.max(40, Math.min(240, arrangement.bpm || 120));
    const usPerBeat = Math.round(60e6 / bpm);
    const secToTick = s => Math.max(0, Math.round(s * (bpm / 60) * ppq));
    const transpose = arrangement.transpose || 0;

    // Meta track
    const metaEvents = [
      { tick: 0, order: 0, data: [0xff, 0x51, 0x03, (usPerBeat >> 16) & 0xff, (usPerBeat >> 8) & 0xff, usPerBeat & 0xff] }
    ];
    if (arrangement.title) {
      const tb = strBytes(arrangement.title);
      metaEvents.push({ tick: 0, order: 1, data: [0xff, 0x03, ...writeVLQ(tb.length), ...tb] });
    }

    const rhEvents = [{ tick: 0, order: 0, data: [0xff, 0x03, 10, ...strBytes('Right Hand')] }];
    const lhEvents = [{ tick: 0, order: 0, data: [0xff, 0x03, 9, ...strBytes('Left Hand')] }];

    for (const n of arrangement.notes) {
      const pitch = Math.max(21, Math.min(108, Math.round(n.midi + transpose)));
      const vel = Math.max(15, Math.min(127, Math.round(n.vel || 85)));
      const start = secToTick(n.time);
      const end = Math.max(start + 12, secToTick(n.time + n.dur));
      const target = n.hand === 'left' ? lhEvents : rhEvents;
      const ch = n.hand === 'left' ? 1 : 0;
      target.push({ tick: start, order: 2, data: [0x90 | ch, pitch, vel] });
      target.push({ tick: end, order: 1, data: [0x80 | ch, pitch, 0] });
    }

    const header = [
      ...strBytes('MThd'),
      ...u32Bytes(6),
      ...u16Bytes(1), // format 1
      ...u16Bytes(3), // meta + RH + LH
      ...u16Bytes(ppq)
    ];

    const out = [
      ...header,
      ...buildTrack(metaEvents),
      ...buildTrack(rhEvents),
      ...buildTrack(lhEvents)
    ];
    return new Uint8Array(out);
  }

  global.MusicfallMidi = {
    NOTE_NAMES,
    isBlackKey,
    noteName,
    midiToFreq,
    detectKey,
    detectChord,
    assignHands,
    parseMidi,
    exportMidi
  };
})(window);
