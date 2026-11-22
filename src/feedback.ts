import { useEffect } from "react";

export function useButtonFeedback() {
  useEffect(() => {
    function click(event: MouseEvent) {
      const target =
        event.target instanceof Element ? event.target.closest("button") : null;
      if (
        !target ||
        target.matches(":disabled") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const box = target.getBoundingClientRect();
      const horizontal = box.width >= box.height;
      const layer = document.createElement("div");
      layer.inert = true;
      layer.setAttribute("aria-hidden", "true");
      Object.assign(layer.style, {
        position: "fixed",
        pointerEvents: "none",
        zIndex: "50",
        left: box.left + "px",
        top: box.top + "px",
        width: box.width + "px",
        height: box.height + "px",
        overflow: "hidden",
      });
      const replica = target.cloneNode(true) as HTMLElement;
      const originals = [target, ...target.querySelectorAll("*")];
      [replica, ...replica.querySelectorAll("*")].forEach((el, i) => {
        el.removeAttribute("id");
        const css = getComputedStyle(originals[i]);
        const style = (el as HTMLElement).style;
        for (const prop of css)
          style.setProperty(prop, css.getPropertyValue(prop));
        style.animation = "none";
        style.transition = "none";
      });
      Object.assign(replica.style, {
        position: "absolute",
        inset: "0",
        margin: "0",
        width: "100%",
        height: "100%",
        transform: "none",
      });
      for (let i = 0; i < 12; i++) {
        const band = replica.cloneNode(true) as HTMLElement;
        const start = (i * 100) / 12,
          end = 100 - ((i + 1) * 100) / 12;
        const length = 10 + Math.random() * 55;
        const crop = (tail: number) =>
          horizontal
            ? "inset(" + start + "% " + tail + "% " + end + "% 0)"
            : "inset(0 " + end + "% " + tail + "% " + start + "%)";
        const shift = (Math.random() - 0.5) * 18;
        const delta = horizontal
          ? "translateX(" + shift + "px)"
          : "translateY(" + shift + "px)";
        band.style.filter =
          i % 3 === 0
            ? "invert(1) hue-rotate(60deg)"
            : "hue-rotate(" + i * 25 + "deg)";
        layer.append(band);
        band.animate(
          [
            { clipPath: crop(100), opacity: 0 },
            {
              clipPath: crop(length),
              transform: delta,
              opacity: 1,
              offset: 0.36,
            },
            { clipPath: crop(0), transform: delta, opacity: 0.85, offset: 0.7 },
            { clipPath: crop(0), transform: "none", opacity: 0 },
          ],
          { duration: 240 + (i % 4) * 18, easing: "steps(6)", fill: "both" },
        );
      }
      document.body.append(layer);
      window.setTimeout(() => layer.remove(), 350);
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
