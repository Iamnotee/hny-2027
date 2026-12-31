(() => {
  const cfg = window.NEW_YEAR_CONFIG || {};

  /* =========================================================
   * 1. DOM Elements
   * ========================================================= */
  const canvas = document.getElementById("skyCanvas");
  const ctx = canvas.getContext("2d");

  const floatingLayer = document.getElementById("floatingLayer");
  const soundToggle = document.getElementById("soundToggle");
  const openCardBtn = document.getElementById("openCardBtn");
  const closeCardBtn = document.getElementById("closeCardBtn");
  const backToSkyBtn = document.getElementById("backToSkyBtn");
  const celebrateBtn = document.getElementById("celebrateBtn");
  const cardOverlay = document.getElementById("cardOverlay");
  const cardBackdrop = document.getElementById("cardBackdrop");
  const greetingCard = document.getElementById("greetingCard");

  const photoViewport = document.getElementById("photoViewport");
  const photoTrack = document.getElementById("photoTrack");
  const photoCaption = document.getElementById("photoCaption");
  const prevPhotoBtn = document.getElementById("prevPhotoBtn");
  const nextPhotoBtn = document.getElementById("nextPhotoBtn");
  const photoDots = document.getElementById("photoDots");

  /* =========================================================
   * 2. Apply Config Content
   * ========================================================= */
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && typeof value === "string") el.textContent = value;
  }

  setText("heroYear", cfg.year || "2027");
  setText("heroHeadline", cfg.headline || "Happy New Year");
  setText("heroSubtitle", cfg.subtitle || "");
  setText("openBtnText", cfg.openButtonText || "เปิดการ์ดปีใหม่");
  setText("tapHint", cfg.tapHint || "");
  setText("cardBadge", cfg.cardBadge || "For My Favorite Person");
  setText("cardDate", cfg.dateLabel || "");
  setText("cardTitle", cfg.cardTitle || "สวัสดีปีใหม่นะ");
  setText("closingLine", cfg.closingLine || "");
  setText("signatureText", cfg.signature || "");
  if (celebrateBtn && cfg.celebrateButtonText) celebrateBtn.textContent = cfg.celebrateButtonText;
  if (backToSkyBtn && cfg.backButtonText) backToSkyBtn.textContent = cfg.backButtonText;
  if (cfg.year) document.title = `${cfg.headline || "Happy New Year"} ${cfg.year} ✨`;

  const messageBody = document.getElementById("messageBody");
  const paragraphs = Array.isArray(cfg.messageParagraphs) ? cfg.messageParagraphs : [];
  messageBody.innerHTML = "";
  paragraphs.forEach((text, index) => {
    const p = document.createElement("p");
    p.textContent = text;
    p.style.animationDelay = `${0.22 + index * 0.22}s`;
    messageBody.appendChild(p);
  });

  /* =========================================================
   * 3. Photo Carousel + Touch Swipe
   * ========================================================= */
  const photos =
    Array.isArray(cfg.photos) && cfg.photos.length > 0
      ? cfg.photos
      : [{ src: "assets/couple-photo.jpg", caption: "ขอบคุณที่อยู่ข้างกันนะ ❤️", alt: "รูปคู่ของเรา" }];

  let currentPhoto = 0;

  function renderPhotos() {
    photoTrack.innerHTML = "";
    photoDots.innerHTML = "";

    photos.forEach((item, index) => {
      const slide = document.createElement("div");
      slide.className = "photo-slide";

      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt || `รูปคู่ที่ ${index + 1}`;
      img.loading = index === 0 ? "eager" : "lazy";
      img.decoding = "async";

      img.addEventListener("error", () => {
        slide.innerHTML = `
          <div class="photo-fallback">
            <strong>ใส่รูปคู่ของคุณที่นี่ ✨</strong>
            นำรูปมาวางในโฟลเดอร์ <code>assets/</code><br/>แล้วแก้ชื่อไฟล์ใน <code>config.js</code>
          </div>
        `;
      });

      slide.appendChild(img);
      photoTrack.appendChild(slide);

      if (photos.length > 1) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `photo-dot${index === 0 ? " is-active" : ""}`;
        dot.setAttribute("aria-label", `ดูรูปที่ ${index + 1}`);
        dot.addEventListener("click", () => goToPhoto(index));
        photoDots.appendChild(dot);
      }
    });

    const multiple = photos.length > 1;
    prevPhotoBtn.hidden = !multiple;
    nextPhotoBtn.hidden = !multiple;
    photoDots.hidden = !multiple;

    updatePhotoView();
  }

  function updatePhotoView() {
    photoTrack.style.transform = `translate3d(-${currentPhoto * 100}%, 0, 0)`;
    photoCaption.textContent = photos[currentPhoto]?.caption || "";
    const dots = photoDots.querySelectorAll(".photo-dot");
    dots.forEach((dot, idx) => dot.classList.toggle("is-active", idx === currentPhoto));
  }

  function goToPhoto(index) {
    currentPhoto = (index + photos.length) % photos.length;
    updatePhotoView();
  }

  prevPhotoBtn.addEventListener("click", () => goToPhoto(currentPhoto - 1));
  nextPhotoBtn.addEventListener("click", () => goToPhoto(currentPhoto + 1));

  // Touch swipe on mobile
  let touchStartX = 0;
  let touchDeltaX = 0;
  let isSwiping = false;

  photoViewport.addEventListener(
    "touchstart",
    (e) => {
      if (photos.length <= 1) return;
      touchStartX = e.touches[0].clientX;
      touchDeltaX = 0;
      isSwiping = true;
    },
    { passive: true }
  );

  photoViewport.addEventListener(
    "touchmove",
    (e) => {
      if (!isSwiping) return;
      touchDeltaX = e.touches[0].clientX - touchStartX;
    },
    { passive: true }
  );

  photoViewport.addEventListener("touchend", () => {
    if (!isSwiping) return;
    isSwiping = false;
    if (Math.abs(touchDeltaX) > 42) {
      goToPhoto(touchDeltaX < 0 ? currentPhoto + 1 : currentPhoto - 1);
    }
    touchDeltaX = 0;
  });

  renderPhotos();

  /* =========================================================
   * 4. Soft Web Audio (Music Box + Gentle Firework Pops)
   * ========================================================= */
  let audioCtx = null;
  let soundEnabled = false;
  let melodyTimer = null;
  let noiseBuffer = null;

  // Romantic music-box style arpeggio / New Year motif (Hz)
  const MELODY_NOTES = [
    { f: 392.0, d: 0.65 }, // G4
    { f: 523.25, d: 0.9 }, // C5
    { f: 523.25, d: 0.45 }, // C5
    { f: 523.25, d: 0.65 }, // C5
    { f: 659.25, d: 0.9 }, // E5
    { f: 587.33, d: 0.65 }, // D5
    { f: 523.25, d: 0.45 }, // C5
    { f: 587.33, d: 0.7 }, // D5
    { f: 659.25, d: 0.5 }, // E5
    { f: 523.25, d: 0.75 }, // C5
    { f: 523.25, d: 0.45 }, // C5
    { f: 659.25, d: 0.65 }, // E5
    { f: 783.99, d: 0.85 }, // G5
    { f: 880.0, d: 1.4 }, // A5
    { f: 783.99, d: 0.85 }, // G5
    { f: 659.25, d: 0.5 }, // E5
    { f: 659.25, d: 0.65 }, // E5
    { f: 523.25, d: 0.8 }, // C5
    { f: 587.33, d: 0.65 }, // D5
    { f: 523.25, d: 0.45 }, // C5
    { f: 587.33, d: 0.7 }, // D5
    { f: 659.25, d: 0.48 }, // E5
    { f: 523.25, d: 0.7 }, // C5
    { f: 440.0, d: 0.45 }, // A4
    { f: 440.0, d: 0.6 }, // A4
    { f: 392.0, d: 0.75 }, // G4
    { f: 523.25, d: 1.6 }, // C5
  ];

  let melodyIndex = 0;

  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!noiseBuffer && audioCtx) {
      const sampleRate = audioCtx.sampleRate;
      const length = Math.floor(sampleRate * 0.6);
      noiseBuffer = audioCtx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.14));
      }
    }
    return audioCtx;
  }

  function playMusicBoxNote(freq, duration = 1.1) {
    if (!soundEnabled || !audioCtx || audioCtx.state !== "running") return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const hGain = audioCtx.createGain();
    hGain.gain.setValueAtTime(0.06, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.45);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration * 1.5);
    harmonic.stop(now + duration * 1.5);
  }

  function playOpenChime() {
    if (!soundEnabled || !audioCtx || audioCtx.state !== "running") return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => playMusicBoxNote(freq, 1.35), i * 95);
    });
  }

  function playFireworkPop(intensity = 0.6) {
    if (!soundEnabled || !audioCtx || audioCtx.state !== "running" || !noiseBuffer) return;
    const now = audioCtx.currentTime;

    const source = audioCtx.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(620 + Math.random() * 520, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.42);

    const gain = audioCtx.createGain();
    const peak = 0.045 * intensity;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    source.start(now);
    source.stop(now + 0.55);
  }

  function startMelodyLoop() {
    if (melodyTimer) return;
    const tick = () => {
      if (!soundEnabled) {
        melodyTimer = null;
        return;
      }
      const note = MELODY_NOTES[melodyIndex];
      playMusicBoxNote(note.f, note.d);
      melodyIndex = (melodyIndex + 1) % MELODY_NOTES.length;
      const pause = melodyIndex === 0 ? 1100 : 0;
      melodyTimer = setTimeout(tick, note.d * 760 + pause);
    };
    tick();
  }

  function stopMelodyLoop() {
    if (melodyTimer) {
      clearTimeout(melodyTimer);
      melodyTimer = null;
    }
  }

  function setSoundEnabled(enabled) {
    soundEnabled = enabled;
    soundToggle.classList.toggle("is-on", enabled);
    soundToggle.setAttribute("aria-pressed", String(enabled));
    if (enabled) {
      ensureAudio();
      startMelodyLoop();
    } else {
      stopMelodyLoop();
    }
  }

  soundToggle.addEventListener("click", () => {
    setSoundEnabled(!soundEnabled);
  });

  /* =========================================================
   * 5. Floating Sparkles & Hearts
   * ========================================================= */
  function spawnFloatingBurst(count = 14) {
    const symbols = ["✦", "✧", "♥", "·", "⋆"];
    const colors = ["#ffe9a8", "#f5c976", "#f7b2c4", "#fffaf0"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "floating-particle";
      const sym = symbols[Math.floor(Math.random() * symbols.length)];
      el.textContent = sym;
      el.style.left = `${8 + Math.random() * 84}%`;
      el.style.fontSize = `${sym === "♥" ? 13 + Math.random() * 11 : 12 + Math.random() * 12}px`;
      el.style.color = colors[Math.floor(Math.random() * colors.length)];
      el.style.setProperty("--dur", `${3.8 + Math.random() * 2.8}s`);
      el.style.setProperty("--drift", `${(Math.random() - 0.5) * 90}px`);
      el.style.setProperty("--rot", `${(Math.random() - 0.5) * 70}deg`);
      el.style.animationDelay = `${Math.random() * 0.65}s`;
      floatingLayer.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }
  }

  /* =========================================================
   * 6. High-Craft Fireworks & Starfield Canvas Engine
   * ========================================================= */
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX_PARTICLES = 780;
  const PALETTES = [
    ["#fff6d6", "#ffd97d", "#f5b041"], // Champagne Gold
    ["#ffe4ec", "#f7a1ba", "#f06292"], // Rose Gold
    ["#f0f7ff", "#a9d6ff", "#70b5ff"], // Ice Sky
    ["#f5ecff", "#d4b0ff", "#a682ff"], // Lavender Dream
    ["#fff1de", "#ffc18c", "#ff8d7a"], // Warm Coral
    ["#e8fff9", "#9ff3df", "#ffd88a"], // Aurora Mint & Gold
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let rockets = [];
  let particles = [];
  let lastFrame = performance.now();
  let nextLaunchTimer = 0.25;
  let rafId = null;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createStars();
  }

  function createStars() {
    const count = Math.min(140, Math.max(60, Math.floor((width * height) / 9000)));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.88,
        r: Math.random() * 1.5 + 0.35,
        alpha: Math.random() * 0.65 + 0.2,
        speed: Math.random() * 1.8 + 0.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function pickPalette() {
    return PALETTES[Math.floor(Math.random() * PALETTES.length)];
  }

  function launchRocket(targetX, targetY, forcedStyle = null) {
    const startX =
      targetX !== undefined
        ? targetX + (Math.random() - 0.5) * 40
        : width * (0.12 + Math.random() * 0.76);
    const destX =
      targetX !== undefined
        ? Math.max(24, Math.min(width - 24, targetX))
        : Math.max(40, Math.min(width - 40, startX + (Math.random() - 0.5) * 110));
    const destY =
      targetY !== undefined
        ? Math.max(54, Math.min(height * 0.78, targetY))
        : height * (0.14 + Math.random() * 0.36);

    const startY = height + 12;
    const travelTime = 0.72 + Math.random() * 0.34;
    const gravity = 310;

    const vx = (destX - startX) / travelTime;
    const vy = (destY - startY - 0.5 * gravity * travelTime * travelTime) / travelTime;
    const palette = forcedStyle === "heart" ? PALETTES[1] : pickPalette();

    rockets.push({
      x: startX,
      y: startY,
      vx,
      vy,
      gravity,
      age: 0,
      life: travelTime,
      color: palette[1],
      palette,
      style: forcedStyle,
      trail: [],
    });
  }

  function createParticle(x, y, vx, vy, color, size, life, options = {}) {
    if (particles.length >= MAX_PARTICLES) return;
    particles.push({
      x,
      y,
      px: x,
      py: y,
      vx,
      vy,
      color,
      size,
      life,
      maxLife: life,
      drag: options.drag ?? 0.968,
      gravity: options.gravity ?? 72,
      twinkle: options.twinkle ?? false,
      flash: options.flash ?? false,
    });
  }

  function explode(x, y, palette, forcedStyle = null) {
    const roll = Math.random();
    const style =
      forcedStyle ||
      (roll < 0.14 ? "heart" : roll < 0.34 ? "willow" : roll < 0.54 ? "ring" : "chrysanthemum");

    const baseScale = Math.min(1.2, Math.max(0.75, width / 460));
    playFireworkPop(style === "willow" ? 0.85 : 0.65);

    // Central bright glow flash
    createParticle(x, y, 0, 0, "#fff8e7", 18 * baseScale, 0.22, {
      drag: 1,
      gravity: 0,
      flash: true,
    });

    if (style === "heart") {
      const count = 46;
      const heartScale = 8.4 * baseScale;
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const jitter = 0.92 + Math.random() * 0.14;
        createParticle(
          x,
          y,
          hx * heartScale * jitter,
          hy * heartScale * jitter,
          palette[i % palette.length],
          2.2 + Math.random() * 1.1,
          1.5 + Math.random() * 0.45,
          { drag: 0.955, gravity: 42, twinkle: true }
        );
      }
      return;
    }

    if (style === "willow") {
      const count = 58;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
        const speed = (78 + Math.random() * 120) * baseScale;
        createParticle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          i % 3 === 0 ? "#fff3cf" : "#f5c469",
          2 + Math.random() * 1,
          1.8 + Math.random() * 0.8,
          { drag: 0.958, gravity: 96, twinkle: Math.random() > 0.35 }
        );
      }
      return;
    }

    if (style === "ring") {
      const outerCount = 42;
      const innerCount = 24;
      const outerSpeed = 165 * baseScale;
      const innerSpeed = 95 * baseScale;
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount;
        createParticle(
          x,
          y,
          Math.cos(angle) * outerSpeed,
          Math.sin(angle) * outerSpeed,
          palette[1],
          2.1,
          1.25 + Math.random() * 0.25,
          { drag: 0.962, gravity: 52, twinkle: true }
        );
      }
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + 0.08;
        createParticle(
          x,
          y,
          Math.cos(angle) * innerSpeed,
          Math.sin(angle) * innerSpeed,
          palette[0],
          1.8,
          1.1 + Math.random() * 0.25,
          { drag: 0.962, gravity: 48 }
        );
      }
      return;
    }

    // Chrysanthemum
    const count = 64;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const layer = Math.random() < 0.32 ? 0.58 : 1;
      const speed = (105 + Math.random() * 115) * baseScale * layer;
      const color = palette[Math.floor(Math.random() * palette.length)];
      createParticle(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        color,
        1.7 + Math.random() * 1.4,
        1.25 + Math.random() * 0.65,
        { drag: 0.962, gravity: 66, twinkle: Math.random() > 0.5 }
      );
    }
  }

  function launchFinaleVolley(count = 5) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const tx = width * (0.14 + (0.72 * i) / Math.max(1, count - 1) + (Math.random() - 0.5) * 0.08);
        const ty = height * (0.14 + Math.random() * 0.28);
        launchRocket(tx, ty, i === Math.floor(count / 2) ? "heart" : null);
      }, i * 180);
    }
  }

  function drawSkyBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, "rgba(4, 6, 20, 0.26)");
    grad.addColorStop(0.55, "rgba(9, 14, 38, 0.26)");
    grad.addColorStop(1, "rgba(33, 21, 58, 0.28)");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawStars(timeSec) {
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * s.speed + s.phase);
      ctx.fillStyle = `rgba(255, 248, 232, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function animate(now) {
    const dt = Math.min(0.045, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    const timeSec = now / 1000;

    drawSkyBackground();
    drawStars(timeSec);

    // Periodic automatic launches
    if (!prefersReducedMotion) {
      nextLaunchTimer -= dt;
      if (nextLaunchTimer <= 0) {
        launchRocket();
        if (Math.random() < 0.32) {
          setTimeout(() => launchRocket(), 210);
        }
        const isCardOpen = document.body.classList.contains("card-open");
        nextLaunchTimer = isCardOpen ? 1.15 + Math.random() * 1.15 : 0.72 + Math.random() * 0.95;
      }
    }

    // Update & draw rockets
    ctx.globalCompositeOperation = "lighter";
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 10) r.trail.shift();

      r.x += r.vx * dt;
      r.vy += r.gravity * dt;
      r.y += r.vy * dt;
      r.age += dt;

      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let j = 1; j < r.trail.length; j++) {
          ctx.lineTo(r.trail[j].x, r.trail[j].y);
        }
        ctx.strokeStyle = "rgba(255, 224, 150, 0.58)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (r.age >= r.life) {
        explode(r.x, r.y, r.palette, r.style);
        rockets.splice(i, 1);
      }
    }

    // Update & draw explosion particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      p.px = p.x;
      p.py = p.y;

      const dragFactor = Math.pow(p.drag, dt * 60);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const ratio = p.life / p.maxLife;
      const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(timeSec * 36 + i) : 1;
      const alpha = Math.max(0, ratio * flicker);

      if (p.flash) {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (1.8 - ratio));
        g.addColorStop(0, `rgba(255, 250, 232, ${alpha * 0.72})`);
        g.addColorStop(1, "rgba(255, 220, 150, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.8 - ratio), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    rafId = requestAnimationFrame(animate);
  }

  /* =========================================================
   * 7. Open / Close Card & Interactions
   * ========================================================= */
  let hasOpenedOnce = false;

  function openCard() {
    document.body.classList.add("card-open");
    cardOverlay.classList.add("is-open");
    cardOverlay.setAttribute("aria-hidden", "false");
    greetingCard.scrollTop = 0;

    // Restart gentle line reveal animation
    const lines = messageBody.querySelectorAll("p");
    lines.forEach((p, idx) => {
      p.style.animation = "none";
      void p.offsetWidth;
      p.style.animation = "";
      p.style.animationDelay = `${0.2 + idx * 0.22}s`;
    });

    if (!hasOpenedOnce && cfg.playMusicOnOpen !== false && !soundEnabled) {
      setSoundEnabled(true);
    }
    hasOpenedOnce = true;

    playOpenChime();
    launchFinaleVolley(5);
    spawnFloatingBurst(18);
  }

  function closeCard() {
    document.body.classList.remove("card-open");
    cardOverlay.classList.remove("is-open");
    cardOverlay.setAttribute("aria-hidden", "true");
    launchRocket();
  }

  openCardBtn.addEventListener("click", openCard);
  closeCardBtn.addEventListener("click", closeCard);
  backToSkyBtn.addEventListener("click", closeCard);
  cardBackdrop.addEventListener("click", closeCard);

  celebrateBtn.addEventListener("click", () => {
    launchFinaleVolley(6);
    spawnFloatingBurst(20);
    if (soundEnabled) playOpenChime();
  });

  // Tap anywhere on the night sky to fire a firework toward that point
  canvas.addEventListener("pointerdown", (e) => {
    launchRocket(e.clientX, e.clientY, Math.random() < 0.2 ? "heart" : null);
  });

  // Keyboard shortcuts (Escape / Arrow keys)
  window.addEventListener("keydown", (e) => {
    if (!cardOverlay.classList.contains("is-open")) return;
    if (e.key === "Escape") closeCard();
    if (e.key === "ArrowRight" && photos.length > 1) goToPhoto(currentPhoto + 1);
    if (e.key === "ArrowLeft" && photos.length > 1) goToPhoto(currentPhoto - 1);
  });

  // Pause rendering while tab is hidden to save battery
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      stopMelodyLoop();
    } else {
      lastFrame = performance.now();
      if (!rafId) rafId = requestAnimationFrame(animate);
      if (soundEnabled) startMelodyLoop();
    }
  });

  /* =========================================================
   * 8. Boot
   * ========================================================= */
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // Opening celebratory fireworks volley right on load
  if (!prefersReducedMotion) {
    setTimeout(() => launchRocket(width * 0.28, height * 0.26), 180);
    setTimeout(() => launchRocket(width * 0.72, height * 0.24), 480);
    setTimeout(() => launchRocket(width * 0.5, height * 0.18, "heart"), 900);
  }

  rafId = requestAnimationFrame(animate);
})();
