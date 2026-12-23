import * as THREE from './assets/vendor/three/three.module.js';

/**
 * Grounded Hero 3D Pedestal Stage (Klarisana-inspired clarity & base + Pato Creando #CFE65A brand)
 * - ZERO full-page 3D wireframe clutter, particles, or floating HUD pills behind the portfolio sections.
 * - All protagonism in #top goes to ONE oversized, physically grounded 9:16 flagship phone standing on
 *   an architectural studio plinth/pedestal with a crisp #CFE65A rim light and contact shadow.
 * - Pauses completely when scrolled out of #top so GPU/RAM cost is zero while browsing videos below.
 */
(function initGroundedHero3D() {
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

  const audioStack = stage.querySelector('.hero-audio-stack');
  if (!audioStack) return;

  // Clean up any legacy world canvas/HUD if cached DOM existed
  const oldWorld = document.getElementById('studio3dWorld');
  if (oldWorld) oldWorld.remove();
  document.documentElement.classList.remove('has-3d-world');
  document.documentElement.classList.add('has-grounded-hero');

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

  function normalizeShapeUVs(geo, w, h) {
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + w / 2) / w;
      uvs[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }

  // Soft Radial Contact Shadow Texture (procedural canvas, 0 network requests)
  function createContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.id = 'hero3dPhoneCanvas';
  phoneCanvas.setAttribute('aria-label', 'Showreel 2026 en dispositivo 3D sobre pedestal de estudio');
  phoneCanvas.style.cssText =
    'width:100%;height:520px;max-height:67vh;display:block;cursor:pointer;touch-action:pan-y;';

  fallbackPhone.style.display = 'none';
  audioStack.appendChild(phoneCanvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: phoneCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    fallbackPhone.style.display = '';
    phoneCanvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  // Framed at z = 9.35, lookAt y = -0.14 so both the top bezel and the entire curved front lip of the stepped pedestal have clean margin
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.42, 9.35);
  camera.lookAt(0, -0.14, 0);

  // Studio Lighting: crisp key, warm fill, and signature #CFE65A rim + uplight from the base
  scene.add(new THREE.AmbientLight(0xffffff, 0.94));

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.5);
  keyLight.position.set(4.5, 6.5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xcfe65a, 3.6);
  rimLight.position.set(-4.5, 2.2, -1.8);
  scene.add(rimLight);

  const baseUplight = new THREE.PointLight(0xcfe65a, 2.4, 10);
  baseUplight.position.set(0, -2.0, 1.8);
  scene.add(baseUplight);

  const rootStage = new THREE.Group();
  rootStage.position.y = 0.24;
  scene.add(rootStage);

  // =========================================================================
  // 1. ARCHITECTURAL STUDIO PEDESTAL / BASE (Gives physical weight & grounding)
  // =========================================================================
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.y = -2.22;
  pedestalGroup.rotation.x = 0.06;
  rootStage.add(pedestalGroup);

  // Stepped dark slate cylinder plinth (proportioned so its front curve sits cleanly inside the frame)
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.54, 0.15, 64),
    new THREE.MeshStandardMaterial({
      color: 0x12171b,
      metalness: 0.62,
      roughness: 0.34,
    })
  );
  lowerPlinth.position.y = -0.09;
  pedestalGroup.add(lowerPlinth);

  const upperDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.25, 0.1, 64),
    new THREE.MeshStandardMaterial({
      color: 0x192026,
      metalness: 0.76,
      roughness: 0.24,
    })
  );
  upperDeck.position.y = 0.02;
  pedestalGroup.add(upperDeck);

  // Crisp #CFE65A illuminated architectural seam ring around the pedestal deck
  const limeSeam = new THREE.Mesh(
    new THREE.TorusGeometry(1.21, 0.016, 16, 96),
    new THREE.MeshBasicMaterial({
      color: 0xcfe65a,
      transparent: true,
      opacity: 0.85,
    })
  );
  limeSeam.rotation.x = Math.PI / 2;
  limeSeam.position.y = 0.068;
  pedestalGroup.add(limeSeam);

  // Subtle outer halo ring on the lower step
  const outerHalo = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.48, 72),
    new THREE.MeshBasicMaterial({
      color: 0xcfe65a,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    })
  );
  outerHalo.rotation.x = -Math.PI / 2;
  outerHalo.position.y = -0.012;
  pedestalGroup.add(outerHalo);

  // Soft contact shadow directly under the phone on the pedestal top
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.15),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.082;
  pedestalGroup.add(contactShadow);

  // =========================================================================
  // 2. PROTAGONIST 9:16 FLAGSHIP PHONE MOCKUP (Anchored above the pedestal)
  // =========================================================================
  const phoneGroup = new THREE.Group();
  phoneGroup.position.y = 0.14;
  rootStage.add(phoneGroup);

  const PHONE_W = 2.16;
  const PHONE_H = 4.44;
  const PHONE_D = 0.24;
  const SCREEN_W = 1.98;
  const SCREEN_H = 4.24;

  const chassisGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(PHONE_W, PHONE_H, 0.3), {
    depth: PHONE_D,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 5,
  });
  chassisGeo.center();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x242a32,
    metalness: 0.9,
    roughness: 0.18,
  });
  phoneGroup.add(new THREE.Mesh(chassisGeo, chassisMat));

  // Signature fine lime edge highlight
  phoneGroup.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(chassisGeo, 24),
      new THREE.LineBasicMaterial({ color: 0xcfe65a, transparent: true, opacity: 0.45 })
    )
  );

  // Side hardware buttons
  const btnGeo = new THREE.BoxGeometry(0.038, 0.36, 0.075);
  const btnVolUp = new THREE.Mesh(btnGeo, chassisMat);
  btnVolUp.position.set(-PHONE_W / 2 - 0.048, 0.78, 0);
  const btnVolDown = new THREE.Mesh(btnGeo, chassisMat);
  btnVolDown.position.set(-PHONE_W / 2 - 0.048, 0.3, 0);
  const btnPower = new THREE.Mesh(btnGeo, chassisMat);
  btnPower.scale.y = 1.38;
  btnPower.position.set(PHONE_W / 2 + 0.048, 0.56, 0);
  phoneGroup.add(btnVolUp, btnVolDown, btnPower);

  const texLoader = new THREE.TextureLoader();
  const posterTex = texLoader.load('./assets/images/hero-patocreando-poster.jpg', () => {
    if (prefersReducedMotion) renderStatic();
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

  const screenGeo = new THREE.ShapeGeometry(createRoundedRectShape(SCREEN_W, SCREEN_H, 0.24));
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
  screenMesh.position.z = PHONE_D / 2 + 0.05;
  phoneGroup.add(screenMesh);

  // Dynamic Island pill
  const islandMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(createRoundedRectShape(0.54, 0.145, 0.072)),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  islandMesh.position.set(0, SCREEN_H / 2 - 0.17, PHONE_D / 2 + 0.054);
  phoneGroup.add(islandMesh);

  // Showreel audio handoff button anchored cleanly under the pedestal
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
  // 3. INTERACTION & VIEWPORT LIFECYCLE
  // =========================================================================
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let scrollProgress = 0;
  let heroVisible = true;
  let rafId = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    },
    { passive: true }
  );

  function updateScroll() {
    const rect = heroSection.getBoundingClientRect();
    const h = heroSection.offsetHeight || window.innerHeight;
    scrollProgress = Math.max(0, Math.min(1, -rect.top / h));
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  function handleResize() {
    const pW = phoneCanvas.clientWidth || 440;
    const pH = phoneCanvas.clientHeight || 520;
    camera.aspect = pW / Math.max(1, pH);
    camera.updateProjectionMatrix();
    renderer.setSize(pW, pH, false);
    if (prefersReducedMotion) renderStatic();
  }
  window.addEventListener('resize', handleResize);

  function renderStatic() {
    rootStage.rotation.set(0.03, -0.2, 0);
    phoneGroup.position.y = 0.18;
    renderer.render(scene, camera);
  }

  handleResize();

  const clock = new THREE.Clock();

  function tick() {
    if (!heroVisible || showreelOpen || document.hidden) {
      rafId = 0;
      return;
    }
    if (prefersReducedMotion) {
      rafId = 0;
      renderStatic();
      return;
    }
    rafId = requestAnimationFrame(tick);
    const t = clock.getElapsedTime();

    currentMouseX += (targetMouseX - currentMouseX) * 0.065;
    currentMouseY += (targetMouseY - currentMouseY) * 0.065;

    // Grounded motion: pedestal tilts slightly with perspective while phone hovers cleanly above its base
    const floatOffset = Math.sin(t * 1.45) * 0.045;
    phoneGroup.position.y = 0.18 + floatOffset;
    phoneGroup.rotation.y = -0.2 + currentMouseX * 0.28 + scrollProgress * 0.55;
    phoneGroup.rotation.x = 0.03 + currentMouseY * 0.12 - scrollProgress * 0.12;
    phoneGroup.rotation.z = -currentMouseX * 0.025;

    const shadowScale = 1 - floatOffset * 1.4;
    contactShadow.scale.set(shadowScale, shadowScale, 1);
    pedestalGroup.rotation.y = currentMouseX * 0.12;
    pedestalGroup.rotation.x = 0.06 + currentMouseY * 0.04;

    rootStage.position.y = 0.24 - scrollProgress * 0.28;

    renderer.render(scene, camera);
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
        if (!rafId) tick();
        if (!prefersReducedMotion && video.paused && !otherVideoActive()) video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    },
    { threshold: 0.05 }
  );
  heroObserver.observe(heroSection);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && heroVisible && !rafId) tick();
  });

  if (prefersReducedMotion) {
    setTimeout(renderStatic, 350);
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
