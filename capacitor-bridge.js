/* ============================================================================
   ZSA Łomża — Mostek Natywny Capacitor (Android APK)
   - Obsługa fizycznego/gestowego przycisku Wstecz (cofa w menu zamiast zamykać apkę)
   - Ciemny pasek statusu Android (#0d182d)
   - Otwieranie zewnętrznych linków i PDF w Android Custom Tabs (@capacitor/browser)
   ============================================================================ */
(function () {
  "use strict";

  const Cap = window.Capacitor;
  const isNative = Boolean(Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform());
  if (!isNative) return;

  document.body.classList.add("is-capacitor-app");

  const Plugins = Cap.Plugins || {};
  let lastBackExitPromptAt = 0;

  // 1. Ciemny pasek statusu dopasowany do palety ZSA Łomża
  try {
    if (Plugins.StatusBar) {
      Plugins.StatusBar.setBackgroundColor({ color: "#0d182d" }).catch(() => {});
      Plugins.StatusBar.setStyle({ style: "DARK" }).catch(() => {});
    }
  } catch (_) {}

  // 2. Otwieranie zewnętrznych linków w czystym Custom Tabie + auto-wybudzenie ze Sleep Mode
  window.ZSA_CAPACITOR_OPEN_EXTERNAL = async function (url) {
    if (!url) return false;
    try {
      if (Plugins.Browser && typeof Plugins.Browser.open === "function") {
        await Plugins.Browser.open({
          url: String(url),
          toolbarColor: "#0d182d",
          presentationStyle: "fullscreen"
        });
        return true;
      }
    } catch (_) {}
    return false;
  };

  try {
    if (Plugins.Browser && typeof Plugins.Browser.addListener === "function") {
      Plugins.Browser.addListener("browserFinished", () => {
        if (typeof window.zsaWakeUpFromSleep === "function") {
          window.zsaWakeUpFromSleep();
        }
      });
    }
  } catch (_) {}

  // 3. Systemowy przycisk Wstecz (Android Back gesture / button)
  function showBackExitToast() {
    let el = document.getElementById("zsa-cap-back-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "zsa-cap-back-toast";
      el.style.cssText = [
        "position:fixed",
        "left:50%",
        "bottom:84px",
        "transform:translateX(-50%)",
        "z-index:99999",
        "padding:9px 16px",
        "border-radius:999px",
        "background:rgba(13,24,45,0.96)",
        "border:1px solid rgba(255,255,255,0.22)",
        "color:#f4f7fb",
        "font-size:0.84rem",
        "font-weight:500",
        "box-shadow:0 8px 24px rgba(0,0,0,0.45)",
        "pointer-events:none",
        "transition:opacity 0.22s ease"
      ].join(";");
      document.body.appendChild(el);
    }
    el.textContent = "Naciśnij Wstecz ponownie, aby zamknąć";
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = "0"; }, 1800);
  }

  try {
    if (Plugins.App && typeof Plugins.App.addListener === "function") {
      Plugins.App.addListener("backButton", () => {
        if (typeof window.zsaHandleNativeBack === "function" && window.zsaHandleNativeBack()) {
          return;
        }
        const now = Date.now();
        if (now - lastBackExitPromptAt < 2000) {
          if (typeof Plugins.App.minimizeApp === "function") {
            Plugins.App.minimizeApp().catch(() => Plugins.App.exitApp?.());
          } else {
            Plugins.App.exitApp?.();
          }
        } else {
          lastBackExitPromptAt = now;
          showBackExitToast();
        }
      });
    }
  } catch (_) {}

  // 4. Dodatkowa blokada orientacji pionowej (Web Screen Orientation API)
  try {
    if (screen.orientation && typeof screen.orientation.lock === "function") {
      screen.orientation.lock("portrait").catch(() => {});
    }
  } catch (_) {}

  // 5. Płynne wygaszenie ekranu startowego SplashScreen po gotowości strony
  function hideNativeSplash() {
    try {
      if (Plugins.SplashScreen && typeof Plugins.SplashScreen.hide === "function") {
        setTimeout(() => {
          Plugins.SplashScreen.hide({ fadeOutDuration: 360 }).catch(() => {});
        }, 420);
      }
    } catch (_) {}
  }

  if (document.readyState === "complete") {
    hideNativeSplash();
  } else {
    window.addEventListener("load", hideNativeSplash);
  }
})();
