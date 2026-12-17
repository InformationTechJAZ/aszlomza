(function () {
  "use strict";

  const RT_SURFACE_SELECTOR = [
    ".ps4-tile",
    ".phone-home-hero",
    ".phone-app-header",
    ".tt-school-card",
    ".tt-class-card",
    ".tt-phone-lesson-card",
    ".tch-card",
    ".dir-link-card",
    ".dir-info-card",
    ".info-meta-card",
    ".cal-day-cell:not(.empty)",
    ".cal-event-card",
    ".cal-exam-card",
    ".lib-svg-tile",
    ".lib-master-item",
    ".lib-att-row",
    ".lib-feed-card",
    ".lib-grade-tile",
    ".set-row",
    ".set-theme-card",
    ".zsa-news-card",
    ".calc-hub-card",
    ".calc-hero-box",
    ".calc-goal-card",
    ".bus-dep-row",
    ".bus-overview-card",
    ".it-tool-card",
    ".contact-spec-card",
    ".exit-option-card",
    ".tt-top-bar",
    ".dir-top-bar",
    ".lib-slim-bar",
    ".cal-board",
    ".cal-details-panel",
    ".lib-master-pane",
    ".lib-detail-pane",
    ".calc-pane",
    ".set-cat-pane",
    ".set-detail-pane",
    ".zsa-update-banner",
    ".zsa-qr-card",
    ".tv-idle-panel",
    ".tv-idle-bell-card"
  ].join(", ");

  const SPILL_RADIUS_PX = 420;
  const MAX_SPILL_SURFACES = 12;

  let enabled = false;
  let lightFieldEl = null;
  let rafId = null;
  let lastTs = 0;

  let vw = window.innerWidth || 1280;
  let vh = window.innerHeight || 720;

  // smoothed light position in viewport px
  let curX = vw * 0.5;
  let curY = vh * 0.24;
  let targetX = curX;
  let targetY = curY;

  let ambientPhase = 0;
  let hasDirectInput = false;
  let lastInputAt = 0;
  let gyroActive = false;

  // cached surface rects to avoid layout thrashing during pointermove
  let surfaceCache = [];
  let cacheDirty = true;
  let litSet = new Set();
  let spillEnabled = true;
  let slowStreak = 0;
  let listenersBound = false;

  function isBlockedByModes() {
    const b = document.body;
    if (!b) return true;
    return (
      b.classList.contains("zsa-reduced-motion") ||
      b.classList.contains("zsa-simplified-mode") ||
      b.classList.contains("wcag-high-contrast") ||
      b.classList.contains("state-sleep") ||
      b.classList.contains("state-shutdown") ||
      document.hidden
    );
  }

  function isActiveNow() {
    return enabled && !isBlockedByModes();
  }

  function ensureLightFieldDom() {
    if (lightFieldEl && lightFieldEl.isConnected) return lightFieldEl;
    lightFieldEl = document.getElementById("zsa-rt-lightfield");
    if (!lightFieldEl) {
      lightFieldEl = document.createElement("div");
      lightFieldEl.id = "zsa-rt-lightfield";
      lightFieldEl.setAttribute("aria-hidden", "true");
      document.body.prepend(lightFieldEl);
    }
    return lightFieldEl;
  }

  function clearLitSurfaces() {
    litSet.forEach((el) => {
      if (el && el.isConnected) {
        el.style.setProperty("--rt-int", "0");
      }
    });
    litSet.clear();
  }

  function rebuildSurfaceCache() {
    cacheDirty = false;
    surfaceCache = [];
    if (!spillEnabled || !isActiveNow()) return;

    const nodes = document.querySelectorAll(RT_SURFACE_SELECTOR);
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const r = el.getBoundingClientRect();
      if (r.width < 16 || r.height < 16) continue;
      if (r.bottom < -40 || r.top > vh + 40 || r.right < -40 || r.left > vw + 40) continue;
      surfaceCache.push({
        el,
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        cx: r.left + r.width * 0.5,
        cy: r.top + r.height * 0.5
      });
    }
  }

  function applyGlobalLightVars(lx, ly) {
    const root = document.documentElement.style;
    const nx = Math.max(-1, Math.min(1, (lx / Math.max(1, vw)) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, (ly / Math.max(1, vh)) * 2 - 1));

    // shadow casts opposite to the light source
    const sx = (-nx * 14).toFixed(1);
    const sy = Math.max(3, 10 - ny * 9).toFixed(1);
    const bx = (nx * 1.4).toFixed(2);
    const by = (ny * 1.4 + 0.6).toFixed(2);

    const deg = Math.round(((Math.atan2(ny, nx) * 180) / Math.PI + 450) % 360);
    const bounceX = Math.round((1 - lx / Math.max(1, vw)) * 100);
    const bounceY = Math.round((1 - ly / Math.max(1, vh)) * 100);

    root.setProperty("--rt-gx", `${Math.round(lx)}px`);
    root.setProperty("--rt-gy", `${Math.round(ly)}px`);
    root.setProperty("--rt-angle", `${deg}deg`);
    root.setProperty("--rt-sx", `${sx}px`);
    root.setProperty("--rt-sy", `${sy}px`);
    root.setProperty("--rt-bx", `${bx}px`);
    root.setProperty("--rt-by", `${by}px`);
    root.setProperty("--rt-bounce-x", `${bounceX}%`);
    root.setProperty("--rt-bounce-y", `${bounceY}%`);
  }

  function updateLocalSurfaceSpill(lx, ly) {
    if (!spillEnabled) return;
    if (cacheDirty) rebuildSurfaceCache();

    const candidates = [];
    for (let i = 0; i < surfaceCache.length; i++) {
      const s = surfaceCache[i];
      if (!s.el.isConnected) continue;

      // distance from light to nearest point on element box
      const clampedX = Math.max(s.left, Math.min(lx, s.left + s.width));
      const clampedY = Math.max(s.top, Math.min(ly, s.top + s.height));
      const dist = Math.hypot(lx - clampedX, ly - clampedY);
      if (dist > SPILL_RADIUS_PX) continue;

      candidates.push({ s, dist });
    }

    candidates.sort((a, b) => a.dist - b.dist);
    const nextLit = new Set();
    const limit = Math.min(MAX_SPILL_SURFACES, candidates.length);

    for (let i = 0; i < limit; i++) {
      const { s, dist } = candidates[i];
      const el = s.el;
      nextLit.add(el);

      if (!el.classList.contains("zsa-rt-lit")) {
        el.classList.add("zsa-rt-lit");
      }

      const localX = lx - s.left;
      const localY = ly - s.top;
      const oppX = s.width - localX;
      const oppY = s.height - localY;

      // smooth inverse-square physical falloff
      const norm = 1 - dist / SPILL_RADIUS_PX;
      const intensity = Math.max(0, Math.min(1, norm * norm * 1.15));

      el.style.setProperty("--rt-ex", `${Math.round(localX)}px`);
      el.style.setProperty("--rt-ey", `${Math.round(localY)}px`);
      el.style.setProperty("--rt-ox", `${Math.round(oppX)}px`);
      el.style.setProperty("--rt-oy", `${Math.round(oppY)}px`);
      el.style.setProperty("--rt-int", intensity.toFixed(3));
    }

    litSet.forEach((el) => {
      if (!nextLit.has(el) && el && el.isConnected) {
        el.style.setProperty("--rt-int", "0");
      }
    });
    litSet = nextLit;
  }

  function aimAtElement(el) {
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    targetX = r.left + r.width * 0.5;
    targetY = r.top + r.height * 0.42;
    hasDirectInput = true;
    lastInputAt = performance.now();
    cacheDirty = true;
    wakeLoop();
  }

  function aimAtFocusedElement() {
    const focusEl =
      document.querySelector(".zsa-spatial-focused, .pad-focused") ||
      document.querySelector(".ps4-tile.active");
    if (focusEl) aimAtElement(focusEl);
  }

  function stepFrame(now) {
    rafId = null;
    if (!isActiveNow()) return;

    const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
    lastTs = now;

    // gentle cinematic orbital drift on mobile/tv when idle so reflections stay alive
    const idleFor = now - lastInputAt;
    const shouldDrift = !hasDirectInput || (idleFor > 2600 && !gyroActive);
    if (shouldDrift) {
      ambientPhase += dt * 0.55;
      targetX = vw * (0.5 + Math.sin(ambientPhase) * 0.34);
      targetY = vh * (0.28 + Math.cos(ambientPhase * 0.72) * 0.16);
    }

    const alpha = 1 - Math.exp(-11.5 * dt);
    curX += (targetX - curX) * alpha;
    curY += (targetY - curY) * alpha;

    const t0 = performance.now();
    applyGlobalLightVars(curX, curY);
    updateLocalSurfaceSpill(curX, curY);
    const costMs = performance.now() - t0;

    if (costMs > 9) {
      slowStreak++;
      if (slowStreak >= 10 && spillEnabled) {
        spillEnabled = false;
        clearLitSurfaces();
      }
    } else if (slowStreak > 0) {
      slowStreak--;
    }

    const settled = !shouldDrift && Math.hypot(targetX - curX, targetY - curY) < 0.35;
    if (!settled) {
      rafId = requestAnimationFrame(stepFrame);
    } else {
      lastTs = 0;
    }
  }

  function wakeLoop() {
    if (!isActiveNow()) return;
    if (rafId === null) {
      lastTs = 0;
      rafId = requestAnimationFrame(stepFrame);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function bindGlobalListeners() {
    if (listenersBound) return;
    listenersBound = true;

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!isActiveNow()) return;
        targetX = e.clientX;
        targetY = e.clientY;
        hasDirectInput = true;
        lastInputAt = performance.now();
        wakeLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (!isActiveNow()) return;
        targetX = e.clientX;
        targetY = e.clientY;
        hasDirectInput = true;
        lastInputAt = performance.now();
        cacheDirty = true;
        wakeLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      (e) => {
        if (!isActiveNow() || !e.touches || !e.touches[0]) return;
        targetX = e.touches[0].clientX;
        targetY = e.touches[0].clientY;
        hasDirectInput = true;
        lastInputAt = performance.now();
        wakeLoop();
      },
      { passive: true }
    );

    // physical tilt shifts reflections on phones/tablets when orientation events are available
    window.addEventListener(
      "deviceorientation",
      (e) => {
        if (!isActiveNow()) return;
        if (typeof e.gamma !== "number" || typeof e.beta !== "number") return;
        if (Math.abs(e.gamma) < 0.2 && Math.abs(e.beta) < 0.2) return;
        gyroActive = true;
        const gx = Math.max(-35, Math.min(35, e.gamma)) / 35;
        const gy = Math.max(-35, Math.min(35, e.beta - 42)) / 35;
        targetX = vw * (0.5 + gx * 0.44);
        targetY = vh * (0.34 + gy * 0.34);
        hasDirectInput = true;
        lastInputAt = performance.now();
        wakeLoop();
      },
      { passive: true }
    );

    // lock light to keyboard / gamepad / tv focus changes
    window.addEventListener(
      "keydown",
      (e) => {
        if (!isActiveNow()) return;
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d", "W", "A", "S", "D", "Tab"].includes(e.key)) {
          requestAnimationFrame(aimAtFocusedElement);
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "scroll",
      () => {
        if (!isActiveNow()) return;
        cacheDirty = true;
        wakeLoop();
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      "resize",
      () => {
        vw = window.innerWidth || 1280;
        vh = window.innerHeight || 720;
        cacheDirty = true;
        if (isActiveNow()) wakeLoop();
      },
      { passive: true }
    );

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (isActiveNow()) {
        cacheDirty = true;
        wakeLoop();
      }
    });

    const mo = new MutationObserver(() => {
      cacheDirty = true;
      if (isActiveNow()) wakeLoop();
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    const active = isActiveNow();
    document.body.classList.toggle("zsa-raytracing", active);
    if (active) {
      ensureLightFieldDom();
      bindGlobalListeners();
      cacheDirty = true;
      wakeLoop();
    } else {
      stopLoop();
      clearLitSurfaces();
    }
  }

  window.ZSA_RAYTRACING = {
    setEnabled,
    isEnabled: () => enabled,
    invalidate: () => {
      cacheDirty = true;
      if (isActiveNow()) wakeLoop();
    },
    pulseAt: (x, y) => {
      if (!isActiveNow()) return;
      targetX = x;
      targetY = y;
      hasDirectInput = true;
      lastInputAt = performance.now();
      cacheDirty = true;
      wakeLoop();
    }
  };

  function bootRayTracing() {
    ensureLightFieldDom();
    const mgr = window.ZSA_SETTINGS_MANAGER;
    if (mgr && typeof mgr.get === "function") {
      const s = mgr.get();
      const rtOn = s.rayTracingEnabled !== false && !s.reducedMotion && !s.simplifiedMode && !s.highContrast;
      setEnabled(rtOn);
    } else {
      setEnabled(true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootRayTracing);
  } else {
    bootRayTracing();
  }
})();
