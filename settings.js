/* =========================================================================
   ZSAGames — Moduł "Ustawienia" (Motywy, Tło, 3D, Audio, Intro i System PS4)
   ========================================================================= */
(function () {
  "use strict";

  const STORAGE_KEY = "zsa_system_settings_v1";
  

  function isTvDevice() {
    const urlDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
    const cfgDev = String(window.ZSA_DESKTOP_APP?.config?.device || "").toLowerCase();
    return urlDev === "tv" || cfgDev === "tv" || document.body.classList.contains("is-tv");
  }

  function isMobileTouchDevice() {
    try {
      const ua = navigator.userAgent || "";
      const urlDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
      if (urlDev === "pc" || urlDev === "tv") return false;
      if (urlDev === "phone" || urlDev === "tablet") return true;
      const hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
      const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
      const uaMob = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(ua);
      return Boolean(hasTouch && (uaMob || isIPadOS));
    } catch (_) {
      return false;
    }
  }

  function buildDefaultSettings() {
    const mobileTouch = isMobileTouchDevice();
    const tvDevice = isTvDevice();
    const silentByDefault = mobileTouch || tvDevice;

    return {
      theme: "zsa-mans",
      paletteVersion: 4,
      customBg: "#162a54",
      customWave: "#f28130",
      wavesEnabled: true,
      sparklesEnabled: true,
      school3dEnabled: !mobileTouch,
      school3dMode: "wireframe",
      rayTracingEnabled: true,
      sfxEnabled: !silentByDefault,
      sfxVolume: 0.75,
      musicEnabled: !silentByDefault,
      musicVolume: 1.0,
      showBellInTopBar: true,
      internalBrowserEnabled: true,
      openInNewTab: true,
      reducedMotion: false,
      cleanSchoolMode: true,
      pinnedClass: "",
      introEnabled: !tvDevice,
      highContrast: false,
      largeText: false,
      simplifiedMode: false,
      language: "pl"
    };
  }

  const DEFAULT_SETTINGS = buildDefaultSettings();

  const THEME_PRESETS = {
    "zsa-mans": {
      id: "zsa-mans",
      name: "ZSA MANS Łomża (Oficjalny)",
      desc: "Barwy ZSA: królewski granat logo, łupkowy błękit budynku i miękka pomarańczowo-terakotowa wstęga.",
      preview: "linear-gradient(135deg, #102694 0%, #23344f 58%, #e06d28 100%)",
      bodyBg: "#0d182d",
      bgStops: ["#122668", "#1b337d", "#182947", "#0d172b"],
      glow: ["rgba(242, 134, 58, 0.16)", "rgba(56, 108, 212, 0.15)", "rgba(13, 23, 43, 0)"],
      waves: [
        ["rgba(16, 30, 62, 0.48)", "rgba(24, 54, 138, 0.36)", "rgba(128, 168, 232, 0.12)"],
        ["rgba(24, 44, 96, 0.40)", "rgba(222, 112, 46, 0.23)", "rgba(255, 174, 112, 0.13)"],
        ["rgba(35, 56, 92, 0.28)", "rgba(160, 188, 224, 0.16)", "rgba(236, 242, 249, 0.06)"]
      ],
      crests: ["rgba(196, 216, 245, 0.34)", "rgba(255, 198, 152, 0.46)", "rgba(228, 236, 246, 0.30)"],
      sparkle: "rgba(255, 224, 196, 0.38)",
      accent: "#f28436",
      focusCyan: "#96bef5",
      highlight: "#f59649",
      tileTop: "#1a388c",
      tileMid: "#152b63",
      tileBot: "#102042",
      glassBg: "rgba(16, 28, 52, 0.66)",
      cardBg: "rgba(22, 37, 66, 0.60)",
      cardHover: "rgba(33, 55, 96, 0.78)",
      tabActive: "rgba(28, 66, 156, 0.84)",
      wireframeColor: 0xc2d4ec,
      fogColor: 0x142442,
      fillColor: 0x101e38
    },
    "zsa-facade": {
      id: "zsa-facade",
      name: "Budynek ZSA (Łupkowy Granat & Terakota)",
      desc: "Stonowana paleta wprost z elewacji budynku ZSA: matowy granat, jasny tynk architektoniczny i terakota.",
      preview: "linear-gradient(135deg, #23344f 0%, #344a6b 54%, #c95f32 100%)",
      bodyBg: "#131d2e",
      bgStops: ["#1f304a", "#2a4061", "#1b2940", "#111a29"],
      glow: ["rgba(222, 126, 82, 0.17)", "rgba(130, 158, 196, 0.12)", "rgba(17, 26, 41, 0)"],
      waves: [
        ["rgba(22, 34, 54, 0.46)", "rgba(48, 72, 108, 0.34)", "rgba(192, 206, 224, 0.12)"],
        ["rgba(35, 52, 79, 0.38)", "rgba(204, 102, 58, 0.24)", "rgba(240, 168, 132, 0.13)"],
        ["rgba(52, 70, 98, 0.26)", "rgba(188, 200, 214, 0.16)", "rgba(238, 242, 246, 0.06)"]
      ],
      crests: ["rgba(210, 220, 232, 0.34)", "rgba(246, 194, 164, 0.44)", "rgba(228, 234, 242, 0.28)"],
      sparkle: "rgba(245, 226, 212, 0.36)",
      accent: "#e07a47",
      focusCyan: "#b5cae6",
      highlight: "#ec9662",
      tileTop: "#293e5e",
      tileMid: "#21324d",
      tileBot: "#172438",
      glassBg: "rgba(22, 33, 51, 0.68)",
      cardBg: "rgba(30, 44, 66, 0.62)",
      cardHover: "rgba(42, 61, 90, 0.78)",
      tabActive: "rgba(52, 78, 118, 0.84)",
      wireframeColor: 0xd0d9e4,
      fogColor: 0x1b2940,
      fillColor: 0x152133
    },
    "ps4-blue": {
      id: "ps4-blue",
      name: "Spokojny Błękit (Calm Flow)",
      desc: "Miękki, stonowany błękit z powolnymi, jedwabistymi falami — stworzony do codziennego użytku w szkole.",
      preview: "linear-gradient(135deg, #124285 0%, #1c5ba8 52%, #0a1f44 100%)",
      bodyBg: "#0a1e42",
      bgStops: ["#0f3975", "#195299", "#103166", "#091d40"],
      glow: ["rgba(155, 212, 255, 0.24)", "rgba(74, 146, 232, 0.12)", "rgba(10, 32, 74, 0)"],
      waves: [
        ["rgba(11, 37, 88, 0.42)", "rgba(44, 114, 206, 0.32)", "rgba(148, 206, 255, 0.12)"],
        ["rgba(18, 56, 122, 0.36)", "rgba(86, 156, 235, 0.26)", "rgba(205, 234, 255, 0.13)"],
        ["rgba(30, 78, 156, 0.26)", "rgba(138, 198, 252, 0.18)", "rgba(240, 248, 255, 0.06)"]
      ],
      crests: ["rgba(212, 236, 255, 0.36)", "rgba(242, 250, 255, 0.48)", "rgba(184, 224, 255, 0.26)"],
      sparkle: "rgba(232, 245, 255, 0.38)",
      accent: "#5baeff",
      focusCyan: "#9ed0ff",
      wireframeColor: 0x96c9f7,
      fogColor: 0x0f3166,
      fillColor: 0x0b2552
    },
    "calm-mist": {
      id: "calm-mist",
      name: "Akademicka Mgła (Soft Slate)",
      desc: "Minimalistyczny, wyciszony błękit łupkowy i perłowe fale — czysty, profesjonalny wygląd szkolny.",
      preview: "linear-gradient(135deg, #213c61 0%, #2d517d 52%, #112036 100%)",
      bodyBg: "#111f33",
      bgStops: ["#1c3454", "#274770", "#182c47", "#0f1d30"],
      glow: ["rgba(190, 222, 250, 0.20)", "rgba(110, 156, 205, 0.10)", "rgba(15, 29, 48, 0)"],
      waves: [
        ["rgba(22, 42, 70, 0.42)", "rgba(68, 112, 164, 0.30)", "rgba(180, 212, 242, 0.12)"],
        ["rgba(30, 56, 90, 0.36)", "rgba(104, 150, 198, 0.24)", "rgba(218, 235, 252, 0.12)"],
        ["rgba(44, 74, 112, 0.26)", "rgba(150, 190, 230, 0.18)", "rgba(242, 248, 255, 0.06)"]
      ],
      crests: ["rgba(215, 232, 248, 0.34)", "rgba(242, 248, 255, 0.44)", "rgba(186, 212, 238, 0.24)"],
      sparkle: "rgba(236, 244, 252, 0.34)",
      accent: "#7db7eb",
      focusCyan: "#b8daf8",
      wireframeColor: 0xa6c7e6,
      fogColor: 0x172b45,
      fillColor: 0x13243b
    },
    "dark-oled": {
      id: "dark-oled",
      name: "Ciemny Motyw (Midnight OLED)",
      desc: "Głęboka czerń i grafit z delikatnym srebrno-niebieskim światłem — idealny na wieczór.",
      preview: "linear-gradient(135deg, #121826 0%, #090d16 55%, #020306 100%)",
      bodyBg: "#04060a",
      bgStops: ["#0d1320", "#121a2b", "#070a12", "#020306"],
      glow: ["rgba(120, 165, 235, 0.18)", "rgba(45, 70, 120, 0.09)", "rgba(2, 3, 6, 0)"],
      waves: [
        ["rgba(12, 18, 32, 0.56)", "rgba(38, 56, 92, 0.40)", "rgba(120, 155, 215, 0.14)"],
        ["rgba(18, 26, 44, 0.48)", "rgba(62, 88, 138, 0.34)", "rgba(165, 195, 245, 0.14)"],
        ["rgba(28, 38, 62, 0.34)", "rgba(95, 125, 180, 0.22)", "rgba(215, 230, 255, 0.08)"]
      ],
      crests: ["rgba(165, 195, 240, 0.42)", "rgba(220, 235, 255, 0.56)", "rgba(120, 150, 200, 0.28)"],
      sparkle: "rgba(205, 222, 250, 0.42)",
      accent: "#60a5fa",
      focusCyan: "#93c5fd",
      wireframeColor: 0x7b98c9,
      fogColor: 0x070a12,
      fillColor: 0x0a0f1a
    },
    "zsa-gold": {
      id: "zsa-gold",
      name: "ZSA Akademicki (Granat & Złoto)",
      desc: "Barwy Zespołu Szkół Akademickich: królewski granat połączony ze złotym połyskiem.",
      preview: "linear-gradient(135deg, #0b245c 0%, #143678 52%, #7a5d0c 100%)",
      bodyBg: "#04112e",
      bgStops: ["#071b47", "#0f2f73", "#061538", "#02091c"],
      glow: ["rgba(245, 196, 24, 0.28)", "rgba(195, 145, 20, 0.13)", "rgba(2, 9, 28, 0)"],
      waves: [
        ["rgba(8, 22, 66, 0.54)", "rgba(120, 92, 18, 0.34)", "rgba(245, 196, 24, 0.16)"],
        ["rgba(14, 38, 96, 0.48)", "rgba(180, 140, 24, 0.30)", "rgba(255, 228, 120, 0.18)"],
        ["rgba(22, 54, 128, 0.36)", "rgba(220, 178, 42, 0.22)", "rgba(255, 245, 195, 0.09)"]
      ],
      crests: ["rgba(255, 220, 105, 0.55)", "rgba(255, 244, 195, 0.72)", "rgba(245, 196, 24, 0.38)"],
      sparkle: "rgba(255, 232, 145, 0.58)",
      accent: "#f5c418",
      focusCyan: "#fde068",
      wireframeColor: 0xf5c418,
      fogColor: 0x061538,
      fillColor: 0x0a1c42
    },
    "crimson": {
      id: "crimson",
      name: "Karmazynowy (Flow Red)",
      desc: "Dynamiczna głęboka czerwień z płynnymi, kontrastowymi falami w tle.",
      preview: "linear-gradient(135deg, #8a0c29 0%, #5c061b 55%, #1f0209 100%)",
      bodyBg: "#24030c",
      bgStops: ["#7d0a24", "#a31234", "#4f0618", "#1f0209"],
      glow: ["rgba(255, 120, 150, 0.30)", "rgba(205, 36, 74, 0.15)", "rgba(31, 2, 9, 0)"],
      waves: [
        ["rgba(72, 4, 22, 0.54)", "rgba(182, 24, 62, 0.40)", "rgba(255, 120, 150, 0.15)"],
        ["rgba(104, 10, 34, 0.48)", "rgba(220, 48, 88, 0.34)", "rgba(255, 175, 195, 0.16)"],
        ["rgba(138, 18, 48, 0.34)", "rgba(255, 95, 130, 0.22)", "rgba(255, 230, 238, 0.08)"]
      ],
      crests: ["rgba(255, 195, 210, 0.52)", "rgba(255, 235, 240, 0.68)", "rgba(255, 140, 168, 0.36)"],
      sparkle: "rgba(255, 222, 232, 0.50)",
      accent: "#ff5c7c",
      focusCyan: "#ff9db2",
      wireframeColor: 0xff859f,
      fogColor: 0x450514,
      fillColor: 0x2b040e
    },
    "emerald": {
      id: "emerald",
      name: "Szmaragdowy (Emerald Flow)",
      desc: "Spokojny, głęboki szmaragd z miętowymi falami i czystym kontrastem.",
      preview: "linear-gradient(135deg, #066b52 0%, #044535 55%, #011a14 100%)",
      bodyBg: "#021e17",
      bgStops: ["#044e3c", "#067056", "#03362a", "#011a14"],
      glow: ["rgba(78, 242, 168, 0.28)", "rgba(16, 165, 114, 0.14)", "rgba(1, 26, 20, 0)"],
      waves: [
        ["rgba(2, 46, 35, 0.54)", "rgba(14, 138, 98, 0.40)", "rgba(78, 242, 168, 0.15)"],
        ["rgba(6, 74, 56, 0.46)", "rgba(28, 178, 128, 0.34)", "rgba(167, 243, 208, 0.16)"],
        ["rgba(12, 102, 76, 0.34)", "rgba(78, 220, 168, 0.22)", "rgba(225, 255, 242, 0.08)"]
      ],
      crests: ["rgba(167, 243, 208, 0.54)", "rgba(225, 255, 242, 0.70)", "rgba(78, 242, 168, 0.36)"],
      sparkle: "rgba(204, 255, 232, 0.50)",
      accent: "#10b981",
      focusCyan: "#6ee7b7",
      wireframeColor: 0x6ee7b7,
      fogColor: 0x033025,
      fillColor: 0x04261d
    },
    "cyberpunk": {
      id: "cyberpunk",
      name: "Aksamitna Otchłań (Neon Violet)",
      desc: "Neonowy fiolet z poświatą magenta i cyjan — w klimacie Aksamitnej Otchłani.",
      preview: "linear-gradient(135deg, #4c1d95 0%, #2a0a5e 55%, #09031a 100%)",
      bodyBg: "#0d0424",
      bgStops: ["#2d0d68", "#48169c", "#1a0742", "#09031a"],
      glow: ["rgba(220, 105, 255, 0.32)", "rgba(105, 48, 220, 0.16)", "rgba(9, 3, 26, 0)"],
      waves: [
        ["rgba(30, 8, 72, 0.54)", "rgba(124, 45, 212, 0.42)", "rgba(192, 132, 252, 0.16)"],
        ["rgba(52, 14, 112, 0.46)", "rgba(168, 65, 240, 0.34)", "rgba(126, 228, 255, 0.16)"],
        ["rgba(74, 22, 148, 0.34)", "rgba(216, 115, 255, 0.24)", "rgba(245, 225, 255, 0.08)"]
      ],
      crests: ["rgba(232, 180, 255, 0.56)", "rgba(185, 242, 255, 0.72)", "rgba(216, 115, 255, 0.38)"],
      sparkle: "rgba(240, 212, 255, 0.55)",
      accent: "#c084fc",
      focusCyan: "#e879f9",
      wireframeColor: 0xd8b4fe,
      fogColor: 0x1a0742,
      fillColor: 0x140633
    }
  };

  let currentSettings = loadSettings();
  let activeCategory = "themes"; // "themes" | "display" | "audio" | "system"
  let clearCacheArmed = false;
  let clearCacheTimer = null;

  const $ = (id) => document.getElementById(id);

  function sfx(type) {
    if (typeof playCustomWav === "function") {
      try { playCustomWav(type); } catch (_) {}
    }
  }

  function hexToRgb(hex) {
    const clean = String(hex || "#0039a6").replace("#", "").trim();
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 0, g: 57, b: 166 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function scaleRgb(rgb, factor) {
    return {
      r: Math.max(0, Math.min(255, Math.round(rgb.r * factor))),
      g: Math.max(0, Math.min(255, Math.round(rgb.g * factor))),
      b: Math.max(0, Math.min(255, Math.round(rgb.b * factor)))
    };
  }

  function mixRgb(a, b, t) {
    return {
      r: Math.round(a.r + (b.r - a.r) * t),
      g: Math.round(a.g + (b.g - a.g) * t),
      b: Math.round(a.b + (b.b - a.b) * t)
    };
  }

  function rgbToHex({ r, g, b }) {
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  function rgbToInt({ r, g, b }) {
    return (r << 16) | (g << 8) | b;
  }

  function rgba({ r, g, b }, a) {
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  function buildCustomTheme(bgHex, waveHex) {
    const bg = hexToRgb(bgHex);
    const wv = hexToRgb(waveHex);
    const white = { r: 255, g: 255, b: 255 };

    const stop0 = rgbToHex(scaleRgb(bg, 0.92));
    const stop1 = rgbToHex(scaleRgb(bg, 1.15));
    const stop2 = rgbToHex(scaleRgb(bg, 0.62));
    const stop3 = rgbToHex(scaleRgb(bg, 0.34));
    const lightWv = mixRgb(wv, white, 0.45);
    const brightWv = mixRgb(wv, white, 0.78);

    return {
      id: "custom",
      name: "Własny Motyw",
      desc: "Twoja własna kombinacja koloru tła i fal.",
      preview: `linear-gradient(135deg, ${stop1} 0%, ${stop2} 60%, ${rgbToHex(wv)} 100%)`,
      bodyBg: stop3,
      bgStops: [stop0, stop1, stop2, stop3],
      glow: [rgba(lightWv, 0.32), rgba(wv, 0.15), rgba(scaleRgb(bg, 0.3), 0)],
      waves: [
        [rgba(scaleRgb(bg, 0.45), 0.54), rgba(wv, 0.42), rgba(lightWv, 0.15)],
        [rgba(scaleRgb(bg, 0.65), 0.46), rgba(mixRgb(wv, white, 0.18), 0.35), rgba(brightWv, 0.16)],
        [rgba(scaleRgb(bg, 0.85), 0.34), rgba(lightWv, 0.24), rgba(brightWv, 0.08)]
      ],
      crests: [rgba(lightWv, 0.55), rgba(brightWv, 0.72), rgba(wv, 0.38)],
      sparkle: rgba(brightWv, 0.52),
      accent: rgbToHex(wv),
      focusCyan: rgbToHex(lightWv),
      wireframeColor: rgbToInt(lightWv),
      fogColor: rgbToInt(scaleRgb(bg, 0.55)),
      fillColor: rgbToInt(scaleRgb(bg, 0.35))
    };
  }

  function getActiveThemeConfig() {
    if (currentSettings.theme === "custom") {
      return buildCustomTheme(currentSettings.customBg, currentSettings.customWave);
    }
    return THEME_PRESETS[currentSettings.theme] || THEME_PRESETS["zsa-mans"];
  }

  function getDesktopCfg() {
    return window.ZSA_DESKTOP_APP?.config || null;
  }

  function loadSettings() {
    const dCfg = getDesktopCfg();
    const settingsLocked = dCfg?.allowSettings === false;
    const modeLocked = settingsLocked || dCfg?.allowModeSwitch === false;
    const themeLocked = settingsLocked || dCfg?.allowThemeChange === false;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const urlParams = new URLSearchParams(window.location.search);
      const urlType = (urlParams.get("type") || "").toLowerCase();
      const urlMode = (urlParams.get("mode") || "").toLowerCase();
      const forcedGames = urlType === "games" || (Boolean(dCfg) && (urlMode === "games" || dCfg?.mode === "games"));
      const mobileTouch = isMobileTouchDevice();
      const isPhone = /Android|iPhone|iPod|IEMobile|Opera Mini/i.test(navigator.userAgent || "");
      const default3d = typeof parsed.school3dEnabled === "boolean" ? parsed.school3dEnabled : !isPhone;

      let resolvedTheme = parsed.theme || dCfg?.defaultTheme || DEFAULT_SETTINGS.theme;
      if ((parsed.paletteVersion || 0) < 2 && (!parsed.theme || parsed.theme === "ps4-blue")) {
        resolvedTheme = dCfg?.defaultTheme || "zsa-mans";
      }
      if (themeLocked && dCfg?.defaultTheme) {
        resolvedTheme = dCfg.defaultTheme;
      }

      // Domyślnie zawsze Tryb Szkolny — wersja z grami uruchamia się wyłącznie przez ?type=games
      const resolvedCleanSchool = !forcedGames;
      const urlSimple = (urlParams.get("simple") || "").toLowerCase();
      const resolvedSimplified =
        urlSimple === "1" || urlSimple === "true"
          ? true
          : urlSimple === "0" || urlSimple === "false"
            ? false
            : Boolean(parsed.simplifiedMode);

      const tvDevice = isTvDevice();
      const silentByDefault = mobileTouch || tvDevice;

      const resolvedSfx = tvDevice
        ? false
        : mobileTouch && (parsed.paletteVersion || 0) < 4
          ? false
          : typeof parsed.sfxEnabled === "boolean"
            ? parsed.sfxEnabled
            : !silentByDefault;

      const resolvedMusic = tvDevice
        ? false
        : mobileTouch && (parsed.paletteVersion || 0) < 4
          ? false
          : typeof parsed.musicEnabled === "boolean"
            ? parsed.musicEnabled
            : !silentByDefault;

      const resolvedIntro = tvDevice
        ? false
        : settingsLocked && typeof dCfg?.introEnabled === "boolean"
          ? dCfg.introEnabled
          : typeof parsed.introEnabled === "boolean"
            ? parsed.introEnabled
            : (typeof dCfg?.introEnabled === "boolean" ? dCfg.introEnabled : true);

      const resolvedPinnedClass = settingsLocked && typeof dCfg?.pinnedClass === "string"
        ? dCfg.pinnedClass
        : (parsed.pinnedClass || dCfg?.pinnedClass || "");

      return {
        ...buildDefaultSettings(),
        ...parsed,
        theme: resolvedTheme,
        paletteVersion: 4,
        school3dEnabled: default3d,
        school3dMode: "wireframe",
        rayTracingEnabled: typeof parsed.rayTracingEnabled === "boolean" ? parsed.rayTracingEnabled : true,
        sfxEnabled: resolvedSfx,
        musicEnabled: resolvedMusic,
        introEnabled: resolvedIntro,
        pinnedClass: resolvedPinnedClass,
        cleanSchoolMode: resolvedCleanSchool,
        simplifiedMode: resolvedSimplified,
        language: (() => {
          const urlLang = (new URLSearchParams(window.location.search).get("lang") || "").toLowerCase();
          if (["pl", "en", "uk"].includes(urlLang)) return urlLang;
          return ["pl", "en", "uk"].includes(parsed.language) ? parsed.language : "pl";
        })()
      };
    } catch (_) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSettings));
    } catch (_) {}
  }

  /* ==================== LIVE AUTOMATIC TRANSLATION ENGINE v4 (PL / EN / UK) ==================== */
  const TRANS_CACHE_PREFIX = "zsa_live_i18n_v4_";
  const TRANS_CACHE_MAX = 2400;
  const origNodeText = new WeakMap();
  const lastAppliedNodeText = new WeakMap();
  const origAttrMap = new WeakMap();
  const lastAppliedAttrMap = new WeakMap();

  let activeLiveLang = "pl";
  let liveObserver = null;
  let viewAttrObserver = null;
  let fetchDebounceTimer = null;
  let isApplyingLiveDom = false;
  let translationSessionId = 0;
  let googleApiBlockedUntil = 0;
  let liveStatusText = "";
  const memCaches = { en: null, uk: null };
  const inFlightKeys = { en: new Set(), uk: new Set() };
  const failedRetryCount = { en: new Map(), uk: new Map() };

  // Wbudowany rdzeń UI (0 ms, działa nawet offline i przy każdym tyknięciu zegara)
  const CORE_DICT = {
    en: {
      "Co nowego": "What's New",
      "Szybki Librus": "Quick Librus",
      "Kalkulator Ocen": "Grade Calculator",
      "Plan Lekcji": "Timetable",
      "Plan Nauczycieli": "Teachers' Schedule",
      "Terminarz": "Calendar",
      "Jakie Autobusy?": "Which Buses?",
      "Przystanek Szkolny": "School Bus Stop",
      "Przystanek Szkolny — MPK Łomża": "School Bus Stop — MPK Łomża",
      "Na żywo (Pn–Pt)": "Live (Mon–Fri)",
      "Rozkład (Pn–Pt)": "Timetable (Mon–Fri)",
      "Podgląd 1:1": "Live Page 1:1",
      "Na przystanku": "At stop",
      "Rozkład": "Scheduled",
      "Wszystkie": "All",
      "Gry": "Games",
      "Kierunki Kształcenia": "Study Programs",
      "Dokumentacja": "Documentation",
      "Kontakt": "Contact",
      "Ustawienia": "Settings",
      "Informacje": "Information",
      "Start": "Start",
      "Wróć": "Back",
      "‹ Wróć": "‹ Back",
      "← Wróć": "← Back",
      "Wstecz": "Back",
      "Wybierz / Uruchom": "Select / Launch",
      "Nawigacja": "Navigation",
      "Odśwież": "Refresh",
      "Odśwież Dane": "Refresh Data",
      "Odśwież wieści": "Refresh news",
      "Wyloguj": "Log out",
      "Wyjdź": "Exit",
      "Wyjście": "Exit",
      "Wyłącz": "Turn Off",
      "Opcje zasilania": "Power Options",
      "Zasilanie": "Power",
      "ZAMKNIJ APLIKACJĘ": "CLOSE APPLICATION",
      "WSTRZYMAJ SYSTEM": "SUSPEND SYSTEM",
      "Przygotowywanie do wyłączenia ZSA Łomża...": "Preparing to turn off ZSA Łomża...",
      "Nie zamykaj ręcznie okna ani nie wyłączaj zasilania,": "Do not close the window or turn off power,",
      "dopóki aplikacja ZSA Łomża nie zakończy pracy.": "until ZSA Łomża finishes shutting down.",
      "Anuluj": "Cancel",
      "Zamknij": "Close",
      "Zapisz": "Save",
      "Wyczyść": "Clear",
      "Szukaj": "Search",
      "Otwórz": "Open",
      "Dziś": "Today",
      "Dzisiaj": "Today",
      "Jutro": "Tomorrow",
      "Kalendarz": "Calendar",
      "Zmiany": "Changes",
      "Egzaminy": "Exams",
      "Kalendarz ZSA": "ZSA Calendar",
      "Dni Wolne & Nieobecności": "Holidays & Absences",
      "Dzień wolny": "Day off",
      "Nieobecność": "Absence",
      "Nieobecność nauczyciela": "Teacher absence",
      "Zastępstwo": "Substitution",
      "Nowe oceny (ten tydzień)": "New grades (this week)",
      "Przenieś do kosza": "Move to trash",
      "Usuń trwale": "Delete permanently",
      "Uczniowie": "Students",
      "Pedagodzy / Psycholog": "Counselors / Psychologist",
      "Niezbędnik IT": "IT Toolkit",
      "Tryb uproszczony (dla nauczycieli)": "Simplified mode (for teachers)",
      "Wróć do pełnego interfejsu": "Back to full interface",
      "Wszystkie (Półrocze)": "All (Semester)",
      "Zapamiętaj login i hasło na tym telefonie": "Remember login and password on this phone",
      "Automatyczne logowanie przy starcie aplikacji": "Auto-login on app startup",
      "Automatyczne logowanie do Szybkiego Librusa": "Quick Librus Auto-Login",
      "Strona ZSA": "ZSA Website",
      "Otwórz Librus →": "Open Librus →",
      "Brak wpisanej": "Not specified",
      "Grafika i Szkoła": "Graphics & School",
      "Egzaminy": "Exams",
      "Odwołane": "Canceled",
      "Odwołane lekcje": "Canceled lessons",
      "Sprawdzian": "Test",
      "Kartkówka": "Quiz",
      "Odpowiedź ustna": "Oral Answer",
      "Inne": "Other",
      "Normalny dzień zajęć": "Regular school day",
      "Brak zaplanowanych zmian i wydarzeń.": "No scheduled changes or events.",
      "Brak nadchodzących zmian": "No upcoming changes",
      "Zajęcia odbywają się zgodnie z planem.": "Classes follow the regular schedule.",
      "Wszystkie zmiany": "All changes",
      "Zastępstwa": "Substitutions",
      "Nieobecności nauczycieli": "Teacher absences",
      "Cały dzień": "All day",
      "Poza lekcjami": "Outside lessons",
      "Poza godzinami lekcji": "Outside school hours",
      "Zajęcia w ZSA: Pn–Pt od 8:00": "Classes at ZSA: Mon–Fri from 8:00",
      "Godzina:": "Time:",
      "Lek.": "No.",
      "Godziny": "Hours",
      "Poniedziałek": "Monday",
      "Wtorek": "Tuesday",
      "Środa": "Wednesday",
      "Czwartek": "Thursday",
      "Piątek": "Friday",
      "Sobota": "Saturday",
      "Niedziela": "Sunday",
      "Pon": "Mon",
      "Wt": "Tue",
      "Śr": "Wed",
      "Czw": "Thu",
      "Pią": "Fri",
      "Pn": "Mon",
      "Pi": "Fri",
      "Tabela": "Table",
      "Wykaz przerw międzylekcyjnych": "School Break Schedule",
      "Legenda skrótów przedmiotów (ZSA w Łomży)": "Subject Abbreviations Legend",
      "Gdzie teraz ma klasa? (Live)": "Where is a class now? (Live)",
      "Otwórz plan": "Open schedule",
      "Akademickie Liceum Ogólnokształcące": "Academic High School",
      "Akademickie Technikum": "Academic Technical School",
      "Kategorie ustawień": "Settings Categories",
      "Motywy i kolory": "Themes & Colors",
      "Tło, fale i 3D": "Background, Waves & 3D",
      "Dźwięk i muzyka": "Sound & Music",
      "Interfejs i system": "Interface & System",
      "Motywy i Kolory Systemu": "System Themes & Colors",
      "Tło, Fale i Model 3D": "Background, Waves & 3D Model",
      "Ekran startowy (ZSA Łomża Intro)": "Startup Intro Screen",
      "Otwieraj linki w nowej karcie": "Open links in new tab",
      "Animowane fale w tle": "Animated background waves",
      "Muzyka tła systemu (.mp3)": "System background music (.mp3)",
      "Dźwięk Menu i Muzyka": "Menu Sound & Music",
      "Interfejs, Szkoła i System": "Interface, School & System",
      "Tryb Szkolny": "School Mode",
      "Tryb z Grami": "Games Mode",
      "Język interfejsu / Automatic Translation": "Interface Language / Automatic Translation",
      "Intro startowe PS4 (ZSA Łomża Boot Intro)": "Startup Boot Intro",
      "Podgląd sekwencji startowej": "Preview startup sequence",
      "Odtwórz intro teraz": "Play intro now",
      "Tryb menu głównego (Szkolny / Gry)": "Main menu mode (School / Games)",
      "Moja klasa (opcjonalnie — tylko na własny PC / telefon)": "My class (optional — personal PC / phone)",
      "Brak (komputer szkolny)": "None (school PC)",
      "Licznik czasu do dzwonka w pasku górnym": "Bell countdown in top bar",
      "Otwieraj gry i linki w nowej karcie": "Open games & links in new tab",
      "Przywróć ustawienia domyślne": "Restore default settings",
      "Przywróć domyślne": "Reset defaults",
      "Wyczyść zapisane dane przeglądarki": "Clear saved browser data",
      "Wyczyść dane": "Clear data",
      "Zakończ aplikację": "Quit application",
      "Wyłącz aplikację": "Quit app",
      "Aktualizacje aplikacji (GitHub)": "App Updates (GitHub)",
      "Sprawdź aktualizacje": "Check for updates",
      "Zaktualizuj teraz": "Update now",
      "Odśwież stronę": "Refresh page",
      "Wbudowana przeglądarka (Internal Browser)": "Internal Browser",
      "Odśwież dyżury": "Refresh hours",
      "Pedagodzy szkolni": "School Counselors",
      "Psycholog szkolny": "School Psychologist",
      "Odwołana": "Canceled",
      "Zastępstwo": "Substitution",
      "Zainstaluj i zrestartuj": "Install & restart",
      "Nowy update znaleziony!": "New update found!",
      "Później": "Later",
      "Dostępna aktualizacja aplikacji": "App update available",
      "Animowane fale PS4 w tle": "Animated background waves",
      "Cząsteczki i iskierki tła": "Background particles & sparkles",
      "Budynek szkoły 3D w tle (Wireframe)": "3D school building background (Wireframe)",
      "Wysoki kontrast (WCAG — żółto-czarny)": "High contrast (WCAG — yellow & black)",
      "Powiększona czcionka interfejsu (WCAG)": "Larger interface font (WCAG)",
      "Tryb oszczędny / Mniej animacji": "Power saving / Reduced motion",
      "Dźwięki nawigacji menu (.wav)": "Menu navigation sounds",
      "Głośność dźwięków menu": "Menu sound volume",
      "Muzyka tła systemu i gier (.mp3)": "System & game background music",
      "Głośność muzyki w tle": "Background music volume",
      "Aktywny": "Active",
      "Wyciszone": "Muted",
      "Audio Aktywne": "Audio Active",
      "Dziennik Elektroniczny": "Electronic Gradebook",
      "Zaloguj do Synergii": "Sign in to Synergia",
      "Hasło": "Password",
      "Nowości": "Feed",
      "Wiadomości": "Messages",
      "Napisz": "Compose",
      "Ogłoszenia": "Announcements",
      "Zadania": "Homework",
      "Oceny": "Grades",
      "Frekwencja i Tematy": "Attendance & Topics",
      "Wykaz %": "Attendance %",
      "Moduły": "Modules",
      "Narzędzia": "Tools",
      "Średnia i Cel": "Average & Goal",
      "Ocena z Punktów (%)": "Grade from Points (%)",
      "Bezpieczna Frekwencja": "Safe Attendance",
      "Punkty Zachowania": "Behavior Points",
      "Zabierz na telefon": "Take to your phone",
      "Zespół Szkół Akademickich": "Academic Schools Complex",
      "Zespół Szkół Akademickich w Łomży": "Academic Schools Complex in Łomża",
      "Plan": "Plan",
      "Kalkulator": "Calc",
      "Nauczyciele": "Teachers",
      "Lista nauczycieli": "Teachers list",
      "Lista dokumentów": "Documents list",
      "Wróć do wyboru": "Back to list",
      "Otwórz oryginalny link": "Open original link",
      "Otwórz / Pobierz oryginalny plik": "Open / Download original file",
      "Godzin w tygodniu:": "Hours per week:",
      "Sale lekcyjne:": "Classrooms:",
      "Sale:": "Rooms:",
      "Przed 1. lekcją": "Before 1st lesson",
      "HARMONOGRAM DZWONKÓW": "BELL SCHEDULE",
      "LEKCJE SKRÓCONE (30 MIN)": "SHORTENED LESSONS (30 MIN)",
      "Informacje bieżące": "Current Information",
      "Brak zgłoszonych nieobecności nauczycieli na dzisiaj.": "No teacher absences reported for today.",
      "Dotknij ekranu, porusz myszką lub naciśnij OK na pilocie, aby otworzyć menu szkoły": "Touch the screen, move the mouse, or press OK on the remote to open the school menu"
    },
    uk: {
      "Co nowego": "Новини",
      "Szybki Librus": "Швидкий Librus",
      "Kalkulator Ocen": "Калькулятор оцінок",
      "Plan Lekcji": "Розклад уроків",
      "Plan Nauczycieli": "Розклад вчителів",
      "Terminarz": "Календар",
      "Jakie Autobusy?": "Які автобуси?",
      "Przystanek Szkolny": "Шкільна зупинка",
      "Przystanek Szkolny — MPK Łomża": "Шкільна зупинка — MPK Ломжа",
      "Na żywo (Pn–Pt)": "Наживо (Пн–Пт)",
      "Rozkład (Pn–Pt)": "Розклад (Пн–Пт)",
      "Podgląd 1:1": "Сторінка 1:1",
      "Na przystanku": "На зупинці",
      "Rozkład": "За розкладом",
      "Wszystkie": "Усі",
      "Gry": "Ігри",
      "Kierunki Kształcenia": "Напрями навчання",
      "Dokumentacja": "Документація",
      "Kontakt": "Контакти",
      "Ustawienia": "Налаштування",
      "Informacje": "Інформація",
      "Start": "Старт",
      "Wróć": "Назад",
      "‹ Wróć": "‹ Назад",
      "← Wróć": "← Назад",
      "Wstecz": "Назад",
      "Wybierz / Uruchom": "Вибрати / Відкрити",
      "Nawigacja": "Навігація",
      "Odśwież": "Оновити",
      "Odśwież Dane": "Оновити дані",
      "Odśwież wieści": "Оновити новини",
      "Wyloguj": "Вийти",
      "Wyjdź": "Вихід",
      "Wyjście": "Вихід",
      "Wyłącz": "Вимкнути",
      "Opcje zasilania": "Параметри живлення",
      "Zasilanie": "Живлення",
      "ZAMKNIJ APLIKACJĘ": "ЗАКРИТИ ПРОГРАМУ",
      "WSTRZYMAJ SYSTEM": "ПРИЗУПИНИТИ СИСТЕМУ",
      "Przygotowywanie do wyłączenia ZSA Łomża...": "Підготовка до вимкнення ZSA Łomża...",
      "Nie zamykaj ręcznie okna ani nie wyłączaj zasilania,": "Не закривайте вікно та не вимикайте живлення,",
      "dopóki aplikacja ZSA Łomża nie zakończy pracy.": "поки програма ZSA Łomża не завершить роботу.",
      "Anuluj": "Скасувати",
      "Zamknij": "Закрити",
      "Zapisz": "Зберегти",
      "Wyczyść": "Очистити",
      "Szukaj": "Пошук",
      "Otwórz": "Відкрити",
      "Dziś": "Сьогодні",
      "Dzisiaj": "Сьогодні",
      "Jutro": "Завтра",
      "Kalendarz": "Календар",
      "Zmiany": "Зміни",
      "Egzaminy": "Іспити",
      "Kalendarz ZSA": "Календар ZSA",
      "Dni Wolne & Nieobecności": "Вихідні та відсутності",
      "Dzień wolny": "Вихідний день",
      "Nieobecność": "Відсутність",
      "Nieobecność nauczyciela": "Відсутність вчителя",
      "Zastępstwo": "Заміна",
      "Nowe oceny (ten tydzień)": "Нові оцінки (цей тиждень)",
      "Przenieś do kosza": "Перемістити в кошик",
      "Usuń trwale": "Видалити назавжди",
      "Uczniowie": "Учні",
      "Pedagodzy / Psycholog": "Педагоги / Психолог",
      "Niezbędnik IT": "Інструменти IT",
      "Tryb uproszczony (dla nauczycieli)": "Спрощений режим (для вчителів)",
      "Wróć do pełnego interfejsu": "Повернутися до повного інтерфейсу",
      "Wszystkie (Półrocze)": "Усі (Півріччя)",
      "Zapamiętaj login i hasło na tym telefonie": "Запам’ятати логін і пароль на цьому телефоні",
      "Automatyczne logowanie przy starcie aplikacji": "Автоматичний вхід при запуску",
      "Automatyczne logowanie do Szybkiego Librusa": "Автовхід до Швидкого Librus",
      "Strona ZSA": "Сайт ZSA",
      "Otwórz Librus →": "Відкрити Librus →",
      "Brak wpisanej": "Не вказано",
      "Grafika i Szkoła": "Графіка і Школа",
      "Egzaminy": "Іспити",
      "Odwołane": "Скасовано",
      "Odwołane lekcje": "Скасовані уроки",
      "Sprawdzian": "Контрольна",
      "Kartkówka": "Самостійна",
      "Odpowiedź ustna": "Усна відповідь",
      "Inne": "Інше",
      "Normalny dzień zajęć": "Звичайний навчальний день",
      "Brak zaplanowanych zmian i wydarzeń.": "Немає запланованих змін чи подій.",
      "Brak nadchodzących zmian": "Немає найближчих змін",
      "Zajęcia odbywają się zgodnie z planem.": "Заняття проходять за розкладом.",
      "Wszystkie zmiany": "Усі зміни",
      "Zastępstwa": "Заміни",
      "Nieobecności nauczycieli": "Відсутність вчителів",
      "Cały dzień": "Весь день",
      "Poza lekcjami": "Поза уроками",
      "Poza godzinami lekcji": "Поза навчальним часом",
      "Zajęcia w ZSA: Pn–Pt od 8:00": "Заняття у ZSA: Пн–Пт з 8:00",
      "Godzina:": "Час:",
      "Lek.": "Ур.",
      "Godziny": "Години",
      "Poniedziałek": "Понеділок",
      "Wtorek": "Вівторок",
      "Środa": "Середа",
      "Czwartek": "Четвер",
      "Piątek": "П'ятниця",
      "Sobota": "Субота",
      "Niedziela": "Неділя",
      "Pon": "Пн",
      "Wt": "Вт",
      "Śr": "Ср",
      "Czw": "Чт",
      "Pią": "Пт",
      "Pn": "Пн",
      "Pi": "Пт",
      "Tabela": "Таблиця",
      "Wykaz przerw międzylekcyjnych": "Розклад перерв",
      "Legenda skrótów przedmiotów (ZSA w Łomży)": "Позначення предметів",
      "Gdzie teraz ma klasa? (Live)": "Де зараз клас? (Наживо)",
      "Otwórz plan": "Відкрити розклад",
      "Akademickie Liceum Ogólnokształcące": "Академічний ліцей",
      "Akademickie Technikum": "Академічний технікум",
      "Kategorie ustawień": "Категорії налаштувань",
      "Motywy i kolory": "Теми та кольори",
      "Tło, fale i 3D": "Фон, хвилі та 3D",
      "Dźwięk i muzyka": "Звук і музика",
      "Interfejs i system": "Інтерфейс і система",
      "Motywy i Kolory Systemu": "Теми та кольори системи",
      "Tło, Fale i Model 3D": "Фон, хвилі та 3D-модель",
      "Ekran startowy (ZSA Łomża Intro)": "Стартова заставка",
      "Otwieraj linki w nowej karcie": "Відкривати посилання у новій вкладці",
      "Animowane fale w tle": "Анімовані хвилі на фоні",
      "Muzyka tła systemu (.mp3)": "Фонова музика системи (.mp3)",
      "Dźwięk Menu i Muzyka": "Звуки меню та музика",
      "Interfejs, Szkoła i System": "Інтерфейс, школа та система",
      "Tryb Szkolny": "Шкільний режим",
      "Tryb z Grami": "Режим з іграми",
      "Język interfejsu / Automatic Translation": "Мова інтерфейсу / Автопереклад",
      "Intro startowe PS4 (ZSA Łomża Boot Intro)": "Стартова заставка",
      "Podgląd sekwencji startowej": "Перегляд стартової заставки",
      "Odtwórz intro teraz": "Відтворити зараз",
      "Tryb menu głównego (Szkolny / Gry)": "Режим головного меню (Школа / Ігри)",
      "Moja klasa (opcjonalnie — tylko na własny PC / telefon)": "Мій клас (необов'язково — для власного пристрою)",
      "Brak (komputer szkolny)": "Немає (шкільний ПК)",
      "Licznik czasu do dzwonka w pasku górnym": "Відлік до дзвінка у верхній панелі",
      "Otwieraj gry i linki w nowej karcie": "Відкривати ігри та посилання у новій вкладці",
      "Przywróć ustawienia domyślne": "Скинути налаштування",
      "Przywróć domyślne": "За замовчуванням",
      "Wyczyść zapisane dane przeglądarki": "Очистити збережені дані браузера",
      "Wyczyść dane": "Очистити дані",
      "Zakończ aplikację": "Закрити програму",
      "Wyłącz aplikację": "Вийти з програми",
      "Aktualizacje aplikacji (GitHub)": "Оновлення програми (GitHub)",
      "Sprawdź aktualizacje": "Перевірити оновлення",
      "Zaktualizuj teraz": "Оновити зараз",
      "Odśwież stronę": "Оновити сторінку",
      "Wbudowana przeglądarka (Internal Browser)": "Вбудований браузер (Internal Browser)",
      "Odśwież dyżury": "Оновити графік",
      "Pedagodzy szkolni": "Шкільні педагоги",
      "Psycholog szkolny": "Шкільний психолог",
      "Odwołana": "Скасовано",
      "Zastępstwo": "Заміна",
      "Zainstaluj i zrestartuj": "Встановити та перезапустити",
      "Nowy update znaleziony!": "Знайдено нове оновлення!",
      "Później": "Пізніше",
      "Dostępna aktualizacja aplikacji": "Доступне оновлення програми",
      "Animowane fale PS4 w tle": "Анімовані хвилі на фоні",
      "Cząsteczki i iskierki tła": "Частинки та іскри на фоні",
      "Budynek szkoły 3D w tle (Wireframe)": "3D-будівля школи на фоні",
      "Wysoki kontrast (WCAG — żółto-czarny)": "Високий контраст (WCAG — жовто-чорний)",
      "Powiększona czcionka interfejsu (WCAG)": "Збільшений шрифт інтерфейсу (WCAG)",
      "Tryb oszczędny / Mniej animacji": "Енергозбереження / Менше анімацій",
      "Dźwięki nawigacji menu (.wav)": "Звуки навігації меню",
      "Głośność dźwięków menu": "Гучність звуків меню",
      "Muzyka tła systemu i gier (.mp3)": "Фонова музика системи та ігор",
      "Głośność muzyki w tle": "Гучність фонової музики",
      "Aktywny": "Активна",
      "Wyciszone": "Без звуку",
      "Audio Aktywne": "Звук увімкнено",
      "Dziennik Elektroniczny": "Електронний щоденник",
      "Zaloguj do Synergii": "Увійти в Synergia",
      "Hasło": "Пароль",
      "Nowości": "Стрічка",
      "Wiadomości": "Повідомлення",
      "Napisz": "Написати",
      "Ogłoszenia": "Оголошення",
      "Zadania": "Завдання",
      "Oceny": "Оцінки",
      "Frekwencja i Tematy": "Відвідуваність і теми",
      "Wykaz %": "Статистика %",
      "Moduły": "Модулі",
      "Narzędzia": "Інструменти",
      "Średnia i Cel": "Середній бал і ціль",
      "Ocena z Punktów (%)": "Оцінка за балами (%)",
      "Bezpieczna Frekwencja": "Безпечна відвідуваність",
      "Punkty Zachowania": "Бали за поведінку",
      "Zabierz na telefon": "Перенести на телефон",
      "Zespół Szkół Akademickich": "Комплекс академічних шкіл",
      "Zespół Szkół Akademickich w Łomży": "Комплекс академічних шкіл у Ломжі",
      "Plan": "Розклад",
      "Kalkulator": "Калькулятор",
      "Nauczyciele": "Вчителі",
      "Lista nauczycieli": "Список вчителів",
      "Lista dokumentów": "Список документів",
      "Wróć do wyboru": "Назад до списку",
      "Otwórz oryginalny link": "Відкрити оригінальне посилання",
      "Otwórz / Pobierz oryginalny plik": "Відкрити / Завантажити файл",
      "Godzin w tygodniu:": "Годин на тиждень:",
      "Sale lekcyjne:": "Кабінети:",
      "Sale:": "Кабінети:",
      "Przed 1. lekcją": "До 1-го уроку",
      "HARMONOGRAM DZWONKÓW": "РОЗКЛАД ДЗВІНКІВ",
      "LEKCJE SKRÓCONE (30 MIN)": "СКОРОЧЕНІ УРОКИ (30 ХВ)",
      "Informacje bieżące": "Поточна інформація",
      "Brak zgłoszonych nieobecności nauczycieli na dzisiaj.": "На сьогодні відсутніх вчителів немає.",
      "Dotknij ekranu, porusz myszką lub naciśnij OK na pilocie, aby otworzyć menu szkoły": "Торкніться екрана, посуньте мишу або натисніть OK на пульті, щоб відкрити меню школи"
    }
  };

  const MONTHS_I18N = {
    en: {
      "Styczeń": "January", "Luty": "February", "Marzec": "March", "Kwiecień": "April",
      "Maj": "May", "Czerwiec": "June", "Lipiec": "July", "Sierpień": "August",
      "Wrzesień": "September", "Październik": "October", "Listopad": "November", "Grudzień": "December"
    },
    uk: {
      "Styczeń": "Січень", "Luty": "Лютий", "Marzec": "Березень", "Kwiecień": "Квітень",
      "Maj": "Травень", "Czerwiec": "Червень", "Lipiec": "Липень", "Sierpień": "Серпень",
      "Wrzesień": "Вересень", "Październik": "Жовтень", "Listopad": "Листопад", "Grudzień": "Грудень"
    }
  };

  function getLangCache(lang) {
    if (lang !== "en" && lang !== "uk") return {};
    if (memCaches[lang]) return memCaches[lang];
    try {
      const raw = localStorage.getItem(TRANS_CACHE_PREFIX + lang);
      memCaches[lang] = raw ? JSON.parse(raw) : {};
    } catch (_) {
      memCaches[lang] = {};
    }
    return memCaches[lang];
  }

  let cacheSaveTimer = null;
  function scheduleSaveLangCache(lang) {
    clearTimeout(cacheSaveTimer);
    cacheSaveTimer = setTimeout(() => {
      try {
        const cache = getLangCache(lang);
        const keys = Object.keys(cache);
        if (keys.length > TRANS_CACHE_MAX) {
          keys.slice(0, keys.length - TRANS_CACHE_MAX).forEach((k) => delete cache[k]);
        }
        localStorage.setItem(TRANS_CACHE_PREFIX + lang, JSON.stringify(cache));
      } catch (_) {}
    }, 500);
  }

  function clearLegacyGoogleCookies() {
    try {
      const host = window.location.hostname || "";
      const exp = "Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie = `googtrans=; expires=${exp}; path=/; SameSite=Lax`;
      if (host && host.includes(".") && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
        document.cookie = `googtrans=; expires=${exp}; domain=.${host}; path=/; SameSite=Lax`;
        document.cookie = `googtrans=; expires=${exp}; domain=${host}; path=/; SameSite=Lax`;
      }
    } catch (_) {}
  }

  function applyNoTranslateGuards() {
    const selectors = [
      "#ps4-clock-date",
      "#ps4-clock-time",
      "#tt-clock-time",
      "#tv-idle-clock",
      "#lib-session-countdown",
      ".ds4-badge",
      ".user-name",
      ".boot-wordmark",
      ".boot-corner-text",
      ".tch-card-code",
      ".gh-tp-code",
      ".set-lang-btn",
      ".cal-day-num"
    ];
    document.querySelectorAll(selectors.join(", ")).forEach((el) => {
      el.classList.add("notranslate");
      el.setAttribute("translate", "no");
    });
  }

  function shouldSkipString(s) {
    if (!s || s.length < 2) return true;
    if (/^[\d\s.,:;+\-–—/%()•★☆✕○●◀▶▲▼←→↑↓!?|#@\[\]{}]+$/.test(s)) return true;
    if (/^https?:\/\//i.test(s) || /^[\w.-]+@[\w.-]+\.\w+$/i.test(s)) return true;
    if (/^(informationtechjaz\.github\.io(?:\/aszlomza)?|zsa\.mans\.edu\.pl|ZSA Łomża|ZSAGames|Librus|Librus Synergia|Polski|English|Українська|WebGL|WCAG|PDF|QR|OS|PS4|MANS)$/i.test(s)) return true;
    if (/^\d[A-Z]{1,3}\s+(ALO|AT)$/i.test(s)) return true;
    if (!/[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(s)) return true;
    return false;
  }

  // Szybkie tłumaczenie dynamicznych wzorców (0 ms, bez sieci, zero mrugania przy tykaniu zegara)
  function matchInstantPattern(core, lang) {
    const dict = CORE_DICT[lang];
    if (dict && dict[core]) return dict[core];

    // Miesiąc + Rok (np. "Listopad 2026")
    const mMonth = core.match(/^([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)\s+(\d{4})$/);
    if (mMonth && MONTHS_I18N[lang]?.[mMonth[1]]) {
      return `${MONTHS_I18N[lang][mMonth[1]]} ${mMonth[2]}`;
    }

    // Krótki licznik dzwonka (górny pasek & telefon)
    let m = core.match(/^(\d+)\.\s*lek\.\s*•\s*(\d+\s*(?:min|s))\s+do dzwonka$/);
    if (m) return lang === "uk" ? `${m[1]} ур. • ${m[2]} до дзвінка` : `Lesson ${m[1]} • ${m[2]} to bell`;

    m = core.match(/^Przerwa\s+(\d+)\.\s*•\s*(\d+\s*(?:min|s))\s+do dzwonka$/);
    if (m) return lang === "uk" ? `Перерва ${m[1]} • ${m[2]} до дзвінка` : `Break ${m[1]} • ${m[2]} to bell`;

    m = core.match(/^Do 1\. lekcji\s*•\s*(\d+\s*(?:min|s))$/);
    if (m) return lang === "uk" ? `До 1-го уроку • ${m[1]}` : `Until 1st lesson • ${m[1]}`;

    // Długi status dzwonka (Plan Lekcji)
    m = core.match(/^•\s*Trwa\s+(\d+)\.\s*lekcja\s*\(do\s*([\d:]+)\s*•\s*(\d+\s*(?:min|s))\s+pozostało\)$/);
    if (m) {
      return lang === "uk"
        ? `• Триває ${m[1]}-й урок (до ${m[2]} • залишилось ${m[3]})`
        : `• Lesson ${m[1]} in progress (until ${m[2]} • ${m[3]} left)`;
    }
    m = core.match(/^•\s*Trwa\s+(\d+)\.\s*przerwa\s*\(do\s*([\d:]+)\s*•\s*(\d+\s*(?:min|s))\s+do dzwonka\)$/);
    if (m) {
      return lang === "uk"
        ? `• Триває ${m[1]}-а перерва (до ${m[2]} • ${m[3]} до дзвінка)`
        : `• Break ${m[1]} in progress (until ${m[2]} • ${m[3]} to bell)`;
    }
    m = core.match(/^•\s*Do 1\. dzwonka\s*\(([\d:]+)\)\s*•\s*(\d+\s*(?:min|s))\s+pozostało$/);
    if (m) {
      return lang === "uk"
        ? `• До 1-го дзвінка (${m[1]}) • залишилось ${m[2]}`
        : `• Until 1st bell (${m[1]}) • ${m[2]} left`;
    }

    // Tablica TV — dzwonek
    m = core.match(/^Trwa\s+(\d+)\.\s*lekcja$/);
    if (m) return lang === "uk" ? `Триває ${m[1]}-й урок` : `Lesson ${m[1]} in progress`;

    m = core.match(/^Koniec o\s+([\d:]+)\s*•\s*zostało\s+(\d+)\s*min$/);
    if (m) return lang === "uk" ? `Кінець о ${m[1]} • залишилось ${m[2]} хв` : `Ends at ${m[1]} • ${m[2]} min left`;

    m = core.match(/^Dzwonek na\s+(\d+)\.\s*lekcję o\s+([\d:]+)\s*\(za\s+(\d+)\s*min\)$/);
    if (m) return lang === "uk" ? `Дзвінок на ${m[1]}-й урок о ${m[2]} (через ${m[3]} хв)` : `Bell for lesson ${m[1]} at ${m[2]} (in ${m[3]} min)`;

    m = core.match(/^Pierwszy dzwonek za\s+(\d+)\s*min$/);
    if (m) return lang === "uk" ? `Перший дзвінок через ${m[1]} хв` : `First bell in ${m[1]} min`;

    // Status klasy / nauczyciela na żywo (odświeżany co minutę/sekundę)
    m = core.match(/^Teraz:\s*(.+?)\s*•\s*(\d+\s*(?:min|s))$/);
    if (m) return lang === "uk" ? `Зараз: ${m[1]} • ${m[2]}` : `Now: ${m[1]} • ${m[2]}`;

    m = core.match(/^Za\s+(\d+\s*(?:min|s)):\s*(.+)$/);
    if (m) return lang === "uk" ? `Через ${m[1]}: ${m[2]}` : `In ${m[1]}: ${m[2]}`;

    m = core.match(/^Okienko \/ brak lekcji\s*\((\d+)\.\s*godz\.\)$/);
    if (m) return lang === "uk" ? `Вікно / немає уроку (${m[1]} ур.)` : `Free period (lesson ${m[1]})`;

    m = core.match(/^Następna\s*\((\d+)\.\s*godz\.\):\s*brak zajęć$/);
    if (m) return lang === "uk" ? `Наступний (${m[1]} ур.): немає занять` : `Next (lesson ${m[1]}): no class`;

    m = core.match(/^(.+?)\s*–\s*Lekcja\s+(w Sali\s+.+?|w trakcie zajęć)\s*\(klasa\s+(.+?)\),\s*kończy za\s+(\d+\s*(?:min|s))$/);
    if (m) {
      const roomTr = m[2].startsWith("w Sali ")
        ? (lang === "uk" ? `у каб. ${m[2].slice(7)}` : `in Room ${m[2].slice(7)}`)
        : (lang === "uk" ? "на занятті" : "in class");
      return lang === "uk"
        ? `${m[1]} – Урок ${roomTr} (${m[3]}), кінець через ${m[4]}`
        : `${m[1]} – Lesson ${roomTr} (${m[3]}), ends in ${m[4]}`;
    }

    // Przerwa N., Plan klasy, Mój plan →, Lekcja N, Sala N, N zmian w planie, za N dni
    m = core.match(/^Przerwa\s+(\d+)\.$/);
    if (m) return lang === "uk" ? `Перерва ${m[1]}.` : `Break ${m[1]}.`;

    m = core.match(/^Plan\s+(\d[A-Z]{1,3}\s+(?:ALO|AT))$/);
    if (m) return lang === "uk" ? `Розклад ${m[1]}` : `${m[1]} Plan`;

    m = core.match(/^Plan:\s*(\d[A-Z]{1,3}\s+(?:ALO|AT))$/);
    if (m) return lang === "uk" ? `Розклад: ${m[1]}` : `Plan: ${m[1]}`;

    m = core.match(/^Mój plan\s*\((\d[A-Z]{1,3}\s+(?:ALO|AT))\)\s*→$/);
    if (m) return lang === "uk" ? `Мій розклад (${m[1]}) →` : `My schedule (${m[1]}) →`;

    m = core.match(/^Lekcja\s+(\d+)$/);
    if (m) return lang === "uk" ? `Урок ${m[1]}` : `Lesson ${m[1]}`;

    m = core.match(/^SALA\s+([A-Za-z0-9-]+)$/i);
    if (m) return lang === "uk" ? `КАБ. ${m[1]}` : `ROOM ${m[1]}`;

    m = core.match(/^(\d+)\s+lek\.\/tyg\.$/);
    if (m) return lang === "uk" ? `${m[1]} ур./тиж.` : `${m[1]} les./wk`;

    m = core.match(/^(\d+)\s+zmian[ay]?\s+w\s+planie$/);
    if (m) return lang === "uk" ? `Змін у розкладі: ${m[1]}` : `${m[1]} schedule change${m[1] === "1" ? "" : "s"}`;

    m = core.match(/^za\s+(\d+)\s+dni$/);
    if (m) return lang === "uk" ? `через ${m[1]} дн.` : `in ${m[1]} days`;

    m = core.match(/^(\d+)\s+dni temu$/);
    if (m) return lang === "uk" ? `${m[1]} дн. тому` : `${m[1]} days ago`;

    m = core.match(/^Symuluj ocenę\s*\(waga\s*(\d+)\)\s*→$/);
    if (m) return lang === "uk" ? `Симулювати оцінку (вага ${m[1]}) →` : `Simulate grade (weight ${m[1]}) →`;

    m = core.match(/^←\s*(Szybki Librus|Terminarz|Kalkulator Ocen)$/);
    if (m && dict?.[m[1]]) return `← ${dict[m[1]]}`;

    return null;
  }

  function isExcludedNode(el) {
    if (!el) return true;
    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEXTAREA" || tag === "CODE" || tag === "PRE" || tag === "SVG") {
      return true;
    }
    if (el.closest(".notranslate, [translate='no'], svg, script, style, code, pre")) {
      return true;
    }
    return false;
  }

  // Sprawdza, czy element jest aktualnie widoczny na ekranie (żeby nie marnować limitu API na ukryte widoki!)
  function isElementVisibleForI18n(el) {
    if (!el || !el.isConnected) return false;
    const checkEl = el.tagName === "OPTION" ? (el.closest("select") || el.parentElement) : el;
    if (!checkEl) return false;
    if (checkEl.getClientRects && checkEl.getClientRects().length === 0) return false;
    let cur = checkEl;
    while (cur && cur !== document.body) {
      if (cur.style && (cur.style.display === "none" || cur.style.visibility === "hidden")) return false;
      cur = cur.parentElement;
    }
    const cs = window.getComputedStyle(checkEl);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    return true;
  }

  function setLiveStatusNote(msg) {
    liveStatusText = msg || "";
    const el = document.getElementById("set-lang-status-note");
    if (el) {
      el.textContent = liveStatusText;
      el.style.display = liveStatusText ? "block" : "none";
    }
  }

  // Synchroniczne tłumaczenie pojedynczego węzła z pamięci/słownika (0 ms — ZERO mrugania!)
  function translateTextNodeSync(node, lang, cache, missingSet = null, onlyVisibleMissing = true) {
    if (!node || node.nodeType !== 3) return;
    const parent = node.parentElement;
    if (!parent || isExcludedNode(parent)) return;

    const curVal = node.nodeValue || "";
    let origVal;
    if (origNodeText.has(node)) {
      if (lastAppliedNodeText.get(node) === curVal) {
        origVal = origNodeText.get(node);
      } else {
        origVal = curVal;
        origNodeText.set(node, origVal);
        lastAppliedNodeText.delete(node);
      }
    } else {
      origVal = curVal;
      origNodeText.set(node, origVal);
    }

    const m = origVal.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const lead = m ? m[1] : "";
    const core = m ? m[2] : origVal.trim();
    const trail = m ? m[3] : "";
    if (shouldSkipString(core)) return;

    const instant = matchInstantPattern(core, lang) || cache[core];
    if (instant) {
      const nextVal = lead + instant + trail;
      if (node.nodeValue !== nextVal) {
        node.nodeValue = nextVal;
      }
      lastAppliedNodeText.set(node, nextVal);
    } else if (missingSet) {
      if (!onlyVisibleMissing || isElementVisibleForI18n(parent)) {
        missingSet.add(core);
      }
    }
  }

  function translateElementAttrsSync(el, lang, cache, missingSet = null, onlyVisibleMissing = true) {
    if (!el || el.nodeType !== 1 || isExcludedNode(el)) return;
    ["placeholder", "title"].forEach((attr) => {
      if (!el.hasAttribute(attr)) return;
      const curAttr = el.getAttribute(attr) || "";
      let rec = origAttrMap.get(el);
      if (!rec) { rec = {}; origAttrMap.set(el, rec); }
      let lastRec = lastAppliedAttrMap.get(el);
      if (!lastRec) { lastRec = {}; lastAppliedAttrMap.set(el, lastRec); }

      let origAttr;
      if (Object.prototype.hasOwnProperty.call(rec, attr)) {
        if (lastRec[attr] === curAttr) {
          origAttr = rec[attr];
        } else {
          origAttr = curAttr;
          rec[attr] = origAttr;
          delete lastRec[attr];
        }
      } else {
        origAttr = curAttr;
        rec[attr] = origAttr;
      }

      const core = origAttr.trim();
      if (shouldSkipString(core)) return;

      const instant = matchInstantPattern(core, lang) || cache[core];
      if (instant) {
        if (el.getAttribute(attr) !== instant) {
          el.setAttribute(attr, instant);
        }
        lastRec[attr] = instant;
      } else if (missingSet) {
        if (!onlyVisibleMissing || isElementVisibleForI18n(el)) {
          missingSet.add(core);
        }
      }
    });
  }

  function applyInstantPassToSubtree(rootEl, lang, missingSet = null, onlyVisibleMissing = true) {
    if (!rootEl || lang === "pl") return;
    const cache = getLangCache(lang);
    isApplyingLiveDom = true;
    try {
      if (rootEl.nodeType === 3) {
        translateTextNodeSync(rootEl, lang, cache, missingSet, onlyVisibleMissing);
      } else if (rootEl.nodeType === 1) {
        translateElementAttrsSync(rootEl, lang, cache, missingSet, onlyVisibleMissing);
        const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
        let node;
        while ((node = walker.nextNode())) {
          translateTextNodeSync(node, lang, cache, missingSet, onlyVisibleMissing);
        }
        rootEl.querySelectorAll("input[placeholder], textarea[placeholder], [title]").forEach((el) => {
          translateElementAttrsSync(el, lang, cache, missingSet, onlyVisibleMissing);
        });
      }
    } finally {
      if (liveObserver) liveObserver.takeRecords();
      isApplyingLiveDom = false;
    }
  }

  // Stabilne indeksowane paczkowanie [9000] ... — odporne na zlewanie linii przez Google Translate
  async function fetchGoogleTranslateIndexedBatch(strings, lang) {
    if (!strings.length) return {};
    if (Date.now() < googleApiBlockedUntil) throw new Error("Google API cooldown");

    const out = {};
    if (strings.length === 1) {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=pl&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(strings[0])}`;
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 429 || res.status === 403) googleApiBlockedUntil = Date.now() + 45000;
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const tr = Array.isArray(data?.[0]) ? data[0].map((seg) => seg?.[0] || "").join("").trim() : "";
      if (tr) out[strings[0]] = tr;
      return out;
    }

    const baseId = 9000;
    const payload = strings
      .map((s, idx) => `[${baseId + idx}] ${s.replace(/\r?\n+/g, " ")}`)
      .join("\n");

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=pl&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(payload)}`;
    const res = await fetch(url);
    if (!res.ok) {
      if (res.status === 429 || res.status === 403) googleApiBlockedUntil = Date.now() + 45000;
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const full = Array.isArray(data?.[0]) ? data[0].map((seg) => seg?.[0] || "").join("") : "";

    const markerRe = /\[\s*(9\d{3})\s*\]/g;
    const marks = [];
    let match;
    while ((match = markerRe.exec(full)) !== null) {
      const idx = Number(match[1]) - baseId;
      if (idx >= 0 && idx < strings.length) {
        marks.push({ idx, start: match.index, end: match.index + match[0].length });
      }
    }

    for (let i = 0; i < marks.length; i++) {
      const cur = marks[i];
      const nextStart = i + 1 < marks.length ? marks[i + 1].start : full.length;
      const chunk = full.slice(cur.end, nextStart).trim();
      if (chunk) {
        out[strings[cur.idx]] = chunk;
      }
    }

    return out;
  }

  async function fetchMyMemoryFallback(strings, lang) {
    const out = {};
    const conc = 3;
    for (let i = 0; i < strings.length; i += conc) {
      const slice = strings.slice(i, i + conc);
      await Promise.all(
        slice.map(async (orig) => {
          if (orig.length > 480) return;
          const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(orig)}&langpair=pl|${encodeURIComponent(lang)}`;
          const res = await fetch(url);
          if (!res.ok) return;
          const data = await res.json();
          const tr = String(data?.responseData?.translatedText || "").trim();
          if (tr && !/MYMEMORY WARNING/i.test(tr)) {
            out[orig] = tr;
          }
        })
      );
    }
    return out;
  }

  function queueVisibleTranslationScan(delayMs = 0) {
    if (activeLiveLang === "pl") return;
    clearTimeout(fetchDebounceTimer);
    const sid = translationSessionId;
    const lang = activeLiveLang;

    const run = () => {
      if (lang !== activeLiveLang || sid !== translationSessionId) return;
      applyNoTranslateGuards();

      const missingSet = new Set();
      applyInstantPassToSubtree(document.body, lang, missingSet, true);

      const toFetch = [];
      missingSet.forEach((core) => {
        const tries = failedRetryCount[lang].get(core) || 0;
        if (!inFlightKeys[lang].has(core) && tries < 2) {
          toFetch.push(core);
        }
      });

      if (toFetch.length === 0) {
        if (liveStatusText && !liveStatusText.includes("offline") && !liveStatusText.includes("офлайн")) {
          setLiveStatusNote("");
        }
        return;
      }

      const batches = [];
      let curBatch = [];
      let curChars = 0;
      for (const s of toFetch) {
        inFlightKeys[lang].add(s);
        if (curBatch.length >= 16 || (curBatch.length > 0 && curChars + s.length > 900)) {
          batches.push(curBatch);
          curBatch = [];
          curChars = 0;
        }
        curBatch.push(s);
        curChars += s.length + 10;
      }
      if (curBatch.length > 0) batches.push(curBatch);

      setLiveStatusNote(lang === "uk" ? "Переклад видимих елементів..." : "Translating visible view...");

      (async () => {
        const cache = getLangCache(lang);
        let anyFail = false;

        for (let bIdx = 0; bIdx < batches.length; bIdx++) {
          const batch = batches[bIdx];
          if (lang !== activeLiveLang || sid !== translationSessionId) {
            batch.forEach((s) => inFlightKeys[lang].delete(s));
            return;
          }

          if (bIdx > 0) {
            await new Promise((r) => setTimeout(r, 140));
          }

          let translatedDict = {};
          try {
            translatedDict = await fetchGoogleTranslateIndexedBatch(batch, lang);
          } catch (_) {
            // Fallback do MyMemory, jeśli Google odrzucił zapytanie
          }

          // Dla pojedynczych brakujących fraz w paczce spróbuj MyMemory
          const stillMissing = batch.filter((s) => !translatedDict[s]);
          if (stillMissing.length > 0) {
            try {
              const fb = await fetchMyMemoryFallback(stillMissing, lang);
              Object.assign(translatedDict, fb);
            } catch (_) {
              anyFail = true;
            }
          }

          batch.forEach((s) => {
            inFlightKeys[lang].delete(s);
            if (!translatedDict[s]) {
              failedRetryCount[lang].set(s, (failedRetryCount[lang].get(s) || 0) + 1);
            } else {
              failedRetryCount[lang].delete(s);
            }
          });

          const keys = Object.keys(translatedDict);
          if (keys.length > 0) {
            keys.forEach((k) => { cache[k] = translatedDict[k]; });
            scheduleSaveLangCache(lang);

            if (lang === activeLiveLang && sid === translationSessionId) {
              // Zastosuj nowe tłumaczenia natychmiast do całego aktualnego DOM (w tym świeżo przerysowanych kart!)
              applyInstantPassToSubtree(document.body, lang, null, true);
            }
          }
        }

        if (lang === activeLiveLang && sid === translationSessionId) {
          setLiveStatusNote(
            anyFail
              ? (lang === "uk" ? "Частина тексту очікує на з'єднання." : "Some items are waiting for network.")
              : ""
          );
        }
      })();
    };

    if (delayMs <= 0) run();
    else fetchDebounceTimer = setTimeout(run, delayMs);
  }

  function restorePolishDom() {
    isApplyingLiveDom = true;
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (origNodeText.has(node) && lastAppliedNodeText.has(node)) {
          if (node.nodeValue === lastAppliedNodeText.get(node)) {
            node.nodeValue = origNodeText.get(node);
          }
          lastAppliedNodeText.delete(node);
        }
      }

      document.querySelectorAll("input[placeholder], textarea[placeholder], [title]").forEach((el) => {
        const rec = origAttrMap.get(el);
        const lastRec = lastAppliedAttrMap.get(el);
        if (!rec || !lastRec) return;
        ["placeholder", "title"].forEach((attr) => {
          if (Object.prototype.hasOwnProperty.call(lastRec, attr) && el.getAttribute(attr) === lastRec[attr]) {
            el.setAttribute(attr, rec[attr]);
          }
          delete lastRec[attr];
        });
      });
    } finally {
      if (liveObserver) liveObserver.takeRecords();
      isApplyingLiveDom = false;
    }
  }

  function startLiveMutationObserver() {
    if (!liveObserver && document.body) {
      liveObserver = new MutationObserver((mutations) => {
        if (isApplyingLiveDom || activeLiveLang === "pl") return;

        // KROK 1 (SYNCHRONICZNY W MIKROTASKU PRZED RENDEROWANIEM KLATKI — ZERO MRUGANIA POLSKIM!):
        const lang = activeLiveLang;
        const cache = getLangCache(lang);
        let sawUnmatchedVisible = false;
        const missingProbe = new Set();

        isApplyingLiveDom = true;
        try {
          for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.type === "characterData") {
              translateTextNodeSync(m.target, lang, cache, missingProbe, true);
            } else if (m.type === "childList" && m.addedNodes && m.addedNodes.length) {
              for (let j = 0; j < m.addedNodes.length; j++) {
                const n = m.addedNodes[j];
                if (n.nodeType === 3) {
                  translateTextNodeSync(n, lang, cache, missingProbe, true);
                } else if (n.nodeType === 1) {
                  translateElementAttrsSync(n, lang, cache, missingProbe, true);
                  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null);
                  let tn;
                  while ((tn = w.nextNode())) {
                    translateTextNodeSync(tn, lang, cache, missingProbe, true);
                  }
                  n.querySelectorAll("input[placeholder], textarea[placeholder], [title]").forEach((el) => {
                    translateElementAttrsSync(el, lang, cache, missingProbe, true);
                  });
                }
              }
            }
          }
          sawUnmatchedVisible = missingProbe.size > 0;
        } finally {
          if (liveObserver) liveObserver.takeRecords();
          isApplyingLiveDom = false;
        }

        // KROK 2: Jeśli pojawiły się nowe widoczne teksty spoza cache, pobierz je paczką z sieci
        if (sawUnmatchedVisible) {
          queueVisibleTranslationScan(75);
        }
      });

      liveObserver.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }

    // Obserwuj odsłanianie kolejnych widoków (display: none -> flex/block/grid), aby natychmiast przetłumaczyć otwartą zakładkę
    if (!viewAttrObserver && document.body) {
      viewAttrObserver = new MutationObserver(() => {
        if (isApplyingLiveDom || activeLiveLang === "pl") return;
        applyInstantPassToSubtree(document.body, activeLiveLang, null, true);
        queueVisibleTranslationScan(60);
      });

      const viewSelectors = [
        "#ps4-game-submenu",
        ".submenu-right-col > div",
        "#lib-login-step",
        "#lib-data-step",
        "#lib-hub-step",
        "#lib-panels-stage",
        "#lib-panels-stage > .lib-panel",
        "#calc-hub-step",
        "#calc-panels-stage",
        "#calc-panels-stage > .calc-panel",
        "#zsa-calendar-view > div",
        "#zsa-buses-view > div",
        "#zsa-exit-view > div",
        "#zsa-timetable-view > div",
        "#zsa-teachers-view > div",
        "#zsa-docs-view > div",
        "#zsa-directions-view > div",
        "#gh-login-step",
        "#gh-workspace-step",
        "#gh-kiosk-controls",
        "#zsa-tv-idle-overlay",
        "#zsa-qr-modal",
        "#ps4-disc-modal",
        "#ps4-sleep-overlay"
      ];
      document.querySelectorAll(viewSelectors.join(", ")).forEach((el) => {
        viewAttrObserver.observe(el, { attributes: true, attributeFilter: ["style", "class"] });
      });
    }
  }

  function stopLiveMutationObserver() {
    clearTimeout(fetchDebounceTimer);
    if (liveObserver) {
      liveObserver.disconnect();
      liveObserver = null;
    }
    if (viewAttrObserver) {
      viewAttrObserver.disconnect();
      viewAttrObserver = null;
    }
  }

  function syncLanguageButtonsUi(lang) {
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const isAct = btn.getAttribute("data-set-lang") === lang;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
  }

  function applyLiveTranslationLanguage(lang) {
    const safeLang = ["pl", "en", "uk"].includes(lang) ? lang : "pl";
    activeLiveLang = safeLang;
    translationSessionId++;
    failedRetryCount.en.clear();
    failedRetryCount.uk.clear();

    document.documentElement.lang = safeLang;
    document.documentElement.setAttribute("data-zsa-lang", safeLang);
    syncLanguageButtonsUi(safeLang);
    clearLegacyGoogleCookies();

    if (safeLang === "pl") {
      stopLiveMutationObserver();
      restorePolishDom();
      setLiveStatusNote("");
      return;
    }

    startLiveMutationObserver();
    queueVisibleTranslationScan(0);
  }

  window.ZSA_I18N = {
    getLang: () => activeLiveLang,
    t: (text) => {
      if (activeLiveLang === "pl" || !text) return text;
      const core = String(text).trim();
      const cache = getLangCache(activeLiveLang);
      return matchInstantPattern(core, activeLiveLang) || cache[core] || text;
    },
    rescanNow: () => {
      if (activeLiveLang !== "pl") queueVisibleTranslationScan(0);
    }
  };

  function applySettingsToSystem() {
    document.body.classList.toggle("is-games-mode", !currentSettings.cleanSchoolMode);
    const theme = getActiveThemeConfig();
    const root = document.documentElement;

    const white = { r: 255, g: 255, b: 255 };
    const baseRgb = hexToRgb(theme.bodyBg || theme.bgStops[3]);
    const midRgb = hexToRgb(theme.bgStops[2] || theme.bgStops[0]);
    const brightRgb = hexToRgb(theme.bgStops[1] || theme.bgStops[0]);
    const accentRgb = hexToRgb(theme.accent || "#5baeff");
    const focusRgb = hexToRgb(theme.focusCyan || theme.accent || "#9ed0ff");
    const highlightHex = theme.highlight || theme.accent || "#ecc867";
    const highlightRgb = hexToRgb(highlightHex);

    const glassRgb = mixRgb(baseRgb, midRgb, 0.32);
    const cardRgb = mixRgb(baseRgb, midRgb, 0.56);
    const hoverRgb = mixRgb(midRgb, accentRgb, 0.24);
    const headRgb = mixRgb(baseRgb, brightRgb, 0.42);
    const inputRgb = scaleRgb(baseRgb, 0.86);
    const tabActRgb = mixRgb(midRgb, accentRgb, 0.48);
    const btnRgb = mixRgb(midRgb, accentRgb, 0.62);
    const btnHoverRgb = mixRgb(accentRgb, white, 0.16);
    const borderRgb = mixRgb(focusRgb, white, 0.52);

    root.style.setProperty("--ps4-accent", theme.accent);
    root.style.setProperty("--ps4-accent-rgb", `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`);
    root.style.setProperty("--ps4-focus-cyan", theme.focusCyan);
    root.style.setProperty("--ps4-focus-rgb", `${focusRgb.r}, ${focusRgb.g}, ${focusRgb.b}`);
    root.style.setProperty("--ps4-plus-gold", highlightHex);
    root.style.setProperty("--ps4-highlight-rgb", `${highlightRgb.r}, ${highlightRgb.g}, ${highlightRgb.b}`);
    root.style.setProperty("--zsa-bg-rgb", `${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}`);
    root.style.setProperty("--zsa-surface-rgb", `${midRgb.r}, ${midRgb.g}, ${midRgb.b}`);

    root.style.setProperty("--zsa-tile-top", theme.tileTop || theme.bgStops[1]);
    root.style.setProperty("--zsa-tile-mid", theme.tileMid || theme.bgStops[0]);
    root.style.setProperty("--zsa-tile-bot", theme.tileBot || theme.bgStops[3]);
    root.style.setProperty("--calm-glass-bg", theme.glassBg || rgba(glassRgb, 0.68));
    root.style.setProperty("--calm-glass-strong", rgba(scaleRgb(baseRgb, 0.92), 0.86));
    root.style.setProperty("--calm-border", rgba(borderRgb, 0.17));
    root.style.setProperty("--calm-border-hover", rgba(mixRgb(accentRgb, white, 0.48), 0.52));
    root.style.setProperty("--zsa-card-bg", theme.cardBg || rgba(cardRgb, 0.62));
    root.style.setProperty("--zsa-card-hover", theme.cardHover || rgba(hoverRgb, 0.78));
    root.style.setProperty("--zsa-tab-active", theme.tabActive || rgba(tabActRgb, 0.84));
    root.style.setProperty("--zsa-head-bg", rgba(headRgb, 0.76));
    root.style.setProperty("--zsa-input-bg", rgba(inputRgb, 0.74));
    root.style.setProperty("--zsa-btn-bg", rgba(btnRgb, 0.82));
    root.style.setProperty("--zsa-btn-hover", rgba(btnHoverRgb, 0.92));

    root.style.setProperty("--theme-bg-0", theme.bgStops[0]);
    root.style.setProperty("--theme-bg-1", theme.bgStops[1]);
    root.style.setProperty("--theme-bg-2", theme.bgStops[2]);
    root.style.setProperty("--theme-bg-3", theme.bgStops[3]);
    root.style.setProperty("--theme-glow-0", theme.glow[0]);
    root.style.setProperty("--theme-glow-1", theme.glow[1]);
    root.style.setProperty("--theme-glow-2", theme.glow[2]);
    document.body.style.backgroundColor = theme.bodyBg;

    document.body.classList.toggle("zsa-reduced-motion", Boolean(currentSettings.reducedMotion));
    const rtActive =
      currentSettings.rayTracingEnabled !== false &&
      !currentSettings.reducedMotion &&
      !currentSettings.simplifiedMode &&
      !currentSettings.highContrast;
    document.body.classList.toggle("zsa-raytracing", rtActive);
    window.ZSA_RAYTRACING?.setEnabled?.(rtActive);
    document.body.classList.toggle("zsa-theme-oled", currentSettings.theme === "dark-oled");
    document.body.classList.toggle("zsa-theme-official", currentSettings.theme === "zsa-mans" || currentSettings.theme === "zsa-facade");

    const isSimple = Boolean(currentSettings.simplifiedMode);
    document.documentElement.classList.toggle("zsa-simplified-mode", isSimple);
    document.body.classList.toggle("zsa-simplified-mode", isSimple);

    // Płaska, ciemna kolorystyka Trybu uproszczonego z akcentami aktywnego Motywu
    const smHeaderBg = theme.tileTop || theme.bgStops[0] || "#1a388c";
    const smHeaderDark = theme.bgStops[3] || theme.bodyBg || "#0b0d10";
    const smAccent = theme.accent || "#f28436";
    const smLink = theme.focusCyan || "#8ec5ff";

    root.style.setProperty("--sm-header-bg", smHeaderBg);
    root.style.setProperty("--sm-header-dark", smHeaderDark);
    root.style.setProperty("--sm-accent", smAccent);
    root.style.setProperty("--sm-bg", "#0b0d10");
    root.style.setProperty("--sm-surface", "#14181f");
    root.style.setProperty("--sm-surface-alt", "#1b212b");
    root.style.setProperty("--sm-hover", "#222a36");
    root.style.setProperty("--sm-text", "#f1f5f9");
    root.style.setProperty("--sm-text-muted", "#aeb9c9");
    root.style.setProperty("--sm-border", "#2f3846");
    root.style.setProperty("--sm-border-strong", "#49566b");
    root.style.setProperty("--sm-link", smLink);

    if (window.ZSA_SCHOOL_3D) {
      if (typeof window.ZSA_SCHOOL_3D.setEnabled === "function") {
        window.ZSA_SCHOOL_3D.setEnabled(Boolean(currentSettings.school3dEnabled) && !isSimple);
      }
      if (isSimple && typeof window.ZSA_SCHOOL_3D.pause === "function") {
        window.ZSA_SCHOOL_3D.pause();
      } else if (!isSimple && typeof window.ZSA_SCHOOL_3D.resume === "function") {
        window.ZSA_SCHOOL_3D.resume();
      }
      if (typeof window.ZSA_SCHOOL_3D.applyTheme === "function") {
        window.ZSA_SCHOOL_3D.applyTheme(theme, "wireframe");
      }
    }

    if (typeof window.applyZsaSystemSettings === "function") {
      window.applyZsaSystemSettings(currentSettings, theme);
    }
    window.ZSA_TV_KIOSK?.applyWcag?.(currentSettings);
    applyLiveTranslationLanguage(currentSettings.language || "pl");
  }

  function updateSetting(key, value) {
    currentSettings[key] = value;
    saveSettings();
    window.addEventListener("zsa-librus-autologin-changed", () => {
      if (activeCategory === "system") renderSettingsPanel();
    });

    applySettingsToSystem();
    renderSettingsPanel();
  }

  /* ==================== RENDEROWANIE UI USTAWIEŃ (STYL PS4 ORBIS OS) ==================== */
  function switchCategory(cat, withSound = true) {
    activeCategory = cat;
    if (withSound) sfx("move");
    document.querySelectorAll("#zsa-settings-view .set-cat-item").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-set-cat") === cat);
    });
    renderSettingsPanel();
    if (activeLiveLang !== "pl") queueVisibleTranslationScan(0);
  }

  function renderToggleRow(key, title, desc, checked, disabled = false) {
    return `
      <label class="set-row ${disabled ? "is-disabled" : ""}">
        <div class="set-row-info">
          <strong>${title}</strong>
          <span>${desc}</span>
        </div>
        <div class="set-switch">
          <input type="checkbox" data-set-toggle="${key}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} />
          <span class="set-slider"></span>
        </div>
      </label>
    `;
  }

  function renderSettingsPanel() {
    const bodyEl = $("set-detail-body");
    const headTitleEl = $("set-detail-title");
    const headBadgeEl = $("set-detail-badge");
    if (!bodyEl) return;

    if (activeCategory === "themes") {
      if (headTitleEl) headTitleEl.textContent = "Motywy i Kolory Systemu";
      if (headBadgeEl) headBadgeEl.textContent = getActiveThemeConfig().name;

      if (getDesktopCfg()?.allowThemeChange === false) {
        bodyEl.innerHTML = `
          <div class="set-rows-stack">
            <div class="set-row">
              <div class="set-row-info">
                <strong>Zmiana motywu jest zablokowana</strong>
                <span>Aktywny motyw: <strong>${getActiveThemeConfig().name}</strong>. Zmiana motywu została wyłączona w konfiguracji aplikacji.</span>
              </div>
            </div>
          </div>
        `;
        return;
      }

      const presetCards = Object.values(THEME_PRESETS)
        .map((t) => {
          const isActive = currentSettings.theme === t.id;
          return `
            <button type="button" class="set-theme-card ${isActive ? "active" : ""}" data-theme-id="${t.id}">
              <div class="set-theme-swatch" style="background:${t.preview};">
                <span class="set-theme-wave-line" style="background:${t.focusCyan};"></span>
                ${isActive ? `<span class="set-theme-check">✓ Aktywny</span>` : ""}
              </div>
              <div class="set-theme-meta">
                <strong>${t.name}</strong>
                <span>${t.desc}</span>
              </div>
            </button>
          `;
        })
        .join("");

      const isCustom = currentSettings.theme === "custom";

      bodyEl.innerHTML = `
        <div class="set-section-lead">
          Wybierz motyw wizualny — zmiany koloru tła, fal i siatki 3D budynku zobaczysz od razu na żywo za oknem ustawień.
        </div>

        <div class="set-theme-grid">
          ${presetCards}
        </div>

        <div class="set-custom-card ${isCustom ? "active" : ""}">
          <div class="set-custom-head">
            <div>
              <strong>Własny motyw kolorystyczny</strong>
              <span>Dobierz dowolny kolor tła oraz kolor fal i podświetleń.</span>
            </div>
            <button type="button" class="zsa-refresh-btn lib-compact-btn" id="set-use-custom-btn">
              ${isCustom ? "✓ Używany" : "Aktywuj własny"}
            </button>
          </div>
          <div class="set-color-pickers">
            <label class="set-color-field">
              <span>Kolor tła</span>
              <input type="color" id="set-custom-bg" value="${currentSettings.customBg}" />
            </label>
            <label class="set-color-field">
              <span>Kolor fal i akcentu</span>
              <input type="color" id="set-custom-wave" value="${currentSettings.customWave}" />
            </label>
          </div>
        </div>
      `;

      bodyEl.querySelectorAll("[data-theme-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sfx("select");
          updateSetting("theme", btn.getAttribute("data-theme-id"));
        });
      });

      $("set-use-custom-btn")?.addEventListener("click", () => {
        sfx("select");
        updateSetting("theme", "custom");
      });

      const markCustomActiveUI = () => {
        bodyEl.querySelectorAll(".set-theme-card.active").forEach((c) => c.classList.remove("active"));
        bodyEl.querySelector(".set-custom-card")?.classList.add("active");
        const useBtn = $("set-use-custom-btn");
        if (useBtn) useBtn.textContent = "✓ Używany";
        if (headBadgeEl) headBadgeEl.textContent = "Własny Motyw";
      };

      $("set-custom-bg")?.addEventListener("input", (e) => {
        currentSettings.customBg = e.target.value;
        currentSettings.theme = "custom";
        saveSettings();
        applySettingsToSystem();
        markCustomActiveUI();
      });

      $("set-custom-wave")?.addEventListener("input", (e) => {
        currentSettings.customWave = e.target.value;
        currentSettings.theme = "custom";
        saveSettings();
        applySettingsToSystem();
        markCustomActiveUI();
      });
    } else if (activeCategory === "display") {
      if (headTitleEl) headTitleEl.textContent = "Tło, Fale i Model 3D";
      const has3dCapable = !window.ZSA_SCHOOL_3D || typeof window.ZSA_SCHOOL_3D.isSupported !== "function"
        ? true
        : Boolean(window.ZSA_SCHOOL_3D.isSupported());
      const fail3d = window.ZSA_SCHOOL_3D && typeof window.ZSA_SCHOOL_3D.getFailureInfo === "function"
        ? window.ZSA_SCHOOL_3D.getFailureInfo()
        : { failed: !has3dCapable, code: has3dCapable ? "" : "NO_WEBGL", detail: "" };

      const badge3dText = has3dCapable
        ? "WebGL • 3D Wireframe"
        : fail3d.code === "MODEL_NOT_FOUND"
          ? "Brak szkola.glb"
          : fail3d.code === "THREE_CDN_ERROR"
            ? "Błąd CDN 3D"
            : "Brak WebGL";
      if (headBadgeEl) headBadgeEl.textContent = badge3dText;

      const desc3dText = has3dCapable
        ? "Renderuje zoptymalizowaną siatkę 3D budynku ZSA (1 draw call, automatyczne oszczędzanie FPS i pauza w Submenu/Sleep Mode)."
        : (fail3d.detail || "Twoja przeglądarka ma wyłączoną akcelerację WebGL (sprawdź ustawienia akceleracji sprzętowej przeglądarki).");

      bodyEl.innerHTML = `
        <div class="set-rows-stack">
          ${renderToggleRow(
            "wavesEnabled",
            "Animowane fale w tle",
            "Wyświetla płynące fale w tle reagujące na ruch menu.",
            currentSettings.wavesEnabled
          )}
          ${renderToggleRow(
            "sparklesEnabled",
            "Cząsteczki i iskierki tła",
            "Delikatne świetlne punkty unoszące się nad falami w menu głównym.",
            currentSettings.sparklesEnabled,
            !currentSettings.wavesEnabled
          )}
          ${renderToggleRow(
            "rayTracingEnabled",
            "Efekt Ray-Tracing (Odbicia i Światło)",
            "Dynamiczne światło kierunkowe, odbicia krawędzi, cienie i poświata GI na kafelkach, panelach, przyciskach i tle 3D (reaguje na kursor, dotyk, żyroskop i focus).",
            currentSettings.rayTracingEnabled !== false && !currentSettings.reducedMotion && !currentSettings.highContrast,
            Boolean(currentSettings.reducedMotion) || Boolean(currentSettings.highContrast)
          )}
          ${renderToggleRow(
            "school3dEnabled",
            "Budynek szkoły 3D w tle (Wireframe)",
            desc3dText,
            has3dCapable && currentSettings.school3dEnabled,
            !has3dCapable
          )}
          ${
            !has3dCapable && window.ZSA_SCHOOL_3D && typeof window.ZSA_SCHOOL_3D.retryLoad === "function"
              ? `
                <div class="set-row">
                  <div class="set-row-info">
                    <strong>Ponów wczytywanie modelu 3D</strong>
                    <span>Kod błędu: <strong>${fail3d.code || "WEBGL"}</strong> — kliknij, aby ponownie sprawdzić WebGL i załadować <code>szkola.glb</code>.</span>
                  </div>
                  <button type="button" class="zsa-refresh-btn lib-compact-btn" id="set-retry-3d-btn">Spróbuj ponownie</button>
                </div>
              `
              : ""
          }
          ${renderToggleRow(
            "highContrast",
            "Wysoki kontrast (WCAG — żółto-czarny)",
            "Zwiększa czytelność tekstu i przycisków dla osób słabowidzących, wyłącza tła animowane.",
            Boolean(currentSettings.highContrast)
          )}
          ${renderToggleRow(
            "largeText",
            "Powiększona czcionka interfejsu (WCAG)",
            "Zwiększa rozmiar tekstów w całym systemie o 18%.",
            Boolean(currentSettings.largeText)
          )}

          ${renderToggleRow(
            "reducedMotion",
            "Tryb oszczędny / Mniej animacji",
            "Wyłącza pulsowanie poświat i zmniejsza obciążenie karty graficznej (dobre na laptopy na baterii).",
            currentSettings.reducedMotion
          )}
        </div>
      `;

      bindToggles(bodyEl);

      $("set-retry-3d-btn")?.addEventListener("click", () => {
        sfx("select");
        if (window.ZSA_SCHOOL_3D && window.ZSA_SCHOOL_3D.retryLoad()) {
          currentSettings.school3dEnabled = true;
          saveSettings();
        }
        setTimeout(renderSettingsPanel, 450);
      });
    } else if (activeCategory === "audio") {
      if (headTitleEl) headTitleEl.textContent = "Dźwięk Menu i Muzyka";
      if (headBadgeEl) {
        headBadgeEl.textContent = currentSettings.musicEnabled || currentSettings.sfxEnabled ? "Audio Aktywne" : "Wyciszone";
      }

      const sfxPct = Math.round((currentSettings.sfxVolume ?? 0.75) * 100);
      const musPct = Math.round((currentSettings.musicVolume ?? 1.0) * 100);

      bodyEl.innerHTML = `
        <div class="set-rows-stack">
          ${
            isMobileTouchDevice()
              ? `
                <div class="set-row">
                  <div class="set-row-info">
                    <strong>Ochrona muzyki w tle (Telefon / Tablet)</strong>
                    <span>Dźwięki i muzyka strony są domyślnie wyłączone na urządzeniach mobilnych, aby nie zatrzymywać Spotify, YouTube Music ani Apple Music w tle.</span>
                  </div>
                </div>
              `
              : ""
          }
          ${renderToggleRow(
            "sfxEnabled",
            "Dźwięki nawigacji menu (.wav)",
            "Odtwarza charakterystyczne dźwięki przesuwania kafelków, zatwierdzania i powrotu.",
            currentSettings.sfxEnabled
          )}

          <div class="set-row ${!currentSettings.sfxEnabled ? "is-disabled" : ""}">
            <div class="set-row-info">
              <strong>Głośność dźwięków menu</strong>
              <span>Aktualny poziom: <strong id="set-sfx-vol-label">${sfxPct}%</strong></span>
            </div>
            <div class="set-range-wrap">
              <input type="range" id="set-sfx-vol" min="0" max="100" step="5" value="${sfxPct}" ${!currentSettings.sfxEnabled ? "disabled" : ""} />
              <button type="button" class="tt-back-step-btn lib-compact-btn" id="set-test-sfx-btn" ${!currentSettings.sfxEnabled ? "disabled" : ""}>Test</button>
            </div>
          </div>

          ${renderToggleRow(
            "musicEnabled",
            currentSettings.cleanSchoolMode ? "Muzyka tła systemu (.mp3)" : "Muzyka tła systemu i gier (.mp3)",
            currentSettings.cleanSchoolMode
              ? "Płynnie odtwarza delikatną muzykę tła systemu oraz ekranu powitalnego."
              : "Płynnie odtwarza muzykę systemową, muzykę intro oraz motywy muzyczne w podglądzie gier.",
            currentSettings.musicEnabled
          )}

          <div class="set-row ${!currentSettings.musicEnabled ? "is-disabled" : ""}">
            <div class="set-row-info">
              <strong>Głośność muzyki w tle</strong>
              <span>Aktualny poziom: <strong id="set-mus-vol-label">${musPct}%</strong></span>
            </div>
            <div class="set-range-wrap">
              <input type="range" id="set-mus-vol" min="0" max="100" step="5" value="${musPct}" ${!currentSettings.musicEnabled ? "disabled" : ""} />
            </div>
          </div>
        </div>
      `;

      bindToggles(bodyEl);

      $("set-sfx-vol")?.addEventListener("input", (e) => {
        const pct = Number(e.target.value);
        currentSettings.sfxVolume = pct / 100;
        if ($("set-sfx-vol-label")) $("set-sfx-vol-label").textContent = `${pct}%`;
        saveSettings();
        applySettingsToSystem();
      });

      $("set-test-sfx-btn")?.addEventListener("click", () => {
        sfx("select");
      });

      $("set-mus-vol")?.addEventListener("input", (e) => {
        const pct = Number(e.target.value);
        currentSettings.musicVolume = pct / 100;
        if ($("set-mus-vol-label")) $("set-mus-vol-label").textContent = `${pct}%`;
        saveSettings();
        applySettingsToSystem();
      });
    } else if (activeCategory === "system") {
      if (headTitleEl) headTitleEl.textContent = "Interfejs, Szkoła i System";
      if (headBadgeEl) headBadgeEl.textContent = currentSettings.cleanSchoolMode ? "ZSA Łomża" : "Tryb z Grami";

      const allClasses = typeof window.getZsaAllClassIds === "function"
        ? window.getZsaAllClassIds()
        : ["1A ALO","1B ALO","2A ALO","2B ALO","3A ALO","4A ALO","4B ALO","4C ALO","1A AT","1B AT","2A AT","2BC AT","3A AT","3B AT","4A AT","4BC AT","4D AT","5A AT","5B AT","5C AT"];
      const classOpts = allClasses
        .map((c) => `<option value="${c}" ${currentSettings.pinnedClass === c ? "selected" : ""}>${c}</option>`)
        .join("");

      const activeLang = ["pl", "en", "uk"].includes(currentSettings.language) ? currentSettings.language : "pl";

      bodyEl.innerHTML = `
        <div class="set-rows-stack">
          <div class="set-row" id="set-lang-row">
            <div class="set-row-info">
              <strong>Język interfejsu / Automatic Translation</strong>
              <span>Automatyczne tłumaczenie całej aplikacji na żywo (Polski, English, Українська) — działa na PC, telefonie, tablecie, TV i w aplikacji desktopowej.</span>
              <span id="set-lang-status-note" style="color:var(--ps4-plus-gold);font-weight:600;display:${liveStatusText ? "block" : "none"};">${liveStatusText}</span>
            </div>
            <div class="set-mode-switch set-lang-switch notranslate" translate="no" role="group" aria-label="Język aplikacji">
              <button type="button" class="set-mode-btn set-lang-btn notranslate ${activeLang === "pl" ? "active" : ""}" id="set-lang-pl" data-set-lang="pl" aria-pressed="${activeLang === "pl" ? "true" : "false"}" translate="no">Polski</button>
              <button type="button" class="set-mode-btn set-lang-btn notranslate ${activeLang === "en" ? "active" : ""}" id="set-lang-en" data-set-lang="en" aria-pressed="${activeLang === "en" ? "true" : "false"}" translate="no">English</button>
              <button type="button" class="set-mode-btn set-lang-btn notranslate ${activeLang === "uk" ? "active" : ""}" id="set-lang-uk" data-set-lang="uk" aria-pressed="${activeLang === "uk" ? "true" : "false"}" translate="no">Українська</button>
            </div>
          </div>

          ${renderToggleRow(
            "simplifiedMode",
            "Tryb uproszczony (dla nauczycieli)",
            "Porzuca interfejs konsolowy, fale, 3D i animacje. Uruchamia płaski, statyczny widok klasycznego dziennika szkolnego z kolorami z wybranego motywu.",
            Boolean(currentSettings.simplifiedMode)
          )}

          ${(() => {
            const canRem = typeof window.ZSA_LIBRUS_STORE?.canRememberOnDevice === "function"
              ? window.ZSA_LIBRUS_STORE.canRememberOnDevice()
              : !isTvDevice();
            if (!canRem) return "";
            const st = typeof window.ZSA_LIBRUS_STORE?.getAutoLoginState === "function"
              ? window.ZSA_LIBRUS_STORE.getAutoLoginState()
              : {
                  remember: localStorage.getItem("zsa_librus_remember_enabled") === "1",
                  autoLogin: localStorage.getItem("zsa_librus_autologin_enabled") === "1",
                  login: localStorage.getItem("zsa_librus_last_login") || "",
                  password: localStorage.getItem("zsa_librus_saved_pass") || ""
                };
            const hasCreds = Boolean(st.login && st.password);
            const autoOn = Boolean(st.autoLogin);
            const desc = hasCreds
              ? `Zapisany login: <strong>${st.login.replace(/</g, "&lt;")}</strong>. Po włączeniu aplikacja łączy się z Librusem automatycznie przy starcie (tylko na tym urządzeniu).`
              : `Automatycznie łączy się z Szybkim Librusem przy starcie aplikacji. Aby zapisać dane, zaloguj się raz w Szybkim Librusie z zaznaczoną opcją „Zapamiętaj login i hasło”.`;
            return `
              <div class="set-row" id="set-librus-autologin-row">
                <div class="set-row-info">
                  <strong>Automatyczne logowanie do Szybkiego Librusa</strong>
                  <span>${desc}</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
                  ${!hasCreds ? `<button type="button" class="tt-back-step-btn lib-compact-btn" id="set-goto-librus-login-btn">Otwórz Librus →</button>` : ""}
                  <label class="set-switch" aria-label="Automatyczne logowanie do Szybkiego Librusa">
                    <input type="checkbox" id="set-librus-autologin-toggle" ${autoOn ? "checked" : ""} />
                    <span class="set-slider"></span>
                  </label>
                </div>
              </div>
            `;
          })()}

          ${renderToggleRow(
            "introEnabled",
            "Ekran startowy (ZSA Łomża Intro)",
            "Pokazuje sekwencję startową (Logo, Informacja, Fala, Ekran powitalny). Po wyłączeniu system wchodzi od razu w ekran główny.",
            currentSettings.introEnabled !== false
          )}

          <div class="set-row">
            <div class="set-row-info">
              <strong>Podgląd sekwencji startowej</strong>
              <span>Odtwórz pełną sekwencję startową ZSA Łomża od początku bez przeładowywania strony.</span>
            </div>
            <button type="button" class="zsa-refresh-btn lib-compact-btn" id="set-replay-intro-btn">
              Odtwórz intro teraz
            </button>
          </div>

          <div class="set-row">
            <div class="set-row-info">
              <strong>Moja klasa (opcjonalnie — tylko na własny PC / telefon)</strong>
              <span>Na szkolnych komputerach zostaw <strong>Brak (komputer szkolny)</strong>. Po wybraniu na swoim urządzeniu pasek górny pokaże Twoją bieżącą lekcję i salę.</span>
            </div>
            <select id="set-pinned-class" class="lib-select" style="min-width:210px;">
              <option value="" ${!currentSettings.pinnedClass ? "selected" : ""}>Brak (komputer szkolny)</option>
              ${classOpts}
            </select>
          </div>

          ${renderToggleRow(
            "showBellInTopBar",
            "Licznik czasu do dzwonka w pasku górnym",
            "Wyświetla obok zegara aktualną lekcję lub przerwę oraz ile minut zostało do dzwonka (Pn–Pt).",
            currentSettings.showBellInTopBar
          )}
          ${renderToggleRow(
            "internalBrowserEnabled",
            "Wbudowana przeglądarka (Internal Browser)",
            currentSettings.cleanSchoolMode
              ? "Otwiera dokumenty i linki bezpośrednio wewnątrz aplikacji zamiast przenosić na inną stronę. W razie potrzeby zawsze możesz kliknąć „Nowa karta” na górnym pasku."
              : "Otwiera gry i dokumenty bezpośrednio wewnątrz aplikacji zamiast przenosić na inną stronę. W razie potrzeby zawsze możesz kliknąć „Nowa karta” na górnym pasku.",
            currentSettings.internalBrowserEnabled !== false
          )}
          ${renderToggleRow(
            "openInNewTab",
            currentSettings.cleanSchoolMode ? "Otwieraj linki w nowej karcie" : "Otwieraj gry i linki w nowej karcie",
            "Dotyczy zewnętrznych stron lub gdy Wbudowana przeglądarka jest wyłączona — otwiera link w nowej karcie zamiast zastępować bieżącą.",
            currentSettings.openInNewTab
          )}

          <div class="set-row" id="set-update-row">
            <div class="set-row-info">
              <strong>Aktualizacje aplikacji (GitHub)</strong>
              <span>Aktualna wersja: <strong class="notranslate" translate="no">v${window.ZSA_APP_VERSION || "1.20.0"}</strong>. Aplikacja sprawdza nowe aktualizacje w tle, gdy masz internet.</span>
              <span id="set-update-status-note" style="color:var(--ps4-plus-gold);font-weight:600;display:none;"></span>
            </div>
            <button type="button" class="zsa-refresh-btn lib-compact-btn" id="set-check-update-btn">
              Sprawdź aktualizacje
            </button>
          </div>

          <div class="set-row">
            <div class="set-row-info">
              <strong>Przywróć ustawienia domyślne</strong>
              <span>Resetuje motyw do oficjalnej palety ZSA MANS Łomża, włącza fale i intro, odczepia klasę oraz przywraca domyślne audio.</span>
            </div>
            <button type="button" class="tt-back-step-btn lib-compact-btn" id="set-reset-defaults-btn">
              Przywróć domyślne
            </button>
          </div>

          <div class="set-row">
            <div class="set-row-info">
              <strong>Wyczyść zapisane dane przeglądarki</strong>
              <span>${currentSettings.cleanSchoolMode ? "Usuwa zapamiętany login Szybkiego Librusa oraz lokalny cache przeglądarki." : "Usuwa zapamiętany login Szybkiego Librusa, odblokowane klucze płyt oraz lokalny cache."}</span>
            </div>
            <button type="button" class="gh-mini-btn danger lib-compact-btn ${clearCacheArmed ? "confirming" : ""}" id="set-clear-cache-btn">
              ${clearCacheArmed ? "Kliknij ponownie, aby wyczyścić" : "Wyczyść dane"}
            </button>
          </div>

          ${
            (typeof window.isZsaDesktopExitAllowed === "function"
              ? window.isZsaDesktopExitAllowed()
              : Boolean(window.ZSA_DESKTOP_APP?.isDesktopApp && getDesktopCfg()?.window?.allowClose !== false))
              ? `
                <div class="set-row">
                  <div class="set-row-info">
                    <strong>Zakończ aplikację</strong>
                    <span>Wyłącz aplikację ZSA Łomża z ekranem zamykania i wróć do systemu.</span>
                  </div>
                  <button type="button" class="gh-mini-btn danger lib-compact-btn" id="set-quit-app-btn">Wyłącz aplikację</button>
                </div>
              `
              : ""
          }
        </div>
      `;

      bindToggles(bodyEl);

      $("set-quit-app-btn")?.addEventListener("click", () => {
        if (typeof window.triggerZsaDesktopShutdown === "function") {
          window.triggerZsaDesktopShutdown();
        } else {
          sfx("back");
          window.ZSA_DESKTOP_APP?.quitApp?.();
        }
      });

      $("set-librus-autologin-toggle")?.addEventListener("change", (e) => {
        const checked = Boolean(e.target.checked);
        sfx("select");
        if (window.ZSA_LIBRUS_STORE && typeof window.ZSA_LIBRUS_STORE.setAutoLoginEnabled === "function") {
          window.ZSA_LIBRUS_STORE.setAutoLoginEnabled(checked);
        } else {
          try {
            if (checked) {
              localStorage.setItem("zsa_librus_remember_enabled", "1");
              localStorage.setItem("zsa_librus_autologin_enabled", "1");
            } else {
              localStorage.removeItem("zsa_librus_autologin_enabled");
            }
          } catch (_) {}
        }
        renderSettingsPanel();
      });

      $("set-goto-librus-login-btn")?.addEventListener("click", () => {
        sfx("select");
        if (typeof window.openZsaAppById === "function") window.openZsaAppById("librus-app");
      });

            $("set-replay-intro-btn")?.addEventListener("click", () => {
        sfx("select");
        if (window.ZSA_INTRO && typeof window.ZSA_INTRO.replayIntro === "function") {
          window.ZSA_INTRO.replayIntro();
        }
      });

      $("set-pinned-class")?.addEventListener("change", (e) => {
        sfx("select");
        updateSetting("pinnedClass", e.target.value || "");
      });

      $("set-check-update-btn")?.addEventListener("click", async () => {
        sfx("select");
        const btn = $("set-check-update-btn");
        const note = $("set-update-status-note");
        if (btn) {
          btn.disabled = true;
          btn.textContent = "Sprawdzanie...";
        }
        if (note) {
          note.style.display = "none";
          note.textContent = "";
        }
        try {
          const res = window.ZSA_UPDATER
            ? await window.ZSA_UPDATER.checkNow(true)
            : { status: "offline" };
          if (note) {
            if (res.status === "available") {
              note.textContent = `Znaleziono nową wersję (v${res.update?.version || "nowa"}) — zobacz okno aktualizacji.`;
              note.style.display = "block";
            } else if (res.status === "up-to-date") {
              note.textContent = `Masz najnowszą wersję (v${res.currentVersion}).`;
              note.style.display = "block";
            } else {
              note.textContent = "Brak połączenia z internetem — nie można sprawdzić aktualizacji.";
              note.style.display = "block";
            }
          }
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = "Sprawdź aktualizacje";
          }
        }
      });

      $("set-reset-defaults-btn")?.addEventListener("click", () => {
        const hadNonPl = currentSettings.language && currentSettings.language !== "pl";
        currentSettings = buildDefaultSettings();
        saveSettings();
        applySettingsToSystem();
        if (hadNonPl) applyLiveTranslationLanguage("pl");
        sfx("select");
        renderSettingsPanel();
      });

      $("set-clear-cache-btn")?.addEventListener("click", () => {
        if (!clearCacheArmed) {
          clearCacheArmed = true;
          clearTimeout(clearCacheTimer);
          clearCacheTimer = setTimeout(() => {
            clearCacheArmed = false;
            renderSettingsPanel();
          }, 3500);
          sfx("move");
          renderSettingsPanel();
          return;
        }

        clearCacheArmed = false;
        clearTimeout(clearCacheTimer);
        try {
          localStorage.removeItem("zsa_librus_last_login");
          localStorage.removeItem("zsa_librus_saved_pass");
          localStorage.removeItem("zsa_librus_remember_enabled");
          localStorage.removeItem("zsa_librus_autologin_enabled");
          const remChk = document.getElementById("lib-remember-checkbox");
          if (remChk) remChk.checked = false;
          const autoChk = document.getElementById("lib-autologin-checkbox");
          if (autoChk) autoChk.checked = false;
          const passEl = document.getElementById("lib-pass-input");
          if (passEl) passEl.value = "";
          localStorage.removeItem("zsa_unlocked_discs");
          localStorage.removeItem("zsa_days_off");
          localStorage.removeItem("zsa_teacher_absences");
          localStorage.removeItem("zsa_calc_state_v1");
          const loginEl = document.getElementById("lib-login-input");
          if (loginEl) loginEl.value = "";
        } catch (_) {}
        sfx("back");
        renderSettingsPanel();
      });
    }
  }

  function bindToggles(container) {
    container.querySelectorAll("[data-set-toggle]").forEach((input) => {
      input.addEventListener("change", (e) => {
        const key = input.getAttribute("data-set-toggle");
        const checked = Boolean(e.target.checked);
        updateSetting(key, checked);
        if (key !== "sfxEnabled" || checked) sfx("select");
      });
    });
  }

  /* ==================== PUBLICZNE API ==================== */
  window.ZSA_SETTINGS_MANAGER = {
    get: () => ({ ...currentSettings }),
    set: (key, value) => updateSetting(key, value),
    getTheme: getActiveThemeConfig,
    resetDefaults: () => {
      currentSettings = buildDefaultSettings();
      saveSettings();
      applySettingsToSystem();
      renderSettingsPanel();
    },
    reapply: applySettingsToSystem,
    setLanguage: (lang) => {
      const safe = ["pl", "en", "uk"].includes(lang) ? lang : "pl";
      currentSettings.language = safe;
      saveSettings();
      applyLiveTranslationLanguage(safe);
      renderSettingsPanel();
    }
  };

  window.onOpenZsaSettings = function () {
    renderSettingsPanel();
    if (activeLiveLang !== "pl") {
      queueVisibleTranslationScan(0);
    }
  };

  function initSettingsModule() {
    document.querySelectorAll("#zsa-settings-view .set-cat-item").forEach((btn) => {
      btn.addEventListener("click", () => switchCategory(btn.getAttribute("data-set-cat"), true));
    });

    // Stała delegacja kliknięć przełącznika języków — działa zawsze (mysz, dotyk, WASD, pad, pilot TV)
    $("set-detail-body")?.addEventListener("click", (e) => {
      const langBtn = e.target.closest("[data-set-lang]");
      if (!langBtn) return;
      const nextLang = langBtn.getAttribute("data-set-lang") || "pl";
      if (!["pl", "en", "uk"].includes(nextLang)) return;
      sfx("select");
      currentSettings.language = nextLang;
      saveSettings();
      syncLanguageButtonsUi(nextLang);
      applyLiveTranslationLanguage(nextLang);
    });

    applySettingsToSystem();
    renderSettingsPanel();
    if (currentSettings.language && currentSettings.language !== "pl") {
      applyLiveTranslationLanguage(currentSettings.language);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSettingsModule);
  } else {
    initSettingsModule();
  }
})();