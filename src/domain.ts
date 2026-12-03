export type CourseNode = {
  id: string;
  name: string;
  section: number;
};
export type Draft = {
  title: string;
  steps: string;
  reason: string;
  method: string;
  node: string;
  annotation?: Annotation;
};
export type EvidenceBox = { x: number; y: number; width: number; height: number };
export type Annotation = {
  basis: string;
  related: string[];
  evidence: EvidenceBox | null;
};
export type Problem = Draft & {
  id: string;
  image?: string;
  digest?: string;
  added: string;
  due: string;
  stage: number;
  events: ReviewEvent[];
};
export type ReviewEvent = {
  day: string;
  result: "pass" | "hint" | "miss";
  variant: boolean;
};
export type Profile = {
  id: string;
  name: string;
  grade: string;
  problems: Problem[];
  study?: StudyOptions;
};
export type KnowledgeGroup = { topics: string[]; method: string };
export type CustomChapter = { id: string; name: string; topics: string[] };
export type StudyOptions = {
  pack?: "full" | "foundation" | "advanced" | "custom";
  chapters?: CustomChapter[];
  knowledge?: KnowledgeGroup[];
};
export type Workspace = { version: 1; active: string; profiles: Profile[] };
export interface AnalysisService {
  analyze(
    input: { image: string; nodes: CourseNode[]; note?: string },
    signal: AbortSignal,
  ): Promise<Draft>;
}
export interface WorkspaceStore {
  load(): Promise<Workspace | undefined>;
  save(value: Workspace): Promise<void>;
}
declare global {
  interface Window {
    traceAnalysis?: AnalysisService;
  }
}

export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function daysAfter(day: string, offset: number) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() + offset);
  return localDay(date);
}
export function recordReview(p: Problem, event: ReviewEvent): Problem {
  const events = [...p.events, event];
  const priorPass = p.events.some(
    (e) => e.day === event.day && e.result === "pass",
  );
  if (event.result === "miss")
    return { ...p, events, stage: 0, due: daysAfter(event.day, 1) };
  if (event.result === "hint")
    return { ...p, events, due: daysAfter(event.day, 1) };
  if (event.day < p.due || priorPass || p.stage === 4) return { ...p, events };
  const stage = Math.min(4, p.stage + 1);
  return {
    ...p,
    events,
    stage: stage === 4 && !event.variant ? 3 : stage,
    due: daysAfter(event.day, [1, 1, 3, 7, 7][stage]),
  };
}
