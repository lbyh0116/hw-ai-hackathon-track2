const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("traceDesktop", {
  analysisAvailable: () => ipcRenderer.invoke("trace:analysis:available"),
  startAnalysis: (id, payload) => ipcRenderer.invoke("trace:analysis:start", id, payload),
  cancelAnalysis: (id) => ipcRenderer.send("trace:analysis:cancel", id),
});
