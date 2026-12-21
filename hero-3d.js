import * as THREE from './assets/vendor/three/three.module.js';

/**
 * Architectural 3D Studio World (PeachWorlds-style) + Hero 3D Phone Mockup
 * Brand: Pato Creando (#101316 charcoal ground, #CFE65A lime light arches & accents).
 * - ZERO repeated phone mockups or duplicated project posters in the background.
 * - Background (#studio3dWorld) is a pure, calm 3D architectural production studio:
 *   rounded gallery arches, matte reflective floor, subtle perspective grid, and soft lime light accents
 *   whose camera smoothly travels with scroll and tilts with cursor parallax.
 * - Foreground real videos (Hero showreel, SILO, Mariana, Más trabajos, Club del Cóctel) live inside
 *   crisp, well-proportioned 9:16 phone mockups without visual clutter behind them.
 */
(function initStudioWorldAndHero3D() {
  const heroSection = document.getElementById('top');
  const stage = document.getElementById('heroDeviceStage');
  const fallbackPhone = document.getElementById('heroPhone');
  if (!heroSection || !stage || !fallbackPhone) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 767px), (hover: none) and (pointer: coarse)').matches;
  if (isMobile) return;

  const testCanvas = document.createElement('canvas');
  const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
  if (!gl) return;

  document.documentElement.classList.add('has-3d-world');

  // --- Geometry Helpers ---
  function createRoundedRectShape(width, height, radius) {
    const shape = new THREE.Shape();
    const x = -width / 2;
    const y = -height / 2;
    shape.moveTo(x + radius, y);
    shape.lineTo(x + width - radius, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + radius);
    shape.lineTo(x + width, y + height - radius);
    shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    shape.lineTo(x + radius, y + height);
    shape.quadraticCurveTo(x, y + height, x, y + height - radius);
    shape.lineTo(x, y + radius);
    shape.quadraticCurveTo(x, y, x + radius, y);
    return shape;
  }

  function createArchPortalShape(outerW, outerH, thickness, radius) {
    const outer = createRoundedRectShape(outerW, outerH, radius);
    const inner = createRoundedRectShape(
      outerW - thickness * 2,
      outerH - thickness * 2,
      Math.max(0.1, radius - thickness * 0.65)
    );
    outer.holes.push(inner);
    return outer;
  }

  function normalizeShapeUVs(geo, w, h) {
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + w / 2) / w;
      uvs[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }

  const texLoader = new THREE.TextureLoader();

  // =========================================================================
  // 1. PURE ARCHITECTURAL 3D STUDIO WORLD (No repeated mockups/posters)
  // =========================================================================
  const worldCanvas = document.createElement('canvas');
  worldCanvas.id = 'studio3dWorld';
  worldCanvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(worldCanvas, document.body.firstChild);

  const worldRenderer = new THREE.WebGLRenderer({
    canvas: worldCanvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  worldRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  worldRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  worldRenderer.toneMappingExposure = 1.08;

  const worldScene = new THREE.Scene();
  const groundHex = 0x0b0f12;
  worldScene.background = new THREE.Color(groundHex);
  worldScene.fog = new THREE.FogExp2(groundHex, 0.028);

  const worldCamera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 130);
  worldCamera.position.set(0, 1.7, 15);

  // Soft, atmospheric studio lighting
  worldScene.add(new THREE.AmbientLight(0xd8e2dc, 0.78));

  const worldKey = new THREE.DirectionalLight(0xf4f8ec, 1.35);
  worldKey.position.set(5, 11, 8);
  worldScene.add(worldKey);

  const worldRimLeft = new THREE.DirectionalLight(0xcfe65a, 1.45);
  worldRimLeft.position.set(-10, 4, 0);
  worldScene.add(worldRimLeft);

  const worldRimRight = new THREE.DirectionalLight(0xcfe65a, 1.25);
  worldRimRight.position.set(10, 3, -24);
  worldScene.add(worldRimRight);

  // Matte reflective dark floor + delicate perspective grid
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 180),
    new THREE.MeshStandardMaterial({ color: 0x0c1013, roughness: 0.56, metalness: 0.34 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -2.15, -35);
  worldScene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(120, 46, 0xcfe65a, 0x182024);
  gridHelper.position.set(0, -2.13, -35);
  if (Array.isArray(gridHelper.material)) {
    gridHelper.material.forEach((m, idx) => {
      m.transparent = true;
      m.opacity = idx === 0 ? 0.13 : 0.09;
    });
  } else {
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.1;
  }
  worldScene.add(gridHelper);

  // Architectural Studio Rib Arches along the corridor (Anima-inspired clean spatial depth)
  const archShape = createArchPortalShape(12.4, 8.2, 0.24, 1.8);
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  archGeo.center();

  const archMat = new THREE.MeshStandardMaterial({
    color: 0x141a1e,
    metalness: 0.45,
    roughness: 0.42,
  });
  const archEdgesGeo = new THREE.EdgesGeometry(archGeo, 26);
  const archLineMat = new THREE.LineBasicMaterial({
    color: 0xcfe65a,
    transparent: true,
    opacity: 0.22,
  });

  const archDepths = [-2, -13, -24, -35, -46, -57];
  const studioRings = [];

  archDepths.forEach((zPos, idx) => {
    const archGroup = new THREE.Group();
    archGroup.add(new THREE.Mesh(archGeo, archMat));
    archGroup.add(new THREE.LineSegments(archEdgesGeo, archLineMat));
    archGroup.position.set(0, 1.85, zPos);
    worldScene.add(archGroup);

    // Subtle suspended kinetic light ring on alternate arches
    if (idx % 2 === 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.75, 1.79, 64),
        new THREE.MeshBasicMaterial({
          color: 0xcfe65a,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
        })
      );
      ring.position.set(idx === 1 ? 4.4 : idx === 3 ? -4.4 : 0, 1.7, zPos + 2.5);
      ring.rotation.y = idx === 1 ? -0.35 : idx === 3 ? 0.35 : 0;
      worldScene.add(ring);
      studioRings.push({ mesh: ring, baseY: 1.7, phase: idx * 1.2 });
    }
  });

  // Fine ambient studio dust
  const dustCount = 180;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);
  const limeCol = new THREE.Color(0xcfe65a);
  const softCol = new THREE.Color(0xd8e2dc);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 26;
    dustPositions[i * 3 + 1] = Math.random() * 8.5 - 1.4;
    dustPositions[i * 3 + 2] = 12 - Math.random() * 68;
    const c = i % 3 === 0 ? limeCol : softCol;
    dustColors[i * 3] = c.r;
    dustColors[i * 3 + 1] = c.g;
    dustColors[i * 3 + 2] = c.b;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
  const worldDust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  worldScene.add(worldDust);

  // Smooth camera journey down the studio gallery
  const cameraKeyframes = [
    { pos: [0.0, 1.65, 14.0], look: [0.0, 1.6, -4.0] },     // #top
    { pos: [0.55, 1.65, 4.0], look: [-0.3, 1.6, -14.0] },   // #agencias
    { pos: [-0.55, 1.7, -7.0], look: [0.3, 1.65, -25.0] },  // #projects
    { pos: [0.45, 1.7, -18.0], look: [-0.25, 1.65, -36.0] },// #caseMyWay
    { pos: [-0.35, 1.7, -28.0], look: [0.2, 1.65, -46.0] }, // #services & #launchOffer
    { pos: [0.0, 1.68, -37.5], look: [0.0, 1.68, -57.0] },  // #method & #contact
  ];

  function sampleCameraTrack(t) {
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (cameraKeyframes.length - 1);
    const idx = Math.min(cameraKeyframes.length - 2, Math.floor(scaled));
    const f = scaled - idx;
    const s = f * f * (3 - 2 * f);
    const a = cameraKeyframes[idx];
    const b = cameraKeyframes[idx + 1];
    return {
      px: a.pos[0] + (b.pos[0] - a.pos[0]) * s,
      py: a.pos[1] + (b.pos[1] - a.pos[1]) * s,
      pz: a.pos[2] + (b.pos[2] - a.pos[2]) * s,
      lx: a.look[0] + (b.look[0] - a.look[0]) * s,
      ly: a.look[1] + (b.look[1] - a.look[1]) * s,
      lz: a.look[2] + (b.look[2] - a.look[2]) * s,
    };
  }

  // =========================================================================
  // 2. HERO 3D SINGLE SHOWREEL PHONE MOCKUP (Clean, animated, zero duplicates)
  // =========================================================================
  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.id = 'hero3dPhoneCanvas';
  phoneCanvas.setAttribute('aria-label', 'Showreel 2026 en dispositivo 3D interactivo');
  phoneCanvas.style.cssText =
    'width:100%;height:540px;max-height:72vh;display:block;cursor:pointer;touch-action:pan-y;';

  const audioStack = stage.querySelector('.hero-audio-stack');
  if (!audioStack) return;
  fallbackPhone.style.display = 'none';
  audioStack.appendChild(phoneCanvas);

  const phoneRenderer = new THREE.WebGLRenderer({
    canvas: phoneCanvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  phoneRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  phoneRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  phoneRenderer.toneMappingExposure = 1.22;

  const phoneScene = new THREE.Scene();
  const phoneCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  phoneCamera.position.set(0, 0, 7.8);

  phoneScene.add(new THREE.AmbientLight(0xffffff, 0.92));
  const keyLight = new THREE.DirectionalLight(0xfff8ea, 2.5);
  keyLight.position.set(4, 6, 6);
  phoneScene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xcfe65a, 3.8);
  rimLight.position.set(-5, 2.5, -1.5);
  phoneScene.add(rimLight);

  const fillLight = new THREE.PointLight(0xcfe65a, 1.5, 16);
  fillLight.position.set(3, -3, 3.5);
  phoneScene.add(fillLight);

  const phoneGroup = new THREE.Group();
  phoneScene.add(phoneGroup);

  const PHONE_W = 2.06;
  const PHONE_H = 4.24;
  const PHONE_D = 0.22;
  const SCREEN_W = 1.88;
  const SCREEN_H = 4.03;

  const chassisGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(PHONE_W, PHONE_H, 0.28), {
    depth: PHONE_D,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.036,
    bevelSegments: 5,
  });
  chassisGeo.center();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x262c34,
    metalness: 0.88,
    roughness: 0.2,
  });
  phoneGroup.add(new THREE.Mesh(chassisGeo, chassisMat));

  phoneGroup.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(chassisGeo, 24),
      new THREE.LineBasicMaterial({ color: 0xcfe65a, transparent: true, opacity: 0.52 })
    )
  );

  // Side hardware buttons
  const btnGeo = new THREE.BoxGeometry(0.035, 0.34, 0.07);
  const btnA = new THREE.Mesh(btnGeo, chassisMat);
  btnA.position.set(-PHONE_W / 2 - 0.045, 0.72, 0);
  const btnB = new THREE.Mesh(btnGeo, chassisMat);
  btnB.position.set(-PHONE_W / 2 - 0.045, 0.26, 0);
  const btnPower = new THREE.Mesh(btnGeo, chassisMat);
  btnPower.scale.y = 1.35;
  btnPower.position.set(PHONE_W / 2 + 0.045, 0.52, 0);
  phoneGroup.add(btnA, btnB, btnPower);

  const posterTex = texLoader.load('./assets/images/hero-patocreando-poster.jpg', () => {
    if (prefersReducedMotion) renderOnce();
  });
  posterTex.colorSpace = THREE.SRGBColorSpace;

  const video = document.createElement('video');
  video.src = './assets/videos/hero-patocreando.mp4';
  video.poster = './assets/images/hero-patocreando-poster.jpg';
  video.crossOrigin = 'anonymous';
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  if (!prefersReducedMotion) {
    video.autoplay = true;
    video.play().catch(() => {});
  }

  const videoTexture = new THREE.VideoTexture(video);
  videoTexture.colorSpace = THREE.SRGBColorSpace;
  videoTexture.minFilter = THREE.LinearFilter;
  videoTexture.magFilter = THREE.LinearFilter;

  const screenGeo = new THREE.ShapeGeometry(createRoundedRectShape(SCREEN_W, SCREEN_H, 0.22));
  normalizeShapeUVs(screenGeo, SCREEN_W, SCREEN_H);

  const screenMat = new THREE.MeshBasicMaterial({ map: posterTex });
  if (!prefersReducedMotion) {
    const activateVideoTex = () => {
      if (video.readyState >= 2 && screenMat.map !== videoTexture) {
        screenMat.map = videoTexture;
        screenMat.needsUpdate = true;
      }
    };
    video.addEventListener('loadeddata', activateVideoTex, { once: true });
    video.addEventListener('playing', activateVideoTex, { once: true });
  }

  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = PHONE_D / 2 + 0.046;
  phoneGroup.add(screenMesh);

  const islandMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(createRoundedRectShape(0.5, 0.135, 0.067)),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  islandMesh.position.set(0, SCREEN_H / 2 - 0.16, PHONE_D / 2 + 0.05);
  phoneGroup.add(islandMesh);

  let showreelOpen = false;
  function openShowreel() {
    showreelOpen = true;
    try { video.pause(); } catch (err) {}
    phoneCanvas.style.display = 'none';
    showreelBtn.hidden = true;
    fallbackPhone.style.display = '';
    const slot = fallbackPhone.querySelector('[data-up-slot]');
    if (slot && window.UnifiedPlayer) window.UnifiedPlayer.playSlot(slot);
  }

  const showreelBtn = document.createElement('button');
  showreelBtn.type = 'button';
  showreelBtn.className = 'hero3d-showreel-btn';
  showreelBtn.innerHTML =
    '<span aria-hidden="true">\u25B6</span><span><strong>Ver showreel 2026</strong><small>9:16 · 0:22 · Con audio</small></span>';
  audioStack.appendChild(showreelBtn);

  phoneCanvas.addEventListener('click', openShowreel);
  showreelBtn.addEventListener('click', openShowreel);

  // =========================================================================
  // 3. FIXED CHROME HUD (Chapter + Scroll Progress)
  // =========================================================================
  const hud = document.createElement('aside');
  hud.className = 'studio-world-hud';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML =
    '<div class="studio-world-chapter"><span class="studio-world-dot"></span><span id="studioChapterName">01 · SHOWREEL & GANCHOS</span></div>' +
    '<div class="studio-world-scroll"><span id="studioScrollPct">DESLIZÁ PARA EXPLORAR</span><span class="studio-world-chevron">↓</span></div>';
  document.body.appendChild(hud);
  const chapterEl = document.getElementById('studioChapterName');
  const scrollPctEl = document.getElementById('studioScrollPct');

  const chapterMap = [
    { id: 'top', label: '01 · SHOWREEL & GANCHOS' },
    { id: 'agencias', label: '02 · MARCA BLANCA AGENCIAS' },
    { id: 'projects', label: '03 · PROYECTOS & APERTURAS' },
    { id: 'caseMyWay', label: '04 · CASO CLUB DEL CÓCTEL' },
    { id: 'services', label: '05 · ENTREGABLES 9:16' },
    { id: 'launchOffer', label: '06 · PLANES & TEST DE GANCHOS' },
    { id: 'method', label: '07 · PROCESO EN 3 PASOS' },
    { id: 'contact', label: '08 · INICIAR TEST' },
  ];

  // =========================================================================
  // 4. UNIFIED SCROLL + POINTER DRIVER (Single RAF clock)
  // =========================================================================
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let targetPageScroll = 0;
  let smoothPageScroll = 0;
  let heroScrollProgress = 0;
  let heroVisible = true;

  window.addEventListener(
    'pointermove',
    (e) => {
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    },
    { passive: true }
  );

  function updateScrollMetrics() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetPageScroll = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    const rect = heroSection.getBoundingClientRect();
    const h = heroSection.offsetHeight || window.innerHeight;
    heroScrollProgress = Math.max(0, Math.min(1, -rect.top / h));

    const midY = window.innerHeight * 0.45;
    for (let i = chapterMap.length - 1; i >= 0; i--) {
      const el = document.getElementById(chapterMap[i].id);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.top <= midY) {
          if (chapterEl && chapterEl.textContent !== chapterMap[i].label) {
            chapterEl.textContent = chapterMap[i].label;
          }
          break;
        }
      }
    }
    if (scrollPctEl) {
      const pct = Math.round(targetPageScroll * 100);
      scrollPctEl.textContent = pct < 4 ? 'DESLIZÁ PARA EXPLORAR' : `ESTUDIO 3D · ${pct}%`;
    }
  }
  window.addEventListener('scroll', updateScrollMetrics, { passive: true });
  updateScrollMetrics();

  function handleResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    worldCamera.aspect = w / h;
    worldCamera.updateProjectionMatrix();
    worldRenderer.setSize(w, h, false);

    const pW = phoneCanvas.clientWidth || 380;
    const pH = phoneCanvas.clientHeight || 540;
    phoneCamera.aspect = pW / Math.max(1, pH);
    phoneCamera.updateProjectionMatrix();
    phoneRenderer.setSize(pW, pH, false);

    updateScrollMetrics();
    if (prefersReducedMotion) renderOnce();
  }
  window.addEventListener('resize', handleResize);

  function renderOnce() {
    const cam = sampleCameraTrack(targetPageScroll);
    worldCamera.position.set(cam.px, cam.py, cam.pz);
    worldCamera.lookAt(cam.lx, cam.ly, cam.lz);
    worldRenderer.render(worldScene, worldCamera);

    phoneGroup.rotation.set(0.06, -0.26, 0);
    phoneRenderer.render(phoneScene, phoneCamera);
  }

  handleResize();

  const clock = new THREE.Clock();
  let rafId = 0;

  function tick() {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    if (prefersReducedMotion) {
      rafId = 0;
      renderOnce();
      return;
    }
    rafId = requestAnimationFrame(tick);
    const t = clock.getElapsedTime();

    currentMouseX += (targetMouseX - currentMouseX) * 0.055;
    currentMouseY += (targetMouseY - currentMouseY) * 0.055;
    smoothPageScroll += (targetPageScroll - smoothPageScroll) * 0.075;

    // 1. Continuous 3D architectural studio camera
    const cam = sampleCameraTrack(smoothPageScroll);
    worldCamera.position.set(
      cam.px + currentMouseX * 0.55,
      cam.py - currentMouseY * 0.28 + Math.sin(t * 0.6) * 0.04,
      cam.pz
    );
    worldCamera.lookAt(
      cam.lx + currentMouseX * 0.75,
      cam.ly - currentMouseY * 0.35,
      cam.lz
    );

    for (let i = 0; i < studioRings.length; i++) {
      const sr = studioRings[i];
      sr.mesh.position.y = sr.baseY + Math.sin(t * 0.9 + sr.phase) * 0.12;
    }
    worldDust.rotation.y = currentMouseX * 0.03 + t * 0.008;

    worldRenderer.render(worldScene, worldCamera);

    // 2. Hero 3D showreel phone mockup while #top is in view
    if (heroVisible && !showreelOpen) {
      phoneGroup.position.y = Math.sin(t * 1.35) * 0.07 - heroScrollProgress * 0.58;
      phoneGroup.rotation.y = -0.26 + currentMouseX * 0.32 + heroScrollProgress * 0.88;
      phoneGroup.rotation.x = 0.06 + currentMouseY * 0.16 - heroScrollProgress * 0.22;
      phoneGroup.rotation.z = Math.sin(t * 0.9) * 0.016 - currentMouseX * 0.035;

      const heroCopy = heroSection.querySelector('.hero-copy');
      if (heroCopy) {
        heroCopy.style.transform = `translate3d(${(-currentMouseX * 6).toFixed(2)}px, ${(-currentMouseY * 4).toFixed(2)}px, 0)`;
      }
      phoneRenderer.render(phoneScene, phoneCamera);
    }
  }

  function otherVideoActive() {
    const active = window.UnifiedPlayer && window.UnifiedPlayer.getActiveVideo();
    return Boolean(active && !active.paused);
  }

  const heroObserver = new IntersectionObserver(
    (entries) => {
      const isIntersecting = entries[0]?.isIntersecting ?? true;
      heroVisible = isIntersecting && !showreelOpen;
      if (heroVisible) {
        if (!prefersReducedMotion && video.paused && !otherVideoActive()) video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    },
    { threshold: 0.05 }
  );
  heroObserver.observe(heroSection);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) tick();
  });

  if (prefersReducedMotion) {
    window.addEventListener('scroll', renderOnce, { passive: true });
    setTimeout(renderOnce, 350);
  }

  document.addEventListener(
    'play',
    (e) => {
      if (e.target instanceof HTMLVideoElement && e.target !== video && !video.paused) video.pause();
    },
    true
  );

  tick();
})();
