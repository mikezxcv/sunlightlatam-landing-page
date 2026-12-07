import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const $$ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll<T>(selector) as NodeListOf<T>);

/* ----------------------------------------------------------------------------
 * Cabecera: estado al desplazarse y ocultar al bajar / mostrar al subir.
 * -------------------------------------------------------------------------- */
function initHeader(getScroll: () => number) {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;
  const call = document.querySelector<HTMLElement>("[data-call]");
  const hasHero = Boolean(document.querySelector("[data-hero]"));
  let last = getScroll();
  const update = () => {
    const y = getScroll();
    call?.toggleAttribute("data-away", hasHero && y < window.innerHeight * 0.45);
    header.toggleAttribute("data-scrolled", y > 40);
    const menuOpen = document.querySelector("#menu-movil:popover-open");
    header.toggleAttribute("data-hidden", !menuOpen && y > 240 && y > last && !header.matches(":focus-within"));
    last = y;
  };
  update();
  return update;
}

/* ----------------------------------------------------------------------------
 * Menú móvil (Popover API): detiene el scroll suave mientras está abierto.
 * -------------------------------------------------------------------------- */
function initMenu(lenis?: Lenis) {
  const menu = document.querySelector<HTMLElement>("#menu-movil");
  if (!menu) return;
  menu.addEventListener("toggle", (event) => {
    const open = (event as ToggleEvent).newState === "open";
    document.querySelectorAll('[popovertarget="menu-movil"]').forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (open) lenis?.stop(); else lenis?.start();
    if (open && !reduceMotion) {
      gsap.fromTo($$("[data-menu-item]", menu), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.05, delay: 0.1 });
    }
  });
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.hidePopover()));
}

/* ----------------------------------------------------------------------------
 * Divide un titular en palabras manteniendo los elementos en línea.
 * -------------------------------------------------------------------------- */
function splitWords(el: HTMLElement) {
  if (el.dataset.splitDone) return $$(".split-inner", el);
  const label = el.textContent?.replace(/\s+/g, " ").trim();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const part of (node.textContent ?? "").split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { fragment.append(" "); continue; }
      const outer = document.createElement("span");
      const inner = document.createElement("span");
      outer.className = "split-word";
      inner.className = "split-inner";
      inner.textContent = part;
      outer.append(inner);
      fragment.append(outer);
    }
    node.replaceWith(fragment);
  }
  if (label && !el.querySelector("a, button")) {
    el.setAttribute("aria-label", label);
    Array.from(el.children).forEach((child) => child.setAttribute("aria-hidden", "true"));
  }
  el.dataset.splitDone = "true";
  return $$(".split-inner", el);
}

/* ----------------------------------------------------------------------------
 * Intro del hero: horizonte que sube, sol que amanece y titular por palabras.
 * -------------------------------------------------------------------------- */
