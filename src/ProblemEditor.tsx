import { useState } from "react";
import type { Draft, Problem } from "./domain";
import { AnnotationFields, changeTopic } from "./AnnotationFields";
import { TopicSelect } from "./TopicSelect";

const fields = [
  ["title", "题干"],
  ["steps", "解题步骤"],
  ["reason", "确认的错因"],
  ["method", "个人方法"],
] as const;

export function ProblemEditor({
  problem,
  save,
  cancel,
}: {
  problem: Problem;
  save: (draft: Draft) => Promise<void>;
  cancel: () => void;
}) {
  const { title, steps, reason, method, node } = problem;
  const [draft, setDraft] = useState<Draft>({
    title,
    steps,
    reason,
    method,
    node,
    annotation: problem.annotation,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (!draft.title.trim() || busy) return;
        setBusy(true);
        setError("");
        try {
          await save({ ...draft, title: draft.title.trim() });
        } catch {
          setError("保存失败，请重试。");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>编辑错题</h3>
      {problem.image && (
        <img className="detail-img" src={problem.image} alt="已归档原图" />
      )}
      <fieldset disabled={busy}>
        {fields.map(([field, label]) => (
          <label key={field}>
            {label}
            <span className="field-frame">
              <textarea
                rows={2}
                required={field === "title"}
                value={draft[field]}
                onChange={(event) =>
                  setDraft({ ...draft, [field]: event.target.value })
                }
              />
            </span>
          </label>
        ))}
        <label>
          归档节点
          <span className="field-frame">
            <TopicSelect
              value={draft.node}
              onChange={(value) => setDraft(changeTopic(draft, value))}
            />
          </span>
        </label>
        <AnnotationFields draft={draft} onChange={setDraft} />
        <div className="actions">
          <button className="primary" disabled={!draft.title.trim()}>
            保存修改
          </button>
          <button type="button" onClick={cancel}>
            取消编辑
          </button>
        </div>
      </fieldset>
      {error && <p role="status">{error}</p>}
    </form>
  );
}
