function validEvidence(box) {
  return box && [box.x, box.y, box.width, box.height].every(Number.isFinite) &&
    box.x >= 0 && box.y >= 0 && box.width >= 2 && box.height >= 2 &&
    box.x + box.width <= 1000 && box.y + box.height <= 1000;
}

function validAnnotation(value) {
  return value && typeof value.basis === "string" && value.basis.length <= 400 &&
    Array.isArray(value.related) && value.related.length <= 2 &&
    value.related.every((id) => typeof id === "string" && /^[A-Z][A-Z0-9]{0,7}$/.test(id)) &&
    (value.evidence === null || validEvidence(value.evidence));
}

module.exports = { validEvidence, validAnnotation };
