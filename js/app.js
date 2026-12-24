/* Musicfall — Main Studio Application Controller */
(function () {
  'use strict';

  const Midi = window.MusicfallMidi;
  const Synth = window.MusicfallSynth;
  const Renderer = new window.MusicfallRenderer(document.getElementById('visualizerCanvas'));
  const ClassicDemos = window.MusicfallDemos || [];
  const ChristmasDemos = window.MusicfallChristmasDemos || [];
  const DisneyDemos = window.MusicfallDisneyDemos || [];
  const MmxDemos = window.MusicfallMmxDemos || [];
  const TouhouDemos = window.MusicfallTouhouDemos || [];
  const AnimeDemos = window.MusicfallAnimeDemos || [];
  const GameDemos = window.MusicfallGameDemos || [];
  const { transcribeAudioBuffer, LiveTranscriber } = window.MusicfallTranscriber;

  const $ = id => document.getElementById(id);

  /* ---------- Studio State ---------- */
  const state = {
    // Arrangement
    demoId: null,
    demoCategory: 'classics',
    title: '',
    artist: '',
    hookText: '',
    bpm: 94,
    key: 'E maj',
    rawNotes: [],    // full unmodified arrangement
    notes: [],       // filtered by density
    duration: 20,
    transpose: 0,
    splitMidi: 60,
    density: 100,

    // Playback
    playing: false,
    currentTime: 0.9, // slight offset on first load so falling notes are immediately visible
    speed: 1.0,
    loopA: null,
    loopB: null,
    handMode: 'both',
    muteHidden: false,
    waitMode: false,
    waitingFor: new Set(),
    metronome: false,
    lastBeatIdx: -1,

    // Visual Style
    aspect: 'reel',
    theme: 'midnight-gold',
    noteStyle: 'glass',
    glow: 0.85,
    particles: 0.9,
    lookahead: 3.2,
    keyHeightRatio: 0.22,
    showSheet: false,
    showBarLabels: true,
    showKeyLabels: true,
    showChordBadge: true,
    showTitleOverlay: true,
    autoRange: true,
    showBeams: true,
    showBeatGrid: true,

    // Live input
    userKeys: new Set(),
    liveCapturing: false,
    liveTime: 0,
    liveNotes: [],
    pianoFilter: true,
    pianoStrictness: 0.72
  };

  let triggeredIdx = 0;
  let lastYtTitle = '';
  let lastFrame = performance.now();
  let mediaRecorder = null;
  let recordedChunks = [];
  let recStart = 0;
  let recTimerId = null;
  let liveTrans = null;
  let activeMouseMidi = null;
  let pointerDown = false;

  const STORAGE_KEY = 'musicfall_prefs_v1';

  /* ---------- Preferences ---------- */
  function loadPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const allowed = ['aspect', 'theme', 'noteStyle', 'glow', 'particles', 'lookahead', 'keyHeightRatio',
        'showSheet', 'showBarLabels', 'showKeyLabels', 'showChordBadge', 'showTitleOverlay',
        'autoRange', 'showBeams', 'showBeatGrid', 'pianoFilter', 'pianoStrictness'];
      allowed.forEach(k => { if (saved[k] !== undefined) state[k] = saved[k]; });
      if (saved.voice) Synth.setVoice(saved.voice);
      if (typeof saved.volume === 'number') Synth.setVolume(saved.volume);
      if (typeof saved.reverb === 'number') Synth.setReverb(saved.reverb);
    } catch {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        aspect: state.aspect,
        theme: state.theme,
        noteStyle: state.noteStyle,
        glow: state.glow,
        particles: state.particles,
        lookahead: state.lookahead,
        keyHeightRatio: state.keyHeightRatio,
        showSheet: state.showSheet,
        showBarLabels: state.showBarLabels,
        showKeyLabels: state.showKeyLabels,
        showChordBadge: state.showChordBadge,
        showTitleOverlay: state.showTitleOverlay,
        autoRange: state.autoRange,
        showBeams: state.showBeams,
        showBeatGrid: state.showBeatGrid,
        pianoFilter: state.pianoFilter,
        pianoStrictness: state.pianoStrictness,
        voice: Synth.voice,
        volume: Synth.volume,
        reverb: Synth.reverb
      }));
    } catch {}
  }

  /* ---------- Toast Notifications ---------- */
  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    $('toastStack').appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    return m + ':' + String(s % 60).padStart(2, '0');
  }

  /* ---------- Arrangement Loading ---------- */
  function applyDensity() {
    if (state.density >= 100) {
      state.notes = state.rawNotes.slice();
      return;
    }
    const keepRatio = state.density / 100;
    // Keep higher-velocity notes & melody tops when simplifying
    const bucketed = new Map();
    for (const n of state.rawNotes) {
      const bk = Math.round(n.time * 8);
      if (!bucketed.has(bk)) bucketed.set(bk, []);
      bucketed.get(bk).push(n);
    }
    const out = [];
    for (const group of bucketed.values()) {
      group.sort((a, b) => (b.midi * 0.4 + b.vel) - (a.midi * 0.4 + a.vel));
      const keep = Math.max(1, Math.round(group.length * keepRatio));
      for (let i = 0; i < keep; i++) out.push(group[i]);
    }
    out.sort((a, b) => a.time - b.time || a.midi - b.midi);
    state.notes = out;
  }

  function loadArrangement(arr, previewOffset = 0.0) {
    stopPlayback();
    state.demoId = arr.id || null;
    state.title = arr.title || 'Untitled Piano Piece';
    state.artist = arr.artist || '';
    state.hookText = arr.hook || '';
    state.bpm = arr.bpm || 110;
    state.rawNotes = (arr.notes || []).map(n => ({
      midi: n.midi,
      time: n.time,
      dur: Math.max(0.06, n.dur || 0.25),
      vel: n.vel || 85,
      hand: n.hand || (n.midi >= state.splitMidi ? 'right' : 'left')
    })).sort((a, b) => a.time - b.time || a.midi - b.midi);

    applyDensity();
    state.key = arr.key || Midi.detectKey(state.rawNotes);
    state.duration = state.rawNotes.length
      ? Math.max(...state.rawNotes.map(n => n.time + n.dur)) + 1.2
      : 10;
    state.loopA = null;
    state.loopB = null;
    state.currentTime = previewOffset;
    syncTriggerCursor();
    updateLoopUI();
    updateMetaUI();
    renderDemoCards();
  }

  function updateMetaUI() {
    $('statNotes').textContent = String(state.notes.length);
    $('statBpm').textContent = state.bpm ? String(Math.round(state.bpm)) : '—';
    $('statKey').textContent = state.key || '—';
    $('songTitleInput').value = state.title;
    $('songArtistInput').value = state.artist;
    $('hookTextInput').value = state.hookText;
    $('timeTotal').textContent = fmtTime(state.duration);
    $('timeCurrent').textContent = fmtTime(state.currentTime);
    $('scrubber').value = state.duration > 0 ? Math.round((state.currentTime / state.duration) * 1000) : 0;
  }

  function syncTriggerCursor() {
    const t = state.currentTime;
    let idx = 0;
    while (idx < state.notes.length && state.notes[idx].time < t - 0.015) idx++;
    triggeredIdx = idx;
    state.lastBeatIdx = Math.floor(t / (60 / Math.max(40, state.bpm)));
    state.waitingFor.clear();
    $('waitBanner').classList.add('hidden');
  }

  /* ---------- Playback Engine ---------- */
  const yt = new window.MusicfallYouTube.YouTubeSync('ytPlayerMount', $('ytPipNote'));
  yt.onTitle = title => {
    lastYtTitle = title;
    $('ytPipTitle').textContent = title;
    if (!state.title || state.title === 'Untitled Piano Piece') {
      state.title = title;
      $('songTitleInput').value = title;
    }
  };
  yt.onEnded = () => {
    if (liveTrans && liveTrans.running && state.liveCapturing) {
      toast('Video finished — building playable piano keys!', 'ok');
      liveTrans.stop(false);
    }
  };

  function togglePlay() {
    if (state.playing) pausePlayback();
    else startPlayback();
  }

  function startPlayback() {
    if (!state.notes.length) {
      toast('Load a demo, MIDI file, or audio track first.', 'err');
      return;
    }
    Synth.ensureContext();
    if (state.currentTime >= state.duration - 0.1) {
      state.currentTime = 0;
      syncTriggerCursor();
    }
    state.playing = true;
    $('playIcon').textContent = '❚❚';
    yt.setRate(state.speed);
    yt.seek(state.currentTime);
    yt.play();
  }

  function pausePlayback() {
    state.playing = false;
    $('playIcon').textContent = '▶';
    Synth.stopAll();
    yt.pause();
  }

  function stopPlayback() {
    state.playing = false;
    $('playIcon').textContent = '▶';
    Synth.stopAll();
    yt.pause();
    state.waitingFor.clear();
    $('waitBanner').classList.add('hidden');
  }

  function seekTo(sec) {
    state.currentTime = Math.max(0, Math.min(state.duration, sec));
    Synth.stopAll();
    syncTriggerCursor();
    yt.seek(state.currentTime);
    $('timeCurrent').textContent = fmtTime(state.currentTime);
    $('scrubber').value = state.duration > 0 ? Math.round((state.currentTime / state.duration) * 1000) : 0;
  }

  function updateLoopUI() {
    $('btnLoopA').classList.toggle('active', state.loopA !== null);
    $('btnLoopB').classList.toggle('active', state.loopB !== null);
    const hl = $('loopHighlight');
    if (state.loopA !== null && state.loopB !== null && state.loopB > state.loopA && state.duration > 0) {
      hl.classList.remove('hidden');
      hl.style.left = ((state.loopA / state.duration) * 100) + '%';
      hl.style.width = (((state.loopB - state.loopA) / state.duration) * 100) + '%';
    } else {
      hl.classList.add('hidden');
    }
  }

  /* ---------- Main Animation Loop ---------- */
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;

    if (state.playing) {
      // Wait-for-Me mode pauses until user hits all waiting pitches
      if (state.waitMode && state.waitingFor.size > 0) {
        const names = Array.from(state.waitingFor).sort((a, b) => a - b).map(m => Midi.noteName(m, true)).join(' + ');
        $('waitPrompt').textContent = 'Press: ' + names;
        $('waitBanner').classList.remove('hidden');
      } else {
        $('waitBanner').classList.add('hidden');
        const nextTime = state.currentTime + dt * state.speed;

        // Trigger notes crossing [currentTime, nextTime]
        while (triggeredIdx < state.notes.length && state.notes[triggeredIdx].time <= nextTime) {
          const n = state.notes[triggeredIdx];
          const hidden = (state.handMode === 'right' && n.hand !== 'right') ||
                         (state.handMode === 'left' && n.hand !== 'left');
          const pitch = Math.max(21, Math.min(108, n.midi + state.transpose));

          if (state.waitMode && !hidden && n.time >= state.currentTime - 0.04) {
            // Queue all simultaneous chord notes around this beat
            const groupTime = n.time;
            let k = triggeredIdx;
            while (k < state.notes.length && Math.abs(state.notes[k].time - groupTime) < 0.035) {
              const gn = state.notes[k];
              const gHidden = (state.handMode === 'right' && gn.hand !== 'right') ||
                              (state.handMode === 'left' && gn.hand !== 'left');
              if (!gHidden) {
                state.waitingFor.add(Math.max(21, Math.min(108, gn.midi + state.transpose)));
              }
              k++;
            }
            triggeredIdx = k;
            state.currentTime = groupTime;
            break;
          }

          if (!(hidden && state.muteHidden)) {
            Synth.playNote(pitch, n.vel || 85, (n.dur || 0.3) / Math.max(0.25, state.speed));
          }
          triggeredIdx++;
        }

        if (!(state.waitMode && state.waitingFor.size > 0)) {
          state.currentTime = nextTime;
        }

        // Metronome
        if (state.metronome && state.bpm > 0) {
          const beatIdx = Math.floor(state.currentTime / (60 / state.bpm));
          if (beatIdx !== state.lastBeatIdx && beatIdx >= 0) {
            state.lastBeatIdx = beatIdx;
            Synth.playClick(beatIdx % 4 === 0);
          }
        }

        // A-B Loop
        if (state.loopA !== null && state.loopB !== null && state.loopB > state.loopA + 0.1) {
          if (state.currentTime >= state.loopB) {
            seekTo(state.loopA);
          }
        } else if (state.currentTime >= state.duration) {
          if (mediaRecorder && mediaRecorder.state === 'recording') {
            stopVideoRecording();
          }
          pausePlayback();
        }

        $('timeCurrent').textContent = fmtTime(state.currentTime);
        $('scrubber').value = state.duration > 0 ? Math.round((state.currentTime / state.duration) * 1000) : 0;
      }
    }

    Renderer.render(state, dt);
    requestAnimationFrame(tick);
  }

  /* ---------- Canvas Aspect Ratio Sizing ---------- */
  function layoutCanvas() {
    const frame = $('stageFrame');
    const pad = 24;
    const availW = Math.max(240, frame.clientWidth - pad);
    const availH = Math.max(240, frame.clientHeight - pad);

    let w = availW, h = availH;
    if (state.aspect === 'reel') {
      const target = 9 / 16;
      if (availW / availH > target) {
        h = availH;
        w = Math.round(h * target);
      } else {
        w = availW;
        h = Math.round(w / target);
      }
    } else if (state.aspect === 'wide') {
      const target = 16 / 9;
      if (availW / availH > target) {
        h = availH;
        w = Math.round(h * target);
      } else {
        w = availW;
        h = Math.round(w / target);
      }
    }
    Renderer.resize(w, h);
  }

  /* ---------- Live User Note Triggering ---------- */
  function userNoteOn(midi, vel = 96) {
    if (state.userKeys.has(midi)) return;
    state.userKeys.add(midi);
    Synth.playNote(midi, vel, 0.9);
    if (state.waitMode && state.waitingFor.has(midi)) {
      state.waitingFor.delete(midi);
      if (state.waitingFor.size === 0) {
        $('waitBanner').classList.add('hidden');
      }
    }
  }

  function userNoteOff(midi) {
    state.userKeys.delete(midi);
  }

  /* ---------- File Handling (MIDI, Audio, JSON) ---------- */
  async function handleFile(file) {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    if (ext === 'mid' || ext === 'midi') {
      try {
        const buf = await file.arrayBuffer();
        const parsed = Midi.parseMidi(buf);
        loadArrangement({
          title: parsed.title || file.name.replace(/\.(mid|midi)$/i, ''),
          artist: 'Imported MIDI',
          hook: 'MIDI Piano Visualizer',
          bpm: parsed.bpm,
          key: parsed.key,
          notes: parsed.notes
        }, 0);
        toast(`Loaded MIDI: ${parsed.notes.length} notes (${parsed.key})`, 'ok');
      } catch (err) {
        toast('MIDI parse error: ' + err.message, 'err');
      }
      return;
    }

    if (ext === 'json') {
      try {
        const data = JSON.parse(await file.text());
        loadArrangement(data, 0);
        if (data.style) {
          if (data.style.theme) setTheme(data.style.theme);
          if (data.style.noteStyle) setNoteStyle(data.style.noteStyle);
        }
        toast('Loaded project: ' + (data.title || file.name), 'ok');
      } catch (err) {
        toast('Invalid JSON project file.', 'err');
      }
      return;
    }

    // Audio file → Polyphonic FFT Transcription
    if (file.type.startsWith('audio/') || /^(mp3|wav|m4a|ogg|flac|webm|aac)$/.test(ext)) {
      const prog = $('transcribeProgress');
      prog.classList.remove('hidden');
      $('transcribeStatus').textContent = 'Decoding audio…';
      $('transcribePct').textContent = '5%';
      $('transcribeFill').style.width = '5%';
      try {
        const arrBuf = await file.arrayBuffer();
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrBuf);
        ctx.close().catch(() => {});

        $('transcribeStatus').textContent = 'Extracting piano notes & filtering noise…';
        const res = await transcribeAudioBuffer(
          decoded,
          pct => {
            $('transcribePct').textContent = pct + '%';
            $('transcribeFill').style.width = pct + '%';
          },
          { pianoFilter: state.pianoFilter, strictness: state.pianoStrictness }
        );

        loadArrangement({
          title: file.name.replace(/\.[^.]+$/, ''),
          artist: 'Auto-Transcribed Audio',
          hook: 'AI-Free Local Piano Transcription',
          bpm: res.bpm,
          key: res.key,
          notes: res.notes
        }, 0);
        const remMsg = res.removedCount > 0 ? ` (ignored ${res.removedCount} non-piano blips)` : '';
        toast(`Transcribed ${res.notes.length} piano notes${remMsg} • ${res.bpm} BPM • ${res.key}`, 'ok');
      } catch (err) {
        toast('Audio transcription failed: ' + err.message, 'err');
      } finally {
        setTimeout(() => prog.classList.add('hidden'), 1200);
      }
      return;
    }

    toast('Unsupported file type. Drop .mid, audio, or .json.', 'err');
  }

  /* ---------- Video Recording Export ---------- */
  function startVideoRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      stopVideoRecording();
      return;
    }
    const canvas = $('visualizerCanvas');
    if (!canvas.captureStream || !window.MediaRecorder) {
      toast('Video export requires Chrome, Edge, or Firefox.', 'err');
      return;
    }
    try {
      const videoStream = canvas.captureStream(60);
      const audioStream = Synth.getMediaStream();
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks()
      ]);

      const mimes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4'
      ];
      const mimeType = mimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(combined, mimeType ? { mimeType, videoBitsPerSecond: 6000000 } : undefined);
      mediaRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) recordedChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
        const ext = (mimeType && mimeType.includes('mp4')) ? 'mp4' : 'webm';
        downloadBlob(blob, `${safeFilename(state.title)}.${ext}`);
        toast(`Saved video clip (.${ext.toUpperCase()})!`, 'ok');
        $('recBadge').classList.add('hidden');
        $('btnRecord').classList.remove('recording');
        $('btnExportVideo').textContent = 'Start Video Recording';
        clearInterval(recTimerId);
      };

      mediaRecorder.start(200);
      recStart = performance.now();
      $('recBadge').classList.remove('hidden');
      $('btnRecord').classList.add('recording');
      $('btnExportVideo').textContent = 'Stop & Save Video';
      recTimerId = setInterval(() => {
        const sec = (performance.now() - recStart) / 1000;
        $('recTimer').textContent = 'REC ' + fmtTime(sec);
      }, 250);

      if (!state.playing) startPlayback();
      toast('Recording canvas + piano audio…', 'ok');
    } catch (err) {
      toast('Could not start recording: ' + err.message, 'err');
    }
  }

  function stopVideoRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function safeFilename(name) {
    return (name || 'musicfall-piano').replace(/[^a-z0-9\-_ ]+/gi, '').trim().replace(/\s+/g, '-').toLowerCase() || 'musicfall-piano';
  }

  /* ---------- UI Rendering Helpers ---------- */
  function renderDemoCards() {
    const grid = $('demoGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const catMap = {
      all: [...ClassicDemos, ...ChristmasDemos, ...DisneyDemos, ...GameDemos, ...MmxDemos, ...TouhouDemos, ...AnimeDemos],
      classics: ClassicDemos,
      christmas: ChristmasDemos,
      disney: DisneyDemos,
      games: GameDemos,
      mmx: MmxDemos,
      touhou: TouhouDemos,
      anime: AnimeDemos
    };
    document.querySelectorAll('#demoCategoryTabs button').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === state.demoCategory);
    });

    const list = catMap[state.demoCategory] || ClassicDemos;
    for (const d of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const extraClass = d.category && d.category !== 'classics' ? ' ' + d.category : '';
      btn.className = 'demo-card' + extraClass + (state.demoId === d.id ? ' active' : '');
      btn.innerHTML = `
        <div>
          <div class="demo-title">${d.title}</div>
          <div class="demo-meta">${d.artist} • ${d.bpm} BPM</div>
        </div>
        <span class="demo-badge">${d.badge}</span>`;
      btn.addEventListener('click', () => {
        loadArrangement(d, 0);
        startPlayback();
      });
      grid.appendChild(btn);
    }
  }

  function renderThemeCards() {
    const grid = $('themeGrid');
    grid.innerHTML = '';
    for (const [id, th] of Object.entries(window.MusicfallThemes)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-card' + (state.theme === id ? ' active' : '');
      btn.innerHTML = `<div class="theme-swatch" style="background:${th.swatch}"></div><div class="theme-name">${th.name}</div>`;
      btn.addEventListener('click', () => setTheme(id));
      grid.appendChild(btn);
    }
  }

  function setTheme(id) {
    state.theme = id;
    renderThemeCards();
    savePrefs();
  }

  function setNoteStyle(ns) {
    state.noteStyle = ns;
    document.querySelectorAll('#noteStyleGrid .chip').forEach(c => {
      c.classList.toggle('active', c.dataset.notestyle === ns);
    });
    savePrefs();
  }

  function setVoice(voice) {
    Synth.setVoice(voice);
    document.querySelectorAll('#voiceGrid .chip').forEach(c => {
      c.classList.toggle('active', c.dataset.voice === voice);
    });
    savePrefs();
  }

  function syncControlsFromState() {
    document.querySelectorAll('.aspect-toggle button').forEach(b => {
      b.classList.toggle('active', b.dataset.aspect === state.aspect);
    });
    setNoteStyle(state.noteStyle);
    setVoice(Synth.voice);
    renderThemeCards();

    $('optGlow').value = Math.round(state.glow * 100);
    $('valGlow').textContent = Math.round(state.glow * 100) + '%';
    $('optParticles').value = Math.round(state.particles * 100);
    $('valParticles').textContent = Math.round(state.particles * 100) + '%';
    $('optLookahead').value = Math.round(state.lookahead * 10);
    $('valLookahead').textContent = state.lookahead.toFixed(1) + 's';
    $('optKeyHeight').value = Math.round(state.keyHeightRatio * 100);
    $('valKeyHeight').textContent = Math.round(state.keyHeightRatio * 100) + '%';
    $('optVolume').value = Math.round(Synth.volume * 100);
    $('valVolume').textContent = Math.round(Synth.volume * 100) + '%';
    $('optReverb').value = Math.round(Synth.reverb * 100);
    $('valReverb').textContent = Math.round(Synth.reverb * 100) + '%';

    $('optSheet').checked = state.showSheet;
    $('optBarLabels').checked = state.showBarLabels;
    $('optKeyLabels').checked = state.showKeyLabels;
    $('optChordBadge').checked = state.showChordBadge;
    $('optTitleOverlay').checked = state.showTitleOverlay;
    $('optAutoRange').checked = state.autoRange;
    $('optBeams').checked = state.showBeams;
    $('optBeatGrid').checked = state.showBeatGrid;
    $('optPianoFilter').checked = state.pianoFilter;
    $('optPianoStrict').value = Math.round(state.pianoStrictness * 100);
    $('valPianoStrict').textContent = Math.round(state.pianoStrictness * 100) + '%';
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab.dataset.tab));
      });
    });

    // Demo category tabs (Classics / Christmas)
    document.querySelectorAll('#demoCategoryTabs button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.demoCategory = btn.dataset.cat;
        renderDemoCards();
      });
    });

    // Sidebar toggle
    $('btnTogglePanel').addEventListener('click', () => {
      $('sidebar').classList.toggle('collapsed');
      setTimeout(layoutCanvas, 220);
    });

    // Aspect ratio
    document.querySelectorAll('.aspect-toggle button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.aspect = btn.dataset.aspect;
        document.querySelectorAll('.aspect-toggle button').forEach(b => b.classList.toggle('active', b === btn));
        layoutCanvas();
        savePrefs();
      });
    });

    // YouTube load
    $('ytForm').addEventListener('submit', async e => {
      e.preventDefault();
      const val = $('ytUrlInput').value.trim();
      if (!val) return;
      $('ytPip').classList.remove('hidden');
      $('ytPipBody').classList.remove('hidden');
      $('btnYtMin').textContent = '−';
      $('ytPipConvert').classList.add('pulse');
      $('btnYtConvert').classList.remove('hidden');
      $('ytConvertHint').classList.remove('hidden');
      $('ytConvertLive').classList.add('hidden');
      $('ytConvertMeter').classList.add('hidden');
      lastYtTitle = '';
      try {
        await yt.load(val);
        // Pause auto-play until user clicks Convert so capture catches from 0:00
        toast('Video ready! Click "Convert Video → Piano Keys" inside the player.', 'ok');
      } catch (err) {
        toast(err.message, 'err');
      }
    });

    $('btnYtSync').addEventListener('click', () => {
      yt.syncEnabled = !yt.syncEnabled;
      $('btnYtSync').classList.toggle('active', yt.syncEnabled);
    });
    $('btnYtMin').addEventListener('click', () => {
      $('ytPipBody').classList.toggle('hidden');
      $('btnYtMin').textContent = $('ytPipBody').classList.contains('hidden') ? '+' : '−';
    });
    $('btnYtClose').addEventListener('click', () => $('ytPip').classList.add('hidden'));

    // Make PiP draggable
    let dragOff = null;
    $('ytPipDrag').addEventListener('mousedown', e => {
      if (e.target.closest('button')) return;
      const rect = $('ytPip').getBoundingClientRect();
      const stageRect = $('stageFrame').getBoundingClientRect();
      dragOff = { x: e.clientX - rect.left, y: e.clientY - rect.top, sr: stageRect };
    });
    window.addEventListener('mousemove', e => {
      if (!dragOff) return;
      const x = Math.max(8, Math.min(dragOff.sr.width - 120, e.clientX - dragOff.sr.left - dragOff.x));
      const y = Math.max(8, Math.min(dragOff.sr.height - 40, e.clientY - dragOff.sr.top - dragOff.y));
      $('ytPip').style.left = x + 'px';
      $('ytPip').style.top = y + 'px';
      $('ytPip').style.right = 'auto';
    });
    window.addEventListener('mouseup', () => { dragOff = null; });

    // Transport
    $('btnPlay').addEventListener('click', togglePlay);
    $('btnRewind').addEventListener('click', () => seekTo(0));
    $('btnSkipBack').addEventListener('click', () => seekTo(state.currentTime - 5));
    $('btnSkipFwd').addEventListener('click', () => seekTo(state.currentTime + 5));
    $('scrubber').addEventListener('input', e => {
      seekTo((parseFloat(e.target.value) / 1000) * state.duration);
    });
    $('speedSelect').addEventListener('change', e => {
      state.speed = parseFloat(e.target.value);
      yt.setRate(state.speed);
    });
    $('btnLoopA').addEventListener('click', () => { state.loopA = state.currentTime; updateLoopUI(); });
    $('btnLoopB').addEventListener('click', () => { state.loopB = state.currentTime; updateLoopUI(); });
    $('btnLoopClear').addEventListener('click', () => { state.loopA = null; state.loopB = null; updateLoopUI(); });
    $('btnRecord').addEventListener('click', startVideoRecording);

    // Files & Drag/Drop
    $('midiFileInput').addEventListener('change', e => { handleFile(e.target.files[0]); e.target.value = ''; });
    $('audioFileInput').addEventListener('change', e => { handleFile(e.target.files[0]); e.target.value = ''; });
    $('jsonFileInput').addEventListener('change', e => { handleFile(e.target.files[0]); e.target.value = ''; });

    let dragDepth = 0;
    const stage = $('stageFrame');
    stage.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; $('dropOverlay').classList.remove('hidden'); });
    stage.addEventListener('dragover', e => e.preventDefault());
    stage.addEventListener('dragleave', () => { dragDepth--; if (dragDepth <= 0) { dragDepth = 0; $('dropOverlay').classList.add('hidden'); } });
    stage.addEventListener('drop', e => {
      e.preventDefault();
      dragDepth = 0;
      $('dropOverlay').classList.add('hidden');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    // Live Tab Audio / Mic Capture
    function resetConvertUi() {
      state.liveCapturing = false;
      state.liveTime = 0;
      state.liveNotes = [];
      state.userKeys.clear();
      $('captureStatus').classList.add('hidden');
      $('btnYtConvert').classList.remove('hidden');
      $('ytConvertHint').classList.remove('hidden');
      $('ytConvertLive').classList.add('hidden');
      $('ytConvertMeter').classList.add('hidden');
      $('ytPipConvert').classList.remove('pulse');
    }

    async function beginCapture(mode, opts = {}) {
      if (liveTrans && liveTrans.running) liveTrans.stop(true);
      pausePlayback();
      liveTrans = new LiveTranscriber(
        frame => {
          const pct = Math.round(frame.level * 100) + '%';
          $('captureLevel').style.width = pct;
          $('ytConvertMeterFill').style.width = pct;
          $('captureLabel').textContent = `Listening (${fmtTime(frame.time)})…`;
          $('ytConvertLiveText').textContent = `${fmtTime(frame.time)} • ${frame.noteCount || 0} notes`;
          if (frame.activeMidis.length) {
            $('captureNotes').textContent = 'Live: ' + frame.activeMidis.map(m => Midi.noteName(m, true)).join('  ');
          }
          // Stream live captured notes straight onto the glowing piano waterfall!
          state.userKeys = new Set(frame.activeMidis);
          state.liveTime = frame.time;
          state.liveNotes = frame.liveNotes || [];
        },
        result => {
          resetConvertUi();
          if (!result.notes.length) {
            toast('No clear piano notes were detected. Make sure tab audio is shared & audible.', 'err');
            return;
          }
          const title = mode === 'tab'
            ? (lastYtTitle || state.title || 'YouTube Piano Cover')
            : 'Live Piano Recording';
          loadArrangement({
            title,
            artist: mode === 'tab' ? 'Converted from YouTube' : 'Microphone Capture',
            hook: 'Turned into playable piano keys ✨',
            bpm: result.bpm,
            key: result.key,
            notes: result.notes
          }, 0);
          // Pause original video audio so the freshly converted piano keys play cleanly
          if (mode === 'tab' && yt.videoId) {
            yt.pause();
            yt.syncEnabled = false;
            $('btnYtSync').classList.remove('active');
          }
          const remMsg = result.removedCount > 0 ? ` (ignored ${result.removedCount} non-piano blips)` : '';
          toast(`Converted ${result.notes.length} piano notes${remMsg} • ${result.bpm} BPM • ${result.key}`, 'ok');
          // Auto-play the freshly converted piano arrangement!
          startPlayback();
        },
        { pianoFilter: state.pianoFilter, strictness: state.pianoStrictness }
      );

      try {
        await liveTrans.start(mode);
        state.liveCapturing = true;
        state.liveTime = 0;
        state.liveNotes = [];
        $('captureStatus').classList.remove('hidden');
        $('captureNotes').textContent = mode === 'tab'
          ? 'Video audio is converting live into piano keys…'
          : 'Play piano into your mic…';
        $('btnYtConvert').classList.add('hidden');
        $('ytConvertHint').classList.add('hidden');
        $('ytConvertLive').classList.remove('hidden');
        $('ytConvertMeter').classList.remove('hidden');
        $('ytPipConvert').classList.remove('pulse');

        if (opts.autoPlayVideo && yt.videoId) {
          yt.seek(0);
          yt.play();
          toast('Playing video & converting audio → piano keys! Click "Done → Play" anytime.', 'ok');
        }
      } catch (err) {
        resetConvertUi();
        toast(err.message, 'err');
      }
    }

    $('btnYtConvert').addEventListener('click', () => beginCapture('tab', { autoPlayVideo: true }));
    $('btnYtConvertDone').addEventListener('click', () => { if (liveTrans) liveTrans.stop(false); });
    $('btnCaptureTab').addEventListener('click', () => beginCapture('tab', { autoPlayVideo: !!yt.videoId }));
    $('btnCaptureMic').addEventListener('click', () => beginCapture('mic'));
    $('btnCaptureStop').addEventListener('click', () => { if (liveTrans) liveTrans.stop(false); });

    // Metadata fields
    $('songTitleInput').addEventListener('input', e => { state.title = e.target.value; });
    $('songArtistInput').addEventListener('input', e => { state.artist = e.target.value; });
    $('hookTextInput').addEventListener('input', e => { state.hookText = e.target.value; });

    // Style controls
    document.querySelectorAll('#noteStyleGrid .chip').forEach(c => c.addEventListener('click', () => setNoteStyle(c.dataset.notestyle)));
    document.querySelectorAll('#voiceGrid .chip').forEach(c => c.addEventListener('click', () => setVoice(c.dataset.voice)));

    const bindSlider = (id, lblId, fn, fmt) => {
      $(id).addEventListener('input', e => {
        const v = parseFloat(e.target.value);
        $(lblId).textContent = fmt(v);
        fn(v);
        savePrefs();
      });
    };
    bindSlider('optGlow', 'valGlow', v => { state.glow = v / 100; }, v => Math.round(v) + '%');
    bindSlider('optParticles', 'valParticles', v => { state.particles = v / 100; }, v => Math.round(v) + '%');
    bindSlider('optLookahead', 'valLookahead', v => { state.lookahead = v / 10; }, v => (v / 10).toFixed(1) + 's');
    bindSlider('optKeyHeight', 'valKeyHeight', v => { state.keyHeightRatio = v / 100; }, v => Math.round(v) + '%');
    bindSlider('optVolume', 'valVolume', v => { Synth.setVolume(v / 100); }, v => Math.round(v) + '%');
    bindSlider('optReverb', 'valReverb', v => { Synth.setReverb(v / 100); }, v => Math.round(v) + '%');

    const bindCheck = (id, prop) => {
      $(id).addEventListener('change', e => { state[prop] = e.target.checked; savePrefs(); });
    };
    bindCheck('optSheet', 'showSheet');
    bindCheck('optBarLabels', 'showBarLabels');
    bindCheck('optKeyLabels', 'showKeyLabels');
    bindCheck('optChordBadge', 'showChordBadge');
    bindCheck('optTitleOverlay', 'showTitleOverlay');
    bindCheck('optAutoRange', 'autoRange');
    bindCheck('optBeams', 'showBeams');
    bindCheck('optBeatGrid', 'showBeatGrid');
    bindCheck('optPianoFilter', 'pianoFilter');
    bindSlider('optPianoStrict', 'valPianoStrict', v => { state.pianoStrictness = v / 100; }, v => Math.round(v) + '%');

    // Practice controls
    document.querySelectorAll('#handModeGroup button').forEach(b => {
      b.addEventListener('click', () => {
        state.handMode = b.dataset.hand;
        document.querySelectorAll('#handModeGroup button').forEach(x => x.classList.toggle('active', x === b));
      });
    });
    $('optMuteHidden').addEventListener('change', e => { state.muteHidden = e.target.checked; });
    $('optWaitMode').addEventListener('change', e => {
      state.waitMode = e.target.checked;
      if (!state.waitMode) { state.waitingFor.clear(); $('waitBanner').classList.add('hidden'); }
    });
    $('optMetronome').addEventListener('change', e => { state.metronome = e.target.checked; });

    $('optTranspose').addEventListener('input', e => {
      state.transpose = parseInt(e.target.value, 10);
      $('valTranspose').textContent = (state.transpose > 0 ? '+' : '') + state.transpose + ' st';
    });
    $('optSplit').addEventListener('input', e => {
      state.splitMidi = parseInt(e.target.value, 10);
      $('valSplit').textContent = `${Midi.noteName(state.splitMidi, true)} (${state.splitMidi})`;
    });
    $('optDensity').addEventListener('input', e => {
      state.density = parseInt(e.target.value, 10);
      $('valDensity').textContent = state.density + '%';
      applyDensity();
      syncTriggerCursor();
      $('statNotes').textContent = String(state.notes.length);
    });
    $('btnAutoSplit').addEventListener('click', () => {
      state.rawNotes = Midi.assignHands(state.rawNotes, state.splitMidi, false);
      applyDensity();
      toast(`Hands split at ${Midi.noteName(state.splitMidi, true)}`, 'ok');
    });

    // Web MIDI Input
    $('btnConnectMidi').addEventListener('click', async () => {
      if (!navigator.requestMIDIAccess) {
        toast('Web MIDI is supported in Chrome & Edge.', 'err');
        return;
      }
      try {
        const access = await navigator.requestMIDIAccess();
        const inputs = Array.from(access.inputs.values());
        if (!inputs.length) {
          $('midiStatusText').textContent = 'No MIDI device found — plug in & retry.';
          return;
        }
        inputs.forEach(inp => {
          inp.onmidimessage = msg => {
            const [status, data1, data2] = msg.data;
            const cmd = status & 0xf0;
            if (cmd === 0x90 && data2 > 0) userNoteOn(data1, data2);
            else if (cmd === 0x80 || (cmd === 0x90 && data2 === 0)) userNoteOff(data1);
          };
        });
        $('midiDot').classList.add('connected');
        $('midiStatusText').textContent = 'Connected: ' + inputs.map(i => i.name).join(', ');
        toast('MIDI keyboard connected!', 'ok');
      } catch (err) {
        toast('MIDI permission denied or unavailable.', 'err');
      }
    });

    // Exports
    $('btnExportVideo').addEventListener('click', startVideoRecording);
    $('btnSnapshot').addEventListener('click', () => {
      $('visualizerCanvas').toBlob(blob => {
        if (blob) {
          downloadBlob(blob, `${safeFilename(state.title)}.png`);
          toast('Saved high-res PNG snapshot!', 'ok');
        }
      }, 'image/png');
    });
    $('btnExportMidi').addEventListener('click', () => {
      if (!state.notes.length) return toast('Nothing to export yet.', 'err');
      const bytes = Midi.exportMidi({
        title: state.title,
        bpm: state.bpm,
        transpose: state.transpose,
        notes: state.notes
      });
      downloadBlob(new Blob([bytes], { type: 'audio/midi' }), `${safeFilename(state.title)}.mid`);
      toast('Downloaded Standard MIDI (.mid)!', 'ok');
    });
    $('btnExportJson').addEventListener('click', () => {
      const payload = {
        title: state.title,
        artist: state.artist,
        hook: state.hookText,
        bpm: state.bpm,
        key: state.key,
        notes: state.rawNotes,
        style: { theme: state.theme, noteStyle: state.noteStyle }
      };
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `${safeFilename(state.title)}.json`);
      toast('Saved project (.json)!', 'ok');
    });

    // Interactive Canvas Piano Keys (Mouse / Touch)
    const canvas = $('visualizerCanvas');
    const getPos = e => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    canvas.addEventListener('pointerdown', e => {
      const p = getPos(e);
      const m = Renderer.getMidiAt(p.x, p.y);
      if (m !== null) {
        pointerDown = true;
        activeMouseMidi = m;
        canvas.setPointerCapture(e.pointerId);
        userNoteOn(m, 96);
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (!pointerDown) return;
      const p = getPos(e);
      const m = Renderer.getMidiAt(p.x, p.y);
      if (m !== activeMouseMidi) {
        if (activeMouseMidi !== null) userNoteOff(activeMouseMidi);
        activeMouseMidi = m;
        if (m !== null) userNoteOn(m, 92);
      }
    });
    const endPointer = () => {
      pointerDown = false;
      if (activeMouseMidi !== null) { userNoteOff(activeMouseMidi); activeMouseMidi = null; }
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    // Computer Keyboard Piano + Studio Shortcuts
    const KEY_MAP = {
      a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66,
      g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74
    };
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); return; }
      if (e.code === 'ArrowLeft') { seekTo(state.currentTime - 5); return; }
      if (e.code === 'ArrowRight') { seekTo(state.currentTime + 5); return; }
      if (e.code === 'Home') { seekTo(0); return; }
      const k = e.key.toLowerCase();
      if (k === 'r' && !e.ctrlKey && !e.metaKey) { startVideoRecording(); return; }
      if (k === 'm' && !e.ctrlKey && !e.metaKey) {
        state.metronome = !state.metronome;
        $('optMetronome').checked = state.metronome;
        toast('Metronome ' + (state.metronome ? 'ON' : 'OFF'));
        return;
      }
      if (KEY_MAP[k] !== undefined && !e.repeat) {
        userNoteOn(KEY_MAP[k], 94);
      }
    });
    window.addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      if (KEY_MAP[k] !== undefined) userNoteOff(KEY_MAP[k]);
    });

    // ResizeObserver for crisp responsive stage
    new ResizeObserver(layoutCanvas).observe($('stageFrame'));
    window.addEventListener('resize', layoutCanvas);
  }

  /* ---------- Boot ---------- */
  loadPrefs();
  syncControlsFromState();
  bindEvents();
  // Auto-collapse studio drawer on narrow viewports so the full canvas is never covered
  if (window.innerWidth <= 860) {
    $('sidebar').classList.add('collapsed');
  }
  layoutCanvas();
  // Load Golden Hour Arpeggio slightly into playback so falling notes frame the shot immediately
  loadArrangement(ClassicDemos[0], 1.1);
  lastFrame = performance.now();
  requestAnimationFrame(tick);
})();
