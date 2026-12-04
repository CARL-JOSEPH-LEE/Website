(() => {
  "use strict";

  // ---------- tiny utils ----------
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const on = (el, type, fn, opt) => {
    if (!el) return;
    if (typeof el.addEventListener === "function") el.addEventListener(type, fn, opt);
    // Older Safari/WebViews expose MediaQueryList.addListener instead.
    else if (type === "change" && typeof el.addListener === "function") el.addListener(fn);
  };
  const lastPicks = new WeakMap();
  const pick = (arr) => {
    if (arr.length < 2) return arr[0];
    const previous = lastPicks.get(arr);
    let index = Math.floor(Math.random() * (arr.length - (previous === undefined ? 0 : 1)));
    if (previous !== undefined && index >= previous) index++;
    lastPicks.set(arr, index);
    return arr[index];
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // Storage can become unavailable after initialization (privacy mode/quota).
  const storage = {
    getItem(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    setItem(key, value) { try { window.localStorage.setItem(key, value); } catch {} },
  };

  // ---------- toast ----------
  const toastEl = $("#toast");
  let toastTimer = 0;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1600);
  };

  // ---------- interaction data ----------
  const IDEAS = [
    { t: "各带一首歌去散步。", s: "走到下一个路口就交换耳机，听听对方挑了什么。" },
    { t: "在书店交换一本书。", s: "各找一本会想推荐给对方的，翻到喜欢的那一页。" },
    { t: "下一局围棋。", s: "带上棋盘，找张公园长椅，慢慢下。" },
    { t: "去听一场现场演出。", s: "散场后，各挑一个最想回放的瞬间。" },
    { t: "在夜市找一样没吃过的。", s: "一人选一家小摊，互相尝一口。" },
  ];
  const OPENERS = [
    "我想收一首你的私藏。最近哪首歌值得循环？",
    "如果周末只能带一本书出门，你会拿哪本？",
    "我最近在听拉威尔。你的歌单里藏着什么意外？",
    "今天散步时，有没有什么东西让你停下来多看一眼？",
  ];
  const FUN_Q = [
    { t: "有哪首歌一响，你就知道是谁放的？", s: "可能是某个朋友，也可能是以前的自己。" },
    { t: "如果只能留下一盘棋，你会留哪一盘？", s: "也可以是一局游戏。说说那个还记得的回合。" },
    { t: "有哪个兴趣，是从一次偶然开始的？", s: "我想听的是你第一次碰到它的那天。" },
    { t: "最近哪句话让你想抄下来？", s: "书里的、歌词里的，或者朋友随口说的都行。" },
    { t: "晚上散步，你喜欢绕哪条路？", s: "描述一个地标，让我能想象那条街。" },
  ];
  const FUN_C = [
    { t: "互换一首九十年代的歌。", s: "只给歌名。听完再告诉对方为什么选它。" },
    { t: "用五个字写今晚的天气。", s: "两个人各写一句，合起来读读看。" },
    { t: "给今天拍一张封面。", s: "从相册挑一张照片，给它起个唱片名。" },
    { t: "教对方一招。", s: "一道题的思路、一招棋，或者一个钢琴和弦。" },
  ];

  // Keep the original values so returning visitors retain their palette.
  const moods = {
    ember: { name: "余烬橙", chrome: "#101011" },
    sweet: { name: "玫瑰粉", chrome: "#161115" },
    cool: { name: "紫夜", chrome: "#131219" },
    soft: { name: "冰青", chrome: "#101617" },
  };
  const moodButtons = $$("[data-mood-btn]");
  const setMood = (value, announce = true) => {
    const mood = Object.prototype.hasOwnProperty.call(moods, value) ? value : "ember";
    document.documentElement.dataset.mood = mood;
    document.body.dataset.mood = mood;
    $('meta[name="theme-color"]').content = moods[mood].chrome;
    for (const button of moodButtons) button.setAttribute("aria-pressed", String(button.dataset.moodBtn === mood));
    if (announce) {
      storage.setItem("mood", mood);
      document.dispatchEvent(new Event("moodchange"));
      toast(`已切换至${moods[mood].name}`);
    }
  };

  // ---------- clipboard ----------
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
    // Some in-app browsers do not expose the async clipboard API. Keep the
    // legacy selection path as a user-gesture fallback, then offer manual copy.
    const field = document.createElement("textarea");
    const focused = document.activeElement;
    const selection = window.getSelection();
    const ranges = [];
    if (selection) for (let i = 0; i < selection.rangeCount; i++) ranges.push(selection.getRangeAt(i).cloneRange());
    const scrollX = window.scrollX, scrollY = window.scrollY;
    field.className = "clipboardFallback";
    field.value = text;
    field.setAttribute("readonly", "");
    field.setAttribute("aria-hidden", "true");
    document.body.appendChild(field);
    let copied = false;
    try {
      field.select();
      field.setSelectionRange(0, text.length);
      copied = typeof document.execCommand === "function" && document.execCommand("copy");
    } catch {}
    finally {
      field.remove();
      if (focused && typeof focused.focus === "function") focused.focus({ preventScroll: true });
      if (selection) {
        selection.removeAllRanges();
        for (const range of ranges) selection.addRange(range);
      }
      if (window.scrollX !== scrollX || window.scrollY !== scrollY) window.scrollTo(scrollX, scrollY);
    }
    if (!copied) prompt("复制这段：", text);
    return copied;
  };

  // ---------- motion preferences ----------
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const constrainedDevice = !!((navigator.connection && navigator.connection.saveData)
    || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4));
  let effectsEnabled = storage.getItem("effects") !== "off";

  const setupEffects = () => {
    const toggle = $("#effectsToggle");
    const apply = (enabled, announce = false) => {
      effectsEnabled = enabled;
      document.documentElement.dataset.effects = enabled ? "on" : "off";
      if (toggle) toggle.checked = enabled;
      if (announce) {
        storage.setItem("effects", enabled ? "on" : "off");
        toast(enabled ? "装饰动效已开启" : "装饰动效已关闭，音乐频谱保留");
      }
    };
    apply(effectsEnabled);
    on(toggle, "change", () => apply(toggle.checked, true));
  };

  // ---------- music: lazy audio, one bounded visual loop, cancellable playback ----------
  const createMusic = () => {
    const bgMusic = $("#bgMusic");
    const toggleBtn = $("#musicToggle");
    const nextBtn = $("#nextTrack");
    const trackName = $("#trackName");
    const trackArtist = $("#trackArtist");
    const trackNumber = $("#trackIndex");
    const queueButton = $("#queueButton");
    const heroPlay = $("#heroPlay");
    const heroPlayLabel = $("#heroPlayLabel");
    const hint = $("#musicHint");
    const progress = $("#progress");
    const seekTrack = $("#seekTrack");
    const trackTime = $("#trackTime");
    const dockTime = $("#dockTime");
    const playlistDialog = $("#playlistDialog");
    const playlistShade = $("#playlistShade");
    const playlistList = $("#playlistList");
    const closePlaylistBtn = $("#closePlaylist");
    const volumeControl = $("#musicVolume");
    const volumeHint = $("#volumeHint");
    const muteBtn = $("#muteMusic");
    const iconPlay = $("#iconPlay");
    const iconPause = $("#iconPause");
    const dock = $("#musicDock");
    const eqEl = $("#eq");
    if (!bgMusic || !toggleBtn || !dock) return;

    // Titles come from ID3. The offline RMS envelopes give the idle meter a
    // track-specific preview without loading any audio (tools/track-preview.cjs).
    const TRACKS = [
      {
        title: "ENDLESS DREAM (エンドレス　ドリーマー)", artist: "shiki", seconds: 241,
        preview: [92, 94, 92, 95, 95, 95, 95, 96, 96, 95, 95, 95, 95, 95, 95, 95, 93, 95, 95, 94, 95, 95, 95, 95, 95, 96, 84, 8],
      },
      {
        title: "True Blue", artist: "dj TAKA", seconds: 300,
        preview: [31, 33, 47, 53, 63, 73, 74, 86, 94, 94, 95, 95, 68, 68, 93, 94, 96, 96, 95, 96, 95, 96, 94, 59, 68, 42, 33, 8],
      },
      {
        title: "1998", artist: "Binary Finary", seconds: 478,
        preview: [8, 27, 23, 55, 89, 96, 90, 94, 94, 94, 93, 95, 95, 94, 92, 47, 33, 45, 83, 93, 96, 83, 91, 95, 93, 93, 94, 80],
      },
      {
        title: "AIR", artist: "Link to you?", seconds: 267,
        preview: [78, 90, 95, 94, 83, 95, 95, 95, 95, 93, 93, 95, 94, 94, 94, 95, 96, 96, 96, 96, 95, 95, 95, 94, 94, 93, 68, 8],
      },
      {
        title: "C Sharp", artist: "The Quest", seconds: 458,
        preview: [8, 54, 87, 88, 90, 92, 92, 79, 56, 52, 88, 96, 96, 94, 84, 78, 86, 89, 89, 83, 68, 94, 96, 96, 85, 85, 84, 64],
      },
      {
        title: "Dead of Night", artist: "if found", seconds: 233,
        preview: [62, 79, 90, 89, 86, 75, 87, 93, 96, 95, 96, 93, 30, 68, 78, 84, 86, 77, 74, 87, 92, 91, 96, 96, 92, 71, 74, 8],
      },
      {
        title: "The Sound of Nature (Extended 2k20 Mix)", artist: "Talla 2XLC/Para X/Mario Lopez", seconds: 414,
        preview: [10, 36, 75, 78, 89, 90, 85, 87, 82, 76, 45, 38, 61, 64, 53, 62, 89, 88, 87, 86, 87, 79, 93, 91, 96, 86, 52, 8],
      },
      {
        title: "Sparkles", artist: "Tiësto", seconds: 483,
        preview: [91, 91, 92, 96, 94, 96, 96, 27, 17, 8, 28, 66, 95, 95, 95, 94, 95, 96, 94, 18, 20, 54, 89, 96, 95, 95, 93, 80],
      },
      {
        title: "Healing Dream", artist: "Sunday Club", seconds: 917,
        preview: [8, 26, 34, 80, 93, 92, 94, 94, 95, 95, 90, 41, 56, 42, 83, 96, 87, 95, 95, 88, 77, 89, 92, 90, 90, 90, 81, 16],
      },
      {
        title: "Destination Sunshine (Tiësto Power Mix)", artist: "Balearic Bill", seconds: 549,
        preview: [68, 67, 70, 81, 91, 96, 95, 90, 92, 58, 24, 8, 64, 90, 91, 92, 91, 91, 91, 85, 50, 87, 91, 92, 92, 94, 94, 64],
      },
      {
        title: "水の戯れ（ラヴェル） (水之嬉戏（拉威尔作曲）)", artist: "辻井伸行 (つじい のぶゆき)", seconds: 335,
        preview: [16, 53, 48, 80, 64, 66, 80, 66, 50, 63, 71, 69, 70, 96, 65, 81, 78, 41, 55, 78, 84, 39, 48, 41, 59, 66, 62, 8],
      },
    ];
    const TOTAL_TRACKS = TRACKS.length;
    const savedIndex = Number.parseInt(storage.getItem("trackIndex"), 10);
    let idx = savedIndex >= 1 && savedIndex <= TOTAL_TRACKS ? savedIndex : 1;
    let sourceIndex = 0;
    let operation = 0;
    let wantsPlayback = false;
    let failed = false;
    let interrupted = false;
    let buffering = false;
    let pageActive = !document.hidden;
    let scrubbing = false;
    let playlistOpen = false;
    let nativeModal = false;
    let playlistOpener = trackName;
    let fallbackSiblings = [];
    const playlistButtons = [];
    const mediaSession = "mediaSession" in navigator ? navigator.mediaSession : null;

    // No src, metadata request, AudioContext or decoding until the user plays.
    bgMusic.preload = "none";
    const savedVolume = storage.getItem("musicVolume");
    const parsedVolume = savedVolume === null ? NaN : Number(savedVolume);
    const initialVolume = Number.isFinite(parsedVolume) && parsedVolume >= 0 && parsedVolume <= 1 ? parsedVolume : 0.9;
    let lastAudibleVolume = initialVolume > 0 ? initialVolume : 0.9;
    let volumeSupported = true;
    try {
      // iOS can expose a writable-looking volume property that always reads 1.
      // Probe before any source exists, including when the saved preference is 1.
      bgMusic.volume = 0.5;
      volumeSupported = Math.abs(bgMusic.volume - 0.5) < 0.005;
      bgMusic.volume = initialVolume;
    } catch { volumeSupported = false; }
    bgMusic.muted = storage.getItem("musicMuted") === "true";

    let volumeSaveTimer = 0;
    let savedVolumeValue = volumeSupported ? String(bgMusic.volume) : savedVolume;
    let savedMutedValue = String(bgMusic.muted);
    let previousVolumeValue = "";
    let previousVolumeSupport = null;
    let previousMutedState = null;
    const persistVolume = () => {
      clearTimeout(volumeSaveTimer);
      volumeSaveTimer = 0;
      const volume = String(bgMusic.volume), muted = String(bgMusic.muted);
      // On iOS the read-only device volume must not replace the user's saved
      // adjustable volume. Avoid duplicate synchronous writes from input/change.
      if (volumeSupported && volume !== savedVolumeValue) {
        storage.setItem("musicVolume", volume);
        savedVolumeValue = volume;
      }
      if (muted !== savedMutedValue) {
        storage.setItem("musicMuted", muted);
        savedMutedValue = muted;
      }
    };
    const queueVolumeSave = () => {
      if ((!volumeSupported || String(bgMusic.volume) === savedVolumeValue) && String(bgMusic.muted) === savedMutedValue) return;
      clearTimeout(volumeSaveTimer);
      volumeSaveTimer = setTimeout(persistVolume, 120);
    };
    const syncVolume = () => {
      const volume = bgMusic.volume;
      if (volume > 0) lastAudibleVolume = volume;
      const value = String(volume);
      if (volumeControl) {
        if (value !== previousVolumeValue) {
          if (volumeControl.value !== value) volumeControl.value = value;
          volumeControl.setAttribute("aria-valuetext", `${Math.round(volume * 100)}%`);
        }
        if (volumeSupported !== previousVolumeSupport) {
          volumeControl.disabled = !volumeSupported;
          volumeControl.setAttribute("aria-label", volumeSupported ? "音量" : "请使用设备音量键调节音量");
          if (volumeSupported) volumeControl.removeAttribute("title");
          else volumeControl.title = "请使用设备音量键调节音量";
          if (volumeHint) volumeHint.textContent = volumeSupported ? "音量" : "请使用设备音量键";
        }
      }
      const muted = bgMusic.muted || volume === 0;
      if (muteBtn && muted !== previousMutedState) {
        muteBtn.textContent = muted ? "取消静音" : "静音";
        muteBtn.setAttribute("aria-label", muted ? "取消静音" : "静音");
        muteBtn.setAttribute("aria-pressed", String(muted));
      }
      previousVolumeValue = value;
      previousVolumeSupport = volumeSupported;
      previousMutedState = muted;
    };
    on(volumeControl, "input", () => {
      const value = Number(volumeControl.value);
      if (!Number.isFinite(value)) return;
      const requested = clamp(value, 0, 1);
      try {
        bgMusic.volume = requested;
        volumeSupported = Math.abs(bgMusic.volume - requested) < 0.005;
      } catch { volumeSupported = false; }
      if (!volumeSupported) toast("请使用设备音量键调节音量");
      else bgMusic.muted = false;
      syncVolume();
    });
    // A continuous drag updates audio immediately; persist its final value once.
    on(volumeControl, "change", persistVolume);
    on(muteBtn, "click", () => {
      if (bgMusic.muted || bgMusic.volume === 0) {
        if (bgMusic.volume === 0) {
          try { bgMusic.volume = lastAudibleVolume; } catch {}
        }
        bgMusic.muted = false;
      } else bgMusic.muted = true;
      syncVolume();
      persistVolume();
    });
    on(bgMusic, "volumechange", () => { syncVolume(); queueVolumeSave(); });
    on(window, "pagehide", persistVolume);
    on(document, "visibilitychange", () => { if (document.hidden) persistVolume(); });
    syncVolume();

    const setHint = text => { if (hint && hint.textContent !== text) hint.textContent = text; };
    const setPlayingUI = playing => {
      document.body.classList.toggle("is-playing", playing);
      dock.classList.toggle("playing", playing);
      heroPlay.setAttribute("aria-pressed", String(playing));
      heroPlayLabel.textContent = playing ? "暂停私藏电台" : "播放私藏电台";
      if (iconPlay) iconPlay.style.display = playing ? "none" : "block";
      if (iconPause) iconPause.style.display = playing ? "block" : "none";
      toggleBtn.setAttribute("aria-label", playing ? "暂停音乐" : "播放音乐");
      toggleBtn.setAttribute("aria-pressed", String(playing));
      toggleBtn.title = playing ? "暂停音乐" : "播放音乐";
      if (mediaSession) {
        try { mediaSession.playbackState = playing ? "playing" : (sourceIndex ? "paused" : "none"); } catch {}
      }
    };

    let audioCtx = null;
    let analyser = null;
    let freq = null;
    let waveform = null;
    let bands = [];
    let srcNode = null;
    let analyserUnavailable = false;
    let pendingResumes = 0;
    const resumeAudio = () => {
      if (!audioCtx) return Promise.resolve();
      pendingResumes++;
      // Queue every resume so a preceding asynchronous suspend cannot win.
      return audioCtx.resume().finally(() => {
        pendingResumes--;
        syncAudioState();
      });
    };
    const setupAnalyser = () => {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      // file:// media can play natively but becomes silent when routed through
      // MediaElementAudioSource (opaque-origin CORS). HTTP previews get real EQ.
      if (!Ctx || window.location.protocol === "file:") return Promise.resolve();
      if (analyserUnavailable) return resumeAudio();
      if (!audioCtx) {
        try {
          audioCtx = new Ctx();
          on(audioCtx, "statechange", () => syncAudioState());
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 2048;
          analyser.minDecibels = -90;
          analyser.maxDecibels = -15;
          analyser.smoothingTimeConstant = 0.15;
          freq = new Uint8Array(analyser.frequencyBinCount);
          waveform = new Uint8Array(analyser.fftSize);
          const binHz = audioCtx.sampleRate / analyser.fftSize;
          // Logarithmic bands separate bass, voices and treble instead of
          // sampling one widely spaced bin per bar.
          const lowHz = 45, highHz = Math.min(16000, audioCtx.sampleRate / 2);
          bands = bars.map((_, i) => {
            const start = Math.max(1, Math.floor(lowHz * (highHz / lowHz) ** (i / bars.length) / binHz));
            const end = Math.min(freq.length, Math.max(start + 1, Math.ceil(lowHz * (highHz / lowHz) ** ((i + 1) / bars.length) / binHz)));
            return { start, end };
          });
          srcNode = audioCtx.createMediaElementSource(bgMusic);
          srcNode.connect(analyser);
          analyser.connect(audioCtx.destination);
        } catch {
          // If Web Audio is unavailable, the native player must still work.
          analyserUnavailable = true;
          analyser = null;
          freq = null;
          waveform = null;
          if (srcNode) {
            srcNode.disconnect();
            srcNode.connect(audioCtx.destination);
          } else {
            if (audioCtx) void audioCtx.close().catch(() => {});
            audioCtx = null;
          }
        }
      }
      // Always queue resume, including if a previous pause is still suspending.
      return resumeAudio();
    };

    const bars = eqEl ? $$("i", eqEl) : [];
    const REST_LEVEL = 0.055;
    const levels = new Float32Array(bars.length).fill(REST_LEVEL);
    const echoes = new Float32Array(bars.length).fill(REST_LEVEL);
    const peaks = new Float32Array(bars.length).fill(REST_LEVEL);
    const peakHolds = new Float32Array(bars.length);
    const previousBandEnergy = new Float32Array(bars.length);
    const previousBars = new Array(bars.length).fill("");
    let hasSpectrum = false;
    let vizRAF = 0;
    let vizTimer = 0;
    let lastAnimationFrame = 0;
    let lastFrame = 0;
    let lastAccentFrame = 0;
    let previousProgress = "";
    let previousSeekValue = "";
    let previousSeekDisabled = null;
    let previousTimeText = "";
    let previousSeekText = "";
    let previousEnergy = "";
    let previousKick = "";
    let lastBeat = 0;
    let bassAverage = 0;
    let rmsAverage = 0;
    let glowEnergy = 0;
    let kick = 0;

    // One small, pixel-ratio-capped canvas replaces dozens of per-frame style
    // writes. Keep the HTML bars as a fallback if Canvas 2D is unavailable.
    let spectrumCanvas = null, spectrumContext = null, canvasUnavailable = false;
    let spectrumWidth = 0, spectrumHeight = 0, spectrumDpr = 0;
    let spectrumDirty = true;
    let canvasVisible = false;
    let meterVisible = !window.IntersectionObserver;
    let spectrumInk = "";
    let spectrumGradient = null;
    let segmentPattern = null;
    let spectrumFloor = 0, spectrumTravel = 0, spectrumStep = 0, spectrumBarWidth = 0;
    const columnPositions = new Float64Array(bars.length);
    const setSpectrumSize = (width, height) => {
      if (width === spectrumWidth && height === spectrumHeight) return;
      spectrumWidth = width; spectrumHeight = height; spectrumDirty = true;
    };
    const measureSpectrum = () => {
      // Use layout pixels so the backing store stays sharp at different zoom levels.
      const style = window.getComputedStyle(eqEl);
      setSpectrumSize(Number.parseFloat(style.width) || eqEl.clientWidth, Number.parseFloat(style.height) || eqEl.clientHeight);
    };

    const prepareSpectrum = () => {
      if (canvasUnavailable || !eqEl) return false;
      if (!spectrumCanvas) {
        spectrumCanvas = document.createElement("canvas");
        spectrumCanvas.className = "eqCanvas";
        spectrumCanvas.setAttribute("aria-hidden", "true");
        spectrumContext = spectrumCanvas.getContext("2d");
        if (!spectrumContext) { canvasUnavailable = true; return false; }
        eqEl.appendChild(spectrumCanvas);
        measureSpectrum();
        if (window.ResizeObserver) {
          new ResizeObserver(entries => {
            const box = entries[0].contentRect;
            setSpectrumSize(box.width, box.height);
          }).observe(eqEl);
        } else {
          on(window, "resize", measureSpectrum, { passive: true });
        }
      }
      const dpr = Math.min(window.devicePixelRatio || 1, constrainedDevice || !finePointerQuery.matches ? 1.5 : 2);
      if (spectrumDirty || spectrumDpr !== dpr) {
        spectrumDpr = dpr; spectrumDirty = false;
        spectrumCanvas.width = Math.max(1, Math.round(spectrumWidth * dpr));
        spectrumCanvas.height = Math.max(1, Math.round(spectrumHeight * dpr));
        spectrumContext.setTransform(dpr, 0, 0, dpr, 0, 0);
        spectrumFloor = spectrumHeight - 3;
        spectrumTravel = spectrumFloor - 2;
        spectrumStep = spectrumWidth / bars.length;
        spectrumBarWidth = Math.max(1, spectrumStep - (spectrumWidth < 150 ? 1 : 1.8));
        for (let column = 0; column < bars.length; column++) {
          columnPositions[column] = column * spectrumStep + (spectrumStep - spectrumBarWidth) / 2;
        }
        spectrumInk = getComputedStyle(eqEl).getPropertyValue("--accent").trim() || "#ff663a";
        spectrumGradient = spectrumContext.createLinearGradient(0, spectrumHeight, 0, 0);
        spectrumGradient.addColorStop(0, spectrumInk);
        spectrumGradient.addColorStop(0.7, spectrumInk);
        spectrumGradient.addColorStop(1, "#f4f1e9");
        // Segment gaps are static. Rasterize one strip on resize, then reuse it
        // for every column instead of painting each tiny gap on every frame.
        const strip = document.createElement("canvas");
        strip.width = 1; strip.height = Math.max(1, Math.ceil(spectrumHeight));
        const stripContext = strip.getContext("2d");
        segmentPattern = null;
        if (stripContext) {
          stripContext.fillStyle = "#181818";
          for (let y = spectrumHeight - 9; y > 0; y -= 3.5) stripContext.fillRect(0, y, 1, 0.7);
          segmentPattern = spectrumContext.createPattern(strip, "repeat");
        }
      }
      if (!canvasVisible) { eqEl.classList.add("is-canvas"); canvasVisible = true; }
      return true;
    };

    const renderSpectrum = () => {
      if (!prepareSpectrum()) {
        for (let i = 0; i < bars.length; i++) {
          const value = `scaleY(${levels[i].toFixed(3)})`;
          if (value !== previousBars[i]) { bars[i].style.transform = value; previousBars[i] = value; }
        }
        return;
      }
      const ctx = spectrumContext;
      const floor = spectrumFloor;
      ctx.clearRect(0, 0, spectrumWidth, spectrumHeight);
      for (let column = 0; column < levels.length; column++) {
        const x = columnPositions[column];
        const height = levels[column] * spectrumTravel;
        const top = floor - height;
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = spectrumInk;
        ctx.fillRect(x, floor - echoes[column] * spectrumTravel, spectrumBarWidth, echoes[column] * spectrumTravel);
        ctx.globalAlpha = 1;
        ctx.fillStyle = spectrumGradient;
        ctx.fillRect(x, top, spectrumBarWidth, Math.max(1, height));
        if (segmentPattern) {
          ctx.fillStyle = segmentPattern;
          ctx.globalAlpha = 0.52;
          ctx.fillRect(x, top, spectrumBarWidth, height);
        }
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#f4f1e9";
        ctx.fillRect(x, floor - peaks[column] * spectrumTravel - 1, spectrumBarWidth, 1);
      }
      ctx.globalAlpha = 1;
    };

    const currentDuration = () => sourceIndex === idx && !bgMusic.error && Number.isFinite(bgMusic.duration) && bgMusic.duration > 0 ? bgMusic.duration : 0;
    const formatTime = time => {
      const seconds = Math.max(0, Math.floor(Number.isFinite(time) ? time : 0));
      const minutes = Math.floor(seconds / 60);
      return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
    };
    const paintProgress = ratio => {
      const value = `scaleX(${ratio.toFixed(4)})`;
      if (progress && value !== previousProgress) {
        progress.style.transform = value;
        previousProgress = value;
      }
    };
    const paintTime = (position, duration) => {
      const elapsed = formatTime(position);
      const timeText = `${elapsed} / ${formatTime(duration || TRACKS[idx - 1].seconds)}`;
      if (previousTimeText !== timeText) {
        trackTime.textContent = timeText;
        dockTime.textContent = elapsed;
        previousTimeText = timeText;
      }
      const seekText = duration > 0 ? timeText : "播放音乐后可调整进度";
      if (seekTrack && previousSeekText !== seekText) { seekTrack.setAttribute("aria-valuetext", seekText); previousSeekText = seekText; }
    };
    const updateProgress = () => {
      if (!pageActive) return;
      const duration = currentDuration();
      if (seekTrack && previousSeekDisabled !== !duration) { seekTrack.disabled = !duration; previousSeekDisabled = !duration; }
      if (!duration) scrubbing = false;
      if (scrubbing) return;
      const position = duration ? clamp(bgMusic.currentTime, 0, duration) : 0;
      const ratio = duration ? position / duration : 0;
      paintProgress(ratio);
      const seekValue = String(Math.round(ratio * 1000));
      if (seekTrack && previousSeekValue !== seekValue) { seekTrack.value = seekValue; previousSeekValue = seekValue; }
      paintTime(position, duration);
    };
    let lastMediaPosition = 0;
    const syncMediaPosition = (force = true) => {
      if (!mediaSession || typeof mediaSession.setPositionState !== "function") return;
      const now = performance.now();
      if (!force && now - lastMediaPosition < 1000) return;
      lastMediaPosition = now;
      const duration = currentDuration();
      try {
        if (duration && bgMusic.playbackRate > 0) {
          mediaSession.setPositionState({ duration, playbackRate: bgMusic.playbackRate, position: clamp(bgMusic.currentTime, 0, duration) });
        } else mediaSession.setPositionState();
      } catch {}
    };
    const seekTo = position => {
      const duration = currentDuration();
      if (!duration || !Number.isFinite(position)) return;
      try { bgMusic.currentTime = clamp(position, 0, duration); } catch { return; }
      updateProgress();
      syncMediaPosition();
    };
    on(seekTrack, "input", () => {
      const duration = currentDuration();
      if (!duration) return;
      scrubbing = true;
      previousSeekValue = seekTrack.value;
      const ratio = clamp(Number(seekTrack.value) / 1000, 0, 1);
      paintProgress(ratio);
      paintTime(ratio * duration, duration);
    });
    on(seekTrack, "change", () => {
      scrubbing = false;
      seekTo(Number(seekTrack.value) / 1000 * currentDuration());
    });
    const cancelScrub = () => { scrubbing = false; updateProgress(); };
    on(seekTrack, "pointercancel", cancelScrub);
    on(seekTrack, "blur", cancelScrub);

    const stopViz = (resetSpectrum = false) => {
      cancelAnimationFrame(vizRAF);
      clearTimeout(vizTimer);
      vizRAF = 0;
      vizTimer = 0;
      lastAnimationFrame = 0;
      lastFrame = 0;
      lastAccentFrame = 0;
      kick = 0;
      bassAverage = 0;
      rmsAverage = 0;
      glowEnergy = 0;
      dock.classList.remove("visual-active");
      if (eqEl) eqEl.dataset.state = hasSpectrum && !resetSpectrum ? "frozen" : "idle";
      if (previousEnergy !== "0") toggleBtn.style.setProperty("--energy", "0");
      if (previousKick !== "0") toggleBtn.style.setProperty("--kick", "0");
      previousEnergy = previousKick = "0";
      // A pause preserves the exact last rendered spectrum. Only a new track
      // or a failed source clears it, so there is no fabricated resting chart.
      if (hasSpectrum && !resetSpectrum) return;
      hasSpectrum = false;
      if (eqEl) eqEl.classList.remove("is-canvas");
      canvasVisible = false;
      if (spectrumContext) spectrumContext.clearRect(0, 0, spectrumWidth, spectrumHeight);
      for (let i = 0; i < bars.length; i++) {
        if (previousBars[i]) bars[i].style.removeProperty("transform");
        levels[i] = REST_LEVEL;
        echoes[i] = peaks[i] = REST_LEVEL;
        peakHolds[i] = 0;
        previousBandEnergy[i] = 0;
        previousBars[i] = "";
      }
    };

    // The local spectrum remains responsive in both motion modes; large-area
    // motion is disabled when reduced motion is requested.
    const canVisualize = () => pageActive && meterVisible && !bgMusic.paused && !bgMusic.ended && !buffering && audioCtx && audioCtx.state === "running" && analyser && freq && bars.length;
    const visualFrame = time => {
      vizRAF = 0;
      if (!canVisualize()) { stopViz(); return; }
      lastAnimationFrame = time;
      draw(time);
      vizRAF = requestAnimationFrame(visualFrame);
    };
    const watchVisualFrames = () => {
      vizTimer = 0;
      if (!canVisualize()) { stopViz(); return; }
      const time = performance.now();
      const stalled = time - lastAnimationFrame >= 150;
      // Keep the real RAF alive so normal browser scheduling resumes immediately.
      // A visible embedded preview still gets its bounded fallback when needed.
      if (stalled) draw(time);
      vizTimer = setTimeout(watchVisualFrames, stalled ? 34 : 150);
    };
    const scheduleViz = () => {
      // One low-frequency watchdog replaces creating/cancelling a timer per RAF.
      lastAnimationFrame = performance.now();
      vizRAF = requestAnimationFrame(visualFrame);
      vizTimer = setTimeout(watchVisualFrames, 150);
    };
    const draw = ts => {
      if (!canVisualize()) { stopViz(); return; }
      const frameInterval = motionQuery.matches || constrainedDevice || !finePointerQuery.matches ? 1000 / 30 : 1000 / 60;
      const elapsed = lastFrame ? ts - lastFrame : frameInterval;
      const reducedMotion = motionQuery.matches;
      if (lastFrame && elapsed < frameInterval - 1) return;
      lastFrame = ts;
      analyser.getByteFrequencyData(freq);
      analyser.getByteTimeDomainData(waveform);
      const dt = Math.min(elapsed, 64);
      let squareSum = 0;
      for (let i = 0; i < waveform.length; i++) {
        const sample = (waveform[i] - 128) / 128;
        squareSum += sample * sample;
      }
      const rms = Math.sqrt(squareSum / waveform.length);
      const signal = clamp(rms / 0.025, 0, 1);
      let flux = 0;
      let bass = 0;
      // All 28 bands share their attack/release time constants for this frame.
      // Compute the exact smoothing coefficients once instead of 28 exponentials.
      const attackBlend = 1 - Math.exp(-dt / (reducedMotion ? 14 : 8));
      const releaseBlend = 1 - Math.exp(-dt / (reducedMotion ? 95 : 65));

      for (let i = 0; i < bars.length; i++) {
        const start = bands[i].start, end = bands[i].end;
        let sum = 0, peak = 0;
        for (let bin = start; bin < end; bin++) { const value = freq[bin]; sum += value; if (value > peak) peak = value; }
        const value = (sum / (end - start) * 0.65 + peak * 0.35) / 255;
        const strength = Math.pow(clamp((value - 0.08) / 0.87, 0, 1), 1.9) * signal;
        const onset = Math.max(0, strength - previousBandEnergy[i]);
        flux += onset;
        if (i < 7) bass += strength / 7;
        previousBandEnergy[i] = strength;
        const punch = clamp(strength * (0.88 + kick * 0.18) + onset * 2.8, 0, 1);
        const target = REST_LEVEL + punch * (1 - REST_LEVEL);
        levels[i] += (target - levels[i]) * (target > levels[i] ? attackBlend : releaseBlend);
        echoes[i] = Math.max(levels[i], echoes[i] - dt / 720);
        if (levels[i] >= peaks[i]) { peaks[i] = levels[i]; peakHolds[i] = 110; }
        else if (peakHolds[i] > 0) peakHolds[i] -= dt;
        else peaks[i] = Math.max(levels[i], peaks[i] - dt / 460);
      }
      hasSpectrum = true;

      flux /= bars.length;
      const loudness = 1 - Math.exp(-rms * 3.5);
      glowEnergy += (loudness - glowEnergy) * (1 - Math.exp(-dt / 70));
      bassAverage += (bass - bassAverage) * (1 - Math.exp(-dt / 450));
      rmsAverage += (rms - rmsAverage) * (1 - Math.exp(-dt / 550));
      if (rms > 0.02 && ts - lastBeat > 190 && (flux > 0.018 || (bass > 0.2 && bass > bassAverage * 1.08 && rms > rmsAverage * 1.025))) {
        kick = reducedMotion ? 0.45 : 1;
        lastBeat = ts;
      } else {
        kick *= Math.exp(-dt / 150);
      }
      if (kick < 0.005) kick = 0;
      // CSS accents need less bandwidth than the small canvas. Quantize and
      // cap their paint-triggering writes at 25 Hz instead of every display frame.
      if (ts - lastAccentFrame >= 40) {
        lastAccentFrame = ts;
        const energy = (effectsEnabled && !reducedMotion ? glowEnergy : 0).toFixed(2);
        const pulse = effectsEnabled && !reducedMotion && kick ? kick.toFixed(2) : "0";
        if (energy !== previousEnergy) { toggleBtn.style.setProperty("--energy", energy); previousEnergy = energy; }
        if (pulse !== previousKick) { toggleBtn.style.setProperty("--kick", pulse); previousKick = pulse; }
      }
      renderSpectrum();
    };

    const syncViz = () => {
      if (!canVisualize()) { stopViz(); return; }
      if (eqEl) eqEl.dataset.state = "active";
      dock.classList.add("visual-active");
      if (!vizRAF && !vizTimer) scheduleViz();
    };

    const syncAudioState = () => {
      if (!audioCtx) return;
      if (audioCtx.state === "running") { syncViz(); return; }
      stopViz();
      if (wantsPlayback && !bgMusic.paused && (audioCtx.state === "interrupted" || pendingResumes === 0)) {
        interrupted = true;
        wantsPlayback = false;
        operation++;
        bgMusic.pause();
        setPlayingUI(false);
        setHint("已中断，点播放继续");
      }
    };

    const failPlayback = () => {
      if (failed) return;
      failed = true;
      wantsPlayback = false;
      operation++;
      bgMusic.pause();
      if (audioCtx) void audioCtx.suspend().catch(() => {});
      setPlayingUI(false);
      stopViz(true);
      setHint("播放出错，请重试");
      toast("这首音乐暂时无法播放，请重试或切换下一首");
    };

    const updateMediaMetadata = () => {
      if (!mediaSession || typeof window.MediaMetadata !== "function") return;
      const track = TRACKS[idx - 1];
      try { mediaSession.metadata = new window.MediaMetadata({ title: track.title, artist: track.artist }); } catch {}
    };

    const play = async () => {
      const request = ++operation;
      wantsPlayback = true;
      failed = false;
      interrupted = false;
      buffering = false;
      setHint("加载中…");
      setPlayingUI(true);
      if (sourceIndex !== idx || bgMusic.error) {
        sourceIndex = idx;
        bgMusic.src = `${idx}.mp3`;
      }
      updateMediaMetadata();
      try {
        // Start both in the user gesture; awaiting resume first can lose activation.
        const ready = setupAnalyser();
        const started = bgMusic.play();
        await Promise.all([ready, started]);
        if (request !== operation || !wantsPlayback) return;
        setHint("正在播放");
        syncViz();
      } catch {
        // load()/pause()/rapid next clicks may abort an obsolete play promise.
        if (request === operation && wantsPlayback) failPlayback();
      }
    };

    const pause = () => {
      wantsPlayback = false;
      interrupted = false;
      operation++;
      bgMusic.pause();
      setPlayingUI(false);
      stopViz();
      updateProgress();
      setHint("已暂停");
    };

    const syncPlaylistSelection = () => {
      for (let i = 0; i < playlistButtons.length; i++) {
        const selected = i + 1 === idx;
        playlistButtons[i].classList.toggle("is-current", selected);
        playlistButtons[i].setAttribute("aria-current", String(selected));
      }
    };

    const setTrack = (index, autoplay = false) => {
      operation++;
      wantsPlayback = false;
      failed = false;
      interrupted = false;
      bgMusic.pause();
      stopViz(true);
      idx = ((index - 1) % TOTAL_TRACKS + TOTAL_TRACKS) % TOTAL_TRACKS + 1;
      // A paused selection must not retain the previous song's seekable metadata
      // or download. Assign the new source only in the explicit play path.
      if (sourceIndex && sourceIndex !== idx) {
        sourceIndex = 0;
        bgMusic.removeAttribute("src");
        bgMusic.load();
      }
      scrubbing = false;
      buffering = false;
      storage.setItem("trackIndex", String(idx));
      const track = TRACKS[idx - 1];
      trackArtist.textContent = track.artist;
      for (let i = 0; i < bars.length; i++) bars[i].style.setProperty("--preview-height", track.preview[i] / 100);
      trackNumber.textContent = `${String(idx).padStart(2, "0")} / ${TOTAL_TRACKS}`;
      if (trackName) {
        trackName.textContent = track.title;
        trackName.title = `${track.title} — ${track.artist} · 打开歌单与播放设置`;
        trackName.setAttribute("aria-label", `${track.title}，打开歌单与播放设置`);
      }
      syncPlaylistSelection();
      updateProgress();
      syncMediaPosition();
      setPlayingUI(false);
      setHint("待播放");
      if (autoplay) void play();
    };

    const focusControl = (element, preventScroll = false) => {
      if (!element || typeof element.focus !== "function") return;
      try { element.focus({ preventScroll }); } catch { element.focus(); }
    };
    const finishPlaylist = () => {
      if (!playlistOpen) return;
      playlistOpen = false;
      trackName.setAttribute("aria-expanded", "false");
      queueButton.setAttribute("aria-expanded", "false");
      document.documentElement.classList.remove("playlist-open");
      playlistDialog.removeAttribute("data-open");
      if (playlistShade) playlistShade.hidden = true;
      if (!nativeModal) playlistDialog.removeAttribute("open");
      for (const state of fallbackSiblings) {
        if (state.inert === null) state.element.removeAttribute("inert");
        else state.element.setAttribute("inert", state.inert);
        if (state.hidden === null) state.element.removeAttribute("aria-hidden");
        else state.element.setAttribute("aria-hidden", state.hidden);
      }
      fallbackSiblings = [];
      nativeModal = false;
      focusControl(playlistOpener, true);
    };
    const closePlaylist = () => {
      if (!playlistOpen) return;
      if (nativeModal && playlistDialog.open && typeof playlistDialog.close === "function") playlistDialog.close();
      finishPlaylist();
    };
    const openPlaylist = event => {
      if (!playlistDialog || playlistOpen) return;
      playlistOpener = event.currentTarget;
      playlistOpen = true;
      nativeModal = false;
      playlistDialog.setAttribute("role", "dialog");
      playlistDialog.setAttribute("aria-modal", "true");
      trackName.setAttribute("aria-expanded", "true");
      queueButton.setAttribute("aria-expanded", "true");
      document.documentElement.classList.add("playlist-open");
      updateProgress();
      if (typeof playlistDialog.showModal === "function") {
        try { playlistDialog.showModal(); nativeModal = true; } catch {}
      }
      if (!nativeModal) {
        playlistDialog.setAttribute("open", "");
        playlistDialog.setAttribute("data-open", "true");
        if (playlistShade) playlistShade.hidden = false;
        // Unknown <dialog> elements need both focus containment and background
        // semantics. Preserve existing attributes exactly when the panel closes.
        fallbackSiblings = Array.from(document.body.children)
          .filter(element => element !== playlistDialog && element !== playlistShade && !element.contains(playlistDialog))
          .map(element => ({ element, inert: element.getAttribute("inert"), hidden: element.getAttribute("aria-hidden") }));
        for (const state of fallbackSiblings) {
          state.element.setAttribute("inert", "");
          state.element.setAttribute("aria-hidden", "true");
        }
      }
      focusControl(playlistButtons[idx - 1] || closePlaylistBtn);
    };

    if (playlistList) {
      const fragment = document.createDocumentFragment();
      for (let number = 1; number <= TOTAL_TRACKS; number++) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "playlistTrack";
        const track = TRACKS[number - 1];
        const position = document.createElement("span");
        position.className = "listNumber";
        position.textContent = String(number).padStart(2, "0");
        position.setAttribute("aria-hidden", "true");
        const info = document.createElement("span");
        const title = document.createElement("span");
        title.className = "listTitle";
        title.textContent = track.title;
        const artist = document.createElement("span");
        artist.className = "listArtist";
        artist.textContent = track.artist;
        info.append(title, artist);
        button.append(position, info);
        button.title = `${track.title} — ${track.artist}`;
        on(button, "click", () => {
          if (number !== idx) setTrack(number, true);
          else if (bgMusic.paused && !wantsPlayback) void play();
          closePlaylist();
        });
        playlistButtons.push(button);
        fragment.appendChild(button);
      }
      playlistList.appendChild(fragment);
    }
    on(trackName, "click", openPlaylist);
    on(queueButton, "click", openPlaylist);
    on(closePlaylistBtn, "click", closePlaylist);
    on(playlistShade, "click", closePlaylist);
    on(playlistDialog, "cancel", event => { event.preventDefault(); closePlaylist(); });
    on(playlistDialog, "close", () => { if (!playlistDialog.open) finishPlaylist(); });
    on(playlistDialog, "click", event => {
      if (event.target !== playlistDialog) return;
      const box = playlistDialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closePlaylist();
    });
    on(document, "click", event => {
      if (!playlistOpen || nativeModal || playlistDialog.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      closePlaylist();
    }, true);
    on(document, "keydown", event => {
      if (!playlistOpen) return;
      if (event.key === "Escape") { event.preventDefault(); closePlaylist(); return; }
      if (event.key !== "Tab") return;
      const controls = $$("button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])", playlistDialog)
        .filter(element => !element.hidden && element.getClientRects().length);
      if (!controls.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls[controls.length - 1];
      const outside = !playlistDialog.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || outside)) { event.preventDefault(); focusControl(last); }
      else if (!event.shiftKey && (document.activeElement === last || outside)) { event.preventDefault(); focusControl(first); }
    });
    on(document, "focusin", event => {
      if (playlistOpen && !playlistDialog.contains(event.target)) focusControl(playlistButtons[idx - 1] || closePlaylistBtn);
    });

    if (mediaSession && typeof mediaSession.setActionHandler === "function") {
      const actions = {
        play: () => { void play(); },
        pause,
        stop: () => { pause(); seekTo(0); },
        previoustrack: () => setTrack(idx - 1, true),
        nexttrack: () => setTrack(idx + 1, true),
        seekto: details => seekTo(details.seekTime),
        seekbackward: details => seekTo(bgMusic.currentTime - (Number.isFinite(details.seekOffset) ? details.seekOffset : 10)),
        seekforward: details => seekTo(bgMusic.currentTime + (Number.isFinite(details.seekOffset) ? details.seekOffset : 10)),
      };
      for (const action of Object.keys(actions)) {
        try { mediaSession.setActionHandler(action, actions[action]); } catch {}
      }
    }

    const togglePlayback = () => {
      if (wantsPlayback || !bgMusic.paused) pause();
      else void play();
    };
    on(toggleBtn, "click", togglePlayback);
    on(heroPlay, "click", togglePlayback);
    on(nextBtn, "click", () => { setTrack(idx + 1, true); });
    on(bgMusic, "play", () => {
      if (bgMusic.paused) return;
      wantsPlayback = true;
      setPlayingUI(true);
      if (audioCtx && audioCtx.state !== "running") void resumeAudio().catch(() => {});
    });
    on(bgMusic, "playing", () => {
      if (bgMusic.paused) return;
      buffering = false;
      setHint("正在播放");
      syncViz();
    });
    on(bgMusic, "pause", () => {
      if (!bgMusic.paused) return;
      // A natural end queues pause before ended; retain its intent so only
      // active listening advances. Seeking a paused song to End stays paused.
      const naturalEnd = bgMusic.ended && wantsPlayback;
      if (!naturalEnd) { wantsPlayback = false; operation++; }
      setPlayingUI(false);
      stopViz();
      updateProgress();
      syncMediaPosition();
      if (audioCtx) void audioCtx.suspend().catch(() => {});
      if (!failed && !naturalEnd) setHint(interrupted ? "已中断，点播放继续" : "已暂停");
    });
    on(bgMusic, "waiting", () => {
      if (!wantsPlayback) return;
      buffering = true;
      setHint("缓冲中…");
      stopViz();
    });
    on(bgMusic, "timeupdate", () => { updateProgress(); syncMediaPosition(false); });
    for (const event of ["loadedmetadata", "durationchange", "seeked", "emptied", "ratechange"]) {
      on(bgMusic, event, () => { updateProgress(); syncMediaPosition(); });
    }
    on(bgMusic, "ended", () => {
      if (wantsPlayback) setTrack(idx + 1, true);
      else { setPlayingUI(false); updateProgress(); }
    });
    on(bgMusic, "error", () => {
      // load() clears MediaError when a new track supersedes an old resource.
      // A queued event must not turn that healthy replacement into a failure.
      if (bgMusic.error && sourceIndex === idx) failPlayback();
    });

    if (window.IntersectionObserver && eqEl) {
      const observer = new IntersectionObserver(entries => {
        meterVisible = entries[entries.length - 1].isIntersecting;
        syncViz();
      });
      observer.observe(eqEl);
    }
    on(document, "moodchange", () => {
      spectrumDirty = true;
      if (hasSpectrum && pageActive && meterVisible && bgMusic.paused) renderSpectrum();
    });
    on(motionQuery, "change", () => { stopViz(); syncViz(); });
    on(document, "visibilitychange", () => {
      pageActive = !document.hidden;
      scrubbing = false;
      updateProgress();
      syncViz();
    });
    on(window, "pagehide", () => { pageActive = false; scrubbing = false; stopViz(); });
    on(window, "pageshow", () => { pageActive = !document.hidden; updateProgress(); syncViz(); });

    setTrack(idx);
  };

  // ---------- init ----------
  const init = () => {
    setupEffects();
    for (const button of moodButtons) on(button, "click", () => setMood(button.dataset.moodBtn));
    setMood(storage.getItem("mood"), false);

    const promptTitle = $("#promptTitle");
    const promptNote = $("#promptNote");
    const showPrompt = choices => {
      const prompt = pick(choices);
      promptTitle.textContent = prompt.t;
      promptNote.textContent = prompt.s;
    };
    on($("#ideaBtn"), "click", () => showPrompt(IDEAS));
    on($("#funQBtn"), "click", () => showPrompt(FUN_Q));
    on($("#funCBtn"), "click", () => showPrompt(FUN_C));
    on($("#funCopyBtn"), "click", async () => {
      if (await copyText(`${promptTitle.textContent}\n${promptNote.textContent}`)) toast("已复制话题卡");
    });
    on($("#copyLineBtn"), "click", async () => {
      if (await copyText(pick(OPENERS))) toast("已复制开场白");
    });

    createMusic();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
