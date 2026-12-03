const assert = require("node:assert/strict");
const { startDesktop } = require("../desktop/app.cjs");

const requests = [];
globalThis.traceMockRequests = requests;
const normal = {
  title: "求 g(x)=log₂(7−x) 的定义域。",
  steps: "7−x ≥ 0，因此 x ≤ 7。",
  reason: "将真数条件写成了非严格不等式。",
  method: "令真数严格大于零，再检查端点。",
  node: "F3",
};
const sequence = [
  normal,
  { ...normal, node: "UNKNOWN" },
  { ...normal, title: "解 x²−5x+6 > 0。", steps: "(x−2)(x−3) [辨不清] 0", reason: "", method: "先找两个零点，再分区间判断乘积符号。", node: "I3" },
  { ...normal, title: "用区间表示 −3 < x ≤ 5。", steps: "", node: "I2" },
  { ...normal, title: "求 h(x)=log₂(x−6) 的定义域。", steps: "x−6 ≥ 0", node: "F3" },
  { ...normal, title: "求 log₂(x²−5x+6) 的定义域。", node: "F3" },
  "network",
  "wait",
  "wait",
  { ...normal, title: "求两个区间的交集。", node: "A2", annotation: {
    basis: "先确认交集，再核对区间端点。", related: ["I2", "A2", "UNKNOWN"],
    evidence: { x: 100, y: 320, width: 600, height: 150 },
  } },
  normal,
];

startDesktop({
  apiKey: "local-mock-key",
  timeoutMs: 2000,
  async fetchImpl(url, options) {
    assert.equal(url, "https://api.deepseek.com/chat/completions");
    assert.equal(options.redirect, "error");
    const body = JSON.parse(options.body);
    assert.equal(body.model, "deepseek-flash");
    assert.equal(body.messages.length, 2);
    assert.equal(body.messages[1].content.length, 2);
    const image = body.messages[1].content[1];
    assert.equal(image.type, "image_url");
    const bytes = Buffer.from(image.image_url.url.split(",")[1], "base64");
    const reply = sequence[requests.length];
    const request = { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20),
      instruction: body.messages[1].content[0].text };
    requests.push(request);
    if (reply === "network") return new Response(null, { status: 503 });
    if (reply === "wait") {
      return new Promise((resolve, reject) => {
        options.signal.addEventListener("abort", () => {
          request.abort = options.signal.reason;
          reject(Error("Mock aborted"));
        }, { once: true });
      });
    }
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(reply) } }] });
  },
});
