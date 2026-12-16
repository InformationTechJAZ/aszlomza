/* ============================================================================
   ZSAGames — Ultra-lekkie tło 3D budynku szkoły (.glb -> max 14k linii, 1 draw call)
   - Asynchroniczne przetwarzanie siatki porcjami (zero zacięcia strony po załadowaniu .glb)
   - Zero stringów i zero THREE.EdgesGeometry (52-bitowy hash liczbowy + Float32Array)
   - Zachowuje najdłuższe krawędzie architektoniczne (ściany, dach, okna) w limicie maxSegments
   - Wymusza dedykowane GPU (high-performance) + strażnik FPS (auto-ochrona przed lagami)
   ============================================================================ */
(() => {
  "use strict";

  const SCHOOL_3D_CONFIG = {
    modelUrl: "szkola.glb",
    fallbackModelUrls: ["school.glb", "assets/szkola.glb", "assets/school.glb"],

    // === WYGLĄD SIATKI WIREFRAME ===
    wireframeColor: 0xc2d4ec,
    fogColor: 0x142442,
    fogDensity: 0.048,

    // === LIMITY OPTYMALIZACJI GEOMETRII ===
    creaseAngleDeg: 18,          // Usuwa przekątne płaskich ścian (zostają krawędzie budynku)
    maxSegmentsGpu: 14000,       // Twardy limit linii na GPU (14k linii = ~0.1 ms na klatkę)
    maxSegmentsSoftware: 5000,   // Limit, gdyby przeglądarka miała wyłączoną akcelerację GPU
    maxCanvasWidth: 1440,        // Cap szerokości bufora WebGL (4x mniej pikseli na 1440p/4K)

    // === POZYCJA, OBRÓT (W STOPNIACH) I SKALA ===
    modelScale: 1.7,
    modelOffsetX: 0.5,
    modelOffsetY: 0,
    modelOffsetZ: -0.5,
    rotationXDeg: 0,
    rotationYDeg: -55,
    rotationZDeg: 0,

    // === KAMERA I PARALAKSA ===
    cameraFov: 35,
    cameraDistance: 8.4,
    cameraHeight: 0.25,
    lookAtY: 0.05,
    panStrength: 3.1,
    yawStrength: 0.11,
    smoothness: 2.8,
    idleBreathStrength: 0.22,

    // === LIMIT FPS ===
    maxPixelRatio: 1.4,         // Cap gęstości pikseli (np. 4K/Retina = 2x2 = 4x więcej pikseli niż 1080p)
    activeFpsCap: 60,            // Płynny ruch podczas przewijania kafelków
    idleFpsCap: 24,              // Spokojne, bardzo lekkie tło w spoczynku
    reducedMotionFpsCap: 30
  };

  const DEG2RAD = Math.PI / 180;

  /* ================= 1. TEST WEBGL I DETEKCJA RENDERERA ================= */
  function detectWebGLSupport() {
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2", { powerPreference: "high-performance" }) ||
        testCanvas.getContext("webgl2") ||
        testCanvas.getContext("webgl", { powerPreference: "high-performance" }) ||
        testCanvas.getContext("webgl") ||
        testCanvas.getContext("experimental-webgl");
      if (!gl) return { supported: false, software: false, rendererName: "Brak WebGL" };

      let rendererName = "WebGL";
      let isSoftware = false;
      try {
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg) {
          rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "WebGL");
          if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rendererName)) {
            isSoftware = true;
          }
        }
      } catch (_) {}
      try {
        const loseExt = gl.getExtension("WEBGL_lose_context");
        if (loseExt) loseExt.loseContext();
      } catch (_) {}

      return { supported: true, software: isSoftware, rendererName };
    } catch (_) {
      return { supported: false, software: false, rendererName: "Błąd WebGL" };
    }
  }

  let webglCheck = detectWebGLSupport();
  let isWebGLSupported = webglCheck.supported;

  let userEnabled3D = true;
  let isModelReady = false;
  let isInitializing = false;
  let loadFailed = false;
  let failureCode = isWebGLSupported ? "" : "NO_WEBGL";
  let failureDetail = isWebGLSupported ? "" : "Brak kontekstu WebGL (sprawdź akcelerację sprzętową w przeglądarce lub sterownik GPU).";
  let isPausedBySleep = false;
  let isPausedBySubmenu = false;
  let rafId = null;
  let lastFrameTime = 0;
  let lastRenderTime = 0;

  // Strażnik wydajności (gdyby klatki WebGL trwały zbyt długo, obniża koszt w locie)
  let slowFrameStreak = 0;
  let adaptiveScaleMult = webglCheck.software ? 0.58 : 1.0;
  let adaptiveFpsCap = webglCheck.software ? 24 : SCHOOL_3D_CONFIG.activeFpsCap;
  let statsSummary = null;

  let targetNormX = 0;
  let currentNormX = 0;
  let idleTimeSec = 0;

  let renderer = null;
  let scene = null;
  let camera = null;
  let buildingGroup = null;
  let sharedLineMat = null;
  let canvasEl = null;

  /* ================= 2. SPRZĄTANIE ZASOBÓW GLB ================= */
  const TEXTURE_SLOTS = [
    "map", "normalMap", "roughnessMap", "metalnessMap",
    "emissiveMap", "aoMap", "alphaMap", "bumpMap", "lightMap"
  ];

  function disposeMaterial(mat) {
    if (!mat) return;
    for (let i = 0; i < TEXTURE_SLOTS.length; i++) {
      const tex = mat[TEXTURE_SLOTS[i]];
      if (tex && typeof tex.dispose === "function") tex.dispose();
    }
    if (typeof mat.dispose === "function") mat.dispose();
  }

  function disposeObjectTree(root) {
    if (!root) return;
    root.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === "function") {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
        else disposeMaterial(obj.material);
      }
    });
  }

  const yieldToMain = () => new Promise((resolve) => setTimeout(resolve, 0));

  /* ================= 3. ASYNCHRONICZNY EKSTRAKTOR KRAWĘDZI (ZERO FREEZE) ================= */
  function packVert26(x, y, z) {
    let qx = Math.round((x + 3.2) * (511 / 6.4));
    let qy = Math.round((y + 3.2) * (255 / 6.4));
    let qz = Math.round((z + 3.2) * (511 / 6.4));
    if (qx < 0) qx = 0; else if (qx > 511) qx = 511;
    if (qy < 0) qy = 0; else if (qy > 255) qy = 255;
    if (qz < 0) qz = 0; else if (qz > 511) qz = 511;
    return (qx << 17) | (qy << 9) | qz;
  }

  async function buildOptimizedWireframeAsync(THREE, rootModel) {
    rootModel.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(rootModel);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const baseNormScale = 5.4 / maxDim;
    const cx = center.x, cy = center.y, cz = center.z;

    const meshEntries = [];
    let totalTris = 0;

    rootModel.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      const pos = obj.geometry.getAttribute("position");
      if (!pos || pos.count < 3) return;
      const idx = obj.geometry.index;
      const vertCount = idx ? idx.count : pos.count;
      const tris = Math.floor(vertCount / 3);
      if (tris <= 0) return;
      meshEntries.push({
        posArr: pos.array,
        posItemSize: pos.itemSize || 3,
        idxArr: idx ? idx.array : null,
        tris,
        mat: obj.matrixWorld.elements.slice()
      });
      totalTris += tris;
    });

    if (totalTris === 0) {
      disposeObjectTree(rootModel);
      return null;
    }

    // Automatyczny próg minimalnej długości krawędzi — odrzuca subpikselowy szum z gęstych modeli
    const minEdgeLen = totalTris > 150000 ? 0.032 : (totalTris > 40000 ? 0.020 : 0.008);
    const minEdgeLenSq = minEdgeLen * minEdgeLen;
    const cosThreshold = Math.cos(SCHOOL_3D_CONFIG.creaseAngleDeg * DEG2RAD);
    const maxSegments = webglCheck.software
      ? SCHOOL_3D_CONFIG.maxSegmentsSoftware
      : SCHOOL_3D_CONFIG.maxSegmentsGpu;

    // Dynamiczne tablice binarne dla krawędzi (zero alokacji małych obiektów/stringów w Mapie!)
    let poolCap = Math.min(262144, Math.max(8192, Math.floor(totalTris * 1.1)));
    let edgeCount = 0;
    let edgeFlags = new Uint8Array(poolCap);      // 0 = odrzucona (płaska), 1 = brzegowa, 2 = ostra krawędź
    let edgeNormals = new Float32Array(poolCap * 3);
    let edgeCoords = new Float32Array(poolCap * 6);
    let edgeLenSq = new Float32Array(poolCap);
    const edgeMap = new Map();

    function growEdgePool() {
      const nextCap = Math.floor(poolCap * 1.6);
      const nf = new Uint8Array(nextCap);
      nf.set(edgeFlags);
      edgeFlags = nf;

      const nn = new Float32Array(nextCap * 3);
      nn.set(edgeNormals);
      edgeNormals = nn;

      const nc = new Float32Array(nextCap * 6);
      nc.set(edgeCoords);
      edgeCoords = nc;

      const nl = new Float32Array(nextCap);
      nl.set(edgeLenSq);
      edgeLenSq = nl;

      poolCap = nextCap;
    }

    function addOrCheckEdge(va, vb, x1, y1, z1, x2, y2, z2, nx, ny, nz) {
      if (va === vb) return;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const lsq = dx * dx + dy * dy + dz * dz;
      if (lsq < minEdgeLenSq) return;

      const lo = va < vb ? va : vb;
      const hi = va < vb ? vb : va;
      const key = lo * 67108864 + hi;

      const existing = edgeMap.get(key);
      if (existing === undefined) {
        if (edgeCount >= poolCap) growEdgePool();
        const id = edgeCount++;
        edgeMap.set(key, id);
        edgeFlags[id] = 1;
        const nOff = id * 3;
        edgeNormals[nOff] = nx;
        edgeNormals[nOff + 1] = ny;
        edgeNormals[nOff + 2] = nz;
        const cOff = id * 6;
        edgeCoords[cOff] = x1;
        edgeCoords[cOff + 1] = y1;
        edgeCoords[cOff + 2] = z1;
        edgeCoords[cOff + 3] = x2;
        edgeCoords[cOff + 4] = y2;
        edgeCoords[cOff + 5] = z2;
        edgeLenSq[id] = lsq;
      } else if (edgeFlags[existing] === 1) {
        const nOff = existing * 3;
        const dot = Math.abs(
          edgeNormals[nOff] * nx +
          edgeNormals[nOff + 1] * ny +
          edgeNormals[nOff + 2] * nz
        );
        edgeFlags[existing] = dot > cosThreshold ? 0 : 2;
      }
    }

    let processedTris = 0;
    const CHUNK_TRIS = 6000;

    for (let m = 0; m < meshEntries.length; m++) {
      const { posArr, posItemSize, idxArr, tris, mat } = meshEntries[m];
      const e0 = mat[0], e1 = mat[1], e2 = mat[2];
      const e4 = mat[4], e5 = mat[5], e6 = mat[6];
      const e8 = mat[8], e9 = mat[9], e10 = mat[10];
      const e12 = mat[12], e13 = mat[13], e14 = mat[14];

      for (let t = 0; t < tris; t++) {
        const base = t * 3;
        const i0 = (idxArr ? idxArr[base] : base) * posItemSize;
        const i1 = (idxArr ? idxArr[base + 1] : base + 1) * posItemSize;
        const i2 = (idxArr ? idxArr[base + 2] : base + 2) * posItemSize;

        const ax = posArr[i0], ay = posArr[i0 + 1], az = posArr[i0 + 2];
        const bx = posArr[i1], by = posArr[i1 + 1], bz = posArr[i1 + 2];
        const gx = posArr[i2], gy = posArr[i2 + 1], gz = posArr[i2 + 2];

        const x0 = (e0 * ax + e4 * ay + e8 * az + e12 - cx) * baseNormScale;
        const y0 = (e1 * ax + e5 * ay + e9 * az + e13 - cy) * baseNormScale;
        const z0 = (e2 * ax + e6 * ay + e10 * az + e14 - cz) * baseNormScale;

        const x1 = (e0 * bx + e4 * by + e8 * bz + e12 - cx) * baseNormScale;
        const y1 = (e1 * bx + e5 * by + e9 * bz + e13 - cy) * baseNormScale;
        const z1 = (e2 * bx + e6 * by + e10 * bz + e14 - cz) * baseNormScale;

        const x2 = (e0 * gx + e4 * gy + e8 * gz + e12 - cx) * baseNormScale;
        const y2 = (e1 * gx + e5 * gy + e9 * gz + e13 - cy) * baseNormScale;
        const z2 = (e2 * gx + e6 * gy + e10 * gz + e14 - cz) * baseNormScale;

        const ux = x1 - x0, uy = y1 - y0, uz = z1 - z0;
        const vx = x2 - x0, vy = y2 - y0, vz = z2 - z0;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz);
        if (nLen > 1e-7) {
          const inv = 1 / nLen;
          nx *= inv; ny *= inv; nz *= inv;

          const v0 = packVert26(x0, y0, z0);
          const v1 = packVert26(x1, y1, z1);
          const v2 = packVert26(x2, y2, z2);

          addOrCheckEdge(v0, v1, x0, y0, z0, x1, y1, z1, nx, ny, nz);
          addOrCheckEdge(v1, v2, x1, y1, z1, x2, y2, z2, nx, ny, nz);
          addOrCheckEdge(v2, v0, x2, y2, z2, x0, y0, z0, nx, ny, nz);
        }

        processedTris++;
        if (processedTris % CHUNK_TRIS === 0) {
          await yieldToMain();
        }
      }
    }

    // Natychmiastowe zwolnienie oryginalnych zasobów GLB z RAM i VRAM
    disposeObjectTree(rootModel);
    edgeMap.clear();

    // Zbierz indeksy zachowanych krawędzi
    let keptCount = 0;
    for (let i = 0; i < edgeCount; i++) {
      if (edgeFlags[i] !== 0) keptCount++;
    }

    if (keptCount === 0) return null;

    let selectedIndices = new Uint32Array(keptCount);
    let wIdx = 0;
    for (let i = 0; i < edgeCount; i++) {
      if (edgeFlags[i] !== 0) selectedIndices[wIdx++] = i;
    }

    // Jeśli krawędzi jest więcej niż twardy limit, zostawiamy NAJDŁUŻSZE krawędzie architektoniczne
    let finalCount = keptCount;
    if (keptCount > maxSegments) {
      await yieldToMain();
      selectedIndices.sort((a, b) => edgeLenSq[b] - edgeLenSq[a]);
      finalCount = maxSegments;
    }

    const finalPositions = new Float32Array(finalCount * 6);
    for (let i = 0; i < finalCount; i++) {
      const srcOff = selectedIndices[i] * 6;
      const dstOff = i * 6;
      finalPositions[dstOff] = edgeCoords[srcOff];
      finalPositions[dstOff + 1] = edgeCoords[srcOff + 1];
      finalPositions[dstOff + 2] = edgeCoords[srcOff + 2];
      finalPositions[dstOff + 3] = edgeCoords[srcOff + 3];
      finalPositions[dstOff + 4] = edgeCoords[srcOff + 4];
      finalPositions[dstOff + 5] = edgeCoords[srcOff + 5];
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(finalPositions, 3));

    sharedLineMat = new THREE.LineBasicMaterial({
      color: SCHOOL_3D_CONFIG.wireframeColor,
      transparent: false,
      depthTest: true,
      depthWrite: true,
      fog: true
    });

    const lineSegments = new THREE.LineSegments(lineGeo, sharedLineMat);
    lineSegments.frustumCulled = false;
    lineSegments.matrixAutoUpdate = false;
    lineSegments.updateMatrix();

    statsSummary = {
      meshes: meshEntries.length,
      originalTris: totalTris,
      extractedEdges: keptCount,
      renderedSegments: finalCount,
      gpu: webglCheck.rendererName,
      softwareWebGL: webglCheck.software
    };
    console.info(
      `[Szkola 3D] GPU: ${webglCheck.rendererName} | ${meshEntries.length} meshy, ${totalTris.toLocaleString("pl-PL")} trójkątów -> ${finalCount.toLocaleString("pl-PL")} linii (1 draw call)`
    );

    return lineSegments;
  }

  function applyTransformConfig() {
    if (!buildingGroup) return;
    buildingGroup.position.set(
      SCHOOL_3D_CONFIG.modelOffsetX,
      SCHOOL_3D_CONFIG.modelOffsetY,
      SCHOOL_3D_CONFIG.modelOffsetZ
    );
    buildingGroup.rotation.set(
      SCHOOL_3D_CONFIG.rotationXDeg * DEG2RAD,
      SCHOOL_3D_CONFIG.rotationYDeg * DEG2RAD,
      SCHOOL_3D_CONFIG.rotationZDeg * DEG2RAD
    );
    buildingGroup.scale.setScalar(SCHOOL_3D_CONFIG.modelScale);

    if (camera) {
      camera.fov = SCHOOL_3D_CONFIG.cameraFov;
      camera.updateProjectionMatrix();
    }
    if (scene && scene.fog) {
      scene.fog.density = SCHOOL_3D_CONFIG.fogDensity;
    }
  }

  /* ================= 4. PĘTLA RENDEROWANIA Z AUTO-STRAŻNIKIEM FPS ================= */
  let readyResolvers = [];
  function notifyReadyWaiters() {
    if (readyResolvers.length === 0) return;
    const list = readyResolvers.slice();
    readyResolvers = [];
    list.forEach((fn) => { try { fn(); } catch (_) {} });
  }

  function shouldRenderNow() {
    if (!userEnabled3D || !isModelReady || !renderer || !scene || !camera) return false;
    if (document.hidden) return false;
    if (document.body.classList.contains("zsa-simplified-mode")) return false;
    if (document.body.classList.contains("state-shutdown")) return false;
    if (document.body.classList.contains("state-intro")) return false;
    if (isPausedBySleep || document.body.classList.contains("state-sleep")) return false;
    const inXmbSubmenu =
      document.body.classList.contains("settings-live-bg") ||
      document.body.classList.contains("submenu-xmb-theme");
    if ((isPausedBySubmenu || document.body.classList.contains("state-submenu")) && !inXmbSubmenu) return false;
    return true;
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function updateCameraPose(dtSec) {
    const damp = 1 - Math.exp(-SCHOOL_3D_CONFIG.smoothness * dtSec);
    currentNormX += (targetNormX - currentNormX) * damp;

    const breathX = Math.sin(idleTimeSec * 0.45) * SCHOOL_3D_CONFIG.idleBreathStrength;
    const breathY = Math.cos(idleTimeSec * 0.35) * (SCHOOL_3D_CONFIG.idleBreathStrength * 0.6);

    const panX = currentNormX * SCHOOL_3D_CONFIG.panStrength + breathX;
    const yawAngle = currentNormX * SCHOOL_3D_CONFIG.yawStrength;

    const dist = SCHOOL_3D_CONFIG.cameraDistance;
    camera.position.x = Math.sin(yawAngle) * dist + panX * 0.45;
    camera.position.z = Math.cos(yawAngle) * dist;
    camera.position.y = SCHOOL_3D_CONFIG.cameraHeight + breathY;
    camera.lookAt(panX * 0.25, SCHOOL_3D_CONFIG.lookAtY, 0);
  }

  function renderSingleFrame(now) {
    rafId = null;
    if (!shouldRenderNow()) return;

    const isScrollingMenu = Math.abs(targetNormX - currentNormX) > 0.0025;
    const reduced = document.body.classList.contains("zsa-reduced-motion");
    const targetFps = reduced
      ? SCHOOL_3D_CONFIG.reducedMotionFpsCap
      : (isScrollingMenu ? adaptiveFpsCap : Math.min(adaptiveFpsCap, SCHOOL_3D_CONFIG.idleFpsCap));
    const minIntervalMs = 1000 / Math.max(15, targetFps);

    if (lastRenderTime && now - lastRenderTime < minIntervalMs - 1) {
      rafId = requestAnimationFrame(renderSingleFrame);
      return;
    }

    const dtSec = lastFrameTime ? Math.min(0.06, (now - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = now;
    lastRenderTime = now;
    idleTimeSec += dtSec;

    updateCameraPose(dtSec);

    const t0 = performance.now();
    renderer.render(scene, camera);
    const renderMs = performance.now() - t0;

    if (renderMs > 12) {
      slowFrameStreak++;
      if (slowFrameStreak >= 8 && adaptiveScaleMult > 0.55) {
        adaptiveScaleMult = 0.55;
        adaptiveFpsCap = 24;
        slowFrameStreak = 0;
        handleResize();
      }
    } else if (slowFrameStreak > 0) {
      slowFrameStreak--;
    }

    rafId = requestAnimationFrame(renderSingleFrame);
  }

  function syncRenderLoop() {
    if (shouldRenderNow()) {
      if (rafId === null) {
        lastFrameTime = performance.now();
        lastRenderTime = 0;
        rafId = requestAnimationFrame(renderSingleFrame);
      }
    } else {
      stopLoop();
    }
  }

  function getTargetPixelRatio() {
    const w = Math.max(1, window.innerWidth);
    const widthCapScale = Math.min(1, SCHOOL_3D_CONFIG.maxCanvasWidth / w);
    const reduced = document.body.classList.contains("zsa-reduced-motion");
    const baseCap = (reduced ? 0.65 : SCHOOL_3D_CONFIG.maxPixelRatio) * adaptiveScaleMult * widthCapScale;
    return Math.max(0.45, Math.min(window.devicePixelRatio || 1, baseCap));
  }

  function handleResize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.setSize(w, h, false);

    if (shouldRenderNow()) {
      renderer.render(scene, camera);
    }
  }

  /* ================= 5. LENIWE ŁADOWANIE THREE.JS (MULTI-CDN) + MODELU .GLB ================= */
  async function loadThreeModulesWithFallback() {
    const cdnSets = [
      {
        name: "esm.sh@0.170",
        core: "https://esm.sh/three@0.170.0",
        gltf: "https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js",
        draco: "https://esm.sh/three@0.170.0/examples/jsm/loaders/DRACOLoader.js"
      },
      {
        name: "jsdelivr@0.170",
        core: "https://cdn.jsdelivr.net/npm/three@0.170.0/+esm",
        gltf: "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js/+esm",
        draco: "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/DRACOLoader.js/+esm"
      },
      {
        name: "esm.sh@0.169",
        core: "https://esm.sh/three@0.169.0",
        gltf: "https://esm.sh/three@0.169.0/examples/jsm/loaders/GLTFLoader.js",
        draco: "https://esm.sh/three@0.169.0/examples/jsm/loaders/DRACOLoader.js"
      }
    ];

    let lastErr = null;
    for (const cdn of cdnSets) {
      try {
        const [THREE, gltfMod, dracoMod] = await Promise.all([
          import(cdn.core),
          import(cdn.gltf),
          import(cdn.draco).catch(() => null)
        ]);
        if (THREE && gltfMod && gltfMod.GLTFLoader) {
          return {
            THREE,
            GLTFLoader: gltfMod.GLTFLoader,
            DRACOLoader: dracoMod ? dracoMod.DRACOLoader : null,
            cdnName: cdn.name
          };
        }
      } catch (err) {
        lastErr = err;
        console.warn(`[Szkola 3D] CDN ${cdn.name} niedostępny, próbuję kolejny:`, err?.message || err);
      }
    }
    throw lastErr || new Error("Nie udało się pobrać modułów Three.js z żadnego CDN.");
  }

  function loadGltfWithFallbackUrls(loader, urls) {
    return new Promise((resolve, reject) => {
      let idx = 0;
      let lastErr = null;
      const tryNext = () => {
        if (idx >= urls.length) {
          reject(lastErr || new Error("Nie znaleziono pliku modelu .glb"));
          return;
        }
        const url = urls[idx++];
        loader.load(
          url,
          (gltf) => resolve({ gltf, loadedUrl: url }),
          undefined,
          (err) => {
            lastErr = err;
            tryNext();
          }
        );
      };
      tryNext();
    });
  }

  function mark3DFailure(code, detail) {
    loadFailed = true;
    failureCode = code;
    failureDetail = detail;
    isInitializing = false;
    notifyReadyWaiters();
    if (typeof window.onOpenZsaSettings === "function" && document.body.classList.contains("settings-live-bg")) {
      try { window.onOpenZsaSettings(); } catch (_) {}
    }
  }

  let globalListenersBound = false;

  async function ensureInitialized() {
    if (isModelReady || isInitializing || loadFailed || !isWebGLSupported) {
      if (isModelReady || loadFailed || !isWebGLSupported) notifyReadyWaiters();
      return;
    }

    canvasEl = document.getElementById("school-3d-canvas");
    if (!canvasEl) {
      notifyReadyWaiters();
      return;
    }

    isInitializing = true;
    failureCode = "";
    failureDetail = "";

    if (window.ZSA_SETTINGS_MANAGER) {
      const th = window.ZSA_SETTINGS_MANAGER.getTheme();
      if (th && typeof th.wireframeColor === "number") SCHOOL_3D_CONFIG.wireframeColor = th.wireframeColor;
      if (th && typeof th.fogColor === "number") SCHOOL_3D_CONFIG.fogColor = th.fogColor;
    }

    let modules;
    try {
      modules = await loadThreeModulesWithFallback();
    } catch (err) {
      console.warn("[Szkola 3D] Błąd ładowania Three.js z CDN:", err);
      mark3DFailure(
        "THREE_CDN_ERROR",
        "Nie udało się pobrać biblioteki 3D (Three.js z internetu — sprawdź połączenie lub blokery sieci)."
      );
      return;
    }

    const { THREE, GLTFLoader, DRACOLoader } = modules;

    try {
      if (!renderer) {
        renderer = new THREE.WebGLRenderer({
          canvas: canvasEl,
          alpha: true,
          antialias: false,
          depth: true,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: "high-performance"
        });
      }
      renderer.setPixelRatio(getTargetPixelRatio());
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.toneMapping = THREE.NoToneMapping;

      scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(SCHOOL_3D_CONFIG.fogColor, SCHOOL_3D_CONFIG.fogDensity);

      camera = new THREE.PerspectiveCamera(
        SCHOOL_3D_CONFIG.cameraFov,
        window.innerWidth / Math.max(1, window.innerHeight),
        0.1,
        120
      );

      buildingGroup = new THREE.Group();
      scene.add(buildingGroup);
    } catch (err) {
      console.warn("[Szkola 3D] Błąd tworzenia WebGLRenderer:", err);
      mark3DFailure(
        "WEBGL_INIT_ERROR",
        "Nie udało się uruchomić kontekstu WebGL (sprawdź akcelerację sprzętową przeglądarki lub sterowniki GPU)."
      );
      return;
    }

    const loader = new GLTFLoader();
    let dracoLoader = null;
    if (DRACOLoader) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
      loader.setDRACOLoader(dracoLoader);
    }

    const modelCandidates = [
      SCHOOL_3D_CONFIG.modelUrl,
      ...(Array.isArray(SCHOOL_3D_CONFIG.fallbackModelUrls) ? SCHOOL_3D_CONFIG.fallbackModelUrls : [])
    ].filter((u, i, arr) => Boolean(u) && arr.indexOf(u) === i);

    try {
      const { gltf, loadedUrl } = await loadGltfWithFallbackUrls(loader, modelCandidates);
      const wireframeLines = await buildOptimizedWireframeAsync(THREE, gltf.scene);
      if (dracoLoader) dracoLoader.dispose();

      if (!wireframeLines) {
        mark3DFailure("MESH_EMPTY", `Plik modelu (${loadedUrl}) nie zawiera geometrii 3D.`);
        return;
      }

      buildingGroup.add(wireframeLines);
      applyTransformConfig();

      isModelReady = true;
      isInitializing = false;
      loadFailed = false;
      failureCode = "";
      failureDetail = "";
      currentNormX = targetNormX;

      if (window.ZSA_SETTINGS_MANAGER) {
        const st = window.ZSA_SETTINGS_MANAGER.get();
        const th = window.ZSA_SETTINGS_MANAGER.getTheme();
        userEnabled3D = Boolean(st.school3dEnabled);
        window.ZSA_SCHOOL_3D.applyTheme(th);
      }

      if (canvasEl) canvasEl.style.display = userEnabled3D ? "" : "none";
      document.body.classList.toggle("has-3d-school", userEnabled3D);
      canvasEl.classList.add("ready");

      updateCameraPose(0.016);
      renderer.render(scene, camera);

      if (!globalListenersBound) {
        globalListenersBound = true;
        canvasEl.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          stopLoop();
        });
        canvasEl.addEventListener("webglcontextrestored", () => {
          handleResize();
          syncRenderLoop();
        });
        document.addEventListener("visibilitychange", syncRenderLoop);
        window.addEventListener("resize", handleResize);
      }

      handleResize();
      syncRenderLoop();
      notifyReadyWaiters();
    } catch (err) {
      console.warn("[Szkola 3D] Nie udało się załadować modelu 3D:", err);
      if (dracoLoader) dracoLoader.dispose();
      mark3DFailure(
        "MODEL_NOT_FOUND",
        `Nie znaleziono lub nie udało się odczytać pliku modelu "${SCHOOL_3D_CONFIG.modelUrl}" (sprawdź czy plik szkola.glb znajduje się obok index.html lub w folderze assets/).`
      );
    }
  }

  /* ================= 6. PUBLICZNE API ================= */
  window.ZSA_SCHOOL_3D = {
    config: SCHOOL_3D_CONFIG,
    isSupported: () => isWebGLSupported && !loadFailed,
    isWebGLAvailable: () => isWebGLSupported,
    isActive: () => isModelReady && userEnabled3D,
    getFailureInfo: () => ({ failed: !isWebGLSupported || loadFailed, code: failureCode, detail: failureDetail }),
    getDiagnostics: () => ({ ...webglCheck, loadFailed, failureCode, failureDetail, stats: statsSummary, adaptiveScaleMult, adaptiveFpsCap }),

    retryLoad() {
      webglCheck = detectWebGLSupport();
      isWebGLSupported = webglCheck.supported;
      if (!isWebGLSupported) {
        failureCode = "NO_WEBGL";
        failureDetail = "Brak kontekstu WebGL (sprawdź akcelerację sprzętową w przeglądarce lub sterownik GPU).";
        return false;
      }
      loadFailed = false;
      failureCode = "";
      failureDetail = "";
      userEnabled3D = true;
      ensureInitialized();
      return true;
    },

    waitForReady(timeoutMs = 5500) {
      if (!userEnabled3D || !isWebGLSupported || isModelReady || loadFailed) {
        return Promise.resolve();
      }
      if (!isInitializing) ensureInitialized();
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        readyResolvers.push(finish);
        setTimeout(finish, timeoutMs);
      });
    },

    sync() {
      handleResize();
      syncRenderLoop();
    },

    setEnabled(enabled) {
      userEnabled3D = Boolean(enabled) && isWebGLSupported && !loadFailed;
      if (!canvasEl) canvasEl = document.getElementById("school-3d-canvas");

      if (canvasEl) {
        canvasEl.style.display = userEnabled3D ? "" : "none";
      }

      if (userEnabled3D && !isModelReady && !isInitializing) {
        ensureInitialized();
      }

      document.body.classList.toggle("has-3d-school", isModelReady && userEnabled3D);

      if (userEnabled3D) {
        if (!document.body.classList.contains("state-sleep")) {
          isPausedBySleep = false;
        }
        handleResize();
        syncRenderLoop();
      } else {
        stopLoop();
      }
    },

    applyTheme(theme) {
      if (!theme) return;
      if (typeof theme.wireframeColor === "number") {
        SCHOOL_3D_CONFIG.wireframeColor = theme.wireframeColor;
        if (sharedLineMat) sharedLineMat.color.setHex(theme.wireframeColor);
      }
      if (typeof theme.fogColor === "number") {
        SCHOOL_3D_CONFIG.fogColor = theme.fogColor;
        if (scene && scene.fog) scene.fog.color.setHex(theme.fogColor);
      }
      if (isModelReady && shouldRenderNow()) {
        renderer.render(scene, camera);
      }
    },

    setRibbonPosition(index, totalCount, navLevel) {
      const safeTotal = Math.max(2, Number(totalCount) || 2);
      const safeIdx = Math.max(0, Math.min(safeTotal - 1, Number(index) || 0));
      targetNormX = (safeIdx / (safeTotal - 1)) * 2 - 1;
      isPausedBySubmenu = navLevel === "SUBMENU";
      syncRenderLoop();
    },

    set(partial = {}) {
      Object.entries(partial).forEach(([k, v]) => {
        if (k in SCHOOL_3D_CONFIG) SCHOOL_3D_CONFIG[k] = v;
      });
      applyTransformConfig();
      if (sharedLineMat && typeof SCHOOL_3D_CONFIG.wireframeColor === "number") {
        sharedLineMat.color.setHex(SCHOOL_3D_CONFIG.wireframeColor);
      }
      if (scene && scene.fog && typeof SCHOOL_3D_CONFIG.fogColor === "number") {
        scene.fog.color.setHex(SCHOOL_3D_CONFIG.fogColor);
      }
      handleResize();
      if (shouldRenderNow()) {
        updateCameraPose(0.016);
        renderer.render(scene, camera);
      }
      return SCHOOL_3D_CONFIG;
    },

    printConfig() {
      console.log(JSON.stringify(SCHOOL_3D_CONFIG, null, 2));
    },

    pause() {
      isPausedBySleep = true;
      stopLoop();
    },

    resume() {
      isPausedBySleep = false;
      handleResize();
      syncRenderLoop();
    },

    resize() {
      handleResize();
    }
  };

  function bootSchool3D() {
    canvasEl = document.getElementById("school-3d-canvas");
    if (!canvasEl || !isWebGLSupported) {
      if (canvasEl) canvasEl.style.display = "none";
      notifyReadyWaiters();
      return;
    }

    if (window.ZSA_SETTINGS_MANAGER) {
      const st = window.ZSA_SETTINGS_MANAGER.get();
      userEnabled3D = Boolean(st.school3dEnabled) && !Boolean(st.simplifiedMode);
    }

    if (userEnabled3D) {
      ensureInitialized();
    } else {
      canvasEl.style.display = "none";
      notifyReadyWaiters();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSchool3D);
  } else {
    bootSchool3D();
  }
})();