import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CornerDownRight,
  Route as RouteIcon,
} from "./PixelIcons";
import { planRoutes } from "./reviewPlan";
import { matchesAnswer } from "./exercises";
import { relatedPractice } from "./practice";
import { MathText } from "./MathText";
import { localDay, type Profile, type ReviewEvent } from "./domain";
export default function Review({
  profile,
  record,
}: {
  profile: Profile;
  record: (id: string, e: ReviewEvent) => Promise<void>;
}) {
  const sessionKey = "trace.review.v1." + profile.id;
  const [saved] = useState(() => {
    try {
      const session = JSON.parse(
        localStorage.getItem(sessionKey) || "null",
      ) as {
        queue: string[];
        index: number;
        answer: string;
        help: boolean;
        feedback: string;
        seed: number;
        node?: string;
        practiceId?: string;
      } | null;
      const current =
        session &&
        profile.problems.find(
          (problem) => problem.id === session.queue[session.index],
        );
      if (
        session?.node &&
        current &&
        session.node !== current.node &&
        !session.feedback
      ) {
        return { ...session, answer: "", help: false, practiceId: undefined };
      }
      return session;
    } catch {
      return null;
    }
  });
  const [queue, setQueue] = useState<string[]>(saved?.queue || []),
    [index, setIndex] = useState(saved?.index || 0),
    [answer, setAnswer] = useState(saved?.answer || "");
  const [help, setHelp] = useState(saved?.help || false),
    [feedback, setFeedback] = useState(saved?.feedback || ""),
    [busy, setBusy] = useState(false);
  const [practiceId, setPracticeId] = useState(saved?.practiceId);
  const p = profile.problems.find((v) => v.id === queue[index]);
  useEffect(() => {
    if (index < queue.length && !p) {
      setIndex(index + 1);
      setAnswer("");
      setHelp(false);
      setFeedback("");
      setPracticeId(undefined);
    }
  }, [index, p, queue.length]);
  const [minutes, setMinutes] = useState(12);
  const routes = planRoutes(profile.problems, localDay(), minutes);
  const [seed, setSeed] = useState(saved?.seed || 0);
  useEffect(() => {
    try {
      if (queue.length)
        localStorage.setItem(
          sessionKey,
          JSON.stringify({
            queue,
            index,
            answer,
            help,
            feedback,
            seed,
            node: p?.node,
            practiceId,
          }),
        );
      else localStorage.removeItem(sessionKey);
    } catch {
      /* The current session remains usable when storage is full. */
    }
  }, [
    queue,
    index,
    answer,
    help,
    feedback,
    seed,
    sessionKey,
    p?.node,
    practiceId,
  ]);
  const choices = p ? relatedPractice(p, seed) : [];
  const practice =
    practiceId === "original"
      ? undefined
      : practiceId
        ? choices.find((item) => item.id === practiceId)
        : (choices.find((item) => item.id === "variant-0") ??
          choices.find((item) => item.node === p?.node));
  const ex = practice?.auto;
  const appliesToProgress = !practice || practice.node === p?.node;
  function choose(id: string) {
    if (busy || feedback) return;
    setPracticeId(id);
    setAnswer("");
    setHelp(false);
  }
  function next() {
    setFeedback("");
    setAnswer("");
    setHelp(false);
    setIndex(index + 1);
    setSeed(seed + 1);
    setPracticeId(undefined);
  }
  async function finish(correct: boolean) {
    if (!p || feedback || busy) return;
    setBusy(true);
    try {
      if (appliesToProgress)
        await record(p.id, {
          day: localDay(),
          result: correct ? (help ? "hint" : "pass") : "miss",
          variant: !!ex,
        });
      setFeedback(
        !appliesToProgress
          ? correct
            ? "关联考点练习已核对。"
            : "关联考点仍可继续练习。" + (ex ? " 参考答案：" + ex.answer : "")
          : correct
            ? help
              ? "已记录提示后通过，明天再试。"
              : "已记录独立完成。"
            : "已记录本次困难，明天再试。" +
              (ex ? " 参考答案：" + ex.answer : ""),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className="pagehead">
        <div>
          <small className="eyebrow">REVIEW ROUTES</small>
          <h1>复习路线</h1>
        </div>
      </header>
      {!queue.length ? (
        <>
          <label>
            本次可用时间{" "}
            <select
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            >
              {[3, 6, 12, 21, 30].map((value) => (
                <option key={value} value={value}>
                  {value} 分钟
                </option>
              ))}
            </select>
          </label>
          <div className="routes">
            {routes.map((r) => (
              <button
                className="route-card"
                key={r.name}
                onClick={() => {
                  setQueue(r.items.map((v) => v.id));
                  setIndex(0);
                  setPracticeId(undefined);
                  setSeed(r.items[0].events.length);
                }}
              >
                <RouteIcon />
                <h2>{r.name}</h2>
                <p>
                  {r.items.length} 个问题 · 约 {r.items.length * 3} 分钟
                </p>
                <p>{r.description}</p>
                <span>
                  开始复习 <ArrowRight />
                </span>
              </button>
            ))}
          </div>
          {!routes.length && (
            <p className="empty">
              暂无待巩固问题。确认错因后，相关题目会出现在这里。
            </p>
          )}
        </>
      ) : !p ? (
        <section className="paper">
          <Check />
          <h2>本条路线已完成</h2>
          <p>本次练习结果已写入个人记录。</p>
          <button onClick={() => setQueue([])}>返回路线</button>
        </section>
      ) : (
        <section className="paper exercise">
          <small className="eyebrow">
            {index + 1} / {queue.length} · {practice?.source ?? "原题自评"}
          </small>
          <button
            className="end-route"
            disabled={busy}
            onClick={() => {
              setQueue([]);
              setAnswer("");
              setFeedback("");
              setHelp(false);
              setPracticeId(undefined);
            }}
          >
            结束本次路线
          </button>
          <h2>
            <MathText text={practice?.prompt || p.title} />
          </h2>
          {!!choices.length && !feedback && (
            <details className="practice-options">
              <summary>查找同类题 · {choices.length} 道</summary>
              <div role="group" aria-label="同类题结果">
                {choices.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    aria-pressed={practice?.id === candidate.id}
                    disabled={busy}
                    onClick={() => choose(candidate.id)}
                  >
                    <MathText text={candidate.prompt} />
                    <small>
                      {candidate.source} · {candidate.match} ·{" "}
                      {candidate.auto ? "自动判分" : "自评"}
                    </small>
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={!practice}
                  disabled={busy}
                  onClick={() => choose("original")}
                >
                  重做原题
                </button>
              </div>
            </details>
          )}
          {!appliesToProgress && (
            <p>本题用于补练关联考点，原题的巩固进度保持当前状态。</p>
          )}
          <label>
            我的答案
            <span className="field-frame">
              <input
                value={answer}
                disabled={!!feedback || busy}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </span>
          </label>
          {!feedback && (
            <>
              <button
                className="plain"
                onClick={() => setHelp(true)}
                disabled={busy}
              >
                查看方法提示
              </button>
              {help && (
                <p className="hint">
                  <CornerDownRight />
                  <MathText text={practice?.hint || p.method || p.reason} />
                </p>
              )}
              {ex ? (
                <button
                  className="primary"
                  disabled={!answer.trim() || busy}
                  onClick={() => finish(matchesAnswer(ex, answer))}
                >
                  核对答案
                </button>
              ) : (
                <div className="actions">
                  <button
                    disabled={!answer.trim() || busy}
                    onClick={() => finish(true)}
                  >
                    自评掌握
                  </button>
                  <button disabled={busy} onClick={() => finish(false)}>
                    还需练习
                  </button>
                </div>
              )}
            </>
          )}
          {feedback && (
            <>
              {practice?.reference && (
                <p>
                  <strong>参考解法</strong>{" "}
                  <MathText text={practice.reference} />
                </p>
              )}
              <p role="status">{feedback}</p>
              <button className="primary" onClick={next}>
                {index + 1 === queue.length ? "完成路线" : "下一题"}
                <ArrowRight />
              </button>
            </>
          )}
        </section>
      )}
    </>
  );
}
