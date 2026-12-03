const fs = require("node:fs");
const path = require("node:path");
const { createHash, randomUUID } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { validAnnotation } = require("./evidence.cjs");
const { validStudy } = require("./study-options.cjs");

const imageTypes = { png: "png", jpeg: "jpg", webp: "webp" };
const extensions = { png: "png", jpg: "jpeg", webp: "webp" };
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const textFields = (value, keys) => value && keys.every((key) => typeof value[key] === "string");

function validate(workspace) {
  if (!textFields(workspace, ["active"]) || workspace.version !== 1 ||
      !Array.isArray(workspace.profiles) ||
      !workspace.profiles.some((profile) => profile?.id === workspace.active)) {
    throw Error("Invalid workspace");
  }
  for (const profile of workspace.profiles) {
    if (!textFields(profile, ["id", "name", "grade"]) || !Array.isArray(profile.problems) ||
        (profile.study !== undefined && !validStudy(profile.study))) {
      throw Error("Invalid profile");
    }
    for (const problem of profile.problems) {
      if (!textFields(problem, ["id", "title", "steps", "reason", "method", "node", "added", "due"]) ||
          !Number.isInteger(problem.stage) || problem.stage < 0 || problem.stage > 4 ||
          (problem.digest !== undefined && typeof problem.digest !== "string") ||
          (problem.image !== undefined && typeof problem.image !== "string") ||
          (problem.annotation !== undefined && !validAnnotation(problem.annotation)) ||
          !Array.isArray(problem.events)) throw Error("Invalid problem");
      for (const event of problem.events) {
        if (!textFields(event, ["day", "result"]) || !["pass", "hint", "miss"].includes(event.result) ||
            typeof event.variant !== "boolean") throw Error("Invalid review event");
      }
    }
  }
}

