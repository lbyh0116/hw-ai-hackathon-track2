import { TopicSelect } from "./TopicSelect";
import type { Annotation, Draft } from "./domain";

export const emptyAnnotation: Annotation = {
  basis: "",
  related: [],
  evidence: null,
};

export function AnnotationFields({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (draft: Draft) => void;
}) {
  const value = draft.annotation ?? emptyAnnotation;
  function update(patch: Partial<Annotation>) {
    onChange({ ...draft, annotation: { ...value, ...patch } });
  }
  return (
    <details open={!!draft.annotation?.basis || undefined}>
      <summary>归类依据与关联考点</summary>
      <label>
        主考点依据
        <span className="field-frame">
          <textarea
            rows={2}
            maxLength={400}
            value={value.basis}
            onChange={(event) => update({ basis: event.target.value })}
          />
        </span>
      </label>
      {[0, 1].map((index) => (
        <label key={index}>
          关联考点 {index + 1}
          <span className="field-frame">
            <TopicSelect
              optional
              excluded={[
                draft.node,
                ...value.related.filter((_, i) => i !== index),
              ]}
              label={"关联考点 " + (index + 1)}
              value={value.related[index] ?? ""}
              onChange={(id) => {
                const related = [...value.related];
                if (id) related[index] = id;
                else related.splice(index, 1);
                update({ related: related.filter(Boolean) });
              }}
            />
          </span>
        </label>
      ))}
    </details>
  );
}

export function changeTopic(draft: Draft, node: string): Draft {
  return {
    ...draft,
    node,
    annotation: draft.annotation && {
      ...draft.annotation,
      basis: "",
      related:
        node === "M4"
          ? []
          : draft.annotation.related.filter((id) => id !== node),
    },
  };
}
