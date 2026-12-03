/* =========================================================
   Atmosphere — wind, grass, dust, fireflies, curtain.

   The organising idea is that wind is a character: a single
   gust value drives the grass, the dust, the leaves and the
   nav mark together, so the page feels weather-driven rather
   than like a set of unrelated loops. Everything here is
   decorative and bails out entirely under reduced motion.
   ========================================================= */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 720;

  /* ---------------- Opening curtain ---------------- */
  const curtain = document.getElementById("curtain");
  if (curtain) {
    const lift = () => {
      curtain.classList.add("lifted");
      // the two cloud banks take 1.5s to clear the screen
      setTimeout(() => curtain.remove(), 1700);
    };
    if (reduceMotion) {
      curtain.remove();
    } else if (document.readyState === "complete") {
      setTimeout(lift, 260);
    } else {
      window.addEventListener("load", () => setTimeout(lift, 420));
      // never let a slow image hold the page hostage
      setTimeout(lift, 2600);
    }
  }

  if (reduceMotion) return;

  /* ---------------- Grass along the foot of the hero ----------------
     The field is cut into vertical columns. Each column sways on its own
     CSS animation, phase-shifted by its position, so a wave of wind visibly
     rolls across the meadow. Each column is also a spring the cursor can
     push (see "cursor wind" below). Every moving piece is a composited
     transform — nothing in the field is ever repainted. */
  const grass = document.getElementById("grass");
  let grassGust = null;
  let grassCols = [];
  if (grass) {
    const W = 1200;
    const H = 200;
    const COLS = small ? 8 : 16;
    const COUNT = small ? 30 : 64;
    const colW = W / COLS;
    const back = Array.from({ length: COLS }, () => []);
    const front = Array.from({ length: COLS }, () => []);

    for (let i = 0; i < COUNT; i++) {
      const x = (i / COUNT) * W + (Math.random() - 0.5) * 14;
      const isBack = i % 2 === 0;
      const h = (isBack ? 46 : 64) + Math.random() * (isBack ? 80 : 104);
      const lean = (Math.random() - 0.5) * 46;
      const width = (isBack ? 2.5 : 3.5) + Math.random() * 4.5;
      // roots sit at varying depths below the clip edge, so the bases never
      // line up into a visible straight seam across the page
      const root = H + 6 + Math.random() * 22;
      const shade = (isBack ? 0.16 : 0.3) + Math.random() * 0.34;
      const col = Math.min(COLS - 1, Math.max(0, Math.floor(x / colW)));
      (isBack ? back : front)[col].push(
        `<path d="M${x.toFixed(1)} ${root.toFixed(1)} Q ${(x + lean * 0.35).toFixed(1)} ${(H - h * 0.55).toFixed(1)} ${(x + lean).toFixed(1)} ${(H - h).toFixed(1)}" stroke="currentColor" stroke-opacity="${shade.toFixed(2)}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" fill="none"/>`
      );
    }

    const svg = (cls, c, paths) =>
      `<svg class="${cls}" viewBox="${(c * colW).toFixed(1)} 0 ${colW.toFixed(1)} ${H}" preserveAspectRatio="none" aria-hidden="true">${paths.join("")}</svg>`;

    grass.innerHTML = `<div class="grass-gust">${Array.from({ length: COLS }, (_, c) =>
      `<div class="gcol" style="--c:${c};left:${((c * 100) / COLS).toFixed(4)}%;width:${(100 / COLS).toFixed(4)}%">${svg("g-back", c, back[c])}${svg("g-front", c, front[c])}</div>`
    ).join("")}</div>`;
    grassGust = grass.firstElementChild;
    grassCols = Array.from(grass.querySelectorAll(".gcol")).map((el, i) => ({ el, i, a: 0, v: 0 }));
  }

  /* ---------------- Dust motes ---------------- */
  const dust = document.getElementById("dust");
  let dustDrift = null;
  if (dust) {
    // the wind transform rides on this wrapper, not the fixed container
    const drift = document.createElement("div");
    drift.className = "dust-drift";
    dust.appendChild(drift);
    dustDrift = drift;
    // the cursor's wind rides on its own wrapper, so it never fights the gusts
    const push = document.createElement("div");
    push.className = "dust-push";
    drift.appendChild(push);

    const COUNT = small ? 10 : 20;
    for (let i = 0; i < COUNT; i++) {
      const m = document.createElement("div");
      m.className = "mote";
      const size = 2 + Math.random() * 5;
      m.style.width = `${size}px`;
      m.style.height = `${size}px`;
      m.style.left = `${Math.random() * 100}%`;
      m.style.setProperty("--peak", (0.35 + Math.random() * 0.5).toFixed(2));
      m.style.animationDuration = `${18 + Math.random() * 26}s`;
      m.style.animationDelay = `${-Math.random() * 40}s`;
      drift.lastElementChild.appendChild(m);
    }
  }

  /* ---------------- Wind ----------------
     One gust strength, shared by the grass and the dust. Each gust is a Web
     Animation on a transform, so it runs on the compositor: the page around
     it is never restyled. */
  const streaks = document.getElementById("windStreaks");
  const GUST_MS = 4600;
  const ease = "cubic-bezier(.33, .68, .36, 1)";

  const blow = (strength) => {
    if (grassGust) {
      grassGust.animate(
        [
          { transform: "skewX(-0.5deg)" },
          { transform: `skewX(${(-7 * strength).toFixed(2)}deg)`, offset: 0.4 },
          { transform: "skewX(-0.5deg)" },
        ],
        { duration: GUST_MS, easing: ease }
      );
    }
    if (dustDrift) {
      dustDrift.animate(
        [
          { transform: "translate3d(4px, 0, 0)" },
          { transform: `translate3d(${Math.round(46 * strength)}px, 0, 0)`, offset: 0.4 },
          { transform: "translate3d(4px, 0, 0)" },
        ],
        { duration: GUST_MS, easing: ease }
      );
    }
  };

  const spawnStreaks = (strength) => {
    if (!streaks || small) return;
    const n = Math.round(1 + strength * 3);
    for (let i = 0; i < n; i++) {
      const s = document.createElement("div");
      s.className = "streak";
      s.style.top = `${8 + Math.random() * 78}%`;
      s.style.width = `${90 + Math.random() * 190}px`;
      s.style.animationDelay = `${Math.random() * 0.5}s`;
      s.style.animationDuration = `${1.2 + Math.random() * 0.8}s`;
      streaks.appendChild(s);
      setTimeout(() => s.remove(), 2600);
    }
  };

  let windTimer = null;
  const gust = () => {
    const strength = 0.45 + Math.random() * 0.55;
    blow(strength);
    spawnStreaks(strength);
    // the stillness between gusts is the point, not the gust itself
    windTimer = setTimeout(gust, 7000 + Math.random() * 9000);
  };

  windTimer = setTimeout(gust, 2600);

  // don't animate weather nobody is watching
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(windTimer);
      windTimer = null;
    } else if (!windTimer) {
      windTimer = setTimeout(gust, 1800);
    }
  });

  /* ---------------- Cursor wind ----------------
     Your pointer is the wind. Moving it sideways pushes the dust and the
     falling leaves; sweeping it through the meadow parts the grass, which
     springs back and settles with a little wobble. One rAF loop, awake only
     while something is still moving; it writes transforms and nothing else. */
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && (grassCols.length || dustDrift)) {
    const dustPush = dust && dust.querySelector(".dust-push");
    let leafPush = null;
    let px = -1e5, py = -1e5;
    let lastX = null, lastT = 0;
    let vx = 0;                 // smoothed horizontal speed, px per ms
    let push = 0, pushV = 0;    // shared drift for dust and leaves, px
    let raf = 0;

    const clamp = (n, lo, hi) => (n < lo ? lo : n > hi ? hi : n);

    const step = () => {
      raf = 0;
      let busy = false;
      vx *= 0.9;
      if (Math.abs(vx) > 0.004) busy = true;

      if (grassCols.length) {
        const r = grass.getBoundingClientRect();
        const visible = r.bottom > 0 && r.top < window.innerHeight;
        // how close the pointer is to the meadow, 0..1
        const nearY = py < r.top - 220 || py > r.bottom + 60 ? 0
          : py < r.top ? 1 - (r.top - py) / 220 : 1;
        const colW = r.width / grassCols.length;
        for (const c of grassCols) {
          const dx = r.left + (c.i + 0.5) * colW - px;
          const fall = nearY * Math.exp(-(dx * dx) / 26000);       // ~115px reach
          // lean with the motion, and part away from where the pointer is
          const target = clamp(vx * 16 * fall + Math.sign(dx) * fall * 9, -26, 26);
          c.v = (c.v + (target - c.a) * 0.14) * 0.8;
          c.a += c.v;
          if (Math.abs(c.a) > 0.04 || Math.abs(c.v) > 0.04) busy = true;
          if (visible) c.el.style.transform = `skewX(${(-c.a).toFixed(2)}deg)`;
        }
      }

      // dust and leaves drift a little behind the hand, then ease home
      const pushTarget = clamp(vx * 70, -70, 70);
      pushV = (pushV + (pushTarget - push) * 0.05) * 0.86;
      push += pushV;
      if (Math.abs(push) > 0.1 || Math.abs(pushV) > 0.1) busy = true;
      const t = `translate3d(${push.toFixed(1)}px, 0, 0)`;
      if (dustPush) dustPush.style.transform = t;
      leafPush = leafPush || document.querySelector(".leaf-push");
      if (leafPush) leafPush.style.transform = t;

      if (busy) raf = requestAnimationFrame(step);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(step); };

    window.addEventListener("pointermove", (e) => {
      if (lastX !== null) {
        const dt = Math.max(8, e.timeStamp - lastT);
        vx = vx * 0.65 + ((e.clientX - lastX) / dt) * 0.35;
      }
      lastX = e.clientX;
      lastT = e.timeStamp;
      px = e.clientX;
      py = e.clientY;
      wake();
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
      px = py = -1e5;
      lastX = null;
      wake();
    });
  }

})();
