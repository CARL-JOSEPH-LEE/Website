(() => {
  "use strict";
  const spectrumURL = document.currentScript.dataset.spectrum;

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
  const rand = (a, b) => a + Math.random() * (b - a);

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
    { t: "夜市散步", s: "边走边聊，走累了就坐下来听歌。" },
    { t: "咖啡馆坐一会儿", s: "你点你喜欢的，我负责认真听你说话。" },
    { t: "书店 + 随手挑一本书", s: "翻到喜欢的句子就念给对方听。" },
    { t: "海边 / 公园走走", s: "不打卡，只放松，享受自然之美。" },
    { t: "小众展览 / 博物馆", s: "看不懂也没关系，吐槽也很可爱。" },
    { t: "一局围棋", s: "输了的请一杯奶茶。赢了的也请😄" },
    { t: "听歌交换：你一首我一首", s: "欣赏彼此欣赏的曲子。" },
  ];

  const OPENERS = [
    "我有个小问题：你更喜欢海边、书店还是夜市？",
    "周末想不想一起走走？我带路，你带心情。",
    "我想收一首你的私藏歌：你愿意分享吗？",
    "你今天心情是什么颜色？我想听你讲。",
    "如果我们去喝咖啡，你会点甜的还是苦的？",
  ];

  const FUN_Q = [
    { t: "如果我们现在就在同一座城市…", s: "你会选：咖啡 / 散步 / 书店？" },
    { t: "你最吃哪种“被喜欢”的方式？", s: "被夸 / 被记住细节 / 被照顾情绪？" },
    { t: "我想偷一个你的“幸福小习惯”", s: "比如：睡前歌单、散步路线、最爱的甜点？" },
    { t: "给你一个超能力按钮", s: "按下去能立刻拥有：好心情 / 好运气 / 好睡眠，你选哪一个？" },
    { t: "你觉得最理想的约会是怎样的？", s: "在家窝着 / 出门探索 / 或是其他？" },
    { t: "你更喜欢怎样的聊天方式？", s: "深度谈心 / 轻松闲聊 / 亦或是互相调侃？" },
    { t: "如果可以拥有一种超能力", s: "你希望是隐身 / 瞬间移动 / 还是读懂别人心思？" },
    { t: "你最难忘的一首歌是哪首？", s: "它背后有什么特别的故事吗？" },
  ];

  const FUN_C = [
    { t: "心动挑战：用一句话夸TA", s: "要求：不夸外貌，夸“气质/性格/细节”。" },
    { t: "心动挑战：发给TA一首歌", s: "备注一句：‘这首歌让我想到你某个瞬间。’" },
    { t: "心动挑战：问TA一个选择题", s: "‘奶茶 or 咖啡？夜景 or 书店？’" },
    { t: "心动挑战：制造一个小期待", s: "‘下次见面我带一个小礼物，但你得先猜是什么。’" },
    { t: "心动挑战：分享一个小秘密", s: "‘我有一个小秘密，只告诉你一个人。’" },
    { t: "心动挑战：发送一张照片", s: "‘这张照片让我想起了你。’" },
    { t: "心动挑战：一起听一首歌", s: "‘我们现在同时听这首歌，感受同步的心跳。’" },
    { t: "心动挑战：写一封简短信件", s: "‘不需要很长，只需要真诚。’" },
  ];

  // ---------- mood ----------
  const moodMsg = {
    sweet: "切到「甜 · 粉色」",
    cool:  "切到「酷 · 紫夜」",
    soft:  "切到「柔 · 蓝绿」",
  };
  const moodThemeColors = { sweet: "#1b0614", cool: "#05051d", soft: "#02181b" };
  const themeColorMeta = $('meta[name="theme-color"]');

  const moodButtons = $$("[data-mood-btn]");
  const setMood = (value, announce = true) => {
    const m = Object.prototype.hasOwnProperty.call(moodMsg, value) ? value : "sweet";
    document.documentElement.dataset.mood = m;
    document.body.dataset.mood = m;
    if (themeColorMeta) themeColorMeta.setAttribute("content", moodThemeColors[m]);
    if (announce) storage.setItem("mood", m);
    for (const button of moodButtons) button.setAttribute("aria-pressed", String(button.dataset.moodBtn === m));
    if (announce) toast(moodMsg[m]);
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

  const detectFlexGap = () => {
    const probe = document.createElement("div");
    probe.className = "gapProbe";
    probe.setAttribute("aria-hidden", "true");
    probe.appendChild(document.createElement("i"));
    probe.appendChild(document.createElement("i"));
    document.body.appendChild(probe);
    document.documentElement.classList.toggle("no-flex-gap", probe.scrollHeight !== 3);
    probe.remove();
  };

  // ---------- falling hearts: compositor animations, viewport-sized budget ----------
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const constrainedDevice = !!((navigator.connection && navigator.connection.saveData)
    || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4));
  let effectsEnabled = document.documentElement.dataset.effects !== "off";

  const setupEffects = () => {
    const toggle = $("#effectsToggle");
    const hint = $(".effectsSetting small");
    const apply = (enabled, announce = false) => {
      effectsEnabled = enabled;
      document.documentElement.dataset.effects = enabled ? "on" : "off";
      if (toggle) toggle.checked = enabled;
      if (hint) hint.textContent = enabled ? "爱心、光环与轻微倾斜" : "已关闭装饰，音乐频谱保留";
      if (announce) {
        storage.setItem("effects", enabled ? "on" : "off");
        document.dispatchEvent(new Event("effectschange"));
      }
    };
    apply(effectsEnabled);
    on(toggle, "change", () => apply(toggle.checked, true));
  };

  const createHearts = () => {
    const layer = document.createElement("div");
    layer.className = "heartsLayer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    let resizeTimer = 0;
    let pageActive = !document.hidden;

    const sync = () => {
      layer.classList.toggle("is-paused", !pageActive || !effectsEnabled);
      if (!effectsEnabled) {
        while (layer.lastChild) layer.lastChild.remove();
        return;
      }
      if (!pageActive) return;

      const compact = !finePointerQuery.matches;
      // Emoji layers cost physical pixels as well as nodes. A modest density
      // retains the falling-heart field without dozens of full-rate GPU layers.
      const pixelCost = Math.sqrt(Math.min(window.devicePixelRatio || 1, 3));
      const density = window.innerWidth * window.innerHeight / (20000 * pixelCost);
      const lighter = constrainedDevice || motionQuery.matches;
      const count = lighter
        ? clamp(Math.round(density * 0.6), compact ? 6 : 10, compact ? 14 : 28)
        : clamp(Math.round(density), compact ? 12 : 20, compact ? 24 : 56);
      if (count === layer.childElementCount) return;
      while (layer.childElementCount > count) layer.lastElementChild.remove();
      const fragment = document.createDocumentFragment();
      for (let i = layer.childElementCount; i < count; i++) {
        const heart = document.createElement("span");
        heart.className = "heartDrop";
        heart.textContent = "❤️";
        heart.style.left = `${rand(-5, 105).toFixed(2)}vw`;
        heart.style.animationDuration = `${rand(9, 18).toFixed(2)}s`;
        heart.style.animationDelay = `${rand(-18, 0).toFixed(2)}s`;
        heart.style.setProperty("--scale", rand(0.7, 1.3).toFixed(2));
        fragment.appendChild(heart);
      }
      layer.appendChild(fragment);
    };

    on(window, "resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sync, 160);
    }, { passive: true });
    on(document, "visibilitychange", () => { pageActive = !document.hidden; sync(); });
    on(window, "pagehide", () => {
      pageActive = false;
      clearTimeout(resizeTimer);
      sync();
    });
    on(window, "pageshow", () => { pageActive = !document.hidden; sync(); });
    on(finePointerQuery, "change", sync);
    on(motionQuery, "change", sync);
    on(document, "effectschange", sync);
    sync();
  };

  // Reserve the actual player height (including wrapped titles) for the footer,
  // keyboard focus and newly revealed answers. No work on scroll or pointermove.
  const setupLayout = () => {
    const dock = $("#musicDock");
    const profile = $(".profileCard");
    if (!window.ResizeObserver || !dock || !profile) return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const borderBox = entry.borderBoxSize;
        const box = borderBox && (borderBox[0] || borderBox);
        const height = Math.ceil(box ? box.blockSize : entry.target.offsetHeight);
        if (entry.target === dock) {
          document.body.style.setProperty("--player-space", `calc(${height + 36}px + var(--safeB))`);
        } else profile.style.setProperty("--profile-height", `${height}px`);
      }
    });
    observer.observe(dock);
    observer.observe(profile);
  };

  // ---------- local volume and mute preferences ----------
  const setupVolume = bgMusic => {
    const volumeControl = $("#musicVolume");
    const volumeHint = $("#volumeHint");
    const muteBtn = $("#muteMusic");
    const savedVolume = storage.getItem("musicVolume");
    const parsedVolume = savedVolume && savedVolume.trim() ? Number(savedVolume) : NaN;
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
  };

  // ---------- playlist: allocate controls and focus handlers on first open ----------
  const createPlaylist = (trackName, tracks, currentIndex, selectTrack) => {
    const playlistDialog = $("#playlistDialog");
    const playlistShade = $("#playlistShade");
    const playlistList = $("#playlistList");
    const closePlaylistBtn = $("#closePlaylist");
    let playlistOpen = false;
    let nativeModal = false;
    let fallbackSiblings = [];
    const playlistButtons = [];
    const TOTAL_TRACKS = tracks.length;
    let selectedButton, focusButton;
    const setPlaylistTabStop = button => {
      if (focusButton === button) return;
      if (focusButton) focusButton.tabIndex = -1;
      button.tabIndex = 0;
      focusButton = button;
    };
    const syncPlaylistSelection = () => {
      const current = playlistButtons[currentIndex() - 1];
      if (!current || current === selectedButton) return;
      if (selectedButton) {
        selectedButton.classList.remove("is-current");
        selectedButton.removeAttribute("aria-current");
      }
      selectedButton = current;
      current.classList.add("is-current");
      current.setAttribute("aria-current", "true");
      if (!playlistOpen) setPlaylistTabStop(current);
    };

    const focusControl = (element, preventScroll = false) => {
      if (!element || typeof element.focus !== "function") return;
      try { element.focus({ preventScroll }); } catch { element.focus(); }
    };
    const finishPlaylist = () => {
      if (!playlistOpen) return;
      playlistOpen = false;
      if (trackName) trackName.setAttribute("aria-expanded", "false");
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
      focusControl(trackName, true);
    };
    const closePlaylist = () => {
      if (!playlistOpen) return;
      if (nativeModal && playlistDialog.open && typeof playlistDialog.close === "function") playlistDialog.close();
      finishPlaylist();
    };
    const populatePlaylist = () => {
      if (!playlistList || playlistButtons.length) return;
      const fragment = document.createDocumentFragment();
      for (let number = 1; number <= TOTAL_TRACKS; number++) {
        const button = document.createElement("button");
        button.type = "button";
        button.tabIndex = -1;
        button.className = "playlistTrack";
        const track = tracks[number - 1];
        button.dataset.track = String(number);
        const title = document.createElement("span");
        title.className = "songTitle";
        title.textContent = track.title;
        const artist = document.createElement("small");
        artist.className = "songArtist";
        artist.textContent = track.artist;
        button.append(title, artist);
        button.title = `${track.title} — ${track.artist}`;
        playlistButtons.push(button);
        fragment.appendChild(button);
      }
      playlistList.appendChild(fragment);
      syncPlaylistSelection();
    };
    const openPlaylist = () => {
      if (!playlistDialog || playlistOpen) return;
      populatePlaylist();
      setPlaylistTabStop(playlistButtons[currentIndex() - 1]);
      playlistOpen = true;
      nativeModal = false;
      playlistDialog.setAttribute("role", "dialog");
      playlistDialog.setAttribute("aria-modal", "true");
      if (trackName) trackName.setAttribute("aria-expanded", "true");
      document.documentElement.classList.add("playlist-open");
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
      focusControl(playlistButtons[currentIndex() - 1] || closePlaylistBtn);
    };

    on(playlistList, "focusin", event => {
      const button = event.target.closest("button[data-track]");
      if (button) setPlaylistTabStop(button);
    });
    on(playlistList, "click", event => {
      const button = event.target.closest("button[data-track]");
      if (!button) return;
      selectTrack(Number(button.dataset.track));
      closePlaylist();
    });
    on(playlistList, "keydown", event => {
      const button = event.target.closest("button[data-track]");
      if (!button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const index = Number(button.dataset.track) - 1;
      let next;
      switch (event.key) {
        case "ArrowRight": next = index + 1; break;
        case "ArrowLeft": next = index - 1; break;
        case "ArrowDown": next = index + 2; break;
        case "ArrowUp": next = index - 2; break;
        case "Home": next = 0; break;
        case "End": next = TOTAL_TRACKS - 1; break;
        default: return;
      }
      event.preventDefault();
      focusControl(playlistButtons[clamp(next, 0, TOTAL_TRACKS - 1)]);
    });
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
      const controls = $$("button, input, a[href], [tabindex]", playlistDialog)
        .filter(element => element.tabIndex >= 0 && !element.disabled && !element.hidden && element.getClientRects().length);
      if (!controls.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls[controls.length - 1];
      const outside = !playlistDialog.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || outside)) { event.preventDefault(); focusControl(last); }
      else if (!event.shiftKey && (document.activeElement === last || outside)) { event.preventDefault(); focusControl(first); }
    });
    on(document, "focusin", event => {
      if (playlistOpen && !playlistDialog.contains(event.target)) focusControl(playlistButtons[currentIndex() - 1] || closePlaylistBtn);
    });
    return { open: openPlaylist, sync: syncPlaylistSelection };
  };

  // ---------- music: lazy audio, one bounded visual loop, cancellable playback ----------
  const createMusic = () => {
    const bgMusic = $("#bgMusic");
    const toggleBtn = $("#musicToggle");
    const nextBtn = $("#nextTrack");
    const trackName = $("#trackName");
    const caption = $(".trackCaption");
    const titleLine = $(".trackTitle");
    const editionLine = $(".trackEdition");
    const hint = $("#musicHint");
    const progress = $("#progress");
    const seekTrack = $("#seekTrack");
    const trackTime = $("#trackTime");
    const dockTime = $("#dockTime");
    const dock = $("#musicDock");
    const eqEl = $("#eq");
    if (!bgMusic || !toggleBtn || !dock) return;

    const TRACKS = $$("#musicLibrary a").map(link => ({
      title: link.textContent, artist: link.dataset.artist, src: link.getAttribute("href"),
    }));
    const TOTAL_TRACKS = TRACKS.length;
    if (!TOTAL_TRACKS) return;
    $("#trackCount").textContent = `${TOTAL_TRACKS} 首私藏，`;
    const savedIndex = Number(storage.getItem("trackIndex"));
    let idx = Number.isInteger(savedIndex) && savedIndex >= 1 && savedIndex <= TOTAL_TRACKS ? savedIndex : 1;
    let sourceIndex = 0;
    let operation = 0;
    let wantsPlayback = false;
    let failed = false;
    let interrupted = false;
    let playing = false;
    let pageActive = !document.hidden;
    let scrubbing = false;
    const mediaSession = "mediaSession" in navigator ? navigator.mediaSession : null;

    // No src, metadata request, AudioContext or decoding until the user plays.
    bgMusic.preload = "none";
    setupVolume(bgMusic);
    let playlist;

    const setHint = text => { if (hint && hint.textContent !== text) hint.textContent = text; };
    let previousPlaybackState;
    const setPlayingUI = active => {
      const state = active ? "playing" : (sourceIndex ? "paused" : "none");
      if (previousPlaybackState === state) return;
      previousPlaybackState = state;
      document.body.classList.toggle("is-playing", active);
      dock.classList.toggle("playing", active);
      toggleBtn.title = active ? "暂停音乐" : "播放音乐";
      toggleBtn.setAttribute("aria-label", toggleBtn.title);
      toggleBtn.setAttribute("aria-pressed", String(active));
      if (mediaSession) {
        try { mediaSession.playbackState = state; } catch {}
      }
    };

    let audioCtx = null;
    let analyser = null;
    let srcNode = null;
    let analyserUnavailable = false;
    let pendingResumes = 0;
    const resumeAudio = async () => {
      if (!audioCtx) return;
      const ctx = audioCtx;
      pendingResumes++;
      try {
        // Always queue resume: an earlier suspend may still be in flight.
        await ctx.resume();
      } catch {
        // A browser can permit HTML audio but refuse Web Audio. Before the
        // source is routed, this leaves native playback completely intact.
        if (ctx === audioCtx && !srcNode) disableAnalyser();
      } finally {
        pendingResumes--;
        if (ctx === audioCtx) syncAudioState();
      }
    };
    const disableAnalyser = () => {
      analyserUnavailable = true;
      analyser = null;
      const ctx = audioCtx;
      audioCtx = null;
      if (ctx) void ctx.close().catch(() => {});
    };
    const setupAnalyser = () => {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      // file:// media can play natively but becomes silent when routed through
      // MediaElementAudioSource (opaque-origin CORS). HTTP previews get real EQ.
      if (!Ctx || window.location.protocol === "file:" || analyserUnavailable) return;
      if (!audioCtx) {
        try {
          audioCtx = new Ctx();
          on(audioCtx, "statechange", syncAudioState);
        } catch {
          disableAnalyser();
          return;
        }
      }
      void resumeAudio();
    };
    // Creating a media source redirects sound permanently. Only do that after
    // the context is running, with a direct route independent of the analyser.
    const connectAnalyser = () => {
      if (srcNode || !wantsPlayback) return;
      try {
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.minDecibels = -90;
        analyser.maxDecibels = -15;
        analyser.smoothingTimeConstant = 0.15;
        srcNode = audioCtx.createMediaElementSource(bgMusic);
        srcNode.connect(audioCtx.destination);
        srcNode.connect(analyser);
      } catch {
        analyser = null;
        if (!srcNode) disableAnalyser();
      }
    };

    let previousProgress = "";
    let previousSeekValue = "";
    let previousSeekDisabled = null;
    let previousTimeText = "";
    let previousSeekText = "";
    let tiltX = 0;
    let tiltY = 0;
    let previousDockTransform = "";

    const renderDockTransform = () => {
      const transform = tiltX || tiltY
        ? `translateX(-50%) perspective(900px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`
        : "";
      if (transform === previousDockTransform) return;
      // Only a pointer gesture moves this large layer. Beat motion stays local
      // to the play button and spectrum instead of rescaling the whole dock.
      dock.style.transform = transform;
      previousDockTransform = transform;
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
      const timeText = `${formatTime(position)} / ${duration > 0 ? formatTime(duration) : "--:--"}`;
      if (previousTimeText !== timeText) {
        if (trackTime) trackTime.textContent = timeText;
        if (dockTime) dockTime.textContent = duration ? timeText : "";
        previousTimeText = timeText;
      }
      const seekText = duration > 0 ? timeText : "播放音乐后可调整进度";
      if (seekTrack && previousSeekText !== seekText) { seekTrack.setAttribute("aria-valuetext", seekText); previousSeekText = seekText; }
    };
    const updateProgress = () => {
      if (!pageActive) return;
      const duration = currentDuration();
      if (seekTrack && previousSeekDisabled !== !duration) { seekTrack.disabled = !duration; previousSeekDisabled = !duration; }
      if (!duration) endScrub();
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
      if (!scrubbing) {
        scrubbing = true;
        dock.classList.add("scrubbing");
        resetTilt();
      }
      previousSeekValue = seekTrack.value;
      const ratio = clamp(Number(seekTrack.value) / 1000, 0, 1);
      paintProgress(ratio);
      paintTime(ratio * duration, duration);
    });
    const endScrub = () => {
      if (!scrubbing) return;
      scrubbing = false;
      dock.classList.remove("scrubbing");
    };
    on(seekTrack, "change", () => {
      endScrub();
      seekTo(Number(seekTrack.value) / 1000 * currentDuration());
    });
    const cancelScrub = () => { endScrub(); updateProgress(); };
    // Returning the thumb to its starting point need not fire "change".
    on(seekTrack, "pointerup", () => {
      if (scrubbing) setTimeout(() => { if (scrubbing) cancelScrub(); }, 0);
    });
    on(seekTrack, "pointercancel", cancelScrub);
    on(seekTrack, "blur", cancelScrub);

    let spectrum = null;
    let loadingSpectrum = false;
    let lastSpectrumAttempt = -1;
    let spectrumRetries = 0;
    const canVisualize = () => pageActive && playing && wantsPlayback && !bgMusic.paused && !bgMusic.ended && !bgMusic.seeking &&
      audioCtx && audioCtx.state === "running" && analyser && eqEl;
    const stopViz = (reset = false) => {
      if (spectrum) spectrum.stop(reset);
    };
    const syncViz = () => {
      if (!canVisualize()) { stopViz(); return; }
      if (spectrum) { spectrum.start(); return; }
      if (loadingSpectrum || lastSpectrumAttempt === operation) return;
      lastSpectrumAttempt = operation;
      loadingSpectrum = true;
      const url = spectrumRetries ? spectrumURL + "?retry=" + spectrumRetries : spectrumURL;
      import(url).then(module => {
        spectrum = module.createSpectrum({
          analyser, audio: bgMusic, eqEl, dock, toggleBtn, motionQuery, finePointerQuery, constrainedDevice,
          effectsEnabled: () => effectsEnabled, canVisualize,
          isPageActive: () => pageActive, wantsPlayback: () => wantsPlayback,
        });
        if (canVisualize()) spectrum.start();
      }).catch(() => {
        // A failed decoration must leave audio usable. Retry on a later play.
        spectrumRetries++;
      }).finally(() => { loadingSpectrum = false; });
    };

    const syncAudioState = () => {
      if (!audioCtx) return;
      if (audioCtx.state === "running") { connectAnalyser(); syncViz(); return; }
      stopViz();
      if (srcNode && wantsPlayback && !bgMusic.paused && (audioCtx.state === "interrupted" || pendingResumes === 0)) {
        interrupted = true;
        wantsPlayback = false;
        operation++;
        bgMusic.pause();
        setPlayingUI(false);
        setHint("音乐：已中断，点 ▶ 继续");
      }
    };

    const failPlayback = () => {
      if (failed) return;
      failed = true;
      playing = false;
      wantsPlayback = false;
      operation++;
      bgMusic.pause();
      if (audioCtx) void audioCtx.suspend().catch(() => {});
      setPlayingUI(false);
      stopViz(true);
      updateProgress();
      syncMediaPosition();
      setHint("音乐：暂时无法播放，请重试");
      toast("这首音乐暂时无法播放，请重试或切换下一首");
    };

    const updateMediaMetadata = () => {
      if (!mediaSession || typeof window.MediaMetadata !== "function") return;
      const track = TRACKS[idx - 1];
      try { mediaSession.metadata = new window.MediaMetadata({ title: track.title, artist: track.artist }); } catch {}
    };

    const play = async () => {
      if (wantsPlayback && sourceIndex === idx && !bgMusic.paused) return;
      const request = ++operation;
      wantsPlayback = true;
      failed = false;
      interrupted = false;
      playing = false;
      setHint("音乐：加载中…");
      setPlayingUI(true);
      if (sourceIndex !== idx || bgMusic.error) {
        sourceIndex = idx;
        bgMusic.src = TRACKS[idx - 1].src;
      }
      updateMediaMetadata();
      try {
        // Start both in the user gesture; awaiting resume first can lose activation.
        setupAnalyser();
        await bgMusic.play();
      } catch {
        // load()/pause()/rapid next clicks may abort an obsolete play promise.
        if (request === operation && wantsPlayback) failPlayback();
      }
    };

    const pause = () => {
      playing = false;
      wantsPlayback = false;
      interrupted = false;
      operation++;
      bgMusic.pause();
      setPlayingUI(false);
      stopViz();
      updateProgress();
      setHint("音乐：已暂停");
    };

    const setTrack = (index, autoplay = false) => {
      const nextIndex = ((index - 1) % TOTAL_TRACKS + TOTAL_TRACKS) % TOTAL_TRACKS + 1;
      const changed = nextIndex !== idx;
      operation++;
      wantsPlayback = false;
      failed = false;
      interrupted = false;
      bgMusic.pause();
      if (spectrum && changed && autoplay) spectrum.changeTrack();
      else stopViz(true);
      idx = nextIndex;
      // One src assignment switches a playing track. A paused selection must
      // release the old resource without downloading its replacement.
      if (!autoplay && sourceIndex && sourceIndex !== idx) {
        sourceIndex = 0;
        bgMusic.removeAttribute("src");
        bgMusic.load();
      }
      endScrub();
      playing = false;
      if (changed) storage.setItem("trackIndex", String(idx));
      if (trackName) {
        const track = TRACKS[idx - 1];
        if (titleLine && editionLine) {
          // The tags use a space and ASCII parentheses for mix names and translations.
          const suffix = track.title.endsWith(")") ? track.title.lastIndexOf(" (") : -1;
          titleLine.textContent = suffix < 0 ? track.title : track.title.slice(0, suffix);
          editionLine.textContent = suffix < 0 ? "" : track.title.slice(suffix);
          if (changed) revealText(caption);
        } else {
          trackName.textContent = track.title;
        }
        trackName.title = `${track.title} — ${track.artist} · 打开歌单与播放设置`;
        trackName.setAttribute("aria-label", `${track.title}，${track.artist}，打开歌单与播放设置`);
      }
      if (playlist) playlist.sync();
      updateProgress();
      syncMediaPosition();
      if (autoplay) void play();
      else {
        setPlayingUI(false);
        setHint("音乐：点 ▶ 开始");
      }
    };

    const selectTrack = number => {
      if (number !== idx) setTrack(number, true);
      else if (bgMusic.paused && !wantsPlayback) void play();
    };
    on(trackName, "click", () => {
      if (!playlist) playlist = createPlaylist(trackName, TRACKS, () => idx, selectTrack);
      updateProgress();
      playlist.open();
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

    on(toggleBtn, "click", () => { if (wantsPlayback || !bgMusic.paused) pause(); else void play(); });
    on(nextBtn, "click", () => { setTrack(idx + 1, true); toast("🎧 下一首"); });
    on(bgMusic, "play", () => {
      if (bgMusic.paused) return;
      wantsPlayback = true;
      setPlayingUI(true);
      if (audioCtx && audioCtx.state !== "running" && !pendingResumes) void resumeAudio();
    });
    on(bgMusic, "playing", () => {
      if (bgMusic.paused) return;
      playing = true;
      setHint("音乐：正在播放");
      syncViz();
    });
    on(bgMusic, "pause", () => {
      if (!bgMusic.paused) return;
      playing = false;
      // A natural end queues pause before ended; retain its intent so only
      // active listening advances. Seeking a paused song to End stays paused.
      const naturalEnd = bgMusic.ended && wantsPlayback;
      if (!naturalEnd) { wantsPlayback = false; operation++; }
      setPlayingUI(false);
      stopViz();
      updateProgress();
      syncMediaPosition();
      if (audioCtx) void audioCtx.suspend().catch(() => {});
      if (!failed && !naturalEnd) setHint(interrupted ? "音乐：已中断，点 ▶ 继续" : "音乐：已暂停");
    });
    on(bgMusic, "waiting", () => {
      if (!wantsPlayback) return;
      playing = false;
      setHint("音乐：缓冲中…");
      stopViz();
    });
    on(bgMusic, "timeupdate", () => { updateProgress(); syncMediaPosition(false); });
    on(bgMusic, "seeking", () => stopViz());
    on(bgMusic, "seeked", syncViz);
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

    // Tilt reads its bounds once on entry, then coalesces pointer writes per frame.
    let tiltRAF = 0;
    let bounds = null;
    let pointerX = 0;
    let pointerY = 0;
    const canTilt = () => pageActive && !scrubbing && effectsEnabled && finePointerQuery.matches && !constrainedDevice && !motionQuery.matches;
    const resetTilt = () => {
      cancelAnimationFrame(tiltRAF);
      tiltRAF = 0;
      bounds = null;
      tiltX = tiltY = 0;
      renderDockTransform();
    };
    on(dock, "pointerenter", e => {
      if (canTilt() && e.pointerType !== "touch") bounds = dock.getBoundingClientRect();
    }, { passive: true });
    on(dock, "pointermove", e => {
      if (!canTilt() || e.pointerType === "touch") {
        if (tiltX || tiltY) resetTilt();
        return;
      }
      if (!bounds) bounds = dock.getBoundingClientRect();
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (tiltRAF) return;
      tiltRAF = requestAnimationFrame(() => {
        tiltRAF = 0;
        if (!bounds || !canTilt()) return;
        const px = clamp((pointerX - bounds.left) / bounds.width - 0.5, -0.5, 0.5);
        const py = clamp((pointerY - bounds.top) / bounds.height - 0.5, -0.5, 0.5);
        tiltX = -py * 10;
        tiltY = px * 12;
        renderDockTransform();
      });
    }, { passive: true });
    on(dock, "pointerleave", resetTilt);
    on(dock, "pointercancel", resetTilt);
    on(window, "blur", resetTilt);
    on(window, "resize", resetTilt, { passive: true });
    on(finePointerQuery, "change", resetTilt);
    on(motionQuery, "change", () => { stopViz(); resetTilt(); syncViz(); });
    on(document, "effectschange", () => { resetTilt(); stopViz(); syncViz(); });
    on(document, "visibilitychange", () => {
      pageActive = !document.hidden;
      endScrub();
      resetTilt();
      updateProgress();
      syncViz();
    });
    on(window, "pagehide", () => { pageActive = false; endScrub(); resetTilt(); stopViz(); });
    on(window, "pageshow", () => { pageActive = !document.hidden; updateProgress(); syncViz(); });

    setTrack(idx);
  };

  const textAnimations = new WeakMap();
  const revealText = element => {
    if (!element || typeof element.animate !== "function" || document.hidden || !effectsEnabled || motionQuery.matches) return;
    const previous = textAnimations.get(element);
    if (previous) previous.cancel();
    textAnimations.set(element, element.animate([
      { opacity: 0.65, transform: "translateY(3px)" },
      { opacity: 1, transform: "translateY(0)" },
    ], { duration: 200, easing: "ease-out" }));
  };

  // ---------- init ----------
  const init = () => {
    // Links are in HTML so they are visible and usable before JavaScript runs.
    detectFlexGap();
    setupEffects();

    for (const button of moodButtons) on(button, "click", () => setMood(button.dataset.moodBtn));
    setMood(document.documentElement.dataset.mood, false);
    createHearts();

    const showResult = box => {
      revealText($(".left", box));
      box.scrollIntoView({ block: "nearest", behavior: effectsEnabled && !motionQuery.matches ? "smooth" : "auto" });
    };
    const ideaTitle = $("#ideaTitle");
    const ideaSub = $("#ideaSub");
    on($("#ideaBtn"), "click", () => {
      const it = pick(IDEAS);
      if (ideaTitle) ideaTitle.textContent = it.t;
      if (ideaSub) ideaSub.textContent = it.s;
      showResult($("#ideaBox"));
      toast("💡 灵感已刷新");
    });

    on($("#copyLineBtn"), "click", async () => {
      const line = pick(OPENERS);
      if (await copyText(line)) toast("已复制：去发给TA");
    });

    const funTitle = $("#funTitle");
    const funSub = $("#funSub");
    let funState = { t: (funTitle && funTitle.textContent) || "", s: (funSub && funSub.textContent) || "" };

    const setFun = (it) => {
      funState = it;
      if (funTitle) funTitle.textContent = it.t;
      if (funSub) funSub.textContent = it.s;
      showResult($("#funBox"));
    };

    on($("#funQBtn"), "click", () => {
      setFun(pick(FUN_Q));
      toast("🎲 抽到了一个问题");
    });
    on($("#funCBtn"), "click", () => {
      setFun(pick(FUN_C));
      toast("🪄 任务已发放");
    });

    on($("#funCopyBtn"), "click", async () => {
      if (!funState.t) { toast("先抽一个问题或挑战吧"); return; }
      if (await copyText(`${funState.t}\n${funState.s}`)) toast("已复制：去发给TA");
    });

    createMusic();
    setupLayout();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
