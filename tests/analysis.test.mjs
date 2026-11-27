import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import analysis from "../desktop/analysis.cjs";

const { createAnalysis } = analysis;
const crop = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jz1sAAAAASUVORK5CYII=";
const draft = { title: "求 log₂(7−x) 的定义域", steps: "7−x ≥ 0", reason: "边界", method: "检查端点", node: "F3" };
const reply = (value, finish_reason = "stop") => Response.json({
  choices: [{ finish_reason, message: { content: JSON.stringify(value) } }],
});
const fixture = (fetchImpl, timeoutMs) => createAnalysis({
  apiKey: "mock-only",
  decodePng: (bytes, width, height) => width === 1 && height === 1 ? bytes : undefined,
  fetchImpl,
  timeoutMs,
});
const run = (service, image = crop) => service.start(randomUUID(), { image, consent: true });

test("OCR sends only one validated crop after consent and returns a checked draft", async () => {
  const service = fixture((url, options) => {
    assert.equal(url, "https://api.deepseek.com/chat/completions");
    assert.equal(options.redirect, "error");
    const body = JSON.parse(options.body);
    assert.equal(body.model, "deepseek-flash");
    assert.equal(body.response_format.type, "json_object");
    assert.deepEqual(body.messages[1].content[1], { type: "image_url", image_url: { url: crop } });
    return reply(draft);
  });
  assert.equal((await service.start(randomUUID(), { image: crop })).code, "invalid");
  assert.equal((await service.start("bad", { image: crop, consent: true })).code, "invalid");
  assert.equal((await run(service, "https://example.invalid/x.png")).code, "invalid");
  assert.equal((await run(service, crop + "!")).code, "invalid");
  assert.equal((await run(service, "data:image/png;base64," + "A".repeat(12 * 1024 * 1024))).code, "invalid");
  assert.equal((await run(service, "data:image/png;base64," + Buffer.alloc(128, 42).toString("base64"))).code, "invalid");
  assert.deepEqual(await run(service), { ok: true, draft });
});

test("expanded course accepts new topics and leaves unresolved classification without a diagnosis", async () => {
  const geometry = { ...draft, node: "G9" };
  assert.deepEqual(await run(fixture(() => reply(geometry))), { ok: true, draft: geometry });
  const pending = await run(fixture(() => reply({ ...draft, node: "M4" })));
  assert.deepEqual(pending, { ok: true, draft: { ...draft, node: "M4", reason: "", method: "" } });
});

test("invalid or truncated output fails and uncertain evidence clears diagnosis", async () => {
  for (const response of [
    reply({ ...draft, node: "X9" }), reply(draft, "length"),
    reply({ ...draft, steps: [] }), reply({ ...draft, title: " " }),
    new Response("x".repeat(65537)), new Response("{"),
  ]) {
    assert.equal((await run(fixture(() => response))).code, "result");
  }
  for (const steps of ["", "[辨不清]"]) {
    assert.deepEqual((await run(fixture(() => reply({ ...draft, steps })))).draft, {
      ...draft, steps, reason: "", method: "",
    });
  }
  assert.deepEqual(await run(fixture(() => new Response(null, { status: 503 }))), { ok: false, code: "network" });
});

test("one in-flight request, cancel by ID, timeout and retry", async () => {
  let signal;
  const service = fixture((url, options) => {
    signal = options.signal;
    return new Promise((resolve, reject) => signal.addEventListener("abort", reject, { once: true }));
  }, 40);
  const id = randomUUID();
  const pending = service.start(id, { image: crop, consent: true });
  assert.equal((await run(service)).code, "busy");
  service.cancel(randomUUID());
  assert.equal(signal.aborted, false);
  service.cancel(id);
  assert.deepEqual(await pending, { ok: false, code: "cancelled" });
  assert.deepEqual(await run(service), { ok: false, code: "timeout" });
});
