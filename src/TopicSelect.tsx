import { chapters, nodes } from "./catalog";

export function TopicSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label="归档节点"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="M4">待归类</option>
      {value !== "M4" && !nodes.some((node) => node.id === value) && (
        <option value={value}>{value} · 旧分类</option>
      )}
      {chapters.map(({ name, nodes: topics }) => (
        <optgroup key={name} label={name}>
          {topics.map(({ id, name }) => (
            <option key={id} value={id}>
              {id} · {name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
