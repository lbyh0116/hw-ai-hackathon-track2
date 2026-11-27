import { useRef, useState } from "react";
import { Crop, RotateCcw } from "./PixelIcons";
type Point = { x: number; y: number };
export default function CropImage({
  src,
  onCrop,
}: {
  src: string;
  onCrop: (url: string) => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [enabled, enable] = useState(false),
    [start, setStart] = useState<Point>(),
    [end, setEnd] = useState<Point>();
  function point(e: React.PointerEvent) {
    const r = image.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  }
  const rect =
    start && end
      ? {
          x: Math.min(start.x, end.x),
          y: Math.min(start.y, end.y),
          w: Math.abs(start.x - end.x),
          h: Math.abs(start.y - end.y),
        }
      : null;
  function apply() {
    if (!rect || !image.current) return;
    const img = image.current,
      c = document.createElement("canvas");
    const width = img.naturalWidth * rect.w;
    const height = img.naturalHeight * rect.h;
    // Leave room for worst-case PNG encoding, including the desktop re-encode.
    const scale = Math.min(1, 4096 / Math.max(width, height), Math.sqrt(1_900_000 / (width * height)));
    c.width = Math.max(1, Math.floor(width * scale));
    c.height = Math.max(1, Math.floor(height * scale));
    const ctx = c.getContext("2d", { alpha: false });
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(
      img,
      img.naturalWidth * rect.x,
      img.naturalHeight * rect.y,
      width,
      height,
      0,
      0,
      c.width,
      c.height,
    );
    onCrop(c.toDataURL("image/png"));
    enable(false);
    setStart(undefined);
    setEnd(undefined);
  }
  return (
    <div className="crop">
      <div className="crop-tools">
        <button
          onClick={() => {
            enable(!enabled);
            setStart(undefined);
            setEnd(undefined);
          }}
        >
          {enabled ? <RotateCcw /> : <Crop />}
          {enabled ? "取消裁剪" : "框选题目"}
        </button>
        {enabled && (
          <button
            disabled={!rect || rect.w < 0.015 || rect.h < 0.015}
            onClick={apply}
          >
            应用选区
          </button>
        )}
      </div>
      {enabled && <small>从题目左上角拖到右下角。</small>}
      <div
        className="crop-frame"
        style={{ cursor: enabled ? "crosshair" : "default" }}
        onPointerDown={(e) => {
          if (!enabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const pt = point(e);
          setStart(pt);
          setEnd(pt);
        }}
        onPointerMove={(e) => {
          if (enabled && e.currentTarget.hasPointerCapture(e.pointerId))
            setEnd(point(e));
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            setEnd(point(e));
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
      >
        <img ref={image} src={src} draggable={false} alt="待校对的错题原图" />
        {enabled && rect && (
          <div
            className="crop-rect"
            style={{
              left: rect.x * 100 + "%",
              top: rect.y * 100 + "%",
              width: rect.w * 100 + "%",
              height: rect.h * 100 + "%",
            }}
          />
        )}
      </div>
    </div>
  );
}
