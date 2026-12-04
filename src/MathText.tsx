import katex from "katex";
import "katex/dist/katex.min.css";

export const formulas =
  /(?<!\\)\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\((.+?)\\\)|(?<!\\)\$([^$\r\n]+?)(?<!\\)\$/g;

export function MathText({ text, editFormula }: { text: string; editFormula?: (index: number) => void }) {
  const parts = [];
  let offset = 0;
  for (const [ordinal, match] of Array.from(text.matchAll(formulas)).entries()) {
    const index = match.index;
    parts.push(text.slice(offset, index));
    const expression = match[1] ?? match[2] ?? match[3] ?? match[4];
    const displayMode = match[1] !== undefined || match[2] !== undefined;
    try {
      const html = katex.renderToString(expression, {
        displayMode,
        trust: false,
        maxExpand: 100,
        maxSize: 8,
      });
      const content = <span key={index} dangerouslySetInnerHTML={{ __html: html }} />;
      parts.push(editFormula ? <button key={index} className="formula-token" type="button"
        aria-label={`编辑公式 ${ordinal + 1}`} onClick={() => editFormula(ordinal)}>{content}</button> : content);
    } catch {
      parts.push(match[0]);
    }
    offset = index + match[0].length;
  }
  parts.push(text.slice(offset));
  return <span className="math-text">{parts}</span>;
}
