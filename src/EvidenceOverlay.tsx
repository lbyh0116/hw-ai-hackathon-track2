import { useState, type PointerEvent } from "react";
import type { EvidenceBox } from "./domain";

export function EvidenceOverlay({
  box,
  onChange,
}: {
  box?: EvidenceBox | null;
  onChange?: (box: EvidenceBox) => void;
}) {
  const [start, setStart] = useState<{ x: number; y: number }>();
  const [drag, setDrag] = useState<EvidenceBox>();
  function point(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(
        Math.max(
          0,
          Math.min(1000, ((event.clientX - bounds.left) / bounds.width) * 1000),
        ),
      ),
      y: Math.round(
        Math.max(
          0,
          Math.min(1000, ((event.clientY - bounds.top) / bounds.height) * 1000),
        ),
      ),
    };
  }
  function rectangle(event: PointerEvent<HTMLDivElement>) {
    if (!start) return;
    const end = point(event);
    return {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(start.x - end.x),
      height: Math.abs(start.y - end.y),
    };
  }
  const shown = drag ?? box;
  return (
    <div
      className={"evidence-layer" + (onChange ? " marking" : "")}
      onPointerDown={(event) => {
        if (!onChange || event.button !== 0) return;
        event.preventDefault();
        setStart(point(event));
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (start) setDrag(rectangle(event));
      }}
      onPointerUp={(event) => {
        const next = rectangle(event);
        setStart(undefined);
        setDrag(undefined);
        if (next && next.width >= 2 && next.height >= 2) onChange?.(next);
      }}
      onPointerCancel={() => {
        setStart(undefined);
        setDrag(undefined);
      }}
    >
      {shown && (
        <span
          className="evidence-box"
          aria-label="原图证据范围"
          style={{
            left: shown.x / 10 + "%",
            top: shown.y / 10 + "%",
            width: shown.width / 10 + "%",
            height: shown.height / 10 + "%",
          }}
        />
      )}
    </div>
  );
}