function initHero() {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (!hero) return;
  const title = hero.querySelector<HTMLElement>("[data-split]");
  const words = title ? splitWords(title) : [];
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.from("[data-hero-horizon]", { yPercent: 18, duration: 2.4 }, 0)
    .from("[data-hero-sun]", { scale: 0.25, opacity: 0, duration: 2.6 }, 0.15)
    .from("[data-hero-flare]", { scaleX: 0, opacity: 0, duration: 2.2 }, 0.5)
    .from(words, { yPercent: 115, rotate: 4, duration: 1.4, stagger: 0.07 }, 0.35)
    .from($$("[data-hero-fade]", hero), { y: 24, opacity: 0, duration: 1.2, stagger: 0.08 }, 0.9);

  // Al desplazarse el amanecer se expande: el hero queda fijo sobre una pista extra
  // (si cabe en la pantalla) mientras el sol sube y crece hasta llenar el cielo, el
  // horizonte se hunde y se ensancha, las órbitas se abren y la luz se vuelve cálida.
  // Se anima el contenedor de cada capa (no el mismo elemento que la entrada) para
  // que, al volver arriba, el hero recupere exactamente el estado final de la intro.
  const frameEl = hero.closest<HTMLElement>("[data-hero-frame]");
  const runway = frameEl?.querySelector<HTMLElement>("[data-hero-runway]");
  const setPin = () => frameEl?.toggleAttribute("data-pin", hero.offsetHeight <= window.innerHeight * 1.05);
  setPin();
  ScrollTrigger.addEventListener("refreshInit", setPin);

  const horizon = hero.querySelector<HTMLElement>("[data-hero-horizon-layer]");
  const vh = () => window.innerHeight;
  const small = () => window.innerWidth < 768;
  const frame = () => (window.innerWidth < 640 ? 10 : 16);
  const scroll = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: hero, start: "top top", invalidateOnRefresh: true, scrub: 0.5,
      // Con pista: la expansión ocupa la pista y termina cuando el hero empieza a irse.
      end: () => (runway?.offsetHeight ? `+=${runway.offsetHeight + hero.offsetHeight * 0.3}` : "bottom top"),
      onUpdate: (self) => hero.dispatchEvent(new CustomEvent("hero:progress", { detail: self.progress })),
    },
  });
  scroll.fromTo(hero, { clipPath: "inset(0px 0px 0px 0px round 0px)" }, {
    clipPath: () => `inset(${frame()}px ${frame()}px ${frame()}px ${frame()}px round ${frame() * 2}px)`, duration: 0.3,
  }, 0)
    .to("[data-hero-content]", { yPercent: -10, scale: 0.94, opacity: 0, transformOrigin: "50% 0%", duration: 0.4, ease: "power1.in" }, 0)
    .to("[data-hero-sun-layer]", { y: () => -vh() * (small() ? 0.22 : 0.3), scale: () => (small() ? 2.8 : 3.6), duration: 1, ease: "power1.inOut" }, 0)
    .to(horizon, { y: () => vh() * 0.22, scale: 1.3, transformOrigin: "50% 0%", duration: 1, ease: "power1.inOut" }, 0)
    .to("[data-hero-flare]", { y: () => vh() * 0.22, duration: 1, ease: "power1.inOut" }, 0)
    .fromTo("[data-hero-glow]", { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power1.out" }, 0.1);
}

/* ----------------------------------------------------------------------------
 * Animaciones genéricas activadas por atributos data-*.
 * -------------------------------------------------------------------------- */
function initReveals() {
  // Entradas que ocurren una sola vez. Si su punto de inicio queda más allá del final
  // de la página (elementos al pie en pantallas altas), se reproducen directamente.
  const once: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  const track = <T extends gsap.core.Tween | gsap.core.Timeline>(animation: T) => { once.push(animation); return animation; };
  ScrollTrigger.addEventListener("refresh", () => {
    const end = ScrollTrigger.maxScroll(window) - 2;
    once.forEach((animation) => {
      const st = animation.scrollTrigger;
      if (st && st.start >= end && animation.progress() === 0) animation.play();
    });
  });

  $$("[data-split]").forEach((el) => {
    if (el.closest("[data-hero]")) return;
    track(gsap.from(splitWords(el), {
      yPercent: 115, rotate: 3, duration: 1.3, ease: "expo.out", stagger: 0.05,
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    }));
  });

  $$("[data-reveal]").forEach((el) => {
    track(gsap.fromTo(el, { y: 40, opacity: 0, filter: "blur(8px)" }, {
      y: 0, opacity: 1, filter: "blur(0px)", duration: 1.3, ease: "expo.out", delay: Number(el.dataset.reveal) || 0,
      clearProps: "filter", scrollTrigger: { trigger: el, start: "top 90%", once: true },
    }));
  });

  // Tarjetas: suben, se enfocan y crecen un poco, una tras otra.
  $$("[data-reveal-group]").forEach((group) => {
    track(gsap.fromTo(group.children, { y: 64, scale: 0.96, opacity: 0, filter: "blur(12px)" }, {
      y: 0, scale: 1, opacity: 1, filter: "blur(0px)", duration: 1.3, ease: "expo.out", stagger: 0.1,
      clearProps: "filter,scale", scrollTrigger: { trigger: group, start: "top 88%", once: true },
    }));
  });

  // Texto que se "enciende" palabra por palabra al hacer scroll.
  $$("[data-scrub-words]").forEach((el) => {
    gsap.fromTo(splitWords(el), { opacity: 0.14 }, {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 50%", scrub: 0.6 },
    });
  });

  // Imágenes que se revelan con clip-path.
  $$("[data-clip]").forEach((el) => {
    const img = el.querySelector("img");
    gsap.fromTo(el, { clipPath: "inset(14% 10% 14% 10% round 3rem)" }, {
      clipPath: "inset(0% 0% 0% 0% round 2rem)", ease: "none",
      scrollTrigger: { trigger: el, start: "top 95%", end: "top 35%", scrub: 0.8 },
    });
    if (img) gsap.fromTo(img, { scale: 1.35 }, {
      scale: 1, ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  // Parallax suave en imágenes y decoraciones.
  $$("[data-parallax]").forEach((el) => {
    const amount = Number(el.dataset.parallax) || 12;
    gsap.fromTo(el, { yPercent: -amount }, {
      yPercent: amount, ease: "none",
      scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  // Trazos SVG que se dibujan al hacer scroll.
  $$<SVGGeometryElement>("[data-draw]").forEach((path) => {
    const length = path.getTotalLength();
    gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, {
      strokeDashoffset: 0, ease: "none",
      scrollTrigger: { trigger: path.closest("section") ?? path, start: "top 70%", end: "bottom 70%", scrub: 0.6 },
    });
  });

  // Logotipo animado: los rayos se despliegan desde el sol.
  $$("[data-sunmark]").forEach((mark) => {
    const tl = track(gsap.timeline({ scrollTrigger: { trigger: mark, start: "top 85%", once: true } }));
    tl.from(mark.querySelectorAll("[data-ray]"), {
      scale: 0.2, opacity: 0, rotation: (i: number) => (i < 4 ? -14 : 14), svgOrigin: mark.dataset.origin,
      duration: 1.6, ease: "expo.out", stagger: { each: 0.07, from: "center" },
    }).from(mark.querySelector("[data-sun]"), { scale: 0, transformOrigin: "50% 50%", duration: 1.8, ease: "elastic.out(1, 0.55)" }, 0.05);
  });

  // Contadores de pasos u otros números.
  $$("[data-count]").forEach((el) => {
    const end = Number(el.dataset.count);
    const obj = { v: 0 };
    track(gsap.to(obj, {
      v: end, duration: 1.6, ease: "expo.out",
      onUpdate: () => { el.textContent = String(Math.round(obj.v)).padStart(2, "0"); },
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    }));
  });
}

/* ----------------------------------------------------------------------------
 * Servicios apilados: cada tarjeta se reduce cuando llega la siguiente.
 * -------------------------------------------------------------------------- */
function initStack() {
  gsap.matchMedia().add("(min-height: 621px)", () => {
    const cards = $$("[data-stack-card]");
    cards.forEach((card, index) => {
      // Entrada: la tarjeta llega inclinada desde abajo y se endereza (se anima la
      // ranura que la contiene para no competir con el retroceso de la propia tarjeta).
      // La escala compensa la perspectiva: el borde que se acerca no rebasa la pantalla.
      const slot = card.parentElement;
      if (slot && index > 0) {
        gsap.fromTo(slot, { rotationX: -14, y: 60, scale: 0.9, transformPerspective: 1400, transformOrigin: "50% 100%" }, {
          rotationX: 0, y: 0, scale: 1, ease: "none",
          scrollTrigger: { trigger: slot, start: "top bottom", end: "top 55%", scrub: 0.5 },
        });
      }
      const next = cards[index + 1];
      if (!next) return;
      // Retroceso: se reduce, se inclina hacia atrás y se atenúa cuando llega la siguiente.
      // Valores de partida explícitos: interpolar el filtro desde "none" empieza en 0 (negro).
      gsap.fromTo(card, { scale: 1, rotationX: 0, filter: "brightness(1) saturate(1)" }, {
        scale: 0.9 - (cards.length - index - 2) * 0.03, rotationX: 9, transformPerspective: 1400, transformOrigin: "50% 0%",
        filter: "brightness(0.92) saturate(0.85)", ease: "none",
        scrollTrigger: { trigger: next, start: "top 85%", end: "top 15%", scrub: true },
      });
    });
  });
}

/* ----------------------------------------------------------------------------
 * Galería en cilindro: tarjetas separadas que giran en perspectiva mientras el
 * escenario queda fijo. Solo escribe transform y opacity, con amortiguación por
 * fotograma, y no hace nada mientras el cilindro está en reposo.
 * -------------------------------------------------------------------------- */
function initCylinder() {
  $$("[data-cylinder]").forEach((section) => {
    const cards = $$("[data-cyl-card]", section);
    const scrims = $$("[data-cyl-scrim]", section);
    const backs = $$("[data-cyl-bg]", section);
    const index = section.querySelector<HTMLElement>("[data-cyl-index]");
    const head = section.querySelector<HTMLElement>(".cyl-head");
    const n = cards.length;
    if (!n) return;
    const STEP = 24;          // grados entre tarjetas
    const GAP = 1.22;         // separación respecto al alto de la tarjeta
    const OVERSCAN = 0.25;    // la primera y la última no quedan congeladas al centro
    let radius = 1000, target = -OVERSCAN, current = Infinity, shown = -1;
    const measure = () => {
      const h = cards[0].offsetHeight;
      if (h) radius = (h * GAP) / Math.sin((STEP * Math.PI) / 180);
      current = Infinity; // fuerza un nuevo dibujo
    };
    const render = (f: number) => {
      for (let i = 0; i < n; i++) {
        const rel = i - f, d = Math.abs(rel), rad = (rel * STEP * Math.PI) / 180;
        const y = radius * Math.sin(rad), z = radius * Math.cos(rad) - radius;
        const card = cards[i];
        const opacity = d > 3.2 ? 0 : Math.max(0, 1 - d * 0.26);
        card.style.opacity = opacity.toFixed(3);
        card.style.visibility = opacity ? "visible" : "hidden";
        if (opacity) card.style.transform = `translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${(rel * STEP).toFixed(2)}deg) translate(-50%, -50%)`;
        const scrim = scrims[i];
        if (scrim) scrim.style.opacity = Math.min(0.5, d * 0.3).toFixed(3);
        const back = backs[i];
        if (back) {
          back.style.opacity = Math.max(0, 1 - d).toFixed(3);
          back.style.transform = `translateY(${(rel * 18).toFixed(1)}%) scale(1.5)`;
        }
      }
      // El título se retira hacia arriba cuando la primera foto sube a su zona.
      if (head) {
        const away = Math.min(1, Math.max(0, f) / 0.6);
        head.style.opacity = (1 - away).toFixed(3);
        head.style.transform = `translateY(${(-away * 32).toFixed(1)}px)`;
      }
      const k = Math.max(0, Math.min(n - 1, Math.round(f)));
      if (k !== shown && index) { shown = k; index.textContent = String(k + 1).padStart(2, "0"); }
    };
    ScrollTrigger.create({
      trigger: section, start: "top top", end: "bottom bottom",
      onUpdate: (self) => { target = self.progress * (n - 1 + OVERSCAN * 2) - OVERSCAN; },
      onRefresh: (self) => { measure(); target = self.progress * (n - 1 + OVERSCAN * 2) - OVERSCAN; },
    });
    measure();
    gsap.ticker.add((_time, delta) => {
      if (current === Infinity) { current = target; render(current); return; }
      const diff = target - current;
      if (Math.abs(diff) < 0.0005) return;
      current += diff * (1 - Math.pow(1 - 0.14, delta / 16.67)); // amortiguación independiente de los FPS
      render(current);
    });
  });
}

/* ----------------------------------------------------------------------------
 * Proceso: el sol recorre un arco y enciende cada etapa al pasar.
 * -------------------------------------------------------------------------- */
function initArc() {
  $$("[data-arc-section]").forEach((section) => {
    const path = section.querySelector<SVGPathElement>("[data-arc-path]");
    const dots = $$<SVGCircleElement>("[data-arc-dot], [data-arc-core]", section);
    const steps = $$("[data-arc-step]", section);
    if (!path) return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    const render = (progress: number) => {
      section.style.setProperty("--arc", progress.toFixed(3));
      path.style.strokeDashoffset = `${length * (1 - progress)}`;
      const p = path.getPointAtLength(length * progress);
      dots.forEach((dot) => { dot.setAttribute("cx", p.x.toFixed(1)); dot.setAttribute("cy", p.y.toFixed(1)); });
      steps.forEach((step, i) => step.toggleAttribute("data-active", progress >= (i + 0.15) / steps.length));
    };
    render(0);
    ScrollTrigger.create({
      trigger: section, start: "top 60%", end: "bottom 70%", scrub: 0.8,
      onUpdate: (self) => render(self.progress),
    });
  });
}

/* ----------------------------------------------------------------------------
 * Botones magnéticos y luz que sigue al puntero.
 * -------------------------------------------------------------------------- */
function initPointer() {
  if (!finePointer) return;
  $$("[data-magnetic]").forEach((el) => {
    const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.3);
      y((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener("pointerleave", () => { x(0); y(0); });
  });
  $$("[data-glow]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });
}

/* ----------------------------------------------------------------------------
 * Inclinación de marquesinas según la velocidad del scroll.
 * -------------------------------------------------------------------------- */
function initVelocity(lenis: Lenis) {
  const targets = $$("[data-velocity]");
  if (!targets.length) return;
  const setters = targets.map((el) => gsap.quickTo(el, "skewX", { duration: 0.5, ease: "power3.out" }));
  lenis.on("scroll", ({ velocity }: { velocity: number }) => {
    const skew = gsap.utils.clamp(-8, 8, velocity * -0.35);
    setters.forEach((set) => set(skew));
  });
}

/* ----------------------------------------------------------------------------
 * Arranque
 * -------------------------------------------------------------------------- */
if (reduceMotion) {
  const update = initHeader(() => window.scrollY);
  if (update) addEventListener("scroll", update, { passive: true });
  initMenu();
} else {
  gsap.registerPlugin(ScrollTrigger);
  // En el móvil la barra de direcciones cambia la altura al desplazarse: no recalcular
  // en ese caso evita saltos en las animaciones ancladas.
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.09, anchors: { offset: -96 }, prevent: (node: HTMLElement) => node.id === "menu-movil" });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const update = initHeader(() => lenis.scroll);
  if (update) lenis.on("scroll", update);
  initMenu(lenis);
  initHero();
  initReveals();
  initStack();
  initArc();
  initCylinder();
  initPointer();
  initVelocity(lenis);

  root.classList.add("motion-ready");
  // Recalcula posiciones cuando terminan de cargar fuentes e imágenes.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
}
