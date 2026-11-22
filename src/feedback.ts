import { useEffect } from "react";

const cutDuration = 360;
const strikeDelay = 55;
const echoDuration = 240;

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
        zIndex: "2147483647",
        left: box.left + "px",
        top: box.top + "px",
        width: box.width + "px",
        height: box.height + "px",
        overflow: "visible",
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
      const iconOnly = !target.textContent?.trim();
      const edge = document.createElement("div");
      Object.assign(edge.style, {
        position: "absolute",
        inset: "0",
        background: "#caff00",
        transformOrigin: horizontal ? "left center" : "center top",
      });
      layer.className = "button-cut";
      layer.append(edge);
      const scale = horizontal ? "scaleX" : "scaleY";
      edge.animate(
        [
          { transform: scale + "(0)", opacity: 0.8 },
          {
            transform: scale + "(.48)",
            opacity: 0.8,
            offset: strikeDelay / cutDuration,
          },
          {
            transform: scale + "(1)",
            opacity: 0.09,
            offset: (strikeDelay + echoDuration) / cutDuration,
          },
          { transform: scale + "(1)", opacity: 0 },
        ],
        { duration: cutDuration, fill: "both" },
      );
      const bands = iconOnly
        ? [[39, 39, 8]]
        : [
            [30, 49, 18],
            [65, 28, -10],
          ];
      for (const [start, end, shift] of bands) {
        const band = replica.cloneNode(true) as HTMLElement;
        band.style.clipPath = horizontal
          ? "inset(" + start + "% 0 " + end + "% 0)"
          : "inset(0 " + end + "% 0 " + start + "%)";
        band.style.boxShadow =
          "inset 3px 0 #867fff, inset -3px 0 #caff00, inset 0 2px #867fff, inset 0 -2px #caff00";
        band.style.textShadow = horizontal
          ? "-2px 0 #867fff"
          : "0 -2px #867fff";
        band.style.filter =
          "drop-shadow(" + (horizontal ? "-1px 0" : "0 -1px") + " #867fff)";
        if (target.classList.contains("channel-tab")) {
          const label = band.querySelector("span");
          if (label) {
            label.style.webkitTextStroke = "1px #7778ee";
            label.style.color = "transparent";
          }
        }
        layer.append(band);
        const displacement = horizontal
          ? "translateX(" + shift + "px)"
          : "translateY(" + shift + "px)";
        band.animate(
          [
            { opacity: 1, transform: displacement },
            { opacity: 0.8, transform: displacement, offset: 0.65 },
            { opacity: 0, transform: "none" },
          ],
          {
            duration: echoDuration,
            delay: strikeDelay,
            easing: "steps(4)",
            fill: "none",
          },
        );
        band.style.opacity = "0";
      }
      for (let index = 0; index < 4; index++) {
        const corner = document.createElement("span");
        corner.className = "cut-corner";
        layer.append(corner);
      }
      document.querySelector(".button-cut")?.remove();
      document.body.append(layer);
      window.setTimeout(() => layer.remove(), cutDuration);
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
