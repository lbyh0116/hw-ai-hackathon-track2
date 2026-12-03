import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Crosshair,
  Focus,
  Layers3,
  Minus,
  Plus,
  Route,
} from "./PixelIcons";
import { SkillMap } from "./SkillMap";
import { MathText } from "./MathText";
import { curriculum, prerequisites, packLabels } from "./curriculum";
import { nodes, chapters, sections, colors } from "./catalog";
import { localDay, type Profile } from "./domain";

type Props = {
  profile: Profile;
  selected: string;
  select: (id: string) => void;
  scan: () => void;
  review: () => void;
  onSelectedMount: (el: SVGGElement) => void;
  openProblem: (id: string) => void;
};
export default function Atlas({
  profile,
  selected,
  select,
  scan,
  review,
  onSelectedMount,
  openProblem,
}: Props) {
  const [list, setList] = useState(false);
  const [preferredChapter, setPreferredChapter] = useState(-1);
  const [overview, setOverview] = useState(false);
  const [search, setSearch] = useState("");
  const node = nodes.find((n) => n.id === selected)!;
  const available = curriculum(profile.study);
  const contains = (chapter: (typeof chapters)[number] | undefined) =>
    chapter?.nodes.some((topic) => topic.id === selected);
  const chosen = contains(available[preferredChapter])
    ? preferredChapter
    : available.findIndex(contains);
  const chapter = available[chosen] ?? chapters[node.section];
  const crossLinks = Object.entries(prerequisites).flatMap(([target, ids]) =>
    ids.flatMap((id) => {
      const from = nodes.find((topic) => topic.id === id),
        to = nodes.find((topic) => topic.id === target);
      return from &&
        to &&
        from.section !== to.section &&
        (from.id === selected || to.id === selected)
        ? [{ from, to }]
        : [];
    }),
  );
  const query = search.trim().toLowerCase();
  const matching = query
    ? nodes.filter((item) =>
        [item.id, item.name, sections[item.section]].some((text) =>
          text.toLowerCase().includes(query),
        ),
      )
    : chapter.nodes;
  const problems = profile.problems.filter(
    (p) => p.node === selected || p.annotation?.related.includes(selected),
  );
  const unresolved = profile.problems.filter((p) => p.stage < 4 && p.reason);
  const count = (id: string) => unresolved.filter((p) => p.node === id).length;
  const due = unresolved.filter((p) => p.due <= localDay()).length;
  return (
    <>
      <header className="pagehead">
        <div>
          <small className="eyebrow">LEARNING ATLAS</small>
          <h1>
            知识地图<span className="signal">◢</span>
          </h1>
        </div>
        <button className="primary" onClick={scan}>
          <Plus /> 导入错题
        </button>
      </header>
      <div className="metrics">
        {[
          ["知识节点", nodes.length, "NODES"],
          ["待巩固问题", unresolved.length, "ACTIVE"],
          ["今日待复习", due, "DUE TODAY"],
        ].map(([label, num, unit], i) => (
          <div key={label}>
            <span>{label}</span>
            <strong className={i === 1 ? "accent" : ""}>
              {String(num).padStart(2, "0")}
            </strong>
            <small>{unit}</small>
          </div>
        ))}
      </div>
      <details
        className="chapter-overview"
        open={overview}
        onToggle={(event) => setOverview(event.currentTarget.open)}
      >
        <summary>章节总览</summary>
        <p>{packLabels[profile.study?.pack ?? "full"]}</p>
        <div className="node-list">
          {available.map(({ name, nodes: topics }, index) => {
            const active = topics.reduce(
              (sum, topic) => sum + count(topic.id),
              0,
            );
            return (
              <button
                key={index}
                onClick={() => {
                  setPreferredChapter(index);
                  select(
                    topics.find((topic) => count(topic.id))?.id ?? topics[0].id,
                  );
                  setSearch("");
                  setOverview(false);
                }}
              >
                {name} · {active} 项待巩固
              </button>
            );
          })}
        </div>
      </details>
      <div className="atlas-layout">
        <section className="map-panel">
          <div className="panelbar">
            <span>
              <Crosshair /> 数学知识网络
            </span>
            <button
              aria-label={list ? "显示线路图" : "显示节点列表"}
              onClick={() => setList(!list)}
            >
              <Layers3 size={16} />
              {list ? "线路图" : "节点列表"}
            </button>
          </div>
          <div className="atlas-controls">
            <label>
              章节
              <span className="field-frame">
                <select
                  aria-label="章节"
                  value={chosen}
                  onChange={(event) => {
                    const index = Number(event.target.value);
                    if (index < 0) return;
                    setPreferredChapter(index);
                    select(available[index].nodes[0].id);
                    setSearch("");
                  }}
                >
                  {chosen < 0 && (
                    <option value={-1}>{chapter.name} · 课包外查看</option>
                  )}
                  {available.map(({ name, nodes: topics }, index) => (
                    <option key={index} value={index}>
                      {name} ·{" "}
                      {topics.reduce(
                        (total, topic) => total + count(topic.id),
                        0,
                      )}{" "}
                      项待巩固
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label>
              搜索全部知识点
              <span className="field-frame">
                <input
                  type="search"
                  placeholder="例如：二面角、椭圆、条件概率"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </span>
            </label>
          </div>
          {list || query ? (
            <div className="node-list">
              {!matching.length && <p>没有找到匹配的知识点。</p>}
              {matching.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    select(n.id);
                    setSearch("");
                  }}
                  className={selected === n.id ? "picked" : ""}
                >
                  {n.id}　{n.name} <small>{count(n.id)} 项</small>
                </button>
              ))}
            </div>
          ) : (
            <SkillMap
              key={chapter.name + ":" + chapter.nodes[0].id}
              chapter={chapter}
              {...{ selected, select, count, onSelectedMount }}
            />
          )}
          <div className="legend">
            <span>
              <i style={{ background: "#caff00" }} />
              有待巩固问题
            </span>
            <span>
              <i style={{ background: "#5f6465" }} />
              暂无待巩固问题
            </span>
          </div>
        </section>
        <section className="inspector" key={node.id}>
          <div className="panelbar">
            <span>节点详情</span>
            <small>{node.id}</small>
          </div>
          <div className="inspect-content">
            <div
              className="node-icon"
              style={{ backgroundColor: colors[node.section] }}
            >
              <b>{node.id}</b>
              <i aria-hidden="true" />
            </div>
            <small className="eyebrow">{sections[node.section]}</small>
            <h2>{node.name}</h2>
            <p className="muted">
              {count(node.id)} 个待巩固问题 · {problems.length} 道关联错题
            </p>
            <hr />
            {!!crossLinks.length && (
              <section className="prerequisite-links" aria-label="跨章先修连线">
                <strong>跨章先修连线</strong>
                {crossLinks.map(({ from, to }) => (
                  <div key={from.id + ":" + to.id}>
                    <button onClick={() => select(from.id)}>{from.name}</button>
                    <span aria-label="先修方向">⇢</span>
                    <button onClick={() => select(to.id)}>{to.name}</button>
                  </div>
                ))}
              </section>
            )}
            <strong>关联记录</strong>
            {problems.length === 0 ? (
              <p className="muted">这个节点还没有错题。</p>
            ) : (
              problems.map((p) => (
                <button
                  className="record-link"
                  key={p.id}
                  onClick={() => openProblem(p.id)}
                >
                  <span>
                    {p.node !== selected && <small>关联考点</small>}
                    <MathText text={p.reason || p.title} />
                    {p.image && (
                      <img
                        className="record-thumbnail"
                        src={p.image}
                        alt="关联错题原图缩略图"
                        loading="lazy"
                      />
                    )}
                  </span>
                  <ArrowUpRight size={15} />
                </button>
              ))
            )}
          </div>
        </section>
      </div>
      <button className="route-banner" onClick={review}>
        <Route />
        <div>
          <b>复习路线</b>
          <span>
            {due ? "今天有 " + due + " 个问题可以巩固" : "查看你的复习安排"}
          </span>
        </div>
        <ArrowDownRight />
      </button>
    </>
  );
}
