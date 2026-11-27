import katex from "katex";
import "katex/dist/katex.min.css";

const formulas =
  /(?<!\\)\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\((.+?)\\\)|(?<!\\)\$([^$\r\n]+?)(?<!\\)\$/g;

export function MathText({ text }: { text: string }) {
  const parts = [];
  let offset = 0;
  for (const match of text.matchAll(formulas)) {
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
      parts.push(
        <span key={index} dangerouslySetInnerHTML={{ __html: html }} />,
      );
    } catch {
      parts.push(match[0]);
    }
    offset = index + match[0].length;
  }
  parts.push(text.slice(offset));
  return <span className="math-text">{parts}</span>;
}
