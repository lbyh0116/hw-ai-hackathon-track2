const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { safeStorage } = require("electron");

function credentialAvailable() {
  const backend = process.platform === "linux" ? safeStorage.getSelectedStorageBackend() : "";
  return backend !== "basic_text" && backend !== "unknown" && safeStorage.isEncryptionAvailable();
}

function validKey(key) {
  return typeof key === "string" && /^[a-zA-Z0-9_-]{16,256}$/.test(key);
}

function loadKey(directory) {
  try {
    const file = path.join(directory, "deepseek-key.enc");
    if (!fs.existsSync(file) || !credentialAvailable()) return;
    const key = safeStorage.decryptString(fs.readFileSync(file));
    return validKey(key) ? key : undefined;
  } catch {
    return undefined;
  }
}

function configureKey(directory, key, clear) {
  const file = path.join(directory, "deepseek-key.enc");
  if (clear) {
    fs.rmSync(file, { force: true });
    return;
  }
  if (!validKey(key) || !credentialAvailable()) throw Error("Credential unavailable");
  fs.mkdirSync(directory, { recursive: true });
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(temporary, safeStorage.encryptString(key), { flag: "wx", mode: 0o600 });
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

module.exports = { loadKey, configureKey };
