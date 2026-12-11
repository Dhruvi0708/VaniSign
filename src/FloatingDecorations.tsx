import { useEffect, useId, useRef, type CSSProperties } from "react";

const decorations = [
  { kind: "star", x: 5, y: 11, size: 27, angle: -13 },
  { kind: "plane", x: 40, y: 14, size: 59, angle: -17 },
  { kind: "star", x: 56, y: 12, size: 34, angle: 14 },
  { kind: "plane", x: 86, y: 17, size: 69, angle: -11 },
  { kind: "star", x: 97, y: 48, size: 24, angle: 19 },
  { kind: "star", x: 46, y: 75, size: 22, angle: 5 },
  { kind: "plane", x: 63, y: 88, size: 52, angle: 9 },
  { kind: "star", x: 89, y: 83, size: 35, angle: -11 },
] as const;

function Decoration({ kind }: { kind: (typeof decorations)[number]["kind"] }) {
  const gradient = useId();
  if (kind === "star") {
    return (
      <svg viewBox="0 0 60 60">
        <defs>
          <linearGradient id={gradient} x2=".8" y2="1">
            <stop stopColor="#fff3bc" />
            <stop offset=".57" stopColor="#ffd478" />
            <stop offset="1" stopColor="#eaa63e" />
          </linearGradient>
        </defs>
        <path d="M27 8q3-6 6 0l6 12 14 2q6 1 2 6L44 39l2 14q1 6-5 3l-11-6-11 6q-6 3-5-3l2-14L5 28q-4-5 2-6l14-2Z" fill="#dba552" />
        <path d="M27 5q3-6 6 0l6 12 14 2q6 1 2 6L44 36l2 14q1 6-5 3l-11-6-11 6q-6 3-5-3l2-14L5 25q-4-5 2-6l14-2Z" fill={`url(#${gradient})`} />
        <path d="m26 12-5 10-10 1" fill="none" stroke="#fff8d8" strokeWidth="2.5" strokeLinecap="round" opacity=".8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 86 62">
      <defs>
        <linearGradient id={gradient} x2=".8" y2="1">
          <stop stopColor="#f1e3ff" />
          <stop offset="1" stopColor="#b48bda" />
        </linearGradient>
      </defs>
      <path d="M7 26 79 8 52 49 34 39 25 52 21 35Z" fill="#9c73c5" stroke="#9c73c5" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M7 24 79 7 21 33Z" fill={`url(#${gradient})`} stroke="#e6d3f7" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M79 7 33 36 51 47Z" fill="#d8bdf0" stroke="#d8bdf0" strokeWidth="2" strokeLinejoin="round" />
      <path d="m21 33 4 16 8-13L79 7Z" fill="#ae87d2" />
      <path d="m30 38-5 11 11-10Z" fill="#8055aa" />
      <path d="m9 24 62-15" stroke="#fbf0ff" strokeWidth="2" strokeLinecap="round" opacity=".72" />
    </svg>
  );
}

export function FloatingDecorations({ active }: { active: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!active || !layer) return;
    const motion = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    const items = Array.from(layer.querySelectorAll<HTMLElement>(".floating-decoration"));
    let frame = 0;
    let x = 0;
    let y = 0;

    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const item of items) {
        item.style.removeProperty("--push-x");
        item.style.removeProperty("--push-y");
        item.style.removeProperty("--push-angle");
      }
    };

    const repel = () => {
      frame = 0;
      const bounds = layer.getBoundingClientRect();
      const radius = Math.min(150, Math.max(102, bounds.width * .16));
      const reach = Math.min(76, bounds.width * .14);
      const positions = items.map((item) => ({
        x: bounds.left + item.offsetLeft,
        y: bounds.top + item.offsetTop,
      }));

      items.forEach((item, index) => {
        const dx = positions[index].x - x;
        const dy = positions[index].y - y;
        const distance = Math.hypot(dx, dy);
        const proximity = Math.max(0, 1 - distance / radius);
        const push = reach * proximity;
        const pushX = distance > 0 ? dx / distance * push : push;
        const pushY = distance > 0 ? dy / distance * push : 0;
        item.style.setProperty("--push-x", `${pushX}px`);
        item.style.setProperty("--push-y", `${pushY}px`);
        item.style.setProperty("--push-angle", `${pushX / 5}deg`);
      });
    };

    window.addEventListener("pointermove", (event) => {
      if (!motion.matches || event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(repel);
    }, options);
    document.documentElement.addEventListener("pointerleave", reset, options);
    window.addEventListener("blur", reset, options);
    window.addEventListener("scroll", reset, options);
    window.addEventListener("resize", reset, options);
    motion.addEventListener("change", reset, options);
    return () => {
      controller.abort();
      reset();
    };
  }, [active]);

  return (
    <div className="floating-decorations" ref={layerRef} aria-hidden="true">
      {decorations.map(({ kind, x, y, size, angle }, index) => (
        <span
          key={index}
          className={`floating-decoration floating-decoration--${kind}`}
          style={{
            "--anchor-x": `${x}%`,
            "--anchor-y": `${y}%`,
            "--decoration-size": `${size}px`,
            "--decoration-angle": `${angle}deg`,
            "--drift-delay": `${-index * 1.1}s`,
          } as CSSProperties}
        >
          <Decoration kind={kind} />
        </span>
      ))}
    </div>
  );
}
