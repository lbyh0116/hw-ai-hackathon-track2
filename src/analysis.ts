import type { AnalysisService, Draft, Workspace } from "./domain";

type AnalysisReply = { ok: true; draft: Draft } | { ok: false; code: string };
export interface DesktopBridge {
  analysisAvailable(): Promise<boolean>;
  setDeepSeekKey(
    key: string | null,
  ): Promise<{ ok: true; configured: boolean } | { ok: false }>;
  startAnalysis(
    id: string,
    payload: { image: string; consent: true; note?: string },
  ): Promise<AnalysisReply>;
  cancelAnalysis(id: string): void;
  loadWorkspace(): Promise<{
    initialized: boolean;
    workspace: Workspace | null;
  }>;
  initializeWorkspace(value: Workspace | null): Promise<Workspace | null>;
  saveWorkspace(value: Workspace): Promise<void>;
}

declare global {
  interface Window {
    traceDesktop?: DesktopBridge;
  }
}

const messages: Record<string, string> = {
  invalid: "无法发送当前选区。请重新框选题目并应用裁剪，再试一次。",
  timeout: "DeepSeek 分析超时，可重试或手动录入。",
  result: "DeepSeek 返回的草稿无法校验，可重试或手动录入。",
  network: "DeepSeek 暂不可用，可重试或手动录入。",
  unavailable: "DeepSeek 凭据不可用，仍可手动录入。",
};

export async function loadAnalysis(): Promise<AnalysisService | undefined> {
  const bridge = window.traceDesktop;
  if (!bridge || !(await bridge.analysisAvailable())) return;
  return {
    async analyze({ image, nodes, note }, signal) {
      signal.throwIfAborted();
      const id = crypto.randomUUID();
      const cancel = () => bridge.cancelAnalysis(id);
      signal.addEventListener("abort", cancel, { once: true });
      try {
        const reply = await bridge.startAnalysis(id, {
          image,
          consent: true,
          ...(note ? { note } : {}),
        });
        signal.throwIfAborted();
        if (!reply.ok)
          throw Error(messages[reply.code] ?? "分析未完成，可重试或手动录入。");
        if (
          reply.draft.node !== "M4" &&
          !nodes.some(({ id }) => id === reply.draft.node)
        ) {
          throw Error(messages.result);
        }
        return reply.draft;
      } finally {
        signal.removeEventListener("abort", cancel);
      }
    },
  };
}
