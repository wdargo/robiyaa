/* ─────────────────────────────────────
   1. PARTICLES (ambient dust, GPU-safe)
───────────────────────────────────── */
(function initParticles() {
  // Respect prefers-reduced-motion — particles are pure decoration
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.getElementById('particles-canvas');
  const ctx    = canvas.getContext('2d', { alpha: true });

  let W, H;
  const COUNT  = 60;
  const COLORS = ['#8b1a28', '#b32236', '#c94060', '#c9a96e', '#f5ebe8'];

  // Typed arrays for cache-friendly reads (avoids object property lookup per tick)
  const px     = new Float32Array(COUNT);
  const py     = new Float32Array(COUNT);
  const pr     = new Float32Array(COUNT);
  const pspeed = new Float32Array(COUNT);
  const pdrift = new Float32Array(COUNT);
  const popac  = new Float32Array(COUNT);
  const pphase = new Float32Array(COUNT);
  const pci    = new Uint8Array(COUNT);  // colour index

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function initParticle(i) {
    px[i]     = Math.random() * W;
    py[i]     = Math.random() * H;
    pr[i]     = Math.random() * 1.5 + 0.3;
    pspeed[i] = Math.random() * 0.18 + 0.04;
    pdrift[i] = Math.random() * 0.35 - 0.175;
    popac[i]  = Math.random() * 0.55 + 0.1;
    pphase[i] = Math.random() * Math.PI * 2;
    pci[i]    = Math.floor(Math.random() * COLORS.length);
  }

  function init() {
    resize();
    for (let i = 0; i < COUNT; i++) initParticle(i);
  }

  let t = 0, paused = false;
  const PI2 = Math.PI * 2;

  function tick() {
    if (paused) return;
    ctx.clearRect(0, 0, W, H);
    t += 0.008;

    // Batch by colour: only 5 fillStyle calls per frame instead of 60
    for (let ci = 0; ci < COLORS.length; ci++) {
      ctx.fillStyle = COLORS[ci];
      ctx.beginPath();
      for (let i = 0; i < COUNT; i++) {
        if (pci[i] !== ci) continue;
        py[i] -= pspeed[i];
        px[i] += pdrift[i] + Math.sin(t + pphase[i]) * 0.15;
        if (py[i] < -5) py[i] = H + 4;
        if (px[i] < -5) px[i] = W + 4;
        else if (px[i] > W + 5) px[i] = -4;

        ctx.globalAlpha = popac[i] * (0.75 + 0.25 * Math.sin(t + pphase[i]));
        ctx.moveTo(px[i] + pr[i], py[i]);
        ctx.arc(px[i], py[i], pr[i], 0, PI2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (!paused) requestAnimationFrame(tick);
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  }, { passive: true });

  init();
  requestAnimationFrame(tick);
})();


/* ─────────────────────────────────────
   2. FALLING PETALS
───────────────────────────────────── */
(function initPetals() {
  const container = document.getElementById('petals');
  const TOTAL = 18;
  // Build all petals in one DocumentFragment → single layout reflow
  const frag = document.createDocumentFragment();

  for (let i = 0; i < TOTAL; i++) {
    const el = document.createElement('div');
    el.className = 'petal';

    const size  = 8 + Math.random() * 10;
    const left  = Math.random() * 105;
    const dur   = 8 + Math.random() * 14;
    const delay = Math.random() * dur;
    const drift = (Math.random() < 0.5 ? 1 : -1) * (40 + Math.random() * 80) + 'px';
    const spin  = (Math.random() < 0.5 ? 1 : -1) * (180 + Math.random() * 360) + 'deg';

    el.style.cssText = `left:${left}%;width:${size}px;height:${size * 1.35}px;--drift:${drift};--spin:${spin};animation-duration:${dur}s;animation-delay:-${delay}s;opacity:0;`;
    frag.appendChild(el);
  }
  container.appendChild(frag);
})();


/* ─────────────────────────────────────
   3. INTERSECTION OBSERVER – reveal
───────────────────────────────────── */
(function initReveal() {
  const targets = document.querySelectorAll(
    '.message__card, .closing__inner'
  );

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach(el => io.observe(el));
})();


/* ─────────────────────────────────────
   4. HERO NAME – staggered reveal
───────────────────────────────────── */
(function initNameReveal() {
  const nameEl = document.querySelector('.hero__name');
  if (!nameEl) return;

  const text = nameEl.textContent.trim();
  nameEl.textContent = '';
  const frag = document.createDocumentFragment();

  [...text].forEach((char, i) => {
    const span = document.createElement('span');
    span.textContent = char;
    span.style.cssText = `opacity:0;display:inline-block;filter:blur(12px);transform:translateY(25px) scale(0.95) rotate(-2deg);animation:letterReveal 1.2s cubic-bezier(0.16,1,0.3,1) ${0.2 + i * 0.12}s forwards;will-change:transform,opacity,filter;`;
    frag.appendChild(span);
  });
  nameEl.appendChild(frag);

  // Clean up will-change after animation is done (last letter + buffer)
  const lastDelay = (0.2 + (text.length - 1) * 0.12 + 1.4) * 1000;
  setTimeout(() => {
    nameEl.querySelectorAll('span').forEach(s => { s.style.willChange = 'auto'; });
  }, lastDelay);
})();


/* ─────────────────────────────────────
   5. SCROLL HINT – hide on first scroll
───────────────────────────────────── */
(function initScrollHint() {
  const hint = document.getElementById('scroll-hint');
  if (!hint) return;
  const hide = () => {
    hint.style.transition = 'opacity 0.6s ease';
    hint.style.opacity = '0';
    hint.style.pointerEvents = 'none';
    window.removeEventListener('scroll', hide);
  };
  window.addEventListener('scroll', hide, { passive: true });
})();


/* ─────────────────────────────────────
   6. MAGICAL BURST on button click
───────────────────────────────────── */
(function initMagicalBurst() {
  const btn = document.getElementById('btn-celebrate');
  const canvas = document.getElementById('rose-canvas');
  if (!btn || !canvas) return;

  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2 + 10;

  // Easing functions
  const easeOutBack = t => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const easeOutQuart = t => 1 - Math.pow(1 - t, 4);

  // Draw stem and leaf
  function drawStem(alpha, leafAlpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#2d5a27';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,40,0,0.4)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 2);
    ctx.quadraticCurveTo(cx - 6, cy + 30, cx + 2, cy + 72);
    ctx.stroke();

    // Leaf
    ctx.globalAlpha = leafAlpha * alpha;
    ctx.fillStyle = '#3a6b35';
    ctx.shadowColor = 'rgba(0,50,0,0.3)';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 42);
    ctx.quadraticCurveTo(cx + 22, cy + 32, cx + 26, cy + 18);
    ctx.quadraticCurveTo(cx + 10, cy + 36, cx + 2, cy + 42);
    ctx.fill();
    ctx.restore();
  }

  // Draw a single petal
  function drawPetal(angle, length, width, color, alpha, glowColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;

    const grad = ctx.createLinearGradient(0, 0, 0, -length);
    grad.addColorStop(0, color[0]);
    grad.addColorStop(0.5, color[1]);
    grad.addColorStop(1, color[2]);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-width, -length * 0.35, -width * 0.6, -length * 0.9, 0, -length);
    ctx.bezierCurveTo(width * 0.6, -length * 0.9, width, -length * 0.35, 0, 0);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  const LAYERS = [
    { n: 7, offset: 0,    len: 62, w: 18, delay: 0,    colors: ['#c0304a','#d4536a','#e87a90'], glow: '#c0304a' },
    { n: 6, offset: 0.45, len: 50, w: 14, delay: 0.18, colors: ['#9a1e30','#b83050','#d0587a'], glow: '#b83050' },
    { n: 5, offset: 0.2,  len: 34, w: 10, delay: 0.36, colors: ['#7a1020','#961828','#b83040'], glow: '#961828' },
    { n: 4, offset: 0.6,  len: 20, w: 7,  delay: 0.52, colors: ['#5a0a18','#780e20','#9a2030'], glow: '#5a0a18' },
  ];

  // Initial Closed Bud state
  function drawClosedBud() {
    ctx.clearRect(0, 0, W, H);
    drawStem(1, 1);
    
    // Draw closed bud (tight petals)
    drawPetal(0, 20, 10, ['#7a1020','#961828','#b83040'], 1, '#961828');
    drawPetal(Math.PI * 0.3, 18, 8, ['#5a0a18','#780e20','#9a2030'], 1, '#780e20');
    drawPetal(Math.PI * 1.8, 18, 8, ['#5a0a18','#780e20','#9a2030'], 1, '#780e20');
    
    // Sepals (green leaves holding the bud)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#2d5a27';
    // left sepal
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-15, -5, -12, -20);
    ctx.quadraticCurveTo(-5, -10, 0, 0);
    ctx.fill();
    // right sepal
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(15, -5, 12, -20);
    ctx.quadraticCurveTo(5, -10, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  
  // Draw immediately on load
  drawClosedBud();

  // ── state ───────────────────────────────────────────
  let bloomed    = false;   // has the full bloom played?
  let swirling   = false;   // is a swirl currently running?
  let baseAngle  = 0;       // accumulated rotation offset for swirl

  // ── full bloom (first click) ─────────────────────────
  function bloomRose() {
    if (bloomed) return;
    bloomed = true;
    canvas.dataset.bloomed = '1';

    const TOTAL_DUR = 3000;
    const start = performance.now();
    let animDone = false;

    function frame(now) {
      if (animDone) return;
      const elapsed = now - start;
      const globalT = Math.min(elapsed / TOTAL_DUR, 1);

      ctx.clearRect(0, 0, W, H);
      drawStem(1, 1);

      // Fade out bud sepals
      const sepalAlpha = Math.max(0, 1 - elapsed / 400);
      if (sepalAlpha > 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = `rgba(45, 90, 39, ${sepalAlpha})`;
        ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(-15,-5,-12,-20); ctx.quadraticCurveTo(-5,-10,0,0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(15,-5,12,-20);   ctx.quadraticCurveTo(5,-10,0,0);   ctx.fill();
        ctx.restore();
      }

      for (const layer of LAYERS) {
        const lt = Math.max(0, Math.min((elapsed - layer.delay * TOTAL_DUR) / (TOTAL_DUR * 0.55), 1));
        if (lt <= 0) continue;
        const scale = easeOutBack(lt);
        const alpha = easeOutQuart(lt);
        for (let i = 0; i < layer.n; i++) {
          drawPetal((i / layer.n) * Math.PI * 2 + layer.offset, layer.len * scale, layer.w * scale, layer.colors, alpha, layer.glow);
        }
      }

      const centreT = easeOutBack(Math.max(0, Math.min((elapsed - TOTAL_DUR * 0.55) / 700, 1)));
      if (centreT > 0) drawCentre(centreT);

      if (globalT >= 1) { animDone = true; idleGlow(now); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ── idle breathing loop ──────────────────────────────
  function idleGlow(startT) {
    function glowFrame(now) {
      if (swirling) return; // hand off to swirl
      const t = (now - startT) / 3000;
      redrawFull(baseAngle);
      // breathing glow
      ctx.save();
      ctx.globalAlpha = 0.08 + 0.06 * Math.sin(t * Math.PI * 2);
      const gg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 72);
      gg.addColorStop(0, '#e06080'); gg.addColorStop(1, 'transparent');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(cx, cy, 72, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      requestAnimationFrame(glowFrame);
    }
    requestAnimationFrame(glowFrame);
  }

  // ── petal swirl (repeat clicks) ──────────────────────
  function swirlPetals() {
    if (swirling) return;
    swirling = true;

    const DUR    = 1400;           // ms for one swirl cycle
    const SPIN   = Math.PI * 0.5; // how far petals rotate (90°)
    const start  = performance.now();
    const startAngle = baseAngle;

    function swirlFrame(now) {
      const elapsed = now - start;
      const t = Math.min(elapsed / DUR, 1);
      // ease in-out then bounce back slightly
      const smoothT = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; // ease-in-out quad

      const currentAngle = startAngle + SPIN * smoothT;
      baseAngle = currentAngle;

      redrawFull(currentAngle, 1 + 0.12 * Math.sin(t * Math.PI)); // slight bloom swell

      // breathing glow intensity pulses with spin
      ctx.save();
      ctx.globalAlpha = 0.12 + 0.14 * Math.sin(t * Math.PI);
      const gg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 74);
      gg.addColorStop(0, '#e06080'); gg.addColorStop(1, 'transparent');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      if (t < 1) { requestAnimationFrame(swirlFrame); return; }

      swirling = false;
      // resume idle glow
      idleGlow(now);
    }
    requestAnimationFrame(swirlFrame);
  }

  // ── helpers ──────────────────────────────────────────
  function drawCentre(scale) {
    ctx.save();
    ctx.globalAlpha = scale;
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 9 * scale);
    cg.addColorStop(0, '#f0c060'); cg.addColorStop(0.5, '#c9a040'); cg.addColorStop(1, '#8b1a28');
    ctx.shadowColor = '#e0a030'; ctx.shadowBlur = 15;
    ctx.beginPath(); ctx.arc(cx, cy, 9 * scale, 0, Math.PI * 2);
    ctx.fillStyle = cg; ctx.fill(); ctx.restore();
  }

  function redrawFull(angleOffset, petalScale) {
    petalScale = petalScale || 1;
    ctx.clearRect(0, 0, W, H);
    drawStem(1, 1);
    for (const layer of LAYERS) {
      for (let i = 0; i < layer.n; i++) {
        const angle = (i / layer.n) * Math.PI * 2 + layer.offset + angleOffset;
        drawPetal(angle, layer.len * petalScale, layer.w * petalScale, layer.colors, 1, layer.glow);
      }
    }
    drawCentre(1);
  }

  // ── DOM burst helpers (return element, caller batches) ─
  function createSpark(x, y) {
    const spark    = document.createElement('div');
    spark.className = 'spark-particle';
    const angle    = Math.random() * Math.PI * 2;
    const velocity = 80 + Math.random() * 250;
    const size     = 1 + Math.random() * 4;
    const hue      = Math.random() > 0.5 ? '348' : '45';
    spark.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:hsl(${hue},80%,70%);box-shadow:0 0 ${size * 4}px hsl(${hue},100%,60%);--tx:${Math.cos(angle) * velocity}px;--ty:${Math.sin(angle) * velocity - 100}px;`;
    return spark;
  }

  function createBigPetal(x, y) {
    const petal     = document.createElement('div');
    petal.className = 'burst-petal';
    const angle     = Math.random() * Math.PI * 2;
    const velocity  = 100 + Math.random() * 300;
    petal.style.cssText = `left:${x}px;top:${y}px;--tx:${Math.cos(angle) * velocity}px;--ty:${Math.sin(angle) * velocity - 150}px;--r:${Math.random() * 540 - 270}deg;`;
    return petal;
  }

  btn.addEventListener('click', () => {
    btn.style.transform = 'scale(0.9)';
    setTimeout(() => { btn.style.transform = 'scale(1.05)'; }, 150);
    setTimeout(() => { btn.style.transform = ''; }, 350);

    const rect = btn.getBoundingClientRect();
    const bcx = rect.left + rect.width / 2;
    const bcy = rect.top  + rect.height / 2;

    const flash = document.createElement('div');
    flash.className = 'screen-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 1800);

    btn.innerHTML = `love u <span class="btn-icon">✨</span>`;
    btn.style.background   = 'linear-gradient(135deg, rgba(201,64,96,0.95), rgba(139,26,40,1))';
    btn.style.boxShadow    = '0 0 50px rgba(201,64,96,0.8), 0 0 100px var(--accent)';
    btn.style.borderColor  = 'rgba(255,255,255,0.6)';

    if (!bloomed) {
      bloomRose();
    } else {
      swirlPetals();
    }

    // Batch-insert sparks & petals → only 2 reflows instead of 84
    const sparkFrag = document.createDocumentFragment();
    const petalFrag = document.createDocumentFragment();
    for (let i = 0; i < 60; i++) sparkFrag.appendChild(createSpark(bcx, bcy));
    for (let i = 0; i < 24; i++) petalFrag.appendChild(createBigPetal(bcx, bcy));
    document.body.appendChild(sparkFrag);
    document.body.appendChild(petalFrag);
    // Cleanup after animations finish
    setTimeout(() => document.querySelectorAll('.spark-particle').forEach(el => el.remove()), 2600);
    setTimeout(() => document.querySelectorAll('.burst-petal').forEach(el => el.remove()), 3600);
  });
})();


/* ─────────────────────────────────────
   7. CURSOR GLOW (desktop only)
───────────────────────────────────── */
(function initCursorGlow() {
  if (window.matchMedia('(pointer: coarse)').matches) return; // skip touch

  const glow = document.createElement('div');
  glow.style.cssText = `
    position: fixed;
    width: 280px;
    height: 280px;
    border-radius: 50%;
    pointer-events: none;
    z-index: 0;
    background: radial-gradient(circle, rgba(139,26,40,0.09) 0%, transparent 70%);
    transform: translate(-50%, -50%);
    transition: left 0.12s ease, top 0.12s ease;
    will-change: left, top;
  `;
  document.body.appendChild(glow);

  window.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top  = e.clientY + 'px';
  }, { passive: true });
})();
