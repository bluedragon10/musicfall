/* Musicfall — YouTube URL parser & IFrame Player sync wrapper */
(function (global) {
  'use strict';

  function parseVideoId(input) {
    if (!input) return null;
    const s = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
    const patterns = [
      /[?&]v=([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/
    ];
    for (const re of patterns) {
      const m = s.match(re);
      if (m) return m[1];
    }
    return null;
  }

  class YouTubeSync {
    constructor(mountId, noteEl) {
      this.mountId = mountId;
      this.noteEl = noteEl;
      this.player = null;
      this.ready = false;
      this.apiLoading = false;
      this.videoId = null;
      this.syncEnabled = true;
      this.pendingId = null;
      this.onTitle = null;
      this.onEnded = null;
      this.onStateChange = null;
    }

    _ensureApi() {
      if (global.YT && global.YT.Player) return Promise.resolve();
      if (this.apiPromise) return this.apiPromise;
      this.apiPromise = new Promise((resolve, reject) => {
        const prev = global.onYouTubeIframeAPIReady;
        global.onYouTubeIframeAPIReady = () => {
          if (typeof prev === 'function') prev();
          resolve();
        };
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => reject(new Error('Could not load YouTube API (offline or blocked).'));
        document.head.appendChild(tag);
        setTimeout(() => {
          if (!global.YT || !global.YT.Player) {
            reject(new Error('YouTube API timed out. Showing fallback embed.'));
          }
        }, 7000);
      });
      return this.apiPromise;
    }

    async load(input) {
      const id = parseVideoId(input);
      if (!id) throw new Error('Invalid YouTube URL or 11-character video ID.');
      this.videoId = id;
      this.noteEl.classList.add('hidden');

      try {
        await this._ensureApi();
        if (this.player && this.ready) {
          this.player.loadVideoById(id);
          return id;
        }
        await new Promise((resolve) => {
          this.player = new global.YT.Player(this.mountId, {
            videoId: id,
            playerVars: {
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              enablejsapi: 1
            },
            events: {
              onReady: () => {
                this.ready = true;
                try {
                  const data = this.player.getVideoData && this.player.getVideoData();
                  if (data && data.title && this.onTitle) this.onTitle(data.title);
                } catch {}
                resolve();
              },
              onStateChange: (ev) => {
                try {
                  const data = this.player.getVideoData && this.player.getVideoData();
                  if (data && data.title && this.onTitle) this.onTitle(data.title);
                  if (this.onStateChange) this.onStateChange(ev && ev.data);
                  if (ev && ev.data === 0 && this.onEnded) this.onEnded(); // 0 === YT.PlayerState.ENDED
                } catch {}
              },
              onError: () => {
                this.noteEl.textContent = 'This video cannot be embedded (or requires http://localhost).';
                this.noteEl.classList.remove('hidden');
              }
            }
          });
        });
      } catch (err) {
        // Fallback plain iframe embed if IFrame JS API fails
        const mount = document.getElementById(this.mountId);
        if (mount) {
          mount.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?rel=0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen style="width:100%;height:100%;border:0;"></iframe>`;
        }
        this.ready = false;
      }
      return id;
    }

    play() {
      if (!this.syncEnabled || !this.ready || !this.player) return;
      try { this.player.playVideo(); } catch {}
    }

    pause() {
      if (!this.syncEnabled || !this.ready || !this.player) return;
      try { this.player.pauseVideo(); } catch {}
    }

    seek(sec) {
      if (!this.syncEnabled || !this.ready || !this.player) return;
      try { this.player.seekTo(Math.max(0, sec), true); } catch {}
    }

    setRate(rate) {
      if (!this.syncEnabled || !this.ready || !this.player) return;
      try { this.player.setPlaybackRate(rate); } catch {}
    }
  }

  global.MusicfallYouTube = { parseVideoId, YouTubeSync };
})(window);
