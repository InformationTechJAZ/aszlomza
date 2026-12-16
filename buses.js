/* ============================================================================
   ZSA Łomża — Moduł "Jakie Autobusy?" (100% JSON API + Wbudowane Rozkłady Pn–Pt)
   Obsługiwane przystanki MPK Łomża:
   1) Wojska Polskiego STUDENCKA 07 (28806:52491) — linie 1, 2, 4, 7, 13, 18
   2) Drugi przystanek (28803:52488) — linie 1, 2, 4, 13 (rozkład 1:1 ze zrzutów)
   ============================================================================ */
(function () {
  "use strict";

  const BUS_STOPS = {
    "28806:52491": {
      id: "28806:52491",
      shortLabel: "Studencka 07",
      defaultTitle: "Przystanek Szkolny — Wojska Polskiego STUDENCKA 07",
      cacheKeyLive: "zsa_bus_live_json_v2",
      schedules: [
        {
          line: "1",
          direction: "Piątnica PĘTLA",
          hours: {
            5: ["09", "39"],
            6: ["20A"],
            7: ["08A", "58A"],
            9: ["38"],
            11: ["18"],
            13: ["03", "38A"],
            15: ["08"],
            16: ["23A"],
            17: ["42"],
            21: ["09"]
          },
          legend: {
            A: "Marianowo SZKOŁA"
          }
        },
        {
          line: "2",
          direction: "W. Polskiego TKACKA 08",
          hours: {
            6: ["35", "52"],
            7: ["05", "25", "40"],
            8: ["15", "20", "30", "32", "50B"],
            9: ["00", "27", "30", "55"],
            10: ["15B", "17", "57A"],
            11: ["10", "42", "50"],
            12: ["22A", "35"],
            13: ["02", "20", "42", "50"],
            14: ["10", "22", "30", "44"],
            15: ["04", "05", "25", "40", "52"],
            16: ["05", "15", "27", "45", "50"],
            17: ["17", "25", "57"]
          },
          legend: {
            A: "kurs przez: Kraska 03",
            B: "kurs przez: Kraska 04"
          }
        },
        {
          line: "4",
          direction: "Królowej Bony 01",
          hours: {
            5: ["50"],
            6: ["45"],
            8: ["00"],
            9: ["20"],
            10: ["30"],
            11: ["40"],
            12: ["55"],
            14: ["25"],
            15: ["35"],
            16: ["50A"],
            18: ["05"]
          },
          legend: {
            A: "kurs przez: Szosa do Mężenina ZAWADY RONDO"
          }
        },
        {
          line: "7",
          direction: "Rybaki SZKOŁA",
          hours: {
            7: ["25"],
            13: ["40"],
            14: ["25"]
          },
          legend: {}
        },
        {
          line: "13",
          direction: "W. Polskiego TKACKA 08",
          hours: {
            5: ["10A"],
            6: ["05B", "07", "50"],
            7: ["05", "25", "45"],
            8: ["10", "18", "30"],
            9: ["00", "10", "15"],
            10: ["00", "20", "50"],
            11: ["30", "35"],
            12: ["32", "35"],
            13: ["15", "15A"],
            14: ["10B"],
            15: ["10"],
            16: ["00"],
            17: ["35"],
            18: ["33"],
            19: ["10"],
            20: ["30"],
            21: ["15A"],
            22: ["10B"]
          },
          legend: {
            A: "kursuje przez: Poligonowa MAGAZYNOWA 04",
            B: "kursuje przez: Poligonowa UNIGLASS 01"
          }
        },
        {
          line: "18",
          direction: "Akademicka MPGKiM 04",
          hours: {
            6: ["10"],
            7: ["15"],
            8: ["15"],
            9: ["00", "30", "55"],
            10: ["45"],
            11: ["18", "55"],
            12: ["30", "50"],
            13: ["35"],
            14: ["30", "43"],
            15: ["20"],
            16: ["15"]
          },
          legend: {}
        }
      ]
    },
    "28803:52488": {
      id: "28803:52488",
      shortLabel: "Poznańska BAWEŁNA 02",
      defaultTitle: "Przystanek przy MOYA — Poznańska BAWEŁNA 02",
      cacheKeyLive: "zsa_bus_live_json_28803_v1",
      schedules: [
        {
          line: "1",
          direction: "Piątnica PĘTLA",
          hours: {
            5: ["10", "40"],
            6: ["21A"],
            7: ["09A", "59A"],
            9: ["39"],
            11: ["19"],
            13: ["04", "39A"],
            15: ["09"],
            16: ["24A"],
            17: ["43"],
            21: ["10"]
          },
          legend: {
            A: "Marianowo SZKOŁA"
          }
        },
        {
          line: "2",
          direction: "W. Polskiego TKACKA 08",
          hours: {
            7: ["27"],
            8: ["17", "32", "52A"],
            9: ["32"],
            10: ["17A"],
            11: ["12", "52"],
            12: ["37"],
            13: ["22", "44"],
            14: ["32"],
            15: ["07", "42"],
            16: ["07", "47"],
            17: ["27"]
          },
          legend: {
            A: "kurs przez: Kraska 04"
          }
        },
        {
          line: "4",
          direction: "Królowej Bony 01",
          hours: {
            5: ["51"],
            6: ["46"],
            8: ["01"],
            9: ["21"],
            10: ["31"],
            11: ["41"],
            12: ["56"],
            14: ["26"],
            15: ["36"],
            16: ["51A"],
            18: ["06"]
          },
          legend: {
            A: "kurs przez: Szosa do Mężenina ZAWADY RONDO"
          }
        },
        {
          line: "13",
          direction: "W. Polskiego TKACKA 08",
          hours: {
            6: ["06A", "51"],
            7: ["06"],
            8: ["19"],
            9: ["01", "16"],
            10: ["21"],
            11: ["36"],
            12: ["33"],
            13: ["16"],
            14: ["11A"],
            18: ["34"],
            20: ["31"],
            22: ["11A"]
          },
          legend: {
            A: "kursuje przez: Poligonowa UNIGLASS 01"
          }
        }
      ]
    }
  };

  const BUS_STOP_ORDER = ["28806:52491", "28803:52488"];
  const BUS_SELECTED_STOP_KEY = "zsa_bus_selected_stop_v1";

  const BUS_CONFIG = {
    workerBaseUrl: "https://zsagames-librusapi.zalewski7979.workers.dev",
    refreshIntervalSec: 20
  };

  function buildFlatDeparturesForSchedules(schedules) {
    const list = [];
    (schedules || []).forEach((sched) => {
      Object.entries(sched.hours || {}).forEach(([hourStr, mins]) => {
        const hh = String(Number(hourStr)).padStart(2, "0");
        mins.forEach((rawToken) => {
          const m = String(rawToken).match(/^(\d{2})([A-Za-z]*)$/);
          if (!m) return;
          const mm = m[1];
          const variant = (m[2] || "").toUpperCase();
          const variantDesc = variant && sched.legend[variant] ? sched.legend[variant] : "";
          list.push({
            line: sched.line,
            direction: sched.direction,
            hour: Number(hourStr),
            hh,
            mm,
            clockHm: `${hh}:${mm}`,
            totalMin: Number(hourStr) * 60 + Number(mm),
            variant,
            variantDesc
          });
        });
      });
    });
    return list.sort((a, b) => a.totalMin - b.totalMin || Number(a.line) - Number(b.line));
  }

  Object.values(BUS_STOPS).forEach((stopObj) => {
    stopObj.flatDepartures = buildFlatDeparturesForSchedules(stopObj.schedules);
  });

  const BUS_ICON_SVG = `<svg class="zsa-ico bus-row-ico" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4" y="3" width="16" height="15" rx="3"/>
    <path d="M4 11h16"/>
    <path d="M8 15h.01M16 15h.01"/>
    <path d="M6 18v2M18 18v2"/>
  </svg>`;

  function getSavedStopId() {
    try {
      const saved = localStorage.getItem(BUS_SELECTED_STOP_KEY);
      if (saved && BUS_STOPS[saved]) return saved;
    } catch (_) {}
    return BUS_STOP_ORDER[0];
  }

  let activeStopId = getSavedStopId();
  let busActiveTab = "live"; // "live" | "schedule"
  let busLiveFilterLine = "ALL";
  let busSchedFilterLine = "ALL";
  let busForceWeekendLive = false;
  let busIsOpen = false;
  let busIsLoading = false;
  let busFetchToken = 0;
  let busCountdownTimer = null;
  let busSecondsToRefresh = BUS_CONFIG.refreshIntervalSec;

  const stopStateMap = {};
  BUS_STOP_ORDER.forEach((id) => {
    stopStateMap[id] = {
      stopTitle: BUS_STOPS[id].defaultTitle,
      liveRows: [],
      messages: [],
      lastFetchAt: null,
      lastError: ""
    };
  });

  const $ = (id) => document.getElementById(id);

  function getActiveStop() {
    return BUS_STOPS[activeStopId] || BUS_STOPS[BUS_STOP_ORDER[0]];
  }

  function getActiveState() {
    return stopStateMap[activeStopId] || stopStateMap[BUS_STOP_ORDER[0]];
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function sfx(type) {
    if (typeof playCustomWav === "function") {
      try { playCustomWav(type); } catch (_) {}
    }
  }

  function isSchoolWeekday(d = new Date()) {
    const dow = d.getDay();
    return dow >= 1 && dow <= 5;
  }

  function formatHms(d = new Date()) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
  }

  function parseHmToMin(hm) {
    const m = String(hm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function getNowMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }

  /* ==================== 1. PARSOWANIE LIVE JSON Z WORKERA ==================== */
  function normalizeRow(raw, stopSchedules) {
    if (!raw || typeof raw !== "object") return null;

    const line = String(
      raw.line ?? raw.line_name ?? raw.route_name ?? raw.route ?? raw.number ?? ""
    ).trim();
    const officialMatch = (stopSchedules || []).find((s) => s.line === line);
    const direction = String(
      raw.direction ?? raw.direction_name ?? raw.headsign ?? raw.destination ?? (officialMatch ? officialMatch.direction : "")
    ).trim();

    let minutesAway = typeof raw.minutes === "number" && Number.isFinite(raw.minutes)
      ? Math.max(0, Math.round(raw.minutes))
      : null;
    let clockHm = "";
    let timeText = "";

    const rawTime = raw.time ?? raw.departure_time ?? raw.scheduled_time ?? "";
    if (typeof rawTime === "number" && Number.isFinite(rawTime)) {
      if (rawTime > 1e9) {
        const dt = new Date(rawTime > 1e12 ? rawTime : rawTime * 1000);
        clockHm = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
      } else {
        minutesAway = Math.max(0, Math.round(rawTime > 180 ? rawTime / 60 : rawTime));
      }
    } else if (typeof rawTime === "string") {
      const t = rawTime.trim();
      const hm = t.match(/^(\d{1,2}):(\d{2})/);
      if (hm) clockHm = `${hm[1].padStart(2, "0")}:${hm[2]}`;
      const minM = t.match(/^<?\s*(\d+)\s*min/i);
      if (minM && minutesAway === null) minutesAway = Number(minM[1]);
      timeText = t;
    }

    if (!clockHm && typeof raw.clockHm === "string") clockHm = raw.clockHm;
    if (!clockHm && typeof raw.scheduled_time === "string") {
      const hm = raw.scheduled_time.match(/^(\d{1,2}):(\d{2})/);
      if (hm) clockHm = `${hm[1].padStart(2, "0")}:${hm[2]}`;
    }

    if (minutesAway === null && clockHm) {
      const targetMin = parseHmToMin(clockHm);
      if (targetMin !== null) {
        const nowMin = getNowMinutes();
        let diff = targetMin - nowMin;
        if (diff < -12 * 60) diff += 24 * 60;
        if (diff >= 0 && diff <= 180) minutesAway = diff;
      }
    }

    if (!line && !direction && !clockHm && minutesAway === null) return null;

    const atStop = Boolean(raw.atStop ?? raw.at_stop ?? raw.arriving ?? false);
    const isLive = Boolean(raw.isLive ?? raw.is_estimated ?? raw.real_time ?? raw.realtime ?? raw.gps ?? false);

    let shortEta = timeText || clockHm || "—";
    if (atStop) shortEta = "< 1 min";
    else if (minutesAway !== null) shortEta = minutesAway <= 0 ? "< 1 min" : `${minutesAway} min`;

    return {
      line: line || "?",
      direction: direction || "MPK Łomża",
      minutesAway,
      clockHm,
      shortEta,
      isLive,
      atStop
    };
  }

  function sortLiveRows(rows) {
    const seen = new Set();
    const clean = [];
    rows.forEach((r) => {
      if (!r) return;
      const key = `${r.line}|${r.direction}|${r.clockHm || r.shortEta}`;
      if (!seen.has(key)) {
        seen.add(key);
        clean.push(r);
      }
    });
    return clean.sort((a, b) => {
      if (a.atStop && !b.atStop) return -1;
      if (!a.atStop && b.atStop) return 1;
      const ma = a.minutesAway !== null ? a.minutesAway : 9999;
      const mb = b.minutesAway !== null ? b.minutesAway : 9999;
      if (ma !== mb) return ma - mb;
      return (parseHmToMin(a.clockHm) ?? 9999) - (parseHmToMin(b.clockHm) ?? 9999);
    });
  }

  function loadCachesForStop(stopId) {
    const stop = BUS_STOPS[stopId];
    const st = stopStateMap[stopId];
    if (!stop || !st) return;
    try {
      const cLive = JSON.parse(localStorage.getItem(stop.cacheKeyLive) || "null");
      if (cLive) {
        if (cLive.stopName) {
          st.stopTitle = cLive.stopName;
          syncStopButtonLabel(stopId, cLive.stopName);
        }
        if (Array.isArray(cLive.rows)) st.liveRows = cLive.rows;
        if (Array.isArray(cLive.messages)) st.messages = cLive.messages;
      }
    } catch (_) {}
  }

  function saveCachesForStop(stopId) {
    const stop = BUS_STOPS[stopId];
    const st = stopStateMap[stopId];
    if (!stop || !st) return;
    try {
      localStorage.setItem(stop.cacheKeyLive, JSON.stringify({
        stopName: st.stopTitle,
        rows: st.liveRows,
        messages: st.messages,
        savedAt: Date.now()
      }));
    } catch (_) {}
  }

  function syncStopButtonLabel(stopId, fetchedName) {
    if (stopId !== "28803:52488" || !fetchedName) return;
    const lbl = $("bus-stop2-label");
    if (!lbl) return;
    const clean = String(fetchedName).replace(/^Przystanek\s+(?:Szkolny|#2)\s*[—–-]\s*/i, "").trim();
    if (clean && clean.length <= 36) {
      lbl.textContent = clean;
    }
  }

  /* ==================== 2. POBIERANIE LIVE JSON Z CLOUDFLARE WORKERA ==================== */
  async function fetchBusLiveJson(manual = false) {
    const stop = getActiveStop();
    const st = getActiveState();
    if (!isSchoolWeekday() && !busForceWeekendLive && !manual) {
      renderBusUI();
      return;
    }

    const reqStopId = stop.id;
    const myToken = ++busFetchToken;
    busIsLoading = true;
    st.lastError = "";
    updateBusHeaderStatus("Pobieranie odjazdów na żywo...");

    try {
      const url = `${BUS_CONFIG.workerBaseUrl}/api/bus/departures?stop=${encodeURIComponent(reqStopId)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const text = await res.text();
      if (myToken !== busFetchToken) return;
      if (!text.trim().startsWith("{") && !text.trim().startsWith("[")) {
        throw new Error(`Worker zwrócił niepoprawny format (HTTP ${res.status}).`);
      }
      const data = JSON.parse(text);
      if (!res.ok || data.ok === false) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }

      if (data.stopName || data.place_name) {
        st.stopTitle = data.stopName || data.place_name;
        syncStopButtonLabel(reqStopId, st.stopTitle);
      }

      const rawList =
        (Array.isArray(data.departures) && data.departures) ||
        (Array.isArray(data.rows) && data.rows) ||
        (Array.isArray(data) ? data : []);

      st.liveRows = sortLiveRows(rawList.map((r) => normalizeRow(r, stop.schedules)));
      st.messages = Array.isArray(data.messages) ? data.messages.filter(Boolean) : [];
      st.lastFetchAt = new Date();
      saveCachesForStop(reqStopId);
    } catch (err) {
      if (myToken !== busFetchToken) return;
      st.lastError = err?.message || "Nie udało się pobrać danych JSON z Kiedy Przyjedzie.";
    } finally {
      if (myToken === busFetchToken) {
        busIsLoading = false;
        busSecondsToRefresh = BUS_CONFIG.refreshIntervalSec;
        renderBusUI();
      }
    }
  }

  /* ==================== 3. RENDEROWANIE NAGŁÓWKA I FILTRÓW ==================== */
  function updateBusHeaderStatus(customText = "") {
    const stop = getActiveStop();
    const st = getActiveState();
    const statusEl = $("bus-status-pill");
    const titleEl = $("bus-stop-title");
    if (titleEl) titleEl.textContent = st.stopTitle || stop.defaultTitle;
    if (!statusEl) return;

    if (customText) {
      statusEl.innerHTML = `<span class="bus-dot is-loading"></span><span>${esc(customText)}</span>`;
      return;
    }

    if (busActiveTab === "schedule") {
      const nLines = stop.schedules.length;
      statusEl.innerHTML = `<span class="bus-dot is-live"></span><span>Oficjalny rozkład (Pn–Pt) • ${nLines} ${nLines >= 5 ? "linii" : "linie"} MPK Łomża</span>`;
      return;
    }

    if (!isSchoolWeekday() && !busForceWeekendLive) {
      statusEl.innerHTML = `<span class="bus-dot is-idle"></span><span>Weekend • Live działa Pn–Pt</span>`;
      return;
    }

    if (st.lastError) {
      statusEl.innerHTML = `<span class="bus-dot is-error"></span><span>Błąd API JSON</span>`;
      return;
    }

    if (st.lastFetchAt) {
      statusEl.innerHTML = `<span class="bus-dot is-live"></span><span>Na ŻYWO • ${formatHms(st.lastFetchAt)} (odśw. za ${busSecondsToRefresh} s)</span>`;
    } else {
      statusEl.innerHTML = `<span class="bus-dot is-idle"></span><span>Przystanek ${esc(stop.id)}</span>`;
    }
  }

  function renderLineFilterBar(lines, activeLine, onPick) {
    const bar = $("bus-line-filters");
    if (!bar) return;

    if (!lines || lines.length === 0) {
      bar.style.display = "none";
      bar.innerHTML = "";
      return;
    }

    bar.style.display = "flex";
    bar.innerHTML = `
      <button type="button" class="tt-back-step-btn bus-line-chip ${activeLine === "ALL" ? "active" : ""}" data-bus-line="ALL">Wszystkie linie</button>
      ${lines.map((ln) => `
        <button type="button" class="tt-back-step-btn bus-line-chip ${activeLine === ln ? "active" : ""}" data-bus-line="${esc(ln)}">Linia ${esc(ln)}</button>
      `).join("")}
    `;

    bar.querySelectorAll("[data-bus-line]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-bus-line") || "ALL";
        sfx("move");
        onPick(picked);
      });
    });
  }

  /* ==================== 4. ZAKŁADKA 1: NA ŻYWO (PN–PT) ==================== */
  function renderLiveTab() {
    const body = $("bus-content-body");
    if (!body) return;

    const stop = getActiveStop();
    const st = getActiveState();

    if (!isSchoolWeekday() && !busForceWeekendLive) {
      renderLineFilterBar([], "ALL", () => {});
      body.innerHTML = `
        <div class="bus-weekend-card">
          <div class="bus-weekend-badge">PONIEDZIAŁEK – PIĄTEK</div>
          <h3>Podgląd Live działa w dni nauki szkolnej (Pn–Pt)</h3>
          <p>${esc(st.stopTitle || stop.defaultTitle)} (<strong>${esc(stop.id)}</strong>) — w weekendy odświeżanie Live jest wstrzymane.</p>
          <div class="bus-weekend-actions">
            <button type="button" class="dir-open-original-btn" id="bus-weekend-to-sched">Zobacz Rozkład (Pn–Pt)</button>
            <button type="button" class="tt-back-step-btn" id="bus-weekend-force-live">Sprawdź Live teraz</button>
          </div>
        </div>
      `;
      $("bus-weekend-to-sched")?.addEventListener("click", () => { sfx("select"); setBusTab("schedule"); });
      $("bus-weekend-force-live")?.addEventListener("click", () => {
        sfx("select");
        busForceWeekendLive = true;
        fetchBusLiveJson(true);
      });
      return;
    }

    const liveLines = [...new Set(st.liveRows.map((r) => r.line).filter((l) => l && l !== "?"))]
      .sort((a, b) => a.localeCompare(b, "pl", { numeric: true }));
    if (busLiveFilterLine !== "ALL" && !liveLines.includes(busLiveFilterLine)) {
      busLiveFilterLine = "ALL";
    }
    renderLineFilterBar(liveLines, busLiveFilterLine, (picked) => {
      busLiveFilterLine = picked;
      renderBusUI();
    });

    if (busIsLoading && st.liveRows.length === 0) {
      body.innerHTML = `<div class="bus-empty-box"><strong>Pobieranie odjazdów na żywo...</strong><span>Przystanek ${esc(stop.id)}</span></div>`;
      return;
    }

    if (st.lastError && st.liveRows.length === 0) {
      body.innerHTML = `
        <div class="bus-empty-box">
          <strong>Brak odpowiedzi JSON z Kiedy Przyjedzie</strong>
          <span>${esc(st.lastError)}</span>
          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="zsa-refresh-btn" id="bus-retry-btn">Spróbuj ponownie</button>
            <button type="button" class="dir-open-original-btn" id="bus-err-to-sched">Otwórz Rozkład (Pn–Pt)</button>
          </div>
        </div>
      `;
      $("bus-retry-btn")?.addEventListener("click", () => window.refreshZsaBuses());
      $("bus-err-to-sched")?.addEventListener("click", () => { sfx("select"); setBusTab("schedule"); });
      return;
    }

    const filtered = busLiveFilterLine === "ALL"
      ? st.liveRows
      : st.liveRows.filter((r) => r.line === busLiveFilterLine);

    if (filtered.length === 0) {
      body.innerHTML = `
        <div class="bus-empty-box">
          <strong>Brak najbliższych odjazdów na żywo</strong>
          <span>W tej chwili brak kursów z przystanku ${esc(stop.id)}. Sprawdź pełny rozkład Pn–Pt.</span>
          <div style="margin-top:12px;">
            <button type="button" class="dir-open-original-btn" id="bus-empty-to-sched">Otwórz Rozkład (Pn–Pt)</button>
          </div>
        </div>
      `;
      $("bus-empty-to-sched")?.addEventListener("click", () => { sfx("select"); setBusTab("schedule"); });
      return;
    }

    const msgHtml = st.messages.length > 0
      ? `<div class="bus-alerts-box">${st.messages.map((m) => `<div class="bus-alert-row">${window.ZSA_ICONS?.alert || ""} <span>${esc(m)}</span></div>`).join("")}</div>`
      : "";

    const rowsHtml = filtered.map((r) => {
      const soonCls = r.atStop || (r.minutesAway !== null && r.minutesAway <= 5) ? "is-soon" : "";
      const liveTag = r.isLive
        ? `<span class="bus-gps-tag"><i class="bus-gps-dot"></i> Live GPS</span>`
        : `<span class="bus-sched-tag">Rozkład</span>`;
      const clockBadge = r.clockHm && r.shortEta !== r.clockHm
        ? `<span class="bus-eta-clock">(${esc(r.clockHm)})</span>`
        : "";

      return `
        <div class="bus-dep-row ${r.atStop ? "is-arriving" : ""}">
          <div class="bus-line-pill-compact">
            ${BUS_ICON_SVG}
            <strong class="bus-line-num">${esc(r.line)}</strong>
            <span class="bus-dash">—</span>
            <strong class="bus-eta-main ${soonCls}">${esc(r.shortEta)}</strong>
            ${clockBadge}
          </div>
          <div class="bus-dep-main">
            <div class="bus-dep-dir">${esc(r.direction)}</div>
          </div>
          <div class="bus-dep-meta">${liveTag}</div>
        </div>
      `;
    }).join("");

    body.innerHTML = `${msgHtml}<div class="bus-dep-list">${rowsHtml}</div>`;
  }

  /* ==================== 5. ZAKŁADKA 2: ROZKŁAD (PN–PT) ==================== */
  function findNextDepartureForLine(flatList, line, nowMin) {
    return (flatList || []).find((d) => d.line === line && d.totalMin >= nowMin) || null;
  }

  function renderScheduleTab() {
    const body = $("bus-content-body");
    if (!body) return;

    const stop = getActiveStop();
    const schedules = stop.schedules;
    const flatDeps = stop.flatDepartures;
    const allLineIds = schedules.map((s) => s.line);

    if (busSchedFilterLine !== "ALL" && !allLineIds.includes(busSchedFilterLine)) {
      busSchedFilterLine = "ALL";
    }

    renderLineFilterBar(allLineIds, busSchedFilterLine, (picked) => {
      busSchedFilterLine = picked;
      renderBusUI();
    });

    const nowMin = getNowMinutes();

    /* --- WIDOK A: POJEDYNCZA WYBRANA LINIA --- */
    if (busSchedFilterLine !== "ALL") {
      const sched = schedules.find((s) => s.line === busSchedFilterLine);
      if (!sched) return;

      const lineDeps = flatDeps.filter((d) => d.line === sched.line);
      const nextDep = findNextDepartureForLine(flatDeps, sched.line, nowMin);

      const hourKeys = Object.keys(sched.hours)
        .map(Number)
        .sort((a, b) => a - b);

      let nextMarked = false;
      const tableRows = hourKeys.map((hr) => {
        const hh = String(hr).padStart(2, "0");
        const tokens = sched.hours[hr] || [];
        const pillsHtml = tokens.map((tok) => {
          const m = String(tok).match(/^(\d{2})([A-Za-z]*)$/);
          if (!m) return "";
          const mm = m[1];
          const variant = (m[2] || "").toUpperCase();
          const fullHm = `${hh}:${mm}`;
          const totalMin = hr * 60 + Number(mm);
          const isPast = totalMin < nowMin;
          let isNext = false;
          if (!isPast && !nextMarked) {
            isNext = true;
            nextMarked = true;
          }
          const tip = variant && sched.legend[variant]
            ? `Godzina ${fullHm} • ${variant}: ${sched.legend[variant]}`
            : `Odjazd o godzinie ${fullHm} → ${sched.direction}`;

          return `
            <span class="bus-time-chip ${isPast ? "is-past" : ""} ${isNext ? "is-next" : ""}" title="${esc(tip)}">
              <span class="bus-time-hm">${fullHm}</span>
              ${variant ? `<span class="bus-var-badge">${esc(variant)}</span>` : ""}
            </span>
          `;
        }).join("");

        return `
          <tr>
            <th class="bus-sched-hour">${hh}:00</th>
            <td class="bus-sched-mins">${pillsHtml}</td>
          </tr>
        `;
      }).join("");

      const legendEntries = Object.entries(sched.legend || {});
      const legendHtml = legendEntries.length > 0
        ? `
          <div class="bus-legend-card">
            <div class="bus-legend-title">Legenda oznaczeń — Linia ${esc(sched.line)}</div>
            <div class="bus-legend-list">
              ${legendEntries.map(([code, desc]) => `
                <div class="bus-legend-item">
                  <span class="bus-var-badge is-legend">${esc(code)}</span>
                  <span>${esc(desc)}</span>
                </div>
              `).join("")}
            </div>
          </div>
        `
        : "";

      body.innerHTML = `
        <div class="bus-line-banner">
          <div class="bus-line-banner-left">
            <div class="bus-line-badge">${esc(sched.line)}</div>
            <div class="bus-line-banner-info">
              <div class="bus-line-banner-title">Linia ${esc(sched.line)} → ${esc(sched.direction)}</div>
              <div class="bus-line-banner-sub">Poniedziałek – Piątek • ${lineDeps.length} kursów dziennie</div>
            </div>
          </div>
          <div class="bus-line-banner-right">
            ${nextDep
              ? `<span class="bus-next-pill">Najbliższy: <strong>${esc(nextDep.clockHm)}${nextDep.variant ? " " + esc(nextDep.variant) : ""}</strong></span>`
              : `<span class="bus-sched-tag">Koniec kursów dziś</span>`}
          </div>
        </div>

        <div class="bus-sched-table-wrap">
          <table class="tt-table bus-sched-table">
            <thead>
              <tr>
                <th style="width:78px;text-align:center;">Godz.</th>
                <th>Godziny odjazdu (pełny format HH:MM)</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>

        ${legendHtml}
      `;
      return;
    }

    /* --- WIDOK B: WSZYSTKIE LINIE NA AKTYWNYM PRZYSTANKU --- */
    const cardsHtml = schedules.map((sched) => {
      const count = flatDeps.filter((d) => d.line === sched.line).length;
      const nextDep = findNextDepartureForLine(flatDeps, sched.line, nowMin);
      return `
        <button type="button" class="bus-overview-card" data-bus-pick-line="${esc(sched.line)}">
          <div class="bus-overview-top">
            <span class="bus-overview-line">${BUS_ICON_SVG} Linia ${esc(sched.line)}</span>
            <span class="bus-overview-count">${count} kursów</span>
          </div>
          <div class="bus-overview-dir">→ ${esc(sched.direction)}</div>
          <div class="bus-overview-next">
            ${nextDep
              ? `Najbliższy: <strong>${esc(nextDep.clockHm)}${nextDep.variant ? " " + esc(nextDep.variant) : ""}</strong>`
              : `<span>Koniec kursów na dziś</span>`}
          </div>
        </button>
      `;
    }).join("");

    const byHour = new Map();
    let nextGlobalMarked = false;
    flatDeps.forEach((d) => {
      const isPast = d.totalMin < nowMin;
      let isNext = false;
      if (!isPast && !nextGlobalMarked) {
        isNext = true;
        nextGlobalMarked = true;
      }
      if (!byHour.has(d.hour)) byHour.set(d.hour, []);
      byHour.get(d.hour).push({ ...d, isPast, isNext });
    });

    const hoursSorted = Array.from(byHour.keys()).sort((a, b) => a - b);
    const combinedRows = hoursSorted.map((hr) => {
      const hh = String(hr).padStart(2, "0");
      const chips = byHour.get(hr).map((it) => {
        const tip = `Linia ${it.line} (${it.direction}) • Odjazd o ${it.clockHm}${it.variantDesc ? ` • ${it.variant}: ${it.variantDesc}` : ""}`;
        return `
          <button type="button" class="bus-all-chip ${it.isPast ? "is-past" : ""} ${it.isNext ? "is-next" : ""}" data-bus-pick-line="${esc(it.line)}" title="${esc(tip)}">
            <span class="bus-all-chip-line">L${esc(it.line)}</span>
            <span class="bus-all-chip-time">${esc(it.clockHm)}</span>
            ${it.variant ? `<span class="bus-var-badge">${esc(it.variant)}</span>` : ""}
          </button>
        `;
      }).join("");

      return `
        <tr>
          <th class="bus-sched-hour">${hh}:00</th>
          <td class="bus-sched-mins">${chips}</td>
        </tr>
      `;
    }).join("");

    body.innerHTML = `
      <div class="bus-sched-header-note">
        <span>Wybierz linię, aby zobaczyć jej dokładny rozkład i legendę (<strong>A / B</strong>), albo sprawdź tabelę zbiorczą poniżej.</span>
      </div>

      <div class="bus-overview-grid">${cardsHtml}</div>

      <div class="bus-sched-table-wrap">
        <table class="tt-table bus-sched-table">
          <thead>
            <tr>
              <th style="width:78px;text-align:center;">Godz.</th>
              <th>Wszystkie odjazdy (Nr linii + Pełna godzina HH:MM)</th>
            </tr>
          </thead>
          <tbody>${combinedRows}</tbody>
        </table>
      </div>
    `;

    body.querySelectorAll("[data-bus-pick-line]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ln = btn.getAttribute("data-bus-pick-line");
        if (!ln) return;
        sfx("select");
        busSchedFilterLine = ln;
        renderBusUI();
        body.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function renderBusUI() {
    const viewEl = $("zsa-buses-view");
    if (!viewEl || !busIsOpen) return;

    document.querySelectorAll("#zsa-buses-view [data-bus-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-bus-tab") === busActiveTab);
    });
    document.querySelectorAll("#bus-stop-switcher [data-bus-stop]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-bus-stop") === activeStopId);
    });
    updateBusHeaderStatus();

    if (busActiveTab === "live") renderLiveTab();
    else renderScheduleTab();
  }

  function setBusTab(tab) {
    busActiveTab = tab === "schedule" ? "schedule" : "live";
    renderBusUI();
    if (window.ZSA_I18N && typeof window.ZSA_I18N.rescanNow === "function") {
      window.ZSA_I18N.rescanNow();
    }
  }

  function selectBusStop(stopId) {
    if (!BUS_STOPS[stopId] || stopId === activeStopId) return;
    activeStopId = stopId;
    busLiveFilterLine = "ALL";
    busSchedFilterLine = "ALL";
    busSecondsToRefresh = BUS_CONFIG.refreshIntervalSec;
    try { localStorage.setItem(BUS_SELECTED_STOP_KEY, stopId); } catch (_) {}
    loadCachesForStop(stopId);
    renderBusUI();
    if (isSchoolWeekday() || busForceWeekendLive) {
      fetchBusLiveJson(false);
    }
  }

  function startPolling() {
    stopPolling();
    busSecondsToRefresh = BUS_CONFIG.refreshIntervalSec;
    busCountdownTimer = setInterval(() => {
      if (!busIsOpen || document.hidden) return;
      if (!isSchoolWeekday() && !busForceWeekendLive) return;
      if (busActiveTab !== "live") return;
      busSecondsToRefresh--;
      if (busSecondsToRefresh <= 0) {
        busSecondsToRefresh = BUS_CONFIG.refreshIntervalSec;
        fetchBusLiveJson(false);
      } else {
        updateBusHeaderStatus();
      }
    }, 1000);
  }

  function stopPolling() {
    if (busCountdownTimer) {
      clearInterval(busCountdownTimer);
      busCountdownTimer = null;
    }
  }

  /* ==================== 6. HOOKI DLA base.js ==================== */
  window.getActiveZsaBusUrl = function () {
    const mode = busActiveTab === "schedule" ? "timetable" : "departures";
    return `https://lomza.kiedyprzyjedzie.pl/#/stops/${activeStopId}/${mode}`;
  };

  window.onOpenZsaBuses = function () {
    busIsOpen = true;
    BUS_STOP_ORDER.forEach((id) => loadCachesForStop(id));
    renderBusUI();
    startPolling();
    if (isSchoolWeekday() || busForceWeekendLive) {
      fetchBusLiveJson(false);
    }
  };

  window.onCloseZsaBuses = function () {
    busIsOpen = false;
    stopPolling();
  };

  window.refreshZsaBuses = function () {
    sfx("select");
    busSecondsToRefresh = BUS_CONFIG.refreshIntervalSec;
    if (busActiveTab === "schedule") {
      renderBusUI();
      return;
    }
    fetchBusLiveJson(true);
  };

  window.cycleZsaBusesTab = function (delta) {
    const order = ["live", "schedule"];
    const next = order[(Math.max(0, order.indexOf(busActiveTab)) + delta + order.length) % order.length];
    sfx("move");
    setBusTab(next);
    return true;
  };

  function initBusesDom() {
    document.querySelectorAll("#zsa-buses-view [data-bus-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.getAttribute("data-bus-tab");
        if (t === busActiveTab) return;
        sfx("move");
        setBusTab(t);
      });
    });

    document.querySelectorAll("#bus-stop-switcher [data-bus-stop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-bus-stop");
        if (!sid || sid === activeStopId) return;
        sfx("select");
        selectBusStop(sid);
      });
    });

    $("bus-refresh-btn")?.addEventListener("click", () => window.refreshZsaBuses());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBusesDom);
  } else {
    initBusesDom();
  }
})();
