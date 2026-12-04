import { useLayoutEffect, useRef } from "react";
import { MathfieldElement } from "mathlive";
import "mathlive/fonts.css";

MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;

export default function FormulaInput({ value, change }: {
  value: string;
  change: (value: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef(change);
  handle.current = change;
  const initial = useRef(value);
  useLayoutEffect(() => {
    const field = new MathfieldElement();
    field.setAttribute("aria-label", "可视公式编辑器");
    field.mathVirtualKeyboardPolicy = "manual";
    field.value = initial.current;
    const input = () => handle.current(field.value);
    field.addEventListener("input", input);
    host.current!.append(field);
    field.focus();
    return () => {
      field.removeEventListener("input", input);
      field.remove();
    };
  }, []);
  return <div ref={host} className="visual-mathfield" />;
}
