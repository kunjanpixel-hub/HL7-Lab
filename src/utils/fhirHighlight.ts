/**
 * Computes the 0-based line indices of a top-level JSON property block
 * inside a pretty-printed `JSON.stringify(obj, null, 2)` string so hovering
 * or selecting an HL7 v2 field highlights the entire corresponding FHIR object/array.
 */
export function getJsonBlockLineIndices(jsonLines: string[], keys: string[]): Set<number> {
  const result = new Set<number>();
  if (keys.length === 0) return result;

  for (const key of keys) {
    const startPattern = new RegExp(`^  "${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}":`);
    const startIdx = jsonLines.findIndex((line) => startPattern.test(line));
    if (startIdx === -1) continue;

    result.add(startIdx);
    const startLine = jsonLines[startIdx];
    const opensBracket = startLine.includes('[') && !startLine.includes(']');
    const opensBrace = startLine.includes('{') && !startLine.includes('}');

    if (!opensBracket && !opensBrace) continue;

    let depth = 0;
    for (let i = startIdx; i < jsonLines.length; i++) {
      const line = jsonLines[i];
      for (const ch of line) {
        if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') depth--;
      }
      result.add(i);
      if (depth <= 0) break;
    }
  }

  return result;
}

/**
 * Matches a parsed HL7 v2 field token (e.g. `PID-3` or `OBX-5`) back to a
 * mapping item whose `v2FieldCode` may represent one or two fields (`OBX-5 & OBX-6`).
 */
export function matchesMappingFieldCode(mappingCode: string, tokenFieldCode: string): boolean {
  const normalizedToken = tokenFieldCode.trim().toUpperCase();
  return mappingCode
    .split('&')
    .map((part) => part.trim().toUpperCase())
    .includes(normalizedToken);
}
