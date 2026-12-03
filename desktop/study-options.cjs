const course = require("./course-nodes.json");
const known = new Set(course.flatMap(({ nodes }) => nodes.map(([id]) => id)));
const text = (value, limit) => typeof value === "string" && !!value.trim() && value.length <= limit;
const topics = (items, max) => Array.isArray(items) && items.length > 0 &&
  items.length <= max && new Set(items).size === items.length && items.every((id) => known.has(id));

function validStudy(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (value.pack !== undefined && !["full", "foundation", "advanced", "custom"].includes(value.pack)) return false;
  const chapters = value.chapters ?? [];
  const groups = value.knowledge ?? [];
  if (!Array.isArray(chapters) || chapters.length > 80 || !chapters.every(c =>
    c && text(c.id, 80) && text(c.name, 36) && topics(c.topics, 12))) return false;
  if (new Set(chapters.map(c => c.id)).size !== chapters.length) return false;
  if (!Array.isArray(groups) || groups.length > known.size || !groups.every(g =>
    g && text(g.method, 2000) && topics(g.topics, known.size))) return false;
  const ids = groups.flatMap(g => g.topics);
  return new Set(ids).size === ids.length && (value.pack !== "custom" || chapters.length > 0);
}

module.exports = { validStudy };
