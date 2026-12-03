import { useEffect, useRef, useState } from "react";
import { FileImage, ImagePlus, ScanLine, Upload, X } from "./PixelIcons";
import { demo as baseDemo, nodes } from "./catalog";
import {
  AnnotationFields,
  changeTopic,
  emptyAnnotation,
} from "./AnnotationFields";
import { TopicSelect } from "./TopicSelect";
import CropImage from "./CropImage";
import { loadAnalysis } from "./analysis";
import { MathText } from "./MathText";
const demo: Draft = {
  ...baseDemo,
  title: "求函数 g(x) = log₂(x − 4) 的定义域。",
  steps: "x − 4 ≥ 0，因此 x ≥ 4。",
};
import type { Draft } from "./domain";
export type Capture = Draft & { image?: string; digest?: string };
const empty: Draft = {
  title: "",
  steps: "",
  reason: "",
  method: "",
  node: "M4",
};
function dataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(Error("图片读取失败"));
    r.readAsDataURL(file);
  });
}
const archivedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

async function openImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (archivedTypes.has(file.type)) return await dataURL(file);
    // The archive stores static images. Convert other decodable formats.
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      4096 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("无法转换图片");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
export default function Scan({
  save,
  settingsRevision = 0,
}: {
  save: (d: Capture) => Promise<void>;
  settingsRevision?: number;
}) {
  const [image, setImage] = useState(""),
    [digest, setDigest] = useState(""),
    [sample, setSample] = useState(false),
    [cropped, setCropped] = useState(false);
  const [api, setApi] = useState(window.traceAnalysis);
  const [evidenceMode, setEvidenceMode] = useState<"hidden" | "show" | "mark">(
    "hidden",
  );
  function locateEvidence(mode: "show" | "mark") {
    const next = evidenceMode === mode ? "hidden" : mode;
    setEvidenceMode(next);
    if (next !== "hidden")
      document
        .querySelector(".crop-editor-frame")
        ?.scrollIntoView({ block: "center" });
  }
  const [analyzing, setAnalyzing] = useState(false);
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState<Draft>({ ...empty }),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const picker = useRef<HTMLInputElement>(null),
    cancel = useRef<AbortController | null>(null),
    ticket = useRef(0);
  const editing = !!image || sample;
  function reset() {
    ticket.current++;
    cancel.current?.abort();
    cancel.current = null;
    setBusy(false);
    setImage("");
    setDigest("");
    setDraft({ ...empty });
    setEvidenceMode("hidden");
    setNote("");
    setSample(false);
    setCropped(false);
    setAnalyzing(false);
    setMessage("");
  }
  async function load(file: File) {
    reset();
    const current = ticket.current;
    if (file.size > 32 * 1024 * 1024) {
      setMessage("请选择 32 MB 以内的原图。高清照片可以先缩小后再导入。");
      return;
    }
    try {
      const [url, buf] = await Promise.all([
        openImage(file),
        file.arrayBuffer(),
      ]);
      const hash = await crypto.subtle.digest("SHA-256", buf);
      if (current !== ticket.current) return;
      setDigest(
        Array.from(new Uint8Array(hash), (v) =>
          v.toString(16).padStart(2, "0"),
        ).join(""),
      );
      setImage(url);
    } catch {
      if (current === ticket.current)
        setMessage(
          "无法解码这张图片。请确认文件完整，或另存为 JPG 或 PNG 后重试。",
        );
    }
  }
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      const f = e.clipboardData?.files[0];
      if (f) {
        e.preventDefault();
        void load(f);
      }
    }
    window.addEventListener("paste", paste);
    return () => {
      ticket.current++;
      window.removeEventListener("paste", paste);
      cancel.current?.abort();
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (!window.traceAnalysis) {
      void loadAnalysis().then(
        (service) => {
          if (active) setApi(service);
        },
        () => {
          if (active) setApi(undefined);
        },
      );
    }
    return () => {
      active = false;
    };
  }, [settingsRevision]);
  async function analyze() {
    if (!api || !cropped || busy || cancel.current) return;
    const controller = new AbortController();
    cancel.current = controller;
    const current = ticket.current;
    setBusy(true);
    setAnalyzing(true);
    setMessage("");
    try {
      const result = await api.analyze(
        { image, nodes, note: note.trim() },
        controller.signal,
      );
      if (current !== ticket.current) return;
      controller.signal.throwIfAborted();
      if (
        !nodes.some((n) => n.id === result.node) ||
        (["title", "steps", "reason", "method"] as const).some(
          (k) => typeof result[k] !== "string",
        )
      )
        throw Error("返回的草稿无法校验，可重试或手动录入。");
      setDraft(result);
      setEvidenceMode("hidden");
      setMessage("请对照原图核对建议，再确认归档。");
    } catch (err) {
      if (current === ticket.current) {
        setMessage(
          controller.signal.aborted
            ? "已取消分析。可继续手动录入。"
            : err instanceof Error
              ? err.message
              : "分析未完成，可重试或手动录入。",
        );
      }
    } finally {
      if (cancel.current === controller) cancel.current = null;
      if (current === ticket.current) {
        setAnalyzing(false);
        setBusy(false);
      }
    }
  }
  return (
    <>
      <header className="pagehead">
        <div>
          <small className="eyebrow">IMAGE INTAKE</small>
          <h1>扫描工作台</h1>
        </div>
      </header>
      <input
        hidden
        ref={picker}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp,.bmp,.gif,.avif,.ico"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f);
          e.target.value = "";
        }}
      />
      <section className="scan-grid">
        <div
          className="scan-source"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files[0]) void load(e.dataTransfer.files[0]);
          }}
        >
          <div className="panelbar">
            <span>
              <FileImage /> 题目原稿
            </span>
            {editing && (
              <button aria-label="更换图片" onClick={reset}>
                <X />
              </button>
            )}
          </div>
          {!editing ? (
            <div className="dropzone">
              <ImagePlus size={52} />
              <h2>放入一道错题</h2>
              <p>拖入图片，或用 Ctrl + V 粘贴截图</p>
              <button
                className="primary"
                onClick={() => picker.current?.click()}
              >
                <Upload /> 选择图片
              </button>
              <button
                className="subtle"
                onClick={() => {
                  reset();
                  setSample(true);
                  setDraft({ ...demo });
                }}
              >
                体验内置样题
              </button>
            </div>
          ) : image ? (
            <CropImage
              src={image}
              evidence={
                evidenceMode !== "hidden" ? draft.annotation?.evidence : null
              }
              onMarkEvidence={
                evidenceMode === "mark"
                  ? (evidence) => {
                      setDraft((value) => ({
                        ...value,
                        annotation: {
                          ...(value.annotation ?? emptyAnnotation),
                          evidence,
                        },
                      }));
                      setEvidenceMode("show");
                    }
                  : undefined
              }
              onCrop={async (url) => {
                const current = ++ticket.current;
                cancel.current?.abort();
                cancel.current = null;
                setAnalyzing(false);
                setBusy(true);
                try {
                  const hash = await crypto.subtle.digest(
                    "SHA-256",
                    Uint8Array.from(
                      atob(url.slice(url.indexOf(",") + 1)),
                      (ch) => ch.charCodeAt(0),
                    ),
                  );
                  if (current !== ticket.current) return;
                  setImage(url);
                  setCropped(true);
                  setDigest(
                    Array.from(new Uint8Array(hash), (v) =>
                      v.toString(16).padStart(2, "0"),
                    ).join(""),
                  );
                  setDraft({ ...empty });
                  setEvidenceMode("hidden");
                  setMessage("已裁剪，请核对选区并录入题目。");
                } finally {
                  if (current === ticket.current) setBusy(false);
                }
              }}
            />
          ) : (
            <div className="sample-paper">
              <small>原创样题 · 演示稿</small>
              <h2>对数函数</h2>
              <p>{demo.title}</p>
              <hr />
              <p>{demo.steps}</p>
            </div>
          )}
        </div>
        <form
          className="paper"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.title.trim() || busy) return;
            setBusy(true);
            try {
              await save({
                ...draft,
                image: image || undefined,
                digest: digest || (sample ? "builtin-log-linear" : undefined),
              });
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "保存失败");
            } finally {
              setBusy(false);
            }
          }}
        >
          <small className="eyebrow">EVIDENCE SHEET</small>
          <h2>图文校对</h2>
          <p>
            {sample
              ? "内置示例，可修改后归档。"
              : api
                ? cropped
                  ? "请核对裁剪图并遮去姓名等个人信息。点击发送后，裁剪图和填写的备注将发给 DeepSeek。"
                  : "可手动录入，或先框选并应用裁剪，再选择是否发送给 DeepSeek。"
                : "本地手动模式 · 可录入题干、步骤与判断。"}
          </p>
          {image && api && (
            <label>
              给 AI 的备注（选填）
              <span className="field-frame">
                <textarea
                  rows={2}
                  maxLength={500}
                  disabled={busy}
                  placeholder="例如：只分析第 2 问，蓝笔是我的订正"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </span>
            </label>
          )}
          {cropped &&
            api &&
            (analyzing ? (
              <button type="button" onClick={() => cancel.current?.abort()}>
                取消分析
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={analyze}>
                同意发送裁剪图给 DeepSeek 并分析
              </button>
            ))}
          <fieldset disabled={!editing || busy}>
            {(
              [
                ["title", "题干"],
                ["steps", "我的解题步骤（选填）"],
                ["reason", "确认的错因（选填）"],
                ["method", "方法卡（选填）"],
              ] as const
            ).map(([k, title]) => (
              <label key={k}>
                {title}
                <span className="field-frame">
                  <textarea
                    aria-label={title}
                    rows={k === "title" ? 2 : 1}
                    required={k === "title"}
                    value={draft[k]}
                    onChange={(e) =>
                      setDraft({ ...draft, [k]: e.target.value })
                    }
                  />
                </span>
              </label>
            ))}
            {[draft.title, draft.steps, draft.reason, draft.method].some(
              (value) => /\$|\\[(\[]/.test(value),
            ) && (
              <details className="formula-preview" open>
                <summary>公式预览</summary>
                {[
                  ["题干", draft.title],
                  ["步骤", draft.steps],
                  ["错因", draft.reason],
                  ["方法卡", draft.method],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label}>
                      <strong>{label}</strong>
                      <p>
                        <MathText text={value} />
                      </p>
                    </div>
                  ))}
              </details>
            )}
            <label>
              归档节点
              <span className="field-frame">
                <TopicSelect
                  value={draft.node}
                  onChange={(node) => setDraft(changeTopic(draft, node))}
                />
              </span>
            </label>

            <AnnotationFields draft={draft} onChange={setDraft} />
            {image && (
              <div className="actions">
                {draft.annotation?.evidence && (
                  <button type="button" onClick={() => locateEvidence("show")}>
                    {evidenceMode === "show" ? "隐藏证据位置" : "定位原图证据"}
                  </button>
                )}
                <button type="button" onClick={() => locateEvidence("mark")}>
                  {evidenceMode === "mark" ? "取消标记" : "手动标记证据"}
                </button>
                {draft.annotation?.evidence && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft({
                        ...draft,
                        annotation: { ...draft.annotation!, evidence: null },
                      });
                      setEvidenceMode("hidden");
                    }}
                  >
                    移除证据框
                  </button>
                )}
                {evidenceMode === "mark" && (
                  <small>在左侧原图拖出证据框。</small>
                )}
              </div>
            )}
            <button className="primary" disabled={!draft.title.trim()}>
              <ScanLine /> {busy ? "处理中…" : "确认归档"}
            </button>
          </fieldset>
        </form>
      </section>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </>
  );
}
