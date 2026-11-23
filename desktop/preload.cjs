const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("traceDesktop", {
  analysisAvailable: () => ipcRenderer.invoke("trace:analysis:available"),
  startAnalysis: (id, payload) => ipcRenderer.invoke("trace:analysis:start", id, payload),
  cancelAnalysis: (id) => ipcRenderer.send("trace:analysis:cancel", id),
  loadWorkspace: () => ipcRenderer.invoke("trace:workspace:load"),
  initializeWorkspace: (value) => ipcRenderer.invoke("trace:workspace:initialize", value),
  saveWorkspace: (value) => ipcRenderer.invoke("trace:workspace:save", value),
});
