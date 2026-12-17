/* ============================================================================
   ZSA Łomża — Automatyczne Sprawdzanie i Instalacja Aktualizacji (GitHub Pages)
   - Łączy się z https://informationtechjaz.github.io/aszlomza/version.json
   - W aplikacji Android (Capacitor APK): pobiera TYLKO zaktualizowane pliki
     z GitHuba przez natywny plugin ZsaOta i instaluje je w pamięci aplikacji
     (bez ponownego pobierania .apk i z pełnym działaniem offline!)
   - W PWA / Web: odświeża cache Service Workera i przeładowuje aplikację
   - W trybie offline lub przy braku sieci: NIE robi nic i NIE pokazuje błędów
   ============================================================================ */
(function () {
  "use strict";

  const META_VER = document.querySelector('meta[name="zsa-app-version"]')?.getAttribute("content");
  const BUNDLED_VERSION = (META_VER || "1.20.0").trim();
  const VERSION_URL = "https://informationtechjaz.github.io/aszlomza/version.json";
  const DEFAULT_BASE_URL = "https://informationtechjaz.github.io/aszlomza/";
  const FETCH_TIMEOUT_MS = 4500;
  const MIN_CHECK_INTERVAL_MS = 15 * 60 * 1000;
  const DISMISS_SESSION_KEY = "zsa_update_dismissed_ver_v1";

  const DEFAULT_OTA_FILES = [
    "index.html",
    "style.css",
    "tv-kiosk.css",
    "design-craft.css",
    "motion-craft.css",
    "raytracing-craft.css",
    "simplified-mode.css",
    "access-gate.js",
    "base.js",
    "admin.js",
    "librus.js",
    "calculator.js",
    "buses.js",
    "settings.js",
    "school-bg-3d.js",
    "nav-osk.js",
    "intro.js",
    "tv-kiosk.js",
    "capacitor-bridge.js",
    "updater.js",
    "motion-craft.js",
    "raytracing-craft.js",
    "manifest.json"
  ];

  let currentVersion = BUNDLED_VERSION;
  let apkVersionName = BUNDLED_VERSION;
  let exeVersionName = BUNDLED_VERSION;
  let lastCheckAt = 0;
  let pendingUpdate = null;
  let waitingSwWorker = null;
  let bannerEl = null;
  let introWaitTimer = null;
  let isInstallingOta = false;

  window.ZSA_APP_VERSION = currentVersion;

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

  function compareSemver(a, b) {
    const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length, 3);
    for (let i = 0; i < len; i++) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va > vb) return 1;
      if (va < vb) return -1;
    }
    return 0;
  }

  function isSafeHttpsUrl(u) {
    try {
      const parsed = new URL(String(u || ""));
      return parsed.protocol === "https:";
    } catch (_) {
      return false;
    }
  }

  function isAndroidDevice() {
    return /Android/i.test(navigator.userAgent || "");
  }

  function isDesktopExe() {
    return Boolean(window.ZSA_DESKTOP_APP && window.ZSA_DESKTOP_APP.isDesktopApp);
  }

  function getCapacitorOtaPlugin() {
    const Cap = window.Capacitor;
    if (Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform()) {
      return Cap.Plugins && Cap.Plugins.ZsaOta ? Cap.Plugins.ZsaOta : null;
    }
    return null;
  }

  function isCapacitorApp() {
    const Cap = window.Capacitor;
    return Boolean(Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform());
  }

  function hasDesktopOtaBridge() {
    return Boolean(
      isDesktopExe() &&
      typeof window.ZSA_DESKTOP_APP?.otaDownloadAndInstall === "function"
    );
  }

  function isDismissedForSession(tag) {
    try {
      return sessionStorage.getItem(DISMISS_SESSION_KEY) === tag;
    } catch (_) {
      return false;
    }
  }

  function markDismissedForSession(tag) {
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, tag);
    } catch (_) {}
  }

  async function syncNativeVersionInfo() {
    if (isDesktopExe() && typeof window.ZSA_DESKTOP_APP?.otaGetInfo === "function") {
      try {
        const info = await window.ZSA_DESKTOP_APP.otaGetInfo();
        if (info?.exeVersion) exeVersionName = String(info.exeVersion);
        if (info?.otaVersion && compareSemver(info.otaVersion, currentVersion) > 0) {
          currentVersion = String(info.otaVersion);
          window.ZSA_APP_VERSION = currentVersion;
        }
      } catch (_) {}
      return;
    }

    const ota = getCapacitorOtaPlugin();
    if (!ota || typeof ota.getInfo !== "function") return;
    try {
      const info = await ota.getInfo();
      if (info?.apkVersionName) apkVersionName = String(info.apkVersionName);
      if (info?.otaVersion && compareSemver(info.otaVersion, currentVersion) > 0) {
        currentVersion = String(info.otaVersion);
        window.ZSA_APP_VERSION = currentVersion;
      }
    } catch (_) {}
  }

  /* ==================== 1. BEZPIECZNE POBIERANIE version.json ==================== */
  async function fetchRemoteVersionInfo() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return null;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);

    try {
      const target = `${VERSION_URL}?t=${Date.now()}`;
      const res = await fetch(target, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: ctrl.signal
      });
      if (!res.ok) return null;
      const text = await res.text();
      if (!text || !text.trim().startsWith("{")) return null;
      const json = JSON.parse(text);
      return json && typeof json === "object" ? json : null;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ==================== 2. INSTALACJA AKTUALIZACJI (CAPACITOR OTA / WEB) ==================== */
  async function applyCapacitorOtaUpdate(info) {
    const ota = getCapacitorOtaPlugin();
    if (!ota || isInstallingOta) return;

    isInstallingOta = true;
    sfx("select");

    const applyBtn = document.getElementById("zsa-upd-apply-btn");
    const laterBtn = document.getElementById("zsa-upd-later-btn");
    const descEl = document.querySelector("#zsa-update-banner .zsa-upd-desc");
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.textContent = "Pobieranie plików...";
    }
    if (laterBtn) laterBtn.style.display = "none";

    let progressHandle = null;
    try {
      if (typeof ota.addListener === "function") {
        progressHandle = await ota.addListener("otaProgress", (ev) => {
          const done = Number(ev?.done) || 0;
          const total = Number(ev?.total) || 1;
          const pct = Math.min(100, Math.round((done / total) * 100));
          if (applyBtn) applyBtn.textContent = `Instalowanie ${pct}%`;
          if (descEl) descEl.textContent = `Pobieranie plików z GitHuba (${done}/${total}): ${ev?.file || ""}`;
        });
      }

      const filesToDownload = Array.isArray(info.files) && info.files.length > 0
        ? info.files
        : DEFAULT_OTA_FILES;
      const baseUrl = isSafeHttpsUrl(info.baseUrl) ? info.baseUrl : DEFAULT_BASE_URL;

      await ota.downloadAndInstall({
        baseUrl,
        version: info.version,
        files: filesToDownload
      });

      if (applyBtn) applyBtn.textContent = "Uruchamianie nowej wersji...";
    } catch (err) {
      isInstallingOta = false;
      if (laterBtn) laterBtn.style.display = "";
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.textContent = "Spróbuj ponownie";
      }
      if (descEl) {
        descEl.textContent = `Nie udało się pobrać aktualizacji (${err?.message || "brak połączenia"}). Spróbuj później.`;
      }
    } finally {
      try { progressHandle?.remove?.(); } catch (_) {}
    }
  }

  async function applyDesktopOtaUpdate(info) {
    if (!hasDesktopOtaBridge() || isInstallingOta) return;

    isInstallingOta = true;
    sfx("select");

    const applyBtn = document.getElementById("zsa-upd-apply-btn");
    const laterBtn = document.getElementById("zsa-upd-later-btn");
    const descEl = document.querySelector("#zsa-update-banner .zsa-upd-desc");
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.textContent = "Pobieranie plików...";
    }
    if (laterBtn) laterBtn.style.display = "none";

    let unsubProgress = null;
    try {
      if (typeof window.ZSA_DESKTOP_APP.onOtaProgress === "function") {
        unsubProgress = window.ZSA_DESKTOP_APP.onOtaProgress((ev) => {
          const done = Number(ev?.done) || 0;
          const total = Number(ev?.total) || 1;
          const pct = Math.min(100, Math.round((done / total) * 100));
          if (applyBtn) applyBtn.textContent = `Instalowanie ${pct}%`;
          if (descEl) descEl.textContent = `Pobieranie plików z GitHuba (${done}/${total}): ${ev?.file || ""}`;
        });
      }

      const filesToDownload = Array.isArray(info.files) && info.files.length > 0
        ? info.files
        : DEFAULT_OTA_FILES;
      const baseUrl = isSafeHttpsUrl(info.baseUrl) ? info.baseUrl : DEFAULT_BASE_URL;

      const res = await window.ZSA_DESKTOP_APP.otaDownloadAndInstall({
        baseUrl,
        version: info.version,
        files: filesToDownload
      });

      if (!res || res.ok === false) {
        throw new Error(res?.message || "Błąd instalacji plików.");
      }

      if (applyBtn) applyBtn.textContent = "Restartowanie aplikacji...";
      if (descEl) descEl.textContent = "Zainstalowano aktualizację — aplikacja uruchamia się ponownie...";
    } catch (err) {
      isInstallingOta = false;
      if (laterBtn) laterBtn.style.display = "";
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.textContent = "Spróbuj ponownie";
      }
      if (descEl) {
        descEl.textContent = `Nie udało się pobrać aktualizacji (${err?.message || "brak połączenia"}). Spróbuj później.`;
      }
    } finally {
      try { unsubProgress?.(); } catch (_) {}
    }
  }

  async function applyWebUpdateNow() {
    sfx("select");
    const btn = document.getElementById("zsa-upd-apply-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Aktualizowanie...";
    }

    try {
      if (waitingSwWorker) {
        waitingSwWorker.postMessage({ type: "SKIP_WAITING" });
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => /^zsa-shell/i.test(k))
            .map((k) => caches.delete(k).catch(() => {}))
        );
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch (_) {}

    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("updated", String(Date.now()));
      window.location.replace(nextUrl.toString());
    } catch (_) {
      window.location.reload();
    }
  }

  function openDownloadUrl(url) {
    sfx("select");
    if (!isSafeHttpsUrl(url)) return;
    if (typeof window.ZSA_CAPACITOR_OPEN_EXTERNAL === "function") {
      window.ZSA_CAPACITOR_OPEN_EXTERNAL(url);
    } else if (typeof launchUrlWithSleepDelay === "function") {
      launchUrlWithSleepDelay(url, "Aktualizacja ZSA Łomża");
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    hideUpdateBanner();
  }

  /* ==================== 3. BANER AKTUALIZACJI ==================== */
  function ensureBannerElement() {
    if (bannerEl && bannerEl.isConnected) return bannerEl;
    const el = document.createElement("aside");
    el.id = "zsa-update-banner";
    el.className = "zsa-update-banner";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    bannerEl = el;
    return el;
  }

  function hideUpdateBanner() {
    if (!bannerEl) return;
    bannerEl.classList.remove("is-visible");
    bannerEl.setAttribute("aria-hidden", "true");
  }

  function renderAndShowUpdateBanner(info, forceShow = false) {
    if (!info) return;
    if (!forceShow && isDismissedForSession(info.tag)) return;

    if (window.ZSA_INTRO && typeof window.ZSA_INTRO.isActive === "function" && window.ZSA_INTRO.isActive()) {
      clearTimeout(introWaitTimer);
      introWaitTimer = setTimeout(() => renderAndShowUpdateBanner(info, forceShow), 550);
      return;
    }

    const el = ensureBannerElement();
    const isDownloadAction = info.kind === "apk" || info.kind === "desktop";
    const actionLabel = info.kind === "desktop-ota"
      ? "Zainstaluj i zrestartuj"
      : info.kind === "capacitor-ota"
        ? "Pobierz i zainstaluj"
        : info.kind === "apk"
          ? "Pobierz aktualizację (.apk)"
          : info.kind === "desktop"
            ? "Pobierz aktualizację (.exe)"
            : "Odśwież stronę";

    const titleText = info.kind === "desktop-ota"
      ? `Znaleziono nową aktualizację (v${info.version})`
      : info.kind === "capacitor-ota"
        ? `Dostępna aktualizacja (v${info.version})`
        : info.kind === "apk"
          ? `Dostępna nowa wersja APK (v${info.version})`
          : info.kind === "desktop"
            ? `Nowa wersja ZSA Łomża Desktop (v${info.version})`
            : info.version
              ? `Nowy update znaleziony! (v${info.version})`
              : "Nowy update znaleziony!";

    const descText = info.kind === "web"
      ? (info.notes
          ? `${info.notes} Odśwież stronę, aby mieć najnowszą wersję systemu.`
          : "Odśwież stronę, aby mieć najnowszą wersję systemu.")
      : info.kind === "desktop-ota"
        ? (info.notes
            ? `${info.notes} Kliknij poniżej, aby pobrać pliki i zrestartować aplikację.`
            : "Kliknij poniżej, aby pobrać nowe pliki z GitHuba i zrestartować aplikację.")
        : (info.notes || (
            info.kind === "capacitor-ota"
              ? "Pobierze tylko zmienione pliki z GitHuba i zainstaluje je automatycznie w aplikacji."
              : "Na GitHubie pojawiła się nowsza wersja pliku instalacyjnego."
          ));

    el.innerHTML = `
      <div class="zsa-upd-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3v12"/>
          <path d="m7 10 5 5 5-5"/>
          <path d="M5 20h14"/>
        </svg>
      </div>
      <div class="zsa-upd-body">
        <div class="zsa-upd-title">${esc(titleText)}</div>
        <div class="zsa-upd-desc">${esc(descText)}</div>
        <div class="zsa-upd-actions">
          <button type="button" class="dir-open-original-btn zsa-upd-btn-main" id="zsa-upd-apply-btn">${esc(actionLabel)}</button>
          <button type="button" class="tt-back-step-btn zsa-upd-btn-later" id="zsa-upd-later-btn">Później</button>
        </div>
      </div>
    `;

    el.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => el.classList.add("is-visible"));

    document.getElementById("zsa-upd-apply-btn")?.addEventListener("click", () => {
      if (info.kind === "desktop-ota") {
        applyDesktopOtaUpdate(info);
      } else if (info.kind === "capacitor-ota") {
        applyCapacitorOtaUpdate(info);
      } else if (isDownloadAction && info.downloadUrl) {
        openDownloadUrl(info.downloadUrl);
      } else {
        applyWebUpdateNow();
      }
    });

    document.getElementById("zsa-upd-later-btn")?.addEventListener("click", () => {
      sfx("back");
      markDismissedForSession(info.tag);
      hideUpdateBanner();
    });

    if (window.ZSA_I18N && typeof window.ZSA_I18N.rescanNow === "function") {
      window.ZSA_I18N.rescanNow();
    }
  }

  /* ==================== 4. LOGIKA SPRAWDZANIA AKTUALIZACJI ==================== */
  async function checkForUpdates(opts = {}) {
    const manual = Boolean(opts.manual);
    const now = Date.now();

    if (!manual && now - lastCheckAt < MIN_CHECK_INTERVAL_MS) {
      return { status: "throttled", currentVersion };
    }

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { status: "offline", currentVersion };
    }

    await syncNativeVersionInfo();
    lastCheckAt = now;
    const remote = await fetchRemoteVersionInfo();

    // Brak internetu lub serwer nieosiągalny -> całkowita cisza
    if (!remote) {
      return { status: "offline", currentVersion };
    }

    // 1. Aplikacja Android (Capacitor APK): najpierw szybka aktualizacja samych plików OTA z GitHuba!
    if (isCapacitorApp()) {
      const hasOtaPlugin = Boolean(getCapacitorOtaPlugin());
      if (hasOtaPlugin && remote.version && compareSemver(remote.version, currentVersion) > 0) {
        pendingUpdate = {
          kind: "capacitor-ota",
          version: String(remote.version),
          notes: String(remote.notes || ""),
          baseUrl: String(remote.baseUrl || DEFAULT_BASE_URL),
          files: Array.isArray(remote.files) ? remote.files : DEFAULT_OTA_FILES,
          tag: `ota-${remote.version}`
        };
        renderAndShowUpdateBanner(pendingUpdate, manual);
        return { status: "available", update: pendingUpdate, currentVersion };
      }

      // Jeśli zmieniła się natywna wersja APK (np. nowe uprawnienia Androida)
      if (remote.apkVersion && compareSemver(remote.apkVersion, apkVersionName) > 0 && isSafeHttpsUrl(remote.apkUrl)) {
        pendingUpdate = {
          kind: "apk",
          version: String(remote.apkVersion),
          notes: String(remote.notes || ""),
          downloadUrl: String(remote.apkUrl),
          tag: `apk-${remote.apkVersion}`
        };
        renderAndShowUpdateBanner(pendingUpdate, manual);
        return { status: "available", update: pendingUpdate, currentVersion };
      }

      return {
        status: "up-to-date",
        currentVersion,
        remoteVersion: String(remote.version || currentVersion)
      };
    }

    // 2. Desktop Electron (.exe): najpierw szybka aktualizacja plików OTA z GitHuba + restart .exe!
    if (isDesktopExe()) {
      if (hasDesktopOtaBridge() && remote.version && compareSemver(remote.version, currentVersion) > 0) {
        pendingUpdate = {
          kind: "desktop-ota",
          version: String(remote.version),
          notes: String(remote.notes || ""),
          baseUrl: String(remote.baseUrl || DEFAULT_BASE_URL),
          files: Array.isArray(remote.files) ? remote.files : DEFAULT_OTA_FILES,
          tag: `desktop-ota-${remote.version}`
        };
        renderAndShowUpdateBanner(pendingUpdate, manual);
        return { status: "available", update: pendingUpdate, currentVersion };
      }

      if (
        remote.desktopVersion &&
        compareSemver(remote.desktopVersion, exeVersionName) > 0 &&
        isSafeHttpsUrl(remote.desktopUrl)
      ) {
        pendingUpdate = {
          kind: "desktop",
          version: String(remote.desktopVersion),
          notes: String(remote.notes || ""),
          downloadUrl: String(remote.desktopUrl),
          tag: `desktop-${remote.desktopVersion}`
        };
        renderAndShowUpdateBanner(pendingUpdate, manual);
        return { status: "available", update: pendingUpdate, currentVersion };
      }

      return {
        status: "up-to-date",
        currentVersion,
        remoteVersion: String(remote.version || currentVersion)
      };
    }

    // 3. Przeglądarka / PWA na Androidzie (informacja o nowym .apk)
    if (
      !isDesktopExe() &&
      isAndroidDevice() &&
      remote.apkVersion &&
      compareSemver(remote.apkVersion, currentVersion) > 0 &&
      isSafeHttpsUrl(remote.apkUrl)
    ) {
      pendingUpdate = {
        kind: "apk",
        version: String(remote.apkVersion),
        notes: String(remote.notes || ""),
        downloadUrl: String(remote.apkUrl),
        tag: `apk-${remote.apkVersion}`
      };
      renderAndShowUpdateBanner(pendingUpdate, manual);
      return { status: "available", update: pendingUpdate, currentVersion };
    }

    // 4. Aktualizacja zawartości PWA / Web
    if (remote.version && compareSemver(remote.version, currentVersion) > 0) {
      pendingUpdate = {
        kind: "web",
        version: String(remote.version),
        notes: String(remote.notes || ""),
        downloadUrl: "",
        tag: `web-${remote.version}`
      };
      renderAndShowUpdateBanner(pendingUpdate, manual);
      return { status: "available", update: pendingUpdate, currentVersion };
    }

    // 5. Oczekujący Service Worker
    if (waitingSwWorker) {
      pendingUpdate = {
        kind: "web",
        version: String(remote.version || ""),
        notes: String(remote.notes || ""),
        downloadUrl: "",
        tag: `sw-${remote.version || "ready"}`
      };
      renderAndShowUpdateBanner(pendingUpdate, manual);
      return { status: "available", update: pendingUpdate, currentVersion };
    }

    return {
      status: "up-to-date",
      currentVersion,
      remoteVersion: String(remote.version || currentVersion)
    };
  }

  function attachServiceWorkerUpdateWatcher() {
    if (isDesktopExe() || isCapacitorApp() || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingSwWorker = reg.waiting;
        if (!pendingUpdate) checkForUpdates({ manual: false });
      }
      reg.addEventListener("updatefound", () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            waitingSwWorker = newWorker;
            if (!pendingUpdate) {
              pendingUpdate = {
                kind: "web",
                version: "",
                notes: "Pobrano nową wersję aplikacji ZSA Łomża. Odśwież, aby zastosować zmiany.",
                downloadUrl: "",
                tag: "sw-update-ready"
              };
              renderAndShowUpdateBanner(pendingUpdate, false);
            }
          }
        });
      });
    }).catch(() => {});
  }

  try {
    const curUrl = new URL(window.location.href);
    if (curUrl.searchParams.has("updated")) {
      curUrl.searchParams.delete("updated");
      window.history.replaceState({}, "", curUrl.toString());
    }
  } catch (_) {}

  window.ZSA_UPDATER = {
    get version() { return currentVersion; },
    checkNow: (manual = true) => checkForUpdates({ manual }),
    getPending: () => pendingUpdate,
    resetOta: async () => {
      if (isDesktopExe() && typeof window.ZSA_DESKTOP_APP?.otaReset === "function") {
        await window.ZSA_DESKTOP_APP.otaReset();
        return;
      }
      const ota = getCapacitorOtaPlugin();
      if (ota && typeof ota.resetToBundled === "function") {
        await ota.resetToBundled();
      }
    }
  };

  function initUpdater() {
    syncNativeVersionInfo();
    attachServiceWorkerUpdateWatcher();
    setTimeout(() => {
      checkForUpdates({ manual: false });
    }, 2200);
  }

  if (document.readyState === "complete") {
    initUpdater();
  } else {
    window.addEventListener("load", initUpdater);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkForUpdates({ manual: false });
  });
  window.addEventListener("online", () => {
    checkForUpdates({ manual: false });
  });
})();
