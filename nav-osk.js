/* ============================================================================
   ZSAGames — Uniwersalna Nawigacja Przestrzenna 2D (Arrows / WASD / Pad)
              + Klawiatura Ekranowa PlayStation 4 (OSK 1:1) z dźwiękami
              + Selektor <select> w stylu PS4
   ============================================================================ */
(() => {
  "use strict";

  /* ==========================================================================
     1. DŹWIĘKI KLAWIATURY PS4 (CREAMY SWITCHES SYNTH / WŁASNE PLIKI AUDIO)
     ========================================================================== */
  let oskAudioCtx = null;
  let oskNoiseBuffer = null;
  const oskCustomCache = {};

  function getSfxState() {
    const enabled =
      typeof runtimeSystemSettings !== "undefined"
        ? Boolean(runtimeSystemSettings.sfxEnabled)
        : true;
    const volume =
      typeof runtimeSystemSettings !== "undefined"
        ? Math.max(0, Math.min(1, runtimeSystemSettings.sfxVolume ?? 0.75))
        : 0.75;
    return { enabled, volume };
  }

  function ensureAudioCtx() {
    if (!oskAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) oskAudioCtx = new AC();
    }
    if (oskAudioCtx && oskAudioCtx.state === "suspended") {
      oskAudioCtx.resume().catch(() => {});
    }
    return oskAudioCtx;
  }

  // Jednorazowy bufor miękkiego szumu do tekstury nasmarowanego switcha (zero lagów)
  function getNoiseBuffer(ctx) {
    if (oskNoiseBuffer && oskNoiseBuffer.sampleRate === ctx.sampleRate) {
      return oskNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // Lekko wygładzony (różowy) szum — brak metalicznego syku
      const white = Math.random() * 2 - 1;
      last = (last + 0.14 * white) / 1.14;
      data[i] = last * 2.8;
    }
    oskNoiseBuffer = buf;
    return buf;
  }

  // Delikatna wariacja wysokości (±4%), żeby kolejne naciśnięcia brzmiały organicznie
  function jitter(amount = 0.04) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  // Ciepły, wytłumiony „korpus” klawisza (creamy / marbly pop)
  function playCreamyBody(ctx, {
    type = "sine",
    f1,
    f2,
    dur = 0.045,
    gain = 0.22,
    delay = 0,
    attack = 0.003,
    lpf = 1150,
    pitchDropRatio = 0.72
  }) {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, f1), t0);
    if (f2 && f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, f2),
        t0 + dur * pitchDropRatio
      );
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(lpf, t0);
    filter.Q.setValueAtTime(0.8, t0);

    const safeGain = Math.max(0.0002, gain);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(safeGain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Aksamitny stuk plastiku / pianki PE przy dobiciu klawisza
  function playCreamyTap(ctx, {
    freq = 1250,
    q = 1.6,
    dur = 0.018,
    gain = 0.14,
    delay = 0
  }) {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq, t0);
    bp.Q.setValueAtTime(q, t0);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(2400, freq * 1.55), t0);

    const amp = ctx.createGain();
    const safeGain = Math.max(0.0002, gain);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(safeGain, t0 + 0.0018);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(amp);
    amp.connect(ctx.destination);

    const offset = Math.random() * 0.12;
    src.start(t0, offset, dur + 0.015);
  }

  function playCreamySynth(kind, volume) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const g = volume * 0.34;
    const j = jitter(0.045);

    if (kind === "open") {
      // Miękki, aksamitny dwudźwięk otwarcia (jak drewniana marimba w niskim filtrze)
      playCreamyBody(ctx, { type: "sine", f1: 245, f2: 330, dur: 0.11, gain: g * 0.65, attack: 0.012, lpf: 950, delay: 0 });
      playCreamyBody(ctx, { type: "sine", f1: 370, f2: 440, dur: 0.15, gain: g * 0.55, attack: 0.014, lpf: 1100, delay: 0.055 });
    } else if (kind === "close") {
      // Łagodne, przytłumione opadnięcie przy zamykaniu
      playCreamyBody(ctx, { type: "sine", f1: 350, f2: 240, dur: 0.095, gain: g * 0.58, attack: 0.01, lpf: 900, delay: 0 });
      playCreamyBody(ctx, { type: "sine", f1: 240, f2: 165, dur: 0.11, gain: g * 0.45, attack: 0.012, lpf: 780, delay: 0.045 });
    } else if (kind === "move") {
      // Cichutki, miękki „tick” przesuwania po klawiszach (bardzo delikatny)
      playCreamyBody(ctx, { type: "sine", f1: 390 * j, f2: 185 * j, dur: 0.026, gain: g * 0.38, attack: 0.0025, lpf: 1050 });
      playCreamyTap(ctx, { freq: 1450 * j, q: 1.9, dur: 0.012, gain: g * 0.24 });
    } else if (kind === "mode") {
      // Miękki podwójny klik przełącznika (Shift / Symbole / Akcenty)
      playCreamyBody(ctx, { type: "triangle", f1: 290 * j, f2: 155 * j, dur: 0.036, gain: g * 0.52, attack: 0.003, lpf: 980, delay: 0 });
      playCreamyTap(ctx, { freq: 1180 * j, q: 1.5, dur: 0.014, gain: g * 0.30, delay: 0 });
      playCreamyBody(ctx, { type: "sine", f1: 420 * j, f2: 260 * j, dur: 0.048, gain: g * 0.46, attack: 0.004, lpf: 1150, delay: 0.034 });
    } else if (kind === "backspace") {
      // Głębszy, cięższy „thock” (jak klawisz ze stabilizatorem — Backspace / Clear)
      playCreamyBody(ctx, { type: "triangle", f1: 215 * j, f2: 86 * j, dur: 0.056, gain: g * 0.85, attack: 0.003, lpf: 720 });
      playCreamyTap(ctx, { freq: 760 * j, q: 1.35, dur: 0.024, gain: g * 0.42 });
    } else if (kind === "done") {
      // Ciepły klik klawisza + miękkie, zaokrąglone potwierdzenie (Done / Enter)
      playCreamyBody(ctx, { type: "triangle", f1: 250, f2: 115, dur: 0.045, gain: g * 0.72, attack: 0.003, lpf: 860, delay: 0 });
      playCreamyTap(ctx, { freq: 980, q: 1.4, dur: 0.018, gain: g * 0.34, delay: 0 });
      playCreamyBody(ctx, { type: "sine", f1: 392, f2: 396, dur: 0.13, gain: g * 0.48, attack: 0.01, lpf: 1100, delay: 0.03 });
      playCreamyBody(ctx, { type: "sine", f1: 523.25, f2: 526, dur: 0.17, gain: g * 0.44, attack: 0.012, lpf: 1150, delay: 0.075 });
    } else {
      // click — klasyczny kremowy linear switch (gładki „marbly pop” + subtelny powrót)
      playCreamyBody(ctx, { type: "triangle", f1: 315 * j, f2: 122 * j, dur: 0.042, gain: g * 0.78, attack: 0.0025, lpf: 920 });
      playCreamyTap(ctx, { freq: 1220 * j, q: 1.55, dur: 0.017, gain: g * 0.44 });
      // Bardzo delikatny odgłos odskoku klawisza (upstroke)
      playCreamyTap(ctx, { freq: 1620 * j, q: 2.0, dur: 0.010, gain: g * 0.14, delay: 0.024 });
    }
  }

  function playOskSound(kind) {
    const { enabled, volume } = getSfxState();
    if (!enabled || volume <= 0.005) return;

    // 1. Jeśli wpisano własny plik w SOUND_CONFIG (i plik istnieje), odtwórz go; przy błędzie użyj Creamy Synth
    const cfgMap = {
      open: "oskOpen",
      close: "oskClose",
      move: "oskMove",
      mode: "oskMode",
      click: "oskClick",
      backspace: "oskBack",
      done: "oskDone"
    };
    const cfgKey = cfgMap[kind];
    const customPath =
      typeof SOUND_CONFIG !== "undefined" && cfgKey ? SOUND_CONFIG[cfgKey] : "";

    if (customPath) {
      try {
        if (!oskCustomCache[customPath]) {
          const a = new Audio(customPath);
          a.preload = "auto";
          oskCustomCache[customPath] = a;
        }
        const player = oskCustomCache[customPath].cloneNode();
        player.volume = volume;
        const p = player.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => playCreamySynth(kind, volume));
        }
        return;
      } catch (_) {}
    }

    // 2. Wbudowany syntezator Creamy Switches
    playCreamySynth(kind, volume);
  }

  function playSystemNavSfx(type = "move") {
    if (typeof playCustomWav === "function") {
      try {
        playCustomWav(type);
        return;
      } catch (_) {}
    }
    playOskSound(type === "back" ? "close" : type === "select" ? "click" : "move");
  }
  
  /* ==========================================================================
     2. KLAWIATURA EKRANOWA PS4 (1:1 JAK NA ZRZUCIE — POJAWIA SIĘ POD POLEM)
     ========================================================================== */
  const OSK_MODES = {
    lower: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "\""],
      ["z", "x", "c", "v", "b", "n", "m", "-", "_", "/"]
    ],
    upper: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
      ["A", "S", "D", "F", "G", "H", "J", "K", "L", "\""],
      ["Z", "X", "C", "V", "B", "N", "M", "-", "_", "/"]
    ],
    symbols: [
      ["!", "@", "#", "$", "%", "^", "&", "*", "(", ")"],
      ["~", "`", "|", "+", "=", "{", "}", "[", "]", "\\"],
      [":", ";", "'", "\"", "<", ">", ",", ".", "?", "/"],
      ["-", "_", "€", "£", "¥", "§", "°", "•", "…", "©"]
    ],
    accentsLower: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["ą", "ć", "ę", "ł", "ń", "ó", "ś", "ź", "ż", "@"],
      ["á", "à", "ä", "é", "è", "ë", "í", "ö", "ü", "ß"],
      ["z", "x", "c", "v", "b", "n", "m", "-", "_", "."]
    ],
    accentsUpper: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["Ą", "Ć", "Ę", "Ł", "Ń", "Ó", "Ś", "Ź", "Ż", "@"],
      ["Á", "À", "Ä", "É", "È", "Ë", "Í", "Ö", "Ü", "ẞ"],
      ["Z", "X", "C", "V", "B", "N", "M", "-", "_", "."]
    ],
    extra: [
      ["@", ".pl", ".com", ".edu.pl", "zsa", "mans", "http://", "https://", "www.", "2026"],
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["+", "-", "*", "/", "=", "%", ",", ".", ":", ";"],
      ["(", ")", "[", "]", "{", "}", "!", "?", "#", "_"]
    ]
  };

  let oskEl = null;
  let oskPreviewTextEl = null;
  let oskGridEl = null;
  let oskTriggerBtn = null;

  let oskOpen = false;
  let oskTargetInput = null;
  let oskBuffer = "";
  let oskCaret = 0;
  let oskMode = "upper";     // "lower" | "upper" | "symbols" | "accents" | "extra"
  let oskShiftState = 1;     // 0 = małe, 1 = Wielkie (1 znak / Shift), 2 = CAPS LOCK
  let oskRow = 1;
  let oskCol = 0;
  let oskLastPadRepeat = 0;
  let oskPrevPadButtons = {};
  let oskUserOffsetY = 0;
  let oskSuppressAutoOpenUntil = 0;

  function isMobileWithoutGamepad() {
    return (
      document.body.classList.contains("is-mobile") &&
      !document.body.classList.contains("has-gamepad")
    );
  }

  function isTvRemoteMode() {
    return document.body.classList.contains("is-tv");
  }

  function isTextLikeInput(el) {
    if (!el || el.disabled || el.readOnly) return false;
    const tag = el.tagName;
    if (tag === "TEXTAREA") return true;
    if (tag !== "INPUT") return false;
    const t = (el.type || "text").toLowerCase();
    return ["text", "search", "email", "password", "number", "tel", "url"].includes(t);
  }

  function supportsSelectionRange(input) {
    if (!input) return false;
    if (input.tagName === "TEXTAREA") return true;
    const t = (input.type || "text").toLowerCase();
    return ["text", "search", "password", "tel", "url"].includes(t);
  }

  function buildOskDom() {
    if (oskEl) return;

    oskEl = document.createElement("div");
    oskEl.id = "ps4-osk-container";
    oskEl.className = "ps4-osk";
    oskEl.setAttribute("role", "dialog");
    oskEl.setAttribute("aria-label", "Klawiatura ekranowa");
    oskEl.innerHTML = `
      <div class="ps4-osk-header">
        <div class="ps4-osk-preview" id="ps4-osk-preview"></div>
        <button type="button" class="ps4-osk-close" id="ps4-osk-close" title="Zamknij klawiaturę (Esc / ○)">✕</button>
      </div>
      <div class="ps4-osk-grid" id="ps4-osk-grid"></div>
    `;
    document.body.appendChild(oskEl);

    oskPreviewTextEl = document.getElementById("ps4-osk-preview");
    oskGridEl = document.getElementById("ps4-osk-grid");

    // Nie zabieraj focusu ani kliknięć z pod spodu
    oskEl.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
    });

    document.getElementById("ps4-osk-close")?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeOsk(false);
    });

    // Pływający przycisk ⌨ obok aktywnego pola (dla osób bez fizycznej klawiatury / na samej myszy)
    oskTriggerBtn = document.createElement("button");
    oskTriggerBtn.type = "button";
    oskTriggerBtn.id = "ps4-osk-trigger-btn";
    oskTriggerBtn.className = "ps4-osk-trigger";
    oskTriggerBtn.title = "Otwórz klawiaturę ekranową (F2)";
    oskTriggerBtn.innerHTML = `<span class="ps4-osk-trig-ico">${window.ZSA_ICONS?.keyboard || ""}</span><span>Klawiatura</span>`;
    oskTriggerBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    oskTriggerBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const target = oskTriggerBtn._targetInput || document.activeElement;
      if (isTextLikeInput(target)) {
        if (oskOpen && oskTargetInput === target) closeOsk(false);
        else openOsk(target);
      }
    });
    document.body.appendChild(oskTriggerBtn);
  }

  function updateTriggerButtonPosition(inputEl) {
    if (isMobileWithoutGamepad()) {
      if (oskTriggerBtn) {
        oskTriggerBtn.classList.remove("visible");
        oskTriggerBtn._targetInput = null;
      }
      return;
    }
    buildOskDom();
    if (!oskTriggerBtn) return;
    if (!isTextLikeInput(inputEl) || oskOpen) {
      oskTriggerBtn.classList.remove("visible");
      oskTriggerBtn._targetInput = null;
      return;
    }
    const rect = inputEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) {
      oskTriggerBtn.classList.remove("visible");
      return;
    }
    oskTriggerBtn._targetInput = inputEl;
    const btnW = 66;
    const btnH = 26;
    let left = rect.right - btnW - 4;
    let top = rect.top - btnH - 4;
    if (top < 6) top = rect.bottom + 4;
    if (left < 6) left = 6;
    if (left + btnW > window.innerWidth - 6) left = window.innerWidth - btnW - 6;

    oskTriggerBtn.style.left = `${Math.round(left)}px`;
    oskTriggerBtn.style.top = `${Math.round(top)}px`;
    oskTriggerBtn.classList.add("visible");
  }

  function getActiveRowsMatrix() {
    let charRows;
    if (oskMode === "symbols") charRows = OSK_MODES.symbols;
    else if (oskMode === "accents") charRows = oskShiftState > 0 ? OSK_MODES.accentsUpper : OSK_MODES.accentsLower;
    else if (oskMode === "extra") charRows = OSK_MODES.extra;
    else charRows = oskShiftState > 0 ? OSK_MODES.upper : OSK_MODES.lower;

    const punctChar = oskTargetInput && (oskTargetInput.type || "").toLowerCase() === "email" ? "@" : ".";

    // 4 wiersze znaków (10 kolumn każdy)
    const rows = charRows.map((r) =>
      r.map((ch) => ({ label: ch, value: ch, action: "char", span: 1 }))
    );

    // Wiersz 5 (akcje 1:1 jak na zrzucie PS4)
    rows.push([
      {
        label: oskShiftState === 2 ? "⇪" : "⇧",
        badge: "L2",
        action: "shift",
        span: 1,
        active: oskShiftState > 0 && (oskMode === "upper" || oskMode === "lower" || oskMode === "accents"),
        cls: "osk-fn"
      },
      {
        label: "@#:",
        badge: "L2+△",
        action: "symbols",
        span: 1,
        active: oskMode === "symbols",
        cls: "osk-fn osk-sm"
      },
      {
        label: oskShiftState > 0 ? "Ą" : "à",
        badge: "L3",
        action: "accents",
        span: 1,
        active: oskMode === "accents",
        cls: "osk-fn"
      },
      {
        label: "Space",
        badge: "△",
        badgeCls: "osk-b-tri",
        action: "space",
        span: 4,
        cls: "osk-fn osk-space"
      },
      {
        label: punctChar,
        value: punctChar,
        action: "char",
        span: 1,
        cls: "osk-fn"
      },
      {
        label: "⌫",
        badge: "□",
        badgeCls: "osk-b-sq",
        action: "backspace",
        span: 2,
        cls: "osk-fn osk-back"
      }
    ]);

    // Wiersz 6 (sterowanie kursorem, trybem i niebieski Done 1:1 jak na zrzucie PS4)
    rows.push([
      { label: "▼", action: "nudgeDown", span: 1, cls: "osk-fn" },
      { label: "▲", action: "nudgeUp", span: 1, cls: "osk-fn" },
      { label: "◀", badge: "L1", action: "caretLeft", span: 1, cls: "osk-fn" },
      { label: "▶", badge: "R1", action: "caretRight", span: 1, cls: "osk-fn" },
      {
        label: "⌨",
        action: "cycleLayout",
        span: 1,
        active: oskMode === "lower" || oskMode === "upper",
        cls: "osk-fn osk-kbd-ico"
      },
      {
        label: "•••",
        action: "extra",
        span: 1,
        active: oskMode === "extra",
        cls: "osk-fn"
      },
      {
        label: "CLR",
        badge: "R3",
        action: "clear",
        span: 1,
        cls: "osk-fn osk-sm"
      },
      { label: "↵", action: "enter", span: 1, cls: "osk-fn" },
      {
        label: "Done",
        badge: "R2",
        action: "done",
        span: 2,
        cls: "osk-done"
      }
    ]);

    return rows;
  }

  function renderOskPreview() {
    if (!oskPreviewTextEl || !oskTargetInput) return;
    const raw = oskBuffer;
    const isPass = (oskTargetInput.type || "").toLowerCase() === "password";
    const display = isPass ? "•".repeat(raw.length) : raw;
    const pos = Math.max(0, Math.min(display.length, oskCaret));

    const left = display.slice(0, pos);
    const right = display.slice(pos);
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    if (!display) {
      const ph = oskTargetInput.placeholder || "Wpisz tekst...";
      oskPreviewTextEl.innerHTML = `<span class="ps4-osk-caret"></span><span class="ps4-osk-ph">${esc(ph)}</span>`;
    } else {
      oskPreviewTextEl.innerHTML = `<span>${esc(left)}</span><span class="ps4-osk-caret"></span><span>${esc(right)}</span>`;
    }
  }

  function positionOskUnderTarget() {
    if (!oskEl || !oskTargetInput) return;
    const rect = oskTargetInput.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const oskW = Math.min(640, vw - 16);
    oskEl.style.width = `${oskW}px`;

    const oskH = oskEl.offsetHeight || 312;

    // Domyślnie pojawia się bezpośrednio POD polem tekstowym
    let top = rect.bottom + 10 + oskUserOffsetY;
    let left = rect.left + rect.width / 2 - oskW / 2;

    // Jeśli pole jest na samym dole ekranu i nie mieści się pod spodem — przerzuć nad pole
    if (top + oskH > vh - 10) {
      const aboveTop = rect.top - oskH - 10 + oskUserOffsetY;
      if (aboveTop >= 10) {
        top = aboveTop;
      } else {
        top = Math.max(10, vh - oskH - 10);
      }
    }
    if (top < 10) top = 10;

    if (left < 8) left = 8;
    if (left + oskW > vw - 8) left = vw - oskW - 8;

    oskEl.style.left = `${Math.round(left)}px`;
    oskEl.style.top = `${Math.round(top)}px`;
  }

  function renderOskKeys() {
    if (!oskGridEl) return;
    const rows = getActiveRowsMatrix();
    if (oskRow >= rows.length) oskRow = rows.length - 1;
    if (oskRow < 0) oskRow = 0;
    if (oskCol >= rows[oskRow].length) oskCol = rows[oskRow].length - 1;
    if (oskCol < 0) oskCol = 0;

    let html = "";
    rows.forEach((row, rIdx) => {
      row.forEach((key, cIdx) => {
        const isFocused = rIdx === oskRow && cIdx === oskCol;
        const classes = ["ps4-osk-key"];
        if (key.cls) classes.push(key.cls);
        if (key.active) classes.push("is-mode-active");
        if (isFocused) classes.push("is-focused");

        const badgeHtml = key.badge
          ? `<span class="ps4-osk-badge ${key.badgeCls || ""}">${key.badge}</span>`
          : "";

        html += `
          <button
            type="button"
            class="${classes.join(" ")}"
            style="grid-column: span ${key.span || 1};"
            data-osk-r="${rIdx}"
            data-osk-c="${cIdx}"
          >
            ${badgeHtml}
            <span class="ps4-osk-key-lbl">${key.label.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>
          </button>
        `;
      });
    });

    oskGridEl.innerHTML = html;

    oskGridEl.querySelectorAll(".ps4-osk-key").forEach((btn) => {
      const r = Number(btn.getAttribute("data-osk-r"));
      const c = Number(btn.getAttribute("data-osk-c"));
      btn.addEventListener("mouseenter", () => {
        if (oskRow !== r || oskCol !== c) {
          oskRow = r;
          oskCol = c;
          playOskSound("move");
          syncOskFocusClasses();
        }
      });
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        oskRow = r;
        oskCol = c;
        syncOskFocusClasses();
        pressFocusedOskKey();
      });
    });

    renderOskPreview();
  }

  function syncOskFocusClasses() {
    if (!oskGridEl) return;
    oskGridEl.querySelectorAll(".ps4-osk-key").forEach((btn) => {
      const r = Number(btn.getAttribute("data-osk-r"));
      const c = Number(btn.getAttribute("data-osk-c"));
      btn.classList.toggle("is-focused", r === oskRow && c === oskCol);
    });
  }

  function getVisualColCenter(row, colIndex) {
    let x = 0;
    for (let i = 0; i < colIndex && i < row.length; i++) {
      x += row[i].span || 1;
    }
    const span = row[colIndex]?.span || 1;
    return x + span / 2;
  }

  function findColNearestVisualX(row, targetX) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < row.length; i++) {
      const cx = getVisualColCenter(row, i);
      const d = Math.abs(cx - targetX);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function moveOskCursor(dr, dc) {
    const rows = getActiveRowsMatrix();
    if (dr !== 0) {
      const curX = getVisualColCenter(rows[oskRow], oskCol);
      oskRow = (oskRow + dr + rows.length) % rows.length;
      oskCol = findColNearestVisualX(rows[oskRow], curX);
    } else if (dc !== 0) {
      const len = rows[oskRow].length;
      oskCol = (oskCol + dc + len) % len;
    }
    playOskSound("move");
    syncOskFocusClasses();
  }

  function applyInputValue(nextVal, nextCaret) {
    if (!oskTargetInput) return;
    const isNum = (oskTargetInput.type || "").toLowerCase() === "number";
    if (isNum) {
      let cleaned = String(nextVal).replace(/,/g, ".").replace(/[^0-9.\-]/g, "");
      const neg = cleaned.startsWith("-") ? "-" : "";
      cleaned = cleaned.replace(/-/g, "");
      const parts = cleaned.split(".");
      nextVal = neg + parts[0] + (parts.length > 1 ? "." + parts.slice(1).join("") : "");
    }

    oskBuffer = String(nextVal);
    oskCaret = Math.max(0, Math.min(oskBuffer.length, nextCaret));

    if (isNum) {
      if (oskBuffer === "" || /^-?\d+(\.\d+)?$/.test(oskBuffer)) {
        oskTargetInput.value = oskBuffer;
        oskTargetInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      oskTargetInput.value = oskBuffer;
      if (supportsSelectionRange(oskTargetInput)) {
        try {
          oskTargetInput.setSelectionRange(oskCaret, oskCaret);
        } catch (_) {}
      }
      oskTargetInput.dispatchEvent(new Event("input", { bubbles: true }));
    }

    renderOskPreview();
  }

  function insertTextAtCaret(text) {
    if (!oskTargetInput) return;
    const cur = oskBuffer;
    const pos = Math.max(0, Math.min(cur.length, oskCaret));
    const next = cur.slice(0, pos) + text + cur.slice(pos);
    applyInputValue(next, pos + text.length);

    // Jednorazowy Shift po wpisaniu 1 litery wraca na małe (CapsLock = 2 zostaje)
    if (oskShiftState === 1 && (oskMode === "upper" || oskMode === "accents") && /[A-ZĄĆĘŁŃÓŚŹŻ]/.test(text)) {
      oskShiftState = 0;
      if (oskMode === "upper") oskMode = "lower";
      renderOskKeys();
    }
  }

  function backspaceAtCaret() {
    if (!oskTargetInput) return;
    const cur = oskBuffer;
    const pos = Math.max(0, Math.min(cur.length, oskCaret));
    if (pos <= 0) {
      playOskSound("backspace");
      return;
    }
    const next = cur.slice(0, pos - 1) + cur.slice(pos);
    applyInputValue(next, pos - 1);
    playOskSound("backspace");
  }

  function toggleShiftMode() {
    if (oskMode === "symbols" || oskMode === "extra") {
      oskMode = "upper";
      oskShiftState = 1;
    } else if (oskMode === "accents") {
      oskShiftState = (oskShiftState + 1) % 3;
    } else {
      oskShiftState = (oskShiftState + 1) % 3;
      oskMode = oskShiftState > 0 ? "upper" : "lower";
    }
    playOskSound("mode");
    renderOskKeys();
  }

  function toggleSymbolsMode() {
    oskMode = oskMode === "symbols" ? (oskShiftState > 0 ? "upper" : "lower") : "symbols";
    playOskSound("mode");
    renderOskKeys();
  }

  function toggleAccentsMode() {
    oskMode = oskMode === "accents" ? (oskShiftState > 0 ? "upper" : "lower") : "accents";
    playOskSound("mode");
    renderOskKeys();
  }

  function toggleExtraMode() {
    oskMode = oskMode === "extra" ? (oskShiftState > 0 ? "upper" : "lower") : "extra";
    playOskSound("mode");
    renderOskKeys();
  }

  function cycleLayoutMode() {
    const order = ["lower", "upper", "symbols", "accents"];
    const curIdx = order.indexOf(oskMode);
    oskMode = order[(curIdx + 1) % order.length];
    if (oskMode === "upper") oskShiftState = 2;
    else if (oskMode === "lower") oskShiftState = 0;
    playOskSound("mode");
    renderOskKeys();
  }

  function executeOskKey(key) {
    if (!key) return;
    switch (key.action) {
      case "char":
        playOskSound("click");
        insertTextAtCaret(key.value);
        break;
      case "space":
        playOskSound("click");
        insertTextAtCaret(" ");
        break;
      case "backspace":
        backspaceAtCaret();
        break;
      case "shift":
        toggleShiftMode();
        break;
      case "symbols":
        toggleSymbolsMode();
        break;
      case "accents":
        toggleAccentsMode();
        break;
      case "extra":
        toggleExtraMode();
        break;
      case "cycleLayout":
        cycleLayoutMode();
        break;
      case "caretLeft":
        oskCaret = Math.max(0, oskCaret - 1);
        playOskSound("move");
        renderOskPreview();
        break;
      case "caretRight":
        oskCaret = Math.min(oskBuffer.length, oskCaret + 1);
        playOskSound("move");
        renderOskPreview();
        break;
      case "nudgeDown":
        oskUserOffsetY = Math.min(140, oskUserOffsetY + 28);
        playOskSound("move");
        positionOskUnderTarget();
        break;
      case "nudgeUp":
        oskUserOffsetY = Math.max(-140, oskUserOffsetY - 28);
        playOskSound("move");
        positionOskUnderTarget();
        break;
      case "clear":
        playOskSound("backspace");
        applyInputValue("", 0);
        break;
      case "enter": {
        const target = oskTargetInput;
        playOskSound("done");
        closeOsk(true);
        if (target) {
          target.dispatchEvent(new Event("change", { bubbles: true }));
          if (target.id === "disc-key-input") {
            document.getElementById("disc-activate-btn")?.click();
          } else if (target.form) {
            if (typeof target.form.requestSubmit === "function") target.form.requestSubmit();
            else target.form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
          }
        }
        break;
      }
      case "done":
        playOskSound("done");
        closeOsk(true);
        break;
    }
  }

  function pulseOskKeyAt(r, c) {
    oskRow = r;
    oskCol = c;
    syncOskFocusClasses();
    const btn = oskGridEl?.querySelector(`.ps4-osk-key[data-osk-r="${r}"][data-osk-c="${c}"]`);
    if (btn) {
      btn.classList.remove("is-pressed");
      void btn.offsetWidth;
      btn.classList.add("is-pressed");
      clearTimeout(btn._pressTimer);
      btn._pressTimer = setTimeout(() => btn.classList.remove("is-pressed"), 135);
    }
  }

  function findOskKeyByAction(actionName) {
    const rows = getActiveRowsMatrix();
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        if (rows[r][c]?.action === actionName) return { r, c };
      }
    }
    return null;
  }

  function findCharInCurrentMatrix(ch) {
    const rows = getActiveRowsMatrix();
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const k = rows[r][c];
        if (k?.action === "char" && k.value === ch) return { r, c };
      }
    }
    return null;
  }

  function matrixHasChar(charRows, ch) {
    for (let r = 0; r < charRows.length; r++) {
      if (charRows[r].includes(ch)) return true;
    }
    return false;
  }

  function focusAndPulseCharOnOsk(ch) {
    let hit = findCharInCurrentMatrix(ch);
    if (!hit) {
      if (matrixHasChar(OSK_MODES.lower, ch)) {
        oskMode = "lower";
        oskShiftState = 0;
        renderOskKeys();
      } else if (matrixHasChar(OSK_MODES.upper, ch)) {
        oskMode = "upper";
        oskShiftState = 1;
        renderOskKeys();
      } else if (matrixHasChar(OSK_MODES.accentsLower, ch)) {
        oskMode = "accents";
        oskShiftState = 0;
        renderOskKeys();
      } else if (matrixHasChar(OSK_MODES.accentsUpper, ch)) {
        oskMode = "accents";
        oskShiftState = 1;
        renderOskKeys();
      } else if (matrixHasChar(OSK_MODES.symbols, ch)) {
        oskMode = "symbols";
        renderOskKeys();
      }
      hit = findCharInCurrentMatrix(ch);
    }
    if (hit) pulseOskKeyAt(hit.r, hit.c);
  }

  function insertPhysicalTextAtCaret(text) {
    if (!oskTargetInput || !text) return;
    const cur = oskBuffer;
    const pos = Math.max(0, Math.min(cur.length, oskCaret));
    const next = cur.slice(0, pos) + text + cur.slice(pos);
    applyInputValue(next, pos + text.length);
  }

  function deleteForwardAtCaret() {
    if (!oskTargetInput) return;
    const cur = oskBuffer;
    const pos = Math.max(0, Math.min(cur.length, oskCaret));
    if (pos >= cur.length) {
      playOskSound("backspace");
      return;
    }
    const next = cur.slice(0, pos) + cur.slice(pos + 1);
    applyInputValue(next, pos);
    playOskSound("backspace");
  }

  function pressFocusedOskKey() {
    const rows = getActiveRowsMatrix();
    const key = rows[oskRow]?.[oskCol];
    if (!key) return;
    pulseOskKeyAt(oskRow, oskCol);
    executeOskKey(key);
  }

  let oskOpenCooldownUntil = 0;
  let oskCloseCooldownUntil = 0;

  function openOsk(inputEl) {
    if (!isTextLikeInput(inputEl) || isMobileWithoutGamepad()) return false;
    buildOskDom();

    oskTargetInput = inputEl;
    oskTargetInput.classList.add("ps4-osk-target-active");
    oskUserOffsetY = 0;

    // Oznacz przyciski pada jako już wciśnięte — dzięki temu trzymane ✕ przy otwieraniu
    // NIE kliknie od razu podświetlonego znaku, dopóki użytkownik nie puści i nie wciśnie ponownie
    oskPrevPadButtons = {
      cross: true,
      circle: true,
      square: true,
      triangle: true,
      triCombo: true,
      l1: true,
      r1: true,
      l2: true,
      r2: true,
      l3: true,
      r3: true
    };
    const now = performance.now();
    oskOpenCooldownUntil = now + 180;
    oskLastPadRepeat = now + 140;

    // Ustaw pozycję kursora na końcu obecnej wartości
    const val = String(inputEl.value ?? "");
    oskBuffer = val;
    oskCaret = val.length;

    // Dla pól liczbowych startuj na wierszu cyfr; dla pustych tekstowych startuj z Shift
    const inputType = (inputEl.type || "text").toLowerCase();
    if (inputType === "number") {
      oskMode = "lower";
      oskShiftState = 0;
      oskRow = 0;
      oskCol = 0;
    } else if (inputType === "email" || inputType === "password") {
      oskMode = "lower";
      oskShiftState = 0;
      oskRow = 1;
      oskCol = 0;
    } else {
      oskMode = val.length === 0 ? "upper" : "lower";
      oskShiftState = val.length === 0 ? 1 : 0;
      oskRow = 1;
      oskCol = 0;
    }

    // Zdejmij natywny focus z inputa, aby klawiatura systemowa nie zasłaniała OSK
    try { inputEl.blur(); } catch (_) {}

    oskOpen = true;
    oskTriggerBtn?.classList.remove("visible");
    document.body.classList.add("ps4-osk-open");

    renderOskKeys();
    oskEl.classList.add("open");
    positionOskUnderTarget();
    playOskSound("open");

    requestAnimationFrame(positionOskUnderTarget);
    return true;
  }

  function closeOsk(confirmed = false) {
    if (!oskOpen) return;
    const prevTarget = oskTargetInput;
    const now = performance.now();
    oskOpen = false;
    oskSuppressAutoOpenUntil = now + 280;
    oskCloseCooldownUntil = now + 260;

    if (oskEl) oskEl.classList.remove("open");
    document.body.classList.remove("ps4-osk-open");

    if (prevTarget) {
      prevTarget.classList.remove("ps4-osk-target-active");
      if (confirmed) {
        prevTarget.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    if (!confirmed) {
      playOskSound("close");
    }

    oskTargetInput = null;
    if (prevTarget && window.ZSA_SPATIAL_NAV) {
      window.ZSA_SPATIAL_NAV.focusElement(prevTarget);
    }
  }

  function pollGamepadForOsk(pad, now) {
    if (!oskOpen || !pad) return false;

    const btn = (idx) => Boolean(pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.35);
    const edge = (name, pressed) => {
      const was = Boolean(oskPrevPadButtons[name]);
      oskPrevPadButtons[name] = pressed;
      return pressed && !was;
    };

    const axX = pad.axes[0] || 0;
    const axY = pad.axes[1] || 0;
    const up = btn(12) || axY < -0.55;
    const down = btn(13) || axY > 0.55;
    const left = btn(14) || axX < -0.55;
    const right = btn(15) || axX > 0.55;

    const cross = btn(0);
    const circle = btn(1);
    const square = btn(2);
    const triangle = btn(3);
    const l1 = btn(4);
    const r1 = btn(5);
    const l2 = btn(6);
    const r2 = btn(7);
    const l3 = btn(10);
    const r3 = btn(11);

    // Podczas pierwszych 180 ms od otwarcia aktualizuj wyłącznie stan puszczenia przycisków (zero kliknięć)
    if (now < oskOpenCooldownUntil) {
      oskPrevPadButtons.cross = cross;
      oskPrevPadButtons.circle = circle;
      oskPrevPadButtons.square = square;
      oskPrevPadButtons.triangle = triangle;
      oskPrevPadButtons.triCombo = l2 && triangle;
      oskPrevPadButtons.l1 = l1;
      oskPrevPadButtons.r1 = r1;
      oskPrevPadButtons.l2 = l2;
      oskPrevPadButtons.r2 = r2;
      oskPrevPadButtons.l3 = l3;
      oskPrevPadButtons.r3 = r3;
      return true;
    }

    // Kombinacja L2 + △ -> Tryb symboli @#:
    if (l2 && edge("triCombo", triangle)) {
      oskPrevPadButtons.l2 = true;
      toggleSymbolsMode();
      return true;
    }
    if (!l2) oskPrevPadButtons.triCombo = false;

    if (edge("circle", circle)) { closeOsk(false); return true; }
    if (edge("r2", r2)) { playOskSound("done"); closeOsk(true); return true; }
    if (edge("cross", cross)) { pressFocusedOskKey(); return true; }
    if (edge("square", square)) { backspaceAtCaret(); return true; }
    if (!l2 && edge("triangle", triangle)) { playOskSound("click"); insertTextAtCaret(" "); return true; }
    if (edge("l2", l2)) { toggleShiftMode(); return true; }
    if (edge("l3", l3)) { toggleAccentsMode(); return true; }
    if (edge("r3", r3)) { playOskSound("backspace"); applyInputValue("", 0); return true; }
    if (edge("l1", l1)) { oskCaret = Math.max(0, oskCaret - 1); playOskSound("move"); renderOskPreview(); return true; }
    if (edge("r1", r1)) { oskCaret = Math.min(oskBuffer.length, oskCaret + 1); playOskSound("move"); renderOskPreview(); return true; }

    // Ruch po klawiszach D-Padem / lewą gałką (płynne powtarzanie co 145 ms)
    if ((up || down || left || right) && now - oskLastPadRepeat >= 145) {
      oskLastPadRepeat = now;
      if (up) moveOskCursor(-1, 0);
      else if (down) moveOskCursor(1, 0);
      else if (left) moveOskCursor(0, -1);
      else if (right) moveOskCursor(0, 1);
    }

    return true;
  }

  /* ==========================================================================
     3. SELEKTOR <SELECT> W STYLU PS4 (ŻEBY DROPDOWNY DZIAŁAŁY NA PADZIE / WASD)
     ========================================================================== */
  let selectPopEl = null;
  let selectTargetEl = null;
  let selectIdx = 0;

  function ensureSelectPopover() {
    if (selectPopEl) return;
    selectPopEl = document.createElement("div");
    selectPopEl.id = "ps4-select-popover";
    selectPopEl.className = "ps4-select-popover";
    document.body.appendChild(selectPopEl);
    selectPopEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  function isSelectOpen() {
    return Boolean(selectTargetEl && selectPopEl && selectPopEl.classList.contains("open"));
  }

  function renderSelectOptions() {
    if (!selectPopEl || !selectTargetEl) return;
    const opts = Array.from(selectTargetEl.options || []);
    selectPopEl.innerHTML = opts
      .map(
        (opt, i) => `
        <button type="button" class="ps4-select-opt ${i === selectIdx ? "is-focused" : ""} ${opt.selected ? "is-selected" : ""}" data-sidx="${i}">
          <span>${opt.textContent}</span>
          ${opt.selected ? `<span class="ps4-sel-check">✓</span>` : ""}
        </button>
      `
      )
      .join("");

    selectPopEl.querySelectorAll(".ps4-select-opt").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-sidx"));
      btn.addEventListener("mouseenter", () => {
        if (selectIdx !== idx) {
          selectIdx = idx;
          playSystemNavSfx("move");
          syncSelectHighlight();
        }
      });
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        selectIdx = idx;
        confirmSelectOption();
      });
    });

    syncSelectHighlight();
  }

  function syncSelectHighlight() {
    if (!selectPopEl) return;
    selectPopEl.querySelectorAll(".ps4-select-opt").forEach((btn) => {
      const active = Number(btn.getAttribute("data-sidx")) === selectIdx;
      btn.classList.toggle("is-focused", active);
      if (active) btn.scrollIntoView({ block: "nearest" });
    });
  }

  function openSelectPopover(selEl) {
    if (!selEl || selEl.tagName !== "SELECT" || selEl.disabled) return false;
    ensureSelectPopover();
    selectTargetEl = selEl;
    selectIdx = Math.max(0, selEl.selectedIndex);
    try { selEl.blur(); } catch (_) {}

    renderSelectOptions();
    const r = selEl.getBoundingClientRect();
    const popW = Math.max(r.width, 240);
    selectPopEl.style.width = `${Math.min(popW, window.innerWidth - 20)}px`;
    selectPopEl.classList.add("open");

    const popH = Math.min(280, selectPopEl.scrollHeight + 10);
    let top = r.bottom + 6;
    if (top + popH > window.innerHeight - 10) top = Math.max(10, r.top - popH - 6);
    let left = r.left;
    if (left + popW > window.innerWidth - 10) left = Math.max(10, window.innerWidth - popW - 10);

    selectPopEl.style.left = `${Math.round(left)}px`;
    selectPopEl.style.top = `${Math.round(top)}px`;
    playSystemNavSfx("select");
    return true;
  }

  function closeSelectPopover(silent = false) {
    if (!isSelectOpen()) return;
    const prev = selectTargetEl;
    selectPopEl.classList.remove("open");
    selectTargetEl = null;
    if (!silent) playSystemNavSfx("back");
    if (prev && window.ZSA_SPATIAL_NAV) {
      window.ZSA_SPATIAL_NAV.focusElement(prev);
    }
  }

  function confirmSelectOption() {
    if (!isSelectOpen()) return;
    const sel = selectTargetEl;
    if (sel.options[selectIdx]) {
      sel.selectedIndex = selectIdx;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    playSystemNavSfx("select");
    closeSelectPopover(true);
  }

  function moveSelectOption(delta) {
    if (!isSelectOpen()) return;
    const len = selectTargetEl.options.length;
    if (len <= 0) return;
    selectIdx = (selectIdx + delta + len) % len;
    playSystemNavSfx("move");
    syncSelectHighlight();
  }

  /* ==========================================================================
     4. UNIWERSALNY SILNIK NAWIGACJI PRZESTRZENNEJ 2D (LIBRUS, KALKULATOR,
        USTAWIENIA, GOLDHEN, TERMINARZ, MODAL PŁYTY)
     ========================================================================== */
  const FOCUSABLE_SELECTOR = [
    "button:not([disabled])",
    "a[href]",
    "input:not([type='hidden']):not([type='checkbox']):not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "label.set-row:not(.is-disabled)",
    "label.gh-toggle-row",
    ".cal-day-cell[data-iso]",
    ".cal-day-cell[data-gh-iso]",
    "tr.calc-att-pick-row",
    ".lib-server-pill"
  ].join(", ");

  let currentFocusEl = null;
  let currentContainerId = null;

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.pointerEvents === "none") return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return false;
    // Sprawdź czy przodek nie jest ukryty
    let p = el.parentElement;
    while (p && p !== document.body) {
      const ps = window.getComputedStyle(p);
      if (ps.display === "none" || ps.visibility === "hidden") return false;
      p = p.parentElement;
    }
    return true;
  }

  function getActiveSpatialContainer() {
    const discModal = document.getElementById("ps4-disc-modal");
    if (discModal && discModal.classList.contains("open")) {
      return { root: discModal, includeStartBtn: false, id: "ps4-disc-modal" };
    }

    const viewIds = [
      "zsa-librus-view",
      "zsa-calculator-view",
      "zsa-settings-view",
      "zsa-goldhen-view",
      "zsa-calendar-view",
      "zsa-buses-view",
      "zsa-it-tools-view",
      "zsa-exit-view"
    ];

    for (const id of viewIds) {
      const el = document.getElementById(id);
      if (el && window.getComputedStyle(el).display !== "none") {
        return { root: el, includeStartBtn: true, id };
      }
    }
    return null;
  }

  function getFocusableList(ctx) {
    if (!ctx || !ctx.root) return [];
    const list = [];
    if (ctx.includeStartBtn) {
      const startBtn = document.getElementById("sub-start-btn");
      if (isElementVisible(startBtn)) list.push(startBtn);
    }

    ctx.root.querySelectorAll(FOCUSABLE_SELECTOR).forEach((el) => {
      if (!isElementVisible(el)) return;
      // Nie duplikuj inputa wewnątrz label.set-row / label.gh-toggle-row
      if (el.tagName === "INPUT" && el.closest("label.set-row, label.gh-toggle-row")) return;
      list.push(el);
    });
    return list;
  }

  function getScrollableAncestor(el, boundary) {
    let cur = el ? el.parentElement : null;
    while (cur && cur !== document.body) {
      const st = window.getComputedStyle(cur);
      if ((st.overflowY === "auto" || st.overflowY === "scroll") && cur.scrollHeight > cur.clientHeight + 8) {
        return cur;
      }
      if (cur === boundary) break;
      cur = cur.parentElement;
    }
    // Fallback: znajdź główny scrollowalny panel wewnątrz widoku
    if (boundary) {
      const candidate = boundary.querySelector(
        ".authors-scroll-wrap, .set-scroll-pane, .calc-scroll-pane, .lib-pane-scroll, .lib-att-inspector, .cal-exams-view, .cal-details-panel, .bus-scroll-pane"
      );
      if (candidate && isElementVisible(candidate) && candidate.scrollHeight > candidate.clientHeight + 8) {
        return candidate;
      }
    }
    return null;
  }

  function getElementFingerprint(el) {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const attrs = [
      "id", "data-set-cat", "data-theme-id", "data-set-toggle", "data-set-lang",
      "data-lib-tab", "data-grade-subj", "data-abs-id", "data-topic-subj", "data-stat-filter",
      "data-calc-tab", "data-qgrade", "data-qweight", "data-gweight", "data-goal",
      "data-beh-inc", "data-beh-dec", "data-att-lesson",
      "data-iso", "data-gh-iso", "data-bus-tab", "data-bus-line", "data-bus-pick-line", "data-tcode", "data-cat", "data-action"
    ];
    for (const a of attrs) {
      const v = el.getAttribute(a);
      if (v) return { attr: a, val: v, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
    }
    return { attr: null, val: null, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
  }

  function clearFocusVisuals() {
    document.querySelectorAll(".zsa-spatial-focused").forEach((el) => {
      el.classList.remove("zsa-spatial-focused", "pad-focused");
    });
    const startBtn = document.getElementById("sub-start-btn");
    if (startBtn && currentFocusEl === startBtn) {
      startBtn.classList.remove("focused");
    }
    currentFocusEl = null;
  }

  function applyFocusVisual(el) {
    const ctx = getActiveSpatialContainer();
    document.querySelectorAll(".zsa-spatial-focused").forEach((old) => {
      old.classList.remove("zsa-spatial-focused", "pad-focused");
    });
    const startBtn = document.getElementById("sub-start-btn");
    if (startBtn && ctx && ctx.includeStartBtn) {
      startBtn.classList.toggle("focused", el === startBtn);
    }

    currentFocusEl = el || null;
    if (!el) return;

    if (el !== startBtn) {
      el.classList.add("zsa-spatial-focused", "pad-focused");
      try {
        el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      } catch (_) {}
    }

    if (el.classList.contains("cal-day-cell") && el.hasAttribute("data-iso")) {
      const iso = el.getAttribute("data-iso");
      if (typeof renderCalendarDetails === "function" && iso) {
        renderCalendarDetails(iso);
      }
    }

    if (isTextLikeInput(el) && !oskOpen) {
      updateTriggerButtonPosition(el);
    } else if (!oskOpen && oskTriggerBtn) {
      oskTriggerBtn.classList.remove("visible");
    }
  }

  function ensureValidFocus(preferFirstInside = true) {
    const ctx = getActiveSpatialContainer();
    if (!ctx) {
      clearFocusVisuals();
      currentContainerId = null;
      return null;
    }

    const list = getFocusableList(ctx);
    if (list.length === 0) return null;

    if (currentContainerId !== ctx.id) {
      currentContainerId = ctx.id;
      currentFocusEl = null;
    }

    if (currentFocusEl && isElementVisible(currentFocusEl) && list.includes(currentFocusEl)) {
      applyFocusVisual(currentFocusEl);
      return currentFocusEl;
    }

    // Wybierz pierwszy sensowny element wewnątrz widoku (nie #sub-start-btn, chyba że nie ma innego)
    const startBtn = document.getElementById("sub-start-btn");
    let chosen = null;
    if (preferFirstInside) {
      chosen =
        list.find((el) => el !== startBtn && (el.classList.contains("active") || el.classList.contains("selected"))) ||
        list.find((el) => el !== startBtn) ||
        list[0];
    } else {
      chosen = list[0];
    }
    applyFocusVisual(chosen);
    return chosen;
  }

  function restoreFocusFromFingerprint(fp) {
    const ctx = getActiveSpatialContainer();
    if (!ctx || !fp) return;
    const list = getFocusableList(ctx);
    if (list.length === 0) return;

    if (fp.attr && fp.val) {
      const exact = list.find((el) => el.getAttribute(fp.attr) === fp.val);
      if (exact) {
        applyFocusVisual(exact);
        return;
      }
    }

    // Fallback: najbliższy geometrycznie element
    let best = list[0];
    let bestDist = Infinity;
    list.forEach((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const d = Math.hypot(cx - fp.cx, cy - fp.cy);
      if (d < bestDist) {
        bestDist = d;
        best = el;
      }
    });
    applyFocusVisual(best);
  }

  function findNextSpatialTarget(curEl, dir, list) {
    const cr = curEl.getBoundingClientRect();
    const curCx = cr.left + cr.width / 2;
    const curCy = cr.top + cr.height / 2;

    let bestEl = null;
    let bestScore = Infinity;

    for (const cand of list) {
      if (cand === curEl) continue;
      const r = cand.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;

      let primary = 0;
      let secondary = 0;
      let overlap = false;

      if (dir === "left") {
        primary = curCx - cx;
        if (r.right > cr.left + 8 && primary < 14) continue;
        if (primary <= 6) continue;
        secondary = Math.abs(cy - curCy);
        overlap = Math.min(cr.bottom, r.bottom) - Math.max(cr.top, r.top) > 4;
      } else if (dir === "right") {
        primary = cx - curCx;
        if (r.left < cr.right - 8 && primary < 14) continue;
        if (primary <= 6) continue;
        secondary = Math.abs(cy - curCy);
        overlap = Math.min(cr.bottom, r.bottom) - Math.max(cr.top, r.top) > 4;
      } else if (dir === "up") {
        primary = curCy - cy;
        if (r.bottom > cr.top + 8 && primary < 12) continue;
        if (primary <= 6) continue;
        secondary = Math.abs(cx - curCx);
        overlap = Math.min(cr.right, r.right) - Math.max(cr.left, r.left) > 4;
      } else if (dir === "down") {
        primary = cy - curCy;
        if (r.top < cr.bottom - 8 && primary < 12) continue;
        if (primary <= 6) continue;
        secondary = Math.abs(cx - curCx);
        overlap = Math.min(cr.right, r.right) - Math.max(cr.left, r.left) > 4;
      }

      // Silny priorytet dla elementów wyrównanych w tej samej kolumnie/wierszu
      const weightSecondary = overlap ? 0.55 : 2.35;
      const score = primary + secondary * weightSecondary;
      if (score < bestScore) {
        bestScore = score;
        bestEl = cand;
      }
    }

    return bestEl;
  }

  function handleSpatialMove(dir) {
    const ctx = getActiveSpatialContainer();
    if (!ctx) return "UNHANDLED";

    const cur = ensureValidFocus(true);
    if (!cur) return "EXIT_UP";

    // Specjalna obsługa suwaków głośności <input type="range">
    if (cur.tagName === "INPUT" && (cur.type || "").toLowerCase() === "range" && (dir === "left" || dir === "right")) {
      const min = Number(cur.min || 0);
      const max = Number(cur.max || 100);
      const step = Number(cur.step || 5);
      const val = Number(cur.value || 0);
      if (dir === "right" && val < max) {
        cur.value = String(Math.min(max, val + step));
        cur.dispatchEvent(new Event("input", { bubbles: true }));
        playSystemNavSfx("move");
        return "HANDLED";
      }
      if (dir === "left" && val > min) {
        cur.value = String(Math.max(min, val - step));
        cur.dispatchEvent(new Event("input", { bubbles: true }));
        playSystemNavSfx("move");
        return "HANDLED";
      }
      // Jeśli już jesteśmy na min i wciskamy w lewo -> przejdź normalnie w lewo do kategorii!
    }

    const list = getFocusableList(ctx);
    const next = findNextSpatialTarget(cur, dir, list);

    if (next) {
      applyFocusVisual(next);
      playSystemNavSfx("move");
      return "HANDLED";
    }

    // Jeśli nie ma kolejnego elementu w górę/w dół — przewiń kontener (np. długie listy)
    if (dir === "down" || dir === "up") {
      const scroller = getScrollableAncestor(cur, ctx.root);
      if (scroller) {
        if (dir === "down" && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 8) {
          scroller.scrollBy({ top: 165, behavior: "smooth" });
          playSystemNavSfx("move");
          return "HANDLED";
        }
        if (dir === "up" && scroller.scrollTop > 8) {
          scroller.scrollBy({ top: -165, behavior: "smooth" });
          playSystemNavSfx("move");
          return "HANDLED";
        }
      }
    }

    // Na samej górze widoku: wciśnięcie W / Strzałki w górę / D-Pad Up płynnie wychodzi z aplikacji!
    if (dir === "up" && ctx.id !== "ps4-disc-modal") {
      return "EXIT_UP";
    }

    return "HANDLED";
  }

  function handleSpatialActivate(source = "key") {
    const ctx = getActiveSpatialContainer();
    if (!ctx) return false;

    const cur = ensureValidFocus(true);
    if (!cur) return false;

    // 1. Pole tekstowe -> otwórz klawiaturę PS4 (na padzie / mobile) lub focusuj input + pokaż przycisk ⌨ PS4
    if (isTextLikeInput(cur)) {
      const padConnected = document.body.classList.contains("has-gamepad");
      if (source === "gamepad" || source === "tv" || padConnected || isTvRemoteMode()) {
        openOsk(cur);
      } else {
        cur.focus();
        if (!isMobileWithoutGamepad()) {
          updateTriggerButtonPosition(cur);
        }
        playSystemNavSfx("select");
      }
      return true;
    }

    // 2. Lista <select> -> otwórz selektor opcji w stylu PS4
    if (cur.tagName === "SELECT") {
      openSelectPopover(cur);
      return true;
    }

    // 3. Wiersz z przełącznikiem <label class="set-row"> / <label class="gh-toggle-row">
    if (cur.tagName === "LABEL") {
      const cb = cur.querySelector("input[type='checkbox']");
      if (cb && !cb.disabled) {
        const fp = getElementFingerprint(cur);
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
        setTimeout(() => restoreFocusFromFingerprint(fp), 20);
        return true;
      }
    }

    // 4. Normalny przycisk / link / komórka kalendarza / karta motywu
    const fp = getElementFingerprint(cur);
    cur.click();
    setTimeout(() => {
      if (getActiveSpatialContainer()) {
        restoreFocusFromFingerprint(fp);
      }
    }, 35);
    return true;
  }

  /* ==========================================================================
     5. GLOBALNE ZDARZENIA (CAPTURE KEYDOWN DLA OSK / SELECT + RESIZE + MOUSE)
     ========================================================================== */
  window.addEventListener(
    "keydown",
    (e) => {
      // Skrót F2 otwiera/zamyka klawiaturę PS4 (tylko gdy OSK jest dozwolone)
      if (document.body.classList.contains("zsa-access-locked") || document.body.classList.contains("zsa-simplified-mode")) return;
      if (e.key === "F2" && !isMobileWithoutGamepad()) {
        if (oskOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeOsk(false);
          return;
        }
        const cand = isTextLikeInput(document.activeElement)
          ? document.activeElement
          : isTextLikeInput(currentFocusEl)
            ? currentFocusEl
            : null;
        if (cand) {
          e.preventDefault();
          e.stopImmediatePropagation();
          openOsk(cand);
          return;
        }
      }

      // Fizyczna klawiatura pisze normalnie (na PC/Padzie), a na Smart TV pilot steruje strzałkami po OSK
      if (oskOpen) {
        const k = e.key;

        if (isTvRemoteMode()) {
          const kc = e.keyCode || e.which || 0;
          e.preventDefault();
          e.stopImmediatePropagation();
          if (k === "ArrowUp") moveOskCursor(-1, 0);
          else if (k === "ArrowDown") moveOskCursor(1, 0);
          else if (k === "ArrowLeft") moveOskCursor(0, -1);
          else if (k === "ArrowRight") moveOskCursor(0, 1);
          else if (k === "Enter" || k === "Select" || kc === 13 || kc === 23) pressFocusedOskKey();
          else if (k === "Escape" || k === "BrowserBack" || k === "GoBack" || kc === 461 || kc === 10009 || kc === 4) closeOsk(false);
          else if (k === "Backspace" || kc === 403 || k === "ColorF0Red") backspaceAtCaret();
          else if (kc === 404 || k === "ColorF1Green") { playOskSound("done"); closeOsk(true); }
          return;
        }

        if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === "v" || k === "V")) {
          e.stopImmediatePropagation();
          return;
        }

        e.preventDefault();
        e.stopImmediatePropagation();

        if (k === "Escape") { closeOsk(false); return; }

        if (k === "Enter") {
          const hit = findOskKeyByAction("enter") || findOskKeyByAction("done");
          if (hit) pulseOskKeyAt(hit.r, hit.c);
          executeOskKey({ action: "enter" });
          return;
        }

        if (k === "Backspace") {
          if (e.ctrlKey || e.metaKey) {
            const clr = findOskKeyByAction("clear");
            if (clr) pulseOskKeyAt(clr.r, clr.c);
            playOskSound("backspace");
            applyInputValue("", 0);
          } else {
            const bs = findOskKeyByAction("backspace");
            if (bs) pulseOskKeyAt(bs.r, bs.c);
            backspaceAtCaret();
          }
          return;
        }

        if (k === "Delete") {
          const bs = findOskKeyByAction("backspace");
          if (bs) pulseOskKeyAt(bs.r, bs.c);
          deleteForwardAtCaret();
          return;
        }

        if (k === "ArrowLeft") {
          const hit = findOskKeyByAction("caretLeft");
          if (hit) pulseOskKeyAt(hit.r, hit.c);
          oskCaret = Math.max(0, oskCaret - 1);
          playOskSound("move");
          renderOskPreview();
          return;
        }

        if (k === "ArrowRight") {
          const hit = findOskKeyByAction("caretRight");
          if (hit) pulseOskKeyAt(hit.r, hit.c);
          oskCaret = Math.min(oskBuffer.length, oskCaret + 1);
          playOskSound("move");
          renderOskPreview();
          return;
        }

        if (k === "Home") { oskCaret = 0; playOskSound("move"); renderOskPreview(); return; }
        if (k === "End") { oskCaret = oskBuffer.length; playOskSound("move"); renderOskPreview(); return; }

        if (k === "CapsLock") {
          const capsOn = typeof e.getModifierState === "function" ? e.getModifierState("CapsLock") : oskShiftState !== 2;
          oskShiftState = capsOn ? 2 : 0;
          if (oskMode === "lower" || oskMode === "upper") oskMode = capsOn ? "upper" : "lower";
          renderOskKeys();
          const sh = findOskKeyByAction("shift");
          if (sh) pulseOskKeyAt(sh.r, sh.c);
          playOskSound("mode");
          return;
        }

        if (k === "Shift") {
          if (oskMode === "lower") {
            oskMode = "upper";
            oskShiftState = 1;
            renderOskKeys();
          }
          const sh = findOskKeyByAction("shift");
          if (sh) pulseOskKeyAt(sh.r, sh.c);
          return;
        }

        if (k.length === 1 && !e.metaKey && (!e.ctrlKey || e.altKey)) {
          if (k === " ") {
            const sp = findOskKeyByAction("space");
            if (sp) pulseOskKeyAt(sp.r, sp.c);
            playOskSound("click");
            insertPhysicalTextAtCaret(" ");
          } else {
            focusAndPulseCharOnOsk(k);
            playOskSound("click");
            insertPhysicalTextAtCaret(k);
          }
          return;
        }

        return;
      }

      // Obsługa klawiatury i pilota Smart TV dla selektora <select> PS4
      if (isSelectOpen()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const k = e.key;
        const kc = e.keyCode || e.which || 0;
        if (k === "ArrowUp" || k === "w" || k === "W") moveSelectOption(-1);
        else if (k === "ArrowDown" || k === "s" || k === "S") moveSelectOption(1);
        else if (k === "Enter" || k === " " || k === "Select" || kc === 23) confirmSelectOption();
        else if (k === "Escape" || k === "Backspace" || k === "BrowserBack" || k === "GoBack" || kc === 461 || kc === 10009 || kc === 4) closeSelectPopover(false);
        return;
      }
    },
    true
  );

  // Pokazuj pływający przycisk ⌨ PS4 przy fokusie dowolnego pola tekstowego (albo otwórz OSK od razu na padzie)
  document.addEventListener("focusin", (e) => {
    if (document.body.classList.contains("zsa-access-locked") || document.body.classList.contains("zsa-simplified-mode")) return;
    const el = e.target;
    if (!isTextLikeInput(el)) {
      if (!oskOpen && oskTriggerBtn) oskTriggerBtn.classList.remove("visible");
      return;
    }
    if (oskOpen) return;

    if (
      document.body.classList.contains("has-gamepad") &&
      performance.now() > oskSuppressAutoOpenUntil
    ) {
      openOsk(el);
      return;
    }

    updateTriggerButtonPosition(el);
  });

  document.addEventListener("focusout", () => {
    setTimeout(() => {
      if (!oskOpen && !isTextLikeInput(document.activeElement) && oskTriggerBtn) {
        if (!isTextLikeInput(currentFocusEl)) {
          oskTriggerBtn.classList.remove("visible");
        }
      }
    }, 120);
  });

  // Kliknięcie poza klawiaturą PS4 / selektorem zamyka je płynnie
  document.addEventListener("pointerdown", (e) => {
    if (oskOpen && oskEl && !oskEl.contains(e.target) && e.target !== oskTargetInput) {
      closeOsk(false);
    }
    if (isSelectOpen() && selectPopEl && !selectPopEl.contains(e.target) && e.target !== selectTargetEl) {
      closeSelectPopover(false);
    }
  });

  // Synchronizacja podświetlenia przy najechaniu myszką w widokach spatial-nav (pomija dotyk na mobile)
  document.addEventListener("pointerover", (e) => {
    if (document.body.classList.contains("zsa-access-locked") || document.body.classList.contains("zsa-simplified-mode")) return;
    if (oskOpen || isSelectOpen() || e.pointerType === "touch" || isMobileWithoutGamepad()) return;
    const ctx = getActiveSpatialContainer();
    if (!ctx) return;
    const target = e.target.closest(FOCUSABLE_SELECTOR);
    if (target && ctx.root.contains(target) && isElementVisible(target)) {
      if (target.tagName === "INPUT" && target.closest("label.set-row, label.gh-toggle-row")) return;
      if (currentFocusEl !== target) {
        applyFocusVisual(target);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (!oskOpen) return;
    if (e.key === "Shift" && oskShiftState === 1) {
      const capsOn = typeof e.getModifierState === "function" && e.getModifierState("CapsLock");
      if (!capsOn && oskMode === "upper") {
        oskMode = "lower";
        oskShiftState = 0;
        renderOskKeys();
      }
    }
  }, true);

  window.addEventListener("paste", (e) => {
    if (!oskOpen || !oskTargetInput) return;
    const pasted = e.clipboardData?.getData("text") || "";
    if (!pasted) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    playOskSound("click");
    insertPhysicalTextAtCaret(pasted);
  }, true);

  window.addEventListener("gamepaddisconnected", () => {
    setTimeout(() => {
      if (isMobileWithoutGamepad()) {
        if (oskOpen) closeOsk(false);
        if (oskTriggerBtn) {
          oskTriggerBtn.classList.remove("visible");
          oskTriggerBtn._targetInput = null;
        }
      }
    }, 60);
  });

  window.addEventListener("resize", () => {
    if (oskOpen) positionOskUnderTarget();
    else if (oskTriggerBtn && oskTriggerBtn._targetInput) {
      updateTriggerButtonPosition(oskTriggerBtn._targetInput);
    }
  });

  window.addEventListener("scroll", () => {
    if (oskOpen) positionOskUnderTarget();
    else if (oskTriggerBtn && oskTriggerBtn.classList.contains("visible") && oskTriggerBtn._targetInput) {
      updateTriggerButtonPosition(oskTriggerBtn._targetInput);
    }
  }, true);

  // Synchronizacja focusu przy kliknięciu myszą (wyłączona dla dotyku na mobile)
  document.addEventListener("pointerdown", (e) => {
    if (oskOpen || isSelectOpen() || e.pointerType === "touch" || isMobileWithoutGamepad()) return;
    const ctx = getActiveSpatialContainer();
    if (!ctx) return;
    const target = e.target.closest(FOCUSABLE_SELECTOR);
    if (target && ctx.root.contains(target) && isElementVisible(target)) {
      if (!(target.tagName === "INPUT" && target.closest("label.set-row, label.gh-toggle-row"))) {
        applyFocusVisual(target);
      }
    }
  }, true);

  /* ==========================================================================
     6. PUBLICZNE API DLA base.js
     ========================================================================== */
  window.ZSA_PS4_OSK = {
    open: openOsk,
    close: closeOsk,
    isOpen: () => oskOpen,
    isRecentlyClosed: () => performance.now() < oskCloseCooldownUntil,
    pollGamepad: pollGamepadForOsk,
    playSound: playOskSound,
    showTriggerFor: updateTriggerButtonPosition
  };

  window.ZSA_PS4_SELECT = {
    open: openSelectPopover,
    close: closeSelectPopover,
    isOpen: isSelectOpen,
    move: moveSelectOption,
    confirm: confirmSelectOption
  };

  window.ZSA_SPATIAL_NAV = {
    isApplicable() {
      return Boolean(getActiveSpatialContainer());
    },
    ensureFocus: ensureValidFocus,
    focusElement(el) {
      if (el && isElementVisible(el)) applyFocusVisual(el);
    },
    clear: clearFocusVisuals,
    move: handleSpatialMove,
    activate: handleSpatialActivate
  };
})();