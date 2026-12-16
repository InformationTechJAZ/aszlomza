/* =========================================================================
   ZSA Łomża — "Szybki Librus v2" (Native PS4 Orbis OS + Cloudflare Workers)
   - Nowości (auto-feed ogłoszeń, wiadomości i zadań domowych jak Co nowego)
   - Wiadomości (Odebrane/Wysłane/Kosz, czytanie, załączniki, pisanie, usuwanie)
   - Ogłoszenia + Zadania Domowe (próba wysyłki API + fallback do Synergii)
   - Automatyczne wylogowanie po 5 min bezczynności (bezpieczeństwo konta)
   ========================================================================= */
(function () {
  "use strict";

  const LIBRUS_RENDER_API_URL = "https://zsagames-librusapi.zalewski7979.workers.dev";
  const HEALTH_TIMEOUT_MS = 30000;
  const HEALTH_POLL_MS = 35000;
  const SESSION_TIMEOUT_MS = 150 * 1000; // Równe 2:30 minut automatycznego wylogowania
  const AUTO_FEED_POLL_MS = 60 * 1000;      // Auto-zbieranie ogłoszeń i wiadomości co 60 s

  const SECTION_ORDER = ["feed", "messages", "announcements", "homework", "grades", "attendance", "stats"];
  const SECTION_TITLES = {
    feed: "Nowości",
    messages: "Wiadomości",
    announcements: "Ogłoszenia",
    homework: "Zadania Domowe",
    grades: "Oceny",
    attendance: "Frekwencja i Tematy",
    stats: "Wykaz %"
  };

  let librusData = null;
  let librusViewStep = "HUB"; // "HUB" | "SECTION"
  let librusActiveTab = "feed";
  let attSubMode = "entries"; // "entries" | "topics" 
  let sessionCreds = null;
  let sessionCookies = null;

  // Timer bezpieczeństwa (2:30 minut) + auto-feed
  let sessionExpiresAt = 0;
  let sessionTickTimer = null;
  let autoFeedTimer = null;

  // Stany selekcji Master-Detail
  let selectedGradeSubject = "";
  let selectedAbsenceId = "";
  let selectedTopicSubject = "ALL";
  let quickStatFilter = "ALL";

  // Stany Wiadomości / Ogłoszeń / Zadań
  let activeMsgFolder = 5; // 5=Odebrane, 6=Wysłane, 7=Kosz
  let msgFoldersCache = { 5: [], 6: [], 7: [] };
  let msgDetailCache = new Map();
  let selectedMsgKey = "";
  let isComposingMsg = false;
  let receiversCache = null;
  let selectedReceiverIds = [];
  let activeRecvCat = "all";
  let deleteConfirmMsgId = null;

  let activeFeedFilter = "all"; // all | exam | message | announcement | homework
  let activeGradeCatGroup = "all"; // all | exam | quiz | oral | work | other
  let activeStatsCat = "all";      // all | danger | warn | safe
  let activeTopicCat = "all";      // all | nb | u | other
  let activeAnnCat = "all";        // all | school | events | urgent
  let selectedAnnIdx = 0;
  let activeHwStatusFilter = "all"; // all | urgent | todo | done
  let selectedHwId = "";
  let hwDetailCache = new Map();

  

  let serverCheckController = null;
  let serverWakeTimer = null;
  let serverPollTimer = null;
  let serverRetryTimer = null;
  let lastPrewarmAt = 0;

  const $ = (id) => document.getElementById(id);

  function sfx(type) {
    if (typeof playCustomWav === "function") {
      try { playCustomWav(type); } catch (_) {}
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseDateSortKey(dateStr) {
    const s = String(dateStr || "").trim();
    const dmy = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    return s;
  }

  function showDashboardToast(msg, isError = true) {
    const host = $("lib-data-step");
    if (!host) return;
    let el = $("lib-dash-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "lib-dash-toast";
      el.className = "lib-status-msg";
      host.insertBefore(el, host.children[1] || null);
    }
    el.className = isError ? "lib-status-msg lib-status-err" : "lib-status-msg lib-status-info";
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = "none"; }, 5000);
  }

  /* ==================== BEZPIECZEŃSTWO: AUTO-WYLOGOWANIE PO 2:30 MINUT ==================== */
  function stopSessionTimers() {
    if (sessionTickTimer) { clearInterval(sessionTickTimer); sessionTickTimer = null; }
    if (autoFeedTimer) { clearInterval(autoFeedTimer); autoFeedTimer = null; }
    sessionExpiresAt = 0;
  }

  function formatCountdown(msLeft) {
    const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function isPersonalMobileAutoLoginActive() {
    if (!isMobileOrApkForRemember()) return false;
    try {
      return (
        localStorage.getItem("zsa_librus_remember_enabled") === "1" &&
        localStorage.getItem("zsa_librus_autologin_enabled") === "1"
      );
    } catch (_) {
      return false;
    }
  }

  function updateSessionCountdownUI() {
    if (!librusData || !sessionExpiresAt) return;
    const timerPill = $("lib-session-timer");
    const countEl = $("lib-session-countdown");

    if (isPersonalMobileAutoLoginActive()) {
      sessionExpiresAt = Date.now() + SESSION_TIMEOUT_MS;
      if (countEl) countEl.textContent = "Auto";
      if (timerPill) {
        timerPill.classList.remove("is-warn", "is-danger");
        timerPill.title = "Automatyczne logowanie aktywne na tym telefonie";
      }
      return;
    }

    const left = sessionExpiresAt - Date.now();
    if (left <= 0) {
      window.resetSzybkiLibrusSession(
        "Ze względów bezpieczeństwa sesja Szybkiego Librusa została automatycznie wylogowana po 2 min 30 s bezczynności."
      );
      return;
    }

    if (countEl) countEl.textContent = formatCountdown(left);
    if (timerPill) {
      timerPill.classList.toggle("is-warn", left <= 45000 && left > 20000);
      timerPill.classList.toggle("is-danger", left <= 20000);
    }
  }

  let lastActivityTouchMs = 0;

  // Sprawdza, czy użytkownik faktycznie jest w Szybkim Librusie lub powiązanej z nim zakładce (Terminarz / Kalkulator Ocen)
  function isUserInLibrusContext() {
    if (!librusData || document.hidden) return false;
    if (!document.body.classList.contains("state-submenu")) return false;
    const linkedIds = ["zsa-librus-view", "zsa-calendar-view", "zsa-calculator-view", "zsa-timetable-view"];
    for (let i = 0; i < linkedIds.length; i++) {
      const el = $(linkedIds[i]);
      if (el && window.getComputedStyle(el).display !== "none") {
        return true;
      }
    }
    return false;
  }

  function touchSessionActivity(throttled = false) {
    if (!librusData) return;
    const now = Date.now();
    if (throttled && now - lastActivityTouchMs < 220) return;
    lastActivityTouchMs = now;
    sessionExpiresAt = now + SESSION_TIMEOUT_MS;
    updateSessionCountdownUI();
  }

  window.touchSzybkiLibrusActivity = function (throttled = true) {
    if (isUserInLibrusContext()) {
      touchSessionActivity(throttled);
    }
  };

  function startSessionSecurityTimers() {
    stopSessionTimers();
    sessionExpiresAt = Date.now() + SESSION_TIMEOUT_MS;
    updateSessionCountdownUI();

    sessionTickTimer = setInterval(updateSessionCountdownUI, 1000);

    // Automatyczne zbieranie nowych ogłoszeń, wiadomości i zadań w tle (NIE resetuje zegara 2:30 min!)
    autoFeedTimer = setInterval(() => {
      if (!librusData || !sessionCreds || document.hidden) return;
      if (sessionExpiresAt - Date.now() <= 5000) return;
      syncLibrusFeedSilently(false);
    }, AUTO_FEED_POLL_MS);
  }

  /* ==================== WSPÓLNE WYWOŁANIE API CLOUDFLARE WORKER ==================== */
  async function callLibrusWorker(endpoint, payload = {}, timeoutMs = 45000) {
    if (!sessionCreds && !sessionCookies) {
      throw new Error("Brak aktywnej sesji Librus. Zaloguj się ponownie.");
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${LIBRUS_RENDER_API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: sessionCreds?.login || "",
          password: sessionCreds?.password || "",
          sessionCookies,
          ...payload,
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({ ok: false, message: `Błąd HTTP ${res.status}` }));
      if (Array.isArray(data.sessionCookies) && data.sessionCookies.length > 0) {
        sessionCookies = data.sessionCookies;
      }
      if (!res.ok && !data.requiresLibrusPage) {
        throw new Error(data.message || `Błąd HTTP ${res.status}`);
      }
      return data;
    } catch (err) {
      clearTimeout(timer);
      if (err?.name === "AbortError") {
        throw new Error("Przekroczono czas oczekiwania na odpowiedź serwera Librus.");
      }
      throw err;
    }
  }

  /* ==================== KLASYFIKATORY OCEN I FREKWENCJI ==================== */
  function classifyAbsence(item) {
    const rawType = String(item.type || "").toLowerCase().trim();
    if (rawType === "u" || rawType.includes("uspr")) return "u";
    if (rawType === "nb" || rawType.includes("nieobec")) return "nb";
    if (rawType === "s" || rawType === "su" || rawType.includes("spóźn") || rawType.includes("spozn")) return "s";
    if (rawType === "zw" || rawType.includes("zwoln")) return "zw";
    return "other";
  }

  function gradeColorClass(val) {
    const clean = String(val).trim();
    if (clean === "+" || clean === "np" || clean === "bz" || clean === "-") return "lib-g-neutral";
    const num = parseFloat(clean.replace("+", ".5").replace("-", ""));
    if (Number.isNaN(num)) return "lib-g-neutral";
    if (num >= 5) return "lib-g-high";
    if (num >= 4) return "lib-g-good";
    if (num >= 2) return "lib-g-mid";
    return "lib-g-low";
  }

  function extractNormalizedSubjects(rawGrades) {
    if (!Array.isArray(rawGrades)) return [];
    return rawGrades
      .map((subj) => {
        const collected = [];
        if (Array.isArray(subj.grades)) {
          subj.grades.forEach((g) => {
            if (g && (g.grade || g.value)) collected.push({ ...g, semesterLabel: g.semester || "" });
          });
        }
        if (Array.isArray(subj.semester)) {
          subj.semester.forEach((sem, idx) => {
            if (sem && Array.isArray(sem.grades)) {
              sem.grades.forEach((g) => {
                if (g && (g.grade || g.value)) collected.push({ ...g, semesterLabel: `Semestr ${idx + 1}` });
              });
            }
          });
        }
        const averages = subj.semester
          ? subj.semester
              .map((s, i) => (s && (s.tempAverage || s.average) ? `Sem. ${i + 1}: ${s.tempAverage || s.average}` : ""))
              .filter(Boolean)
              .join(" • ")
          : subj.average
          ? `Śr. ${subj.average}`
          : "";
        const semAverages = Array.isArray(subj.semester)
          ? subj.semester.map((s) => {
              const raw = s && (s.tempAverage || s.average);
              const num = raw ? parseFloat(String(raw).replace(",", ".")) : NaN;
              return Number.isFinite(num) && num > 0 ? num : null;
            })
          : [];
        const rawAvgNum = subj.average ? parseFloat(String(subj.average).replace(",", ".")) : NaN;
        const fallbackAvg = Number.isFinite(rawAvgNum) && rawAvgNum > 0 ? rawAvgNum : null;
        return { name: subj.name || "Przedmiot", averages, semAverages, fallbackAvg, grades: collected };
      })
      .filter((s) => s.grades.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "pl"));
  }

  /* ==================== STATUS API CLOUDFLARE + PRZERWA TECHNICZNA ==================== */
  function isLibrusViewVisible() {
    const view = $("zsa-librus-view");
    return Boolean(view && window.getComputedStyle(view).display !== "none");
  }

  function setPill(pillId, textId, state, text) {
    const pill = $(pillId);
    const txt = $(textId);
    if (!pill || !txt) return;
    pill.className = `lib-server-pill ${state}`;
    txt.textContent = text;
  }

  function renderMaintenanceBanner(maintenance) {
    const banner = $("lib-maint-banner");
    const titleEl = $("lib-maint-title");
    const textEl = $("lib-maint-text");
    if (!banner || !titleEl || !textEl) return;
    if (maintenance && maintenance.active) {
      titleEl.textContent = maintenance.title || "Przerwa techniczna w systemie Librus";
      textEl.textContent = maintenance.message || "Wykryto przerwę techniczną na portal.librus.pl.";
      banner.style.display = "flex";
      setPill("lib-portal-pill", "lib-portal-text", "warn", "Librus: Przerwa techniczna");
    } else {
      banner.style.display = "none";
    }
  }

  function stopServerTimers() {
    if (serverWakeTimer) { clearInterval(serverWakeTimer); serverWakeTimer = null; }
    if (serverRetryTimer) { clearTimeout(serverRetryTimer); serverRetryTimer = null; }
  }

  function stopServerPolling() {
    stopServerTimers();
    if (serverPollTimer) { clearInterval(serverPollTimer); serverPollTimer = null; }
    if (serverCheckController) { serverCheckController.abort(); serverCheckController = null; }
  }

  async function pingRenderServer(force = false) {
    if (serverCheckController && !force) return;
    if (serverCheckController) { serverCheckController.abort(); serverCheckController = null; }
    stopServerTimers();

    const controller = new AbortController();
    serverCheckController = controller;
    const startedAt = performance.now();
    setPill("lib-server-pill", "lib-server-text", "waking", "Sprawdzanie API...");
    setPill("lib-portal-pill", "lib-portal-text", "waking", "Librus: sprawdzam...");

    const timeoutId = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
    try {
      const qs = force ? `force=1&_t=${Date.now()}` : `_t=${Date.now()}`;
      const res = await fetch(`${LIBRUS_RENDER_API_URL}/health?${qs}`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      stopServerTimers();

      if (!res.ok) {
        setPill("lib-server-pill", "lib-server-text", "waking", `Błąd API (HTTP ${res.status})`);
        return;
      }
      const payload = await res.json().catch(() => null);
      if (payload && payload.ok === true) {
        const ms = Math.max(1, Math.round(performance.now() - startedAt));
        setPill("lib-server-pill", "lib-server-text", "online", `API Online • ${ms} ms`);
        if (payload.maintenance?.active) {
          renderMaintenanceBanner(payload.maintenance);
        } else {
          renderMaintenanceBanner(null);
          setPill("lib-portal-pill", "lib-portal-text", "online", "Librus: Dostępny");
        }
      } else {
        setPill("lib-server-pill", "lib-server-text", "offline", "Błąd odpowiedzi API");
      }
    } catch (err) {
      clearTimeout(timeoutId);
      stopServerTimers();
      if (err && err.name === "AbortError" && serverCheckController !== controller) return;
      setPill("lib-server-pill", "lib-server-text", "offline", "API Offline");
      setPill("lib-portal-pill", "lib-portal-text", "offline", "Librus: brak testu");
    } finally {
      if (serverCheckController === controller) serverCheckController = null;
    }
  }

  function syncServerWatcher() {
    if (isLibrusViewVisible() && !librusData) {
      pingRenderServer(false);
      if (!serverPollTimer) {
        serverPollTimer = setInterval(() => {
          if (isLibrusViewVisible() && !librusData && !document.hidden) pingRenderServer(false);
          else stopServerPolling();
        }, HEALTH_POLL_MS);
      }
    } else {
      stopServerPolling();
    }
  }

  function setLibrusStatus(msg, isError = false, loading = false) {
    const el = $("lib-status-msg");
    const loader = $("lib-loader-bar");
    if (loader) loader.style.display = loading ? "block" : "none";
    if (!el) return;
    if (!msg) { el.style.display = "none"; el.textContent = ""; return; }
    el.style.display = "block";
    el.className = isError ? "lib-status-msg lib-status-err" : "lib-status-msg lib-status-info";
    el.textContent = msg;
  }

  function isPhoneDrilldown() {
    return document.body.classList.contains("is-phone") && !document.body.classList.contains("has-gamepad");
  }

  function setPhoneDetailOpen(panelName, isOpen) {
    const panel = $(`lib-panel-${panelName}`);
    if (!panel) return;
    panel.classList.toggle("phone-detail-open", Boolean(isOpen && isPhoneDrilldown()));
  }

  function clearAllPhoneDetails() {
    document.querySelectorAll("#zsa-librus-view .lib-panel.phone-detail-open").forEach((p) => {
      p.classList.remove("phone-detail-open");
    });
  }

  function showLibrusHub(withSound = true) {
    clearAllPhoneDetails();
    librusViewStep = "HUB";
    if (withSound) sfx("back");
    if ($("lib-hub-step")) $("lib-hub-step").style.display = "flex";
    if ($("lib-panels-stage")) $("lib-panels-stage").style.display = "none";
    if ($("lib-back-hub-btn")) $("lib-back-hub-btn").style.display = "none";
    if ($("lib-hub-identity")) $("lib-hub-identity").style.display = "flex";
    if ($("lib-section-crumb")) $("lib-section-crumb").style.display = "none";
    if (window.ZSA_SPATIAL_NAV && !document.body.classList.contains("is-mobile")) {
      requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
    }
  }

  function switchLibrusTab(tabName, withSound = true) {
    clearAllPhoneDetails();
    librusViewStep = "SECTION";
    librusActiveTab = tabName;
    if (withSound) sfx("select");
    if ($("lib-hub-step")) $("lib-hub-step").style.display = "none";
    if ($("lib-panels-stage")) $("lib-panels-stage").style.display = "flex";
    if ($("lib-back-hub-btn")) $("lib-back-hub-btn").style.display = "inline-flex";
    if ($("lib-hub-identity")) $("lib-hub-identity").style.display = "none";
    if ($("lib-section-crumb")) $("lib-section-crumb").style.display = "flex";
    if ($("lib-section-crumb-title")) $("lib-section-crumb-title").textContent = SECTION_TITLES[tabName] || tabName;

    document.querySelectorAll("#zsa-librus-view .lib-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `lib-panel-${tabName}`);
    });

    if (window.ZSA_SPATIAL_NAV && !document.body.classList.contains("is-mobile")) {
      requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
    }
  }

  window.goBackSzybkiLibrusStep = function () {
    if (!librusData) return false;
    if (librusViewStep === "SECTION") {
      if (librusActiveTab === "messages" && isComposingMsg) {
        setMsgComposeMode(false);
        setPhoneDetailOpen("messages", false);
        sfx("back");
        return true;
      }
      const activePanel = $(`lib-panel-${librusActiveTab}`);
      if (isPhoneDrilldown() && activePanel && activePanel.classList.contains("phone-detail-open")) {
        activePanel.classList.remove("phone-detail-open");
        sfx("back");
        return true;
      }
      showLibrusHub(true);
      return true;
    }
    return false;
  };

  window.cycleSzybkiLibrusSection = function (delta) {
    if (!librusData || librusViewStep !== "SECTION") return false;
    const idx = Math.max(0, SECTION_ORDER.indexOf(librusActiveTab));
    const next = SECTION_ORDER[(idx + delta + SECTION_ORDER.length) % SECTION_ORDER.length];
    switchLibrusTab(next, true);
    return true;
  };

  function updateTabCounts() {
    const inbox = msgFoldersCache[5] || [];
    const sent = msgFoldersCache[6] || [];
    const unread = inbox.filter((m) => !m.read).length;
    const anns = librusData?.announcements || [];
    const hws = librusData?.homework || [];
    const exams = librusData?.calendarEvents || [];
    const changes = librusData?.timetableChanges || [];
    const subjects = extractNormalizedSubjects(librusData?.grades || []);
    const totalGrades = subjects.reduce((sum, s) => sum + s.grades.length, 0);
    const absences = librusData?.absences || [];
    const totalTopics = absences.filter((a) => Boolean(a.extractedTopic)).length;
    const summary = librusData?.attendanceSummary || null;
    const todayIso = new Date().toISOString().slice(0, 10);
    const upcomingExams = exams.filter((e) => e && e.date >= todayIso).length;
    const todoHw = hws.filter((h) => !isHomeworkDone(h)).length;

    if ($("lib-count-messages")) $("lib-count-messages").textContent = unread > 0 ? `${unread} nowe` : String(inbox.length);
    if ($("lib-count-ann")) $("lib-count-ann").textContent = String(anns.length);
    if ($("lib-count-hw")) $("lib-count-hw").textContent = String(hws.length);
    if ($("lib-count-grades")) $("lib-count-grades").textContent = String(totalGrades);
    if ($("lib-count-att")) $("lib-count-att").textContent = String(absences.length);
    if ($("lib-count-topics")) $("lib-count-topics").textContent = String(totalTopics);
    if ($("lib-count-stats")) {
      $("lib-count-stats").textContent = summary?.overallPercent != null ? `${summary.overallPercent.toFixed(1)}%` : "—";
    }
    const recentGrades = getRecentGradesForFeed();
    const newSinceLoginCount = recentGrades.filter((g) => g.isNewSinceLogin).length;
    const recentGradesCount = recentGrades.length;

    if ($("lib-count-feed")) {
      $("lib-count-feed").textContent = String(
        recentGrades.slice(0, 20).length +
        inbox.slice(0, 15).length +
        anns.slice(0, 15).length +
        hws.slice(0, 12).length +
        exams.slice(0, 15).length +
        changes.slice(0, 12).length
      );
    }

    const upcomingChanges = changes.filter((c) => c && c.date >= todayIso).length;
    if ($("lib-hub-desc-feed")) {
      const parts = [];
      if (newSinceLoginCount > 0) parts.push(`${newSinceLoginCount} nowych ocen`);
      else if (recentGradesCount > 0) parts.push(`${recentGradesCount} ocen w tym tyg.`);
      if (upcomingChanges > 0) parts.push(`${upcomingChanges} zmian w planie`);
      if (upcomingExams > 0) parts.push(`${upcomingExams} sprawdz.`);
      $("lib-hub-desc-feed").textContent = parts.length > 0 ? parts.join(" • ") : "Bieżące wpisy";
    }
    if ($("lib-hub-desc-messages")) {
      $("lib-hub-desc-messages").textContent = unread > 0
        ? `${unread} nieprzeczytanych`
        : `Odebrane: ${inbox.length} • Wysłane: ${sent.length}`;
    }
    if ($("lib-hub-desc-ann")) {
      $("lib-hub-desc-ann").textContent = `${anns.length} ogłoszeń`;
    }
    if ($("lib-hub-desc-hw")) {
      $("lib-hub-desc-hw").textContent = todoHw > 0
        ? `Do wykonania: ${todoHw}`
        : "Brak zaległych";
    }
    if ($("lib-hub-desc-grades")) {
      $("lib-hub-desc-grades").textContent = newSinceLoginCount > 0
        ? `${subjects.length} przedmiotów • ${newSinceLoginCount} nowe`
        : recentGradesCount > 0
          ? `${subjects.length} przedmiotów • ${recentGradesCount} w tym tyg.`
          : `${subjects.length} przedmiotów`;
    }
    if ($("lib-hub-desc-att")) {
      $("lib-hub-desc-att").textContent = `Tematów: ${totalTopics}`;
    }
    if ($("lib-hub-desc-stats") && summary?.available) {
      $("lib-hub-desc-stats").textContent = `${summary.presences}/${summary.total} • nb: ${summary.nb}`;
    }
  }

  /* ==================== ZAKŁADKA: NOWOŚCI (AUTO-FEED JAK "CO NOWEGO") ==================== */
  function cleanBrokenEmojiText(str) {
    return String(str || "").replace(/\?{3,}/g, "•").replace(/\s{2,}/g, " ").trim();
  }

  function formatMonthHeaderPl(dateStr) {
    const key = parseDateSortKey(dateStr);
    const m = key.match(/^(\d{4})-(\d{2})/);
    if (!m) return "Pozostałe";
    const months = [
      "Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec",
      "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"
    ];
    const idx = Number(m[2]) - 1;
    return months[idx] ? `${months[idx]} ${m[1]}` : `${m[1]}-${m[2]}`;
  }

  function computeDeadlineBadge(dateStr, isDone) {
    if (isDone) return { cls: "is-done", text: "Wykonane" };
    const key = parseDateSortKey(dateStr).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return { cls: "is-neutral", text: dateStr || "Brak terminu" };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(key + "T00:00:00");
    const diff = Math.round((target - today) / 86400000);
    if (diff < 0) return { cls: "is-overdue", text: `Po terminie (${Math.abs(diff)} d)` };
    if (diff === 0) return { cls: "is-urgent", text: "Termin: DZIŚ!" };
    if (diff === 1) return { cls: "is-urgent", text: "Termin: JUTRO" };
    if (diff <= 3) return { cls: "is-soon", text: `Za ${diff} dni` };
    return { cls: "is-ok", text: `Za ${diff} dni` };
  }

  function getCurrentWeekMondayIso() {
    const d = new Date();
    const day = d.getDay(); // 0=Nd..6=Sb
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }

  function getRecentGradesForFeed() {
    const weekMon = getCurrentWeekMondayIso();
    const byId = new Map();

    (librusData?.recentGrades || []).forEach((g) => {
      if (!g) return;
      const key = g.id || `${g.subject}|${g.grade ?? g.value}|${g.date}`;
      byId.set(key, g);
    });

    extractNormalizedSubjects(librusData?.grades || []).forEach((s) => {
      s.grades.forEach((g) => {
        const addIso = String(g.addDate || g.date || "").slice(0, 10);
        const dateIso = String(g.date || "").slice(0, 10);
        const isWeek =
          (/^\d{4}-\d{2}-\d{2}$/.test(addIso) && addIso >= weekMon) ||
          (/^\d{4}-\d{2}-\d{2}$/.test(dateIso) && dateIso >= weekMon);
        if (!g.isNewSinceLogin && !isWeek) return;
        const key = g.id || `${s.name}|${g.grade ?? g.value}|${g.date}`;
        if (!byId.has(key)) {
          byId.set(key, { ...g, subject: s.name, isThisWeek: isWeek });
        }
      });
    });

    return Array.from(byId.values()).sort((a, b) => {
      if (Boolean(a.isNewSinceLogin) !== Boolean(b.isNewSinceLogin)) {
        return a.isNewSinceLogin ? -1 : 1;
      }
      const cmp = String(b.addDate || b.date || "").localeCompare(String(a.addDate || a.date || ""));
      return cmp !== 0 ? cmp : Number(b.id || 0) - Number(a.id || 0);
    });
  }

  function renderFeedView() {
    const listEl = $("lib-feed-list");
    if (!listEl) return;

    if ($("lib-feed-filter-select")) $("lib-feed-filter-select").value = activeFeedFilter;

    const todayIso = new Date().toISOString().slice(0, 10);

    const inbox = (msgFoldersCache[5] || []).slice(0, 15).map((m) => ({
      kind: "message",
      kindLabel: "WIADOMOŚĆ",
      unread: !m.read,
      date: m.date || "",
      sortKey: parseDateSortKey(m.date || ""),
      title: m.title,
      author: m.user,
      excerpt: m.hasAttachment
        ? "Zawiera załącznik • Kliknij, aby przeczytać i odpowiedzieć."
        : "Kliknij, aby przeczytać treść lub odpowiedzieć.",
      refId: m.id,
      folderId: m.folderId || 5,
    }));

    const anns = (librusData?.announcements || []).slice(0, 15).map((a, idx) => ({
      kind: "announcement",
      kindLabel: "OGŁOSZENIE",
      unread: a.wasRead === false,
      date: a.date || "",
      sortKey: parseDateSortKey(a.date || ""),
      title: String(a.title || "(Ogłoszenie)"),
      author: a.user || "Szkoła",
      excerpt:
        String(a.content || "").replace(/\s+/g, " ").trim().slice(0, 190) +
        ((a.content || "").length > 190 ? "…" : ""),
      refIdx: idx,
    }));

    const hws = (librusData?.homework || []).slice(0, 12).map((h) => ({
      kind: "homework",
      kindLabel: `ZADANIE • ${h.subject || "PRZEDMIOT"}`,
      unread: !/wykon|oddan|ocen/i.test(h.status || ""),
      date: h.to ? `Termin: ${h.to}` : h.from || "",
      sortKey: parseDateSortKey(h.from || h.to || ""),
      title: h.title,
      author: h.user,
      excerpt:
        [h.type, h.status ? `Status: ${h.status}` : ""].filter(Boolean).join(" • ") ||
        "Kliknij, aby zobaczyć treść i przesłać rozwiązanie.",
      refId: h.id,
    }));

    const exams = (librusData?.calendarEvents || [])
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 20)
      .map((ev) => {
        const isUpcoming = (ev.date || "") >= todayIso;
        const dl = computeDeadlineBadge(ev.date, false);
        const cat = ev.category || "Wydarzenie";
        const subj = ev.subject || "";
        return {
          kind: "exam",
          kindLabel: subj ? `${cat.toUpperCase()} • ${subj}` : cat.toUpperCase(),
          unread: isUpcoming,
          date: ev.date ? `${ev.date} • ${dl.text}` : "Terminarz",
          sortKey: parseDateSortKey(ev.date || ev.addDate || ""),
          title: ev.content || (subj ? `${cat} — ${subj}` : cat),
          author: ev.teacher || "",
          excerpt: `Kliknij, aby pokazać ten termin w aplikacji Terminarz${ev.lessonNo ? ` • Lekcja ${ev.lessonNo}` : ""}.`,
          refDate: ev.date || "",
        };
      });

    const ttChanges = (librusData?.timetableChanges || [])
      .filter((c) => c && c.date && c.date >= todayIso)
      .slice(0, 12)
      .map((c) => {
        const dl = computeDeadlineBadge(c.date, false);
        const detailParts = [
          c.lessonNo ? `Lekcja ${c.lessonNo}` : "",
          c.hourFrom ? `${c.hourFrom}${c.hourTo ? `–${c.hourTo}` : ""}` : "",
          !c.isCanceled ? `Sala: ${c.room || "Brak wpisanej"}` : "",
          c.note || ""
        ].filter(Boolean);
        return {
          kind: "change",
          subKind: c.isCanceled ? "can" : "sub",
          kindLabel: c.isCanceled ? "ODWOŁANA LEKCJA" : "ZASTĘPSTWO",
          unread: true,
          date: `${c.date} • ${dl.text}`,
          sortKey: "9-" + parseDateSortKey(c.date || ""),
          title: c.subject || (c.isCanceled ? "Odwołana lekcja" : "Zastępstwo"),
          author: c.teacher || c.orgTeacher || "",
          excerpt: detailParts.join(" • ") || "Kliknij, aby zobaczyć wszystkie zmiany w Terminarzu.",
          refDate: c.date || "",
        };
      });

    const recentGradeItems = getRecentGradesForFeed().slice(0, 20).map((g) => {
      const val = g.grade ?? g.value ?? "—";
      const isNew = Boolean(g.isNewSinceLogin);
      const dateDisp = g.addDate ? String(g.addDate).slice(0, 16) : (g.date || "Ten tydzień");
      return {
        kind: "grade",
        subKind: isNew ? "new" : "week",
        kindLabel: isNew
          ? `NOWA OCENA • ${(g.subject || "PRZEDMIOT").toUpperCase()}`
          : `OCENA (TEN TYDZIEŃ) • ${(g.subject || "PRZEDMIOT").toUpperCase()}`,
        unread: Boolean(isNew || String(g.addDate || g.date || "").startsWith(todayIso)),
        date: dateDisp,
        sortKey: (isNew ? "95-" : "8-") + parseDateSortKey(g.addDate || g.date || ""),
        title: `Ocena: ${val} — ${g.category || "Ocena"}`,
        author: g.teacher || "",
        excerpt: [
          g.weight ? `Waga ${g.weight}` : "",
          g.comment || "",
          "Kliknij, aby zobaczyć przedmiot w zakładce Oceny.",
        ].filter(Boolean).join(" • "),
        refSubject: g.subject || "",
      };
    });

    const combined = [...recentGradeItems, ...ttChanges, ...exams, ...inbox, ...anns, ...hws]
      .filter((item) => activeFeedFilter === "all" || item.kind === activeFeedFilter)
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));

    if (combined.length === 0) {
      listEl.innerHTML = `<div class="lib-empty-box"><strong>Brak wpisów w tej kategorii</strong><span>Nowe sprawdziany, wiadomości, ogłoszenia i zadania domowe pojawią się tutaj automatycznie.</span></div>`;
      return;
    }

    listEl.innerHTML = combined
      .map(
        (item, i) => `
        <button type="button" class="lib-feed-card kind-${item.kind} ${item.subKind ? `sub-${item.subKind}` : ""} ${item.unread ? "is-unread" : ""}" data-feed-idx="${i}">
          <div class="lib-feed-card-top">
            <span class="lib-feed-pill kind-${item.kind} ${item.subKind ? `sub-${item.subKind}` : ""}">${escapeHtml(item.kindLabel)}</span>
            <span class="lib-feed-date">${escapeHtml(item.date || "Librus")}</span>
          </div>
          <div class="lib-feed-title">${item.unread ? '<span class="lib-unread-dot"></span>' : ""}${escapeHtml(item.title)}</div>
          ${item.author ? `<div class="lib-feed-author">Nauczyciel / Od: <strong>${escapeHtml(item.author)}</strong></div>` : ""}
          ${item.excerpt ? `<div class="lib-feed-excerpt">${escapeHtml(item.excerpt)}</div>` : ""}
        </button>
      `
      )
      .join("");

    listEl.querySelectorAll(".lib-feed-card").forEach((card) => {
      card.addEventListener("click", () => {
        touchSessionActivity();
        const item = combined[Number(card.getAttribute("data-feed-idx"))];
        if (!item) return;
        if (item.kind === "exam" || item.kind === "change") {
          if (typeof window.openZsaCalendarOnDate === "function" && item.refDate) {
            window.openZsaCalendarOnDate(item.refDate);
          } else if (typeof window.openZsaAppById === "function") {
            window.openZsaAppById("calendar-app");
          }
        } else if (item.kind === "message") {
          isComposingMsg = false;
          activeMsgFolder = item.folderId || 5;
          switchLibrusTab("messages", true);
          renderMessagesList();
          openMessageDetail(activeMsgFolder, item.refId);
        } else if (item.kind === "announcement") {
          selectedAnnIdx = item.refIdx;
          switchLibrusTab("announcements", true);
          renderAnnouncementsView();
        } else if (item.kind === "homework") {
          selectedHwId = item.refId;
          switchLibrusTab("homework", true);
          renderHomeworkView();
          openHomeworkDetail(item.refId);
        } else if (item.kind === "grade") {
          if (item.refSubject) selectedGradeSubject = item.refSubject;
          switchLibrusTab("grades", true);
          renderGradesView();
          setPhoneDetailOpen("grades", true);
        }
      });
    });
  }

  async function syncLibrusFeedSilently(withFeedback = false) {
    const syncText = $("lib-feed-sync-text");
    if (withFeedback && syncText) syncText.textContent = "Pobieranie najnowszych ogłoszeń, wiadomości i zadań...";
    try {
      const data = await callLibrusWorker("/api/librus/feed", {}, 30000);
      if (!data.ok) return;
      msgFoldersCache[5] = data.inbox || msgFoldersCache[5] || [];
      msgFoldersCache[6] = data.sent || msgFoldersCache[6] || [];
      if (librusData) {
        if (Array.isArray(data.announcements) && data.announcements.length > 0) librusData.announcements = data.announcements;
        if (Array.isArray(data.homework) && data.homework.length > 0) librusData.homework = data.homework;
        if (Array.isArray(data.homeworkSubjects) && data.homeworkSubjects.length > 0) librusData.homeworkSubjects = data.homeworkSubjects;
        if (Array.isArray(data.timetableChanges)) librusData.timetableChanges = data.timetableChanges;
        if (Array.isArray(data.grades) && data.grades.length > 0) librusData.grades = data.grades;
        if (Array.isArray(data.recentGrades)) librusData.recentGrades = data.recentGrades;
        if (typeof data.newGradesBadgeCount === "number") librusData.newGradesBadgeCount = data.newGradesBadgeCount;
      }
      updateTabCounts();
      renderFeedView();
      window.dispatchEvent(new CustomEvent("zsa-librus-updated"));
      if (librusActiveTab === "messages" && !isComposingMsg) renderMessagesList();
      if (librusActiveTab === "announcements") renderAnnouncementsView();
      if (librusActiveTab === "homework") renderHomeworkView();
      if (librusActiveTab === "grades") renderGradesView();

      if (syncText) {
        const nowStr = new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
        syncText.textContent = `Zsynchronizowano z Librusem o ${nowStr} (auto-odświeżanie co 60 s)`;
      }
      if (withFeedback) {
        sfx("select");
        showDashboardToast("Zaktualizowano ogłoszenia, wiadomości i zadania domowe.", false);
      }
    } catch (err) {
      if (withFeedback) showDashboardToast(`Nie udało się odświeżyć nowości: ${err.message}`, true);
    }
  }

  /* ==================== ZAKŁADKA: WIADOMOŚCI (ODCZYT, PISANIE, USUWANIE, ZAŁĄCZNIKI) ==================== */
  function setMsgComposeMode(open, preset = null) {
    isComposingMsg = Boolean(open);
    const viewer = $("lib-msg-viewer");
    const form = $("lib-msg-compose");
    if (viewer) viewer.style.display = isComposingMsg ? "none" : "flex";
    if (form) form.style.display = isComposingMsg ? "flex" : "none";

    if (isComposingMsg) {
      setPhoneDetailOpen("messages", true);
      if ($("lib-compose-title")) $("lib-compose-title").textContent = preset?.heading || "Nowa wiadomość";
      if ($("lib-compose-subject")) $("lib-compose-subject").value = preset?.title || "";
      if ($("lib-compose-body")) $("lib-compose-body").value = preset?.content || "";
      if ($("lib-compose-msg")) $("lib-compose-msg").style.display = "none";
      selectedReceiverIds = Array.isArray(preset?.receiverIds) ? preset.receiverIds.slice() : [];
      loadReceiversAndRender(preset?.matchUserName || "");
    }
  }

  async function loadReceiversAndRender(autoMatchName = "") {
    const statusEl = $("lib-recv-status");
    if (!receiversCache) {
      if (statusEl) statusEl.textContent = "Pobieranie listy odbiorców z Librusa...";
      if ($("lib-recv-list")) $("lib-recv-list").innerHTML = `<div class="gh-tp-empty">Ładowanie odbiorców z Librus Synergia...</div>`;
      try {
        const data = await callLibrusWorker("/api/librus/receivers", {}, 35000);
        const recvs = data.receivers || {};
        const totalRecvs = Object.values(recvs).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
        receiversCache = totalRecvs > 0 ? recvs : null;
        if (statusEl) statusEl.textContent = totalRecvs > 0 ? `Załadowano: ${totalRecvs}` : "Brak odbiorców";
        if (totalRecvs === 0) {
          if ($("lib-recv-list")) $("lib-recv-list").innerHTML = `<div class="gh-tp-empty">Nie udało się pobrać listy odbiorców z Librusa. Spróbuj ponownie.</div>`;
          return;
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = "Błąd pobierania odbiorców";
        if ($("lib-recv-list")) $("lib-recv-list").innerHTML = `<div class="gh-tp-empty">${escapeHtml(err.message)}</div>`;
        return;
      }
    }

    // Jeśli kliknięto "Odpowiedz", automatycznie znajdź i zaznacz nadawcę na liście odbiorców!
    if (autoMatchName && selectedReceiverIds.length === 0) {
      const needle = autoMatchName.toLowerCase().trim();
      const all = getAllFlattenedReceivers();
      const found = all.find((r) => r.user.toLowerCase().includes(needle) || needle.includes(r.user.toLowerCase().split("(")[0].trim()));
      if (found) selectedReceiverIds = [found.id];
    }

    renderReceiversPicker();
  }

  function getAllFlattenedReceivers() {
    if (!receiversCache) return [];
    const seen = new Map();
    Object.entries(receiversCache).forEach(([type, list]) => {
      (list || []).forEach((r) => {
        if (!seen.has(r.id)) seen.set(r.id, { ...r, type });
      });
    });
    return Array.from(seen.values()).sort((a, b) => a.user.localeCompare(b.user, "pl"));
  }

  function renderReceiversPicker() {
    const chipsEl = $("lib-recv-chips");
    const listEl = $("lib-recv-list");
    if (!chipsEl || !listEl) return;

    const all = getAllFlattenedReceivers();
    if (selectedReceiverIds.length === 0) {
      chipsEl.innerHTML = `<span class="gh-tp-placeholder">Wybierz odbiorcę z listy poniżej...</span>`;
    } else {
      chipsEl.innerHTML = selectedReceiverIds
        .map((id) => {
          const found = all.find((r) => Number(r.id) === Number(id));
          return `
            <span class="gh-tp-chip">
              <span>${escapeHtml(found ? found.user : `ID #${id}`)}</span>
              <button type="button" class="gh-tp-chip-x" data-rm-recv="${id}">×</button>
            </span>
          `;
        })
        .join("");
    }

    const q = ($("lib-recv-search")?.value || "").toLowerCase().trim();
    const pool = activeRecvCat === "all" ? all : (receiversCache?.[activeRecvCat] || []);
    const filtered = q ? pool.filter((r) => r.user.toLowerCase().includes(q)) : pool;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="gh-tp-empty">Brak pasujących odbiorców w tej kategorii.</div>`;
      return;
    }

    const typeLabels = {
      wychowawca: "Wychowawca",
      nauczyciel: "Nauczyciel",
      pedagog: "Pedagog / Psycholog",
      bibliotekarz: "Biblioteka",
      sekretariat: "Sekretariat",
      admin: "Admin",
      rodzic: "Rodzic",
      uczen: "Uczeń",
    };

    listEl.innerHTML = filtered
      .map((r) => {
        const sel = selectedReceiverIds.includes(Number(r.id));
        return `
          <button type="button" class="gh-tp-item ${sel ? "selected" : ""}" data-recv-id="${r.id}">
            <div class="gh-tp-item-top">
              <span class="gh-tp-name">${sel ? "✓ " : ""}${escapeHtml(r.user)}</span>
              <span class="gh-tp-code">${escapeHtml(typeLabels[r.type] || r.type)}</span>
            </div>
          </button>
        `;
      })
      .join("");
  }

  function renderMessagesList() {
    const listEl = $("lib-msg-list");
    const titleEl = $("lib-msg-folder-title");
    if (!listEl) return;

    const names = { 5: "Odebrane", 6: "Wysłane", 7: "Kosz" };
    if (titleEl) titleEl.textContent = names[activeMsgFolder] || "Wiadomości";

    if ($("lib-msg-folder-select")) $("lib-msg-folder-select").value = String(activeMsgFolder);
    if ($("lib-msg-list-count")) $("lib-msg-list-count").textContent = String((msgFoldersCache[activeMsgFolder] || []).length);

    const query = ($("lib-msg-search")?.value || "").toLowerCase().trim();
    const raw = msgFoldersCache[activeMsgFolder] || [];
    const filtered = query
      ? raw.filter((m) => `${m.user} ${m.title} ${m.date}`.toLowerCase().includes(query))
      : raw;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="lib-empty-mini">Brak wiadomości w tym folderze.</div>`;
      if (!isComposingMsg && $("lib-msg-viewer")) {
        $("lib-msg-viewer").innerHTML = `<div class="lib-empty-box" style="margin:auto;"><strong>Brak wiadomości</strong><span>Kliknij „Napisz”, aby wysłać nową wiadomość przez Librus.</span></div>`;
      }
      return;
    }

    listEl.innerHTML = filtered
      .map((m) => {
        const key = `${m.folderId}:${m.id}`;
        const active = !isComposingMsg && key === selectedMsgKey;
        return `
          <button type="button" class="lib-att-row ${!m.read ? "lib-msg-unread" : ""} ${active ? "active" : ""}" data-msg-id="${escapeHtml(m.id)}" data-msg-folder="${m.folderId}">
            <div class="lib-att-row-top">
              <span class="lib-att-row-subj">${!m.read ? "● " : ""}${escapeHtml(m.title)}</span>
              ${m.hasAttachment ? `<span class="lib-badge">${window.ZSA_ICONS?.paperclip || ""}</span>` : ""}
            </div>
            <div class="lib-att-row-mid">
              <span>${escapeHtml(m.user || "—")}</span>
              <span>• ${escapeHtml(m.date || "")}</span>
            </div>
          </button>
        `;
      })
      .join("");
  }

  async function openMessageDetail(folderId, messageId) {
    setMsgComposeMode(false);
    setPhoneDetailOpen("messages", true);
    const key = `${folderId}:${messageId}`;
    selectedMsgKey = key;
    deleteConfirmMsgId = null;
    renderMessagesList();

    const viewer = $("lib-msg-viewer");
    if (!viewer) return;

    if (msgDetailCache.has(key)) {
      renderMessageDetail(msgDetailCache.get(key));
      return;
    }

    viewer.innerHTML = `<div class="lib-empty-box" style="margin:auto;"><strong>Wczytywanie treści wiadomości...</strong></div>`;
    try {
      const data = await callLibrusWorker("/api/librus/message", { folderId, messageId }, 30000);
      if (data.message) {
        msgDetailCache.set(key, data.message);
        // Oznacz jako przeczytaną lokalnie
        const item = (msgFoldersCache[folderId] || []).find((x) => String(x.id) === String(messageId));
        if (item) item.read = true;
        updateTabCounts();
        renderMessagesList();
        renderMessageDetail(data.message);
      }
    } catch (err) {
      viewer.innerHTML = `<div class="lib-empty-box" style="margin:auto;"><strong>Błąd odczytu wiadomości</strong><span>${escapeHtml(err.message)}</span></div>`;
    }
  }

  function getAttachmentIcon(name) {
    const n = String(name || "").toLowerCase();
    const ic = window.ZSA_ICONS || {};
    if (/\.(png|jpe?g|gif|webp|bmp|svg)$/.test(n)) return ic.image || "";
    if (/\.(pdf|docx?|xlsx?|pptx?|txt|odt)$/.test(n)) return ic.file || "";
    if (/\.(zip|rar|7z)$/.test(n)) return ic.archive || "";
    return ic.paperclip || "";
  }

  function extractFilenameFromHeader(cdHeader, fallbackName) {
    if (!cdHeader) return fallbackName || "zalacznik";
    const utf8Match = cdHeader.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
    if (utf8Match) {
      try { return decodeURIComponent(utf8Match[1].trim()); } catch (_) {}
    }
    const stdMatch = cdHeader.match(/filename\s*=\s*"?([^";\r\n]+)"?/i);
    if (stdMatch && stdMatch[1]) {
      try { return decodeURIComponent(stdMatch[1].trim()); } catch (_) { return stdMatch[1].trim(); }
    }
    return fallbackName || "zalacznik";
  }

  function renderMessageDetail(msg) {
    const viewer = $("lib-msg-viewer");
    if (!viewer || !msg) return;

    const isDelConfirm = deleteConfirmMsgId === String(msg.id);
    const filesHtml =
      Array.isArray(msg.files) && msg.files.length > 0
        ? `
          <div class="lib-msg-files">
            <span class="lib-insp-label">Załączniki (${msg.files.length})</span>
            <div class="lib-msg-files-row">
              ${msg.files
                .map(
                  (f, idx) =>
                    `<button type="button" class="zsa-refresh-btn lib-compact-btn" data-dl-file="${idx}">${getAttachmentIcon(f.name)} ${escapeHtml(f.name)}</button>`
                )
                .join("")}
            </div>
          </div>
        `
        : "";

    const bodyContentHtml = msg.html
      ? `<div class="lib-msg-body-box">${msg.html}</div>`
      : `<div class="lib-msg-body-box is-plain">${escapeHtml(msg.content || "Brak treści.")}</div>`;

    viewer.innerHTML = `
      <div class="lib-insp-top">
        <div class="lib-insp-badges">
          <span class="lib-pill-cyan">${msg.folderId === 6 ? "Wysłana" : msg.folderId === 7 ? "Kosz" : "Odebrana"}</span>
          <span class="lib-insp-date">${escapeHtml(msg.date || "—")}</span>
        </div>
        <h3 class="lib-insp-subject">${escapeHtml(msg.title)}</h3>
        <div class="lib-muted">${msg.folderId === 6 ? "Do" : "Od"}: <strong style="color:#fff;">${escapeHtml(msg.user || "—")}</strong></div>
      </div>

      ${bodyContentHtml}

      ${filesHtml}

      <div class="lib-insp-footer" style="flex-wrap:wrap;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${
            msg.folderId !== 6
              ? `<button type="button" class="dir-open-original-btn lib-compact-btn" id="lib-msg-reply-btn">↩ Odpowiedz</button>`
              : ""
          }
          <button type="button" class="gh-mini-btn danger lib-compact-btn ${isDelConfirm ? "confirming" : ""}" id="lib-msg-delete-btn">
            ${
              Number(msg.folderId) === 7
                ? (isDelConfirm ? "Usunąć trwale z kosza?" : "Usuń trwale")
                : (isDelConfirm ? "Przenieść do kosza?" : "Przenieś do kosza")
            }
          </button>
        </div>
        <a class="tt-back-step-btn lib-compact-btn" href="${escapeHtml(msg.url)}" target="_blank" rel="noopener noreferrer">Otwórz w Synergii ↗</a>
      </div>
    `;

    $("lib-msg-reply-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      const reTitle = /^Re:/i.test(msg.title) ? msg.title : `Re: ${msg.title}`;
      const quoted = `\n\n--- Wiadomość oryginalna (${msg.user}, ${msg.date}) ---\n${msg.content}`;
      setMsgComposeMode(true, {
        heading: `Odpowiedź do: ${msg.user}`,
        title: reTitle,
        content: quoted,
        matchUserName: msg.user,
      });
    });

    $("lib-msg-delete-btn")?.addEventListener("click", async () => {
      touchSessionActivity();
      if (deleteConfirmMsgId !== String(msg.id)) {
        deleteConfirmMsgId = String(msg.id);
        sfx("move");
        renderMessageDetail(msg);
        return;
      }
      deleteConfirmMsgId = null;
      const delBtn = $("lib-msg-delete-btn");
      const isTrash = Number(msg.folderId) === 7;
      if (delBtn) {
        delBtn.disabled = true;
        delBtn.textContent = isTrash ? "Usuwanie..." : "Przenoszenie...";
      }
      try {
        const res = await callLibrusWorker("/api/librus/message/delete", {
          messageId: msg.id,
          folderId: msg.folderId,
        });
        if (Array.isArray(res.items)) {
          msgFoldersCache[msg.folderId] = res.items;
        } else {
          msgFoldersCache[msg.folderId] = (msgFoldersCache[msg.folderId] || []).filter(
            (x) => String(x.id) !== String(msg.id)
          );
        }
        // Jeśli przeniesiono do Kosza (z Odebranych/Wysłanych), wyczyść cache Kosza żeby odświeżył się po przełączeniu
        if (!isTrash) {
          msgFoldersCache[7] = [];
        }
        msgDetailCache.delete(`${msg.folderId}:${msg.id}`);
        selectedMsgKey = "";
        sfx("back");
        showDashboardToast(
          res.message || (isTrash ? "Wiadomość została trwale usunięta z Kosza." : "Wiadomość została przeniesiona do Kosza."),
          false
        );
        updateTabCounts();
        renderMessagesList();
        renderFeedView();
        viewer.innerHTML = `<div class="lib-empty-box" style="margin:auto;"><strong>${isTrash ? "Usunięto trwale z Kosza" : "Przeniesiono do Kosza"}</strong><span>${isTrash ? "Wiadomość została usunięta z Librus Synergia." : "Możesz ją trwale usunąć po przełączeniu folderu na Kosz."}</span></div>`;
      } catch (err) {
        if (delBtn) {
          delBtn.disabled = false;
          delBtn.textContent = isTrash ? "Usuń trwale" : "Przenieś do kosza";
        }
        showDashboardToast(`Błąd usuwania wiadomości: ${err.message}`, true);
      }
    });

    viewer.querySelectorAll("[data-dl-file]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        touchSessionActivity();
        const f = msg.files[Number(btn.getAttribute("data-dl-file"))];
        if (!f) return;
        btn.disabled = true;
        try {
          const res = await fetch(`${LIBRUS_RENDER_API_URL}/api/librus/file`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              login: sessionCreds?.login || "",
              password: sessionCreds?.password || "",
              sessionCookies,
              path: f.path,
              filename: f.name,
            }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const realFilename = extractFilenameFromHeader(
            res.headers.get("Content-Disposition"),
            f.name
          );
          const blob = await res.blob();
          const dlUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = dlUrl;
          a.download = realFilename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
          sfx("select");
        } catch (err) {
          showDashboardToast(`Nie udało się pobrać załącznika: ${err.message}`, true);
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  async function loadMessageFolder(folderId, forceReload = false) {
    activeMsgFolder = folderId;
    setMsgComposeMode(false);
    if (!forceReload && (msgFoldersCache[folderId] || []).length > 0) {
      renderMessagesList();
      return;
    }
    if ($("lib-msg-list")) $("lib-msg-list").innerHTML = `<div class="lib-empty-mini">Pobieranie folderu...</div>`;
    try {
      const data = await callLibrusWorker("/api/librus/messages", { folderId });
      msgFoldersCache[folderId] = data.items || [];
      updateTabCounts();
      renderMessagesList();
    } catch (err) {
      showDashboardToast(`Nie udało się pobrać wiadomości: ${err.message}`, true);
      renderMessagesList();
    }
  }

  /* ==================== ZAKŁADKA: OGŁOSZENIA (POSEGREGOWANE WG MIESIĘCY) ==================== */
  function formatAnnouncementHtml(rawText) {
    const safe = escapeHtml(String(rawText || "Brak treści."))
      .replace(/\r\n?/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    // Zamień linki http(s):// na klikalne odnośniki
    const linked = safe.replace(
      /(https?:\/\/[^\s<]+)/gi,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    );

    // Zbuduj czyste akapity zamiast jednego zbitego bloku
    return linked
      .split(/\n{2,}/)
      .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
      .join("");
  }

  function renderAnnouncementsView() {
    const listEl = $("lib-ann-list");
    const inspEl = $("lib-ann-inspector");
    if (!listEl || !inspEl) return;

    const q = ($("lib-ann-search")?.value || "").toLowerCase().trim();
    const sortDir = $("lib-ann-sort")?.value || "newest";
    const all = (librusData?.announcements || []).map((a, origIdx) => ({ ...a, _origIdx: origIdx }));

    if ($("lib-ann-cat-select")) $("lib-ann-cat-select").value = activeAnnCat;

    const filtered = all
      .filter((a) => {
        if (activeAnnCat !== "all" && classifyAnnouncementCategory(a) !== activeAnnCat) return false;
        if (q && !`${a.title} ${a.user} ${a.date} ${a.content}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const ka = parseDateSortKey(a.date || "");
        const kb = parseDateSortKey(b.date || "");
        return sortDir === "oldest" ? ka.localeCompare(kb) : kb.localeCompare(ka);
      });

    if ($("lib-ann-badge")) $("lib-ann-badge").textContent = String(filtered.length);

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="lib-empty-mini">Brak pasujących ogłoszeń.</div>`;
      inspEl.innerHTML = `<div class="lib-empty-box" style="margin:auto;"><strong>Brak ogłoszeń</strong><span>Zmień filtr wyszukiwania lub odśwież dane z Librusa.</span></div>`;
      return;
    }

    if (!filtered.some((a) => a._origIdx === selectedAnnIdx)) {
      selectedAnnIdx = filtered[0]._origIdx;
    }

    const groups = new Map();
    filtered.forEach((a) => {
      const grp = formatMonthHeaderPl(a.date || "");
      if (!groups.has(grp)) groups.set(grp, []);
      groups.get(grp).push(a);
    });

    if ($("lib-ann-summary")) {
      $("lib-ann-summary").textContent = `${filtered.length} ogłoszeń • ${groups.size} mies.`;
    }

    let listHtml = "";
    groups.forEach((items, monthLabel) => {
      listHtml += `<div class="lib-group-divider"><span>${escapeHtml(monthLabel)}</span><strong>${items.length}</strong></div>`;
      listHtml += items
        .map((a) => {
          const origTitle = String(a.title || "(Ogłoszenie)");
          const preview = String(a.content || "").replace(/\s+/g, " ").trim().slice(0, 82);
          return `
            <button type="button" class="lib-att-row lib-ann-row ${a._origIdx === selectedAnnIdx ? "active" : ""}" data-ann-idx="${a._origIdx}">
              <div class="lib-att-row-top">
                <span class="lib-att-row-subj">${escapeHtml(origTitle)}</span>
              </div>
              <div class="lib-att-row-mid">
                <span>${escapeHtml(a.user || "Szkoła")}</span>
                <span>• ${escapeHtml(String(a.date || "").slice(0, 10))}</span>
              </div>
              ${preview ? `<div class="lib-att-row-topic">${escapeHtml(preview)}${(a.content || "").length > 82 ? "…" : ""}</div>` : ""}
            </button>
          `;
        })
        .join("");
    });
    listEl.innerHTML = listHtml;

    const active = filtered.find((a) => a._origIdx === selectedAnnIdx) || filtered[0];
    inspEl.innerHTML = `
      <div class="lib-insp-top">
        <div class="lib-insp-badges">
          <span class="lib-feed-pill kind-announcement">OGŁOSZENIE SZKOLNE</span>
          <span class="lib-insp-date">${escapeHtml(active.date || "—")}</span>
        </div>
        <h3 class="lib-insp-subject">${escapeHtml(active.title || "(Ogłoszenie)")}</h3>
        <div class="lib-ann-meta-bar">
          <span>Autor: <strong>${escapeHtml(active.user || "Szkoła")}</strong></span>
          <span>Okres: <strong>${escapeHtml(formatMonthHeaderPl(active.date || ""))}</strong></span>
        </div>
      </div>
      <div class="lib-msg-body-box lib-ann-body">${formatAnnouncementHtml(active.content)}</div>
    `;
  }

  /* ==================== ZAKŁADKA: ZADANIA DOMOWE (DO WYKONANIA / WYKONANE) ==================== */
  function isHomeworkDone(hw) {
    return /wykon|oddan|ocen|zaliczo|sprawdzon/i.test(String(hw?.status || ""));
  }

  function renderHomeworkView() {
    const listEl = $("lib-hw-list");
    const inspEl = $("lib-hw-inspector");
    const subjSel = $("lib-hw-subj-filter");
    if (!listEl || !inspEl) return;

    if ($("lib-hw-status-select")) $("lib-hw-status-select").value = activeHwStatusFilter;

    const hwSubjects = librusData?.homeworkSubjects || [];
    if (subjSel && subjSel.options.length <= 1 && hwSubjects.length > 0) {
      subjSel.innerHTML =
        `<option value="-1">Wszystkie przedmioty</option>` +
        hwSubjects.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
    }

    const rawList = librusData?.homework || [];
    const filtered = rawList.filter((h) => {
      const done = isHomeworkDone(h);
      if (activeHwStatusFilter === "urgent") return isHomeworkUrgent(h);
      if (activeHwStatusFilter === "todo") return !done;
      if (activeHwStatusFilter === "done") return done;
      return true;
    });

    if ($("lib-hw-badge")) $("lib-hw-badge").textContent = String(filtered.length);

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="lib-empty-mini">Brak zadań domowych w tym filtrze.</div>`;
      inspEl.innerHTML = `
        <div class="lib-empty-box" style="margin:auto;">
          <strong>Brak zadań domowych</strong>
          <span>Tutaj wyświetlane są wyłącznie prawdziwe zadania z zakładki „Zadania domowe” w Librusie (bez sprawdzianów i kartkówek). Zmień zakres dat powyżej lub otwórz Synergię.</span>
        </div>
      `;
      return;
    }

    if (!filtered.some((h) => String(h.id) === String(selectedHwId))) {
      selectedHwId = String(filtered[0].id);
    }

    const todoList = filtered
      .filter((h) => !isHomeworkDone(h))
      .sort((a, b) => parseDateSortKey(a.to || "9999").localeCompare(parseDateSortKey(b.to || "9999")));
    const doneList = filtered
      .filter((h) => isHomeworkDone(h))
      .sort((a, b) => parseDateSortKey(b.to || "").localeCompare(parseDateSortKey(a.to || "")));

    const renderHwRow = (h) => {
      const done = isHomeworkDone(h);
      const active = String(h.id) === String(selectedHwId);
      const dl = computeDeadlineBadge(h.to, done);
      return `
        <button type="button" class="lib-att-row ${done ? "is-u" : "is-s"} ${active ? "active" : ""}" data-hw-id="${escapeHtml(h.id)}">
          <div class="lib-att-row-top">
            <span class="lib-att-row-subj">${escapeHtml(h.subject || "Przedmiot")}</span>
            <span class="lib-deadline-badge ${dl.cls}">${escapeHtml(dl.text)}</span>
          </div>
          <div class="lib-att-row-topic" style="color:#f5f9ff;font-weight:500;">${escapeHtml(h.title || "Zadanie domowe")}</div>
          <div class="lib-att-row-mid">
            <span>Termin: ${escapeHtml(h.to || "—")}</span>
            <span>• ${escapeHtml(h.user || "Nauczyciel")}</span>
          </div>
        </button>
      `;
    };

    let html = "";
    if (todoList.length > 0) {
      html += `<div class="lib-group-divider is-todo"><span>Do wykonania</span><strong>${todoList.length}</strong></div>`;
      html += todoList.map(renderHwRow).join("");
    }
    if (doneList.length > 0) {
      html += `<div class="lib-group-divider is-done"><span>Wykonane / Ocenione</span><strong>${doneList.length}</strong></div>`;
      html += doneList.map(renderHwRow).join("");
    }
    listEl.innerHTML = html;

    const activeBase = filtered.find((h) => String(h.id) === String(selectedHwId)) || filtered[0];
    if (hwDetailCache.has(String(activeBase.id))) {
      renderHomeworkInspector(activeBase, hwDetailCache.get(String(activeBase.id)));
    } else {
      openHomeworkDetail(activeBase.id);
    }
  }

  function renderHomeworkInspector(base, detail) {
    const inspEl = $("lib-hw-inspector");
    if (!inspEl) return;

    const done = isHomeworkDone(detail) || isHomeworkDone(base);
    const dl = computeDeadlineBadge(detail.to || base.to, done);
    const hwUrl = detail.url || base.url || "https://synergia.librus.pl/moje_zadania";

    inspEl.innerHTML = `
      <div class="lib-insp-top">
        <div class="lib-insp-badges">
          <span class="lib-feed-pill kind-homework">${escapeHtml(detail.subject || base.subject || "Zadanie")}</span>
          <span class="lib-deadline-badge ${dl.cls}">${escapeHtml(dl.text)}</span>
          ${detail.status || base.status ? `<span class="lib-badge">${escapeHtml(detail.status || base.status)}</span>` : ""}
        </div>
        <h3 class="lib-insp-subject">${escapeHtml(detail.title || base.title || "Zadanie domowe")}</h3>
      </div>

      <div class="lib-insp-meta-grid">
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Nauczyciel</span><strong>${escapeHtml(detail.user || base.user || "—")}</strong></div>
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Termin wykonania</span><strong>${escapeHtml(detail.to || base.to || "—")}</strong></div>
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Data dodania</span><strong>${escapeHtml(detail.from || base.from || "—")}</strong></div>
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Kategoria</span><strong>${escapeHtml(detail.type || base.type || "Zadanie domowe")}</strong></div>
      </div>

      <div class="lib-msg-body-box">
        ${detail.html ? detail.html : `<div style="white-space:pre-line;">${escapeHtml(detail.content || "Brak dodatkowego opisu zadania.")}</div>`}
      </div>

      <div class="lib-hw-submit-box">
        <span class="lib-insp-label">Prześlij rozwiązanie zadania</span>
        <textarea id="lib-hw-answer-input" class="tch-search-input lib-compose-textarea" rows="4" placeholder="Wpisz odpowiedź tekstową (jeśli Librus wymaga pliku, automatycznie przekieruje Cię do strony zadania)..."></textarea>
        <div id="lib-hw-submit-msg" class="lib-status-msg" style="display:none;"></div>
        <div class="gh-btn-row">
          <button type="button" class="dir-open-original-btn lib-compact-btn" id="lib-hw-submit-btn">Prześlij rozwiązanie</button>
          <a class="tt-back-step-btn lib-compact-btn" href="${escapeHtml(hwUrl)}" target="_blank" rel="noopener noreferrer">Prześlij plik w Synergii ↗</a>
        </div>
      </div>
    `;

    $("lib-hw-submit-btn")?.addEventListener("click", async () => {
      touchSessionActivity();
      const answer = ($("lib-hw-answer-input")?.value || "").trim();
      const msgEl = $("lib-hw-submit-msg");
      const btn = $("lib-hw-submit-btn");

      if (!answer) {
        if (msgEl) {
          msgEl.className = "lib-status-msg lib-status-err";
          msgEl.textContent = "Wpisz treść rozwiązania lub kliknij „Prześlij plik w Synergii ↗”.";
          msgEl.style.display = "block";
        }
        return;
      }

      btn.disabled = true;
      btn.textContent = "Wysyłanie...";
      try {
        const res = await callLibrusWorker("/api/librus/homework/submit", { id: base.id, answer });
        if (res.ok && res.submitted) {
          sfx("select");
          if (msgEl) {
            msgEl.className = "lib-status-msg lib-status-info";
            msgEl.textContent = `✓ ${res.message}`;
            msgEl.style.display = "block";
          }
          showDashboardToast(res.message, false);
        } else {
          sfx("back");
          const targetUrl = res.fallbackUrl || hwUrl;
          if (msgEl) {
            msgEl.className = "lib-status-msg lib-status-err";
            msgEl.textContent = res.message || "Przekierowanie do Librus Synergia...";
            msgEl.style.display = "block";
          }
          window.open(targetUrl, "_blank", "noopener,noreferrer");
        }
      } catch (err) {
        sfx("back");
        if (msgEl) {
          msgEl.className = "lib-status-msg lib-status-err";
          msgEl.textContent = `${err.message} — otwieram sekcję Zadania Domowe w Synergii.`;
          msgEl.style.display = "block";
        }
        window.open(hwUrl, "_blank", "noopener,noreferrer");
      } finally {
        btn.disabled = false;
        btn.textContent = "Prześlij rozwiązanie";
      }
    });
  }

  /* ==================== KLASYFIKATORY KATEGORII (OCENY / OGŁOSZENIA / ZADANIA) ==================== */
  function classifyGradeCategoryGroup(catName, weight) {
    const c = String(catName || "").toLowerCase();
    const w = Number(weight) || 0;
    if (/sprawdz|klasówk|prac[aey]\s*klasow|egzamin|test\s*podsum|dyrektor/i.test(c) || w >= 5) return "exam";
    if (/kartków|kartkow|test|quiz|wejściów/i.test(c)) return "quiz";
    if (/odpowied|ustn|recytac|czytani/i.test(c)) return "oral";
    if (/aktywn|domow|ćwicz|cwicz|zeszyt|projekt|referat|prezentac|praca\s*na\s*lekcji/i.test(c) || w === 1) return "work";
    return "other";
  }

  function classifyAnnouncementCategory(ann) {
    const hay = `${ann?.title || ""} ${ann?.content || ""} ${ann?.user || ""}`.toLowerCase();
    if (/pilne|zmian|odwoł|zastępst|zwoln|ewakuac|zakaz|zarządzen|regulamin|mundur|wind/i.test(hay)) return "urgent";
    if (/konkurs|olimpiad|wycieczk|wyjazd|apel|spotkan|koło|warsztat|andrzejk|zbiórk|turniej|wydarzen/i.test(hay)) return "events";
    return "school";
  }

  function isHomeworkUrgent(hw) {
    if (isHomeworkDone(hw)) return false;
    const key = parseDateSortKey(hw?.to || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((new Date(key + "T00:00:00") - today) / 86400000);
    return diff <= 3;
  }

  /* ==================== OCENY, FREKWENCJA, TEMATY, WYKAZ % ==================== */
  function renderGradeTile(g, showCat) {
    const val = g.grade ?? g.value ?? "—";
    const cat = g.category || "Inne / Brak kategorii";
    return `
      <div class="lib-grade-tile">
        <div class="lib-grade-score ${gradeColorClass(val)}">${escapeHtml(String(val))}</div>
        <div class="lib-grade-info">
          <div class="lib-grade-row-top">
            ${showCat ? `<span class="lib-grade-cat">${escapeHtml(cat)}</span>` : `<span class="lib-grade-date">${escapeHtml(g.date || "Brak daty")}</span>`}
            <div class="lib-grade-tags">
              ${g.isNewSinceLogin ? `<span class="lib-new-grade-pill">NOWA</span>` : ""}
              ${g.weight ? `<span class="lib-w-pill">Waga ${escapeHtml(String(g.weight))}</span>` : ""}
              ${g.semesterLabel ? `<span class="lib-sem-tag">${escapeHtml(g.semesterLabel.replace("Semestr ", "S"))}</span>` : ""}
            </div>
          </div>
          <div class="lib-grade-meta">
            ${showCat && g.date ? `<span>${escapeHtml(g.date)}</span>` : ""}
            ${g.teacher ? `<span>${escapeHtml(g.teacher)}</span>` : ""}
          </div>
          ${g.comment ? `<div class="lib-grade-comment">${escapeHtml(g.comment)}</div>` : ""}
        </div>
      </div>
    `;
  }

  function parseLibrusGradeNumeric(rawVal) {
    const clean = String(rawVal || "").trim().replace("−", "-").replace(/\s+/g, "");
    const m = clean.match(/^([1-6])([+-])?$/);
    if (!m) return null;
    const base = parseInt(m[1], 10);
    if (m[2] === "+") return Math.min(6, base + 0.5);
    if (m[2] === "-") return Math.max(1, base - 0.2);
    return base;
  }

  function renderOverallGradesSummary(subjects, semFilter) {
    const barEl = $("lib-grade-overall-bar");
    const labelEl = $("lib-grade-overall-label");
    const valEl = $("lib-grade-overall-val");
    const badgeEl = $("lib-grade-overall-badge");
    const metaEl = $("lib-grade-overall-meta");
    if (!barEl || !valEl) return;

    const subjAverages = [];
    let weightedSum = 0;
    let weightTotal = 0;
    let totalGradesCount = 0;

    subjects.forEach((s) => {
      const semGrades = s.grades.filter((g) => {
        if (semFilter !== "ALL" && !String(g.semesterLabel || "").includes(semFilter)) return false;
        return true;
      });

      let sWeighted = 0;
      let sWeight = 0;
      semGrades.forEach((g) => {
        const num = parseLibrusGradeNumeric(g.grade ?? g.value);
        if (num === null) return;
        const w = Math.max(1, Number(g.weight) || 1);
        sWeighted += num * w;
        sWeight += w;
        weightedSum += num * w;
        weightTotal += w;
        totalGradesCount++;
      });

      let subjAvg = null;
      if (semFilter === "1" && s.semAverages?.[0]) subjAvg = s.semAverages[0];
      else if (semFilter === "2" && s.semAverages?.[1]) subjAvg = s.semAverages[1];
      else if (semFilter === "ALL") {
        const validSems = (s.semAverages || []).filter((v) => typeof v === "number");
        if (validSems.length > 0) subjAvg = validSems[validSems.length - 1];
        else if (s.fallbackAvg) subjAvg = s.fallbackAvg;
      }
      if (subjAvg === null && sWeight > 0) {
        subjAvg = sWeighted / sWeight;
      }
      if (subjAvg !== null) subjAverages.push(subjAvg);
    });

    if (subjAverages.length === 0 && weightTotal === 0) {
      barEl.style.display = "none";
      return;
    }

    const overallSubjAvg = subjAverages.length > 0
      ? subjAverages.reduce((a, b) => a + b, 0) / subjAverages.length
      : weightedSum / weightTotal;
    const allGradesWeighted = weightTotal > 0 ? weightedSum / weightTotal : overallSubjAvg;

    barEl.style.display = "flex";
    if (labelEl) {
      labelEl.textContent = semFilter === "1"
        ? "Średnia ogólna — Semestr 1"
        : semFilter === "2"
          ? "Średnia ogólna — Semestr 2"
          : "Średnia ogólna (bieżące półrocze)";
    }
    valEl.textContent = overallSubjAvg.toFixed(2);

    if (badgeEl) {
      if (overallSubjAvg >= 4.75) {
        badgeEl.textContent = "Świadectwo z paskiem";
        badgeEl.style.display = "inline-flex";
      } else {
        badgeEl.style.display = "none";
      }
    }
    if (metaEl) {
      metaEl.textContent = `Przedmioty ze średnią: ${subjAverages.length} • Śr. ważona wszystkich ocen (${totalGradesCount}): ${allGradesWeighted.toFixed(2)}`;
    }
  }

  function renderGradesView() {
    const subjects = extractNormalizedSubjects(librusData?.grades || []);
    const listEl = $("lib-grade-subjects-list");
    const detailEl = $("lib-grades-detail-body");
    const stripEl = $("lib-grade-quick-strip");
    if ($("lib-grade-subj-count")) $("lib-grade-subj-count").textContent = String(subjects.length);
    if (!listEl || !detailEl) return;

    if (subjects.length === 0) {
      listEl.innerHTML = `<div class="lib-empty-mini">Brak ocen</div>`;
      detailEl.innerHTML = `<div class="lib-empty-box"><strong>Brak ocen w dzienniku</strong></div>`;
      if (stripEl) stripEl.innerHTML = "";
      if ($("lib-grade-overall-bar")) $("lib-grade-overall-bar").style.display = "none";
      return;
    }

    if (!subjects.some((s) => s.name === selectedGradeSubject)) selectedGradeSubject = subjects[0].name;

    listEl.innerHTML = subjects
      .map((s) => `
          <button type="button" class="lib-master-item lib-master-min ${s.name === selectedGradeSubject ? "active" : ""}" data-grade-subj="${escapeHtml(s.name)}">
            <div class="lib-master-top">
              <span class="lib-master-name">${escapeHtml(s.name)}</span>
              <span class="lib-master-count">${s.grades.length}</span>
            </div>
            <div class="lib-master-min-avg">${escapeHtml(s.averages || "Brak średniej")}</div>
          </button>
        `)
      .join("");

    const activeSubj = subjects.find((s) => s.name === selectedGradeSubject) || subjects[0];
    if ($("lib-grade-active-subject")) $("lib-grade-active-subject").textContent = activeSubj.name;
    if ($("lib-grade-active-avg")) $("lib-grade-active-avg").textContent = activeSubj.averages || `Ocen: ${activeSubj.grades.length}`;

    if ($("lib-grade-cat-group-select")) $("lib-grade-cat-group-select").value = activeGradeCatGroup;
    const semFilter = $("lib-grade-sem-filter")?.value || "ALL";
    renderOverallGradesSummary(subjects, semFilter);
    const sortMode = $("lib-grade-sort")?.value || "category";
    const visibleGrades = activeSubj.grades.filter((g) => {
      const c = g.category || "Inne / Brak kategorii";
      if (activeGradeCatGroup !== "all" && classifyGradeCategoryGroup(c, g.weight) !== activeGradeCatGroup) return false;
      if (semFilter !== "ALL" && !String(g.semesterLabel || "").includes(semFilter)) return false;
      return true;
    });

    if (stripEl) {
      stripEl.innerHTML = visibleGrades
        .map((g) => `<span class="lib-strip-chip ${gradeColorClass(g.grade ?? g.value)}" title="${escapeHtml(`${g.category || "Ocena"} • Waga ${g.weight || 1}`)}">${escapeHtml(String(g.grade ?? g.value ?? "—"))}</span>`)
        .join("");
    }

    if (visibleGrades.length === 0) {
      detailEl.innerHTML = `<div class="lib-empty-box"><strong>Brak ocen w wybranej kategorii</strong></div>`;
      return;
    }

    if (sortMode === "category") {
      const byCat = {};
      visibleGrades.forEach((g) => {
        const cat = g.category || "Inne / Brak kategorii";
        if (!byCat[cat]) byCat[cat] = [];
        byCat[cat].push(g);
      });
      detailEl.innerHTML = Object.entries(byCat)
        .sort(([a], [b]) => a.localeCompare(b, "pl"))
        .map(([cat, list]) => {
          const sorted = [...list].sort((a, b) => parseDateSortKey(b.date).localeCompare(parseDateSortKey(a.date)));
          return `<div class="lib-cat-section"><div class="lib-cat-header"><span>${escapeHtml(cat)}</span><span class="lib-cat-count">${sorted.length}</span></div><div class="lib-grades-grid">${sorted.map((g) => renderGradeTile(g, false)).join("")}</div></div>`;
        })
        .join("");
    } else {
      const sorted = [...visibleGrades].sort((a, b) => {
        if (sortMode === "weight") {
          const diff = Number(b.weight || 0) - Number(a.weight || 0);
          if (diff !== 0) return diff;
        }
        return parseDateSortKey(b.date).localeCompare(parseDateSortKey(a.date));
      });
      detailEl.innerHTML = `<div class="lib-grades-grid">${sorted.map((g) => renderGradeTile(g, true)).join("")}</div>`;
    }
  }

  function renderAttendanceInspector(item) {
    const panel = $("lib-att-inspector");
    if (!panel) return;
    if (!item) {
      panel.innerHTML = `<div class="lib-empty-box" style="margin:auto;"><strong>Wybierz wpis z listy po lewej</strong></div>`;
      return;
    }
    const cls = classifyAbsence(item);
    const badgeClass = cls === "nb" ? "lib-b-nb" : cls === "u" ? "lib-b-u" : cls === "s" ? "lib-b-s" : cls === "zw" ? "lib-b-zw" : "";
    const detailUrl = item.url || `https://synergia.librus.pl/przegladaj_nb/szczegoly/${item.id}`;
    panel.innerHTML = `
      <div class="lib-insp-top">
        <div class="lib-insp-badges">
          <span class="lib-badge ${badgeClass}">${escapeHtml(item.type || "Wpis")}</span>
          <span class="lib-pill-cyan">Lekcja ${escapeHtml(String(item.lesson || "—"))}</span>
          <span class="lib-insp-date">${escapeHtml(item.date || "—")}</span>
        </div>
        <h3 class="lib-insp-subject">${escapeHtml(item.subject || "Przedmiot")}</h3>
      </div>
      <div class="lib-insp-topic-card">
        <span class="lib-insp-label">Zrealizowany temat zajęć</span>
        <div class="lib-insp-topic-text">${item.extractedTopic ? escapeHtml(item.extractedTopic) : `<span class="lib-topic-empty">Nauczyciel nie wpisał tematu zajęć.</span>`}</div>
      </div>
      <div class="lib-insp-meta-grid">
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Nauczyciel</span><strong>${escapeHtml(item.teacher || "—")}</strong></div>
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Data dodania</span><strong>${escapeHtml(item.addedAt || "—")}</strong></div>
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Dodał</span><strong>${escapeHtml(item.addedBy || "—")}</strong></div>
        <div class="lib-insp-meta-item"><span class="lib-insp-label">Wycieczka</span><strong>${escapeHtml(item.trip || "Nie")}</strong></div>
      </div>
      ${item.extractedComment ? `<div class="lib-insp-comment"><span class="lib-insp-label">Komentarz</span><div>${escapeHtml(item.extractedComment)}</div></div>` : ""}
      <div class="lib-insp-footer">
        <span class="lib-muted">ID wpisu: #${escapeHtml(String(item.id))}</span>
        <a class="dir-open-original-btn lib-compact-btn" href="${escapeHtml(detailUrl)}" target="_blank" rel="noopener noreferrer">Otwórz w Synergii ↗</a>
      </div>
    `;
  }

  function renderAttendanceView() {
    const allAbsences = librusData?.absences || [];
    const query = ($("lib-att-search")?.value || "").toLowerCase().trim();
    let nbTotal = 0, uTotal = 0, sTotal = 0, zwTotal = 0, topicsTotal = 0;
    allAbsences.forEach((item) => {
      const cls = classifyAbsence(item);
      if (cls === "nb") nbTotal++;
      else if (cls === "u") uTotal++;
      else if (cls === "s") sTotal++;
      else if (cls === "zw") zwTotal++;
      if (item.extractedTopic) topicsTotal++;
    });

    if ($("lib-att-filter-select")) $("lib-att-filter-select").value = quickStatFilter;
    if ($("lib-att-summary-mini")) {
      $("lib-att-summary-mini").textContent = `nb: ${nbTotal} • uspr.: ${uTotal} • spóźn.: ${sTotal} • z tematem: ${topicsTotal}`;
    }

    const filtered = allAbsences.filter((item) => {
      const cls = classifyAbsence(item);
      if (quickStatFilter === "topic" && !item.extractedTopic) return false;
      if (["nb", "u", "s", "zw"].includes(quickStatFilter) && cls !== quickStatFilter) return false;
      if (query && !JSON.stringify(item).toLowerCase().includes(query)) return false;
      return true;
    });

    const listEl = $("lib-att-list");
    if (!listEl) return;
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="lib-empty-mini">Brak wpisów dla wybranego filtra.</div>`;
      renderAttendanceInspector(null);
      return;
    }

    if (!filtered.some((x) => String(x.id) === String(selectedAbsenceId))) selectedAbsenceId = String(filtered[0].id);

    listEl.innerHTML = filtered
      .map((item) => {
        const cls = classifyAbsence(item);
        const tone = cls === "nb" ? "is-nb" : cls === "u" ? "is-u" : cls === "s" ? "is-s" : cls === "zw" ? "is-zw" : "";
        const badgeClass = cls === "nb" ? "lib-b-nb" : cls === "u" ? "lib-b-u" : cls === "s" ? "lib-b-s" : cls === "zw" ? "lib-b-zw" : "";
        return `
          <button type="button" class="lib-att-row ${tone} ${String(item.id) === String(selectedAbsenceId) ? "active" : ""}" data-abs-id="${escapeHtml(String(item.id))}">
            <div class="lib-att-row-top"><span class="lib-att-row-subj">${escapeHtml(item.subject || "Przedmiot")}</span><span class="lib-badge ${badgeClass}">${escapeHtml(item.type || "Wpis")}</span></div>
            <div class="lib-att-row-mid"><span>${escapeHtml(item.date || "—")}</span><span>• Lek. ${escapeHtml(String(item.lesson || "—"))}</span></div>
            <div class="lib-att-row-topic">${item.extractedTopic ? escapeHtml(item.extractedTopic) : "<em>Brak tematu</em>"}</div>
          </button>
        `;
      })
      .join("");

    renderAttendanceInspector(filtered.find((x) => String(x.id) === String(selectedAbsenceId)) || filtered[0]);
  }

  function setAttendanceSubMode(mode, withSound = true) {
    attSubMode = mode === "topics" ? "topics" : "entries";
    if (withSound) sfx("move");
    $("lib-att-mode-entries")?.classList.toggle("active", attSubMode === "entries");
    $("lib-att-mode-topics")?.classList.toggle("active", attSubMode === "topics");
    if ($("lib-att-entries-view")) {
      $("lib-att-entries-view").style.display = attSubMode === "entries" ? "grid" : "none";
      $("lib-att-entries-view").classList.toggle("is-att-hidden", attSubMode !== "entries");
    }
    if ($("lib-att-topics-view")) {
      $("lib-att-topics-view").style.display = attSubMode === "topics" ? "grid" : "none";
      $("lib-att-topics-view").classList.toggle("is-att-hidden", attSubMode !== "topics");
    }
    if (attSubMode === "topics") renderTopicsView();
    else renderAttendanceView();
  }

  function renderTopicsView() {
    const absences = (librusData?.absences || []).filter((item) => Boolean(item.extractedTopic));
    const query = ($("lib-att-search")?.value || "").toLowerCase().trim();
    const subjListEl = $("lib-topic-subjects-list");
    const detailEl = $("lib-topics-detail-body");
    if (!subjListEl || !detailEl) return;

    const countsBySubj = {};
    absences.forEach((item) => { const s = item.subject || "Inny przedmiot"; countsBySubj[s] = (countsBySubj[s] || 0) + 1; });
    const subjects = Object.keys(countsBySubj).sort((a, b) => a.localeCompare(b, "pl"));
    if ($("lib-topic-subj-count")) $("lib-topic-subj-count").textContent = String(subjects.length);
    if (selectedTopicSubject !== "ALL" && !countsBySubj[selectedTopicSubject]) selectedTopicSubject = "ALL";

    subjListEl.innerHTML =
      `<button type="button" class="lib-master-item ${selectedTopicSubject === "ALL" ? "active" : ""}" data-topic-subj="ALL"><div class="lib-master-top"><span class="lib-master-name">Wszystkie przedmioty</span><span class="lib-master-count">${absences.length}</span></div></button>` +
      subjects.map((s) => `<button type="button" class="lib-master-item ${selectedTopicSubject === s ? "active" : ""}" data-topic-subj="${escapeHtml(s)}"><div class="lib-master-top"><span class="lib-master-name">${escapeHtml(s)}</span><span class="lib-master-count">${countsBySubj[s]}</span></div></button>`).join("");

    const visible = absences.filter((item) => {
      const cls = classifyAbsence(item);
      if (["nb", "u", "s", "zw"].includes(quickStatFilter) && cls !== quickStatFilter) return false;
      if (selectedTopicSubject !== "ALL" && (item.subject || "Inny przedmiot") !== selectedTopicSubject) return false;
      if (query && !`${item.subject || ""} ${item.extractedTopic || ""} ${item.date || ""} ${item.teacher || ""}`.toLowerCase().includes(query)) return false;
      return true;
    });

    if ($("lib-topic-active-subject")) $("lib-topic-active-subject").textContent = selectedTopicSubject === "ALL" ? "Wszystkie odczytane tematy" : selectedTopicSubject;
    if ($("lib-topic-active-count")) $("lib-topic-active-count").textContent = String(visible.length);

    detailEl.innerHTML = visible.length === 0
      ? `<div class="lib-empty-box"><strong>Brak tematów dla wybranych filtrów</strong></div>`
      : visible.map((it) => {
          const cls = classifyAbsence(it);
          const badgeClass = cls === "nb" ? "lib-b-nb" : cls === "u" ? "lib-b-u" : cls === "s" ? "lib-b-s" : cls === "zw" ? "lib-b-zw" : "";
          const detailUrl = it.url || `https://synergia.librus.pl/przegladaj_nb/szczegoly/${it.id}`;
          return `<div class="lib-topic-row"><div class="lib-topic-row-top"><span><strong class="lib-topic-date">${escapeHtml(it.date || "—")}</strong> • Lek. ${escapeHtml(String(it.lesson || "—"))} ${selectedTopicSubject === "ALL" ? `• <strong style="color:#fff;">${escapeHtml(it.subject || "")}</strong>` : ""} • ${escapeHtml(it.teacher || "—")}</span><span class="lib-topic-row-actions"><span class="lib-badge ${badgeClass}">${escapeHtml(it.type || "Wpis")}</span><a class="lib-synergia-btn" href="${escapeHtml(detailUrl)}" target="_blank" rel="noopener noreferrer">↗</a></span></div><div class="lib-topic-val">${escapeHtml(it.extractedTopic)}</div></div>`;
        }).join("");
  }

  function computeMarginForThreshold(presences, total, thresholdRatio) {
    if (!total || total <= 0) return { ok: true, canSkip: 0, mustAttend: 0 };
    if (presences / total >= thresholdRatio) return { ok: true, canSkip: Math.max(0, Math.floor(presences / thresholdRatio - total)), mustAttend: 0 };
    return { ok: false, canSkip: 0, mustAttend: Math.max(1, Math.ceil((thresholdRatio * total - presences) / (1 - thresholdRatio))) };
  }

  function percentToneClass(pct) {
    if (pct === null || pct === undefined || Number.isNaN(pct)) return "lib-g-neutral";
    if (pct >= 80) return "lib-g-high";
    if (pct >= 60) return "lib-g-good";
    if (pct >= 50) return "lib-g-mid";
    return "lib-g-low";
  }

  function renderAttendanceStatsView() {
    const kpiEl = $("lib-stats-kpis");
    const tbodyEl = $("lib-stats-tbody");
    const noteEl = $("lib-stats-note");
    const summary = librusData?.attendanceSummary || null;
    if ($("lib-count-stats")) {
      $("lib-count-stats").textContent =
        summary?.overallPercent != null ? `${summary.overallPercent.toFixed(1)}%` : "—";
    }
    if (!kpiEl || !tbodyEl) return;

    if (!summary || !summary.available) {
      kpiEl.innerHTML = `<div class="lib-stat-kpi warn" style="grid-column: 1 / -1;"><span>Pełny wykaz frekwencji</span><strong>Niedostępny w tej sesji</strong></div>`;
      tbodyEl.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:22px;">Brak szczegółowego wykazu.</td></tr>`;
      return;
    }

    const overallPct = summary.overallPercent ?? 0;
    const m50 = computeMarginForThreshold(summary.presences, summary.total, 0.5);
    const m80 = computeMarginForThreshold(summary.presences, summary.total, 0.8);
    const perfectCount = Array.isArray(summary.perfectMonths) ? summary.perfectMonths.length : 0;

    kpiEl.innerHTML = `
      <div class="lib-stat-kpi main ${overallPct < 50 ? "danger" : overallPct >= 80 ? "ok" : ""}">
        <span>Ogólna frekwencja</span>
        <strong>${overallPct.toFixed(2)}%</strong>
        <small>${m80.ok ? `Zapas do 80%: ${m80.canSkip} lek.` : `Do 80% brakuje: ${m80.mustAttend} ob.`}</small>
      </div>
      <div class="lib-stat-kpi">
        <span>Obecności (ob + s)</span>
        <strong style="color:#4ef2a8;">${summary.presences}</strong>
        <small>z ${summary.total} lekcji</small>
      </div>
      <div class="lib-stat-kpi">
        <span>Nieobecności (nb / uspr.)</span>
        <strong style="color:#ff8e99;">${summary.absencesTotal}</strong>
        <small>nb: ${summary.nb} • uspr.: ${summary.u}</small>
      </div>
      <div class="lib-stat-kpi">
        <span>Spóźnienia • 100% mies.</span>
        <strong style="color:#f5c418;">${summary.s} sp. • ${perfectCount} m.</strong>
        <small>${m50.ok ? `Zapas do 50%: ${m50.canSkip} lek.` : "UWAGA: poniżej 50%!"}</small>
      </div>
    `;

    if ($("lib-stats-cat-select")) $("lib-stats-cat-select").value = activeStatsCat;

    const sortMode = $("lib-stats-sort")?.value || "percent-asc";
    const rows = (summary.bySubject || [])
      .filter((r) => {
        if (activeStatsCat === "danger") return r.percent < 50;
        if (activeStatsCat === "warn") return r.percent >= 50 && r.percent < 80;
        if (activeStatsCat === "safe") return r.percent >= 80;
        return true;
      })
      .sort((a, b) => {
        if (sortMode === "percent-asc") return a.percent - b.percent;
        if (sortMode === "percent-desc") return b.percent - a.percent;
        if (sortMode === "absences-desc") return b.absences - a.absences;
        return a.subject.localeCompare(b.subject, "pl");
      });

    tbodyEl.innerHTML =
      rows.length === 0
        ? `<tr><td colspan="6" style="text-align:center;padding:22px;">Brak wpisów lekcji.</td></tr>`
        : rows
            .map((r) => {
              const m = computeMarginForThreshold(r.presences, r.total, 0.5);
              const marginText = m.ok
                ? `<span class="lib-margin-ok">Możesz opuścić: <strong>${m.canSkip}</strong></span>`
                : `<span class="lib-margin-danger">Zagrożenie! Przyjdź na <strong>${m.mustAttend}</strong></span>`;
              const tone = percentToneClass(r.percent);
              return `
                <tr class="${r.percent < 50 ? "is-danger-row" : r.percent < 60 ? "is-warn-row" : ""}">
                  <td><strong>${escapeHtml(r.subject)}</strong></td>
                  <td class="lib-muted">${escapeHtml(r.teacher || "—")}</td>
                  <td style="text-align:center;color:#a7f3d0;font-weight:600;">${r.presences}</td>
                  <td style="text-align:center;color:#ff9aa4;font-weight:700;">${r.absences}</td>
                  <td style="text-align:center;">${r.total}</td>
                  <td>
                    <div class="lib-pct-cell">
                      <span class="calc-scale-badge ${tone}">${r.percent.toFixed(1)}%</span>
                      <div class="lib-mini-bar"><div class="lib-mini-bar-fill ${tone}" style="width:${Math.max(0, Math.min(100, r.percent))}%"></div></div>
                      ${marginText}
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("");

    if (noteEl) {
      noteEl.textContent = `Dane z Synergia Gateway API 2.0 (${rows.length} przedmiotów • zwolnienia zw: ${summary.zw}).`;
    }
  }

  /* ==================== WYPEŁNIENIE PANELU PO ZALOGOWANIU ==================== */
  function populateDashboard() {
    const absences = librusData?.absences || [];
    const subjects = extractNormalizedSubjects(librusData?.grades || []);
    const totalGrades = subjects.reduce((sum, s) => sum + s.grades.length, 0);
    const totalTopics = absences.filter((a) => Boolean(a.extractedTopic)).length;

    const acc = librusData?.accountInfo;
    const st = acc?.student || acc || {};
    const fullName = st.nameSurname || [st.name, st.surname].filter(Boolean).join(" ") || "Uczeń ZSA";
    const initials = fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");

    if ($("lib-user-initials")) $("lib-user-initials").textContent = initials || "ZSA";
    if ($("lib-user-name")) $("lib-user-name").textContent = fullName;
    if ($("lib-user-meta")) {
      const meta = [st.class ? `Klasa ${st.class}` : "", st.educator ? `Wych. ${st.educator}` : ""]
        .filter(Boolean)
        .join(" • ");
      $("lib-user-meta").textContent = meta || "Librus Synergia";
    }

    const regNum = st.registerNumber ?? (st.index && /^\d+$/.test(String(st.index).trim()) ? Number(st.index) : null);
    if ($("lib-reg-pill") && $("lib-reg-num")) {
      if (regNum !== null && !Number.isNaN(regNum)) {
        $("lib-reg-num").textContent = String(regNum);
        $("lib-reg-pill").style.display = "inline-flex";
      } else {
        $("lib-reg-pill").style.display = "none";
      }
    }

    const luckyVal =
      librusData?.luckyNumber?.luckyNumber ??
      (typeof librusData?.luckyNumber === "number" ? librusData.luckyNumber : null);
    if ($("lib-lucky-pill") && $("lib-lucky-num")) {
      if (luckyVal !== null && luckyVal !== undefined && String(luckyVal).trim() !== "") {
        const isMyLucky = regNum !== null && Number(luckyVal) === Number(regNum);
        $("lib-lucky-num").textContent = isMyLucky ? `${luckyVal} — Twój!` : String(luckyVal);
        $("lib-lucky-pill").classList.toggle("is-my-lucky", isMyLucky);
        $("lib-lucky-pill").style.display = "inline-flex";
      } else {
        $("lib-lucky-pill").style.display = "none";
      }
    }

    if ($("lib-count-grades")) $("lib-count-grades").textContent = String(totalGrades);
    if ($("lib-count-att")) $("lib-count-att").textContent = String(absences.length);
    if ($("lib-count-topics")) $("lib-count-topics").textContent = String(totalTopics);

    msgFoldersCache = {
      5: librusData?.messages?.inbox || [],
      6: librusData?.messages?.sent || [],
      7: [],
    };
    msgDetailCache.clear();
    hwDetailCache.clear();
    selectedMsgKey = "";
    activeMsgFolder = 5;
    isComposingMsg = false;
    selectedAnnIdx = 0;
    selectedHwId = "";
    quickStatFilter = "ALL";
    selectedGradeSubject = subjects[0]?.name || "";
    selectedAbsenceId = absences[0] ? String(absences[0].id) : "";
    selectedTopicSubject = "ALL";

    stopServerPolling();
    if ($("lib-login-step")) $("lib-login-step").style.display = "none";
    if ($("lib-data-step")) $("lib-data-step").style.display = "flex";

    updateTabCounts();
    setMsgComposeMode(false);
    showLibrusHub(false);
    renderFeedView();
    renderMessagesList();
    renderAnnouncementsView();
    renderHomeworkView();
    renderGradesView();
    setAttendanceSubMode("entries", false);
    renderTopicsView();
    renderAttendanceStatsView();
    startSessionSecurityTimers();
    window.dispatchEvent(new CustomEvent("zsa-librus-updated"));
  }

  /* ==================== LOGOWANIE, ZAPAMIĘTYWANIE HASŁA I AUTO-LOGOWANIE ==================== */
  const LIB_KEY_REMEMBER = "zsa_librus_remember_enabled";
  const LIB_KEY_AUTOLOGIN = "zsa_librus_autologin_enabled";
  const LIB_KEY_LOGIN = "zsa_librus_last_login";
  const LIB_KEY_PASS = "zsa_librus_saved_pass";

  let isLibrusLoginInFlight = false;
  let hasAttemptedStartupAutoLogin = false;

  function encodeLocalCred(plain) {
    try {
      const str = String(plain || "");
      if (!str) return "";
      const bytes = new TextEncoder().encode(str);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i] ^ 0x5a);
      }
      return "v1:" + btoa(bin);
    } catch (_) {
      try { return "v0:" + btoa(unescape(encodeURIComponent(String(plain || "")))); } catch (__) { return ""; }
    }
  }

  function decodeLocalCred(encoded) {
    try {
      const raw = String(encoded || "");
      if (!raw) return "";
      if (raw.startsWith("v1:")) {
        const bin = atob(raw.slice(3));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i) ^ 0x5a;
        }
        return new TextDecoder().decode(bytes);
      }
      if (raw.startsWith("v0:")) {
        return decodeURIComponent(escape(atob(raw.slice(3))));
      }
      return raw;
    } catch (_) {
      return "";
    }
  }

  function saveMobileRememberedCreds(login, password, rememberOn, autoLoginOn) {
    try {
      if (isMobileOrApkForRemember() && rememberOn) {
        localStorage.setItem(LIB_KEY_REMEMBER, "1");
        if (login) localStorage.setItem(LIB_KEY_LOGIN, login);
        if (password) localStorage.setItem(LIB_KEY_PASS, encodeLocalCred(password));
        if (autoLoginOn) localStorage.setItem(LIB_KEY_AUTOLOGIN, "1");
        else localStorage.removeItem(LIB_KEY_AUTOLOGIN);
      } else {
        localStorage.removeItem(LIB_KEY_REMEMBER);
        localStorage.removeItem(LIB_KEY_AUTOLOGIN);
        localStorage.removeItem(LIB_KEY_LOGIN);
        localStorage.removeItem(LIB_KEY_PASS);
      }
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("zsa-librus-autologin-changed"));
  }

  function readSavedMobileCreds() {
    if (!isMobileOrApkForRemember()) {
      return { remember: false, autoLogin: false, login: "", password: "" };
    }
    try {
      const savedLogin = localStorage.getItem(LIB_KEY_LOGIN) || "";
      const savedPass = decodeLocalCred(localStorage.getItem(LIB_KEY_PASS) || "");
      const remFlag = localStorage.getItem(LIB_KEY_REMEMBER);
      const autoFlag = localStorage.getItem(LIB_KEY_AUTOLOGIN);
      const remember = remFlag === "1" || (remFlag === null && Boolean(savedLogin && savedPass));
      const autoLogin = remember && autoFlag === "1";
      return { remember, autoLogin, login: savedLogin, password: savedPass };
    } catch (_) {
      return { remember: false, autoLogin: false, login: "", password: "" };
    }
  }

  async function requestLibrusData(login, password, isRefresh = false, opts = {}) {
    if (isLibrusLoginInFlight) return;
    isLibrusLoginInFlight = true;

    const silentAuto = Boolean(opts?.silentAutoLogin);
    const submitBtn = $("lib-submit-btn");
    const refreshBtn = $("lib-refresh-btn");

    if (isRefresh && refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Odświeżanie...";
    } else if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = silentAuto ? "Automatyczne łączenie..." : "Łączenie z Synergią...";
      setLibrusStatus(
        silentAuto
          ? "Automatyczne logowanie do Librus Synergia w tle..."
          : "Autoryzacja w Librus Synergia i pobieranie ocen, wiadomości, ogłoszeń oraz zadań...",
        false,
        true
      );
    }

    const reqCtrl = new AbortController();
    const reqTimeout = setTimeout(() => reqCtrl.abort(), 50000);

    try {
      const res = await fetch(`${LIBRUS_RENDER_API_URL}/api/librus`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
        signal: reqCtrl.signal,
      });
      clearTimeout(reqTimeout);

      const data = await res
        .json()
        .catch(() => ({ ok: false, status: res.status, message: `Błąd HTTP ${res.status}` }));
      if (!res.ok || !data.ok) {
        if (data.isMaintenance) renderMaintenanceBanner(data.maintenance);
        throw new Error(data.message || `Błąd HTTP ${res.status}`);
      }

      sessionCreds = { login, password };
      sessionCookies = Array.isArray(data.sessionCookies) ? data.sessionCookies : null;

      if (!silentAuto) {
        const remChecked = Boolean($("lib-remember-checkbox")?.checked);
        const autoChecked = remChecked && Boolean($("lib-autologin-checkbox")?.checked);
        saveMobileRememberedCreds(login, password, remChecked, autoChecked);
      }

      librusData = data;
      renderMaintenanceBanner(null);
      setLibrusStatus("", false, false);
      if (!silentAuto) sfx("select");
      populateDashboard();
    } catch (err) {
      clearTimeout(reqTimeout);
      const errMsg =
        err?.name === "AbortError" ? "Przekroczono czas oczekiwania na API Librusa." : err.message;
      if (!silentAuto) sfx("back");
      if (isRefresh) {
        showDashboardToast(`Nie udało się odświeżyć danych: ${errMsg}`, true);
      } else {
        setLibrusStatus(
          silentAuto ? `Automatyczne logowanie nie powiodło się: ${errMsg}` : errMsg,
          true,
          false
        );
        if (!silentAuto) pingRenderServer(true);
      }
    } finally {
      isLibrusLoginInFlight = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Zaloguj do Synergii";
      }
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "Odśwież";
      }
    }
  }

  function isMobileOrApkForRemember() {
    if (window.ZSA_DESKTOP_APP?.isDesktopApp) return false;
    if (document.body.classList.contains("is-tv") || window.ZSA_CAPACITOR_TV_MODE === true) return false;
    const isCapNative = Boolean(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform()
    );
    if (isCapNative) return true;
    if (
      document.body.classList.contains("is-mobile") ||
      document.body.classList.contains("is-phone") ||
      document.body.classList.contains("is-tablet")
    ) {
      return true;
    }
    try {
      const paramDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
      if (paramDev === "phone" || paramDev === "tablet") return true;
      if (paramDev === "pc" || paramDev === "tv") return false;
    } catch (_) {}
    const ua = navigator.userAgent || "";
    const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
    return Boolean(hasTouch && (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(ua) || isIPadOS));
  }

  function syncRememberCheckboxesUi() {
    const allowed = isMobileOrApkForRemember();
    const groupEl = $("lib-remember-group");
    const chkRem = $("lib-remember-checkbox");
    const autoRow = $("lib-autologin-row");
    const chkAuto = $("lib-autologin-checkbox");
    if (groupEl) groupEl.style.display = allowed ? "flex" : "none";
    if (!allowed) {
      if (chkRem) chkRem.checked = false;
      if (chkAuto) chkAuto.checked = false;
      return;
    }
    if (autoRow) {
      const remOn = Boolean(chkRem?.checked);
      autoRow.classList.toggle("is-disabled", !remOn);
      if (chkAuto) chkAuto.disabled = !remOn;
      if (!remOn && chkAuto) chkAuto.checked = false;
    }
  }

  function restoreSavedLogin(forceFill = false) {
    const allowed = isMobileOrApkForRemember();
    const loginInput = $("lib-login-input");
    const passInput = $("lib-pass-input");
    const chkRem = $("lib-remember-checkbox");
    const chkAuto = $("lib-autologin-checkbox");

    if (!allowed) {
      syncRememberCheckboxesUi();
      return;
    }

    const saved = readSavedMobileCreds();
    if (chkRem) chkRem.checked = saved.remember;
    if (chkAuto) chkAuto.checked = saved.autoLogin;
    syncRememberCheckboxesUi();

    if (saved.remember) {
      if (saved.login && loginInput && (forceFill || !loginInput.value)) {
        loginInput.value = saved.login;
      }
      if (saved.password && passInput && (forceFill || !passInput.value)) {
        passInput.value = saved.password;
      }
    }
  }

  function maybeRunStartupAutoLogin() {
    if (hasAttemptedStartupAutoLogin || librusData || isLibrusLoginInFlight) return;
    if (!isMobileOrApkForRemember()) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const saved = readSavedMobileCreds();
    if (!saved.remember || !saved.autoLogin || !saved.login || !saved.password) return;

    hasAttemptedStartupAutoLogin = true;
    restoreSavedLogin(true);
    requestLibrusData(saved.login, saved.password, false, { silentAutoLogin: true });
  }

  window.onOpenSzybkiLibrus = function () {
    restoreSavedLogin(false);
    if (librusData) updateSessionCountdownUI();
    syncServerWatcher();
  };

  window.resetSzybkiLibrusSession = function (reasonMsg = "") {
    stopSessionTimers();
    librusData = null;
    sessionCreds = null;
    sessionCookies = null;
    receiversCache = null;
    selectedReceiverIds = [];
    msgFoldersCache = { 5: [], 6: [], 7: [] };
    msgDetailCache.clear();
    hwDetailCache.clear();
    librusViewStep = "HUB";
    isComposingMsg = false;
    quickStatFilter = "ALL";
    activeFeedFilter = "all";
    activeGradeCatGroup = "all";
    activeStatsCat = "all";
    activeTopicCat = "all";
    activeAnnCat = "all";
    activeHwStatusFilter = "all";
    if ($("lib-reg-pill")) $("lib-reg-pill").style.display = "none";
    if ($("lib-lucky-pill")) $("lib-lucky-pill").classList.remove("is-my-lucky");

    const savedOnMobile = readSavedMobileCreds();
    if ($("lib-pass-input")) {
      $("lib-pass-input").value = savedOnMobile.remember ? savedOnMobile.password : "";
    }
    if (savedOnMobile.remember && $("lib-login-input") && savedOnMobile.login) {
      $("lib-login-input").value = savedOnMobile.login;
    }
    if ($("lib-compose-subject")) $("lib-compose-subject").value = "";
    if ($("lib-compose-body")) $("lib-compose-body").value = "";
    if ($("lib-login-step")) $("lib-login-step").style.display = "flex";
    if ($("lib-data-step")) $("lib-data-step").style.display = "none";

    if (typeof reasonMsg === "string" && reasonMsg) setLibrusStatus(reasonMsg, true, false);
    else setLibrusStatus("", false, false);

    sfx("back");
    syncServerWatcher();
    window.dispatchEvent(new CustomEvent("zsa-librus-updated"));
    if (window.ZSA_SPATIAL_NAV && !document.body.classList.contains("is-mobile")) {
      requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
    }
  };

  function prewarmServer() {
    if (librusData) return;
    const now = Date.now();
    if (now - lastPrewarmAt < 60000) return;
    lastPrewarmAt = now;
    fetch(`${LIBRUS_RENDER_API_URL}/ping`, { method: "GET", mode: "cors", cache: "no-store" }).catch(
      () => {}
    );
  }

  window.ZSA_LIBRUS_STORE = {
    isLoggedIn: () => Boolean(librusData),
    getAccountInfo: () => librusData?.accountInfo || null,
    getSubjects: () => extractNormalizedSubjects(librusData?.grades || []),
    getAbsences: () => librusData?.absences || [],
    getAttendanceSummary: () => librusData?.attendanceSummary || null,
    getAnnouncements: () => librusData?.announcements || [],
    getMessages: () => msgFoldersCache,
    getHomework: () => librusData?.homework || [],
    getCalendarEvents: () => librusData?.calendarEvents || [],
    getTimetableChanges: () => librusData?.timetableChanges || [],
    getBehaviorData: () => librusData?.behavior || null,
    getStudentNumber: () => librusData?.accountInfo?.student?.registerNumber ?? null,
    getRawData: () => librusData,
    prewarmServer,
    canRememberOnDevice: () => isMobileOrApkForRemember(),
    getAutoLoginState: () => readSavedMobileCreds(),
    setAutoLoginEnabled: (enabled) => {
      if (!isMobileOrApkForRemember()) return false;
      const on = Boolean(enabled);
      const saved = readSavedMobileCreds();
      const login = saved.login || sessionCreds?.login || ($("lib-login-input")?.value || "").trim();
      const password = saved.password || sessionCreds?.password || ($("lib-pass-input")?.value || "");

      if (on && (!login || !password)) {
        try {
          localStorage.setItem(LIB_KEY_REMEMBER, "1");
          localStorage.setItem(LIB_KEY_AUTOLOGIN, "1");
        } catch (_) {}
        restoreSavedLogin(false);
        window.dispatchEvent(new CustomEvent("zsa-librus-autologin-changed"));
        return { ok: true, needsLogin: true };
      }

      if (on) {
        saveMobileRememberedCreds(login, password, true, true);
        restoreSavedLogin(true);
        if (librusData) {
          updateSessionCountdownUI();
        } else if (!isLibrusLoginInFlight) {
          requestLibrusData(login, password, false, { silentAutoLogin: true });
        }
        return { ok: true, needsLogin: false };
      } else {
        try {
          localStorage.removeItem(LIB_KEY_AUTOLOGIN);
        } catch (_) {}
        const chkAuto = $("lib-autologin-checkbox");
        if (chkAuto) chkAuto.checked = false;
        syncRememberCheckboxesUi();
        if (librusData) {
          sessionExpiresAt = Date.now() + SESSION_TIMEOUT_MS;
          updateSessionCountdownUI();
        }
        window.dispatchEvent(new CustomEvent("zsa-librus-autologin-changed"));
        return { ok: true, needsLogin: false };
      }
    },
  };

  /* ==================== ZDARZENIA UI ==================== */
  function initLibrusEvents() {
    // Inteligentny reset zegara 2:30:
    // - resetuje się przy KAŻDYM ruchu myszką, kliknięciu, dotyku, scrollu, klawiszu lub padzie
    //   WYŁĄCZNIE gdy jesteś w Szybkim Librusie lub powiązanych aplikacjach (Terminarz / Kalkulator Ocen)
    // - poza nimi (menu główne, Plan Lekcji, Gry itd.) timer po prostu odlicza dalej bez resetu!
    const viewEl = $("zsa-librus-view");
    const onDiscreteLibrusActivity = () => {
      if (isUserInLibrusContext()) touchSessionActivity(false);
    };
    const onContinuousLibrusActivity = () => {
      if (isUserInLibrusContext()) touchSessionActivity(true);
    };

    ["pointerdown", "click", "touchstart", "keydown", "input"].forEach((evt) => {
      document.addEventListener(evt, onDiscreteLibrusActivity, { passive: true, capture: true });
    });
    ["pointermove", "mousemove", "touchmove", "wheel"].forEach((evt) => {
      window.addEventListener(evt, onContinuousLibrusActivity, { passive: true });
    });
    document.addEventListener("scroll", onContinuousLibrusActivity, { passive: true, capture: true });

    $("lib-login-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const login = ($("lib-login-input")?.value || "").trim();
      const password = $("lib-pass-input")?.value || "";
      if (!login || !password) {
        setLibrusStatus("Podaj login i hasło do Librus Synergia.", true, false);
        sfx("back");
        return;
      }
      requestLibrusData(login, password, false);
    });

    $("lib-remember-checkbox")?.addEventListener("change", (e) => {
      const checked = Boolean(e.target.checked);
      sfx("move");
      const autoChk = $("lib-autologin-checkbox");
      if (checked && autoChk && !autoChk.checked) {
        // Wygodnie domyślnie włącz auto-logowanie przy zaznaczeniu zapamiętania (można odznaczyć)
        autoChk.checked = true;
      }
      if (!checked && autoChk) {
        autoChk.checked = false;
      }
      syncRememberCheckboxesUi();
      const curLogin = ($("lib-login-input")?.value || "").trim();
      const curPass = $("lib-pass-input")?.value || "";
      saveMobileRememberedCreds(curLogin, curPass, checked, Boolean(autoChk?.checked));
    });

    $("lib-autologin-checkbox")?.addEventListener("change", (e) => {
      const checked = Boolean(e.target.checked);
      sfx("move");
      const remChk = $("lib-remember-checkbox");
      if (checked && remChk && !remChk.checked) {
        remChk.checked = true;
      }
      syncRememberCheckboxesUi();
      const curLogin = ($("lib-login-input")?.value || "").trim();
      const curPass = $("lib-pass-input")?.value || "";
      saveMobileRememberedCreds(curLogin, curPass, Boolean(remChk?.checked), checked);
    });

    $("lib-logout-btn")?.addEventListener("click", () => window.resetSzybkiLibrusSession(""));

    $("lib-refresh-btn")?.addEventListener("click", () => {
      if (sessionCreds) {
        touchSessionActivity();
        sfx("select");
        requestLibrusData(sessionCreds.login, sessionCreds.password, true);
      }
    });

    [$("lib-server-pill"), $("lib-portal-pill")].forEach((pill) => {
      if (!pill) return;
      pill.style.cursor = "pointer";
      pill.addEventListener("click", () => {
        sfx("move");
        pingRenderServer(true);
      });
    });

    // Hub: otwieranie modułów + powrót do Huba
    $("lib-back-hub-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      showLibrusHub(true);
    });

    document.querySelectorAll("#lib-hub-step [data-lib-open]").forEach((card) => {
      card.addEventListener("click", () => {
        touchSessionActivity();
        const tab = card.getAttribute("data-lib-open");
        if (tab === "compose") {
          switchLibrusTab("messages", true);
          setMsgComposeMode(true);
        } else if (tab) {
          switchLibrusTab(tab, true);
        }
      });
    });

    $("lib-hub-compose-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      switchLibrusTab("messages", true);
      setMsgComposeMode(true);
    });

    $("lib-hub-terminarz-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      if (typeof window.openZsaAppById === "function") window.openZsaAppById("calendar-app");
    });

    $("lib-hub-calc-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      if (typeof window.openZsaAppById === "function") window.openZsaAppById("calculator-app");
    });

    // Nowości (Feed)
    $("lib-feed-sync-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      syncLibrusFeedSilently(true);
    });
    $("lib-feed-filter-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeFeedFilter = e.target.value || "all";
      sfx("move");
      renderFeedView();
    });
    $("lib-feed-compose-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      switchLibrusTab("messages", true);
      setMsgComposeMode(true);
    });

    // Filtry kategorii (Ogłoszenia, Zadania, Oceny, Frekwencja, Tematy, Wykaz %)
    $("lib-ann-cat-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeAnnCat = e.target.value || "all";
      sfx("move");
      renderAnnouncementsView();
    });
    $("lib-ann-sort")?.addEventListener("change", () => {
      touchSessionActivity();
      renderAnnouncementsView();
    });

    $("lib-hw-status-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeHwStatusFilter = e.target.value || "all";
      sfx("move");
      renderHomeworkView();
    });
    $("lib-hw-dates-toggle")?.addEventListener("click", () => {
      touchSessionActivity();
      const row = $("lib-hw-dates-row");
      if (!row) return;
      const open = row.style.display === "none";
      row.style.display = open ? "flex" : "none";
      sfx("move");
    });

    $("lib-grade-cat-group-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeGradeCatGroup = e.target.value || "all";
      sfx("move");
      renderGradesView();
    });
    $("lib-grade-sem-filter")?.addEventListener("change", () => {
      touchSessionActivity();
      renderGradesView();
    });
    $("lib-grade-to-calc-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      if (window.ZSA_CALCULATOR_BRIDGE && selectedGradeSubject) {
        window.ZSA_CALCULATOR_BRIDGE.openSubjectForExam(selectedGradeSubject, 6);
      } else if (typeof window.openZsaCalculatorTab === "function") {
        window.openZsaCalculatorTab("avg");
      }
    });

    $("lib-att-mode-entries")?.addEventListener("click", () => {
      touchSessionActivity();
      setAttendanceSubMode("entries", true);
    });
    $("lib-att-mode-topics")?.addEventListener("click", () => {
      touchSessionActivity();
      setAttendanceSubMode("topics", true);
    });

    $("lib-att-filter-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      quickStatFilter = e.target.value || "ALL";
      sfx("move");
      renderAttendanceView();
      renderTopicsView();
    });

    $("lib-topics-cat-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeTopicCat = e.target.value || "all";
      sfx("move");
      renderTopicsView();
    });

    $("lib-stats-cat-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeStatsCat = e.target.value || "all";
      sfx("move");
      renderAttendanceStatsView();
    });

    // Wiadomości: folder, odbiorcy
    $("lib-msg-folder-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      sfx("move");
      const nextFolder = Number(e.target.value) || 5;
      loadMessageFolder(nextFolder, nextFolder === 7);
    });
    $("lib-recv-cat-select")?.addEventListener("change", (e) => {
      touchSessionActivity();
      activeRecvCat = e.target.value || "all";
      sfx("move");
      renderReceiversPicker();
    });
    $("lib-msg-reload-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      sfx("select");
      loadMessageFolder(activeMsgFolder, true);
    });
    $("lib-msg-search")?.addEventListener("input", renderMessagesList);
    $("lib-msg-new-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      sfx("select");
      setMsgComposeMode(true);
    });
    $("lib-compose-cancel-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      sfx("back");
      setMsgComposeMode(false);
    });
    $("lib-compose-clear-btn")?.addEventListener("click", () => {
      touchSessionActivity();
      selectedReceiverIds = [];
      if ($("lib-compose-subject")) $("lib-compose-subject").value = "";
      if ($("lib-compose-body")) $("lib-compose-body").value = "";
      renderReceiversPicker();
      sfx("back");
    });

    $("lib-msg-list")?.addEventListener("click", (e) => {
      const row = e.target.closest("[data-msg-id]");
      if (!row) return;
      touchSessionActivity();
      sfx("move");
      openMessageDetail(
        Number(row.getAttribute("data-msg-folder")) || activeMsgFolder,
        row.getAttribute("data-msg-id")
      );
    });

    $("lib-recv-cats")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-recv-cat]");
      if (!btn) return;
      touchSessionActivity();
      activeRecvCat = btn.getAttribute("data-recv-cat") || "all";
      document.querySelectorAll("#lib-recv-cats .gh-tp-cat").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      sfx("move");
      renderReceiversPicker();
    });
    $("lib-recv-search")?.addEventListener("input", renderReceiversPicker);

    $("lib-recv-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-recv-id]");
      if (!btn) return;
      touchSessionActivity();
      const id = Number(btn.getAttribute("data-recv-id"));
      if (selectedReceiverIds.includes(id)) {
        selectedReceiverIds = selectedReceiverIds.filter((x) => x !== id);
      } else {
        selectedReceiverIds.push(id);
      }
      sfx("move");
      renderReceiversPicker();
    });

    $("lib-recv-chips")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rm-recv]");
      if (!btn) return;
      touchSessionActivity();
      const id = Number(btn.getAttribute("data-rm-recv"));
      selectedReceiverIds = selectedReceiverIds.filter((x) => x !== id);
      sfx("back");
      renderReceiversPicker();
    });

    $("lib-msg-compose")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      touchSessionActivity();
      const title = ($("lib-compose-subject")?.value || "").trim();
      const content = ($("lib-compose-body")?.value || "").trim();
      const msgBox = $("lib-compose-msg");
      const sendBtn = $("lib-compose-send-btn");

      if (selectedReceiverIds.length === 0) {
        if (msgBox) {
          msgBox.className = "lib-status-msg lib-status-err";
          msgBox.textContent = "Wybierz przynajmniej jednego odbiorcę.";
          msgBox.style.display = "block";
        }
        sfx("back");
        return;
      }

      sendBtn.disabled = true;
      sendBtn.textContent = "Wysyłanie...";
      const allRecvs = getAllFlattenedReceivers();
      const selTypes = Array.from(new Set(
        selectedReceiverIds
          .map((id) => allRecvs.find((r) => Number(r.id) === Number(id))?.type || "")
          .filter(Boolean)
      ));
      try {
        const res = await callLibrusWorker("/api/librus/send", {
          userIds: selectedReceiverIds,
          recipientType: selTypes.length === 1 ? selTypes[0] : "",
          title,
          content,
        });
        sfx("select");
        showDashboardToast(`✓ ${res.confirmation || "Wiadomość została wysłana!"}`, false);
        setMsgComposeMode(false);
        if (Array.isArray(res.sentItems) && res.sentItems.length > 0) {
          msgFoldersCache[6] = res.sentItems;
          activeMsgFolder = 6;
          updateTabCounts();
          renderMessagesList();
        } else {
          loadMessageFolder(6, true);
        }
      } catch (err) {
        sfx("back");
        if (msgBox) {
          msgBox.className = "lib-status-msg lib-status-err";
          msgBox.textContent = err.message;
          msgBox.style.display = "block";
        }
      } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = "Wyślij wiadomość przez Librus";
      }
    });

    // Przyciski "‹ Wróć do listy" na telefonie (1 ekran naraz)
    document.querySelectorAll("[data-phone-close-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        touchSessionActivity();
        const target = btn.getAttribute("data-phone-close-detail");
        if (target === "messages" && isComposingMsg) setMsgComposeMode(false);
        setPhoneDetailOpen(target, false);
        sfx("back");
      });
    });

    // Ogłoszenia
    $("lib-ann-search")?.addEventListener("input", renderAnnouncementsView);
    $("lib-ann-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ann-idx]");
      if (!btn) return;
      touchSessionActivity();
      selectedAnnIdx = Number(btn.getAttribute("data-ann-idx")) || 0;
      sfx("move");
      renderAnnouncementsView();
      setPhoneDetailOpen("announcements", true);
    });

    // Zadania domowe
    $("lib-hw-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hw-id]");
      if (!btn) return;
      touchSessionActivity();
      selectedHwId = btn.getAttribute("data-hw-id");
      sfx("move");
      renderHomeworkView();
      setPhoneDetailOpen("homework", true);
    });

    $("lib-hw-filter-btn")?.addEventListener("click", async () => {
      touchSessionActivity();
      const subjectId = $("lib-hw-subj-filter")?.value || "-1";
      const from = $("lib-hw-from")?.value || "";
      const to = $("lib-hw-to")?.value || "";
      try {
        const data = await callLibrusWorker("/api/librus/homework/list", { subjectId, from, to });
        if (librusData) {
          librusData.homework = data.homework || [];
          if (Array.isArray(data.homeworkSubjects) && data.homeworkSubjects.length > 0) {
            librusData.homeworkSubjects = data.homeworkSubjects;
          }
        }
        hwDetailCache.clear();
        selectedHwId = "";
        sfx("select");
        updateTabCounts();
        renderHomeworkView();
      } catch (err) {
        showDashboardToast(`Błąd filtrowania zadań: ${err.message}`, true);
      }
    });

    // Oceny, Frekwencja, Tematy, Wykaz %
    $("lib-grade-subjects-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".lib-master-item[data-grade-subj]");
      if (!btn) return;
      selectedGradeSubject = btn.getAttribute("data-grade-subj");
      sfx("move");
      renderGradesView();
      setPhoneDetailOpen("grades", true);
    });
    $("lib-grade-cat-filter")?.addEventListener("change", renderGradesView);
    $("lib-grade-sort")?.addEventListener("change", renderGradesView);

    $("lib-att-stats")?.addEventListener("click", (e) => {
      const pill = e.target.closest(".lib-stat-pill[data-stat-filter]");
      if (!pill) return;
      const target = pill.getAttribute("data-stat-filter");
      quickStatFilter = quickStatFilter === target ? "ALL" : target;
      sfx("move");
      renderAttendanceView();
    });
    $("lib-att-list")?.addEventListener("click", (e) => {
      const row = e.target.closest(".lib-att-row[data-abs-id]");
      if (!row) return;
      selectedAbsenceId = row.getAttribute("data-abs-id");
      sfx("move");
      renderAttendanceView();
      setPhoneDetailOpen("attendance", true);
    });
    $("lib-att-search")?.addEventListener("input", () => {
      renderAttendanceView();
      renderTopicsView();
    });

    $("lib-topic-subjects-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".lib-master-item[data-topic-subj]");
      if (!btn) return;
      selectedTopicSubject = btn.getAttribute("data-topic-subj");
      sfx("move");
      renderTopicsView();
      setPhoneDetailOpen("attendance", true);
    });
    $("lib-topics-search")?.addEventListener("input", renderTopicsView);
    $("lib-stats-sort")?.addEventListener("change", renderAttendanceStatsView);

    $("lib-goto-calc-att-btn")?.addEventListener("click", () => {
      if (typeof window.openZsaCalculatorTab === "function") window.openZsaCalculatorTab("attendance");
      else if (typeof window.openZsaAppById === "function") window.openZsaAppById("calculator-app");
    });
    $("lib-goto-calc-beh-btn")?.addEventListener("click", () => {
      if (typeof window.openZsaCalculatorTab === "function") window.openZsaCalculatorTab("behavior");
      else if (typeof window.openZsaAppById === "function") window.openZsaAppById("calculator-app");
    });

    if (viewEl && typeof MutationObserver !== "undefined") {
      const observer = new MutationObserver(() => {
        if (isLibrusViewVisible()) restoreSavedLogin();
        syncServerWatcher();
      });
      observer.observe(viewEl, { attributes: true, attributeFilter: ["style", "class"] });
    }

    restoreSavedLogin(true);
    syncServerWatcher();
    // Jeśli na telefonie/APK włączone jest automatyczne logowanie, połącz z Librusem od razu po uruchomieniu!
    if (window.ZSA_ACCESS_GATE && !window.ZSA_ACCESS_GATE.isUnlocked()) {
      window.ZSA_ACCESS_GATE.onUnlock(() => setTimeout(maybeRunStartupAutoLogin, 300));
    } else {
      setTimeout(maybeRunStartupAutoLogin, 300);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLibrusEvents);
  } else {
    initLibrusEvents();
  }
})();