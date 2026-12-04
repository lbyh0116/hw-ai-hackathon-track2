import { useState } from "react";
import { MathText } from "./MathText";

type Entry = { id: string; title: string };
export function BatchDelete({ entries, methods, remove, done }: {
  entries: Entry[];
  methods: boolean;
  remove: (ids: string[]) => Promise<void>;
  done: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const all = entries.length > 0 && selected.length === entries.length;
  async function submit() {
    if (!selected.length || busy) return;
    setBusy(true);
    try {
      await remove(selected);
      done();
    } catch {
      setError("删除未完成，请重试。");
      setBusy(false);
    }
  }
  return <section className="batch-panel" aria-label="批量选择">
    <fieldset disabled={busy}>
      <div className="actions">
        <button disabled={confirming || !entries.length} onClick={() => setSelected(all ? [] : entries.map(e => e.id))}>{all ? "取消全选" : "全选当前结果"}</button>
        <span role="status">已选 {selected.length} 项</span>
        {!confirming && <button disabled={!selected.length} onClick={() => setConfirming(true)}>删除所选</button>}
        <button onClick={done}>退出批量编辑</button>
      </div>
      {confirming && <div className="batch-confirm">
        <p>{methods ? "将删除所选方法卡及其来源错题中的方法笔记，保留题目、错因和复习记录。" : "将删除所选错题及其复习记录，并更新知识卡的来源。"}</p>
        <div className="actions">
          <button onClick={submit}>确认删除 {selected.length} 项</button>
          <button onClick={() => setConfirming(false)}>返回选择</button>
        </div>
      </div>}
      {error && <p role="alert">{error}</p>}
      {entries.map(e => <label key={e.id} className="batch-entry">
        <input type="checkbox" disabled={confirming} checked={selected.includes(e.id)}
          onChange={ev => setSelected(ev.target.checked ? [...selected, e.id] : selected.filter(id => id !== e.id))} />
        <MathText text={e.title} />
      </label>)}
      {!entries.length && <p>没有匹配的记录。</p>}
    </fieldset>
  </section>;
}
