const { app, BrowserWindow, Menu } = require("electron");
const path = require("node:path");

function openWindow() {
  const win = new BrowserWindow({
    title: "回路 TRACE",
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
    },
  });
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.once("ready-to-show", () => win.show());
  win.loadFile(path.join(__dirname, "../dist/index.html"));
}
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    openWindow();
    app.on("activate", () => {
      if (!BrowserWindow.getAllWindows().length) openWindow();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
