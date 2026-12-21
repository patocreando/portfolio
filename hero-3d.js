import * as THREE from './assets/vendor/three/three.module.js';

(function initHero3D() {
  const heroSection = document.getElementById('top');
  const stage = document.getElementById('heroDeviceStage');
  const fallbackPhone = document.getElementById('heroPhone');
  if (!heroSection || !stage || !fallbackPhone) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  // Skip 3D only on small mobile viewports or touch-only devices (keeps scaled/touch laptops enabled)
  const isMobile = window.matchMedia('(max-width: 767px), (hover: none) and (pointer: coarse)').matches;
  if (isMobile) return;

  // Test WebGL support
  const testCanvas = document.createElement('canvas');
  const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
  if (!gl) return;

  // --- 1. Atmospheric WebGL Background ---
  const bgCanvas = document.createElement('canvas');
  bgCanvas.id = 'hero3dBg';
  bgCanvas.setAttribute('aria-hidden', 'true');
  bgCanvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0.85;';
  heroSection.insertBefore(bgCanvas, heroSection.firstChild);

  const bgRenderer = new THREE.WebGLRenderer({
    canvas: bgCanvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const bgScene = new THREE.Scene();
  const bgCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  bgCamera.position.z = 12;

  const particleCount = 140;
  const positions = new Float32Array(particleCount * 3);
  const scales = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 22;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
    scales[i] = Math.random() * 1.5 + 0.5;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xe8e4dc,
    size: 0.065,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  bgScene.add(particles);

  // --- 2. 3D Interactive Phone Stage ---
  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.id = 'hero3dPhoneCanvas';
  phoneCanvas.setAttribute('aria-label', 'Showreel 2026 en dispositivo 3D interactivo');
  phoneCanvas.style.cssText =
    'width:100%;height:520px;max-height:70vh;display:block;cursor:pointer;touch-action:pan-y;';

  const audioStack = stage.querySelector('.hero-audio-stack');
  if (audioStack) {
    fallbackPhone.style.display = 'none';
    audioStack.appendChild(phoneCanvas);
  } else {
    return;
  }

  const phoneRenderer = new THREE.WebGLRenderer({
    canvas: phoneCanvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  phoneRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  phoneRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  phoneRenderer.toneMappingExposure = 1.15;

  const phoneScene = new THREE.Scene();
  const phoneCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  phoneCamera.position.set(0, 0, 7.6);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
  phoneScene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.2);
  keyLight.position.set(4, 6, 6);
  phoneScene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7aa2f7, 1.4);
  rimLight.position.set(-5, -2, -4);
  phoneScene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffb86c, 0.9, 15);
  fillLight.position.set(2, -3, 4);
  phoneScene.add(fillLight);

  // Phone Group
  const phoneGroup = new THREE.Group();
  phoneScene.add(phoneGroup);

  // Helper: rounded rectangle shape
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

  // Chassis
  const phoneW = 2.05;
  const phoneH = 4.22;
  const phoneD = 0.18;
  const chassisShape = createRoundedRectShape(phoneW, phoneH, 0.28);
  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: phoneD,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
  });
  chassisGeo.center();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1a1b20,
    metalness: 0.85,
    roughness: 0.22,
  });
  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  phoneGroup.add(chassisMesh);

  // Screen (9:16) with Video Texture + Poster fallback
  const video = document.createElement('video');
  video.src = './assets/videos/hero-patocreando.mp4';
  video.poster = './assets/images/hero-patocreando-poster.jpg';
  video.crossOrigin = 'anonymous';
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.play().catch(() => {});

  const videoTexture = new THREE.VideoTexture(video);
  videoTexture.colorSpace = THREE.SRGBColorSpace;
  videoTexture.minFilter = THREE.LinearFilter;
  videoTexture.magFilter = THREE.LinearFilter;

  const screenW = 1.88;
  const screenH = 4.02;
  const screenShape = createRoundedRectShape(screenW, screenH, 0.22);
  const screenGeo = new THREE.ShapeGeometry(screenShape);

  // Normalize UVs for ShapeGeometry
  const posAttr = screenGeo.attributes.position;
  const uvs = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvs[i * 2] = (px + screenW / 2) / screenW;
    uvs[i * 2 + 1] = (py + screenH / 2) / screenH;
  }
  screenGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const screenMat = new THREE.MeshBasicMaterial({
    map: videoTexture,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = phoneD / 2 + 0.032;
  phoneGroup.add(screenMesh);

  // Dynamic Island pill
  const islandShape = createRoundedRectShape(0.52, 0.14, 0.07);
  const islandGeo = new THREE.ShapeGeometry(islandShape);
  const islandMat = new THREE.MeshBasicMaterial({ color: 0x050507 });
  const islandMesh = new THREE.Mesh(islandGeo, islandMat);
  islandMesh.position.set(0, screenH / 2 - 0.16, phoneD / 2 + 0.035);
  phoneGroup.add(islandMesh);

  // Hand off to the original showreel player (with audio) instead of unmuting the texture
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

  // --- 3. Interaction State (Mouse + Scroll) ---
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let scrollProgress = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetMouseX = nx;
      targetMouseY = ny;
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

  // --- 4. Resize Handler ---
  function handleResize() {
    const bgW = heroSection.clientWidth;
    const bgH = heroSection.clientHeight;
    bgCamera.aspect = bgW / Math.max(1, bgH);
    bgCamera.updateProjectionMatrix();
    bgRenderer.setSize(bgW, bgH, false);

    const pW = phoneCanvas.clientWidth || 380;
    const pH = phoneCanvas.clientHeight || 520;
    phoneCamera.aspect = pW / Math.max(1, pH);
    phoneCamera.updateProjectionMatrix();
    phoneRenderer.setSize(pW, pH, false);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  // --- 5. Animation Loop (paused when Hero is off-screen to save RAM/GPU) ---
  const clock = new THREE.Clock();
  let heroVisible = true;
  let rafId = 0;

  function animate() {
    if (!heroVisible || showreelOpen) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    currentMouseX += (targetMouseX - currentMouseX) * 0.06;
    currentMouseY += (targetMouseY - currentMouseY) * 0.06;

    particles.rotation.y = t * 0.03 + currentMouseX * 0.08;
    particles.rotation.x = currentMouseY * 0.05 + scrollProgress * 0.35;

    phoneGroup.position.y = Math.sin(t * 1.4) * 0.08 - scrollProgress * 0.6;
    phoneGroup.rotation.y = -0.22 + currentMouseX * 0.28 + scrollProgress * 0.9;
    phoneGroup.rotation.x = 0.06 + currentMouseY * 0.16 - scrollProgress * 0.25;
    phoneGroup.rotation.z = Math.sin(t * 0.9) * 0.02 - currentMouseX * 0.04;

    const heroCopy = heroSection.querySelector('.hero-copy');
    if (heroCopy) {
      heroCopy.style.transform = `translate3d(${(-currentMouseX * 6).toFixed(2)}px, ${(-currentMouseY * 4).toFixed(2)}px, 0)`;
    }

    bgRenderer.render(bgScene, bgCamera);
    phoneRenderer.render(phoneScene, phoneCamera);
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
        if (!rafId) animate();
        if (video.paused && !otherVideoActive()) video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    },
    { threshold: 0.05 }
  );
  heroObserver.observe(heroSection);

  // Any real video playing pauses the decorative texture (and it stays paused until scrolled back with nothing playing)
  document.addEventListener(
    'play',
    (e) => {
      if (e.target instanceof HTMLVideoElement && e.target !== video && !video.paused) video.pause();
    },
    true
  );

  animate();
})();
