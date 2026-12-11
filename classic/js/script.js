/* =========================================================
   Prince Kumar — Ghibli Resume · motion layer
   No libraries. Scrolling is the browser's own, scroll-linked
   motion is CSS (scroll-driven animations, compositor thread),
   and reveals use one IntersectionObserver. Nothing here runs
   on every scroll frame except a cheap class toggle.
   ========================================================= */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(hover: none)").matches;

  // Native smooth scrolling; CSS scroll-padding-top keeps targets clear of the nav.
  const scrollToTarget = (target) => {
    const behavior = reduceMotion ? "auto" : "smooth";
    if (typeof target === "string") document.querySelector(target)?.scrollIntoView({ behavior });
    else window.scrollTo({ top: 0, behavior });
  };

  /* ------------------------------------------------------------------
     1b. Lazy backgrounds
         A background-image in an inline style is fetched while the page is
         still parsing. The three interlude bands are ~750 KB and sit several
         screens down, so they wait in data-bg until the band is close.
     ------------------------------------------------------------------ */
  const lazyBgs = Array.from(document.querySelectorAll("[data-bg]"));
  const loadBg = (el) => {
    if (!el.dataset.bg) return;
    el.style.backgroundImage = `url('${el.dataset.bg}')`;
    delete el.dataset.bg;
  };
  if ("IntersectionObserver" in window && lazyBgs.length) {
    const bgObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          loadBg(e.target);
          obs.unobserve(e.target);
        });
      },
      // start fetching well before it scrolls in, so nothing pops
      { rootMargin: "800px 0px" }
    );
    lazyBgs.forEach((el) => bgObs.observe(el));

    // Safety net. An observer that never fires would leave these bands blank
    // forever, which is far worse than loading them a moment early — so once
    // the page has settled, pick up anything still waiting.
    const sweep = () => setTimeout(() => lazyBgs.forEach(loadBg), 2500);
    if (document.readyState === "complete") sweep();
    else window.addEventListener("load", sweep, { once: true });
  } else {
    lazyBgs.forEach(loadBg);
  }

  /* ------------------------------------------------------------------
     2. Split headings for the mask reveal.
        Characters are inline-block so they can animate individually —
        which means the browser would happily break a line *inside* a
        word. Wrapping each word in a nowrap span keeps words whole.
     ------------------------------------------------------------------ */
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  document.querySelectorAll("[data-split]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    let i = 0;
    el.innerHTML = words
      .map((word) => {
        const chars = Array.from(word)
          .map((c) => `<span class="ch" style="--i:${i++}"><span class="ch-i">${esc(c)}</span></span>`)
          .join("");
        return `<span class="word">${chars}</span>`;
      })
      .join(" ");
  });

  // Quotes under the photo bands ink in word by word with the scroll (CSS).
  document.querySelectorAll("[data-words]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w, i) => `<span class="qw" style="--i:${i}">${esc(w)}</span>`)
      .join(" ");
  });

  /* ------------------------------------------------------------------
     3. Reveal on enter — GSAP where available, IO otherwise
     ------------------------------------------------------------------ */
  const revealTargets = document.querySelectorAll("[data-split], [data-fade], [data-rise], .timeline-item, #timeline, #cgpaDial");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    revealTargets.forEach((el) => io.observe(el));
  }

  // stagger siblings that share a parent so groups cascade rather than pop
  const groups = new Map();
  document.querySelectorAll("[data-rise], [data-fade]").forEach((el) => {
    const p = el.parentElement;
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(el);
  });
  groups.forEach((els) => {
    els.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i * 80, 400)}ms`;
    });
  });

  /* ------------------------------------------------------------------
     4. Scroll-linked motion (interludes, hero exit, timeline line) lives in
        style.css as scroll-driven animations. Nothing to do here.
     ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------
     5. CGPA counter
     ------------------------------------------------------------------ */
  const dial = document.getElementById("cgpaDial");
  const numEl = document.getElementById("cgpaNum");
  const dialFg = dial && dial.querySelector(".dial-fg");
  if (dial && numEl && dialFg) {
    const target = 8.49;
    const CIRC = 2 * Math.PI * 52; // r = 52 in the SVG viewBox
    let counted = false;

    const paint = (value) => {
      numEl.textContent = value.toFixed(2);
      dialFg.style.strokeDashoffset = String(CIRC - CIRC * (value / 10));
    };

    const run = () => {
      if (counted) return;
      counted = true;
      if (reduceMotion) { paint(target); return; }
      const start = performance.now();
      const dur = 1600;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        paint(target * eased);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          run();
          obs.disconnect();
        });
      },
      { threshold: 0.35 }
    ).observe(dial);
  }

  /* ------------------------------------------------------------------
     6. Nav: scroll state, active link, burger, smooth anchors
     ------------------------------------------------------------------ */
  const nav = document.getElementById("nav");
  const navBurger = document.getElementById("navBurger");
  const navLinks = document.getElementById("navLinks");
  const navAnchors = Array.from(navLinks.querySelectorAll("a"));

  const setMenu = (open) => {
    navBurger.classList.toggle("open", open);
    navLinks.classList.toggle("open", open);
    navBurger.setAttribute("aria-expanded", String(open));
    navBurger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  navBurger.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));

  navAnchors.forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (href && href.startsWith("#")) {
        e.preventDefault();
        scrollToTarget(href);
      }
      setMenu(false);
    });
  });

  document.querySelectorAll('.btn-pill[href^="#"], .scroll-cue[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      scrollToTarget(a.getAttribute("href"));
    });
  });

  const spySections = Array.from(document.querySelectorAll("main > section[id], .hero, footer[id]"));
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navAnchors.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    spySections.forEach((s) => s.id && spy.observe(s));
  }

  /* ------------------------------------------------------------------
     7. One scroll pass
        The nav state, the progress rail and the back-to-top button used to
        listen for scroll separately, each reading layout on every event.
        They now share a single rAF-throttled pass: read everything once,
        then write, so a scroll costs one frame of work instead of three.
     ------------------------------------------------------------------ */
  // the rail is CSS-driven where scroll timelines exist; script only fills in
  const rail = CSS.supports?.("animation-timeline: scroll()") ? null : document.getElementById("scrollRail");
  const totoroTop = document.getElementById("totoroTop");
  const heroEl = document.getElementById("hero");

  let scrollTicking = false;
  let cachedMax = 0;
  let cachedHeroH = 0;

  const measure = () => {
    cachedMax = document.documentElement.scrollHeight - window.innerHeight;
    cachedHeroH = heroEl ? heroEl.offsetHeight : 0;
  };

  const onScrollFrame = () => {
    const y = window.scrollY;
    nav.classList.toggle("scrolled", y > 40);
    if (rail) rail.style.transform = `scaleY(${cachedMax > 0 ? Math.min(1, y / cachedMax).toFixed(4) : 0})`;
    if (totoroTop) totoroTop.classList.toggle("visible", y > cachedHeroH * 0.6);
    scrollTicking = false;
  };

  const requestScrollFrame = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(onScrollFrame);
  };

  measure();
  onScrollFrame();
  window.addEventListener("load", () => { measure(); requestScrollFrame(); });
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => { measure(); requestScrollFrame(); }).observe(document.body);
  }
  document.addEventListener("scroll", requestScrollFrame, { passive: true });
  window.addEventListener("resize", () => {
    measure();
    requestScrollFrame();
  });

  /* ------------------------------------------------------------------
     8. Theme toggle (day / dusk)
     ------------------------------------------------------------------ */
  const themeToggle = document.getElementById("themeToggle");
  const root = document.documentElement;
  const applyTheme = (theme) => {
    // the two sky tiles cross-fade in CSS off [data-theme]; JS only keeps the
    // button's accessible state in sync
    root.setAttribute("data-theme", theme);
    const dusk = theme === "dusk";
    themeToggle.setAttribute("aria-pressed", String(dusk));
    themeToggle.setAttribute("aria-label", dusk ? "Switch to day theme" : "Switch to dusk theme");
  };
  const savedTheme = (() => {
    try { return localStorage.getItem("pk-theme"); } catch (e) { return null; }
  })();
  applyTheme(savedTheme === "dusk" ? "dusk" : "day");

  // Night spreads out from the toggle (and day back in) as a growing circle.
  // A view transition snapshots both themes and the GPU just reveals one
  // over the other, so the swap stays smooth however much is on screen.
  themeToggle.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dusk" ? "day" : "dusk";
    const commit = () => {
      applyTheme(next);
      try { localStorage.setItem("pk-theme", next); } catch (e) { /* ignore */ }
    };
    if (!document.startViewTransition || reduceMotion) { commit(); return; }

    const r = themeToggle.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.classList.add("theme-switching");
    const vt = document.startViewTransition(commit);
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 1100, easing: "cubic-bezier(.7, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
    vt.finished.finally(() => root.classList.remove("theme-switching"));
  });

  /* ------------------------------------------------------------------
     9. Card tilt
     ------------------------------------------------------------------ */
  if (!isTouch && !reduceMotion) {
    document.querySelectorAll(".project-card, .skills-grid .card").forEach((card) => {
      // mousemove fires far more often than the screen refreshes, so cache the
      // rect on enter and write the transform at most once per frame
      let rect = null;
      let pending = false;
      let px = 0;
      let py = 0;

      const paint = () => {
        pending = false;
        if (!rect) return;
        const x = (px - rect.left) / rect.width - 0.5;
        const y = (py - rect.top) / rect.height - 0.5;
        card.style.transform =
          `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-4px)`;
      };

      card.addEventListener("mouseenter", () => { rect = card.getBoundingClientRect(); });
      card.addEventListener("mousemove", (e) => {
        px = e.clientX;
        py = e.clientY;
        if (pending) return;
        pending = true;
        requestAnimationFrame(paint);
      });
      card.addEventListener("mouseleave", () => {
        rect = null;
        card.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------
     10. Horizontal tracks (film strip + certificate reel) — drag to pan
     ------------------------------------------------------------------ */
  // The certificates strip scrolls natively (overflow-x) — it used to have a
  // GSAP scroll tween AND this drag handler both writing transform, which
  // meant a drag was wiped out by the next scroll. Native scrolling also gets
  // touch momentum, trackpad gestures and keyboard for free.
  document.getElementById("reelTrack")
    ?.addEventListener("dragstart", (e) => e.preventDefault());

  /* ------------------------------------------------------------------
     10b. Camera roll — a genuinely endless carousel

     The strip is cloned until it covers more than two viewports, then the
     offset wraps by exactly one set width. Because every set is identical,
     the wrap is invisible: the frame leaving on the left is the same one
     arriving on the right. Drift, drag and momentum all feed one offset.
     ------------------------------------------------------------------ */
  const filmTrack = document.getElementById("filmTrack");
  const filmStrip = document.getElementById("filmstrip");

  if (filmTrack && filmStrip && filmTrack.children.length) {
    const DRIFT = 42;                                  // px per second
    const originals = Array.from(filmTrack.children);
    let setWidth = 0;
    let offset = 0;
    let paused = false;
    let dragging = false;
    let pointerId = null;
    let lastPointerX = 0;
    let velocity = 0;
    let moved = 0;
    let rafId = null;
    let lastFrame = performance.now();

    const appendSet = () => {
      const frag = document.createDocumentFragment();
      originals.forEach((el) => {
        const clone = el.cloneNode(true);
        clone.setAttribute("data-clone", "");
        clone.setAttribute("aria-hidden", "true");
        clone.setAttribute("tabindex", "-1");
        clone.querySelectorAll("img").forEach((img) => { img.loading = "lazy"; });
        frag.appendChild(clone);
      });
      filmTrack.appendChild(frag);
    };

    // Read the repeat period straight off the layout: the distance from the
    // first frame to its first clone. Summing widths + gap by hand got this
    // wrong, because the frame width is a clamp() of the viewport.
    const measurePeriod = () => {
      const first = filmTrack.children[0];
      const firstClone = filmTrack.children[originals.length];
      if (!first || !firstClone) return 0;
      const d = firstClone.offsetLeft - first.offsetLeft;
      return isFinite(d) && d > 1 ? d : 0;
    };

    const rebuild = () => {
      filmTrack.querySelectorAll("[data-clone]").forEach((n) => n.remove());
      appendSet();
      setWidth = measurePeriod();
      if (!setWidth) return;

      // enough copies to always cover the viewport plus a set to wrap into
      const need = Math.ceil((window.innerWidth * 2) / setWidth) + 1;
      for (let c = 1; c < need; c++) appendSet();

      // keep the current position meaningful across a rebuild
      offset = -(((-offset % setWidth) + setWidth) % setWidth);
      measureCurve();
    };

    /* Curved screen: every frame turns to face the centre and the edges sit
       closer to you, like an IMAX screen wrapping round the room. Centres
       are cached here, so the per-frame work is arithmetic plus two style
       writes on the handful of frames actually in view. */
    let curve = [];
    let stripHalf = 1;
    const curveOn = !reduceMotion;
    function measureCurve() {
      stripHalf = Math.max(1, filmStrip.clientWidth / 2);
      curve = Array.from(filmTrack.children).map((el) => ({
        el,
        c: el.offsetLeft + el.offsetWidth / 2,
        last: "",
      }));
    }
    const bend = () => {
      for (const f of curve) {
        const n = (f.c + offset - stripHalf) / stripHalf;    // -1 left edge … 1 right edge
        if (n < -1.8 || n > 1.8) continue;
        const k = Math.max(-1.4, Math.min(1.4, n));
        const rot = `y ${(-k * 32).toFixed(2)}deg`;
        if (rot === f.last) continue;
        f.last = rot;
        f.el.style.rotate = rot;
        f.el.style.translate = `0 0 ${(k * k * 120).toFixed(1)}px`;
      }
    };

    const wrap = () => {
      if (!setWidth) return;
      // Only at the moment of wrapping — roughly once per lap — re-read the
      // period. If anything changed the layout without us hearing about it,
      // this self-corrects on the next lap instead of jumping forever.
      if (offset <= -setWidth || offset > 0) {
        setWidth = measurePeriod() || setWidth;
        while (offset <= -setWidth) offset += setWidth;
        while (offset > 0) offset -= setWidth;
      }
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      if (dragging) {
        // position is driven by the pointer; nothing to integrate
      } else {
        if (Math.abs(velocity) > 1) {
          offset += velocity * dt;
          velocity *= 0.94;                            // friction after a flick
        } else {
          velocity = 0;
          if (!paused && !reduceMotion) offset -= DRIFT * dt;
        }
      }

      wrap();
      filmTrack.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
      if (curveOn) bend();
      rafId = requestAnimationFrame(frame);
    };

    /* --- drag --- */
    // -webkit-user-drag is not honoured everywhere (Firefox), so refuse the
    // native drag outright as well
    filmTrack.addEventListener("dragstart", (e) => e.preventDefault());

    filmTrack.addEventListener("pointerdown", (e) => {
      dragging = true;
      moved = 0;
      velocity = 0;
      lastPointerX = e.clientX;
      pointerId = e.pointerId;
      filmTrack.setPointerCapture(pointerId);
      filmTrack.classList.add("dragging");
    });

    filmTrack.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      moved += Math.abs(dx);
      offset += dx;
      velocity = dx * 45;                              // carry the throw
      wrap();
      filmTrack.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
      if (curveOn) bend();
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      filmTrack.classList.remove("dragging");
    };
    filmTrack.addEventListener("pointerup", endDrag);
    filmTrack.addEventListener("pointercancel", endDrag);

    // a drag must not open the lightbox
    filmTrack.addEventListener("click", (e) => {
      if (moved > 6) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    /* --- pause while it is being looked at --- */
    filmStrip.addEventListener("pointerenter", () => { paused = true; });
    filmStrip.addEventListener("pointerleave", () => { paused = false; });

    /* --- only run while on screen --- */
    const start = () => {
      if (rafId) return;
      lastFrame = performance.now();
      rafId = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = null;
    };

    rebuild();

    // The wrap distance has to match the live layout exactly — a stale value
    // makes the strip jump mid-loop. A ResizeObserver on one frame catches
    // every cause of a width change (viewport, zoom, font swap, late images),
    // not just the window resize event.
    if ("ResizeObserver" in window) {
      let lastFrameWidth = originals[0].getBoundingClientRect().width;
      const ro = new ResizeObserver(() => {
        const w = originals[0].getBoundingClientRect().width;
        if (Math.abs(w - lastFrameWidth) < 0.5) return;
        lastFrameWidth = w;
        rebuild();
      });
      ro.observe(originals[0]);
    }
    window.addEventListener("load", rebuild);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => entries.forEach((en) => (en.isIntersecting ? start() : stop())),
        { rootMargin: "200px 0px" }
      ).observe(filmStrip);
    } else {
      start();
    }
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rebuild, 180);
    });
  }

  /* ------------------------------------------------------------------
     11. Lightbox
     ------------------------------------------------------------------ */
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxCaption = document.getElementById("lightboxCaption");

  let lastFocus = null;
  const isOpen = () => lightbox.classList.contains("open");

  const openLightbox = (src, alt, caption) => {
    lastFocus = document.activeElement;
    lightboxImg.removeAttribute("style");
    lightboxImg.src = src;
    lightboxImg.alt = alt || "Preview";
    lightboxCaption.textContent = caption || "";
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    lightbox.inert = false;
    document.body.classList.add("no-scroll");
    lightboxClose.focus({ preventScroll: true });

    // Never blow an image up more than 2x its own pixels. The certificate
    // scans are only ~470px wide, and stretching them to the full 1100px
    // panel turned "view" into an unreadable blur.
    const capUpscale = () => {
      if (!lightboxImg.naturalWidth) return;
      lightboxImg.style.maxWidth = `min(92vw, 1100px, ${lightboxImg.naturalWidth * 2}px)`;
    };
    if (lightboxImg.complete) capUpscale();
    else lightboxImg.addEventListener("load", capUpscale, { once: true });
  };
  const closeLightbox = () => {
    if (!isOpen()) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightbox.inert = true;
    document.body.classList.remove("no-scroll");
    lastFocus?.focus?.({ preventScroll: true });
  };

  document.querySelectorAll(".cert-thumb").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLightbox(btn.getAttribute("data-src"), btn.querySelector("img")?.alt);
    });

    // A certificate slot whose file isn't on disk yet removes itself, so the
    // reel never shows a broken frame and a newly dropped-in file just appears.
    const img = btn.querySelector("img");
    if (!img) return;
    const drop = () => btn.remove();
    if (img.complete && img.naturalWidth === 0) drop();
    else img.addEventListener("error", drop, { once: true });
  });

  // delegated, because the carousel clones its frames to loop endlessly and
  // the clones would otherwise have no handler
  document.getElementById("filmstrip")?.addEventListener("click", (e) => {
    const frame = e.target.closest(".film-frame");
    if (!frame) return;
    openLightbox(
      frame.getAttribute("data-src"),
      frame.querySelector("img")?.alt,
      frame.querySelector("figcaption")?.textContent.trim()
    );
  });
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  // keyboard: open a focused camera-roll frame; Escape closes whatever is open
  document.getElementById("filmstrip")?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const frame = e.target.closest(".film-frame");
    if (!frame) return;
    e.preventDefault();
    frame.click();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (isOpen()) closeLightbox();
    else if (navLinks.classList.contains("open")) { setMenu(false); navBurger.focus(); }
  });

  /* ------------------------------------------------------------------
     12. Back to top
     ------------------------------------------------------------------ */
  // visibility is handled by the shared scroll pass above
  totoroTop.addEventListener("click", () => scrollToTarget(0));

  /* ------------------------------------------------------------------
     13. Ambient particles
     ------------------------------------------------------------------ */
  const leafSVG = (color) =>
    `<svg viewBox="0 0 24 24" fill="${color}"><path d="M12 2C6 2 2 8 2 14c4 0 8-2 10-6 0 5-3 9-8 10 2 1 4 1 6 1 6 0 10-6 10-13 0-1.5-.3-3-1-4-1.8 1.2-3.9 2-6 2z"/></svg>`;
  const leafColors = ["#7f9c53", "#5f8443", "#a8894a", "#4c7340"];

  const leavesHost = document.getElementById("leaves");
  let leavesContainer = null;
  if (leavesHost && !reduceMotion) {
    leavesContainer = document.createElement("div");
    leavesContainer.className = "leaf-push";
    leavesHost.appendChild(leavesContainer);
  }
  if (leavesContainer) {
    const LEAF_COUNT = window.innerWidth < 640 ? 5 : 11;
    for (let i = 0; i < LEAF_COUNT; i++) {
      const leaf = document.createElement("div");
      leaf.className = "leaf";
      leaf.innerHTML = leafSVG(leafColors[i % leafColors.length]);
      leaf.style.left = `${Math.random() * 100}%`;
      const size = 11 + Math.random() * 12;
      leaf.style.width = `${size}px`;
      leaf.style.height = `${size}px`;
      leaf.style.animationDuration = `${16 + Math.random() * 18}s`;
      leaf.style.animationDelay = `${Math.random() * -34}s`;
      leavesContainer.appendChild(leaf);
    }
  }

  const sootContainer = document.getElementById("soots");
  if (sootContainer && !reduceMotion) {
    [
      { top: "78%", left: "5%" },
      { top: "86%", left: "89%" },
      { top: "20%", left: "93%" },
      { top: "58%", left: "3%" },
    ].forEach((pos, i) => {
      const soot = document.createElement("div");
      soot.className = "soot";
      soot.style.top = pos.top;
      soot.style.left = pos.left;
      soot.style.animationDuration = `${3 + (i % 3)}s`;
      soot.style.animationDelay = `${i * 0.45}s`;
      soot.style.opacity = "0.4";
      sootContainer.appendChild(soot);
    });
  }
  /* ------------------------------------------------------------------
     15. Your name catches the wind
         Letters near the pointer lift and tip in the direction it is
         moving, then spring back. Positions come from offsetLeft/Top (layout,
         unaffected by our own transforms), so there is no feedback loop and
         no layout read beyond one rect per frame.
     ------------------------------------------------------------------ */
  const heroTitle = document.querySelector(".hero-title");
  if (heroTitle && !reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const letters = Array.from(heroTitle.querySelectorAll(".ch")).map((el) => ({ el, y: 0, vy: 0, r: 0, vr: 0, cx: 0, cy: 0 }));
    const host = heroTitle.closest(".hero-copy") || heroTitle.parentElement;
    let measured = false;
    const measureLetters = () => {
      letters.forEach((l) => {
        let x = 0, y = 0, n = l.el;
        while (n && n !== host) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        l.cx = x + l.el.offsetWidth / 2;
        l.cy = y + l.el.offsetHeight / 2;
      });
      measured = true;
    };
    window.addEventListener("resize", () => { measured = false; });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measured = false; });

    let px = -1e5, py = -1e5, lastX = null, lastT = 0, vx = 0, raf = 0;
    const tick = () => {
      raf = 0;
      if (!measured) measureLetters();
      const hr = host.getBoundingClientRect();
      vx *= 0.88;
      let busy = Math.abs(vx) > 0.004;
      for (const l of letters) {
        const dx = hr.left + l.cx - px;
        const dy = hr.top + l.cy - py;
        const f = Math.exp(-(dx * dx + dy * dy) / 16000);           // ~90px reach
        const ty = -f * 16;
        const tr = Math.max(-22, Math.min(22, vx * 30 * f)) + (dx > 0 ? 4 : -4) * f;
        l.vy = (l.vy + (ty - l.y) * 0.16) * 0.76; l.y += l.vy;
        l.vr = (l.vr + (tr - l.r) * 0.14) * 0.76; l.r += l.vr;
        if (Math.abs(l.y) > 0.05 || Math.abs(l.vy) > 0.05 || Math.abs(l.r) > 0.05) busy = true;
        l.el.style.transform = `translate3d(0, ${l.y.toFixed(2)}px, 0) rotate(${l.r.toFixed(2)}deg)`;
      }
      if (busy) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener("pointermove", (e) => {
      if (lastX !== null) vx = vx * 0.6 + ((e.clientX - lastX) / Math.max(8, e.timeStamp - lastT)) * 0.4;
      lastX = e.clientX; lastT = e.timeStamp; px = e.clientX; py = e.clientY;
      if (py < window.innerHeight * 1.1) wake();
    }, { passive: true });
  }
})();

/* Résumé menu: a <details>, so it works without script; this only closes it
   on a click elsewhere or Escape, like any other menu. */
(() => {
  const menus = document.querySelectorAll(".resume-menu");
  if (!menus.length) return;
  document.addEventListener("click", (e) => {
    menus.forEach((m) => { if (m.open && !m.contains(e.target)) m.open = false; });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    menus.forEach((m) => {
      if (!m.open) return;
      m.open = false;
      m.querySelector("summary")?.focus();
    });
  });
})();
