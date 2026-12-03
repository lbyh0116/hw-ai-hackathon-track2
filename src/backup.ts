import type { Profile, Workspace } from "./domain";

export function downloadBackup(workspace: Workspace) {
  const blob = new Blob([JSON.stringify(workspace)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "TRACE-学习档案.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function restoreProfiles(file: File): Promise<Profile[]> {
  if (file.size > 128 * 1024 * 1024) throw Error("备份文件超过 128 MB。");
  const value: Workspace = JSON.parse(await file.text());
  function validDate(value: unknown) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  }
  if (
    value?.version !== 1 ||
    !Array.isArray(value.profiles) ||
    !value.profiles.length
  )
    throw Error("档案格式无效。");
  return value.profiles.map((profile) => {
    if (
      typeof profile?.name !== "string" ||
      !profile.name.trim() ||
      typeof profile.grade !== "string" ||
      !Array.isArray(profile.problems)
    )
      throw Error("档案记录无效。");
    for (const p of profile.problems) {
      if (
        !p ||
        ![p.title, p.steps, p.reason, p.method, p.node].every(
          (s) => typeof s === "string",
        ) ||
        !validDate(p.added) ||
        !validDate(p.due) ||
        !Number.isInteger(p.stage) ||
        p.stage < 0 ||
        p.stage > 4 ||
        (p.image !== undefined &&
          (typeof p.image !== "string" ||
            !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(
              p.image,
            ))) ||
        (p.digest !== undefined && typeof p.digest !== "string") ||
        !Array.isArray(p.events) ||
        p.events.some(
          (e) =>
            !e ||
            !validDate(e.day) ||
            !["pass", "hint", "miss"].includes(e.result) ||
            typeof e.variant !== "boolean",
        )
      )
        throw Error("备份中的错题记录无效。");
    }
    return {
      name: profile.name + "（导入）",
      grade: profile.grade,
      id: crypto.randomUUID(),
      ...(profile.study === undefined ? {} : { study: profile.study }),
      problems: profile.problems.map((p) => ({
        ...p,
        id: crypto.randomUUID(),
      })),
    };
  });
}
