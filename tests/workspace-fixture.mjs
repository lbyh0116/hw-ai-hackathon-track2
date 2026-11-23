export const fixtureImage =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jz1sAAAAASUVORK5CYII=";

export function workspaceFixture(image = fixtureImage) {
  const problem = {
    id: "old-problem",
    title: "求 log₂(7−x) 的定义域",
    steps: "7−x ≥ 0",
    reason: "遗漏严格边界",
    method: "写出正真数条件",
    node: "F3",
    image,
    digest: "legacy-image-digest",
    added: "2026-11-20",
    due: "2026-11-24",
    stage: 2,
    events: [
      { day: "2026-11-20", result: "hint", variant: false },
      { day: "2026-11-21", result: "pass", variant: true },
      { day: "2026-11-21", result: "pass", variant: true },
    ],
  };
  return {
    version: 1,
    active: "old-profile-b",
    profiles: [
      { id: "old-profile-a", name: "旧档案甲", grade: "高一", problems: [
        { ...problem, title: "另一个档案中的同一原图", events: [] },
        { ...problem, id: "no-picture", image: undefined, digest: undefined },
      ] },
      { id: "old-profile-b", name: "旧档案乙", grade: "高三", problems: [problem] },
    ],
  };
}
