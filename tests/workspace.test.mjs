import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import workspaceModule from "../desktop/workspace.cjs";
import { fixtureImage, workspaceFixture } from "./workspace-fixture.mjs";

const { openWorkspace } = workspaceModule;
const normalize = (value) => JSON.parse(JSON.stringify(value));

async function inProfile(run) {
  const directory = await mkdtemp(path.join(tmpdir(), "trace-sqlite-test-"));
  let db = openWorkspace(directory);
  try {
    await run(directory, () => db, () => {
      db.close();
      db = openWorkspace(directory);
    });
  } finally {
    db.close();
    await rm(directory, { recursive: true, force: true });
  }
}

test("v1 migration preserves active profile, record IDs, event order and exact image bytes after restart", () =>
  inProfile(async (directory, db, restart) => {
    const legacy = workspaceFixture();
    assert.deepEqual(db().load(), { initialized: false, workspace: null });
    assert.throws(() => db().save(legacy), /migration pending/);
    assert.deepEqual(db().initialize(legacy), normalize(legacy));

    const [file] = await readdir(path.join(directory, "images"));
    assert.match(file, /^[0-9a-f]{64}\.png$/);
    assert.deepEqual(await readdir(path.join(directory, "images")), [file]);
    assert.deepEqual(await readFile(path.join(directory, "images", file)), Buffer.from(fixtureImage.split(",")[1], "base64"));
    const sql = new DatabaseSync(path.join(directory, "workspace.sqlite"), { readOnly: true });
    try {
      assert.equal(sql.prepare("SELECT image FROM problem WHERE image IS NOT NULL").get().image, file);
      assert.equal(sql.prepare("SELECT count(*) AS n FROM review_event").get().n, 6);
      assert.equal(sql.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
    } finally {
      sql.close();
    }
    restart();
    assert.deepEqual(db().load(), { initialized: true, workspace: normalize(legacy) });
    const next = structuredClone(legacy);
    next.active = "old-profile-a";
    next.profiles[0].problems[0].events.push({ day: "2026-11-24", result: "miss", variant: false });
    db().save(next);
    assert.deepEqual(db().initialize(legacy), normalize(next));
    restart();
    assert.deepEqual(db().load().workspace, normalize(next));
  }));

test("invalid migration rolls back the marker and can retry; invalid saves leave prior data intact", () =>
  inProfile(async (directory, db, restart) => {
    const legacy = workspaceFixture();
    const broken = structuredClone(legacy);
    broken.profiles[1].problems[0].image = "file:///outside-profile.png";
    assert.throws(() => db().initialize(broken), /Invalid image format/);
    restart();
    assert.deepEqual(db().load(), { initialized: false, workspace: null });
    db().initialize(legacy);
    assert.throws(() => db().save(broken), /Invalid image format/);
    assert.deepEqual(db().load().workspace, normalize(legacy));
    const duplicate = structuredClone(legacy);
    duplicate.profiles[0].problems.push(duplicate.profiles[0].problems[0]);
    assert.throws(() => db().save(duplicate), /UNIQUE constraint/);
    restart();
    assert.deepEqual(db().load().workspace, normalize(legacy));
  }));

test("fresh initialization persists an empty marker without accepting a later stale import", () =>
  inProfile(async (directory, db, restart) => {
    assert.equal(db().initialize(null), null);
    restart();
    assert.deepEqual(db().load(), { initialized: true, workspace: null });
    assert.equal(db().initialize(workspaceFixture()), null);
    db().save(workspaceFixture());
    assert.equal(db().load().workspace.active, "old-profile-b");
  }));

test("upgrades an existing SQLite archive and persists corrected evidence", () =>
  inProfile(async (directory, db, restart) => {
    const original = workspaceFixture();
    db().initialize(original);
    const sqlite = new DatabaseSync(path.join(directory, "workspace.sqlite"));
    sqlite.exec("ALTER TABLE problem DROP COLUMN annotation; ALTER TABLE profile DROP COLUMN study; PRAGMA user_version = 1");
    sqlite.close();
    restart();
    assert.deepEqual(db().load().workspace, normalize(original));
    original.profiles[0].problems[0].annotation = {
      basis: "先求定义域", related: ["I2"], evidence: { x: 120, y: 130, width: 400, height: 65 },
    };
    db().save(original);
    restart();
    assert.deepEqual(db().load().workspace, normalize(original));
  }));
