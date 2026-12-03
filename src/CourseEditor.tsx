import { useState } from "react";
import { TopicSelect } from "./TopicSelect";
import { nodes } from "./catalog";
import { packLabels, type Pack } from "./curriculum";
import type { CustomChapter, StudyOptions } from "./domain";

export function CourseEditor({
  study,
  save,
}: {
  study?: StudyOptions;
  save: (value: StudyOptions) => Promise<void>;
}) {
  const [pack, setPack] = useState<Pack>(study?.pack ?? "full");
  const [chapters, setChapters] = useState(study?.chapters ?? []);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  function edit(id: string, patch: Partial<CustomChapter>) {
    setChapters((list) =>
      list.map((chapter) =>
        chapter.id === id ? { ...chapter, ...patch } : chapter,
      ),
    );
  }
  const valid =
    chapters.every((chapter) => chapter.name.trim() && chapter.topics.length) &&
    (pack !== "custom" || chapters.length > 0);
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (!valid || busy) return;
        setBusy(true);
        setMessage("");
        try {
          await save({
            ...study,
            pack,
            chapters: chapters.map((chapter) => ({
              ...chapter,
              name: chapter.name.trim(),
            })),
          });
          setMessage("课程包已保存。");
        } catch {
          setMessage("课程包保存失败。");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <label>
          当前课程包{" "}
          <span className="field-frame">
            <select
              value={pack}
              onChange={(event) => setPack(event.target.value as Pack)}
            >
              {Object.entries(packLabels).map(([id, label]) => (
                <option value={id} key={id}>
                  {label}
                </option>
              ))}
            </select>
          </span>
        </label>
        <details open={pack === "custom" || undefined}>
          <summary>自定义章节</summary>
          <p>从现有知识点添加，每章最多 12 个。</p>
          {chapters.map((chapter, index) => (
            <section className="course-builder" key={chapter.id}>
              <label>
                章节名称 {index + 1}
                <span className="field-frame">
                  <input
                    required
                    maxLength={36}
                    value={chapter.name}
                    onChange={(event) =>
                      edit(chapter.id, { name: event.target.value })
                    }
                  />
                </span>
              </label>
              {!!chapter.topics.length && (
                <ul>
                  {chapter.topics.map((id) => (
                    <li key={id}>
                      {nodes.find((node) => node.id === id)?.name ?? id}{" "}
                      <button
                        type="button"
                        onClick={() =>
                          edit(chapter.id, {
                            topics: chapter.topics.filter(
                              (topic) => topic !== id,
                            ),
                          })
                        }
                      >
                        移除
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {chapter.topics.length < 12 && (
                <TopicSelect
                  optional
                  label={"添加考点到章节 " + (index + 1)}
                  value=""
                  excluded={chapter.topics}
                  onChange={(id) => {
                    if (id)
                      edit(chapter.id, { topics: [...chapter.topics, id] });
                  }}
                />
              )}
              <button
                type="button"
                onClick={() =>
                  setChapters((list) =>
                    list.filter((item) => item.id !== chapter.id),
                  )
                }
              >
                移除自定义章节
              </button>
            </section>
          ))}
          <button
            type="button"
            disabled={chapters.length >= 80}
            onClick={() => {
              setPack("custom");
              setChapters((list) => [
                ...list,
                { id: crypto.randomUUID(), name: "", topics: [] },
              ]);
            }}
          >
            新增章节
          </button>
        </details>
        <button className="primary" disabled={!valid}>
          保存课程包
        </button>
      </fieldset>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
