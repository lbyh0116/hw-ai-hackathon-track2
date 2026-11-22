import { useEffect, useRef, useState } from "react";
import { nodes, sections } from "./catalog";
import { Plus, Minus, Focus } from "./PixelIcons";

type Props = {
  selected: string;
  select: (id: string) => void;
  count: (id: string) => number;
  onSelectedMount: (el: SVGGElement) => void;
};
const home = { x: 0, y: 0, k: 1 };
function scaleAt(view: typeof home, ratio: number, x: number, y: number) {
  const k = Math.max(0.55, Math.min(4, view.k * ratio));
  return {
    k,
    x: x - ((x - view.x) * k) / view.k,
    y: y - ((y - view.y) * k) / view.k,
  };
}
export function SkillMap({ selected, select, count, onSelectedMount }: Props) {
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<{
      x: number;
      y: number;
      view: typeof home;
      moved: boolean;
    } | null>(null),
    suppress = useRef(false);
  const [view, setView] = useState(home);
  function point(x: number, y: number) {
    return new DOMPoint(x, y).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
  }
  useEffect(() => {
    const el = svg.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const p = point(e.clientX, e.clientY);
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      setView((v) => scaleAt(v, Math.exp(-delta * 0.0015), p.x, p.y));
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  return (
    <div className="map-viewport">
      <svg
        className="atlas skill-map"
        ref={svg}
        viewBox="0 0 600 392"
        aria-label="高中数学知识网络"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          const p = point(e.clientX, e.clientY);
          drag.current = { x: p.x, y: p.y, view, moved: false };
          suppress.current = false;
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.buttons) return;
          const p = point(e.clientX, e.clientY);
          const dx = p.x - d.x,
            dy = p.y - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 3) return;
          d.moved = true;
          suppress.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setView({ ...d.view, x: d.view.x + dx, y: d.view.y + dy });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (suppress.current) {
            e.stopPropagation();
            suppress.current = false;
          }
        }}
      >
        <g
          transform={
            "translate(" + view.x + " " + view.y + ") scale(" + view.k + ")"
          }
        >
          {sections.map((s, i) => {
            const items = nodes.filter((n) => n.section === i),
              x = 60 + i * 195,
              total = items.reduce((sum, n) => sum + count(n.id), 0);
            return (
              <g key={s} transform={"translate(" + x + " 0)"}>
                <text
                  y="34"
                  className="chapter"
                  fill={total ? "#e2f1b9" : "#737677"}
                >
                  {s}
                </text>
                <path d="M0 45v14m-5-7h10" stroke="#888" />
                {items.map((n, j) => {
                  const amount = count(n.id),
                    y = 92 + j * 86,
                    active = n.id === selected,
                    ink = amount ? "#caff00" : "#5f6465";
                  return (
                    <g key={n.id}>
                      {j > 0 && (
                        <path
                          d={"M0 " + (y - 64) + "v43"}
                          stroke={amount ? ink : "#333738"}
                          strokeWidth={amount ? 2 : 1}
                        />
                      )}
                      <g
                        transform={"translate(0 " + y + ")"}
                        className="solver-node"
                        data-issues={amount > 0}
                        role="button"
                        aria-label={n.name}
                        aria-pressed={active}
                        tabIndex={0}
                        ref={(el) => {
                          if (active && el) onSelectedMount(el);
                        }}
                        onClick={() => select(n.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            select(n.id);
                          }
                        }}
                      >
                        <rect
                          x="-24"
                          y="-25"
                          width="142"
                          height="50"
                          fill="transparent"
                        />
                        <circle
                          r="22"
                          fill="#020302"
                          stroke={ink}
                          strokeOpacity=".5"
                        />
                        <circle
                          className="solver-outer"
                          r="17"
                          fill="none"
                          stroke={ink}
                          strokeWidth="3"
                          strokeDasharray="12 3"
                        />
                        <circle
                          className="solver-inner"
                          r="12"
                          fill="none"
                          stroke={amount ? "#9192ff" : "#343637"}
                          strokeDasharray="9 4"
                        />
                        <circle
                          className="focus-ring"
                          r="25"
                          fill="none"
                          stroke={active ? "#afb0ff" : "transparent"}
                          strokeDasharray="17 8"
                        />
                        <text
                          textAnchor="middle"
                          dy="4"
                          fill={amount ? "#e4ff92" : "#9b9f9f"}
                          className="ring-count"
                        >
                          {amount}
                        </text>
                        <text x="31" y="-4" fill={ink} className="skill-id">
                          {n.id}
                        </text>
                        <text
                          x="31"
                          y="12"
                          fill={amount ? "#edf6db" : "#949797"}
                        >
                          {n.name}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="map-tip">左键拖动 · 滚轮缩放</div>
      <div className="zoom">
        <button
          aria-label="缩小"
          onClick={() => setView((v) => scaleAt(v, 0.8, 300, 196))}
        >
          <Minus />
        </button>
        <button aria-label="重置缩放" onClick={() => setView(home)}>
          <Focus />
        </button>
        <button
          aria-label="放大"
          onClick={() => setView((v) => scaleAt(v, 1.25, 300, 196))}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
