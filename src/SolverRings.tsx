import { useEffect, useLayoutEffect, useRef } from "react";

export function SolverRings({
  active,
  hasIssues,
  ink,
}: {
  active: boolean;
  hasIssues: boolean;
  ink: string;
}) {
  const outer = useRef<SVGCircleElement>(null);
  const inner = useRef<SVGCircleElement>(null);
  const selection = useRef<SVGCircleElement>(null);
  const accelerated = useRef(active);

  useLayoutEffect(() => {
    accelerated.current = active;
  }, [active]);
  useEffect(() => {
    if (!hasIssues) return;
    const rings = [
      { element: outer.current!, angle: 0, slow: 360 / 28, fast: 360 / 9 },
      { element: inner.current!, angle: 0, slow: -360 / 19, fast: -360 / 6 },
      { element: selection.current!, angle: 0, slow: 0, fast: -360 / 12 },
    ];
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let blend = accelerated.current ? 1 : 0;
    function tick(now: number) {
      const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      const target = Number(accelerated.current);
      const next = target + (blend - target) * Math.exp(-dt / 0.19);
      // Integrate the average velocity so selection changes preserve the phase.
      for (const ring of rings) {
        const velocity =
          ring.slow + ((ring.fast - ring.slow) * (blend + next)) / 2;
        ring.angle = (ring.angle + velocity * dt) % 360;
        ring.element.setAttribute("transform", `rotate(${ring.angle})`);
      }
      blend = next;
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!preference.matches) frame = requestAnimationFrame(tick);
    }
    sync();
    preference.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      preference.removeEventListener("change", sync);
      for (const ring of rings) ring.element.removeAttribute("transform");
    };
  }, [hasIssues]);

  return (
    <>
      <circle
        ref={outer}
        className="solver-outer"
        r="17"
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeDasharray="12 3"
      />
      <circle
        ref={inner}
        className="solver-inner"
        r="12"
        fill="none"
        stroke={hasIssues ? "#9192ff" : "#343637"}
        strokeDasharray="9 4"
      />
      <circle
        ref={selection}
        className="focus-ring"
        r="25"
        fill="none"
        stroke={hasIssues ? "#aaa0ff" : "#afb0ff"}
        strokeWidth={hasIssues ? 5.5 : 1}
        strokeDasharray={hasIssues ? "27 5" : "17 8"}
        strokeLinecap="butt"
      />
    </>
  );
}
