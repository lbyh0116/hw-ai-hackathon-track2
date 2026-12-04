import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  FileStack,
  Map,
  Network,
  Route,
  ScanLine,
  Search,
  UserRound,
  X,
} from "./PixelIcons";
import { MathText } from "./MathText";
import { BatchDelete } from "./BatchDelete";
import { KnowledgeCards } from "./KnowledgeCards";
import { CourseEditor } from "./CourseEditor";
import { curriculum } from "./curriculum";
import { knowledgeCards } from "./knowledge";
import { EvidenceOverlay } from "./EvidenceOverlay";
import { ProblemEditor } from "./ProblemEditor";

import Atlas from "./Atlas";
import Scan, { type Capture } from "./Scan";
import Review from "./Review";
import { nodes, sampleWorkspace, upgradeDemo } from "./catalog";
import { localDay, recordReview, type Problem, type Workspace } from "./domain";
import { store } from "./store";
import { useButtonFeedback, landEvidence } from "./feedback";
import { WeekActivity } from "./WeekActivity";
import Settings from "./Settings";
import { downloadBackup, restoreProfiles } from "./backup";
import "./style.css";

const pages = [
  ["map", "知识地图", Map],
  ["scan", "扫描工作台", ScanLine],
  ["problems", "个人错题库", FileStack],
  ["methods", "个人知识库", BookOpen],
  ["review", "复习路线", Route],
] as const;
type Page = (typeof pages)[number][0];
const pageColors = ["#caff00", "#96a2ff", "#deead0", "#c1ceff", "#dbff78"];
const pageNames = ["ATLAS", "INTAKE", "ARCHIVE", "METHOD", "REVIEW"];
function App() {
  useButtonFeedback();
  const [settings, showSettings] = useState(false);
  const [settingsRevision, setSettingsRevision] = useState(0);
  const [batch, setBatch] = useState(false);
  const [removing, setRemoving] = useState("");
  const [editingProblem, setEditingProblem] = useState("");
  const pendingEvidence = useRef<DOMRect | null>(null);
  const [preview, setPreview] = useState<Page | null>(null);
  const [db, setDb] = useState<Workspace>(),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const [page, setPage] = useState<Page>("map"),
    [selected, select] = useState("I4"),
    [detail, setDetail] = useState(""),
    [query, setQuery] = useState("");
  const [profiles, showProfiles] = useState(false),
    [name, setName] = useState(""),
    [grade, setGrade] = useState("高三");
  const writing = useRef(false),
    latest = useRef<Workspace | undefined>(undefined);
  useEffect(() => {
    (async () => {
      const previous = await store.load();
      const data = previous ? upgradeDemo(previous) : sampleWorkspace();
      if (data !== previous) {
        await store.save(data);
      }
      latest.current = data;
      const activeProfile = data.profiles.find(
        (profile) => profile.id === data.active,
      );
      const initial = curriculum(activeProfile?.study);
      if (
        !initial.some((chapter) =>
          chapter.nodes.some((node) => node.id === "I4"),
        )
      )
        select(initial[0]?.nodes[0]?.id ?? "F3");
      setDb(data);
    })().catch(() => setError("本地档案读取失败，请检查存储空间后重新打开。"));
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        showProfiles(false);
      }
    }
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  async function commit(fn: (data: Workspace) => Workspace) {
    if (writing.current || !latest.current)
      throw Error("正在保存，请稍后重试。");
    writing.current = true;
    try {
      const next = fn(latest.current);
      await store.save(next);
      latest.current = next;
      setDb(next);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "本地保存失败");
      throw e;
    } finally {
      writing.current = false;
    }
  }
  if (!db)
    return <div className="boot">{error || "正在打开本地学习档案…"}</div>;
  const profile = db.profiles.find((p) => p.id === db.active)!;
  function navigate(to: Page) {
    setPreview(null);
    setPage(to);
    setBatch(false);
    setDetail("");
    setRemoving("");
    setEditingProblem("");
    setQuery("");
    showProfiles(false);
  }
  async function updateProblems(fn: (p: Problem[]) => Problem[]) {
    await commit((d) => ({
      ...d,
      profiles: d.profiles.map((p) =>
        p.id === profile.id ? { ...p, problems: fn(p.problems) } : p,
      ),
    }));
  }
  async function archive(d: Capture) {
    const id = crypto.randomUUID();
    await updateProblems((items) => {
      if (
        items.some(
          (p) =>
            (d.digest && p.digest === d.digest) ||
            (d.image && p.image === d.image),
        )
      )
        throw Error("这张图已经归档，请在错题库查看。");
      return [
        {
          ...d,
          id,
          added: localDay(),
          due: localDay(),
          stage: 0,
          events: [],
        },
        ...items,
      ];
    });
    const node = nodes.find((n) => n.id === d.node);
    if (!node) {
      openProblem(id);
      setToast("已保存到错题库 · 待归类");
      return;
    }
    pendingEvidence.current =
      document
        .querySelector(".crop-frame,.sample-paper")
        ?.getBoundingClientRect() ?? null;
    select(d.node);
    navigate("map");
    setToast("已归档到 " + node.name);
  }
  const openProblem = (id: string) => {
    navigate("problems");
    setDetail(id);
  };
  const item = profile.problems.find((p) => p.id === detail);
  const filtered = profile.problems.filter((p) =>
    (
      p.title +
      p.reason +
      p.method +
      nodes.find((n) => n.id === p.node)?.name
    ).includes(query),
  );
  const knowledge = knowledgeCards(profile.problems, profile.study?.knowledge);
  const cards = knowledge.filter(({ title, method }) =>
    (title + method).includes(query),
  );
  const pageIndex = pages.findIndex(([id]) => id === page);
  const serial = String(pageIndex + 1).padStart(3, "0");
  return (
    <MotionConfig reducedMotion="user">
      <div
        className="app console"
        style={{ "--channel": pageColors[pageIndex] } as React.CSSProperties}
      >
        <header className="mast">
          <div className="mast-brand">
            <span aria-hidden="true">▚</span> TRACE
          </div>
          <div className="mast-page">
            <b>{serial}</b>
            <span>
              {pageNames[pageIndex]}
              <strong>{pages[pageIndex][1]}</strong>
            </span>
            <i aria-hidden="true" />
          </div>
          <div className="mast-stats">
            {[
              ["错题", profile.problems.length],
              ["方法", knowledge.length],
              [
                "练习",
                profile.problems.reduce((sum, p) => sum + p.events.length, 0),
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <small>{label}</small>
                <b>{String(value).padStart(2, "0")}</b>
              </div>
            ))}
          </div>
          <WeekActivity profile={profile} />
          <button className="mast-settings" onClick={() => showSettings(true)}>
            <Boxes size={16} /> 设置
          </button>
          <button className="mast-profile" onClick={() => showProfiles(true)}>
            <UserRound />
            <span>
              {profile.name}
              <small>{profile.grade}数学</small>
            </span>
            <ChevronDown />
          </button>
        </header>
        <aside
          className="channel-rail"
          onMouseLeave={() => setPreview(null)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node))
              setPreview(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setPreview(null);
          }}
        >
          <nav aria-label="学习工作区">
            {pages.map(([id, label, Icon], i) => (
              <button
                key={id}
                aria-label={label}
                aria-current={page === id ? "page" : undefined}
                onMouseEnter={() => setPreview(id)}
                onFocus={() => setPreview(id)}
                className="channel-tab"
                style={{ "--tab": pageColors[i] } as React.CSSProperties}
                onClick={() => navigate(id)}
              >
                <b>{String(i + 1).padStart(3, "0")}</b>
                <Icon />
                <span>{label}</span>
                <small aria-hidden="true">{pageNames[i]}</small>
              </button>
            ))}
          </nav>
          {preview && (
            <section className="rail-preview">
              <small>
                {pageNames[pages.findIndex(([id]) => id === preview)]}
              </small>
              <h3>{pages.find(([id]) => id === preview)?.[1]}</h3>
              {preview === "problems" ? (
                profile.problems.slice(0, 3).map((p) => (
                  <button key={p.id} onClick={() => openProblem(p.id)}>
                    <MathText text={p.title} />
                  </button>
                ))
              ) : preview === "methods" ? (
                <p>{knowledge.length} 张知识卡</p>
              ) : (
                <p>
                  {preview === "review"
                    ? profile.problems.filter(
                        (p) => p.reason && p.stage < 4 && p.due <= localDay(),
                      ).length + " 个到期问题"
                    : preview === "scan"
                      ? "图片导入 · 裁剪 · 图文校对"
                      : nodes.length + " 个知识节点"}
                </p>
              )}
              <button onClick={() => navigate(preview)}>进入工作区 →</button>
            </section>
          )}
          <div className="rail-storage" title="本地存储">
            <Network size={12} /> LOCAL
          </div>
        </aside>
        <main>
          <div className="topbar">
            <span>
              <Network size={14} /> 学习空间 <ChevronRight size={13} />{" "}
              {pageNames[pageIndex]} / {serial}
            </span>
            <i aria-hidden="true" />
          </div>
          <div key={page} className="channel-wipe" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} />
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              className="content"
              key={page + profile.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {page === "map" && (
                <Atlas
                  profile={profile}
                  selected={selected}
                  select={select}
                  scan={() => navigate("scan")}
                  review={() => navigate("review")}
                  onSelectedMount={(element) => {
                    if (pendingEvidence.current) {
                      landEvidence(pendingEvidence.current, element);
                      pendingEvidence.current = null;
                    }
                  }}
                  openProblem={openProblem}
                />
              )}
              {page === "scan" && (
                <Scan save={archive} settingsRevision={settingsRevision} />
              )}
              {page === "review" && (
                <Review
                  profile={profile}
                  record={(id, event) =>
                    updateProblems((items) =>
                      items.map((p) =>
                        p.id === id ? recordReview(p, event) : p,
                      ),
                    )
                  }
                />
              )}
              {(page === "problems" || page === "methods") && (
                <>
                  <header className="pagehead">
                    <div>
                      <small className="eyebrow">
                        {page === "problems"
                          ? "PROBLEM ARCHIVE"
                          : "METHOD INDEX"}
                      </small>
                      <h1>
                        {page === "problems" ? "个人错题库" : "个人知识库"}
                      </h1>
                    </div>
                    {!batch && <button onClick={() => setBatch(true)}>批量编辑</button>}
                  </header>
                  <label className="search">
                    <Search />
                    <input
                      aria-label={
                        page === "methods"
                          ? "搜索知识点或方法"
                          : "搜索题目或知识点"
                      }
                      placeholder={
                        page === "methods"
                          ? "搜索知识点或方法"
                          : "搜索题目、错因或知识点"
                      }
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  {batch ? (
                    <BatchDelete
                      key={JSON.stringify([profile.id, page, query])}
                      entries={page === "problems" ? filtered : cards}
                      methods={page === "methods"}
                      done={() => setBatch(false)}
                      remove={async (ids) => {
                        const selected = new Set(ids);
                        if (page === "problems") {
                          await updateProblems(items => items.filter(p => !selected.has(p.id)));
                          if (selected.has(detail)) setDetail("");
                        } else {
                          const topics = new Set(knowledge.filter(c => selected.has(c.id)).flatMap(c => c.topics));
                          await commit(data => ({
                            ...data,
                            profiles: data.profiles.map(p => p.id !== profile.id ? p : {
                              ...p,
                              problems: p.problems.map(item => topics.has(item.node) ? { ...item, method: "" } : item),
                              study: { ...p.study, knowledge: p.study?.knowledge?.filter(g => !g.topics.some(t => topics.has(t))) ?? [] },
                            }),
                          }));
                        }
                        setToast(`已删除 ${ids.length} 项`);
                      }}
                    />
                  ) : page === "problems" ? (
                    <div className="archive-desk">
                      <div className="library">
                        {filtered.map((p) => (
                          <button
                            key={p.id}
                            className="library-row"
                            aria-pressed={detail === p.id}
                            onClick={() => {
                              if (detail !== p.id) {
                                setEditingProblem("");
                                setRemoving("");
                              }
                              setDetail(p.id);
                            }}
                          >
                            <span className="code">{p.node}</span>
                            <div>
                              <b>
                                <MathText text={p.title} />
                              </b>
                              <small>
                                <MathText text={p.reason || "待补充错因"} /> ·{" "}
                                {p.added}
                              </small>
                            </div>
                            <ArrowUpRight />
                          </button>
                        ))}
                        {!filtered.length && (
                          <p className="empty">没有匹配的错题。</p>
                        )}
                      </div>
                      {item ? (
                        <article
                          aria-label="错题详情"
                          className="archive-sheet paper"
                        >
                          {editingProblem === item.id ? (
                            <ProblemEditor
                              key={item.id}
                              problem={item}
                              cancel={() => setEditingProblem("")}
                              save={async (draft) => {
                                await updateProblems((items) =>
                                  items.map((problem) =>
                                    problem.id === item.id
                                      ? { ...problem, ...draft }
                                      : problem,
                                  ),
                                );
                                setEditingProblem("");
                                setToast("错题已更新");
                              }}
                            />
                          ) : (
                            <>
                              <button
                                type="button"
                                className="archive-edit"
                                onClick={() => setEditingProblem(item.id)}
                              >
                                编辑错题
                              </button>
                              <small className="eyebrow">
                                {item.node === "M4"
                                  ? "待归类"
                                  : item.node +
                                    " · " +
                                    (nodes.find((n) => n.id === item.node)
                                      ?.name ?? "旧分类")}
                              </small>
                              <h2>
                                <MathText text={item.title} />
                              </h2>
                              {item.annotation?.basis && (
                                <p>
                                  <MathText text={item.annotation.basis} />
                                </p>
                              )}
                              {!!item.annotation?.related.length && (
                                <p>
                                  关联考点 ·{" "}
                                  {item.annotation.related
                                    .map(
                                      (id) =>
                                        nodes.find((n) => n.id === id)?.name ??
                                        id,
                                    )
                                    .join("、")}
                                </p>
                              )}
                              {item.image && (
                                <div className="evidence-photo">
                                  <img
                                    className="detail-img"
                                    src={item.image}
                                    alt="已归档原图"
                                  />
                                  <EvidenceOverlay
                                    box={item.annotation?.evidence}
                                  />
                                </div>
                              )}
                              {[
                                ["解题步骤", item.steps],
                                ["确认的错因", item.reason],
                                ["个人方法", item.method],
                              ].map(([k, v]) => (
                                <div key={k}>
                                  <h4>{k}</h4>
                                  <p>
                                    <MathText text={v || "待补充"} />
                                  </p>
                                </div>
                              ))}

                              <details
                                open={removing === item.id}
                                onToggle={(event) => {
                                  if (
                                    !event.currentTarget.open &&
                                    removing === item.id
                                  )
                                    setRemoving("");
                                }}
                              >
                                <summary
                                  onClick={(event) => {
                                    event.preventDefault();
                                    setRemoving(
                                      removing === item.id ? "" : item.id,
                                    );
                                  }}
                                >
                                  删除错题
                                </summary>
                                {removing === item.id && (
                                  <div>
                                    <p>删除这道错题及其复习记录？</p>
                                    <button
                                      disabled={writing.current}
                                      onClick={async () => {
                                        try {
                                          await updateProblems((items) =>
                                            items.filter(
                                              (problem) =>
                                                problem.id !== item.id,
                                            ),
                                          );
                                          setDetail("");
                                          setRemoving("");
                                          setToast("错题已删除");
                                        } catch {
                                          /* Save error shown by commit. */
                                        }
                                      }}
                                    >
                                      确认删除错题
                                    </button>
                                    <button onClick={() => setRemoving("")}>
                                      取消
                                    </button>
                                  </div>
                                )}
                              </details>
                              <h4>复习记录 · {item.events.length}</h4>
                              {item.events
                                .slice()
                                .reverse()
                                .map((e, i) => (
                                  <p key={i}>
                                    {e.day}　
                                    {
                                      {
                                        pass: "独立通过",
                                        hint: "提示后通过",
                                        miss: "需要巩固",
                                      }[e.result]
                                    }
                                  </p>
                                ))}
                            </>
                          )}
                        </article>
                      ) : (
                        <p className="empty">选择左侧错题查看详情。</p>
                      )}
                    </div>
                  ) : (
                    <KnowledgeCards
                      cards={cards}
                      allCards={knowledge}
                      groups={profile.study?.knowledge ?? []}
                      openProblem={openProblem}
                      save={async (knowledge) =>
                        commit((data) => ({
                          ...data,
                          profiles: data.profiles.map((item) =>
                            item.id === profile.id
                              ? { ...item, study: { ...item.study, knowledge } }
                              : item,
                          ),
                        }))
                      }
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        {settings && (
          <Settings
            onClose={() => showSettings(false)}
            onChanged={() => setSettingsRevision((revision) => revision + 1)}
            onExport={() => downloadBackup(db)}
            onImport={async (file) => {
              const restored = await restoreProfiles(file);
              await commit((data) => ({
                ...data,
                profiles: [...data.profiles, ...restored],
              }));
            }}
            onProfiles={() => {
              showSettings(false);
              showProfiles(true);
            }}
          />
        )}
        {profiles && (
          <div className="overlay" onClick={() => showProfiles(false)}>
            <section
              className="modal"
              role="dialog"
              aria-label="学习档案"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="close"
                aria-label="关闭"
                onClick={() => showProfiles(false)}
              >
                <X />
              </button>
              <small className="eyebrow">LOCAL PROFILES</small>
              <h2>学习档案</h2>
              {db.profiles.map((p) => (
                <button
                  className="profile-row"
                  key={p.id}
                  onClick={async () => {
                    await commit((d) => ({ ...d, active: p.id }));
                    const active = curriculum(p.study);
                    if (
                      !active.some((chapter) =>
                        chapter.nodes.some((node) => node.id === selected),
                      )
                    )
                      select(active[0]?.nodes[0]?.id ?? "F3");
                    navigate("map");
                  }}
                >
                  <UserRound />
                  {p.name} · {p.grade}数学 {p.id === profile.id && <Check />}
                </button>
              ))}
              <hr />
              <details>
                <summary>管理课程包</summary>
                <CourseEditor
                  key={profile.id}
                  study={profile.study}
                  save={async (study) => {
                    await commit((data) => ({
                      ...data,
                      profiles: data.profiles.map((item) =>
                        item.id === profile.id ? { ...item, study } : item,
                      ),
                    }));
                    const active = curriculum(study);
                    if (
                      !active.some((ch) =>
                        ch.nodes.some((n) => n.id === selected),
                      )
                    )
                      select(active[0].nodes[0].id);
                  }}
                />
              </details>
              <hr />
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!name.trim()) return;
                  const id = crypto.randomUUID();
                  await commit((d) => ({
                    ...d,
                    active: id,
                    profiles: [
                      ...d.profiles,
                      {
                        id,
                        name: name.trim(),
                        grade,
                        problems: [],
                        study: {
                          pack:
                            grade === "高一"
                              ? "foundation"
                              : grade === "高二"
                                ? "advanced"
                                : "full",
                        },
                      },
                    ],
                  }));
                  setName("");
                  if (grade === "高二") select("G1");
                  navigate("map");
                }}
              >
                <label>
                  新档案名称
                  <span className="field-frame">
                    <input
                      autoFocus
                      maxLength={24}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </span>
                </label>
                <label>
                  学习阶段
                  <span className="field-frame">
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                    >
                      {["高一", "高二", "高三"].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </span>
                </label>
                <p className="muted">当前科目包：高中数学</p>
                <button className="primary">
                  <Boxes /> 创建档案
                </button>
              </form>
            </section>
          </div>
        )}
        {toast && (
          <div className="toast" role="status">
            <Activity size={16} />
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
