import { chapters, nodes } from "./catalog";

export function TopicSelect({
  value,
  onChange,
  optional = false,
  label = "归档节点",
  excluded = [],
}: {
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  label?: string;
  excluded?: string[];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {optional ? (
        <option value="">无</option>
      ) : (
        <option value="M4">待归类</option>
      )}
      {value && value !== "M4" && !nodes.some((node) => node.id === value) && (
        <option value={value}>{value} · 旧分类</option>
      )}
      {chapters.map(({ name, nodes: topics }) => (
        <optgroup key={name} label={name}>
          {topics
            .filter(({ id }) => !excluded.includes(id))
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {id} · {name}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}
