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
  // Draw a complete shuffled round per button. The boundary between rounds
  // also avoids repeating the user's most recent result.
  const drawFrom = items => {
    let remaining = items.length;
    return () => {
      // The last draw of a round lives at index zero after the swap below.
      const skip = !remaining && items.length > 1 ? 1 : 0;
      if (!remaining) remaining = items.length;
      const index = skip + Math.floor(Math.random() * (remaining - skip));
      const item = items[index];
      items[index] = items[--remaining];
      items[remaining] = item;
      return item;
    };
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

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
  const drawIdea = drawFrom([
    { t: "夜市散步", s: "边走边聊，走累了就坐下来听歌。" },
    { t: "咖啡馆坐一会儿", s: "你点你喜欢的，我负责认真听你说话。" },
    { t: "书店 + 随手挑一本书", s: "翻到喜欢的句子就念给对方听。" },
    { t: "海边 / 公园走走", s: "不打卡，只放松，享受自然之美。" },
    { t: "小众展览 / 博物馆", s: "看不懂也没关系，吐槽也很可爱。" },
    { t: "一局围棋", s: "输了的请一杯奶茶。赢了的也请😄" },
    { t: "听歌交换：你一首我一首", s: "欣赏彼此欣赏的曲子。" },
  ]);

  const drawOpener = drawFrom([
    "我有个小问题：你更喜欢海边、书店还是夜市？",
    "周末想不想一起走走？我带路，你带心情。",
    "我想收一首你的私藏歌：你愿意分享吗？",
    "你今天心情是什么颜色？我想听你讲。",
    "如果我们去喝咖啡，你会点甜的还是苦的？",
  ]);

  const drawQuestion = drawFrom([
    { t: "如果我们现在就在同一座城市…", s: "你会选：咖啡 / 散步 / 书店？" },
    { t: "你最吃哪种“被喜欢”的方式？", s: "被夸 / 被记住细节 / 被照顾情绪？" },
    { t: "我想偷一个你的“幸福小习惯”", s: "比如：睡前歌单、散步路线、最爱的甜点？" },
    { t: "给你一个超能力按钮", s: "按下去能立刻拥有：好心情 / 好运气 / 好睡眠，你选哪一个？" },
    { t: "你觉得最理想的约会是怎样的？", s: "在家窝着 / 出门探索 / 或是其他？" },
    { t: "你更喜欢怎样的聊天方式？", s: "深度谈心 / 轻松闲聊 / 亦或是互相调侃？" },
    { t: "如果可以拥有一种超能力", s: "你希望是隐身 / 瞬间移动 / 还是读懂别人心思？" },
    { t: "你最难忘的一首歌是哪首？", s: "它背后有什么特别的故事吗？" },
  ]);

  const drawChallenge = drawFrom([
    { t: "心动挑战：用一句话夸TA", s: "要求：不夸外貌，夸“气质/性格/细节”。" },
    { t: "心动挑战：发给TA一首歌", s: "备注一句：‘这首歌让我想到你某个瞬间。’" },
    { t: "心动挑战：问TA一个选择题", s: "‘奶茶 or 咖啡？夜景 or 书店？’" },
    { t: "心动挑战：制造一个小期待", s: "‘下次见面我带一个小礼物，但你得先猜是什么。’" },
    { t: "心动挑战：分享一个小秘密", s: "‘我有一个小秘密，只告诉你一个人。’" },
    { t: "心动挑战：发送一张照片", s: "‘这张照片让我想起了你。’" },
    { t: "心动挑战：一起听一首歌", s: "‘我们现在同时听这首歌，感受同步的心跳。’" },
    { t: "心动挑战：写一封简短信件", s: "‘不需要很长，只需要真诚。’" },
  ]);

  // ---------- mood ----------
  const moodThemeColors = { sweet: "#1b0614", cool: "#05051d", soft: "#02181b" };
  const moodButtons = $$("[data-mood-btn]");
  const setMood = (m, save = true) => {
    const previous = document.documentElement.dataset.mood;
    if (save) {
      if (m === previous) return;
      fadePalette(previous, m);
      storage.setItem("mood", m);
    }
    document.documentElement.dataset.mood = m;
    document.body.dataset.mood = m;
    $('meta[name="theme-color"]').content = moodThemeColors[m];
    for (const button of moodButtons) button.setAttribute("aria-pressed", String(button.dataset.moodBtn === m));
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
    // A native modal makes its siblings inert, including an offscreen field.
    ($("dialog[open]") || document.body).appendChild(field);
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

  // ---------- falling hearts: compositor animations, viewport-sized budget ----------
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const constrainedDevice = !!((navigator.connection && navigator.connection.saveData)
    || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4));
  let effectsEnabled = document.documentElement.dataset.effects !== "off";

  // Allow only one short animation per target. Nothing is scheduled at rest.
  const motions = new Map();
  let pageActive = !document.hidden;
  const canAnimate = () => effectsEnabled && pageActive && !motionQuery.matches && typeof Element.prototype.animate === "function";
  const animate = (element, frames, duration, temporary = false) => {
    if (!element || !canAnimate()) return;
    const previous = motions.get(element);
    if (previous) previous.cancel();
    const animation = element.animate(frames, { duration, easing: "cubic-bezier(.22,.7,.25,1)" });
    motions.set(element, animation);
    animation.onfinish = animation.oncancel = () => {
      if (motions.get(element) !== animation) return;
      motions.delete(element);
      if (temporary) element.remove();
    };
  };
  const cancelMotion = () => { for (const animation of motions.values()) animation.cancel(); };
  on(motionQuery, "change", cancelMotion);

  // A single lifecycle signal covers both ordinary tab switches and the
  // back/forward cache. Duplicate events must not restart the visualizer.
  const syncActivity = event => {
    const active = event.type !== "pagehide" && !document.hidden;
    if (pageActive === active) return;
    pageActive = active;
    if (!active) cancelMotion();
    document.dispatchEvent(new Event("activitychange"));
  };
  on(document, "visibilitychange", syncActivity);
  on(window, "pagehide", syncActivity);
  on(window, "pageshow", syncActivity);

  // Move one rim of light between the real buttons. Layout can be horizontal,
  // wrapped or vertical. Reusing the surface also handles rapid re-selection.
  const fadePalette = (previous, next) => {
    if (!canAnimate()) return;
    const from = moodButtons.find(b => b.dataset.moodBtn === previous);
    const to = moodButtons.find(b => b.dataset.moodBtn === next);
    if (from && to) {
      const dx = from.offsetLeft - to.offsetLeft, dy = from.offsetTop - to.offsetTop;
      const scale = from.offsetWidth / Math.max(1, to.offsetWidth);
      const light = $(".moodLight") || document.createElement("i");
      light.className = "moodLight";
      to.appendChild(light);
      animate(light, [
        { transform: `translate(${dx}px,${dy}px) scaleX(${scale})`, opacity: .45 },
        { transform: "none", opacity: .95, offset: .67 },
        { transform: "scale(1.09,1.18)", opacity: 0 },
      ], 520, true);
    }
    animate($(".avatarRing"), [
      { transform: "rotate(-150deg)" },
      { transform: "rotate(-55deg) scale(1.15)", offset: 0.38 },
      { transform: "none" },
    ], 620);
    if (constrainedDevice) return;
    const fade = $(".paletteFade") || document.createElement("div");
    fade.className = "paletteFade";
    fade.dataset.mood = previous;
    fade.setAttribute("aria-hidden", "true");
    if (!fade.isConnected) document.body.appendChild(fade);
    animate(fade, [{ opacity: 1 }, { opacity: 0 }], 490, true);
  };

  const revealText = element => animate(element, [
    { opacity: 0.65, transform: "translateY(3px)" },
    { opacity: 1, transform: "none" },
  ], 230);

  const showResult = box => {
    revealText($(".big", box));
    animate($(".idea", box), [
      { opacity: .18, transform: "translateY(5px)" },
      { opacity: 1, transform: "none" },
    ], 380);
    if (canAnimate()) {
      // A single small constellation rises from the result's top border.
      // Repeated draws restart it instead of accumulating particles.
      const glint = $(".glint", box) || document.createElement("span");
      glint.className = "glint";
      glint.setAttribute("aria-hidden", "true");
      if (!glint.isConnected) box.appendChild(glint);
      animate(glint, [
        { opacity: 0, transform: "translateY(5px) scale(.45)" },
        { opacity: 1, transform: "translateY(-2px) scale(1)", offset: .32 },
        { opacity: 0, transform: "translateY(-13px) scale(.75)" },
      ], 800, true);
    }
    box.scrollIntoView({ block: "nearest", behavior: canAnimate() ? "smooth" : "auto" });
  };

  const setupEffects = () => {
    const toggle = $("#effectsToggle");
    const hint = $(".effectsSetting small");
    const apply = (enabled, announce = false) => {
      effectsEnabled = enabled;
      if (!enabled) cancelMotion();
      document.documentElement.dataset.effects = enabled ? "on" : "off";
      if (toggle) toggle.checked = enabled;
      if (hint) hint.textContent = enabled ? "爱心、光环、星芒与波形" : "已关闭装饰，音乐频谱保留";
      if (announce) {
        storage.setItem("effects", enabled ? "on" : "off");
        document.dispatchEvent(new Event("effectschange"));
      }
    };
    apply(effectsEnabled);
    on(toggle, "change", () => apply(toggle.checked, true));
    // Only follow an actual press. One bloom at a time, with no cursor trail
    // and no work attached to scrolling, mouse movement or idle frames.
    on(document, "pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || !canAnimate()) return;
      const control = event.target.closest(".btn,.linkCard,.playlistTrack");
      if (!control) return;
      const rect = control.getBoundingClientRect();
      const bloom = $(".pressLight") || document.createElement("i");
      bloom.className = "pressLight";
      bloom.style.left = `${event.clientX - rect.left}px`;
      bloom.style.top = `${event.clientY - rect.top}px`;
      control.appendChild(bloom);
      animate(bloom, [
        { transform: "scale(.08)", opacity: .5 },
        { transform: "scale(.5)", opacity: .32, offset: .32 },
        { transform: "scale(1.25)", opacity: 0 },
      ], 530, true);
    }, { passive: true });
  };

  const createHearts = () => {
    const layer = document.createElement("div");
    layer.className = "heartsLayer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    let resizeTimer = 0;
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
        ? clamp(Math.round(density * .28), 4, 12)
        : clamp(Math.round(density * .54), compact ? 7 : 10, compact ? 14 : 26);
      if (count === layer.childElementCount) return;
      while (layer.childElementCount > count) layer.lastElementChild.remove();
      const fragment = document.createDocumentFragment();
      for (let i = layer.childElementCount; i < count; i++) {
        const heart = document.createElement("span");
        heart.className = "heartDrop";
        heart.textContent = "♥";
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
    on(document, "activitychange", () => {
      clearTimeout(resizeTimer);
      sync();
    });
    on(finePointerQuery, "change", sync);
    on(motionQuery, "change", sync);
    on(document, "effectschange", sync);
    sync();
  };

  // Reserve the actual player height (including wrapped titles) for the footer,
  // keyboard focus and newly revealed answers. No work on scroll or pointermove.
  const setupLayout = () => {
    const dock = $("#musicDock");
    if (!window.ResizeObserver || !dock) return;
    new ResizeObserver(entries => {
      const entry = entries[0];
      const sizes = entry.borderBoxSize;
      const box = sizes && (sizes[0] || sizes);
      const height = Math.ceil(box ? box.blockSize : dock.offsetHeight);
      document.body.style.setProperty("--player-space", `calc(${height + 30}px + var(--safeB))`);
    }).observe(dock);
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

    let saveTimer, displayedVolume, displayedMute;
    let saved = String(bgMusic.volume), muted = String(bgMusic.muted);
    const persistVolume = () => {
      clearTimeout(saveTimer);
      // Device-only volume must never replace a user's adjustable preference.
      if (volumeSupported && saved !== String(bgMusic.volume)) {
        storage.setItem("musicVolume", saved = String(bgMusic.volume));
      }
      if (muted !== String(bgMusic.muted)) storage.setItem("musicMuted", muted = String(bgMusic.muted));
    };
    const syncVolume = () => {
      const level = bgMusic.volume;
      if (level) lastAudibleVolume = level;
      if (displayedVolume !== level || volumeControl.disabled === volumeSupported) {
        displayedVolume = level;
        const label = Math.round(level * 100) + "%";
        volumeControl.disabled = !volumeSupported;
        volumeControl.value = String(level);
        volumeControl.setAttribute("aria-valuetext", label);
        volumeControl.style.setProperty("--volume", label);
        volumeHint.textContent = volumeSupported ? "音量 " + label : "请使用设备音量键";
        volumeControl.setAttribute("aria-label", volumeSupported ? "音量" : volumeHint.textContent);
      }
      const silent = bgMusic.muted || !level;
      if (silent !== displayedMute) {
        displayedMute = silent;
        muteBtn.textContent = silent ? "取消静音" : "静音";
        muteBtn.setAttribute("aria-pressed", String(silent));
      }
    };
    on(volumeControl, "input", () => {
      const value = volumeControl.valueAsNumber;
      try {
        bgMusic.volume = value;
        volumeSupported = Math.abs(bgMusic.volume - value) < .005;
      } catch { volumeSupported = false; }
      if (volumeSupported) bgMusic.muted = false;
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
    on(bgMusic, "volumechange", () => {
      syncVolume();
      clearTimeout(saveTimer);
      if (saved !== String(bgMusic.volume) || muted !== String(bgMusic.muted)) saveTimer = setTimeout(persistVolume, 120);
    });
    on(document, "activitychange", () => { if (!pageActive) persistVolume(); });
    syncVolume();
  };

  // ---------- playlist: allocate controls and focus handlers on first open ----------
  const createPlaylist = (tracks, currentIndex, selectTrack, station) => {
    const playlistDialog = $("#playlistDialog");
    const playlistShade = $("#playlistShade");
    const playlistList = $("#playlistList");
    const closePlaylistBtn = $("#closePlaylist");
    const description = $("#playlistDescription");
    const modeButton = $("#playMode");
    const modes = { list: "列表循环", one: "单曲循环", shuffle: "随机播放" };
    const total = tracks.reduce((sum, song) => sum + song.seconds, 0);
    const summary = tracks.length + " 首私藏" + (total ? " · " + Math.floor(total / 60) + " 分钟" : "") + " · 点选曲目开始播放";
    let opener, noticeTimer;
    const announce = message => {
      description.textContent = message;
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => { description.textContent = summary; }, 2200);
    };
    modeButton.textContent = modes[station.mode()];
    on(modeButton, "click", () => {
      const mode = station.cycle();
      modeButton.textContent = modes[mode];
      announce(mode === "shuffle" ? "随机播放 · 每轮听完再洗牌" : mode === "one" ? "单曲循环 · 可手动切歌" : "列表循环 · 按歌单顺序播放");
    });
    const copySong = async time => {
      const base = location.protocol === "file:" ? $('link[rel="canonical"]').href : location.origin + location.pathname;
      const target = station.fragment(currentIndex(), time);
      if (await copyText(base + target) && playlistOpen) {
        announce(target.includes("&t=") ? "已复制链接 · 从 " + formatTime(time) + " 开始听" : "已复制歌曲链接 · 从头开始听");
      }
    };
    on($("#copySong"), "click", () => copySong(0));
    on($("#copyMoment"), "click", event => copySong(Number(event.currentTarget.dataset.seconds)));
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
      opener.setAttribute("aria-expanded", "false");
      clearTimeout(noticeTimer);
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
      focusControl(opener, true);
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
        if (track.seconds) {
          const time = document.createElement("span");
          time.textContent = formatTime(track.seconds);
          artist.appendChild(time);
        }
        button.append(title, artist);
        button.title = `${track.title} — ${track.artist}`;
        playlistButtons.push(button);
        fragment.appendChild(button);
      }
      playlistList.appendChild(fragment);
      syncPlaylistSelection();
    };
    const openPlaylist = trigger => {
      if (!playlistDialog || playlistOpen) return;
      opener = trigger;
      description.textContent = summary;
      populatePlaylist();
      setPlaylistTabStop(playlistButtons[currentIndex() - 1]);
      playlistOpen = true;
      nativeModal = false;
      playlistDialog.setAttribute("role", "dialog");
      playlistDialog.setAttribute("aria-modal", "true");
      opener.setAttribute("aria-expanded", "true");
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
        case "ArrowDown": case "ArrowUp": {
          const columns = playlistButtons[1] && playlistButtons[0].offsetTop === playlistButtons[1].offsetTop ? 2 : 1;
          next = index + (event.key === "ArrowDown" ? columns : -columns);
          break;
        }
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
    return { open: openPlaylist, close: closePlaylist, sync: syncPlaylistSelection };
  };

  // Pointer movement is scoped to the player. Never change its hit area
  // while the listener is picking a time on the seek rail.
  const setupTilt = dock => {
    if (constrainedDevice) return;
    let frame = 0, bounds, x, y;
    const reset = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      bounds = null;
      if (dock.style.transform) dock.style.transform = "";
    };
    const draw = () => {
      frame = 0;
      const yaw = clamp((x - bounds.left) / bounds.width - .5, -.5, .5) * 7;
      const pitch = clamp((y - bounds.top) / bounds.height - .5, -.5, .5) * -7;
      const transform = `translateX(-50%) perspective(900px) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`;
      if (dock.style.transform !== transform) dock.style.transform = transform;
    };
    on(dock, "pointermove", event => {
      if (!pageActive || !effectsEnabled || !finePointerQuery.matches || motionQuery.matches ||
          event.pointerType === "touch" || event.target.id === "seekTrack" || dock.classList.contains("scrubbing")) {
        if (bounds) reset();
        return;
      }
      if (!bounds) bounds = dock.getBoundingClientRect();
      x = event.clientX; y = event.clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    }, { passive: true });
    for (const type of ["pointerleave", "pointercancel", "input"]) on(dock, type, reset);
    for (const type of ["activitychange", "effectschange"]) on(document, type, reset);
    on(window, "blur", reset);
    on(window, "resize", reset, { passive: true });
    on(finePointerQuery, "change", reset);
    on(motionQuery, "change", reset);
  };

  // Keep the committed playback position separate from the thumb and hover
  // preview. Previewing a time must not seek, prefetch, or change playback.
  const createTimeline = (audio, dock, mediaSession, hasSource, cue) => {
    const rail = $(".bar", dock);
    const input = $("#seekTrack");
    const buffer = $(".buffer", rail);
    const preview = $(".seekPreview");
    const targetTime = $("span", preview), slice = $(".waveSlice", preview);
    const dialog = $("#playlistDialog");
    const trackTime = $("#trackTime");
    const dockTime = $("#dockTime");
    const moment = $("#copyMoment");
    const maximum = Number(input.max);
    let scrubbing = false, cancelTimer = 0, lastMediaPosition = 0;
    let previousRatio, previousTime, previousDuration, durationText;
    let bounds, dragging = false, previousBuffer, knownSeconds, bufferedUntil = 0;

    const durationOfTrack = () => hasSource() && !audio.error && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    // Only the range surrounding the playhead is continuous. A seek may
    // leave several unrelated islands of downloaded audio behind it.
    const updateBuffer = () => {
      if (!pageActive) return;
      const duration = durationOfTrack();
      let transform = "scaleX(0)";
      bufferedUntil = 0;
      if (duration) {
        const ranges = audio.buffered, now = audio.currentTime;
        for (let i = ranges.length - 1; i >= 0; i--) {
          const start = ranges.start(i), end = Math.min(duration, ranges.end(i));
          if (start > now || end < now) continue;
          bufferedUntil = end;
          transform = `translateX(${100 * start / duration}%) scaleX(${(end - start) / duration})`;
          break;
        }
      }
      if (transform !== previousBuffer) {
        previousBuffer = transform;
        buffer.style.transform = transform;
      }
    };
    const paint = (position, duration) => {
      const length = duration || knownSeconds;
      const ratio = length ? position / length : 0;
      const value = ratio.toFixed(5);
      if (previousRatio !== value) {
        rail.style.setProperty("--played", value);
        const step = Math.round(ratio * maximum);
        if (!scrubbing && input.valueAsNumber !== step) input.value = String(step);
        previousRatio = value;
      }
      const seconds = Math.floor(position);
      if (previousTime === seconds && previousDuration === duration) return;
      // Some players only send sparse progress events after a range seek.
      if (!scrubbing && duration && position >= bufferedUntil) updateBuffer();
      if (previousDuration !== duration) {
        durationText = duration || knownSeconds ? formatTime(Math.floor(duration || knownSeconds)) : "--:--";
        input.disabled = !duration;
        previousDuration = duration;
      }
      const text = `${formatTime(seconds)} / ${durationText}`;
      if (dialog.hasAttribute("open")) {
        trackTime.textContent = text;
        trackTime.parentElement.style.setProperty("--position", `${ratio * 100}%`);
        moment.disabled = !seconds || !(seconds < knownSeconds) || seconds >= length;
        moment.dataset.seconds = seconds;
        moment.textContent = moment.disabled ? "复制此刻" : "复制 " + formatTime(seconds);
      }
      dockTime.textContent = duration ? text : durationText;
      input.setAttribute("aria-valuetext", duration ? text : "播放音乐后可调整进度");
      previousTime = seconds;
    };
    const hidePreview = () => {
      bounds = null;
      if (!preview.hidden) preview.hidden = true;
    };
    const setWave = track => {
      knownSeconds = track.seconds;
      previousDuration = undefined;
      slice.hidden = track.wave === undefined;
      if (!slice.hidden) slice.style.setProperty("--row", `${-22 * Number(track.wave)}px`);
    };
    const showPreview = (ratio, duration) => {
      const time = formatTime(Math.floor(duration * ratio));
      if (targetTime.textContent !== time) targetTime.textContent = time;
      preview.style.setProperty("--target", `${Math.round(bounds.left + ratio * bounds.width)}px`);
      slice.style.setProperty("--position", `${ratio * 100}%`);
      if (preview.hidden) preview.hidden = false;
    };
    const endScrub = () => {
      clearTimeout(cancelTimer);
      cancelTimer = 0;
      dragging = false;
      hidePreview();
      if (!scrubbing) return;
      scrubbing = false;
      dock.classList.remove("scrubbing");
      // A cancelled native drag may reset the HTML input independently.
      previousRatio = undefined;
    };
    const sync = (force = true) => {
      const duration = durationOfTrack();
      if (!duration) endScrub();
      const position = duration ? clamp(audio.currentTime, 0, duration) : cue();
      if (pageActive && !scrubbing) paint(position, duration);
      if (!mediaSession || typeof mediaSession.setPositionState !== "function") return;
      const now = performance.now();
      if (!force && now - lastMediaPosition < 1000) return;
      lastMediaPosition = now;
      try {
        if (duration && audio.playbackRate > 0) {
          mediaSession.setPositionState({ duration, playbackRate: audio.playbackRate, position });
        } else mediaSession.setPositionState();
      } catch {}
    };
    const seekTo = position => {
      const duration = durationOfTrack();
      if (!duration || !Number.isFinite(position)) return;
      try { audio.currentTime = clamp(position, 0, duration); } catch { return; }
      sync();
    };
    const cancel = () => { endScrub(); sync(); updateBuffer(); };
    on(input, "pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary || !durationOfTrack()) return;
      dragging = true;
      bounds = input.getBoundingClientRect();
    });
    on(input, "input", () => {
      const duration = durationOfTrack();
      if (!duration) return;
      if (!scrubbing) {
        scrubbing = true;
        dock.classList.add("scrubbing");
      }
      const ratio = input.valueAsNumber / maximum;
      if (dragging && bounds) showPreview(ratio, duration);
      paint(ratio * duration, duration);
    });
    on(input, "change", () => {
      endScrub();
      seekTo(input.valueAsNumber / maximum * durationOfTrack());
    });
    // Native inputs need not emit 'change' if the thumb returns to its origin.
    on(input, "pointerup", () => {
      if (scrubbing) cancelTimer = setTimeout(cancel, 0);
      else endScrub();
    });
    on(input, "pointercancel", cancel);
    on(input, "blur", cancel);
    on(input, "pointermove", event => {
      if (event.pointerType === "touch" || !finePointerQuery.matches || scrubbing || event.buttons) return;
      const duration = durationOfTrack();
      if (!duration) return;
      if (!bounds) bounds = input.getBoundingClientRect();
      if (bounds.width) showPreview(clamp((event.clientX - bounds.left) / bounds.width, 0, 1), duration);
    }, { passive: true });
    on(input, "pointerleave", () => { if (!dragging) hidePreview(); });
    on(window, "resize", () => { if (bounds || scrubbing) cancel(); }, { passive: true });
    on(window, "blur", cancel);
    on(document, "activitychange", cancel);
    on(audio, "timeupdate", () => sync(false));
    for (const type of ["loadedmetadata", "durationchange", "seeked", "emptied", "ratechange"]) on(audio, type, sync);
    for (const type of ["progress", "durationchange", "seeked", "emptied"]) on(audio, type, updateBuffer);
    const showTime = () => { previousTime = undefined; sync(); };
    return { showTime, sync, cancel, seekTo, setWave };
  };

  // Keep Web Audio optional. Nothing is constructed or downloaded until
  // a play gesture, and failure of the analyser never rejects native play().
  const createVisualizer = player => {
    const audio = player.audio;
    const requested = player.requested;
    const eqEl = $("#eq");
    const Context = window.AudioContext || window.webkitAudioContext;
    let disabled = !Context || !eqEl || location.protocol === "file:";
    let context, source, analyser, spectrum;
    let pending = 0, retries = 0, loading = false, attempted = false;

    const ready = () => pageActive && player.isPlaying() && !audio.paused && !audio.ended && !audio.seeking &&
      !!analyser && context.state === "running";
    const stop = (reset = false) => { if (spectrum) spectrum.stop(reset); };
    const sync = () => {
      if (!ready()) { stop(); return; }
      if (spectrum) { spectrum.start(); return; }
      if (loading || attempted || audio.muted || !audio.volume) return;
      attempted = loading = true;
      const url = retries ? spectrumURL + "?retry=" + retries : spectrumURL;
      import(url).then(module => {
        spectrum = module.createSpectrum({
          analyser, audio, eqEl, dock: player.dock, toggleBtn: player.toggleBtn, motionQuery, finePointerQuery, constrainedDevice,
          effectsEnabled: () => effectsEnabled, canVisualize: ready,
          isPageActive: () => pageActive, wantsPlayback: requested,
        });
        if (ready()) spectrum.start();
      }).catch(() => {
        // A transient network failure can be retried on the next play.
        retries++;
      }).finally(() => { loading = false; });
    };
    const disable = () => {
      disabled = true;
      analyser = null;
      const old = context;
      context = null;
      if (old) void old.close().catch(() => {});
    };
    const connect = () => {
      // Routing is permanent once the source is created. Wait for "running"
      // and keep the audible path independent from the analysis branch.
      if (source || !requested()) return;
      try {
        analyser = context.createAnalyser();
        analyser.fftSize = 2048;
        analyser.minDecibels = -90;
        analyser.maxDecibels = -15;
        analyser.smoothingTimeConstant = .15;
        source = context.createMediaElementSource(audio);
        source.connect(context.destination);
        source.connect(analyser);
      } catch {
        analyser = null;
        if (!source) disable();
      }
    };
    const stateChanged = () => {
      if (!context) return;
      if (context.state === "running") { connect(); sync(); return; }
      stop();
      if (source && requested() && !audio.paused && (context.state === "interrupted" || !pending)) player.interrupt();
    };
    const resume = async () => {
      const current = context;
      pending++;
      try {
        // Queue resume even when an earlier suspend is still in flight.
        await current.resume();
      } catch {
        if (context === current && !source) disable();
      } finally {
        pending--;
        if (context === current) stateChanged();
      }
    };
    const prepare = () => {
      if (disabled) return;
      attempted = false;
      if (!context) {
        try {
          context = new Context();
          on(context, "statechange", stateChanged);
        } catch { disable(); return; }
      }
      void resume();
    };
    const pause = reset => {
      stop(reset);
      if (context) void context.suspend().catch(() => {});
    };
    const changeTrack = () => { if (spectrum) spectrum.changeTrack(); };
    const refresh = () => { stop(); if (ready()) sync(); };
    on(audio, "play", () => {
      if (!audio.paused && context && context.state !== "running" && !pending) void resume();
    });
    on(audio, "volumechange", () => { if (!spectrum && !audio.muted && audio.volume) sync(); });
    on(audio, "seeking", () => stop());
    on(audio, "seeked", sync);
    on(motionQuery, "change", refresh);
    on(document, "effectschange", refresh);
    on(document, "activitychange", sync);
    return { prepare, sync, pause, changeTrack };
  };

  // One status drives on-screen wording, controls and the system player.
  // A pending play() may only settle the request that originally issued it.
  const createMusic = () => {
    const audio = $("#bgMusic"), dock = $("#musicDock");
    const toggleBtn = $("#musicToggle"), trackName = $("#trackName");
    const caption = $(".trackCaption"), title = $(".trackTitle"), edition = $(".trackEdition");
    const hint = $("#musicState");
    const tracks = $$("#musicLibrary a").map(link => ({
      title: link.textContent, artist: link.dataset.artist, src: link.getAttribute("href"),
      wave: link.dataset.wave, seconds: Number(link.dataset.seconds),
    }));
    if (!audio || !dock || !toggleBtn || !trackName || !tracks.length) return;

    const station = createStation(tracks, storage);
    const initial = station.restore(location.hash);
    let index = initial.number, cue = initial.seconds, lastSaved = -1;
    let sourceIndex = 0, request = 0, status, playlist;
    const media = navigator.mediaSession;
    const cover = $('link[rel="preload"][as="image"]');
    const messages = {
      idle: "点 ▶ 开始", loading: "加载中…", playing: "正在播放", buffering: "缓冲中…",
      paused: "已暂停", interrupted: "已中断，点 ▶ 继续", failed: "暂时无法播放，请重试",
    };
    const requested = () => status === "playing" || status === "loading" || status === "buffering";
    const setStatus = next => {
      if (next === status && next !== "idle") return;
      const wasActive = requested();
      status = next;
      hint.textContent = status === "idle" && cue ? "从 " + formatTime(cue) + " 听起" : messages[status];
      dock.classList.toggle("waiting", next === "loading" || next === "buffering");
      const active = requested();
      if (wasActive && active) return;
      document.body.classList.toggle("is-playing", active);
      dock.classList.toggle("playing", active);
      toggleBtn.title = active ? "暂停音乐" : "播放音乐";
      toggleBtn.setAttribute("aria-label", toggleBtn.title);
      toggleBtn.setAttribute("aria-pressed", String(active));
      if (media) {
        try { media.playbackState = active ? "playing" : sourceIndex ? "paused" : "none"; } catch {}
      }
    };

    setupVolume(audio);
    setupTilt(dock);
    const hasSource = () => sourceIndex === index;
    const timeline = createTimeline(audio, dock, media, hasSource, () => cue);
    const remember = () => {
      if (!hasSource() || audio.error || !audio.readyState || cue) return;
      lastSaved = Math.floor(audio.currentTime);
      station.remember(index, lastSaved);
    };
    // No interval while paused. Save only on meaningful changes or lifecycle
    // boundaries, and never let an unopened shared link replace a bookmark.
    on(audio, "timeupdate", () => {
      if (status === "playing" && Math.abs(audio.currentTime - lastSaved) >= 15) remember();
    });
    on(audio, "seeked", remember);
    on(document, "activitychange", () => { if (!pageActive && requested()) remember(); });
    on(audio, "loadedmetadata", () => {
      if (!hasSource() || !cue) return;
      const start = cue;
      cue = 0;
      if (start < audio.duration && Math.abs(audio.currentTime - start) > .5) timeline.seekTo(start);
      else timeline.sync();
    });
    const visualizer = createVisualizer({
      audio, dock, toggleBtn, requested, isPlaying: () => status === "playing",
      interrupt: () => finish("interrupted"),
    });
    const finish = reason => {
      if (status === reason) return;
      request++;
      setStatus(reason);
      if (!audio.paused) audio.pause();
      visualizer.pause(reason === "failed");
      // Reloading the source on retry would otherwise discard the playhead.
      if (audio.error && !cue && hasSource()) cue = Math.floor(audio.currentTime);
      remember();
      timeline.cancel();
      if (reason === "failed") toast("这首音乐暂时无法播放，请重试或切换下一首");
    };
    const pause = () => finish("paused");
    const play = async () => {
      if (requested() && sourceIndex === index && !audio.paused) return;
      const token = ++request;
      setStatus("loading");
      if (sourceIndex !== index || audio.error) {
        sourceIndex = index;
        const track = tracks[index - 1];
        audio.src = track.src;
        if (cue) {
          // Hint the starting position before the first network request.
          // loadedmetadata above handles engines that ignore an early seek.
          try { audio.currentTime = cue; } catch {}
        }
        if (media && typeof window.MediaMetadata === "function") {
          try {
            const artwork = cover ? [{ src: cover.href, sizes: "120x120", type: "image/webp" }] : [];
            media.metadata = new MediaMetadata({ title: track.title, artist: track.artist, artwork });
          } catch {}
        }
      }
      // Both starts belong to this same user gesture. Awaiting the context
      // before calling play() can lose activation in mobile browsers.
      visualizer.prepare();
      try { await audio.play(); } catch (error) {
        if (token === request && requested()) finish(error.name === "NotAllowedError" ? "interrupted" : "failed");
      }
    };
    const renderTitle = () => {
      const track = tracks[index - 1];
      timeline.setWave(track);
      const suffix = track.title.endsWith(")") ? track.title.lastIndexOf(" (") : -1;
      title.textContent = suffix < 0 ? track.title : track.title.slice(0, suffix);
      edition.textContent = suffix < 0 ? "" : track.title.slice(suffix);
      trackName.title = `${track.title} — ${track.artist} · 打开歌单与播放设置`;
      trackName.setAttribute("aria-label", `${track.title}，${track.artist}，打开歌单与播放设置`);
      if (playlist) playlist.sync();
    };
    const selectTrack = (next, manual = true) => {
      if (next === index) {
        if (audio.ended) timeline.seekTo(0);
        if (!requested() || audio.paused) void play();
        return;
      }
      if (manual) station.reset();
      if (station.parse(location.hash)) {
        try { history.replaceState(history.state, "", location.pathname + location.search); } catch {}
      }
      visualizer.changeTrack();
      index = next;
      cue = lastSaved = 0;
      station.remember(index, 0);
      renderTitle();
      revealText(caption);
      timeline.cancel();
      // Assigning src in play() stops the old resource. Avoid a second pause
      // event that would race the new song's first "playing" notification.
      void play();
    };
    const previousTrack = () => selectTrack(station.step(index, -1), false);
    const nextTrack = () => selectTrack(station.step(index, 1), false);
    const openPlaylist = event => {
      event.preventDefault();
      if (!playlist) playlist = createPlaylist(tracks, () => index, selectTrack, station);
      playlist.open(event.currentTarget);
      timeline.showTime();
    };
    on($("#radioLink"), "click", openPlaylist);
    on(trackName, "click", openPlaylist);
    on($("#queueButton"), "click", openPlaylist);
    on(window, "hashchange", () => {
      const target = station.parse(location.hash);
      if (!target) return;
      if (playlist) playlist.close();
      if (requested()) pause();
      request++;
      if (sourceIndex) {
        sourceIndex = 0;
        audio.removeAttribute("src");
        audio.load();
        if (media) { try { media.metadata = null; } catch {} }
      }
      station.reset();
      visualizer.pause(true);
      index = target.number;
      cue = target.seconds;
      renderTitle();
      setStatus("idle");
      timeline.cancel();
    });
    if (media && typeof media.setActionHandler === "function") {
      const offset = details => Number.isFinite(details.seekOffset) ? details.seekOffset : 10;
      const actions = {
        play: () => { void play(); }, pause,
        stop: () => { pause(); timeline.seekTo(0); },
        previoustrack: previousTrack, nexttrack: nextTrack,
        seekto: details => timeline.seekTo(details.seekTime),
        seekbackward: details => timeline.seekTo(audio.currentTime - offset(details)),
        seekforward: details => timeline.seekTo(audio.currentTime + offset(details)),
      };
      for (const action of Object.keys(actions)) {
        try { media.setActionHandler(action, actions[action]); } catch {}
      }
    }

    on(toggleBtn, "click", () => { if (requested() || !audio.paused) pause(); else void play(); });
    on($("#prevTrack"), "click", previousTrack);
    on($("#nextTrack"), "click", nextTrack);
    on(audio, "play", () => {
      if (!audio.paused && !requested()) setStatus("loading");
    });
    on(audio, "playing", () => {
      if (audio.paused || !requested()) return;
      setStatus("playing");
      remember();
      visualizer.sync();
    });
    on(audio, "waiting", () => {
      if (!requested() || audio.paused) return;
      setStatus("buffering");
      visualizer.sync();
    });
    on(audio, "pause", () => {
      // A natural end queues pause before ended. Keep the user's intent for
      // that transition, but never auto-advance a song scrubbed while paused.
      if (audio.paused && !audio.ended && requested()) pause();
    });
    on(audio, "ended", () => {
      if (audio.ended && requested()) selectTrack(station.step(index, 1, true), false);
      else timeline.sync();
    });
    on(audio, "error", () => {
      if (audio.error && sourceIndex === index) finish("failed");
    });

    // No src, AudioContext or metadata request at startup.
    renderTitle();
    setStatus("idle");
    timeline.sync();
  };

  // The visible result is also the source of the copied text, including
  // when the first clipboard request was refused by an in-app browser.
  const promptBox = name => {
    const box = $("#" + name + "Box"), copy = $(".copyResult", box);
    const title = $(".big", box), detail = $(".idea", box);
    const copyResult = async () => {
      if (!title.textContent) { toast("先抽一个问题或挑战吧"); return; }
      if (await copyText([title.textContent, detail.textContent].filter(Boolean).join("\n"))) toast("已复制");
    };
    on(copy, "click", copyResult);
    return (label, result, autoCopy = false) => {
      $(".label", box).textContent = label;
      title.textContent = result.t;
      detail.textContent = result.s || "";
      copy.hidden = false;
      if (autoCopy) void copyResult();
      showResult(box);
    };
  };

  // The classic scripts use defer, so all controls are available here.
  setupEffects();
  for (const button of moodButtons) on(button, "click", () => setMood(button.dataset.moodBtn));
  setMood(document.documentElement.dataset.mood, false);
  createHearts();
  const idea = promptBox("idea"), game = promptBox("fun");
  on($("#ideaBtn"), "click", () => idea("约会灵感", drawIdea()));
  on($("#copyLineBtn"), "click", () => idea("开场白", { t: drawOpener() }, true));
  on($("#funQBtn"), "click", () => game("暧昧问题", drawQuestion()));
  on($("#funCBtn"), "click", () => game("心动挑战", drawChallenge()));
  createMusic();
  setupLayout();
})();
