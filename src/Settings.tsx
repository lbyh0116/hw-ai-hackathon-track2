import { useEffect, useRef, useState } from "react";
import { X } from "./PixelIcons";

export default function Settings({
  onClose,
  onChanged,
  onProfiles,
  onExport,
  onImport,
}: {
  onClose: () => void;
  onChanged: () => void;
  onProfiles: () => void;
  onExport: () => void;
  onImport: (file: File) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const bridge = window.traceDesktop;
  const [configured, setConfigured] = useState<boolean>();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
    let active = true;
    bridge?.analysisAvailable().then(
      (value) => {
        if (active) setConfigured(value);
      },
      () => {
        if (active) setMessage("无法读取 DeepSeek 配置状态。");
      },
    );
    return () => {
      active = false;
    };
  }, [bridge]);

  async function update(value: string | null) {
    if (!bridge || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await bridge.setDeepSeekKey(value);
      if (!result.ok) throw Error();
      setKey("");
      setConfigured(result.configured);
      onChanged();
      setMessage(
        value === null
          ? "已清除本机 Key。"
          : "已保存。可前往扫描工作台发送裁剪图，验证 Key 是否可用。",
      );
    } catch {
      setMessage("更新失败。请检查 Key 格式和系统凭据存储。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      className="modal settings-dialog"
      ref={dialog}
      aria-labelledby="settings-title"
      onClose={onClose}
    >
      <button
        className="close"
        aria-label="关闭设置"
        onClick={() => dialog.current?.close()}
      >
        <X />
      </button>
      <h2 id="settings-title">设置</h2>
      <h3>DeepSeek API</h3>
      <p className="settings-status">
        {!bridge
          ? "请在 TRACE 桌面版配置。"
          : configured === undefined
            ? "正在读取配置状态…"
            : configured
              ? "已配置本机 Key"
              : "尚未配置 Key"}
      </p>
      {bridge && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (key.trim()) void update(key.trim());
          }}
        >
          <label>
            DeepSeek API Key
            <span className="field-frame">
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder={configured ? "输入新 Key 以更换" : "粘贴 API Key"}
                maxLength={256}
                value={key}
                onChange={(event) => setKey(event.target.value)}
              />
            </span>
          </label>
          <div className="actions">
            <button className="primary" disabled={busy || !key.trim()}>
              保存 Key
            </button>
            {configured && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void update(null)}
              >
                清除 Key
              </button>
            )}
          </div>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      <hr />
      <h3>本地学习档案</h3>
      <button type="button" onClick={onProfiles}>
        管理档案
      </button>
      <hr />
      <h3>档案备份</h3>
      <p>包含错题图片和复习历史。导入会创建新档案。</p>
      <div className="actions">
        <button onClick={onExport}>导出备份</button>
        <label>
          导入备份
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={async (event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              setBusy(true);
              try {
                await onImport(file);
                setMessage("已导入学习档案。");
              } catch {
                setMessage("导入失败，请选择有效的 TRACE 备份。");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      </div>
    </dialog>
  );
}
