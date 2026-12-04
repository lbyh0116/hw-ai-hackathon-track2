import { lazy, Suspense, useRef, useState } from "react";
import { MathText, formulas } from "./MathText";

const FormulaInput = lazy(() => import("./FormulaInput"));

export function CorrectionField({ label, value, change }: {
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  const source = useRef<HTMLTextAreaElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const matches = Array.from(value.matchAll(formulas));
  const match = active === null ? undefined : matches[active];
  function insertFormula() {
    const input = source.current!;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const inside = matches.findIndex(m => m.index <= start && start < m.index + m[0].length);
    if (inside >= 0) { setActive(inside); return; }
    const index = matches.filter(m => m.index < start).length;
    change(value.slice(0, start) + "$" + (value.slice(start, end) || "x") + "$" + value.slice(end));
    setActive(index);
  }
  return <section className="correction-field">
    <label>{label}<span className="field-frame">
      <textarea ref={source} aria-label={label} rows={1} value={value}
        onChange={event => { setActive(null); change(event.target.value); }} />
    </span></label>
    {matches.length > 0 && <div className="formula-preview">
      <MathText text={value} editFormula={setActive} />
    </div>}
    {match && <Suspense fallback={<p>正在打开公式编辑器…</p>}>
      <FormulaInput key={active} value={match[1] ?? match[2] ?? match[3] ?? match[4]}
        change={latex => {
          const width = match[4] === undefined ? 2 : 1;
          change(value.slice(0, match.index + width) + (latex || "\\,") +
            value.slice(match.index + match[0].length - width));
        }} />
    </Suspense>}
    <button type="button" onClick={match ? () => setActive(null) : insertFormula}>
      {match ? "完成公式编辑" : "插入公式"}
    </button>
  </section>;
}
