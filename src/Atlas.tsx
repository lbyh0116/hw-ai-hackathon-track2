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
import { Terrain } from "./Terrain";
import { nodes, sections, colors } from "./catalog";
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
const paths = [
  "M62 114 H183 L224 73 H370",
  "M72 240 H147 L191 196 H322 L377 141 H457",
  "M118 325 H226 L249 302 H346 L384 264 H487",
];
export default function Atlas({
  profile,
  selected,
  select,
  scan,
  review,
  onSelectedMount,
  openProblem,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [list, setList] = useState(false);
  const node = nodes.find((n) => n.id === selected)!;
  const problems = profile.problems.filter((p) => p.node === selected);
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
          {list ? (
            <div className="node-list">
              {nodes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => select(n.id)}
                  className={selected === n.id ? "picked" : ""}
                >
                  {n.id}　{n.name} <small>{count(n.id)} 项</small>
                </button>
              ))}
            </div>
          ) : (
            <div className="map-viewport">
              <svg
                className="atlas"
                viewBox={[
                  ((540 - 540 / zoom) * node.x) / 540,
                  ((380 - 380 / zoom) * node.y) / 380,
                  540 / zoom,
                  380 / zoom,
                ].join(" ")}
                aria-label="高中数学知识网络"
              >
                <Terrain />
                <defs>
                  <pattern
                    id="dots"
                    width="11"
                    height="11"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="1" cy="1" r=".8" fill="#556052" />
                  </pattern>
                </defs>
                <g
                  className="map-reference"
                  aria-hidden="true"
                  fill="none"
                  stroke="#36432f"
                  strokeWidth=".8"
                >
                  <path d="M20 55h16m-8 -8v16 M510 325h16m-8 -8v16 M23 350h19 M510 35h19" />
                  <path strokeDasharray="2 7" d="M18 50h504 M18 345h504" />
                </g>
                <g fill="none" stroke="#404a39" strokeDasharray="3 6">
                  <path d="M183 114 V165 L191 173 V196 M322 196 V220 L366 264 H384" />
                </g>
                {paths.map((d, i) => (
                  <path
                    key={d}
                    d={d}
                    fill="none"
                    stroke={colors[i]}
                    className="line-reveal"
                    pathLength="1"
                    strokeWidth="2.6"
                  />
                ))}
                {nodes.map((n) => {
                  const active = n.id === selected;
                  return (
                    <g
                      key={n.id}
                      role="button"
                      tabIndex={0}
                      aria-label={n.name}
                      aria-pressed={active}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          select(n.id);
                        }
                      }}
                      onClick={() => select(n.id)}
                      ref={(el) => {
                        if (active && el) onSelectedMount(el);
                      }}
                      className="mapnode"
                      transform={"translate(" + n.x + " " + n.y + ")"}
                    >
                      <rect
                        x="-21"
                        y="-21"
                        width="42"
                        height="49"
                        fill="transparent"
                      />
                      {active && (
                        <g stroke="#d4ff60" fill="none" className="locator">
                          <path d="M-19 -8v-11h11 M8 -19h11v11 M19 8v11H8 M-8 19h-11V8" />
                        </g>
                      )}
                      <rect
                        x="-6"
                        y="-6"
                        width="12"
                        height="12"
                        transform="rotate(45)"
                        fill={count(n.id) ? colors[n.section] : "#151a16"}
                        stroke={colors[n.section]}
                        strokeWidth="2"
                      />
                      {unresolved.some(
                        (p) => p.node === n.id && p.due <= localDay(),
                      ) && (
                        <circle
                          r="10"
                          stroke={colors[n.section]}
                          fill="none"
                          opacity=".65"
                          strokeDasharray="2 3"
                        />
                      )}
                      {active && (
                        <circle
                          r="13"
                          fill="none"
                          stroke={colors[n.section]}
                          strokeDasharray="3 4"
                        />
                      )}
                      {count(n.id) > 0 && (
                        <>
                          <circle r="2.2" fill="#191c16" />
                          <text className="problem-count" x="13" y="-11">
                            {String(count(n.id)).padStart(2, "0")}
                          </text>
                        </>
                      )}
                      <text
                        y={active ? 37 : 25}
                        className={active ? "selected-label" : ""}
                      >
                        {n.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="zoom">
                <button
                  aria-label="缩小"
                  disabled={zoom <= 1}
                  onClick={() => setZoom((v) => Math.max(1, v - 0.25))}
                >
                  <Minus />
                </button>
                <button aria-label="重置缩放" onClick={() => setZoom(1)}>
                  <Focus />
                </button>
                <button
                  aria-label="放大"
                  disabled={zoom >= 2}
                  onClick={() => setZoom((v) => Math.min(2, v + 0.25))}
                >
                  <Plus />
                </button>
              </div>
            </div>
          )}
          <div className="legend">
            {sections.map((s, i) => (
              <span key={s}>
                <i style={{ background: colors[i] }} />
                {s}
              </span>
            ))}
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
                  {p.reason || p.title}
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
