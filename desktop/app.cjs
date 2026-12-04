const { app, BrowserWindow, Menu, ipcMain, nativeImage } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createAnalysis } = require("./analysis.cjs");
const { configureKey, loadKey } = require("./credentials.cjs");
const { openWorkspace } = require("./workspace.cjs");
const entry = path.join(__dirname, "../dist/index.html");
const entryUrl = pathToFileURL(entry).href;

function decodePng(bytes, width, height) {
  const image = nativeImage.createFromBuffer(bytes, { scaleFactor: 1 });
  const size = image.getSize();
  if (!image.isEmpty() && size.width === width && size.height === height) return image.toPNG();
}

function startDesktop(analysisOptions = {}) {
  if (process.platform === "win32") app.setAppUserModelId("school.trace.study");
  const configure = process.argv.includes("--configure-deepseek");
  const clear = process.argv.includes("--clear-deepseek");
  const configuredKey = configure ? process.env.TRACE_DEEPSEEK_API_KEY : undefined;
  delete process.env.TRACE_DEEPSEEK_API_KEY;

  if (!app.requestSingleInstanceLock()) {
    if (configure || clear) {
      console.error("Close TRACE before changing its DeepSeek credential.");
      app.exit(1);
    } else app.quit();
    return;
  }
  let win;
  let analysis;
  let workspace;
  function trusted(event) {
    return win && !win.isDestroyed() && event.sender === win.webContents &&
      event.senderFrame === win.webContents.mainFrame && event.senderFrame?.url === entryUrl;
  }
  function openWindow() {
    win = new BrowserWindow({
      title: "回路 TRACE",
      icon: path.join(__dirname, "trace-icon.png"),
      width: 1440,
      height: 940,
      minWidth: 880,
      minHeight: 660,
      backgroundColor: "#121512",
      show: false,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, "preload.cjs"),
      },
    });
    Menu.setApplicationMenu(null);
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (event) => event.preventDefault());
    win.webContents.on("will-frame-navigate", (event) => event.preventDefault());
    win.webContents.on("did-start-navigation", () => analysis.cancel());
    win.webContents.on("render-process-gone", () => analysis.cancel());
    win.once("closed", () => {
      analysis.cancel();
      win = undefined;
    });
    win.once("ready-to-show", () => win.show());
    win.loadFile(entry);
  }
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    const directory = app.getPath("userData");
    if (configure || clear) {
      try {
        configureKey(directory, configuredKey, clear);
        app.exit(0);
      } catch {
        console.error("TRACE could not update its DeepSeek credential. Check the project key and OS credential storage.");
        app.exit(1);
      }
      return;
    }
    analysis = createAnalysis({ apiKey: loadKey(directory), decodePng, ...analysisOptions });
    ipcMain.handle("trace:settings:deepseek", (event, key) => {
      if (!trusted(event)) throw Error("Invalid settings request");
      try {
        configureKey(directory, key, key === null);
        analysis.cancel();
        analysis = createAnalysis({ decodePng, ...analysisOptions, apiKey: loadKey(directory) });
        return { ok: true, configured: analysis.available };
      } catch {
        return { ok: false };
      }
    });
    ipcMain.handle("trace:analysis:available", (event) => !!trusted(event) && analysis.available);
    ipcMain.handle("trace:analysis:start", (event, id, payload) => trusted(event)
      ? analysis.start(id, payload)
      : { ok: false, code: "invalid" });
    ipcMain.on("trace:analysis:cancel", (event, id) => {
      if (trusted(event) && typeof id === "string") analysis.cancel(id);
    });

    function handleWorkspace(channel, action) {
      ipcMain.handle("trace:workspace:" + channel, (event, value) => {
        if (!trusted(event)) throw Error("本地档案请求无效。");
        try {
          workspace ??= openWorkspace(directory);
          return workspace[action](value);
        } catch {
          throw Error("本地档案操作失败，请检查存储空间和档案文件。");
        }
      });
    }
    handleWorkspace("load", "load");
    handleWorkspace("initialize", "initialize");
    handleWorkspace("save", "save");

    openWindow();
    app.on("activate", () => {
      if (!win) openWindow();
    });
  });
  app.on("before-quit", () => workspace?.close());
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}

module.exports = { startDesktop };
