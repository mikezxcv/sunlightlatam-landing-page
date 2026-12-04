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

  // Al desplazarse: el sol sube y el contenido se aleja.
  const scrub = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
  gsap.to("[data-hero-sun]", { yPercent: -28, scale: 1.25, ease: "none", scrollTrigger: scrub });
  gsap.to("[data-hero-horizon]", { yPercent: -6, ease: "none", scrollTrigger: scrub });
  gsap.to("[data-hero-content]", { yPercent: -18, opacity: 0.1, ease: "none", scrollTrigger: scrub });
}

/* ----------------------------------------------------------------------------
 * Animaciones genéricas activadas por atributos data-*.
 * -------------------------------------------------------------------------- */
function initReveals() {
  $$("[data-split]").forEach((el) => {
    if (el.closest("[data-hero]")) return;
    gsap.from(splitWords(el), {
      yPercent: 115, rotate: 3, duration: 1.3, ease: "expo.out", stagger: 0.05,
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    });
  });

  $$("[data-reveal]").forEach((el) => {
    gsap.fromTo(el, { y: 48, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.3, ease: "expo.out", delay: Number(el.dataset.reveal) || 0,
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });

  $$("[data-reveal-group]").forEach((group) => {
    gsap.fromTo(group.children, { y: 56, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.09,
      scrollTrigger: { trigger: group, start: "top 88%", once: true },
    });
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
    const tl = gsap.timeline({ scrollTrigger: { trigger: mark, start: "top 85%", once: true } });
    tl.from(mark.querySelectorAll("[data-ray]"), {
      scale: 0.2, opacity: 0, rotation: (i: number) => (i < 4 ? -14 : 14), svgOrigin: mark.dataset.origin,
      duration: 1.6, ease: "expo.out", stagger: { each: 0.07, from: "center" },
    }).from(mark.querySelector("[data-sun]"), { scale: 0, transformOrigin: "50% 50%", duration: 1.8, ease: "elastic.out(1, 0.55)" }, 0.05);
  });

  // Contadores de pasos u otros números.
  $$("[data-count]").forEach((el) => {
    const end = Number(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: end, duration: 1.6, ease: "expo.out",
      onUpdate: () => { el.textContent = String(Math.round(obj.v)).padStart(2, "0"); },
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });
}

/* ----------------------------------------------------------------------------
 * Servicios apilados: cada tarjeta se reduce cuando llega la siguiente.
 * -------------------------------------------------------------------------- */
function initStack() {
  gsap.matchMedia().add("(min-height: 621px)", () => {
    const cards = $$("[data-stack-card]");
    cards.forEach((card, index) => {
      const next = cards[index + 1];
      if (!next) return;
      gsap.to(card, {
        scale: 0.92 - (cards.length - index - 2) * 0.02, filter: "brightness(0.55)", ease: "none",
        scrollTrigger: { trigger: next, start: "top 85%", end: "top 15%", scrub: true },
      });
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
 * Galería horizontal anclada (solo escritorio).
 * -------------------------------------------------------------------------- */
function initHorizontal() {
  const mm = gsap.matchMedia();
  mm.add("(min-width: 1024px)", () => {
    $$("[data-horizontal]").forEach((section) => {
      const track = section.querySelector<HTMLElement>("[data-horizontal-track]");
      if (!track) return;
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 64);
      gsap.to(track, {
        x: () => -distance(), ease: "none",
        scrollTrigger: {
          trigger: section, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.8,
          invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (self) => section.style.setProperty("--progress", self.progress.toFixed(3)),
        },
      });
      $$("[data-horizontal-item] img", section).forEach((img) => {
        gsap.fromTo(img, { xPercent: -8 }, {
          xPercent: 8, ease: "none",
          scrollTrigger: { trigger: section, start: "top top", end: () => `+=${distance()}`, scrub: true },
        });
      });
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
 * Tema claro / oscuro: sigue al sistema hasta que la persona elige uno.
 * El cambio se revela con un círculo que nace del botón (View Transitions).
 * -------------------------------------------------------------------------- */
function initTheme() {
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => root.dataset.theme === "dark" || (!root.dataset.theme && systemDark.matches);
  const buttons = $$<HTMLButtonElement>("[data-theme-toggle]");
  const label = () => buttons.forEach((b) => {
    b.setAttribute("aria-label", isDark() ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
  });
  label();
  systemDark.addEventListener("change", label);
  buttons.forEach((button) => button.addEventListener("click", (event) => {
    const next = isDark() ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch { /* almacenamiento no disponible */ }
      label();
    };
    if (reduceMotion || !document.startViewTransition) { apply(); return; }
    const x = event.clientX || window.innerWidth - 40;
    const y = event.clientY || 40;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theme-switching");
    const transition = document.startViewTransition(apply);
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
    transition.finished.finally(() => root.classList.remove("theme-switching"));
  }));
}

/* ----------------------------------------------------------------------------
 * Arranque
 * -------------------------------------------------------------------------- */
initTheme();

if (reduceMotion) {
  const update = initHeader(() => window.scrollY);
  if (update) addEventListener("scroll", update, { passive: true });
  initMenu();
} else {
  gsap.registerPlugin(ScrollTrigger);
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
  initHorizontal();
  initPointer();
  initVelocity(lenis);

  root.classList.add("motion-ready");
  // Recalcula posiciones cuando terminan de cargar fuentes e imágenes.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
}
