import { useState } from "react";
import { BookOpen } from "./PixelIcons";
import { MathText } from "./MathText";
import type { KnowledgeGroup } from "./domain";
import { knowledgeCards } from "./knowledge";

type Card = ReturnType<typeof knowledgeCards>[number];

export function KnowledgeCards({
  cards,
  allCards,
  groups,
  save,
  openProblem,
}: {
  cards: Card[];
  allCards: Card[];
  groups: KnowledgeGroup[];
  save: (groups: KnowledgeGroup[]) => Promise<void>;
  openProblem: (id: string) => void;
}) {
  const [editing, setEditing] = useState("");
  const [text, setText] = useState("");
  const [mergeId, setMergeId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function changeTarget(card: Card, id: string) {
    setMergeId(id);
    const other = allCards.find((item) => item.id === id);
    setText(
      other && other.method !== card.method
        ? card.method + "\n" + other.method
        : card.method,
    );
  }
  return (
    <div className="card-grid">
      {cards.map((card) => (
        <article className="method" key={card.id}>
          <BookOpen />
          <h3>{card.title}</h3>
          {editing === card.id ? (
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                if (!text.trim() || busy) return;
                const other = allCards.find((item) => item.id === mergeId);
                const topics = [
                  ...new Set([...card.topics, ...(other?.topics ?? [])]),
                ];
                setBusy(true);
                setError("");
                try {
                  await save([
                    ...groups.filter((group) =>
                      group.topics.every((id) => !topics.includes(id)),
                    ),
                    { topics, method: text.trim() },
                  ]);
                  setEditing("");
                } catch {
                  setError("未能保存知识卡，请重试。");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <fieldset disabled={busy}>
                <label>
                  合并到同一张知识卡{" "}
                  <select
                    value={mergeId}
                    onChange={(event) => changeTarget(card, event.target.value)}
                  >
                    <option value="">仅编辑本卡</option>
                    {allCards
                      .filter((item) => item.id !== card.id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  通用方法
                  <textarea
                    maxLength={2000}
                    rows={4}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    required
                  />
                </label>
                <p>只填写跨题可复用的方法，原题数字、题干和答案留在错题库。</p>
                <button
                  type="submit"
                  disabled={!text.trim() || text.length > 2000}
                >
                  {mergeId ? "保存合并" : "保存方法"}
                </button>
                <button type="button" onClick={() => setEditing("")}>
                  取消
                </button>
              </fieldset>
              {error && <p role="status">{error}</p>}
            </form>
          ) : (
            <>
              <p>
                <MathText text={card.method} />
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditing(card.id);
                  setText(card.method);
                  setMergeId("");
                  setError("");
                }}
              >
                编辑或合并知识卡
              </button>
            </>
          )}
          {!!card.sourceIds.length && (
            <details>
              <summary>查看关联错题 · {card.sourceIds.length} 道</summary>
              {card.sourceIds.map((id, index) => (
                <button key={id} type="button" onClick={() => openProblem(id)}>
                  查看来源 {index + 1}
                </button>
              ))}
            </details>
          )}
        </article>
      ))}
      {!cards.length && <p className="empty">没有匹配的方法卡。</p>}
    </div>
  );
}
