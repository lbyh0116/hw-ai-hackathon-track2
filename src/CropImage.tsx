import { useRef, useState, type PointerEvent } from "react";
import { EvidenceOverlay } from "./EvidenceOverlay";
import type { EvidenceBox } from "./domain";
import { Crop, RotateCcw } from "./PixelIcons";

const full = { left: 0, top: 0, right: 1, bottom: 1 };
const handles = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export default function CropImage({
  src,
  onCrop,
  evidence,
  onMarkEvidence,
}: {
  src: string;
  onCrop: (url: string) => void;
  evidence?: EvidenceBox | null;
  onMarkEvidence?: (box: EvidenceBox) => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    pointer: number;
    handle: string;
    x: number;
    y: number;
    rect: typeof full;
  } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [editing, setEditing] = useState(false);
  const [turn, setTurn] = useState(0);
  const [rect, setRect] = useState(full);
  const sideways = turn % 2 === 1;
  const width = sideways ? size.height : size.width;
  const height = sideways ? size.width : size.height;
  const ratio = width / height || 1;
  const cropWidth = rect.right - rect.left;
  const cropHeight = rect.bottom - rect.top;

  function reset() {
    gesture.current = null;
    setEditing(false);
    setTurn(0);
    setRect(full);
  }
  function rotate(delta: number) {
    setTurn((value) => (value + delta + 4) % 4);
    setRect(
      delta === 1
        ? {
            left: 1 - rect.bottom,
            top: rect.left,
            right: 1 - rect.top,
            bottom: rect.right,
          }
        : {
            left: rect.top,
            top: 1 - rect.right,
            right: rect.bottom,
            bottom: 1 - rect.left,
          },
    );
  }
  function begin(event: PointerEvent<HTMLElement>, handle: string) {
    if (event.button !== 0 || gesture.current) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {
      pointer: event.pointerId,
      handle,
      x: event.clientX,
      y: event.clientY,
      rect,
    };
  }
  function move(event: PointerEvent) {
    const drag = gesture.current;
    if (!drag || event.pointerId !== drag.pointer) return;
    const bounds = frame.current!.getBoundingClientRect();
    const dx = (event.clientX - drag.x) / bounds.width;
    const dy = (event.clientY - drag.y) / bounds.height;
    const { handle, rect: start } = drag;
    if (handle === "move") {
      const x = clamp(dx, -start.left, 1 - start.right);
      const y = clamp(dy, -start.top, 1 - start.bottom);
      setRect({
        left: start.left + x,
        right: start.right + x,
        top: start.top + y,
        bottom: start.bottom + y,
      });
      return;
    }
    const min = 0.025;
    setRect({
      left: handle.includes("w")
        ? clamp(start.left + dx, 0, start.right - min)
        : start.left,
      right: handle.includes("e")
        ? clamp(start.right + dx, start.left + min, 1)
        : start.right,
      top: handle.includes("n")
        ? clamp(start.top + dy, 0, start.bottom - min)
        : start.top,
      bottom: handle.includes("s")
        ? clamp(start.bottom + dy, start.top + min, 1)
        : start.bottom,
    });
  }
  function end(event: PointerEvent) {
    if (gesture.current?.pointer === event.pointerId) gesture.current = null;
  }
  function apply() {
    if (!image.current || !width || !height) return;
    const w = width * cropWidth,
      h = height * cropHeight;
    const scale = Math.min(
      1,
      4096 / Math.max(w, h),
      Math.sqrt(1_900_000 / (w * h)),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(w * scale));
    canvas.height = Math.max(1, Math.floor(h * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.scale(canvas.width / w, canvas.height / h);
    context.translate(
      width / 2 - rect.left * width,
      height / 2 - rect.top * height,
    );
    context.rotate((turn * Math.PI) / 2);
    context.drawImage(
      image.current,
      -size.width / 2,
      -size.height / 2,
      size.width,
      size.height,
    );
    onCrop(canvas.toDataURL("image/png"));
    reset();
  }

  return (
    <div className="crop">
      <div className="crop-tools">
        <button onClick={() => (editing ? reset() : setEditing(true))}>
          <Crop />
          {editing ? "取消裁剪" : "框选题目"}
        </button>
        {editing && (
          <>
            <button
              aria-label="向左旋转 90 度"
              title="向左旋转 90 度"
              onClick={() => rotate(-1)}
            >
              <RotateCcw />
            </button>
            <button
              aria-label="向右旋转 90 度"
              title="向右旋转 90 度"
              onClick={() => rotate(1)}
            >
              <RotateCcw style={{ transform: "scaleX(-1)" }} />
            </button>
            <button disabled={!size.width} onClick={apply}>
              应用选区
            </button>
          </>
        )}
      </div>
      {editing && <small>拖动选区的边或角裁剪，拖动选区内部可移动。</small>}
      <div
        ref={frame}
        className="crop-frame crop-editor-frame"
        style={
          width
            ? {
                width: `min(100%, ${Math.min(width, 480 * ratio)}px)`,
                aspectRatio: ratio,
              }
            : undefined
        }
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <img
          ref={image}
          src={src}
          draggable={false}
          alt="待校对的错题原图"
          onLoad={(event) =>
            setSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }
          style={
            width
              ? {
                  width: sideways ? `${100 / ratio}%` : "100%",
                  transform: `translate(-50%, -50%) rotate(${turn * 90}deg)`,
                }
              : undefined
          }
        />
        {!editing && width > 0 && (evidence || onMarkEvidence) && (
          <EvidenceOverlay box={evidence} onChange={onMarkEvidence} />
        )}
        {editing && width > 0 && (
          <div
            className="crop-selection"
            style={{
              left: rect.left * 100 + "%",
              top: rect.top * 100 + "%",
              width: cropWidth * 100 + "%",
              height: cropHeight * 100 + "%",
            }}
            onPointerDown={(event) => begin(event, "move")}
          >
            {handles.map((handle) => (
              <span
                className="crop-handle"
                data-edge={handle}
                key={handle}
                onPointerDown={(event) => begin(event, handle)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
