/* ============================================================================
   ZSA Łomża — Moduł Kiosku TV, Pilnych Komunikatów, Lekcji Skróconych,
   Kodów QR „Zabierz na telefon”, Ochrony RODO oraz WCAG
   Działa na informationtechjaz.github.io/aszlomza (GitHub Pages) oraz w ZSALomza.exe (Electron).
   ============================================================================ */
(function () {
  "use strict";

  const KIOSK_LOCAL_KEY = "zsa_kiosk_state_cache_v1";
  const DEFAULT_IDLE_SEC = 60;

  // Standardowe (45 min) oraz skrócone (30 min) godziny lekcyjne ZSA
  const NORMAL_LESSONS = [
    "8:00-8:45", "8:55-9:40", "9:50-10:35", "10:45-11:30", "11:50-12:35",
    "12:40-13:25", "13:30-14:15", "14:20-15:05", "15:10-15:55", "16:00-16:45"
  ];
  const NORMAL_BREAKS = [
    { nr: 1, time: "8:45 - 8:55", duration: "10 min" },
    { nr: 2, time: "9:40 - 9:50", duration: "10 min" },
    { nr: 3, time: "10:35 - 10:45", duration: "10 min" },
    { nr: 4, time: "11:30 - 11:50", duration: "20 min" },
    { nr: 5, time: "12:35 - 12:40", duration: "5 min" },
    { nr: 6, time: "13:25 - 13:30", duration: "5 min" },
    { nr: 7, time: "14:15 - 14:20", duration: "5 min" },
    { nr: 8, time: "15:05 - 15:10", duration: "5 min" },
    { nr: 9, time: "15:55 - 16:00", duration: "5 min" }
  ];

  const SHORT_LESSONS = [
    "8:00-8:30", "8:35-9:05", "9:10-9:40", "9:45-10:15", "10:25-10:55",
    "11:00-11:30", "11:35-12:05", "12:10-12:40", "12:45-13:15", "13:20-13:50"
  ];
  const SHORT_BREAKS = [
    { nr: 1, time: "8:30 - 8:35", duration: "5 min" },
    { nr: 2, time: "9:05 - 9:10", duration: "5 min" },
    { nr: 3, time: "9:40 - 9:45", duration: "5 min" },
    { nr: 4, time: "10:15 - 10:25", duration: "10 min" },
    { nr: 5, time: "10:55 - 11:00", duration: "5 min" },
    { nr: 6, time: "11:30 - 11:35", duration: "5 min" },
    { nr: 7, time: "12:05 - 12:10", duration: "5 min" },
    { nr: 8, time: "12:40 - 12:45", duration: "5 min" },
    { nr: 9, time: "13:15 - 13:20", duration: "5 min" }
  ];

  let kioskState = {
    urgent_banner: "",
    short_lessons: false,
    tv_screen_mode: "normal",          // "normal" | "wywiadowka" | "dni-otwarte"
    hide_librus_on_tv: true,
    block_games_during_lessons: true,
    wywiadowka_rooms: []
  };

  let idleSeconds = 0;
  let idleOpen = false;

  function isTvMode() {
    if (document.body.classList.contains("is-tv")) return true;
    const urlDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
    const cfgDev = String(window.ZSA_DESKTOP_APP?.config?.device || "").toLowerCase();
    return urlDev === "tv" || cfgDev === "tv";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ==================== 1. SYNCHRONIZACJA Z SUPABASE ==================== */
  function loadCachedState() {
    try {
      const raw = localStorage.getItem(KIOSK_LOCAL_KEY);
      if (raw) kioskState = { ...kioskState, ...JSON.parse(raw) };
    } catch (_) {}
    // Nadpisanie z config.json (Electron), jeśli ustawione
    const dCfg = window.ZSA_DESKTOP_APP?.config;
    if (typeof dCfg?.hideLibrusOnTv === "boolean") kioskState.hide_librus_on_tv = dCfg.hideLibrusOnTv;
    if (typeof dCfg?.blockGamesDuringLessons === "boolean") kioskState.block_games_during_lessons = dCfg.blockGamesDuringLessons;
  }

  async function fetchKioskStateFromCloud() {
    if (typeof CLOUD_SCHEDULE_CONFIG === "undefined" || !CLOUD_SCHEDULE_CONFIG?.supabaseUrl) {
      applyKioskStateEverywhere();
      return;
    }
    const headers = { apikey: CLOUD_SCHEDULE_CONFIG.supabaseAnonKey };
    if (CLOUD_SCHEDULE_CONFIG.supabaseAnonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${CLOUD_SCHEDULE_CONFIG.supabaseAnonKey}`;
    }
    try {
      const res = await fetch(
        `${CLOUD_SCHEDULE_CONFIG.supabaseUrl}/rest/v1/school_kiosk_state?id=eq.1&select=*`,
        { headers }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0]) {
          kioskState = { ...kioskState, ...rows[0] };
          localStorage.setItem(KIOSK_LOCAL_KEY, JSON.stringify(kioskState));
        }
      }
    } catch (_) {}
    applyKioskStateEverywhere();
  }

  async function saveKioskStateToCloud(patch, accessToken) {
    if (typeof CLOUD_SCHEDULE_CONFIG === "undefined" || !CLOUD_SCHEDULE_CONFIG?.supabaseUrl) {
      return { ok: false, error: "Brak konfiguracji Supabase." };
    }
    if (!accessToken || typeof accessToken !== "string") {
      return { ok: false, status: 401, error: "Brak autoryzacji — zaloguj się kontem administratora." };
    }

    try {
      const res = await fetch(
        `${CLOUD_SCHEDULE_CONFIG.supabaseUrl}/rest/v1/school_kiosk_state?id=eq.1`,
        {
          method: "PATCH",
          headers: {
            apikey: CLOUD_SCHEDULE_CONFIG.supabaseAnonKey,
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            Prefer: "return=representation"
          },
          body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() })
        }
      );

      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error: res.status === 401 || res.status === 403
            ? "Brak uprawnień lub sesja wygasła — zaloguj się ponownie."
            : `Błąd Supabase (${res.status}).`
        };
      }

      const rows = await res.json();
      if (!Array.isArray(rows) || !rows[0]) {
        return {
          ok: false,
          error: "Supabase nie zaktualizował rekordu (sprawdź tabelę school_kiosk_state i politykę RLS)."
        };
      }

      kioskState = { ...kioskState, ...rows[0] };
      try { localStorage.setItem(KIOSK_LOCAL_KEY, JSON.stringify(kioskState)); } catch (_) {}
      applyKioskStateEverywhere();
      return { ok: true, data: rows[0] };
    } catch (_) {
      return { ok: false, error: "Brak połączenia z serwerem Supabase." };
    }
  }

  /* ==================== 2. LEKCJE SKRÓCONE + PILNY KOMUNIKAT ==================== */
  function syncLessonHoursArray() {
    if (typeof LESSON_HOURS === "undefined" || typeof BREAK_HOURS === "undefined") return;
    const srcLessons = kioskState.short_lessons ? SHORT_LESSONS : NORMAL_LESSONS;
    const srcBreaks = kioskState.short_lessons ? SHORT_BREAKS : NORMAL_BREAKS;
    LESSON_HOURS.splice(0, LESSON_HOURS.length, ...srcLessons);
    BREAK_HOURS.splice(0, BREAK_HOURS.length, ...srcBreaks);
    if (typeof renderTimetableBreaks === "function") renderTimetableBreaks();
  }

  function ensureUrgentTopBarStyle() {
    if (document.getElementById("zsa-kiosk-topbar-fix")) return;
    const st = document.createElement("style");
    st.id = "zsa-kiosk-topbar-fix";
    st.textContent = `
      body.has-urgent-banner .ps4-top-bar { top: 52px !important; }
      body.is-tv.has-urgent-banner .ps4-top-bar { top: 62px !important; }
    `;
    document.head.appendChild(st);
  }

  function ensureUrgentBannerDom() {
    ensureUrgentTopBarStyle();
    let el = document.getElementById("zsa-urgent-banner");
    if (!el) {
      el = document.createElement("div");
      el.id = "zsa-urgent-banner";
      el.setAttribute("role", "alert");
      document.body.prepend(el);
    }
    const text = String(kioskState.urgent_banner || "").trim();
    const shortNote = kioskState.short_lessons ? " • UWAGA: Dziś obowiązują lekcje skrócone (30 min)!" : "";
    const full = text + shortNote;
    if (full) {
      el.innerHTML = `<span style="display:inline-flex;align-items:center;gap:7px;">${window.ZSA_ICONS?.alert || ""} KOMUNIKAT SZKOŁY:</span> <span>${esc(full)}</span>`;
      el.classList.add("is-visible");
      document.body.classList.add("has-urgent-banner");
    } else {
      el.classList.remove("is-visible");
      document.body.classList.remove("has-urgent-banner");
    }
  }

  /* ==================== 3. FILTR KAFELKÓW (RODO LIBRUS + BLOKADA GIER) ==================== */
  function shouldHideLibrusTile() {
    return isTvMode() && Boolean(kioskState.hide_librus_on_tv);
  }

  function shouldBlockGamesNow() {
    if (!kioskState.block_games_during_lessons) return false;
    if (!isTvMode() && !window.ZSA_DESKTOP_APP?.isDesktopApp) return false;
    if (typeof getSchoolBellInfo !== "function") return false;
    return getSchoolBellInfo(new Date()).phase === "LESSON";
  }

  function applyPublicRibbonGuards() {
    const hideLibrus = shouldHideLibrusTile();
    const blockGames = shouldBlockGamesNow();

    // Ukryj skróty do Librusa w innych widokach, gdy włączona ochrona RODO na TV
    ["cal-goto-librus-btn", "calc-top-librus-btn", "phone-hero-librus-btn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.style.display = hideLibrus ? "none" : "";
    });
    document.querySelectorAll('[data-phone-nav="librus-app"]').forEach((el) => {
      el.style.display = hideLibrus ? "none" : "";
    });

    // Bezpośrednia, samonaprawiająca się synchronizacja wstęgi PS4 (MAIN_RIBBON_ITEMS w base.js)
    if (
      typeof MAIN_RIBBON_ITEMS !== "undefined" &&
      typeof ALL_RIBBON_ITEMS_MASTER !== "undefined" &&
      typeof buildRibbons === "function"
    ) {
      const cleanSchool = Boolean(window.ZSA_SETTINGS_MANAGER?.get?.()?.cleanSchoolMode);
      const hideSettings = window.ZSA_DESKTOP_APP?.config?.allowSettings === false;
      const showShutdownTile = typeof window.isZsaDesktopShutdownTileVisible === "function"
        ? window.isZsaDesktopShutdownTileVisible()
        : Boolean(
            window.ZSA_DESKTOP_APP?.isDesktopApp &&
            window.ZSA_DESKTOP_APP?.config?.window?.allowClose !== false &&
            window.ZSA_DESKTOP_APP?.config?.showShutdownItem !== false &&
            window.ZSA_DESKTOP_APP?.config?.allowShutdownItem !== false
          );
      const hasLibrus = MAIN_RIBBON_ITEMS.some((i) => i.id === "librus-app");
      const hasGames = MAIN_RIBBON_ITEMS.some((i) => i.id === "folder-games");
      const hasExit = MAIN_RIBBON_ITEMS.some((i) => i.isExit);
      const shouldHaveLibrus = !hideLibrus && ALL_RIBBON_ITEMS_MASTER.some((i) => i.id === "librus-app");
      const shouldHaveGames = !cleanSchool && !blockGames && ALL_RIBBON_ITEMS_MASTER.some((i) => i.id === "folder-games");
      const shouldHaveExit = showShutdownTile && ALL_RIBBON_ITEMS_MASTER.some((i) => i.isExit);

      if (hasLibrus !== shouldHaveLibrus || hasGames !== shouldHaveGames || hasExit !== shouldHaveExit) {
        const activeId = typeof mainIndex === "number" ? MAIN_RIBBON_ITEMS[mainIndex]?.id : null;

        MAIN_RIBBON_ITEMS.length = 0;
        ALL_RIBBON_ITEMS_MASTER.forEach((item) => {
          if (cleanSchool && (item.id === "folder-games" || item.id === "leaderboards-tv")) return;
          if (blockGames && item.id === "folder-games") return;
          if (hideLibrus && item.id === "librus-app") return;
          if (hideSettings && item.id === "settings-app") return;
          if (item.isExit && !showShutdownTile) return;
          MAIN_RIBBON_ITEMS.push(item);
        });

        if (typeof mainIndex === "number") {
          const nextIdx = activeId ? MAIN_RIBBON_ITEMS.findIndex((i) => i.id === activeId) : 0;
          mainIndex = nextIdx >= 0 ? nextIdx : 0;
        }
        if (typeof navLevel !== "undefined" && navLevel === "FOLDER" && blockGames) {
          navLevel = "MAIN";
        }
        buildRibbons();
      }
    }
  }

  /* ==================== 4. RODO: HASŁA, AUTOCOMPLETE I SZYBKIE CZYSZCZENIE ==================== */
  function hardenPublicInputs() {
    // Wyłącz autouzupełnianie haseł i loginów w publicznych formularzach
    document.querySelectorAll('input[type="password"], #lib-login-input, #lib-pass-input, #gh-email, #gh-password').forEach((inp) => {
      inp.setAttribute("autocomplete", "off");
      inp.setAttribute("autocorrect", "off");
      inp.setAttribute("spellcheck", "false");
    });

    // Maskowanie podświetlenia klawiszy klawiatury ekranowej (OSK) podczas wpisywania hasła
    document.addEventListener("focusin", (e) => {
      const isPass = e.target && e.target.tagName === "INPUT" && e.target.type === "password";
      document.body.classList.toggle("osk-password-mask", Boolean(isPass));
    });
    document.addEventListener("focusout", () => {
      setTimeout(() => {
        const ae = document.activeElement;
        const isPass = ae && ae.tagName === "INPUT" && ae.type === "password";
        document.body.classList.toggle("osk-password-mask", Boolean(isPass));
      }, 60);
    });
  }

  function wipePublicSessionMemory() {
    try { sessionStorage.clear(); } catch (_) {}
    document.querySelectorAll('input[type="password"], #lib-login-input, #lib-pass-input').forEach((inp) => {
      inp.value = "";
    });
    if (typeof window.resetSzybkiLibrusSession === "function") {
      try { window.resetSzybkiLibrusSession(""); } catch (_) {}
    }
  }

  /* ==================== 5. TABLICA BEZCZYNNOŚCI TV (ATTRACT MODE) ==================== */
  function ensureTvIdleDom() {
    if (document.getElementById("zsa-tv-idle-overlay")) return;
    const el = document.createElement("div");
    el.id = "zsa-tv-idle-overlay";
    el.innerHTML = `
      <div class="tv-idle-header">
        <div>
          <div class="tv-idle-school" id="tv-idle-mode-label">Zespół Szkół Akademickich w Łomży • Tablica Informacyjna</div>
          <div class="tv-idle-clock" id="tv-idle-clock">00:00</div>
          <div class="tv-idle-date" id="tv-idle-date"></div>
        </div>
        <div class="tv-idle-bell-card">
          <div class="tv-idle-bell-tag" id="tv-idle-bell-tag">PLAN DZWONKÓW</div>
          <div class="tv-idle-bell-main" id="tv-idle-bell-main">Poza lekcjami</div>
          <div class="tv-idle-bell-sub" id="tv-idle-bell-sub"></div>
        </div>
      </div>
      <div class="tv-idle-grid" id="tv-idle-content"></div>
      <div class="tv-idle-footer">
        <span id="tv-idle-hint">Dotknij ekranu, porusz myszką lub naciśnij OK na pilocie, aby otworzyć menu szkoły</span>
        <span>informationtechjaz.github.io/aszlomza</span>
      </div>
    `;
    document.body.appendChild(el);
  }

  function renderTvIdleContent() {
    if (!idleOpen) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const clockEl = document.getElementById("tv-idle-clock");
    const dateEl = document.getElementById("tv-idle-date");
    const tagEl = document.getElementById("tv-idle-bell-tag");
    const mainEl = document.getElementById("tv-idle-bell-main");
    const subEl = document.getElementById("tv-idle-bell-sub");
    const labelEl = document.getElementById("tv-idle-mode-label");
    const gridEl = document.getElementById("tv-idle-content");

    if (clockEl) clockEl.textContent = `${hh}:${mm}`;
    if (dateEl) {
      const lang = window.ZSA_I18N?.getLang?.() || "pl";
      const loc = lang === "en" ? "en-GB" : lang === "uk" ? "uk-UA" : "pl-PL";
      const nextDate = now.toLocaleDateString(loc, {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
      });
      if (dateEl.textContent !== nextDate) dateEl.textContent = nextDate;
    }

    const bell = typeof getSchoolBellInfo === "function" ? getSchoolBellInfo(now) : { phase: "NONE" };
    const setIfChanged = (el, rawVal) => {
      if (el && el.dataset.zsaRaw !== rawVal) {
        el.dataset.zsaRaw = rawVal;
        el.textContent = rawVal;
      }
    };
    setIfChanged(tagEl, kioskState.short_lessons ? "LEKCJE SKRÓCONE (30 MIN)" : "HARMONOGRAM DZWONKÓW");
    if (mainEl && subEl) {
      if (bell.phase === "LESSON") {
        setIfChanged(mainEl, `Trwa ${bell.lessonNr}. lekcja`);
        setIfChanged(subEl, `Koniec o ${bell.endStr} • zostało ${bell.remainingMin} min`);
      } else if (bell.phase === "BREAK") {
        setIfChanged(mainEl, `Przerwa ${bell.breakNr}.`);
        setIfChanged(subEl, `Dzwonek na ${bell.nextLessonNr}. lekcję o ${bell.endStr} (za ${bell.remainingMin} min)`);
      } else if (bell.phase === "BEFORE") {
        setIfChanged(mainEl, "Przed 1. lekcją");
        setIfChanged(subEl, `Pierwszy dzwonek za ${bell.remainingMin} min`);
      } else {
        setIfChanged(mainEl, "Poza godzinami lekcji");
        setIfChanged(subEl, "Zajęcia w ZSA: Pn–Pt od 8:00");
      }
    }

    if (!gridEl) return;
    const mode = kioskState.tv_screen_mode || "normal";
    const todayIsoKey = typeof formatIsoLocal === "function" ? formatIsoLocal(now) : now.toISOString().slice(0, 10);
    const gridKey = JSON.stringify({
      mode,
      todayIsoKey,
      banner: kioskState.urgent_banner || "",
      rooms: mode === "wywiadowka" ? kioskState.wywiadowka_rooms : null,
      absLen: typeof getAbsencesForDate === "function" ? getAbsencesForDate(todayIsoKey).length : 0,
      holLen: typeof getHolidaysForDate === "function" ? getHolidaysForDate(todayIsoKey).length : 0
    });
    if (gridEl.dataset.zsaRaw === gridKey) return;
    gridEl.dataset.zsaRaw = gridKey;

    if (mode === "wywiadowka") {
      if (labelEl) labelEl.textContent = "ZSA w Łomży • TRYB WYWIADÓWKA — Sale spotkań z wychowawcami";
      const rooms = Array.isArray(kioskState.wywiadowka_rooms) ? kioskState.wywiadowka_rooms : [];
      const aloRooms = rooms.filter((r) => r.szkola === "ALO" || String(r.klasa || "").includes("ALO"));
      const atRooms = rooms.filter((r) => r.szkola === "AT" || String(r.klasa || "").includes("AT"));

      const renderRoomRow = (r) => `
        <div class="tv-idle-item" style="padding:8px 14px;font-size:1.05rem;">
          <strong>${esc(r.klasa)}</strong>
          <span>${esc(r.wychowawca)}</span>
          <strong style="color:#f59649;white-space:nowrap;">SALA ${esc(r.sala)}</strong>
        </div>
      `;

      gridEl.style.gridTemplateColumns = "0.9fr 1.1fr";
      gridEl.innerHTML = `
        <div class="tv-idle-panel">
          <h3>Akademickie Liceum Ogólnokształcące (ALO)</h3>
          <div class="tv-idle-list" style="gap:7px;">
            ${aloRooms.map(renderRoomRow).join("")}
          </div>
        </div>
        <div class="tv-idle-panel">
          <h3>Akademickie Technikum (AT)</h3>
          <div class="tv-idle-rooms-grid" style="grid-template-columns:1fr 1fr;gap:7px;">
            ${atRooms.map(renderRoomRow).join("")}
          </div>
        </div>
      `;
      return;
    }

    if (mode === "dni-otwarte") {
      if (labelEl) labelEl.textContent = "ZSA w Łomży • DNI OTWARTE — Witamy ósmoklasistów i rodziców!";
      gridEl.style.gridTemplateColumns = "1fr 1fr";
      gridEl.innerHTML = `
        <div class="tv-idle-panel">
          <h3>Akademickie Technikum (AT)</h3>
          <div class="tv-idle-list">
            <div class="tv-idle-item"><strong>Technik informatyk / programista</strong><span>Pracownie IT i sieci</span></div>
            <div class="tv-idle-item"><strong>Technik logistyk / mechatronik</strong><span>Nowoczesne laboratoria</span></div>
            <div class="tv-idle-item"><strong>Adres</strong><span>ul. Studencka 19, 18-402 Łomża</span></div>
          </div>
        </div>
        <div class="tv-idle-panel">
          <h3>Akademickie Liceum Ogólnokształcące (ALO)</h3>
          <div class="tv-idle-list">
            <div class="tv-idle-item"><strong>Profile akademickie i mundurowe</strong><span>Współpraca z MANS w Łomży</span></div>
            <div class="tv-idle-item"><strong>Sekretariat i rekrutacja</strong><span>Tel. +48 86 215 02 49</span></div>
            <div class="tv-idle-item"><strong>Więcej informacji</strong><span>Dotknij ekranu → Kierunki Kształcenia</span></div>
          </div>
        </div>
      `;
      return;
    }

    // Tryb normalny korytarzowy
    if (labelEl) labelEl.textContent = "Zespół Szkół Akademickich w Łomży • Tablica Informacyjna";
    gridEl.style.gridTemplateColumns = "1.15fr 1fr";
    const todayIso = typeof formatIsoLocal === "function" ? formatIsoLocal(now) : now.toISOString().slice(0, 10);
    const holidays = typeof getHolidaysForDate === "function" ? getHolidaysForDate(todayIso) : [];
    const absences = typeof getAbsencesForDate === "function" ? getAbsencesForDate(todayIso) : [];

    const absHtml = absences.length
      ? absences.slice(0, 7).map((a) => `
          <div class="tv-idle-item">
            <strong>${esc(a.teacher_name || a.teacher_code)}</strong>
            <span>${a.all_day ? "Cały dzień" : `${esc(a.time_from || "")}–${esc(a.time_to || "")}`} ${a.note ? `• ${esc(a.note)}` : ""}</span>
          </div>
        `).join("")
      : `<div class="tv-idle-item"><span>Brak zgłoszonych nieobecności nauczycieli na dzisiaj.</span></div>`;

    const holHtml = holidays.length
      ? holidays.map((h) => `<div class="tv-idle-item"><strong>Dzień wolny</strong><span>${esc(h.title || "Brak zajęć dydaktycznych")}</span></div>`).join("")
      : "";

    gridEl.innerHTML = `
      <div class="tv-idle-panel">
        <h3>Dzisiejsze nieobecności i zmiany (${todayIso})</h3>
        <div class="tv-idle-list">${holHtml}${absHtml}</div>
      </div>
      <div class="tv-idle-panel">
        <h3>Informacje bieżące</h3>
        <div class="tv-idle-list">
          ${kioskState.urgent_banner
            ? `<div class="tv-idle-item" style="border-left:4px solid #ef4444;"><strong>Pilne</strong><span>${esc(kioskState.urgent_banner)}</span></div>`
            : ""}
          <div class="tv-idle-item"><strong>Plan lekcji i nauczyciele</strong><span>Sprawdź sale oraz godziny w menu głównym</span></div>
          <div class="tv-idle-item"><strong>Kody QR na telefon</strong><span>Zeskanuj plan lub dokument bezpośrednio z ekranu</span></div>
        </div>
      </div>
    `;
  }

  function openTvIdle() {
    if ((window.ZSA_ACCESS_GATE && !window.ZSA_ACCESS_GATE.isUnlocked()) || !isTvMode() || idleOpen) return;
    ensureTvIdleDom();
    wipePublicSessionMemory();
    idleOpen = true;
    document.getElementById("zsa-tv-idle-overlay")?.classList.add("is-open");
    renderTvIdleContent();
  }

  function closeTvIdle() {
    idleSeconds = 0;
    if (!idleOpen) return;
    idleOpen = false;
    document.getElementById("zsa-tv-idle-overlay")?.classList.remove("is-open");
  }

  function initTvIdleWatcher() {
    const limit = Number(window.ZSA_DESKTOP_APP?.config?.tvIdleSeconds) || DEFAULT_IDLE_SEC;
    ["pointerdown", "mousemove", "keydown", "touchstart", "wheel"].forEach((evt) => {
      window.addEventListener(evt, closeTvIdle, { passive: true });
    });

    setInterval(() => {
      applyPublicRibbonGuards();
      if (!isTvMode()) return;
      if (idleOpen) {
        renderTvIdleContent();
      } else {
        idleSeconds++;
        if (idleSeconds >= limit) openTvIdle();
      }
    }, 1000);
  }

  /* ==================== 6. KODY QR „ZABIERZ NA TELEFON” ==================== */
  function ensureQrModal() {
    if (document.getElementById("zsa-qr-modal")) return;
    const modal = document.createElement("div");
    modal.id = "zsa-qr-modal";
    modal.innerHTML = `
      <div class="zsa-qr-card">
        <h3 id="zsa-qr-title" style="margin:0 0 6px;">Zabierz na telefon</h3>
        <p style="margin:0;font-size:0.9rem;opacity:0.8;">Zeskanuj aparatem telefonu, aby otworzyć stronę u siebie:</p>
        <div class="zsa-qr-canvas-wrap" id="zsa-qr-target"></div>
        <div class="zsa-qr-url" id="zsa-qr-url"></div>
        <button type="button" class="tt-back-step-btn" id="zsa-qr-close-btn">Zamknij</button>
      </div>
    `;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("is-open");
    });
    document.body.appendChild(modal);
    document.getElementById("zsa-qr-close-btn")?.addEventListener("click", () => {
      modal.classList.remove("is-open");
    });
  }

  function openQrModal(url, title = "Zabierz na telefon") {
    ensureQrModal();
    const modal = document.getElementById("zsa-qr-modal");
    const target = document.getElementById("zsa-qr-target");
    const titleEl = document.getElementById("zsa-qr-title");
    const urlEl = document.getElementById("zsa-qr-url");
    if (!modal || !target) return;

    titleEl.textContent = title;
    urlEl.textContent = url;
    target.innerHTML = "";

    // Obsługa lokalnej biblioteki qrcode-generator (jeśli dołączona jako qrcode.min.js)
    if (typeof window.qrcode === "function") {
      const qr = window.qrcode(0, "M");
      qr.addData(url);
      qr.make();
      target.innerHTML = qr.createSvgTag(6, 0);
    } else {
      // Fallback: obrazek QR (działa online na informationtechjaz.github.io/aszlomza)
      const img = document.createElement("img");
      img.width = 210;
      img.height = 210;
      img.alt = "Kod QR";
      img.src = `https://api.qrserver.com/v1/create-qr-code/?size=210x210&data=${encodeURIComponent(url)}`;
      target.appendChild(img);
    }
    modal.classList.add("is-open");
  }

  function injectQrButtons() {
    const targets = [
      { parentSel: "#zsa-timetable-view .tt-top-right-group", title: "Plan Lekcji ZSA (PDF)", url: "https://zsa.mans.edu.pl/wp-content/uploads/2026/09/PL_UC_21092026_v2.pdf" },
      { parentSel: "#zsa-calendar-view .tt-top-right-group", title: "Terminarz ZSA Łomża", url: "https://informationtechjaz.github.io/aszlomza/" },
      { parentSel: "#zsa-buses-view .tt-top-right-group", title: "Kiedy Przyjedzie — Przystanek Szkolny", url: "https://lomza.kiedyprzyjedzie.pl/#/stops/28806:52491/departures" },
      { parentSel: "#zsa-docs-view .tt-top-right-group", title: "Dokumentacja ZSA", url: "https://zsa.mans.edu.pl/" }
    ];
    targets.forEach((cfg) => {
      const parent = document.querySelector(cfg.parentSel);
      if (!parent || parent.querySelector(".zsa-qr-trigger-btn")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zsa-qr-trigger-btn";
      btn.title = "Zabierz na telefon (Kod QR)";
      btn.innerHTML = `${window.ZSA_ICONS?.qr || ""}<span>QR</span>`;
      btn.addEventListener("click", () => openQrModal(cfg.url, cfg.title));
      parent.appendChild(btn);
    });
  }

  /* ==================== 7. DOSTĘPNOŚĆ WCAG (WSZYSTKIE URZĄDZENIA) ==================== */
  function applyWcagFromSettings(settings) {
    const s = settings || window.ZSA_SETTINGS_MANAGER?.get?.() || {};
    document.body.classList.toggle("wcag-high-contrast", Boolean(s.highContrast));
    document.documentElement.classList.toggle("wcag-large-text", Boolean(s.largeText));
  }

  function applyKioskStateEverywhere() {
    syncLessonHoursArray();
    ensureUrgentBannerDom();
    applyPublicRibbonGuards();
    if (idleOpen) renderTvIdleContent();
  }

  /* ==================== START MODUŁU ==================== */
  window.ZSA_TV_KIOSK = {
    getState: () => ({ ...kioskState }),
    saveState: saveKioskStateToCloud,
    refresh: fetchKioskStateFromCloud,
    openQr: openQrModal,
    openIdle: openTvIdle,
    closeIdle: closeTvIdle,
    applyWcag: applyWcagFromSettings,
    wipeSession: wipePublicSessionMemory
  };

  window.addEventListener("DOMContentLoaded", () => {
    loadCachedState();
    hardenPublicInputs();
    injectQrButtons();
    applyKioskStateEverywhere();
    applyWcagFromSettings();
    initTvIdleWatcher();
    fetchKioskStateFromCloud();
    // Odświeżanie komunikatów i trybu TV co 30 s
    setInterval(fetchKioskStateFromCloud, 30000);
  });
})();