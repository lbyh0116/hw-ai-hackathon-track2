import { get, set } from "idb-keyval";
import type { Workspace, WorkspaceStore } from "./domain";

const key = "trace.workspace.v1";
export const store: WorkspaceStore = {
  async load() {
    const bridge = window.traceDesktop;
    if (!bridge) return get<Workspace>(key);
    const current = await bridge.loadWorkspace();
    if (current.initialized) return current.workspace ?? undefined;

    // Retain IndexedDB as a recovery copy. SQLite commits import and marker together.
    const legacy = await get<Workspace>(key);
    return (await bridge.initializeWorkspace(legacy ?? null)) ?? undefined;
  },
  save(value) {
    const bridge = window.traceDesktop;
    return bridge ? bridge.saveWorkspace(value) : set(key, value);
  },
};
