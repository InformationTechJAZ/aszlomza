/* ============================================================================
   ZSAGames — PS4 Orbis OS System Boot Intro (1:1)
   1. LOGO         — Białe logo ZSAGames + preloading 3D, grafik i audio
   2. WARNING      — Krótki disclaimer przez 5 s (bez możliwości kliknięcia/pominięcia)
   3. WAVE         — Niebieska fala (ciągły ruch w górę-lewo bez resetów) + intro_startup.mp3
   4. WELCOME      — "Witamy z powrotem"; intro_welcome.mp3 startuje DOPIERO po końcu intro_startup.mp3
   5. TRANSITION   — Po kliknięciu: fade-out napisów i muzyki intro + chwila przerwy podczas dynamicznej
                     transformacji fal do domyślnego Home Menu -> login.mp3 + Home Screen (zoom-out -> zoom-in)
   ============================================================================ */
(() => {
  "use strict";

  const SETTINGS_STORAGE_KEY = "zsa_system_settings_v1";
  const WARNING_SEEN_STORAGE_KEY = "zsa_boot_warning_seen_v1";
  const LOGO_SEEN_STORAGE_KEY = "zsa_boot_logo_seen_v1";

  const TIMING = {
    minLogoMs: 1200,
    maxPreloadMs: 2600,           // Nie blokuje startu na wolnym 3D/obrazach — reszta doczytuje się w tle
    logoFadeOutMs: 420,
    logoSkippedFadeMs: 160,
    blackGapMs: 180,
    warningDurationMs: 5000,      // 1. start: pełne 5 s; kolejne: można pominąć
    warningFadeOutMs: 420,
    warningSkippedFadeMs: 160,
    waveToWelcomeMs: 1250,
    audioFadeOutMs: 460,
    waveReformDurationMs: 1350,
    preHomeDelayMs: 680,
    directEntryDelayMs: 360,
    zoomHoldMs: 90,
    zoomSettleMs: 960
  };

  // "IDLE" | "LOGO" | "WARNING" | "WAVE" | "WELCOME" | "TRANSITIONING" | "ENTERING" | "DONE"
  let phase = "IDLE";
  let runToken = 0;
  let startupAudioFinished = false;
  let startupAudioBlocked = false;
  let welcomeConfirmResolver = null;
  let logoSkipResolver = null;
  let logoSkippable = false;
  let warningSkipResolver = null;
  let warningSkippable = false;
  let pendingTimers = [];

  function hasSeenBootLogo() {
    try {
      return localStorage.getItem(LOGO_SEEN_STORAGE_KEY) === "1" || localStorage.getItem(WARNING_SEEN_STORAGE_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function markBootLogoSeen() {
    try {
      localStorage.setItem(LOGO_SEEN_STORAGE_KEY, "1");
    } catch (_) {}
  }

  function hasSeenBootWarning() {
    try {
      return localStorage.getItem(WARNING_SEEN_STORAGE_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function markBootWarningSeen() {
    try {
      localStorage.setItem(WARNING_SEEN_STORAGE_KEY, "1");
    } catch (_) {}
  }

  function getSkipHintText() {
    const hasPad = document.body.classList.contains("has-gamepad");
    const isMobile = document.body.classList.contains("is-mobile");
    const isTv = document.body.classList.contains("is-tv");
    if (hasPad) return "Naciśnij ✕ lub ○, aby pominąć";
    if (isTv) return "Naciśnij przycisk OK na pilocie, aby pominąć";
    if (isMobile) return "Dotknij ekranu, aby pominąć";
    return "Kliknij lub naciśnij Spację / Enter, aby pominąć";
  }

  function updateLogoSkipHintUI() {
    const hintEl = $("boot-logo-skip-hint");
    if (!hintEl) return;
    if (!logoSkippable) {
      hintEl.style.display = "none";
      return;
    }
    hintEl.textContent = getSkipHintText();
    hintEl.style.display = "block";
  }

  function updateWarningSkipHintUI() {
    const hintEl = $("boot-warning-skip-hint");
    if (!hintEl) return;
    if (!warningSkippable) {
      hintEl.style.display = "none";
      return;
    }
    hintEl.textContent = getSkipHintText();
    hintEl.style.display = "block";
  }

  const $ = (id) => document.getElementById(id);

  function sleep(ms, token) {
    return new Promise((resolve) => {
      const id = setTimeout(() => {
        pendingTimers = pendingTimers.filter((t) => t !== id);
        resolve(token === runToken);
      }, ms);
      pendingTimers.push(id);
    });
  }

  function clearAllTimers() {
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers = [];
  }

  function isIntroEnabledInSettings() {
    const urlDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
    const cfgDev = String(window.ZSA_DESKTOP_APP?.config?.device || "").toLowerCase();
    const urlSimple = (new URLSearchParams(window.location.search).get("simple") || "").toLowerCase();
    if (urlSimple === "1" || urlSimple === "true" || document.body.classList.contains("zsa-simplified-mode")) {
      return false;
    }
    if (urlDev === "tv" || cfgDev === "tv" || document.body.classList.contains("is-tv")) {
      return false;
    }
    if (window.ZSA_SETTINGS_MANAGER && typeof window.ZSA_SETTINGS_MANAGER.get === "function") {
      const s = window.ZSA_SETTINGS_MANAGER.get();
      if (s?.simplifiedMode) return false;
      return s?.introEnabled !== false;
    }
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return true;
      const parsed = JSON.parse(raw);
      if (parsed.simplifiedMode) return false;
      return parsed.introEnabled !== false;
    } catch (_) {
      return true;
    }
  }

  function setOverlayClasses(activePhase) {
    const overlay = $("ps4-boot-intro");
    if (!overlay) return;
    overlay.classList.remove(
      "phase-logo",
      "phase-warning",
      "phase-wave",
      "phase-welcome",
      "phase-entering",
      "phase-done"
    );
    if (activePhase) {
      overlay.classList.add(`phase-${activePhase}`);
    }
  }

  function updateWelcomePromptText() {
    const subEl = $("boot-welcome-sub");
    const padHintEl = $("boot-welcome-pad-hint");
    if (!subEl) return;

    const hasPad = document.body.classList.contains("has-gamepad");
    const isMobile = document.body.classList.contains("is-mobile");
    const isTv = document.body.classList.contains("is-tv");

    const isGamesMode = document.body.classList.contains("is-games-mode");

    if (hasPad) {
      subEl.textContent = "Naciśnij przycisk PS lub ✕, aby użyć kontrolera i zalogować się.";
      if (padHintEl) padHintEl.textContent = "Kontroler wykryty • Możesz też kliknąć myszką lub nacisnąć Enter";
    } else if (isTv) {
      subEl.textContent = "Naciśnij przycisk OK na pilocie telewizora, aby kontynuować.";
      if (padHintEl) padHintEl.textContent = "Obsługa pilota TV aktywna (Strzałki / OK / Wstecz / Kolory)";
    } else if (isMobile) {
      subEl.textContent = "Dotknij ekranu, aby przejść do menu głównego.";
      if (padHintEl) padHintEl.textContent = isGamesMode ? "Lub podłącz kontroler i naciśnij przycisk PS" : "";
    } else if (isGamesMode) {
      subEl.textContent = "Kliknij Enter, Spację lub myszkę — albo naciśnij przycisk PS na kontrolerze.";
      if (padHintEl) padHintEl.textContent = "Naciśnij przycisk PS na kontrolerze, aby użyć kontrolera.";
    } else {
      subEl.textContent = "Kliknij myszką albo naciśnij Enter lub Spację, aby przejść do menu.";
      if (padHintEl) padHintEl.textContent = "";
    }
  }

  /* ==================== PRELOADING ZASOBÓW NA CZARNYM EKRANIE LOGO ==================== */
  function preloadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve();
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().catch(() => {}).finally(resolve);
        } else {
          resolve();
        }
      };
      img.onerror = resolve;
      img.src = src;
    });
  }

  function preloadAudioSrc(src) {
    return new Promise((resolve) => {
      if (!src) return resolve();
      const a = new Audio();
      a.preload = "auto";
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      a.addEventListener("canplaythrough", finish, { once: true });
      a.addEventListener("loadeddata", finish, { once: true });
      a.addEventListener("error", finish, { once: true });
      setTimeout(finish, 1800);
      a.src = src;
      try { a.load(); } catch (_) { finish(); }
    });
  }

  async function preloadAllSystemAssets(token, skipPromise = null) {
    const statusEl = $("boot-logo-status");
    const tasks = [];

    const bridge = window.ZSA_CORE_BRIDGE;
    const assets = bridge && typeof bridge.getPreloadAssets === "function"
      ? bridge.getPreloadAssets()
      : { images: [], audio: [] };

    // Ładuj równolegle w tle, ale nie blokuj LOGO dłużej niż maxPreloadMs
    assets.images.slice(0, 6).forEach((src) => tasks.push(preloadImage(src)));
    assets.audio.slice(0, 4).forEach((src) => tasks.push(preloadAudioSrc(src)));

    if (window.ZSA_SCHOOL_3D && typeof window.ZSA_SCHOOL_3D.waitForReady === "function") {
      tasks.push(window.ZSA_SCHOOL_3D.waitForReady(Math.max(800, TIMING.maxPreloadMs - 400)));
    }

    const slowNoteTimer = setTimeout(() => {
      if (token === runToken && phase === "LOGO" && statusEl) {
        statusEl.classList.add("visible");
      }
    }, 1500);

    const minDisplay = sleep(TIMING.minLogoMs, token);
    const allWithTimeout = Promise.race([
      Promise.allSettled(tasks),
      sleep(TIMING.maxPreloadMs, token)
    ]);

    let wasSkipped = false;
    const fullLoadPromise = Promise.all([minDisplay, allWithTimeout]).then(() => false);

    if (skipPromise) {
      wasSkipped = await Promise.race([
        fullLoadPromise,
        skipPromise.then((ok) => (ok ? true : false))
      ]);
    } else {
      await fullLoadPromise;
    }

    clearTimeout(slowNoteTimer);
    if (statusEl) statusEl.classList.remove("visible");
    return wasSkipped;
  }

  /* ==================== ODTWARZANIE intro_startup.mp3 -> POTEM intro_welcome.mp3 ==================== */
  async function startStartupSoundSequence(token) {
    const bridge = window.ZSA_CORE_BRIDGE;
    startupAudioFinished = false;
    startupAudioBlocked = false;

    if (!bridge || typeof bridge.playOneShot !== "function") {
      startupAudioFinished = true;
      return;
    }

    const started = await bridge.playOneShot("introStartup", 0.9, () => {
      if (token !== runToken) return;
      startupAudioFinished = true;
      // Odpal intro_welcome.mp3 dopiero gdy intro_startup.mp3 się skończy i nadal jesteśmy na Welcome
      if (phase === "WELCOME" && typeof bridge.syncMusic === "function") {
        bridge.syncMusic();
      }
    });

    if (token !== runToken) return;

    if (!started) {
      // Przeglądarka zablokowała autoplay przed pierwszą interakcją
      startupAudioBlocked = true;
    }
  }

  /* ==================== PRZEJŚCIE DO HOME SCREEN: FADE AUDIO -> PAUZA + REFORM FAL -> LOGIN + ZOOM ==================== */
  async function enterHomeScreenSequence(token, fromFullIntro) {
    const bridge = window.ZSA_CORE_BRIDGE;
    startupAudioBlocked = false;

    // KROK A (TRANSITIONING): Fade-out napisów, fade-out muzyki/dźwięków intro i start dynamicznego reformu fal
    phase = "TRANSITIONING";
    setOverlayClasses("entering");

    if (bridge) {
      // Płynne wyciszenie intro_startup.mp3 (jeśli jeszcze wybrzmiewa) oraz intro_welcome.mp3
      if (typeof bridge.fadeOutOneShot === "function") {
        bridge.fadeOutOneShot("introStartup", TIMING.audioFadeOutMs);
      }
      if (typeof bridge.syncMusic === "function") {
        bridge.syncMusic(); // Zwraca "" w TRANSITIONING -> płynny fade-out intro_welcome.mp3
      }
      // Dynamiczne przeformowanie fal z ekranu Welcome do domyślnych fal Home Screen
      if (typeof bridge.startWaveMorphToHome === "function") {
        bridge.startWaveMorphToHome(
          fromFullIntro ? TIMING.waveReformDurationMs : 1150
        );
      }
    }

    // Chwila przerwy, podczas której dźwięki intro się wyciszają, a fale płynnie reformują na pustym niebieskim tle
    const pauseMs = fromFullIntro ? TIMING.preHomeDelayMs : TIMING.directEntryDelayMs;
    if (!(await sleep(pauseMs, token))) return;

    // KROK B (ENTERING): Teraz ładuje się Home Screen + odtwarza się dźwięk login.mp3 + wchodzi muzyka Home Menu
    phase = "ENTERING";

    if (bridge && typeof bridge.resetToHomeDefault === "function") {
      bridge.resetToHomeDefault();
    }

    if (bridge && typeof bridge.playOneShot === "function") {
      bridge.playOneShot("loginSound", 0.92);
    }

    // Home Screen wjeżdża lekko oddalony (zoom-out) bez zaznaczonego kafelka
    document.body.classList.add("state-intro-zoomout", "state-intro-unselected");
    document.body.classList.remove("state-intro");

    if (window.ZSA_SCHOOL_3D && typeof window.ZSA_SCHOOL_3D.sync === "function") {
      window.ZSA_SCHOOL_3D.sync();
    }

    // Faza ENTERING zwraca null -> base.js płynnie wprowadza system_menu.mp3
    if (bridge && typeof bridge.syncMusic === "function") {
      bridge.syncMusic();
    }

    if (!(await sleep(TIMING.zoomHoldMs, token))) return;
    document.body.classList.add("state-intro-zoom-settle");

    // Po zbliżeniu Home Screen do 100% — zaznacz domyślny kafelek ("Co nowego")
    if (!(await sleep(TIMING.zoomSettleMs, token))) return;

    document.body.classList.remove("state-intro-unselected");
    if (bridge && typeof bridge.playSfx === "function") {
      bridge.playSfx("move", true);
    }

    if (!(await sleep(340, token))) return;
    document.body.classList.remove("state-intro-zoomout", "state-intro-zoom-settle");
    setOverlayClasses("done");
    phase = "DONE";

    const overlay = $("ps4-boot-intro");
    if (overlay) overlay.style.display = "none";
  }

  /* ==================== GŁÓWNA SEKWENCJA INTRA 1:1 ==================== */
  async function runFullIntro(token) {
    const bridge = window.ZSA_CORE_BRIDGE;
    const overlay = $("ps4-boot-intro");
    if (!overlay) {
      document.body.classList.remove("state-intro");
      phase = "DONE";
      return;
    }

    startupAudioFinished = false;
    startupAudioBlocked = false;

    overlay.style.display = "flex";
    document.body.classList.add("state-intro");
    document.body.classList.remove("state-intro-zoomout", "state-intro-zoom-settle", "state-intro-unselected");

    // FAZA 1: Białe logo ZSA Łomża na czarnym tle + preloading w tle (po 1. starcie można pominąć jak Disclaimer)
    phase = "LOGO";
    logoSkippable = hasSeenBootLogo();
    logoSkipResolver = null;
    updateLogoSkipHintUI();
    if (bridge && typeof bridge.setWaveIntroImmediate === "function") bridge.setWaveIntroImmediate();
    if (bridge && typeof bridge.syncMusic === "function") bridge.syncMusic();
    setOverlayClasses("logo");

    let logoWasSkipped = false;
    if (logoSkippable) {
      const logoSkipPromise = new Promise((resolve) => {
        logoSkipResolver = () => resolve(token === runToken);
      });
      logoWasSkipped = await preloadAllSystemAssets(token, logoSkipPromise);
      logoSkipResolver = null;
    } else {
      await preloadAllSystemAssets(token, null);
    }
    if (token !== runToken) return;

    markBootLogoSeen();
    logoSkippable = false;
    updateLogoSkipHintUI();

    setOverlayClasses("");
    const logoExitMs = logoWasSkipped ? TIMING.logoSkippedFadeMs : (TIMING.logoFadeOutMs + TIMING.blackGapMs);
    if (!(await sleep(logoExitMs, token))) return;

    // FAZA 2: Disclaimer (1. uruchomienie: pełne 5 s; kolejne: można pominąć kliknięciem / Spacją / padem / pilotem)
    phase = "WARNING";
    warningSkippable = hasSeenBootWarning();
    warningSkipResolver = null;
    updateWarningSkipHintUI();
    setOverlayClasses("warning");

    let warningWasSkipped = false;
    if (warningSkippable) {
      const skipPromise = new Promise((resolve) => {
        warningSkipResolver = () => {
          warningWasSkipped = true;
          resolve(token === runToken);
        };
      });
      const ok = await Promise.race([sleep(TIMING.warningDurationMs, token), skipPromise]);
      warningSkipResolver = null;
      if (!ok) return;
    } else {
      if (!(await sleep(TIMING.warningDurationMs, token))) return;
    }

    markBootWarningSeen();
    warningSkippable = false;
    updateWarningSkipHintUI();

    setOverlayClasses("");
    const warnExitMs = warningWasSkipped ? TIMING.warningSkippedFadeMs : TIMING.warningFadeOutMs;
    if (!(await sleep(warnExitMs, token))) return;

    // FAZA 3: Blue Wave Screen + logo w lewym górnym rogu + intro_startup.mp3
    phase = "WAVE";
    if (bridge && typeof bridge.setWaveIntroImmediate === "function") bridge.setWaveIntroImmediate();
    setOverlayClasses("wave");
    updateWelcomePromptText();

    // Uruchom intro_startup.mp3 (intro_welcome.mp3 włączy się dopiero po jego zakończeniu!)
    startStartupSoundSequence(token);

    if (!(await sleep(TIMING.waveToWelcomeMs, token))) return;

    // FAZA 4: Ekran "Witamy z powrotem"
    phase = "WELCOME";
    updateWelcomePromptText();
    setOverlayClasses("welcome");
    if (bridge && typeof bridge.syncMusic === "function") bridge.syncMusic();

    await new Promise((resolve) => {
      welcomeConfirmResolver = resolve;
    });
    if (token !== runToken) return;

    // FAZA 5: Fade audio -> chwila przerwy i transformacja fal -> login.mp3 + Home Screen
    await enterHomeScreenSequence(token, true);
  }

  /* ==================== WEJŚCIE BEZ INTRA (GDY WYŁĄCZONE W USTAWIENIACH) ==================== */
  async function runDirectHomeEntry(token) {
    const bridge = window.ZSA_CORE_BRIDGE;
    const overlay = $("ps4-boot-intro");
    if (overlay) {
      overlay.style.display = "flex";
    }
    document.body.classList.add("state-intro");
    if (bridge && typeof bridge.setWaveIntroImmediate === "function") {
      bridge.setWaveIntroImmediate();
    }
    setOverlayClasses("entering");
    if (!(await sleep(50, token))) return;
    await enterHomeScreenSequence(token, false);
  }

  /* ==================== OBSŁUGA WEJŚCIA (KLAWIATURA / MYSZ / DOTYK / PAD) ==================== */
  function handleActionInput(source = "key") {
    const bridge = window.ZSA_CORE_BRIDGE;
    if (bridge && typeof bridge.unlockAudio === "function") {
      bridge.unlockAudio();
    }

    // Na LOGO po pierwszym uruchomieniu pozwalamy pominąć kliknięciem / Spacją / Enterem / padem / pilotem
    if (phase === "LOGO") {
      if (logoSkippable && logoSkipResolver) {
        const res = logoSkipResolver;
        logoSkipResolver = null;
        if (bridge && typeof bridge.playSfx === "function") {
          bridge.playSfx("move", true);
        }
        res();
      }
      return true;
    }

    // Na WARNING po pierwszym uruchomieniu pozwalamy pominąć kliknięciem / Spacją / Enterem / padem / pilotem
    if (phase === "WARNING") {
      if (warningSkippable && warningSkipResolver) {
        const res = warningSkipResolver;
        warningSkipResolver = null;
        if (bridge && typeof bridge.playSfx === "function") {
          bridge.playSfx("move", true);
        }
        res();
      }
      return true;
    }

    // Na TRANSITIONING i ENTERING nie przerywamy płynnej animacji wejścia
    if (phase === "TRANSITIONING" || phase === "ENTERING") {
      return true;
    }

    // Jeśli podczas fali autoplay zablokował intro_startup.mp3, kliknięcie odpala je od razu
    if (phase === "WAVE") {
      if (startupAudioBlocked) {
        startStartupSoundSequence(runToken);
      }
      return true;
    }

    // Na ekranie "Witamy z powrotem" potwierdzenie rozpoczyna płynne przejście do Home Screen
    if (phase === "WELCOME" && welcomeConfirmResolver) {
      const res = welcomeConfirmResolver;
      welcomeConfirmResolver = null;
      res();
      return true;
    }

    return phase !== "DONE" && phase !== "IDLE";
  }

  function startBootSequence(forcePlayIntro = false) {
    runToken++;
    clearAllTimers();
    welcomeConfirmResolver = null;
    logoSkipResolver = null;
    logoSkippable = false;
    warningSkipResolver = null;
    warningSkippable = false;
    startupAudioFinished = false;
    startupAudioBlocked = false;

    // Ciche wybudzenie serwera Render (Szybki Librus) w tle w momencie startu intra
    if (window.ZSA_LIBRUS_STORE && typeof window.ZSA_LIBRUS_STORE.prewarmServer === "function") {
      window.ZSA_LIBRUS_STORE.prewarmServer();
    }

    const myToken = runToken;
    const shouldPlay = forcePlayIntro || isIntroEnabledInSettings();

    if (shouldPlay) {
      runFullIntro(myToken);
    } else {
      runDirectHomeEntry(myToken);
    }
  }
  /* ==================== PUBLICZNE API ==================== */
  window.ZSA_INTRO = {
    getPhase: () => phase,
    isActive: () => phase !== "DONE" && phase !== "IDLE",
    isBlockingInput: () => phase !== "DONE" && phase !== "IDLE",
    isWaveScreenActive: () => phase === "WAVE" || phase === "WELCOME",
    getDesiredMusicSrc() {
      if (phase === "LOGO" || phase === "WARNING" || phase === "WAVE" || phase === "TRANSITIONING") {
        return "";
      }
      if (phase === "WELCOME") {
        // intro_welcome.mp3 gra DOPIERO gdy intro_startup.mp3 się skończy
        if (!startupAudioFinished) return "";
        return (typeof SOUND_CONFIG !== "undefined" && SOUND_CONFIG.introWelcomeMusic) || "";
      }
      return null; // ENTERING / DONE -> normalna muzyka Home Menu (system_menu.mp3)
    },
    handleActionInput,
    replayIntro() {
      startBootSequence(true);
    }
  };

  function bindIntroEvents() {
    const overlay = $("ps4-boot-intro");
    if (overlay) {
      overlay.addEventListener("pointerdown", (e) => {
        if (!window.ZSA_INTRO.isActive()) return;
        e.preventDefault();
        e.stopPropagation();
        handleActionInput("pointer");
      });
    }

    const syncAllIntroPrompts = () => {
      updateWelcomePromptText();
      updateLogoSkipHintUI();
      updateWarningSkipHintUI();
    };
    window.addEventListener("gamepadconnected", syncAllIntroPrompts);
    window.addEventListener("gamepaddisconnected", syncAllIntroPrompts);
  }

  function boot() {
    bindIntroEvents();
    if (window.ZSA_ACCESS_GATE && !window.ZSA_ACCESS_GATE.isUnlocked()) {
      window.ZSA_ACCESS_GATE.onUnlock(() => {
        startBootSequence(false);
      });
      return;
    }
    startBootSequence(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();