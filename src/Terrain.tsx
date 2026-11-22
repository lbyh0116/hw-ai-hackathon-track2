import { colors } from "./catalog";

// Nested contour lines give each course region a persistent visual landmark.
const regions = [
  [155, 91, 108, 40],
  [277, 183, 143, 49],
  [331, 294, 132, 38],
];
export function Terrain() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {regions.map(([cx, cy, rx, ry], region) => (
        <g key={region} stroke={colors[region]}>
          {Array.from({ length: 11 }, (_, level) => {
            const scale = 0.32 + level * 0.085;
            const points =
              Array.from({ length: 96 }, (_, step) => {
                const a = (2 * Math.PI * step) / 96;
                const ridge =
                  1 +
                  0.15 * Math.sin(3 * a + region) +
                  0.1 * Math.cos(5 * a - region) +
                  0.05 * Math.sin(8 * a + level * 0.07);
                const x = rx * scale * ridge * Math.cos(a),
                  y = ry * scale * ridge * Math.sin(a);
                return (
                  (step ? "L" : "M") +
                  (cx + x).toFixed(1) +
                  " " +
                  (cy + y - x * 0.17).toFixed(1)
                );
              }).join(" ") + "Z";
            return (
              <path
                key={level}
                d={points}
                fill={level === 0 ? colors[region] : "none"}
                fillOpacity=".08"
                strokeOpacity={level % 3 === 0 ? 0.35 : 0.19}
                strokeWidth=".7"
              />
            );
          })}
        </g>
      ))}
    </g>
  );
}
