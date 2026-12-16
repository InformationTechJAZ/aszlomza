(function () {
  "use strict";

  const REVEAL_SELECTOR = [
    ".phone-home-hero",
    ".zsa-news-card",
    ".tt-school-card",
    ".tt-class-card",
    ".tt-phone-lesson-card",
    ".dir-link-card",
    ".dir-info-card",
    ".tch-card",
    ".cal-event-card",
    ".cal-exam-card",
    ".bus-dep-row",
    ".bus-overview-card",
    ".lib-svg-tile",
    ".lib-feed-card",
    ".lib-grade-tile",
    ".calc-hub-card",
    ".it-tool-card",
    ".set-theme-card",
    ".contact-spec-card",
    ".exit-option-card"
  ].join(", ");

  const SPOTLIGHT_SELECTOR = [
    ".tt-school-card",
    ".tt-class-card",
    ".dir-link-card",
    ".tch-card",
    ".lib-svg-tile",
    ".calc-hub-card",
    ".bus-overview-card",
    ".it-tool-card",
    ".set-theme-card",
    ".exit-option-card",
    ".zsa-news-card"
  ].join(", ");

  const MAX_STAGGER_ITEMS = 9;
  const STAGGER_STEP_MS = 28;
  const SAFETY_REVEAL_MS = 620;

  let revealObserver = null;
  let navPillEl = null;
  let mobileScrollBound = false;
  let spotlightBound = false;
  let lastSubmenuVisibleId = "";
  let bodyClassObserver = null;
  let domMutationObserver = null;
  let pendingScanRaf = null;
  let heroScrollRaf = null;

  function isMotionDisabled() {
    const b = document.body;
    if (!b) return true;
    if (
      b.classList.contains("zsa-reduced-motion") ||
      b.classList.contains("zsa-low-end") ||
      b.classList.contains("zsa-simplified-mode") ||
      b.classList.contains("wcag-high-contrast")
    ) {
      return true;
    }
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function isPhoneTouchMode() {
    const b = document.body;
    return Boolean(b && b.classList.contains("is-phone") && !b.classList.contains("has-gamepad"));
  }

  function isFinePointer() {
    try {
      return Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
    } catch (_) {
      return false;
    }
  }

  function isVisibleBox(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  /* ==================== 1. SLIDING APPLE PILL IN BOTTOM DOCK ==================== */

  function ensureNavPill() {
    const nav = document.getElementById("phone-bottom-nav");
    if (!nav) return null;
    if (!navPillEl || !navPillEl.isConnected) {
      navPillEl = nav.querySelector(".zsa-nav-pill");
      if (!navPillEl) {
        navPillEl = document.createElement("span");
        navPillEl.className = "zsa-nav-pill";
        navPillEl.setAttribute("aria-hidden", "true");
        nav.prepend(navPillEl);
      }
    }
    return navPillEl;
  }

  function syncNavPill(immediate = false) {
    const nav = document.getElementById("phone-bottom-nav");
    if (!nav || !isPhoneTouchMode()) return;
    const pill = ensureNavPill();
    if (!pill) return;

    const activeBtn = nav.querySelector(".phone-nav-btn.active") || nav.querySelector(".phone-nav-btn");
    if (!activeBtn) {
      pill.classList.remove("is-ready");
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (navRect.width < 10 || btnRect.width < 10) return;

    const padX = 5;
    const w = Math.max(42, btnRect.width - padX * 2);
    const x = btnRect.left - navRect.left + padX;

    if (immediate) {
      const prevTrans = pill.style.transition;
      pill.style.transition = "none";
      pill.style.width = `${Math.round(w)}px`;
      pill.style.transform = `translate3d(${Math.round(x)}px, 0, 0)`;
      pill.classList.add("is-ready");
      void pill.offsetWidth;
      pill.style.transition = prevTrans;
    } else {
      pill.style.width = `${Math.round(w)}px`;
      pill.style.transform = `translate3d(${Math.round(x)}px, 0, 0)`;
      pill.classList.add("is-ready");
    }
  }

  /* ==================== 2. STAGGER + SCROLL-DRIVEN REVEALS ==================== */

  function revealElement(el, delayMs = 0) {
    if (!el || !el.isConnected) return;
    if (delayMs > 0) {
      el.style.setProperty("--m-delay", `${delayMs}ms`);
    } else {
      el.style.removeProperty("--m-delay");
    }
    el.classList.add("zsa-m-in");
    el.classList.remove("zsa-m-init");
    el.dataset.zsaRevealed = "1";
    if (el._zsaSafeTimer) {
      clearTimeout(el._zsaSafeTimer);
      el._zsaSafeTimer = null;
    }
  }

  function ensureRevealObserver() {
    if (revealObserver || typeof IntersectionObserver === "undefined") return revealObserver;
    revealObserver = new IntersectionObserver(
      (entries) => {
        let batchIdx = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          revealObserver.unobserve(el);
          if (el.dataset.zsaRevealed === "1") return;
          const delay = Math.min(batchIdx, MAX_STAGGER_ITEMS) * STAGGER_STEP_MS;
          batchIdx++;
          revealElement(el, delay);
        });
      },
      { threshold: 0.04, rootMargin: "40px 0px 40px 0px" }
    );
    return revealObserver;
  }

  function prepareRevealBatch(rootEl, forceReplay = false) {
    if (!rootEl || isMotionDisabled()) return;

    const items = [];
    if (isPhoneTouchMode() && rootEl.id === "main-ribbon-layer") {
      const hero = rootEl.querySelector(".phone-home-hero");
      if (hero) items.push(hero);
      rootEl.querySelectorAll(".ps4-tile").forEach((t) => items.push(t));
    } else {
      rootEl.querySelectorAll(REVEAL_SELECTOR).forEach((el) => items.push(el));
    }

    if (items.length === 0) return;

    const vh = window.innerHeight || 800;
    const obs = ensureRevealObserver();
    let visibleIdx = 0;

    items.forEach((el) => {
      if (!forceReplay && el.dataset.zsaRevealed === "1") return;
      if (forceReplay) {
        delete el.dataset.zsaRevealed;
        el.classList.remove("zsa-m-in");
      }

      if (!isVisibleBox(el)) {
        // leave unrevealed until container opens, never hide permanently
        return;
      }

      const rect = el.getBoundingClientRect();
      const inViewNow = rect.top < vh + 24 && rect.bottom > -24;

      el.classList.add("zsa-m-init");
      el.classList.remove("zsa-m-in");

      if (inViewNow || !obs) {
        const delay = Math.min(visibleIdx, MAX_STAGGER_ITEMS) * STAGGER_STEP_MS;
        visibleIdx++;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => revealElement(el, delay));
        });
      } else {
        obs.observe(el);
      }

      // safety guarantee: never allow an item to get stuck invisible
      clearTimeout(el._zsaSafeTimer);
      el._zsaSafeTimer = setTimeout(() => {
        if (el.isConnected && el.classList.contains("zsa-m-init")) {
          revealElement(el, 0);
        }
      }, SAFETY_REVEAL_MS + visibleIdx * STAGGER_STEP_MS);
    });
  }

  function pulseElementAnimation(el, cls = "zsa-view-enter") {
    if (!el || isMotionDisabled()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function triggerHomeCascade() {
    if (isMotionDisabled()) return;
    if (isPhoneTouchMode()) {
      const ribbon = document.getElementById("main-ribbon-layer");
      if (ribbon) {
        prepareRevealBatch(ribbon, true);
        const hero = ribbon.querySelector(".phone-home-hero");
        if (hero) {
          hero.classList.remove("zsa-sheen-once");
          void hero.offsetWidth;
          hero.classList.add("zsa-sheen-once");
        }
      }
    }
  }

  function getVisibleSubmenuView() {
    const sub = document.getElementById("ps4-game-submenu");
    if (!sub) return null;
    const views = sub.querySelectorAll(
      "#zsa-news-view, #zsa-timetable-view, #zsa-directions-view, #zsa-teachers-view, #zsa-docs-view, #zsa-calendar-view, #zsa-contact-view, #zsa-goldhen-view, #zsa-librus-view, #zsa-calculator-view, #zsa-settings-view, #zsa-it-tools-view, #zsa-buses-view, #zsa-exit-view, #sub-info-view"
    );
    for (const v of views) {
      if (window.getComputedStyle(v).display !== "none") return v;
    }
    return null;
  }

  function syncActiveSubmenuMotion(force = false) {
    if (isMotionDisabled()) return;
    if (!document.body.classList.contains("state-submenu")) {
      lastSubmenuVisibleId = "";
      return;
    }
    const activeView = getVisibleSubmenuView();
    if (!activeView) return;
    if (force || activeView.id !== lastSubmenuVisibleId) {
      lastSubmenuVisibleId = activeView.id;
      pulseElementAnimation(activeView, "zsa-view-enter");
      prepareRevealBatch(activeView, true);
    } else {
      prepareRevealBatch(activeView, false);
    }
  }

  /* ==================== 3. MOBILE HERO SCROLL PARALLAX & TOP BAR DEPTH ==================== */

  function bindMobileHeroScroll() {
    if (mobileScrollBound) return;
    const scroller = document.getElementById("main-ribbon-layer");
    if (!scroller) return;
    mobileScrollBound = true;

    scroller.addEventListener(
      "scroll",
      () => {
        if (!isPhoneTouchMode() || isMotionDisabled()) return;
        if (heroScrollRaf) return;
        heroScrollRaf = requestAnimationFrame(() => {
          heroScrollRaf = null;
          const y = scroller.scrollTop || 0;
          const p = Math.max(0, Math.min(1, y / 180));
          const hero = scroller.querySelector(".phone-home-hero");
          if (hero) {
            hero.style.setProperty("--zsa-hero-p", p.toFixed(3));
          }
          const topBar = document.querySelector(".ps4-top-bar");
          if (topBar) {
            topBar.classList.toggle("is-scrolled", y > 8);
          }
        });
      },
      { passive: true }
    );
  }

  /* ==================== 4. DESKTOP / TABLET POINTER SPOTLIGHT SHEEN ==================== */

  function bindPointerSpotlight() {
    if (spotlightBound || !isFinePointer()) return;
    spotlightBound = true;

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || isMotionDisabled()) return;
        const card = e.target && e.target.closest ? e.target.closest(SPOTLIGHT_SELECTOR) : null;
        if (!card) return;
        if (!card.classList.contains("zsa-spot-card")) {
          card.classList.add("zsa-spot-card");
        }
        const r = card.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        card.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
        card.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
      },
      { passive: true }
    );
  }

  /* ==================== 5. OBSERVERS & STATE SYNC ==================== */

  function scheduleSubmenuScan() {
    if (pendingScanRaf) return;
    pendingScanRaf = requestAnimationFrame(() => {
      pendingScanRaf = null;
      if (isMotionDisabled()) {
        document.querySelectorAll(".zsa-m-init").forEach((el) => revealElement(el, 0));
        return;
      }
      syncNavPill(false);
      if (document.body.classList.contains("state-submenu")) {
        syncActiveSubmenuMotion(false);
      }
    });
  }

  function initObservers() {
    let wasSubmenu = document.body.classList.contains("state-submenu");
    let wasIntro = document.body.classList.contains("state-intro");

    bodyClassObserver = new MutationObserver(() => {
      const isSubmenu = document.body.classList.contains("state-submenu");
      const isIntro = document.body.classList.contains("state-intro");

      if (isMotionDisabled()) {
        document.querySelectorAll(".zsa-m-init").forEach((el) => revealElement(el, 0));
        wasSubmenu = isSubmenu;
        wasIntro = isIntro;
        return;
      }

      if (wasIntro && !isIntro && !isSubmenu) {
        setTimeout(() => {
          triggerHomeCascade();
          syncNavPill(true);
        }, 60);
      }

      if (isSubmenu && !wasSubmenu) {
        requestAnimationFrame(() => {
          syncActiveSubmenuMotion(true);
          syncNavPill(false);
        });
      } else if (!isSubmenu && wasSubmenu) {
        lastSubmenuVisibleId = "";
        requestAnimationFrame(() => {
          syncNavPill(false);
        });
      }

      wasSubmenu = isSubmenu;
      wasIntro = isIntro;
    });

    bodyClassObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"]
    });

    const sub = document.getElementById("ps4-game-submenu");
    const nav = document.getElementById("phone-bottom-nav");

    domMutationObserver = new MutationObserver((muts) => {
      if (isMotionDisabled()) return;
      let navChanged = false;
      let contentChanged = false;

      for (const m of muts) {
        if (nav && (m.target === nav || nav.contains(m.target))) {
          navChanged = true;
        } else if (sub && (m.target === sub || sub.contains(m.target))) {
          if (m.type === "childList" && m.addedNodes.length > 0) {
            contentChanged = true;
          } else if (m.type === "attributes" && (m.attributeName === "style" || m.attributeName === "class")) {
            contentChanged = true;
          }
        }
      }

      if (navChanged) {
        requestAnimationFrame(() => syncNavPill(false));
      }
      if (contentChanged) {
        scheduleSubmenuScan();
      }
    });

    if (sub) {
      domMutationObserver.observe(sub, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "class"]
      });
    }

    if (nav) {
      domMutationObserver.observe(nav, {
        subtree: true,
        attributes: true,
        attributeFilter: ["class"]
      });
    }

    // Subtle slide-in when switching inner panels/steps via click
    document.addEventListener("click", (e) => {
      if (isMotionDisabled()) return;
      const t = e.target && e.target.closest ? e.target.closest(
        "[data-bus-tab], [data-calc-open], [data-set-cat], [data-lib-tab], #cal-mode-cal, #cal-mode-changes, #cal-mode-exams, .tt-school-card, .tt-class-card, .tch-card, .dir-link-card"
      ) : null;
      if (!t) return;
      requestAnimationFrame(() => {
        const activeView = getVisibleSubmenuView();
        if (activeView) {
          prepareRevealBatch(activeView, false);
        }
      });
    });

    window.addEventListener("resize", () => syncNavPill(true), { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(() => syncNavPill(true), 120), { passive: true });
  }

  function initMotionCraft() {
    bindMobileHeroScroll();
    bindPointerSpotlight();
    initObservers();
    requestAnimationFrame(() => {
      syncNavPill(true);
      if (!document.body.classList.contains("state-intro")) {
        triggerHomeCascade();
      }
    });
  }

  window.ZSA_MOTION = {
    syncNavPill,
    cascadeHome: triggerHomeCascade,
    refreshActiveView: () => syncActiveSubmenuMotion(true)
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMotionCraft);
  } else {
    initMotionCraft();
  }
})();
