/**
 * Campo de órbitas del hero: anillos en perspectiva alrededor del sol con
 * partículas que giran a ritmo kepleriano (las órbitas lejanas son más lentas)
 * y motas de luz que titilan sobre el cielo claro. Se detiene fuera de pantalla y con
 * "reducir movimiento" se dibuja un único fotograma estático.
 */
type Orbit = { a: number; tilt: number; phase: number; speed: number; size: number; warm: boolean; alpha: number };
type Star = { x: number; y: number; r: number; phase: number; speed: number };

export function startOrbits(canvas: HTMLCanvasElement, anchor: HTMLElement, progressSource?: HTMLElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0, height = 0, dpr = 1, raf = 0, running = false;
  let orbits: Orbit[] = [];
  let stars: Star[] = [];
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  // Generador pseudoaleatorio con semilla: mismo cielo en cada visita.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function build() {
    seed = 7;
    const max = Math.hypot(width, height) * 0.62;
    const count = width < 640 ? 46 : 84;
    orbits = Array.from({ length: count }, (_, i) => {
      const t = i / count;
      const a = 70 + Math.pow(t, 1.25) * max;
      return {
        a, tilt: 0.16 + rand() * 0.1, phase: rand() * Math.PI * 2,
        speed: 0.9 * Math.pow(140 / a, 1.5), size: 0.6 + rand() * 1.6,
        warm: rand() > 0.3, alpha: (0.06 + (1 - t) * 0.16) * (width < 640 ? 1.5 : 1),
      };
    });
    stars = Array.from({ length: width < 640 ? 50 : 110 }, () => ({
      x: rand() * width, y: rand() * height * 0.8, r: rand() * 1.1 + 0.2, phase: rand() * 6.28, speed: 0.4 + rand() * 1.4,
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  // Progreso del scroll sobre el hero (0 arriba, 1 al salir): las órbitas se abren,
  // se inclinan hacia la cámara y giran más rápido. Se amortigua por fotograma.
  let progress = 0, eased = 0, spin = 0, last = 0;

  function draw(time: number) {
    const t = time / 1000;
    const c = ctx!;
    c.clearRect(0, 0, width, height);
    const spread = 1 + eased * 1.8;
    const open = 1 + eased * 3.2;

    for (const s of stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      c.globalAlpha = tw * 0.45;
      c.fillStyle = "#f7941d";
      c.beginPath();
      c.arc(s.x + pointer.x * 6, s.y + pointer.y * 4 - eased * height * 0.3, s.r * (1 + eased * 1.6), 0, Math.PI * 2);
      c.fill();
    }

    const canvasBox = canvas.getBoundingClientRect();
    const sunBox = anchor.getBoundingClientRect();
    const cx = sunBox.left + sunBox.width / 2 - canvasBox.left + pointer.x * 14;
    const cy = sunBox.top + sunBox.height / 2 - canvasBox.top + pointer.y * 8;

    c.lineWidth = 1;
    for (const o of orbits) {
      const rx = o.a * spread;
      const ry = Math.min(rx * 0.92, o.a * o.tilt * open);
      const boost = 1 + eased * 1.2; // con la luz cálida las líneas se refuerzan para no perderse
      c.globalAlpha = Math.min(1, (o.warm ? o.alpha : o.alpha * 0.55) * boost);
      c.strokeStyle = o.warm ? "#f47413" : "#101b30";
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
      c.stroke();

      const angle = o.phase + spin * o.speed * 0.35;
      const x = cx + Math.cos(angle) * rx;
      const y = cy + Math.sin(angle) * ry;
      if (y > cy + 2) continue; // la cara oculta queda detrás del horizonte
      c.globalAlpha = Math.min(1, o.alpha * 5);
      c.fillStyle = o.warm ? "#f47413" : "#101b30";
      c.beginPath();
      c.arc(x, y, o.size, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  function loop(time: number) {
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
    last = time;
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    eased += (progress - eased) * (1 - Math.pow(0.88, dt * 60));
    spin += dt * (1 + eased * 4);
    draw(time);
    if (running) raf = requestAnimationFrame(loop);
  }

  const play = () => { if (!running && !reduceMotion) { running = true; last = 0; raf = requestAnimationFrame(loop); } };
  progressSource?.addEventListener("hero:progress", (event) => { progress = (event as CustomEvent<number>).detail; });
  const pause = () => { running = false; cancelAnimationFrame(raf); };

  resize();
  draw(performance.now());
  new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(canvas);
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : pause())).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  if (matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      pointer.tx = e.clientX / window.innerWidth - 0.5;
      pointer.ty = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
  }
}
