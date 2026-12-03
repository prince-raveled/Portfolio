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
      // stop the leaf animating once it is out of sight
      setTimeout(() => curtain.remove(), 1200);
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
     Blades are generated rather than hand-drawn so each one can carry
     its own period and phase — a hand-drawn strip sways as one slab,
     which reads as fabric instead of grass. */
  const grass = document.getElementById("grass");
  let grassGust = null;
  if (grass) {
    const W = 1200;
    const H = 200;
    const COUNT = small ? 26 : 46;
    // three layers, each swaying as one composited plane at its own pace
    const layers = [[], [], []];

    for (let i = 0; i < COUNT; i++) {
      const x = (i / COUNT) * W + (Math.random() - 0.5) * 14;
      const h = 58 + Math.random() * 108;          // blade height
      const lean = (Math.random() - 0.5) * 46;     // how far the tip leans
      const width = 3 + Math.random() * 5;
      // roots sit at varying depths below the clip edge, so the bases never
      // line up into a visible straight seam across the page
      const root = H + 6 + Math.random() * 22;
      // stroke is currentColor so the whole field can re-tint per theme
      const shade = 0.24 + Math.random() * 0.4;

      layers[i % 3].push(
        `<path d="M${x.toFixed(1)} ${root.toFixed(1)} Q ${(x + lean * 0.35).toFixed(1)} ${(H - h * 0.55).toFixed(1)} ${(x + lean).toFixed(1)} ${(H - h).toFixed(1)}"
           stroke="currentColor" stroke-opacity="${shade.toFixed(2)}" stroke-width="${width.toFixed(1)}"
           stroke-linecap="round" fill="none"/>`
      );
    }

    grass.innerHTML =
      `<div class="grass-gust">${layers
        .map((paths) => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${paths.join("")}</svg>`)
        .join("")}</div>`;
    grassGust = grass.firstElementChild;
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
      drift.appendChild(m);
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

})();
