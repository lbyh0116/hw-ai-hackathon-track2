const { app, BrowserWindow } = require("electron");
const path = require("node:path");
let window;
app.whenReady().then(() => {
  window = new BrowserWindow({ webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
  window.loadFile(path.join(__dirname, "../dist/index.html"));
});
app.on("window-all-closed", () => app.quit());
