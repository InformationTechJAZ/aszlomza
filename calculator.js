/* =========================================================================
   ZSAGames — Aplikacja "Kalkulator Ocen" (Native PS4 Orbis OS)
   - Średnia ważona + import przedmiotów z Szybkiego Librusa
   - Symulator wyciągania średniej (na zdaną / pasek / dowolny cel)
   - Przelicznik punktów (%) na ocenę wg dokładnej skali 15-stopniowej
   ========================================================================= */
(function () {
  "use strict";

  const POINTS_GRADE_SCALE = [
    { min: 99, max: 100, range: "100–99%", label: "celująca", short: "6", num: 6.0 },
    { min: 97, max: 98,  range: "98–97%",  label: "bardzo dobra +", short: "5+", num: 5.5 },
    { min: 94, max: 96,  range: "96–94%",  label: "bardzo dobra", short: "5", num: 5.0 },
    { min: 91, max: 93,  range: "93–91%",  label: "bardzo dobra −", short: "5-", num: 4.8 },
    { min: 86, max: 90,  range: "90–86%",  label: "dobra +", short: "4+", num: 4.5 },
    { min: 74, max: 85,  range: "85–74%",  label: "dobra", short: "4", num: 4.0 },
    { min: 71, max: 73,  range: "73–71%",  label: "dobra −", short: "4-", num: 3.8 },
    { min: 68, max: 70,  range: "70–68%",  label: "dostateczna +", short: "3+", num: 3.5 },
    { min: 54, max: 67,  range: "67–54%",  label: "dostateczna", short: "3", num: 3.0 },
    { min: 51, max: 53,  range: "53–51%",  label: "dostateczna −", short: "3-", num: 2.8 },
    { min: 46, max: 50,  range: "50–46%",  label: "dopuszczająca +", short: "2+", num: 2.5 },
    { min: 38, max: 45,  range: "45–38%",  label: "dopuszczająca", short: "2", num: 2.0 },
    { min: 34, max: 37,  range: "37–34%",  label: "dopuszczająca −", short: "2-", num: 1.8 },
    { min: 33, max: 33,  range: "33%",     label: "niedostateczna +", short: "1+", num: 1.5 },
    { min: 0,  max: 32,  range: "32–0%",   label: "niedostateczna", short: "1", num: 1.0 }
  ];

  const QUICK_GRADES = ["6", "5+", "5", "5-", "4+", "4", "4-", "3+", "3", "3-", "2+", "2", "2-", "1+", "1"];
  const WEIGHT_OPTIONS = [1, 2, 3, 4, 5, 6];

  const CALC_ORDER = ["avg", "points", "attendance", "behavior"];
  const CALC_TITLES = {
    avg: "Średnia i Wyciąganie Oceny",
    points: "Ocena z Punktów (%)",
    attendance: "Bezpieczna Frekwencja",
    behavior: "Punkty Zachowania (Statut ZSA)"
  };

  let calcViewStep = "HUB";     // "HUB" | "TOOL"
  let activeTab = "avg";        // "avg" | "points" | "attendance" | "behavior"
  let plusMinusRule = "zsa";    // "zsa" (+0.50 / -0.20) | "classic" (+0.50 / -0.25)

  // Stan zakładki 3: Bezpieczna Frekwencja
  let attPresent = 85;
  let attAbsent = 15;
  let attSelectedKey = "OVERALL"; // "OVERALL" lub lessonId z Librusa

  // Stan zakładki 4: Punkty Zachowania wg Statutu ZSA (§59 i §39)
  const ZSA_BEHAVIOR_START_PTS = 35;
  const BEHAVIOR_ITEMS = [
    // Dodatnie
    { id: "perf_month", group: "plus", label: "100% frekwencji w miesiącu", pts: 10 },
    { id: "class_work", group: "plus", label: "Praca na rzecz klasy (śr. +3 pkt)", pts: 3 },
    { id: "school_life", group: "plus", label: "Udział w życiu szkoły", pts: 5 },
    { id: "samorzad", group: "plus", label: "Samorząd uczniowski / aktywność", pts: 10 },
    { id: "events", group: "plus", label: "Organizacja imprez szkolnych", pts: 12 },
    { id: "competitions", group: "plus", label: "Konkursy / zawody / sztandar / wolontariat", pts: 10 },
    // Ujemne
    { id: "nb_hour", group: "minus", label: "Godzina nieusprawiedliwiona (nb)", pts: -5, tracksNb: true },
    { id: "late", group: "minus", label: "Spóźnienie na lekcję (s)", pts: -2 },
    { id: "dress", group: "minus", label: "Brak stroju galowego / munduru", pts: -5 },
    { id: "phone", group: "minus", label: "Telefon / jedzenie na lekcji", pts: -5 },
    { id: "elevator", group: "minus", label: "Jazda windą bez zgody", pts: -5 },
    { id: "smoking", group: "minus", label: "Palenie papierosów / e-papierosów", pts: -10 },
    { id: "cheating", group: "minus", label: "Oszustwo / ściąganie", pts: -10 },
    { id: "vehicle", group: "minus", label: "Poruszanie się pojazdami między lekcjami", pts: -10 },
    { id: "vandalism", group: "minus", label: "Wandalizm / niszczenie mienia", pts: -20 },
    { id: "warn_tutor", group: "minus", label: "Upomnienie wychowawcy", pts: -15 },
    { id: "reprimand_tutor", group: "minus", label: "Nagana wychowawcy", pts: -20 },
    { id: "warn_dir", group: "minus", label: "Upomnienie Dyrektora", pts: -30 }
  ];
  let behaviorCounts = {};
  let behaviorCustomPlus = 0;
  let behaviorCustomMinus = 0;
  BEHAVIOR_ITEMS.forEach((it) => { behaviorCounts[it.id] = 0; });
  let selectedQuickGrade = "5";
  let selectedQuickWeight = 3;
  let goalWeight = 3;
  let goalTarget = 4.75;
  let gradesList = [];          // [{ id, label, weight, note, fromLibrus }]
  let activeSubjectName = "";
  let overallBaselineAvg = null;
  let overallSubjectNames = [];
  let selectedSimSubject = "";
  let lastPointsGrade = null;
  let attImportedFromLibrus = false;
  let behImportedFromLibrus = false;
  let librusBehaviorBase = ZSA_BEHAVIOR_START_PTS;
  let librusBehaviorEntries = []; // [{ id, points, positive, title, date, teacher, included }]
  let librusBehaviorNotes = [];   // [{ id, positive, category, title, date, teacher }]

  const CALC_STORAGE_KEY = "zsa_calc_state_v1";
  const $ = (id) => document.getElementById(id);

  function saveCalcLocalState() {
    try {
      const prevRaw = localStorage.getItem(CALC_STORAGE_KEY);
      const prev = prevRaw ? JSON.parse(prevRaw) : {};
      const manualGrades = gradesList.filter((g) => !g.fromLibrus);
      localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify({
        plusMinusRule,
        goalTarget,
        goalWeight,
        grades: manualGrades,
        behaviorCounts: behImportedFromLibrus ? (prev.behaviorCounts || {}) : behaviorCounts,
        behaviorCustomPlus,
        behaviorCustomMinus
      }));
    } catch (_) {}
  }

  function loadCalcLocalState() {
    try {
      const raw = localStorage.getItem(CALC_STORAGE_KEY);
      if (!raw) return;
      const st = JSON.parse(raw);
      if (st.plusMinusRule === "zsa" || st.plusMinusRule === "classic") plusMinusRule = st.plusMinusRule;
      if (typeof st.goalTarget === "number" && st.goalTarget >= 1 && st.goalTarget <= 6) goalTarget = st.goalTarget;
      if (typeof st.goalWeight === "number" && st.goalWeight >= 1 && st.goalWeight <= 6) goalWeight = st.goalWeight;
      if (Array.isArray(st.grades)) gradesList = st.grades;
      if (st.behaviorCounts && typeof st.behaviorCounts === "object") {
        BEHAVIOR_ITEMS.forEach((it) => {
          behaviorCounts[it.id] = Math.max(0, Number(st.behaviorCounts[it.id]) || 0);
        });
      }
      if (typeof st.behaviorCustomPlus === "number") behaviorCustomPlus = Math.max(0, st.behaviorCustomPlus);
      if (typeof st.behaviorCustomMinus === "number") behaviorCustomMinus = Math.max(0, st.behaviorCustomMinus);
    } catch (_) {}
  }

  function sfx(type) {
    if (typeof playCustomWav === "function") {
      try { playCustomWav(type); } catch (_) {}
    }
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function gradeToNumeric(rawGrade) {
    const clean = String(rawGrade || "")
      .trim()
      .replace("−", "-")
      .replace(/\s+/g, "");
    const m = clean.match(/^([1-6])([+-])?$/);
    if (!m) return null;

    const base = parseInt(m[1], 10);
    const mod = m[2] || "";
    const plusVal = 0.5;
    const minusVal = plusMinusRule === "zsa" ? 0.2 : 0.25;

    if (mod === "+") return Math.min(6, base + plusVal);
    if (mod === "-") return Math.max(1, base - minusVal);
    return base;
  }

  function numericToClosestSchoolGrade(val) {
    // Zwraca najniższą ocenę szkolną >= val
    const ordered = QUICK_GRADES.slice().reverse(); // od 1 do 6
    for (const g of ordered) {
      const n = gradeToNumeric(g);
      if (n !== null && n >= val - 1e-9) {
        return { label: g, num: n };
      }
    }
    return null;
  }

  function gradeToneClass(rawGrade) {
    const num = gradeToNumeric(rawGrade);
    if (num === null) return "lib-g-neutral";
    if (num >= 5) return "lib-g-high";
    if (num >= 4) return "lib-g-good";
    if (num >= 2) return "lib-g-mid";
    return "lib-g-low";
  }

  function estimateFinalGrade(avg) {
    if (avg >= 5.5) return "6 (celująca)";
    if (avg >= 4.75) return "5 (bardzo dobra)";
    if (avg >= 3.75) return "4 (dobra)";
    if (avg >= 2.75) return "3 (dostateczna)";
    if (avg >= 1.75) return "2 (dopuszczająca)";
    return "1 (niedostateczna)";
  }

  /* ==================== INTEGRACJA Z SZYBKIM LIBRUSEM ==================== */
  function syncLibrusSourceBar() {
    const barEl = $("calc-librus-bar");
    if (!barEl) return;

    const store = window.ZSA_LIBRUS_STORE;
    const loggedIn = Boolean(store && store.isLoggedIn());

    const topLibBtn = $("calc-top-librus-btn");
    if (topLibBtn) {
      topLibBtn.textContent = loggedIn ? "● Librus połączony" : "Połącz z Librusem";
      topLibBtn.classList.toggle("is-librus-on", loggedIn);
    }

    if (!loggedIn) {
      barEl.style.display = "none";
      barEl.innerHTML = "";
      if ($("calc-hub-meta-avg")) $("calc-hub-meta-avg").textContent = "Otwórz kalkulator średniej";
      return;
    }

    const subjects = store.getSubjects();
    const totalGradesAll = subjects.reduce((acc, s) => acc + s.grades.length, 0);
    barEl.style.display = "flex";
    if ($("calc-hub-meta-avg")) $("calc-hub-meta-avg").textContent = `Połączono z Librusem (${subjects.length} przedmiotów)`;
    barEl.innerHTML = `
      <div class="calc-lib-online">
        <div class="calc-lib-connected">
          <i class="calc-online-dot"></i>
          <span>Połączono z Szybkim Librusem</span>
        </div>
        <div class="calc-lib-controls">
          <select id="calc-librus-subj-select" class="lib-select calc-lib-select">
            <option value="">— Wybierz przedmiot lub całość (${subjects.length}) —</option>
            <option value="__ALL__" ${activeSubjectName === "__ALL__" ? "selected" : ""}>★ Wszystkie oceny — Średnia ogólna (${subjects.length} przedm., ${totalGradesAll} oc.)</option>
            ${subjects
              .map(
                (s) =>
                  `<option value="${esc(s.name)}" ${s.name === activeSubjectName ? "selected" : ""}>${esc(s.name)} (${s.grades.length} oc.)</option>`
              )
              .join("")}
          </select>
          <button type="button" class="dir-open-original-btn lib-compact-btn" id="calc-import-librus-btn">
            Wczytaj
          </button>
          <button type="button" class="zsa-refresh-btn lib-compact-btn" id="calc-import-all-librus-btn" title="Wczytaj wszystkie oceny ze wszystkich przedmiotów, aby policzyć i symulować ogólną średnią na półrocze">
            Wszystkie (Półrocze)
          </button>
        </div>
      </div>
    `;

    const sel = $("calc-librus-subj-select");
    const doImport = () => {
      const subjName = sel?.value || "";
      if (!subjName) return;
      if (subjName === "__ALL__") {
        importAllGradesFromLibrus();
      } else {
        importGradesFromLibrusSubject(subjName);
      }
    };

    sel?.addEventListener("change", doImport);
    $("calc-import-librus-btn")?.addEventListener("click", doImport);
    $("calc-import-all-librus-btn")?.addEventListener("click", () => {
      if (sel) sel.value = "__ALL__";
      importAllGradesFromLibrus();
    });
  }

  function computeOverallAverageFromList(list) {
    const bySubj = new Map();
    let totalW = 0;
    let totalWSum = 0;
    let validCount = 0;

    list.forEach((item) => {
      const val = gradeToNumeric(item.label);
      if (val === null) return;
      const w = Number(item.weight) || 1;
      totalWSum += val * w;
      totalW += w;
      validCount++;

      const subjKey = (item.subject || "").trim() || "Ogólne / Nowe";
      if (!bySubj.has(subjKey)) {
        bySubj.set(subjKey, { name: subjKey, wSum: 0, wTotal: 0, count: 0, simCount: 0 });
      }
      const b = bySubj.get(subjKey);
      b.wSum += val * w;
      b.wTotal += w;
      b.count++;
      if (!item.fromLibrus) b.simCount++;
    });

    const subjectRows = Array.from(bySubj.values())
      .filter((b) => b.wTotal > 0)
      .map((b) => ({ ...b, avg: b.wSum / b.wTotal }))
      .sort((a, b) => a.name.localeCompare(b.name, "pl"));

    const overallSubjAvg = subjectRows.length > 0
      ? subjectRows.reduce((acc, r) => acc + r.avg, 0) / subjectRows.length
      : 0;
    const weightedAllAvg = totalW > 0 ? totalWSum / totalW : 0;

    return { subjectRows, overallSubjAvg, weightedAllAvg, totalW, totalWSum, validCount };
  }

  function importAllGradesFromLibrus() {
    const store = window.ZSA_LIBRUS_STORE;
    if (!store || !store.isLoggedIn()) return;

    const subjects = store.getSubjects();
    if (!subjects || subjects.length === 0) return;

    activeSubjectName = "__ALL__";
    overallSubjectNames = subjects.map((s) => s.name);
    if (!selectedSimSubject || !overallSubjectNames.includes(selectedSimSubject)) {
      selectedSimSubject = overallSubjectNames[0] || "";
    }

    const imported = [];
    let skippedCount = 0;
    const ts = Date.now();

    subjects.forEach((subj, sIdx) => {
      subj.grades.forEach((g, gIdx) => {
        const raw = String(g.grade ?? g.value ?? "").trim();
        if (gradeToNumeric(raw) === null) {
          skippedCount++;
          return;
        }
        const wNum = parseFloat(String(g.weight || "1").replace(",", "."));
        const weight = !Number.isNaN(wNum) && wNum > 0 ? wNum : 1;
        const catPart = g.category || g.semesterLabel || "Ocena";
        imported.push({
          id: `lib-all-${ts}-${sIdx}-${gIdx}`,
          label: raw.replace("−", "-"),
          weight,
          subject: subj.name,
          note: `${subj.name} • ${catPart}`,
          fromLibrus: true
        });
      });
    });

    gradesList = imported;
    const baseStats = computeOverallAverageFromList(imported);
    overallBaselineAvg = baseStats.subjectRows.length > 0 ? baseStats.overallSubjAvg : null;
    sfx("select");

    const noteEl = $("calc-import-note");
    if (noteEl) {
      noteEl.style.display = "block";
      noteEl.textContent =
        skippedCount > 0
          ? `Wczytano wszystkie oceny (${imported.length} ocen z ${baseStats.subjectRows.length} przedmiotów; pominięto ${skippedCount} wpisów bez wartości). Dodaj poniżej nową ocenę, aby zasymulować nową średnią na półrocze!`
          : `Wczytano wszystkie oceny (${imported.length} ocen z ${baseStats.subjectRows.length} przedmiotów). Dodaj poniżej nową ocenę, aby zasymulować nową średnią na półrocze!`;
    }

    syncLibrusSourceBar();
    renderAverageTab();
  }

  function importGradesFromLibrusSubject(subjName) {
    const store = window.ZSA_LIBRUS_STORE;
    if (!store || !store.isLoggedIn()) return;

    const subjects = store.getSubjects();
    const subj = subjects.find((s) => s.name === subjName);
    if (!subj) return;

    activeSubjectName = subj.name;
    overallBaselineAvg = null;
    const imported = [];
    let skippedCount = 0;

    subj.grades.forEach((g, idx) => {
      const raw = String(g.grade ?? g.value ?? "").trim();
      if (gradeToNumeric(raw) === null) {
        skippedCount++;
        return;
      }
      const wNum = parseFloat(String(g.weight || "1").replace(",", "."));
      const weight = !Number.isNaN(wNum) && wNum > 0 ? wNum : 1;
      imported.push({
        id: `lib-${Date.now()}-${idx}`,
        label: raw.replace("−", "-"),
        weight,
        note: g.category || g.semesterLabel || "Librus",
        fromLibrus: true
      });
    });

    gradesList = imported;
    sfx("select");

    const noteEl = $("calc-import-note");
    if (noteEl) {
      noteEl.style.display = "block";
      noteEl.textContent =
        skippedCount > 0
          ? `Wczytano ${imported.length} ocen z przedmiotu „${subj.name}” (pominięto ${skippedCount} niepunktowych wpisów np. +/np/bz).`
          : `Wczytano ${imported.length} ocen z przedmiotu „${subj.name}” z Szybkiego Librusa.`;
    }

    renderAverageTab();
  }

  /* ==================== TAB 1: ŚREDNIA I WYCIĄGANIE OCENY ==================== */
  function renderQuickPickers() {
    const gradeSel = $("calc-grade-select");
    if (gradeSel) {
      if (gradeSel.options.length === 0) {
        gradeSel.innerHTML = QUICK_GRADES.map((g) => `<option value="${g}">Ocena ${g}</option>`).join("");
      }
      gradeSel.value = selectedQuickGrade;
    }

    const weightSel = $("calc-weight-select");
    if (weightSel) {
      if (weightSel.options.length === 0) {
        const wNames = { 1: "Waga 1 (Akt/PD)", 2: "Waga 2 (Test)", 3: "Waga 3 (Kartk./Odp.)", 4: "Waga 4", 5: "Waga 5", 6: "Waga 6 (Sprawdzian)" };
        weightSel.innerHTML = WEIGHT_OPTIONS.map((w) => `<option value="${w}">${wNames[w] || `Waga ${w}`}</option>`).join("");
      }
      weightSel.value = String(selectedQuickWeight);
    }

    const goalWeightSel = $("calc-goal-weight-select");
    if (goalWeightSel) {
      if (goalWeightSel.options.length === 0) {
        goalWeightSel.innerHTML = WEIGHT_OPTIONS.map((w) => `<option value="${w}">Nowa ocena: waga ${w}</option>`).join("");
      }
      goalWeightSel.value = String(goalWeight);
    }

    const goalPresetSel = $("calc-goal-preset-select");
    const goalInput = $("calc-goal-input");
    if (goalPresetSel) {
      const presets = ["2.00", "2.75", "3.75", "4.75", "5.50"];
      const matched = presets.find((p) => Math.abs(parseFloat(p) - goalTarget) < 0.005);
      if (matched && goalPresetSel.value !== "custom") {
        goalPresetSel.value = matched;
        if (goalInput) goalInput.style.display = "none";
      } else {
        goalPresetSel.value = "custom";
        if (goalInput) {
          goalInput.style.display = "inline-block";
          goalInput.value = goalTarget.toFixed(2);
        }
      }
    }
  }

  function renderAverageTab() {
    saveCalcLocalState();
    renderQuickPickers();

    const isOverallMode = activeSubjectName === "__ALL__";
    const simRowEl = $("calc-sim-subj-row");
    const simSelEl = $("calc-sim-subj-select");
    if (simRowEl && simSelEl) {
      if (isOverallMode) {
        const namesSet = new Set(overallSubjectNames);
        gradesList.forEach((g) => { if (g.subject) namesSet.add(g.subject); });
        const sortedNames = Array.from(namesSet).sort((a, b) => a.localeCompare(b, "pl"));
        if (!selectedSimSubject || !sortedNames.includes(selectedSimSubject)) {
          selectedSimSubject = sortedNames[0] || "";
        }
        simSelEl.innerHTML =
          sortedNames.map((n) => `<option value="${esc(n)}" ${n === selectedSimSubject ? "selected" : ""}>${esc(n)}</option>`).join("") +
          `<option value="__NEW__" ${selectedSimSubject === "__NEW__" ? "selected" : ""}>+ Inny / Nowy przedmiot (z pola opisu)</option>`;
        simRowEl.style.display = "flex";
      } else {
        simRowEl.style.display = "none";
      }
    }

    const listEl = $("calc-grades-items");
    const countEl = $("calc-grades-count");
    if (countEl) countEl.textContent = String(gradesList.length);

    if (listEl) {
      if (gradesList.length === 0) {
        listEl.innerHTML = `
          <div class="calc-empty-mini">
            Brak ocen na liście. Wybierz przedmiot z Librusa lub kliknij ocenę powyżej i dodaj ręcznie.
          </div>
        `;
      } else {
        listEl.innerHTML = gradesList
          .map(
            (item) => `
            <div class="calc-grade-chip ${isOverallMode && !item.fromLibrus ? "is-simulated-grade" : ""}">
              <span class="calc-chip-val ${gradeToneClass(item.label)}">${esc(item.label)}</span>
              <div class="calc-chip-meta">
                <strong>Waga ${esc(String(item.weight))}${isOverallMode && !item.fromLibrus ? " • SYMULACJA" : ""}</strong>
                <span>${esc(item.note || item.subject || "Ocena")}</span>
              </div>
              <button type="button" class="calc-chip-del" data-del-id="${esc(item.id)}" title="Usuń ocenę">×</button>
            </div>
          `
          )
          .join("");
      }
    }

    // Obliczenia średniej
    let weightedSum = 0;
    let totalWeight = 0;
    let simpleSum = 0;
    let validCount = 0;

    gradesList.forEach((item) => {
      const val = gradeToNumeric(item.label);
      if (val === null) return;
      const w = Number(item.weight) || 1;
      weightedSum += val * w;
      totalWeight += w;
      simpleSum += val;
      validCount++;
    });

    const weightedAvg = totalWeight > 0 ? weightedSum / totalWeight : 0;
    const simpleAvg = validCount > 0 ? simpleSum / validCount : 0;
    const overallStats = isOverallMode ? computeOverallAverageFromList(gradesList) : null;
    const primaryAvg = isOverallMode && overallStats && overallStats.subjectRows.length > 0
      ? overallStats.overallSubjAvg
      : weightedAvg;

    if ($("calc-avg-main-label")) {
      $("calc-avg-main-label").textContent = isOverallMode
        ? `Średnia ogólna na półrocze (${overallStats?.subjectRows.length || 0} przedmiotów)`
        : "Średnia ważona";
    }
    if ($("calc-weighted-avg")) {
      $("calc-weighted-avg").textContent = validCount > 0 ? primaryAvg.toFixed(2) : "—";
    }

    const deltaEl = $("calc-overall-delta");
    if (deltaEl) {
      if (isOverallMode && overallBaselineAvg !== null && validCount > 0) {
        const diff = primaryAvg - overallBaselineAvg;
        if (Math.abs(diff) >= 0.005) {
          const sign = diff > 0 ? "+" : "";
          deltaEl.textContent = `${overallBaselineAvg.toFixed(2)} → ${primaryAvg.toFixed(2)} (${sign}${diff.toFixed(2)})`;
          deltaEl.className = `calc-overall-delta ${diff > 0 ? "is-up" : "is-down"}`;
          deltaEl.style.display = "inline-flex";
        } else {
          deltaEl.style.display = "none";
        }
      } else {
        deltaEl.style.display = "none";
      }
    }

    const substatsEl = $("calc-min-substats");
    if (substatsEl) {
      if (isOverallMode && overallStats) {
        substatsEl.innerHTML = `
          <span>Ważona wszystkich: <strong>${validCount > 0 ? weightedAvg.toFixed(2) : "—"}</strong></span>
          <span>•</span>
          <span>Ocen: <strong>${validCount}</strong></span>
          <span>•</span>
          <span>Wagi: <strong>${totalWeight > 0 ? Number(totalWeight.toFixed(1)) : 0}</strong></span>
        `;
      } else {
        substatsEl.innerHTML = `
          <span>Zwykła: <strong id="calc-simple-avg">${validCount > 0 ? simpleAvg.toFixed(2) : "—"}</strong></span>
          <span>•</span>
          <span>Suma wag: <strong id="calc-sum-weights">${totalWeight > 0 ? Number(totalWeight.toFixed(2)) : 0}</strong></span>
        `;
      }
    }

    if ($("calc-est-grade")) {
      if (validCount === 0) {
        $("calc-est-grade").textContent = "Dodaj oceny";
      } else if (isOverallMode) {
        $("calc-est-grade").textContent = primaryAvg >= 4.75
          ? "Świadectwo z paskiem"
          : `Do paska: +${Math.max(0, 4.75 - primaryAvg).toFixed(2)}`;
      } else {
        $("calc-est-grade").textContent = estimateFinalGrade(weightedAvg);
      }
    }

    // Podgląd średnich poszczególnych przedmiotów w trybie Średniej Ogólnej
    const subjWrapEl = $("calc-overall-subjects-wrap");
    if (subjWrapEl) {
      if (isOverallMode && overallStats && overallStats.subjectRows.length > 0) {
        subjWrapEl.style.display = "flex";
        subjWrapEl.innerHTML = `
          <div class="calc-overall-subj-head">
            <span>Średnie przedmiotów (${overallStats.subjectRows.length}) — kliknij przedmiot, aby symulować w nim ocenę:</span>
          </div>
          <div class="calc-overall-subj-chips">
            ${overallStats.subjectRows
              .map((r) => `
                <button type="button" class="calc-ov-subj-chip ${r.name === selectedSimSubject ? "active" : ""} ${r.simCount > 0 ? "has-sim" : ""}" data-pick-sim-subj="${esc(r.name)}">
                  <span class="calc-ov-subj-name">${esc(r.name)}</span>
                  <strong class="calc-ov-subj-avg">${r.avg.toFixed(2)}</strong>
                </button>
              `)
              .join("")}
          </div>
        `;
      } else {
        subjWrapEl.style.display = "none";
        subjWrapEl.innerHTML = "";
      }
    }

    // Symulator celu (wyciąganie średniej)
    const goalOut = $("calc-goal-output");
    if (!goalOut) return;

    const target = parseFloat(String(goalTarget).replace(",", "."));
    if (Number.isNaN(target) || target < 1 || target > 6) {
      goalOut.innerHTML = `<div class="calc-goal-box warn">Wpisz prawidłową docelową średnią w zakresie od 1.00 do 6.00.</div>`;
      return;
    }

    if (validCount === 0) {
      const needed = numericToClosestSchoolGrade(target);
      goalOut.innerHTML = `
        <div class="calc-goal-box">
          <div class="calc-goal-main">Brak dotychczasowych ocen</div>
          <div class="calc-goal-sub">
            Aby wystartować od średniej <strong>${target.toFixed(2)}</strong>, pierwsza ocena z wagi ${goalWeight} powinna wynosić min. <strong>${needed ? needed.label : "6"}</strong>.
          </div>
        </div>
      `;
      return;
    }

    if (isOverallMode && overallStats && overallStats.subjectRows.length > 0) {
      if (primaryAvg >= target - 1e-9) {
        const margin = primaryAvg - target;
        goalOut.innerHTML = `
          <div class="calc-goal-box ok">
            <div class="calc-goal-main">${window.ZSA_ICONS?.check || ""} Cel ogólny ${target.toFixed(2)} jest już osiągnięty!</div>
            <div class="calc-goal-sub">
              Twoja średnia ogólna na półrocze to <strong>${primaryAvg.toFixed(2)}</strong> (zapas <strong>+${margin.toFixed(2)}</strong> ponad cel).
            </div>
          </div>
        `;
        return;
      }

      const simSubjName =
        selectedSimSubject && selectedSimSubject !== "__NEW__"
          ? selectedSimSubject
          : overallStats.subjectRows[0].name;
      const targetRow = overallStats.subjectRows.find((r) => r.name === simSubjName) || overallStats.subjectRows[0];
      const nSubj = overallStats.subjectRows.length;
      const sumOtherAvgs = overallStats.subjectRows
        .filter((r) => r.name !== targetRow.name)
        .reduce((acc, r) => acc + r.avg, 0);

      const simHtmlOverall = [3, 4, 5, 6]
        .map((g) => {
          const nextSubjAvg = (targetRow.wSum + g * goalWeight) / (targetRow.wTotal + goalWeight);
          const nextOverall = (sumOtherAvgs + nextSubjAvg) / nSubj;
          const hits = nextOverall >= target - 1e-9;
          return `
            <div class="calc-sim-pill ${hits ? "hits" : ""}">
              <span><strong>${g}</strong> z ${esc(targetRow.name.slice(0, 14))}</span>
              <strong>${nextOverall.toFixed(2)}</strong>
            </div>
          `;
        })
        .join("");

      const missingOverall = target - primaryAvg;
      goalOut.innerHTML = `
        <div class="calc-goal-box reach">
          <div class="calc-goal-main">Symulacja nowej oceny (waga ${goalWeight}) z: <strong>${esc(targetRow.name)}</strong></div>
          <div class="calc-goal-sub">
            Obecna średnia ogólna: <strong>${primaryAvg.toFixed(2)}</strong> • do celu <strong>${target.toFixed(2)}</strong> brakuje <strong>+${missingOverall.toFixed(2)}</strong>.
            Dodawaj kolejne symulowane oceny po lewej, aby sprawdzić nowy wynik półrocza!
          </div>
          <div class="calc-sim-row">${simHtmlOverall}</div>
        </div>
      `;
      return;
    }

    if (weightedAvg >= target - 1e-9) {
      const margin = weightedAvg - target;
      goalOut.innerHTML = `
        <div class="calc-goal-box ok">
          <div class="calc-goal-main">${window.ZSA_ICONS?.check || ""} Cel ${target.toFixed(2)} jest już osiągnięty!</div>
          <div class="calc-goal-sub">
            Twoja średnia ważona to <strong>${weightedAvg.toFixed(2)}</strong> (zapas <strong>+${margin.toFixed(2)}</strong> ponad cel).
          </div>
        </div>
      `;
      return;
    }

    // Wymagana pojedyncza ocena z wybranej wagi: (target * (W + w) - S) / w
    const reqVal = (target * (totalWeight + goalWeight) - weightedSum) / goalWeight;

    // Podgląd symulacji dla 1 nowej oceny (2..6)
    const simGrades = [3, 4, 5, 6];
    const simHtml = simGrades
      .map((g) => {
        const nextAvg = (weightedSum + g * goalWeight) / (totalWeight + goalWeight);
        const hits = nextAvg >= target - 1e-9;
        return `
          <div class="calc-sim-pill ${hits ? "hits" : ""}">
            <span>Jeśli dostaniesz <strong>${g}</strong></span>
            <strong>${nextAvg.toFixed(2)}</strong>
          </div>
        `;
      })
      .join("");

    if (reqVal <= 6 + 1e-9) {
      const match = numericToClosestSchoolGrade(reqVal);
      const afterAvg = match
        ? (weightedSum + match.num * goalWeight) / (totalWeight + goalWeight)
        : target;

      goalOut.innerHTML = `
        <div class="calc-goal-box reach">
          <div class="calc-goal-main">
            Wystarczy ocena <span class="calc-goal-badge ${gradeToneClass(match ? match.label : "6")}">${match ? match.label : "6"}</span> z wagi ${goalWeight}
          </div>
          <div class="calc-goal-sub">
            Minimalna wymagana wartość: <strong>${reqVal.toFixed(2)}</strong>. Po otrzymaniu <strong>${match ? match.label : "6"}</strong> (waga ${goalWeight}) Twoja średnia wzrośnie do <strong>${afterAvg.toFixed(2)}</strong>.
          </div>
          <div class="calc-sim-row">${simHtml}</div>
        </div>
      `;
    } else {
      // Jedna 6 nie wystarczy — policz ile 6 lub 5 potrzeba
      const needSixes = target < 6 ? Math.ceil((target * totalWeight - weightedSum) / ((6 - target) * goalWeight)) : null;
      const needFives = target < 5 ? Math.ceil((target * totalWeight - weightedSum) / ((5 - target) * goalWeight)) : null;

      let multiMsg = "";
      if (needSixes !== null && needSixes > 0) {
        multiMsg += `Potrzebujesz jeszcze <strong>${needSixes} × ocena 6</strong> (z wagi ${goalWeight})`;
        if (needFives !== null && needFives > 0) {
          multiMsg += ` lub <strong>${needFives} × ocena 5</strong> (z wagi ${goalWeight})`;
        }
        multiMsg += ".";
      } else {
        multiMsg = "Przy obecnych ocenach osiągnięcie idealnej średniej 6.00 nie jest już matematycznie możliwe.";
      }

      goalOut.innerHTML = `
        <div class="calc-goal-box warn">
          <div class="calc-goal-main">Jedna ocena z wagi ${goalWeight} nie wystarczy (wymagane ${reqVal.toFixed(2)})</div>
          <div class="calc-goal-sub">${multiMsg}</div>
          <div class="calc-sim-row">${simHtml}</div>
        </div>
      `;
    }
  }

  /* ==================== TAB 2: OCENA Z PUNKTÓW (%) ==================== */
  function findGradeForPercent(exactPct) {
    const rounded = Math.max(0, Math.min(100, Math.round(exactPct)));
    const idx = POINTS_GRADE_SCALE.findIndex((row) => rounded >= row.min && rounded <= row.max);
    return {
      rounded,
      index: idx >= 0 ? idx : POINTS_GRADE_SCALE.length - 1,
      tier: idx >= 0 ? POINTS_GRADE_SCALE[idx] : POINTS_GRADE_SCALE[POINTS_GRADE_SCALE.length - 1]
    };
  }

  function renderPointsTab() {
    const scoredRaw = ($("calc-pts-scored")?.value || "").replace(",", ".");
    const maxRaw = ($("calc-pts-max")?.value || "").replace(",", ".");
    const scored = parseFloat(scoredRaw);
    const maxPts = parseFloat(maxRaw);

    const hasValid = !Number.isNaN(scored) && !Number.isNaN(maxPts) && maxPts > 0 && scored >= 0;
    const resultEl = $("calc-pts-result");
    const tbody = $("calc-pts-scale-tbody");

    let activeTierIdx = -1;

    if (hasValid) {
      const exactPct = (scored / maxPts) * 100;
      const { rounded, index, tier } = findGradeForPercent(exactPct);
      activeTierIdx = index;
      lastPointsGrade = {
        label: tier.short,
        fullLabel: `${tier.label} (${tier.short})`,
        exactPct,
        scored,
        maxPts
      };

      // Ile brakuje do wyższej oceny
      let nextInfoHtml = `<span class="calc-pts-next ok">Najwyższa możliwa ocena — brawo!</span>`;
      if (index > 0) {
        const higher = POINTS_GRADE_SCALE[index - 1];
        const exactMinPts = ((higher.min - 0.5) / 100) * maxPts;
        const diffPts = Math.max(0.1, Number((exactMinPts - scored).toFixed(1)));
        nextInfoHtml = `<span class="calc-pts-next">Do oceny <strong>${higher.label} (${higher.short})</strong> [${higher.min}%] brakuje min. <strong>${diffPts} pkt</strong></span>`;
      }

      const barWidth = Math.max(0, Math.min(100, exactPct));

      if (resultEl) {
        resultEl.innerHTML = `
          <div class="calc-pts-hero">
            <div class="calc-pts-big-badge ${gradeToneClass(tier.short)}">${esc(tier.short)}</div>
            <div class="calc-pts-hero-info">
              <div class="calc-pts-grade-name">${esc(tier.label)} (${esc(tier.short)})</div>
              <div class="calc-pts-pct-line">
                Wynik: <strong>${exactPct.toFixed(2)}%</strong>
                <span class="lib-muted">(zaokrąglone: ${rounded}% • przedział ${esc(tier.range)})</span>
              </div>
              <div class="calc-pts-bar-track">
                <div class="calc-pts-bar-fill ${gradeToneClass(tier.short)}" style="width:${barWidth}%"></div>
              </div>
              ${nextInfoHtml}
            </div>
          </div>

          <div class="calc-pts-push-row">
            <span class="lib-muted">Dodaj wynik do kalkulatora średniej:</span>
            <div class="calc-pts-push-btns">
              <button type="button" class="calc-w-btn" data-push-weight="6">+ Sprawdzian (w.6)</button>
              <button type="button" class="calc-w-btn" data-push-weight="3">+ Kartkówka (w.3)</button>
              <button type="button" class="calc-w-btn" data-push-weight="1">+ Waga 1</button>
            </div>
          </div>
          <div id="calc-pts-push-msg" class="calc-push-msg" style="display:none;"></div>
        `;
      }
    } else {
      lastPointsGrade = null;
      if (resultEl) {
        resultEl.innerHTML = `
          <div class="calc-empty-mini">
            Wpisz <strong>zdobyte punkty</strong> oraz <strong>maksymalną liczbę punktów</strong>, aby wyliczyć ocenę według skali procentowej.
          </div>
        `;
      }
    }

    // Tabela progów 15-stopniowych (z automatycznym przeliczeniem na punkty przy podanym maxPts!)
    if (tbody) {
      const showPtsCol = !Number.isNaN(maxPts) && maxPts > 0;
      tbody.innerHTML = POINTS_GRADE_SCALE.map((row, idx) => {
        const isHit = idx === activeTierIdx;
        let ptsRangeText = "—";
        if (showPtsCol) {
          const minP = row.min === 0 ? 0 : Number((((row.min - 0.5) / 100) * maxPts).toFixed(1));
          const maxP = row.max === 100 ? maxPts : Number((((row.max + 0.49) / 100) * maxPts).toFixed(1));
          ptsRangeText = `${Math.max(0, minP)} – ${Math.min(maxPts, maxP)} pkt`;
        }
        return `
          <tr class="${isHit ? "is-hit" : ""}">
            <td><strong>${esc(row.range)}</strong></td>
            <td><span class="calc-scale-badge ${gradeToneClass(row.short)}">${esc(row.short)}</span> ${esc(row.label)}</td>
            <td class="calc-pts-col">${esc(ptsRangeText)}</td>
          </tr>
        `;
      }).join("");
    }
  }


  /* ==================== TAB 3: BEZPIECZNA FREKWENCJA (STATUT ZSA §46 & §47) ==================== */
  function calcThresholdMargin(presences, total, targetRatio) {
    if (!total || total <= 0) return { ok: true, canSkip: 0, mustAttend: 0 };
    const ratio = presences / total;
    if (ratio >= targetRatio - 1e-9) {
      const canSkip = Math.max(0, Math.floor(presences / targetRatio - total + 1e-9));
      return { ok: true, canSkip, mustAttend: 0 };
    }
    const mustAttend = Math.max(1, Math.ceil((targetRatio * total - presences) / (1 - targetRatio)));
    return { ok: false, canSkip: 0, mustAttend };
  }

  function syncAttendanceSourceBar() {
    const barEl = $("calc-att-librus-bar");
    if (!barEl) return;

    const store = window.ZSA_LIBRUS_STORE;
    const summary = store && store.isLoggedIn() ? store.getAttendanceSummary() : null;

    if (!store || !store.isLoggedIn() || !summary || !summary.available) {
      barEl.style.display = "none";
      barEl.innerHTML = "";
      if ($("calc-hub-meta-att")) $("calc-hub-meta-att").textContent = "Otwórz symulator frekwencji";
      return;
    }

    barEl.style.display = "flex";
    if ($("calc-hub-meta-att")) {
      $("calc-hub-meta-att").textContent = `Librus: ${summary.overallPercent?.toFixed(1) ?? "—"}% (${summary.presences}/${summary.total})`;
    }

    const subjOptions = (summary.bySubject || [])
      .map(
        (s) =>
          `<option value="${esc(s.lessonId)}" ${attSelectedKey === s.lessonId ? "selected" : ""}>${esc(s.subject)} — ${s.percent.toFixed(1)}% (${s.presences}/${s.total})</option>`
      )
      .join("");

    barEl.innerHTML = `
      <div class="calc-lib-online">
        <div class="calc-lib-connected">
          <i class="calc-online-dot"></i>
          <span>Połączono z pełną frekwencją Librusa (${summary.overallPercent?.toFixed(2) ?? "—"}%)</span>
        </div>
        <div class="calc-lib-controls">
          <select id="calc-att-subj-select" class="lib-select calc-lib-select">
            <option value="OVERALL" ${attSelectedKey === "OVERALL" ? "selected" : ""}>Cała szkoła — ${summary.overallPercent?.toFixed(2) ?? "—"}% (${summary.presences}/${summary.total})</option>
            ${subjOptions}
          </select>
          <button type="button" class="dir-open-original-btn lib-compact-btn" id="calc-att-import-btn">
            Wczytaj
          </button>
        </div>
      </div>
    `;

    const applyFromSelect = () => {
      const val = $("calc-att-subj-select")?.value || "OVERALL";
      attSelectedKey = val;
      if (val === "OVERALL") {
        attPresent = summary.presences;
        attAbsent = summary.absencesTotal;
      } else {
        const found = (summary.bySubject || []).find((s) => s.lessonId === val);
        if (found) {
          attPresent = found.presences;
          attAbsent = found.absences;
        }
      }
      if ($("calc-att-present")) $("calc-att-present").value = String(attPresent);
      if ($("calc-att-absent")) $("calc-att-absent").value = String(attAbsent);
      sfx("select");
      renderAttendanceCalcTab();
    };

    $("calc-att-subj-select")?.addEventListener("change", applyFromSelect);
    $("calc-att-import-btn")?.addEventListener("click", applyFromSelect);
  }

  function renderAttendanceCalcTab() {
    const presEl = $("calc-att-present");
    const absEl = $("calc-att-absent");
    const outEl = $("calc-att-output");
    const listEl = $("calc-att-subjects-tbody");
    const badgeEl = $("calc-att-badge");

    const pres = Math.max(0, parseInt(presEl?.value ?? attPresent, 10) || 0);
    const abs = Math.max(0, parseInt(absEl?.value ?? attAbsent, 10) || 0);
    attPresent = pres;
    attAbsent = abs;

    const total = pres + abs;
    const pct = total > 0 ? (pres / total) * 100 : 100;

    if (badgeEl) {
      badgeEl.textContent = total > 0 ? `${pct.toFixed(2)}%` : "Brak danych";
    }

    if (outEl) {
      if (total === 0) {
        outEl.innerHTML = `<div class="calc-empty-mini">Wpisz liczbę obecności i nieobecności (lub wczytaj z Szybkiego Librusa), aby sprawdzić progi ze Statutu ZSA.</div>`;
      } else {
        const m50 = calcThresholdMargin(pres, total, 0.5);
        const m80 = calcThresholdMargin(pres, total, 0.8);
        const barW = Math.max(0, Math.min(100, pct));
        const tone = pct >= 80 ? "lib-g-high" : pct >= 55 ? "lib-g-mid" : "lib-g-low";

        outEl.innerHTML = `
          <div class="calc-pts-hero">
            <div class="calc-pts-big-badge ${tone}" style="width:94px;font-size:1.5rem;">${pct.toFixed(1)}%</div>
            <div class="calc-pts-hero-info">
              <div class="calc-pts-grade-name">Obecności: ${pres} z ${total} lekcji</div>
              <div class="calc-pts-pct-line">Nieobecności łącznie: <strong>${abs}</strong> (${(100 - pct).toFixed(2)}%)</div>
              <div class="calc-pts-bar-track">
                <div class="calc-pts-bar-fill ${tone}" style="width:${barW}%"></div>
              </div>
            </div>
          </div>

          <div class="calc-goal-box ${m50.ok ? (m50.canSkip <= 3 ? "reach" : "ok") : "warn"}">
            <div class="calc-goal-main">
              ${m50.ok ? `${window.ZSA_ICONS?.check || ""} Klasyfikacja bezpieczna (próg 50% — Statut §47)` : `${window.ZSA_ICONS?.alert || ""} ZAGROŻENIE NIEKLASYFIKOWANIEM (< 50% — Statut §47)`}
            </div>
            <div class="calc-goal-sub">
              ${
                m50.ok
                  ? `Możesz jeszcze opuścić maksymalnie <strong>${m50.canSkip} lekcji</strong> pod rząd, zanim spadniesz poniżej 50% (egzamin klasyfikacyjny).`
                  : `Aby wrócić do progu 50%, musisz być obecny na kolejnych <strong>${m50.mustAttend} lekcjach pod rząd</strong> bez żadnej nieobecności.`
              }
            </div>
          </div>

          <div class="calc-goal-box ${m80.ok ? "ok" : "reach"}">
            <div class="calc-goal-main">
              ${m80.ok ? `${window.ZSA_ICONS?.check || ""} Warunek podwyższenia oceny rocznej spełniony (≥ 80% — Statut §46)` : `Próg 80% do podwyższenia oceny rocznej (Statut §46)`}
            </div>
            <div class="calc-goal-sub">
              ${
                m80.ok
                  ? `Masz zapas <strong>${m80.canSkip} lekcji</strong> powyżej progu 80% (pamiętaj też o braku godzin nieusprawiedliwionych).`
                  : `Aby przekroczyć 80%, potrzebujesz jeszcze <strong>${m80.mustAttend} obecności pod rząd</strong>.`
              }
            </div>
          </div>
        `;
      }
    }

    // Prawa tabela przedmiotów z Librusa (posortowana od najbardziej zagrożonych)
    if (listEl) {
      const store = window.ZSA_LIBRUS_STORE;
      const summary = store && store.isLoggedIn() ? store.getAttendanceSummary() : null;
      const rows = summary && summary.available ? (summary.bySubject || []).slice().sort((a, b) => a.percent - b.percent) : [];

      if (rows.length === 0) {
        listEl.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:22px;color:rgba(200,224,255,0.72);">Zaloguj się w Szybkim Librusie, aby zobaczyć tutaj listę wszystkich przedmiotów i ich zapas do 50%.</td></tr>`;
      } else {
        listEl.innerHTML = rows
          .map((r) => {
            const m50 = calcThresholdMargin(r.presences, r.total, 0.5);
            const tone = r.percent >= 80 ? "lib-g-high" : r.percent >= 55 ? "lib-g-mid" : "lib-g-low";
            return `
              <tr class="calc-att-pick-row ${r.percent < 50 ? "is-danger-row" : ""}" data-att-lesson="${esc(r.lessonId)}" title="Kliknij, aby wczytać ten przedmiot do symulatora">
                <td><strong>${esc(r.subject)}</strong></td>
                <td>${r.presences}/${r.total}</td>
                <td><span class="calc-scale-badge ${tone}">${r.percent.toFixed(1)}%</span></td>
                <td>${m50.ok ? `<span style="color:#a7f3d0;">+${m50.canSkip} zapasu</span>` : `<span style="color:#ff8e99;font-weight:700;">Brakuje ${m50.mustAttend}</span>`}</td>
              </tr>
            `;
          })
          .join("");
      }
    }
  }

  /* ==================== TAB 4: KALKULATOR PUNKTÓW ZACHOWANIA (STATUT ZSA §59) ==================== */
  function evaluateZsaBehaviorGrade(points, nbHours) {
    if (nbHours > 40) {
      return {
        grade: "Naganne",
        tone: "lib-g-low",
        reason: `Automatycznie naganne wg Statutu ZSA §59: przekroczono 40 godzin nieusprawiedliwionych (${nbHours} nb).`,
        nextInfo: `Usprawiedliw min. ${nbHours - 40} godz., aby zejść z automatycznej blokady (≤ 40 nb).`
      };
    }
    if (points >= 100) {
      return {
        grade: "Wzorowe",
        tone: "lib-g-high",
        reason: "Przedział: +100 pkt i więcej (Statut ZSA §59).",
        nextInfo: "Najwyższa możliwa ocena zachowania — gratulacje!"
      };
    }
    if (points >= 61) {
      return {
        grade: "Bardzo dobre",
        tone: "lib-g-high",
        reason: "Przedział: od +61 do +99 pkt.",
        nextInfo: `Do oceny Wzorowej (+100 pkt) brakuje: ${100 - points} pkt.`
      };
    }
    if (points >= 15) {
      return {
        grade: "Dobre",
        tone: "lib-g-good",
        reason: "Przedział: od +15 do +60 pkt (punktacja startowa: +35 pkt).",
        nextInfo: `Do oceny Bardzo dobrej (+61 pkt) brakuje: ${61 - points} pkt.`
      };
    }
    if (points >= -25) {
      return {
        grade: "Poprawne",
        tone: "lib-g-mid",
        reason: "Przedział: od −25 do +14 pkt.",
        nextInfo: `Do oceny Dobrej (+15 pkt) brakuje: ${15 - points} pkt.`
      };
    }
    if (points >= -249) {
      return {
        grade: "Nieodpowiednie",
        tone: "lib-g-low",
        reason: "Przedział: od −249 do −26 pkt.",
        nextInfo: `Do oceny Poprawnej (−25 pkt) brakuje: ${-25 - points} pkt.`
      };
    }
    return {
      grade: "Naganne",
      tone: "lib-g-low",
      reason: "Przedział: poniżej −250 pkt.",
      nextInfo: `Do oceny Nieodpowiedniej (−249 pkt) brakuje: ${-249 - points} pkt.`
    };
  }

  function loadBehaviorFromLibrusStore(forceResetManual = false) {
    const store = window.ZSA_LIBRUS_STORE;
    if (!store || !store.isLoggedIn()) return false;

    const beh = typeof store.getBehaviorData === "function" ? store.getBehaviorData() : null;
    const summary = store.getAttendanceSummary();
    const nbCount = summary?.nb ?? 0;
    const sCount = summary?.s ?? 0;
    const perfCount = Array.isArray(summary?.perfectMonths) ? summary.perfectMonths.length : 0;

    librusBehaviorBase = Number.isFinite(beh?.basePoints) ? beh.basePoints : ZSA_BEHAVIOR_START_PTS;
    librusBehaviorEntries = Array.isArray(beh?.entries)
      ? beh.entries.map((e, idx) => ({
          id: String(e.id || `beh-${idx}`),
          points: Number(e.points) || 0,
          positive: typeof e.positive === "boolean" ? e.positive : (Number(e.points) || 0) >= 0,
          title: String(e.title || "Punkty zachowania"),
          date: String(e.date || ""),
          teacher: String(e.teacher || ""),
          included: true
        }))
      : [];
    librusBehaviorNotes = Array.isArray(beh?.notes)
      ? beh.notes.map((n, idx) => ({
          id: String(n.id || `note-${idx}`),
          positive: Boolean(n.positive),
          category: String(n.category || (n.positive ? "Pochwała" : "Uwaga")),
          title: String(n.title || ""),
          date: String(n.date || ""),
          teacher: String(n.teacher || "")
        }))
      : [];

    if (forceResetManual) {
      BEHAVIOR_ITEMS.forEach((it) => { behaviorCounts[it.id] = 0; });
      behaviorCustomPlus = 0;
      behaviorCustomMinus = 0;
      if ($("calc-beh-custom-plus")) $("calc-beh-custom-plus").value = "0";
      if ($("calc-beh-custom-minus")) $("calc-beh-custom-minus").value = "0";
    }

    // Jeśli Librus nie zwrócił jeszcze żadnych wpisów punktowych, zaczytaj jak dawniej nb/spóźnienia z frekwencji
    if (librusBehaviorEntries.length === 0 && forceResetManual) {
      behaviorCounts.nb_hour = nbCount;
      behaviorCounts.late = sCount;
      behaviorCounts.perf_month = perfCount;
    }

    behImportedFromLibrus = true;
    return true;
  }

  function syncBehaviorSourceBar() {
    const barEl = $("calc-beh-librus-bar");
    if (!barEl) return;

    const store = window.ZSA_LIBRUS_STORE;
    if (!store || !store.isLoggedIn()) {
      barEl.style.display = "none";
      barEl.innerHTML = "";
      if ($("calc-hub-meta-beh")) $("calc-hub-meta-beh").textContent = "Otwórz kalkulator zachowania";
      return;
    }

    const summary = store.getAttendanceSummary();
    const beh = typeof store.getBehaviorData === "function" ? store.getBehaviorData() : null;
    const nbCount = summary?.nb ?? 0;
    const sCount = summary?.s ?? 0;
    const perfCount = Array.isArray(summary?.perfectMonths) ? summary.perfectMonths.length : 0;
    const entriesCount = Array.isArray(beh?.entries) ? beh.entries.length : 0;
    const notesCount = Array.isArray(beh?.notes) ? beh.notes.length : 0;
    const totalRemarks = entriesCount + notesCount;

    barEl.style.display = "flex";
    if ($("calc-hub-meta-beh")) {
      if (beh && totalRemarks > 0) {
        const pts = Number.isFinite(beh.totalPoints) ? beh.totalPoints : ZSA_BEHAVIOR_START_PTS;
        $("calc-hub-meta-beh").textContent = `Librus: ${pts >= 0 ? "+" : ""}${pts} pkt • ${totalRemarks} uwag`;
      } else {
        $("calc-hub-meta-beh").textContent = `Librus: ${nbCount} nb • ${sCount} spóźn. • ${perfCount} mies. 100%`;
      }
    }

    barEl.innerHTML = `
      <div class="calc-lib-online">
        <div class="calc-lib-connected">
          <i class="calc-online-dot"></i>
          <span>Librus: <strong>${totalRemarks} uwag/pkt</strong> • <strong>${nbCount} nb</strong> • <strong>${sCount} spóźnień</strong></span>
        </div>
        <button type="button" class="dir-open-original-btn lib-compact-btn" id="calc-beh-import-btn">
          Wczytaj z Librusa
        </button>
      </div>
    `;

    $("calc-beh-import-btn")?.addEventListener("click", () => {
      loadBehaviorFromLibrusStore(true);
      sfx("select");
      renderBehaviorTab();
    });
  }

  function renderBehaviorTab() {
    saveCalcLocalState();
    const plusListEl = $("calc-beh-plus-list");
    const minusListEl = $("calc-beh-minus-list");
    const summaryEl = $("calc-beh-summary");
    const badgeEl = $("calc-beh-badge");

    const renderGroup = (groupName) =>
      BEHAVIOR_ITEMS.filter((it) => it.group === groupName)
        .map((it) => {
          const cnt = behaviorCounts[it.id] || 0;
          const totalPts = cnt * it.pts;
          return `
            <div class="calc-beh-row ${cnt > 0 ? "has-val" : ""}">
              <div class="calc-beh-info">
                <strong>${esc(it.label)}</strong>
                <span>${it.pts > 0 ? `+${it.pts}` : it.pts} pkt / szt. ${cnt > 0 ? `• Razem: <strong>${totalPts > 0 ? `+${totalPts}` : totalPts} pkt</strong>` : ""}</span>
              </div>
              <div class="calc-beh-stepper">
                <button type="button" class="calc-step-btn" data-beh-dec="${it.id}">−</button>
                <span class="calc-step-val">${cnt}</span>
                <button type="button" class="calc-step-btn" data-beh-inc="${it.id}">+</button>
              </div>
            </div>
          `;
        })
        .join("");

    if (plusListEl) plusListEl.innerHTML = renderGroup("plus");
    if (minusListEl) minusListEl.innerHTML = renderGroup("minus");

    let plusSum = Math.max(0, Number(behaviorCustomPlus) || 0);
    let minusSum = -Math.abs(Number(behaviorCustomMinus) || 0);
    const storeNb = window.ZSA_LIBRUS_STORE?.isLoggedIn?.()
      ? (window.ZSA_LIBRUS_STORE.getAttendanceSummary()?.nb || 0)
      : 0;
    let nbHours = Math.max(behaviorCounts.nb_hour || 0, storeNb);

    let librusPlusSum = 0;
    let librusMinusSum = 0;
    librusBehaviorEntries.forEach((entry) => {
      if (!entry.included) return;
      if (entry.points >= 0) {
        plusSum += entry.points;
        librusPlusSum += entry.points;
      } else {
        minusSum += entry.points;
        librusMinusSum += entry.points;
      }
    });

    BEHAVIOR_ITEMS.forEach((it) => {
      const val = (behaviorCounts[it.id] || 0) * it.pts;
      if (val >= 0) plusSum += val;
      else minusSum += val;
    });

    const startPts = behImportedFromLibrus ? librusBehaviorBase : ZSA_BEHAVIOR_START_PTS;
    const totalPoints = startPts + plusSum + minusSum;
    const verdict = evaluateZsaBehaviorGrade(totalPoints, nbHours);

    if (badgeEl) badgeEl.textContent = `${totalPoints >= 0 ? "+" : ""}${totalPoints} pkt • ${verdict.grade}`;

    const libSecEl = $("calc-beh-librus-section");
    if (libSecEl) {
      const totalLibItems = librusBehaviorEntries.length + librusBehaviorNotes.length;
      if (!window.ZSA_LIBRUS_STORE?.isLoggedIn?.()) {
        libSecEl.style.display = "none";
        libSecEl.innerHTML = "";
      } else {
        libSecEl.style.display = "flex";
        const posCount = librusBehaviorEntries.filter((e) => e.points >= 0).length + librusBehaviorNotes.filter((n) => n.positive).length;
        const negCount = librusBehaviorEntries.filter((e) => e.points < 0).length + librusBehaviorNotes.filter((n) => !n.positive).length;

        const entriesHtml = librusBehaviorEntries
          .map((e, idx) => {
            const isPos = e.points >= 0;
            const ptsStr = `${e.points > 0 ? "+" : ""}${e.points}`;
            const meta = [e.date, e.teacher ? `Dodał: ${e.teacher}` : ""].filter(Boolean).join(" • ");
            return `
              <button type="button" class="calc-beh-lib-item ${isPos ? "is-pos" : "is-neg"} ${e.included ? "" : "is-excluded"}" data-lib-beh-idx="${idx}" title="Kliknij, aby włączyć lub wyłączyć wpis w symulacji">
                <span class="calc-beh-lib-pts ${isPos ? "is-pos" : "is-neg"}">${esc(ptsStr)}</span>
                <div class="calc-beh-lib-body">
                  <strong>${esc(e.title)}</strong>
                  ${meta ? `<span>${esc(meta)}</span>` : ""}
                </div>
                <span class="calc-beh-lib-state">${e.included ? "✓" : "Pominięto"}</span>
              </button>
            `;
          })
          .join("");

        const notesHtml = librusBehaviorNotes
          .map((n) => {
            const meta = [n.date, n.teacher ? `Dodał: ${n.teacher}` : ""].filter(Boolean).join(" • ");
            return `
              <div class="calc-beh-lib-item ${n.positive ? "is-pos" : "is-neg"} is-note-only">
                <span class="calc-beh-lib-pts ${n.positive ? "is-pos" : "is-neg"}">${n.positive ? "+" : "!"}</span>
                <div class="calc-beh-lib-body">
                  <strong>${esc(n.title)}</strong>
                  <span>${esc([n.category, meta].filter(Boolean).join(" • "))}</span>
                </div>
              </div>
            `;
          })
          .join("");

        libSecEl.innerHTML = `
          <div class="calc-beh-lib-head">
            <strong>Uwagi i punkty z Librusa (${totalLibItems})</strong>
            <div class="calc-beh-lib-pills">
              <span class="calc-beh-lib-pill is-pos">Pozytywne: ${posCount}${librusPlusSum > 0 ? ` (+${librusPlusSum} pkt)` : ""}</span>
              <span class="calc-beh-lib-pill is-neg">Negatywne: ${negCount}${librusMinusSum < 0 ? ` (${librusMinusSum} pkt)` : ""}</span>
            </div>
          </div>
          ${
            totalLibItems > 0
              ? `<div class="calc-beh-lib-list">${entriesHtml}${notesHtml}</div>`
              : `<div class="calc-beh-lib-empty">Brak wpisanych uwag ani punktów zachowania w Librusie.</div>`
          }
        `;
      }
    }

    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="calc-hero-stats">
          <div class="calc-hero-box main">
            <span class="calc-sub-label">Twoje punkty (start +${startPts})</span>
            <strong class="calc-big-avg">${totalPoints >= 0 ? "+" : ""}${totalPoints} pkt</strong>
          </div>
          <div class="calc-hero-box">
            <span class="calc-sub-label">Dodatnie</span>
            <strong class="calc-mid-val" style="color:#4ef2a8;">+${plusSum}</strong>
          </div>
          <div class="calc-hero-box">
            <span class="calc-sub-label">Ujemne</span>
            <strong class="calc-mid-val" style="color:#ff8e99;">${minusSum}</strong>
          </div>
        </div>

        <div class="calc-goal-box ${verdict.tone === "lib-g-high" ? "ok" : verdict.tone === "lib-g-low" ? "warn" : "reach"}">
          <div class="calc-goal-main">
            Przewidywana ocena: <span class="calc-goal-badge ${verdict.tone}">${esc(verdict.grade)}</span>
          </div>
          <div class="calc-goal-sub">
            ${esc(verdict.reason)}<br/>
            <strong>${esc(verdict.nextInfo)}</strong>
          </div>
        </div>
      `;
    }
  }

  function showCalcHub(withSound = true) {
    calcViewStep = "HUB";
    if (withSound) sfx("back");
    if ($("calc-hub-step")) $("calc-hub-step").style.display = "flex";
    if ($("calc-panels-stage")) $("calc-panels-stage").style.display = "none";
    if ($("calc-back-hub-btn")) $("calc-back-hub-btn").style.display = "none";
    if ($("calc-pm-rule")) $("calc-pm-rule").style.display = "none";
    if ($("calc-breadcrumb")) {
      $("calc-breadcrumb").innerHTML =
        `Wybierz narzędzie: <strong>Średnia</strong>, <strong>Punkty %</strong>, <strong>Frekwencja</strong> lub <strong>Zachowanie</strong>`;
    }
    if (window.ZSA_SPATIAL_NAV && !document.body.classList.contains("is-mobile")) {
      requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
    }
  }

  function switchCalcTab(tabName, withSound = true) {
    calcViewStep = "TOOL";
    activeTab = tabName;
    if (withSound) sfx("select");
    if ($("calc-hub-step")) $("calc-hub-step").style.display = "none";
    if ($("calc-panels-stage")) $("calc-panels-stage").style.display = "flex";
    if ($("calc-back-hub-btn")) $("calc-back-hub-btn").style.display = "inline-flex";
    if ($("calc-pm-rule")) $("calc-pm-rule").style.display = tabName === "avg" ? "inline-block" : "none";
    if ($("calc-breadcrumb")) {
      $("calc-breadcrumb").innerHTML = `Kalkulator Ocen / <strong>${esc(CALC_TITLES[tabName] || tabName)}</strong>`;
    }
    document.querySelectorAll("#zsa-calculator-view .calc-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `calc-panel-${tabName}`);
    });
    if (window.ZSA_SPATIAL_NAV && !document.body.classList.contains("is-mobile")) {
      requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
    }
  }

  window.goBackZsaCalculatorStep = function () {
    if (calcViewStep === "TOOL") {
      showCalcHub(true);
      return true;
    }
    return false;
  };

  window.cycleZsaCalculatorSection = function (delta) {
    if (calcViewStep !== "TOOL") return false;
    const idx = Math.max(0, CALC_ORDER.indexOf(activeTab));
    const next = CALC_ORDER[(idx + delta + CALC_ORDER.length) % CALC_ORDER.length];
    switchCalcTab(next, true);
    return true;
  };

  /* ==================== START I ZDARZENIA ==================== */
  function guessExamWeightFromCategory(categoryStr) {
    const c = String(categoryStr || "").toLowerCase();
    if (/sprawdz|klasówk|dyrektor|egzamin/i.test(c)) return 6;
    if (/kartków|kartkow|odpowied|ustn/i.test(c)) return 3;
    if (/test\s*online/i.test(c)) return 2;
    return 3;
  }

  function importSubjectByNameFromLibrus(subjectName) {
    const store = window.ZSA_LIBRUS_STORE;
    if (!store || !store.isLoggedIn()) return false;
    const subj = (store.getSubjects() || []).find(
      (s) => s.name.toLowerCase() === String(subjectName || "").toLowerCase()
    );
    if (!subj) return false;
    activeSubjectName = subj.name;
    const imported = [];
    subj.grades.forEach((g, idx) => {
      const label = String(g.grade ?? g.value ?? "").trim();
      if (gradeToNumeric(label) === null) return;
      const w = Math.max(1, Math.min(6, Number(g.weight) || 1));
      imported.push({
        id: `lib-${Date.now()}-${idx}`,
        label,
        weight: w,
        note: g.category || "Librus",
        fromLibrus: true,
      });
    });
    gradesList = imported;
    const noteEl = $("calc-import-note");
    if (noteEl) {
      noteEl.textContent = `Wczytano tymczasowo ${imported.length} ocen z przedmiotu „${subj.name}” (znikną po wylogowaniu z Librusa).`;
      noteEl.style.display = "block";
    }
    syncLibrusSourceBar();
    renderCalculatorTerminarzBar();
    renderAverageTab();
    return true;
  }

  function renderCalculatorTerminarzBar() {
    const bar = $("calc-terminarz-bar");
    if (!bar) return;
    const store = window.ZSA_LIBRUS_STORE;
    if (!store || !store.isLoggedIn() || typeof store.getCalendarEvents !== "function") {
      bar.style.display = "none";
      bar.innerHTML = "";
      return;
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const allUpcoming = (store.getCalendarEvents() || [])
      .filter((ev) => ev && ev.date && ev.date >= todayIso)
      .sort((a, b) => a.date.localeCompare(b.date));

    const matching = activeSubjectName
      ? allUpcoming.filter((ev) => (ev.subject || "").toLowerCase() === activeSubjectName.toLowerCase())
      : allUpcoming;
    const list = (matching.length > 0 ? matching : allUpcoming).slice(0, 3);

    if (list.length === 0) {
      bar.style.display = "none";
      return;
    }

    bar.style.display = "flex";
    bar.innerHTML = `
      <span class="calc-term-label">Terminarz (Librus):</span>
      <div class="calc-term-chips">
        ${list
          .map((ev, idx) => {
            const w = guessExamWeightFromCategory(ev.category);
            const [y, m, d] = ev.date.split("-");
            return `
              <button type="button" class="calc-term-chip" data-term-idx="${idx}" title="Kliknij, aby ustawić wagę ${w} w symulatorze">
                <strong>${d}.${m}</strong> • ${esc(ev.subject || ev.category)} <span>(waga ${w})</span>
              </button>
            `;
          })
          .join("")}
      </div>
      <button type="button" class="tt-back-step-btn lib-compact-btn" id="calc-goto-terminarz-btn">Terminarz →</button>
    `;

    bar.querySelectorAll("[data-term-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ev = list[Number(btn.getAttribute("data-term-idx"))];
        if (!ev) return;
        const w = guessExamWeightFromCategory(ev.category);
        goalWeight = w;
        selectedQuickWeight = w;
        if (ev.subject && ev.subject !== activeSubjectName) {
          importSubjectByNameFromLibrus(ev.subject);
        }
        switchCalcTab("avg", true);
        renderAverageTab();
      });
    });

    $("calc-goto-terminarz-btn")?.addEventListener("click", () => {
      const firstDate = list[0]?.date;
      if (typeof window.openZsaCalendarOnDate === "function" && firstDate) {
        window.openZsaCalendarOnDate(firstDate);
      } else if (typeof window.openZsaAppById === "function") {
        window.openZsaAppById("calendar-app");
      }
    });
  }

  window.ZSA_CALCULATOR_BRIDGE = {
    getSubjectAverage(subjectName) {
      const store = window.ZSA_LIBRUS_STORE;
      if (!store || !store.isLoggedIn() || !subjectName) return null;
      const subj = (store.getSubjects() || []).find(
        (s) => s.name.toLowerCase() === String(subjectName).toLowerCase()
      );
      if (!subj || !subj.grades.length) return null;
      let sum = 0, wSum = 0;
      subj.grades.forEach((g) => {
        const n = gradeToNumeric(g.grade ?? g.value ?? "");
        const w = Number(g.weight) || 1;
        if (n !== null && w > 0) { sum += n * w; wSum += w; }
      });
      return wSum > 0 ? { avg: (sum / wSum).toFixed(2), count: subj.grades.length } : null;
    },
    openSubjectForExam(subjectName, suggestedWeight = 6) {
      if (typeof window.openZsaCalculatorTab === "function") {
        window.openZsaCalculatorTab("avg");
      }
      goalWeight = suggestedWeight;
      selectedQuickWeight = suggestedWeight;
      importSubjectByNameFromLibrus(subjectName);
    },
  };

  window.onOpenZsaCalculator = function (keepCurrentStep = false) {
    syncLibrusSourceBar();
    renderCalculatorTerminarzBar();
    syncAttendanceSourceBar();
    syncBehaviorSourceBar();
    renderAverageTab();
    renderPointsTab();
    renderAttendanceCalcTab();
    renderBehaviorTab();
    if (!keepCurrentStep) {
      showCalcHub(false);
    }
  };

  window.openZsaCalculatorTab = function (tabName) {
    if (typeof window.openZsaAppById === "function") {
      window.openZsaAppById("calculator-app");
    }
    window.onOpenZsaCalculator(true);
    switchCalcTab(tabName || "avg", false);
  };

  function initCalculatorEvents() {
    loadCalcLocalState();
    if ($("calc-pm-rule")) $("calc-pm-rule").value = plusMinusRule;
    if ($("calc-goal-input")) $("calc-goal-input").value = goalTarget.toFixed(2);
    if ($("calc-beh-custom-plus")) $("calc-beh-custom-plus").value = String(behaviorCustomPlus);
    if ($("calc-beh-custom-minus")) $("calc-beh-custom-minus").value = String(behaviorCustomMinus);
    document.querySelectorAll("#calc-goal-presets .calc-preset-btn").forEach((b) => {
      b.classList.toggle("active", Math.abs(parseFloat(b.getAttribute("data-goal")) - goalTarget) < 0.001);
    });

    // Hub: wybór narzędzia + powrót do Huba
    $("calc-back-hub-btn")?.addEventListener("click", () => showCalcHub(true));
    $("calc-top-librus-btn")?.addEventListener("click", () => {
      sfx("select");
      if (typeof window.openZsaAppById === "function") window.openZsaAppById("librus-app");
    });
    $("calc-top-terminarz-btn")?.addEventListener("click", () => {
      sfx("select");
      if (typeof window.openZsaAppById === "function") window.openZsaAppById("calendar-app");
    });

    document.querySelectorAll("#calc-hub-step [data-calc-open]").forEach((card) => {
      card.addEventListener("click", () => {
        const tab = card.getAttribute("data-calc-open");
        if (tab) switchCalcTab(tab, true);
      });
    });

    // Kompaktowe selektory oceny, wagi i celu
    $("calc-grade-select")?.addEventListener("change", (e) => {
      selectedQuickGrade = e.target.value || "5";
      sfx("move");
    });

    $("calc-weight-select")?.addEventListener("change", (e) => {
      selectedQuickWeight = Number(e.target.value) || 3;
      sfx("move");
    });

    $("calc-goal-weight-select")?.addEventListener("change", (e) => {
      goalWeight = Number(e.target.value) || 3;
      sfx("move");
      renderAverageTab();
    });

    $("calc-goal-preset-select")?.addEventListener("change", (e) => {
      const val = e.target.value;
      const goalInput = $("calc-goal-input");
      if (val === "custom") {
        if (goalInput) {
          goalInput.style.display = "inline-block";
          goalInput.value = goalTarget.toFixed(2);
          goalInput.focus();
        }
      } else {
        const num = parseFloat(val);
        if (!Number.isNaN(num)) {
          goalTarget = num;
          if (goalInput) {
            goalInput.style.display = "none";
            goalInput.value = goalTarget.toFixed(2);
          }
          sfx("move");
          renderAverageTab();
        }
      }
    });

    // Przełącznik Dodatnie (+) / Ujemne (−) w Zachowaniu
    const syncBehMode = (mode) => {
      $("calc-beh-mode-plus")?.classList.toggle("active", mode === "plus");
      $("calc-beh-mode-minus")?.classList.toggle("active", mode === "minus");
      if ($("calc-beh-plus-list")) $("calc-beh-plus-list").style.display = mode === "plus" ? "flex" : "none";
      if ($("calc-beh-minus-list")) $("calc-beh-minus-list").style.display = mode === "minus" ? "flex" : "none";
    };
    $("calc-beh-mode-plus")?.addEventListener("click", () => { sfx("move"); syncBehMode("plus"); });
    $("calc-beh-mode-minus")?.addEventListener("click", () => { sfx("move"); syncBehMode("minus"); });

    $("calc-sim-subj-select")?.addEventListener("change", (e) => {
      selectedSimSubject = e.target.value || "";
      sfx("move");
      renderAverageTab();
    });

    $("calc-overall-subjects-wrap")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-pick-sim-subj]");
      if (!chip) return;
      selectedSimSubject = chip.getAttribute("data-pick-sim-subj") || "";
      sfx("move");
      renderAverageTab();
    });

    // Dodanie oceny ręcznie (w trybie Średniej ogólnej dopisuje ją na górze listy do wybranego przedmiotu)
    $("calc-add-grade-btn")?.addEventListener("click", () => {
      const rawInputNote = ($("calc-note-input")?.value || "").trim();
      const isOverall = activeSubjectName === "__ALL__";
      let subjectForGrade = "";
      let note = rawInputNote || `Wpis ręczny (waga ${selectedQuickWeight})`;

      if (isOverall) {
        if (selectedSimSubject && selectedSimSubject !== "__NEW__") {
          subjectForGrade = selectedSimSubject;
          note = rawInputNote ? `${subjectForGrade} • ${rawInputNote}` : `${subjectForGrade} • Symulacja`;
        } else {
          subjectForGrade = rawInputNote || "Nowy przedmiot";
          note = `${subjectForGrade} • Symulacja`;
          if (!overallSubjectNames.includes(subjectForGrade)) {
            overallSubjectNames.push(subjectForGrade);
          }
          selectedSimSubject = subjectForGrade;
        }
      }

      const newEntry = {
        id: `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: selectedQuickGrade,
        weight: selectedQuickWeight,
        subject: subjectForGrade,
        note,
        fromLibrus: false
      };

      if (isOverall) {
        gradesList.unshift(newEntry);
      } else {
        gradesList.push(newEntry);
      }
      if ($("calc-note-input")) $("calc-note-input").value = "";
      sfx("select");
      renderAverageTab();
    });

    // Wyczyść wszystkie oceny
    $("calc-clear-grades-btn")?.addEventListener("click", () => {
      gradesList = [];
      activeSubjectName = "";
      overallBaselineAvg = null;
      overallSubjectNames = [];
      selectedSimSubject = "";
      const noteEl = $("calc-import-note");
      if (noteEl) noteEl.style.display = "none";
      sfx("back");
      syncLibrusSourceBar();
      renderAverageTab();
    });

    // Usuwanie pojedynczej oceny z listy
    $("calc-grades-items")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-del-id]");
      if (!btn) return;
      const id = btn.getAttribute("data-del-id");
      gradesList = gradesList.filter((x) => x.id !== id);
      sfx("back");
      renderAverageTab();
    });

    // Przełącznik reguły +/- (Statut ZSA vs Klasyczna)
    $("calc-pm-rule")?.addEventListener("change", (e) => {
      plusMinusRule = e.target.value || "zsa";
      sfx("move");
      renderAverageTab();
    });

    // Presety celu średniej (Zdana / Pasek itd.)
    $("calc-goal-presets")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-goal]");
      if (!btn) return;
      goalTarget = parseFloat(btn.getAttribute("data-goal")) || 4.75;
      if ($("calc-goal-input")) $("calc-goal-input").value = goalTarget.toFixed(2);
      document.querySelectorAll("#calc-goal-presets .calc-preset-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      sfx("move");
      renderAverageTab();
    });

    $("calc-goal-input")?.addEventListener("input", (e) => {
      const v = parseFloat(String(e.target.value || "").replace(",", "."));
      if (!Number.isNaN(v)) {
        goalTarget = v;
        document.querySelectorAll("#calc-goal-presets .calc-preset-btn").forEach((b) => b.classList.remove("active"));
        renderAverageTab();
      }
    });

    $("calc-goal-weights")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gweight]");
      if (!btn) return;
      goalWeight = Number(btn.getAttribute("data-gweight")) || 3;
      sfx("move");
      renderAverageTab();
    });

    // Kalkulator punktów (%)
    $("calc-pts-scored")?.addEventListener("input", renderPointsTab);
    $("calc-pts-max")?.addEventListener("input", renderPointsTab);

    // Dodanie oceny wyliczonej z punktów do listy średniej
    $("calc-pts-result")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-push-weight]");
      if (!btn || !lastPointsGrade) return;
      const w = Number(btn.getAttribute("data-push-weight")) || 3;
      gradesList.push({
        id: `pts-${Date.now()}`,
        label: lastPointsGrade.label,
        weight: w,
        note: `Z punktów (${lastPointsGrade.scored}/${lastPointsGrade.maxPts} = ${lastPointsGrade.exactPct.toFixed(1)}%)`,
        fromLibrus: false
      });
      sfx("select");
      renderAverageTab();
      const msg = $("calc-pts-push-msg");
      if (msg) {
        msg.style.display = "block";
        msg.textContent = `✓ Dodano ocenę ${lastPointsGrade.label} (waga ${w}) do Kalkulatora Średniej!`;
      }
    });

    // Automatyczne odświeżenie paska Librusa po zalogowaniu / wylogowaniu w Szybkim Librusie
    // Zakładka 3: Bezpieczna Frekwencja
    $("calc-att-present")?.addEventListener("input", renderAttendanceCalcTab);
    $("calc-att-absent")?.addEventListener("input", renderAttendanceCalcTab);
    $("calc-att-subjects-tbody")?.addEventListener("click", (e) => {
      const row = e.target.closest("tr[data-att-lesson]");
      if (!row) return;
      const lessonId = row.getAttribute("data-att-lesson");
      const summary = window.ZSA_LIBRUS_STORE?.getAttendanceSummary();
      const found = (summary?.bySubject || []).find((s) => s.lessonId === lessonId);
      if (!found) return;
      attSelectedKey = lessonId;
      attPresent = found.presences;
      attAbsent = found.absences;
      if ($("calc-att-present")) $("calc-att-present").value = String(attPresent);
      if ($("calc-att-absent")) $("calc-att-absent").value = String(attAbsent);
      if ($("calc-att-subj-select")) $("calc-att-subj-select").value = lessonId;
      sfx("move");
      renderAttendanceCalcTab();
    });

    // Zakładka 4: Zachowanie ZSA
    const handleBehaviorStep = (e) => {
      const incBtn = e.target.closest("[data-beh-inc]");
      const decBtn = e.target.closest("[data-beh-dec]");
      if (incBtn) {
        const id = incBtn.getAttribute("data-beh-inc");
        behaviorCounts[id] = (behaviorCounts[id] || 0) + 1;
        sfx("move");
        renderBehaviorTab();
      } else if (decBtn) {
        const id = decBtn.getAttribute("data-beh-dec");
        behaviorCounts[id] = Math.max(0, (behaviorCounts[id] || 0) - 1);
        sfx("move");
        renderBehaviorTab();
      }
    };
    $("calc-beh-plus-list")?.addEventListener("click", handleBehaviorStep);
    $("calc-beh-minus-list")?.addEventListener("click", handleBehaviorStep);
    $("calc-beh-custom-plus")?.addEventListener("input", (e) => {
      behaviorCustomPlus = Math.max(0, parseInt(e.target.value, 10) || 0);
      renderBehaviorTab();
    });
    $("calc-beh-custom-minus")?.addEventListener("input", (e) => {
      behaviorCustomMinus = Math.max(0, parseInt(e.target.value, 10) || 0);
      renderBehaviorTab();
    });
    $("calc-beh-librus-section")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lib-beh-idx]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-lib-beh-idx"));
      if (librusBehaviorEntries[idx]) {
        librusBehaviorEntries[idx].included = !librusBehaviorEntries[idx].included;
        sfx("move");
        renderBehaviorTab();
      }
    });

    $("calc-beh-reset-btn")?.addEventListener("click", () => {
      BEHAVIOR_ITEMS.forEach((it) => { behaviorCounts[it.id] = 0; });
      behaviorCustomPlus = 0;
      behaviorCustomMinus = 0;
      librusBehaviorEntries.forEach((e) => { e.included = true; });
      if ($("calc-beh-custom-plus")) $("calc-beh-custom-plus").value = "0";
      if ($("calc-beh-custom-minus")) $("calc-beh-custom-minus").value = "0";
      sfx("back");
      renderBehaviorTab();
    });

    window.addEventListener("zsa-librus-updated", () => {
      const store = window.ZSA_LIBRUS_STORE;
      const loggedIn = Boolean(store && store.isLoggedIn());

      if (!loggedIn) {
        // WYLOGOWANO -> usuń wszystkie tymczasowe dane z Librusa (zostają tylko ręczne wpisy)
        gradesList = gradesList.filter((g) => !g.fromLibrus);
        activeSubjectName = "";
        overallBaselineAvg = null;
        overallSubjectNames = [];
        selectedSimSubject = "";
        if ($("calc-import-note")) $("calc-import-note").style.display = "none";

        if (attImportedFromLibrus) {
          attSelectedKey = "OVERALL";
          attPresent = 85;
          attAbsent = 15;
          attImportedFromLibrus = false;
          if ($("calc-att-present")) $("calc-att-present").value = "85";
          if ($("calc-att-absent")) $("calc-att-absent").value = "15";
        }

        if (behImportedFromLibrus || librusBehaviorEntries.length > 0 || librusBehaviorNotes.length > 0) {
          behImportedFromLibrus = false;
          librusBehaviorBase = ZSA_BEHAVIOR_START_PTS;
          librusBehaviorEntries = [];
          librusBehaviorNotes = [];
          BEHAVIOR_ITEMS.forEach((it) => { behaviorCounts[it.id] = 0; });
          loadCalcLocalState();
        }
      } else {
        const summary = store.getAttendanceSummary();
        if (summary && summary.available) {
          attSelectedKey = "OVERALL";
          attPresent = summary.presences;
          attAbsent = summary.absencesTotal;
          attImportedFromLibrus = true;
          if ($("calc-att-present")) $("calc-att-present").value = String(attPresent);
          if ($("calc-att-absent")) $("calc-att-absent").value = String(attAbsent);
        }
        // Automatycznie wczytaj bieżące uwagi i punkty zachowania z Librusa!
        loadBehaviorFromLibrusStore(false);
      }

      syncLibrusSourceBar();
      renderCalculatorTerminarzBar();
      syncAttendanceSourceBar();
      syncBehaviorSourceBar();
      renderAverageTab();
      renderAttendanceCalcTab();
      renderBehaviorTab();
    });

    syncLibrusSourceBar();
    syncAttendanceSourceBar();
    syncBehaviorSourceBar();
    renderAverageTab();
    renderPointsTab();
    renderAttendanceCalcTab();
    renderBehaviorTab();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCalculatorEvents);
  } else {
    initCalculatorEvents();
  }
})();
