import { useEffect } from "react";

export function useButtonFeedback() {
  useEffect(() => {
    function click(event: MouseEvent) {
      const target =
        event.target instanceof Element
          ? event.target.closest("button,[role=button]")
          : null;
      if (
        !target ||
        target.matches(":disabled") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const box = target.getBoundingClientRect();
      const fx = document.createElement("div");
      fx.className = "click-pixels";
      fx.setAttribute("aria-hidden", "true");
      Object.assign(fx.style, {
        left: box.left + "px",
        top: box.top + "px",
        width: box.width + "px",
        height: box.height + "px",
      });
      for (let i = 0; i < 4; i++) fx.append(document.createElement("i"));
      fx.append(document.createElement("b"));
      document.body.append(fx);
      window.setTimeout(() => fx.remove(), 420);
    }
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
}
export function landEvidence(start: DOMRect, target: SVGElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = target.getBoundingClientRect(),
    x = box.left + box.width / 2,
    y = box.top + box.height / 2;
  const frame = document.createElement("div");
  Object.assign(frame.style, {
    position: "fixed",
    pointerEvents: "none",
    zIndex: "7",
    left: x - 5 + "px",
    top: y - 5 + "px",
    width: "10px",
    height: "10px",
    border: "1px solid #caff00",
    background: "#caff0055",
  });
  frame.setAttribute("aria-hidden", "true");
  document.body.append(frame);
  const anim = frame.animate(
    [
      {
        transform:
          "translate(" +
          (start.x + start.width / 2 - x) +
          "px," +
          (start.y + start.height / 2 - y) +
          "px) scale(7)",
        opacity: 0,
      },
      { opacity: 1, offset: 0.2 },
      { transform: "rotate(45deg) scale(1)", opacity: 1, offset: 0.82 },
      { transform: "rotate(45deg) scale(2)", opacity: 0 },
    ],
    { duration: 700, delay: 350, easing: "ease-out", fill: "backwards" },
  );
  anim.finished.finally(() => frame.remove());
}