function syncDirectory(directory) {
  // Windows does not allow opening a directory this way.
  if (process.platform === "win32") return;
  const fd = fs.openSync(directory, "r");
  try {
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

function imageStore(directory) {
  const images = path.join(directory, "images");
  const relativeName = /^([0-9a-f]{64})\.(png|jpg|webp)$/;

  function put(value) {
    const match = /^data:image\/(png|jpeg|webp);base64,/.exec(value);
    if (!match) throw Error("Invalid image format");
    const data = value.slice(match[0].length);
    const bytes = Buffer.from(data, "base64");
    if (!bytes.length || bytes.toString("base64") !== data) throw Error("Invalid image encoding");

    const name = digest(bytes) + "." + imageTypes[match[1]];
    const file = path.join(images, name);
    if (fs.existsSync(file)) {
      if (!fs.readFileSync(file).equals(bytes)) throw Error("Image checksum mismatch");
    } else {
      fs.mkdirSync(images, { recursive: true, mode: 0o700 });
      const temporary = path.join(images, randomUUID() + ".tmp");
      try {
        const fd = fs.openSync(temporary, "wx", 0o600);
        try {
          fs.writeFileSync(fd, bytes);
          fs.fsyncSync(fd);
        } finally {
          fs.closeSync(fd);
        }
        fs.renameSync(temporary, file);
        syncDirectory(images);
        syncDirectory(directory);
      } finally {
        fs.rmSync(temporary, { force: true });
      }
    }
    return name;
  }

  function get(name) {
    const match = relativeName.exec(name);
    if (!match) throw Error("Invalid image reference");
    const bytes = fs.readFileSync(path.join(images, name));
    if (digest(bytes) !== match[1]) throw Error("Image checksum mismatch");
    return "data:image/" + extensions[match[2]] + ";base64," + bytes.toString("base64");
  }

  return { put, get };
}

function openWorkspace(directory) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(directory, "workspace.sqlite"));
  const images = imageStore(directory);
  function transaction(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  try {
    db.exec("PRAGMA foreign_keys = ON; PRAGMA synchronous = FULL; PRAGMA busy_timeout = 3000");
    const schema = db.prepare("PRAGMA user_version").get().user_version;
    if (schema > 3) throw Error("Unsupported SQLite schema");
    if (schema === 0) transaction(() => db.exec(`
      CREATE TABLE profile (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, grade TEXT NOT NULL, position INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE problem (
        profile TEXT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
        id TEXT NOT NULL, position INTEGER NOT NULL,
        title TEXT NOT NULL, steps TEXT NOT NULL, reason TEXT NOT NULL, method TEXT NOT NULL,
        node TEXT NOT NULL, added TEXT NOT NULL, due TEXT NOT NULL, stage INTEGER NOT NULL,
        digest TEXT, image TEXT, PRIMARY KEY (profile, id)
      ) STRICT;
      CREATE TABLE review_event (
        profile TEXT NOT NULL, problem TEXT NOT NULL, position INTEGER NOT NULL,
        day TEXT NOT NULL, result TEXT NOT NULL, variant INTEGER NOT NULL CHECK(variant IN (0, 1)),
        PRIMARY KEY (profile, problem, position),
        FOREIGN KEY (profile, problem) REFERENCES problem(profile, id) ON DELETE CASCADE
      ) STRICT;
      CREATE TABLE workspace (
        singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
        active TEXT REFERENCES profile(id)
      ) STRICT;
      PRAGMA user_version = 1;
    `));
    if (schema < 2) transaction(() => db.exec(
      "ALTER TABLE problem ADD COLUMN annotation TEXT; PRAGMA user_version = 2;"
    ));
    if (schema < 3) transaction(() => db.exec(
      "ALTER TABLE profile ADD COLUMN study TEXT; PRAGMA user_version = 3;"
    ));
  } catch (error) {
    db.close();
    throw error;
  }

  const getActive = db.prepare("SELECT active FROM workspace WHERE singleton = 1");
  const setActive = db.prepare("INSERT INTO workspace VALUES (1, ?)");
  const getProfiles = db.prepare("SELECT id, name, grade, study FROM profile ORDER BY position");
  const getProblems = db.prepare(
    "SELECT id, title, steps, reason, method, node, added, due, stage, digest, image, annotation FROM problem WHERE profile = ? ORDER BY position",
  );
  const getEvents = db.prepare(
    "SELECT day, result, variant FROM review_event WHERE profile = ? AND problem = ? ORDER BY position",
  );
  const addProfile = db.prepare("INSERT INTO profile VALUES (?, ?, ?, ?, ?)");
  const addProblem = db.prepare("INSERT INTO problem VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const addEvent = db.prepare("INSERT INTO review_event VALUES (?, ?, ?, ?, ?, ?)");

  function load() {
    const row = getActive.get();
    if (!row) return { initialized: false, workspace: null };
    if (row.active === null) return { initialized: true, workspace: null };

    const cachedImages = new Map();
    const profiles = getProfiles.all().map(({ study, ...profile }) => ({
      ...profile,
      ...(study ? { study: JSON.parse(study) } : {}),
      problems: getProblems.all(profile.id).map(({ digest: oldDigest, image, annotation, ...problem }) => {
        if (image && !cachedImages.has(image)) cachedImages.set(image, images.get(image));
        return {
          ...problem,
          ...(annotation ? { annotation: JSON.parse(annotation) } : {}),
          ...(oldDigest === null ? {} : { digest: oldDigest }),
          ...(image ? { image: cachedImages.get(image) } : {}),
          events: getEvents.all(profile.id, problem.id).map((event) => ({
            ...event, variant: Boolean(event.variant),
          })),
        };
      }),
    }));
    return { initialized: true, workspace: { version: 1, active: row.active, profiles } };
  }

  function replace(workspace) {
    validate(workspace);
    db.exec("DELETE FROM workspace; DELETE FROM profile");
    const cachedImages = new Map();
    workspace.profiles.forEach((profile, profilePosition) => {
      addProfile.run(profile.id, profile.name, profile.grade, profilePosition,
        profile.study ? JSON.stringify(profile.study) : null);
      profile.problems.forEach((problem, problemPosition) => {
        if (problem.image !== undefined && !cachedImages.has(problem.image)) {
          cachedImages.set(problem.image, images.put(problem.image));
        }
        addProblem.run(
          profile.id, problem.id, problemPosition, problem.title, problem.steps, problem.reason,
          problem.method, problem.node, problem.added, problem.due, problem.stage,
          problem.digest ?? null, cachedImages.get(problem.image) ?? null,
          problem.annotation ? JSON.stringify(problem.annotation) : null,
        );
        problem.events.forEach((event, eventPosition) => {
          addEvent.run(profile.id, problem.id, eventPosition, event.day, event.result, Number(event.variant));
        });
      });
    });
    setActive.run(workspace.active);
  }

  function initialize(legacy) {
    transaction(() => {
      if (getActive.get()) return;
      if (legacy === null) setActive.run(null);
      else replace(legacy);
    });
    return load().workspace;
  }

  function save(workspace) {
    transaction(() => {
      if (!getActive.get()) throw Error("Workspace migration pending");
      replace(workspace);
    });
  }

  return { load, initialize, save, close: () => db.close() };
}

module.exports = { openWorkspace };
