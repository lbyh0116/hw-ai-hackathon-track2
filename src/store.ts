import { get, set } from "idb-keyval";
import type { Workspace, WorkspaceStore } from "./domain";
const key = "trace.workspace.v1";
export const store: WorkspaceStore = {
  load: () => get<Workspace>(key),
  save: (value) => set(key, value),
};
