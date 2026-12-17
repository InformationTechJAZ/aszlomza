(function () {
  "use strict";

  const SALT_HEX = "bca88108c76d368d245a410dcc7f654b";
  const ITERATIONS = 250000;
  const TARGET_HEX = "08dba93be1008093f2480b7888a7cadf45256e0de2fb40a0efd839d2eb060299";
  const COOKIE_MAX_AGE = 31536000;
  const FAIL_DELAY_MS = 750;
  const ASSET_VER = "1.24.0";

  const APP_SCRIPTS = [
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
    "raytracing-craft.js"
  ];

  let unlocked = false;
  let busy = false;
  let appBootStarted = false;
  const unlockCallbacks = [];

  function parseCookies() {
    const map = {};
    try {
      const raw = document.cookie || "";
      raw.split(";").forEach((part) => {
        const idx = part.indexOf("=");
        if (idx === -1) return;
        const k = decodeURIComponent(part.slice(0, idx).trim());
        const v = decodeURIComponent(part.slice(idx + 1).trim());
        map[k] = v;
      });
    } catch (_) {}
    return map;
  }

  function isTruthyFlag(val) {
    const s = String(val || "").trim().toLowerCase();
    return s === "1" || s === "true" || s === "yes" || s === "on";
  }

  function hasBothRoleWords(val) {
    const s = String(val || "").toLowerCase();
    return s.includes("admin") && s.includes("owner");
  }

  function hasStoredAdminOwner() {
    try {
      const lsAdmin = localStorage.getItem("zsa_is_admin") ?? localStorage.getItem("admin");
      const lsOwner = localStorage.getItem("zsa_is_owner") ?? localStorage.getItem("owner");
      const lsRole = localStorage.getItem("zsa_access_role") || localStorage.getItem("role") || "";
      if ((isTruthyFlag(lsAdmin) && isTruthyFlag(lsOwner)) || hasBothRoleWords(lsRole)) {
        return true;
      }
    } catch (_) {}

    const cookies = parseCookies();
    const ckAdmin = cookies.zsa_admin ?? cookies.admin;
    const ckOwner = cookies.zsa_owner ?? cookies.owner;
    const ckRole = cookies.zsa_role || cookies.role || "";
    if ((isTruthyFlag(ckAdmin) && isTruthyFlag(ckOwner)) || hasBothRoleWords(ckRole)) {
      return true;
    }
    return false;
  }

  function persistAdminOwner(proofHex) {
    try {
      localStorage.setItem("zsa_is_admin", "true");
      localStorage.setItem("zsa_is_owner", "true");
      localStorage.setItem("zsa_access_role", "admin,owner");
      if (proofHex) localStorage.setItem("zsa_access_proof", proofHex.slice(0, 32));
    } catch (_) {}

    try {
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      const paths = ["/"];
      if (window.location.pathname.indexOf("/aszlomza") === 0) {
        paths.push("/aszlomza");
      }
      paths.forEach((p) => {
        const attrs = "; path=" + p + "; max-age=" + COOKIE_MAX_AGE + "; SameSite=Lax" + secure;
        document.cookie = "zsa_admin=1" + attrs;
        document.cookie = "zsa_owner=1" + attrs;
        document.cookie = "zsa_role=admin_owner" + attrs;
      });
    } catch (_) {}
  }

  function clearStoredAdminOwner() {
    try {
      localStorage.removeItem("zsa_is_admin");
      localStorage.removeItem("zsa_is_owner");
      localStorage.removeItem("zsa_access_role");
      localStorage.removeItem("zsa_access_proof");
    } catch (_) {}
    try {
      ["/", "/aszlomza"].forEach((p) => {
        const exp = "; path=" + p + "; max-age=0; SameSite=Lax";
        document.cookie = "zsa_admin=" + exp;
        document.cookie = "zsa_owner=" + exp;
        document.cookie = "zsa_role=" + exp;
      });
    } catch (_) {}
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function bytesToHex(bytes) {
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, "0");
    }
    return out;
  }

  function constantTimeEqualHex(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  // pure-js fallback for non-https file:// testing where crypto.subtle is unavailable
  const SHA_K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function sha256Bytes(msg) {
    const len = msg.length;
    const padLen = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(padLen);
    buf.set(msg, 0);
    buf[len] = 0x80;
    const view = new DataView(buf.buffer);
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    view.setUint32(padLen - 8, bitLenHi, false);
    view.setUint32(padLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15];
        const y = w[i - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    ov.setUint32(0, h0, false); ov.setUint32(4, h1, false); ov.setUint32(8, h2, false); ov.setUint32(12, h3, false);
    ov.setUint32(16, h4, false); ov.setUint32(20, h5, false); ov.setUint32(24, h6, false); ov.setUint32(28, h7, false);
    return out;
  }

  function hmacSha256Bytes(keyBytes, dataBytes) {
    const k = keyBytes.length > 64 ? sha256Bytes(keyBytes) : keyBytes;
    const ipad = new Uint8Array(64 + dataBytes.length);
    const opad = new Uint8Array(64 + 32);
    for (let i = 0; i < 64; i++) {
      const kb = i < k.length ? k[i] : 0;
      ipad[i] = kb ^ 0x36;
      opad[i] = kb ^ 0x5c;
    }
    ipad.set(dataBytes, 64);
    opad.set(sha256Bytes(ipad), 64);
    return sha256Bytes(opad);
  }

  async function pbkdf2FallbackHex(password, saltBytes, iterations) {
    const enc = new TextEncoder().encode(password);
    const block1 = new Uint8Array(saltBytes.length + 4);
    block1.set(saltBytes, 0);
    block1[saltBytes.length + 3] = 1;
    let u = hmacSha256Bytes(enc, block1);
    const t = new Uint8Array(u);
    for (let i = 1; i < iterations; i++) {
      u = hmacSha256Bytes(enc, u);
      for (let j = 0; j < 32; j++) t[j] ^= u[j];
      if (i % 4000 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    return bytesToHex(t);
  }

  async function derivePasswordHex(password) {
    const saltBytes = hexToBytes(SALT_HEX);
    if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.importKey === "function") {
      const keyMat = await window.crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
      );
      const bits = await window.crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: saltBytes, iterations: ITERATIONS, hash: "SHA-256" },
        keyMat,
        256
      );
      return bytesToHex(new Uint8Array(bits));
    }
    return pbkdf2FallbackHex(password, saltBytes, ITERATIONS);
  }

  function loadScriptSequentially(index) {
    if (index >= APP_SCRIPTS.length) {
      try {
        const startAppId = new URLSearchParams(window.location.search).get("app");
        if (startAppId) {
          setTimeout(() => {
            if (typeof window.openZsaAppById === "function") {
              window.openZsaAppById(startAppId);
            }
          }, 450);
        }
      } catch (_) {}
      return;
    }
    const src = APP_SCRIPTS[index] + "?v=" + ASSET_VER;
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => loadScriptSequentially(index + 1);
    s.onerror = () => loadScriptSequentially(index + 1);
    document.body.appendChild(s);
  }

  function bootUnlockedApp() {
    if (appBootStarted) return;
    appBootStarted = true;

    const gate = document.getElementById("zsa-access-gate");
    const passInput = document.getElementById("zsa-gate-pass");
    if (passInput) {
      try { passInput.blur(); } catch (_) {}
    }
    document.documentElement.classList.remove("zsa-access-locked");
    if (document.body) {
      document.body.classList.remove("zsa-access-locked", "mobile-kbd-open");
    }
    if (gate) {
      gate.classList.add("is-unlocked");
      gate.setAttribute("aria-hidden", "true");
      gate.style.display = "none";
    }

    const list = unlockCallbacks.splice(0, unlockCallbacks.length);
    list.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
    try {
      window.dispatchEvent(new CustomEvent("zsa-access-unlocked"));
    } catch (_) {}

    loadScriptSequentially(0);
  }

  async function verifyPassword(rawInput) {
    const clean = String(rawInput || "").trim();
    if (!clean) return false;
    const derived = await derivePasswordHex(clean);
    if (constantTimeEqualHex(derived, TARGET_HEX)) {
      persistAdminOwner(derived);
      unlocked = true;
      bootUnlockedApp();
      return true;
    }
    return false;
  }

  function initGateUi() {
    if (hasStoredAdminOwner()) {
      persistAdminOwner("");
      unlocked = true;
      bootUnlockedApp();
      return;
    }

    document.documentElement.classList.add("zsa-access-locked");
    document.body?.classList.add("zsa-access-locked");
    const gate = document.getElementById("zsa-access-gate");
    if (gate) {
      gate.classList.remove("is-unlocked");
      gate.style.display = "flex";
      gate.setAttribute("aria-hidden", "false");
    }

    const form = document.getElementById("zsa-gate-form");
    const input = document.getElementById("zsa-gate-pass");
    const submitBtn = document.getElementById("zsa-gate-submit");
    const toggleBtn = document.getElementById("zsa-gate-toggle");
    const errorEl = document.getElementById("zsa-gate-error");

    if (toggleBtn && input) {
      toggleBtn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        toggleBtn.textContent = show ? "Ukryj" : "Pokaż";
        input.focus();
      });
    }

    if (form && input) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy || unlocked) return;
        const val = input.value;
        if (!val.trim()) {
          if (errorEl) errorEl.textContent = "Wpisz hasło dostępu.";
          input.focus();
          return;
        }

        busy = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sprawdzanie...";
        }
        if (errorEl) errorEl.textContent = "";

        try {
          const ok = await verifyPassword(val);
          if (ok) {
            input.value = "";
            return;
          }
          await new Promise((r) => setTimeout(r, FAIL_DELAY_MS));
          if (errorEl) errorEl.textContent = "Nieprawidłowe hasło.";
          input.value = "";
          input.focus();
        } catch (_) {
          if (errorEl) errorEl.textContent = "Błąd weryfikacji hasła.";
        } finally {
          busy = false;
          if (submitBtn && !unlocked) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Odblokuj";
          }
        }
      });

      setTimeout(() => {
        if (!unlocked) {
          try { input.focus(); } catch (_) {}
        }
      }, 80);
    }
  }

  unlocked = hasStoredAdminOwner();

  window.ZSA_ACCESS_GATE = {
    isUnlocked: () => unlocked,
    onUnlock(cb) {
      if (typeof cb !== "function") return;
      if (unlocked) {
        try { cb(); } catch (_) {}
      } else {
        unlockCallbacks.push(cb);
      }
    },
    verify: verifyPassword,
    lock() {
      clearStoredAdminOwner();
      unlocked = false;
      window.location.reload();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGateUi);
  } else {
    initGateUi();
  }
})();
