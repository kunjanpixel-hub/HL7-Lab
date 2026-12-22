import type { DelimiterChar, ParsedField, ParsedSegment } from '../types/hl7';

/**
 * Parses a raw HL7 v2.x message into structured segments and 1-based fields.
 * Correctly handles the HL7 MSH rule:
 *   MSH-1 is the field separator itself ("|")
 *   MSH-2 is the encoding characters ("^~\&")
 *   MSH-3 is the Sending Application, etc.
 */
export function parseHL7Message(rawMessage: string): ParsedSegment[] {
  const lines = rawMessage
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((line, lineIndex) => {
    const segId = line.slice(0, 3);
    const parts = line.split('|');

    const fields: ParsedField[] = [];

    if (segId === 'MSH') {
      // MSH-1 is literally the field separator "|"
      fields.push({
        index: 1,
        code: 'MSH-1',
        raw: '|',
        components: ['|'],
      });

      // Subsequent pipe-split parts start at MSH-2 (parts[1])
      for (let i = 1; i < parts.length; i++) {
        const fieldNum = i + 1;
        const val = parts[i] ?? '';
        const isEncodingChars = fieldNum === 2;
        fields.push({
          index: fieldNum,
          code: `MSH-${fieldNum}`,
          raw: val,
          components: isEncodingChars ? [val] : val.split('^'),
          isEncodingChars,
        });
      }
    } else {
      for (let i = 1; i < parts.length; i++) {
        const val = parts[i] ?? '';
        fields.push({
          index: i,
          code: `${segId}-${i}`,
          raw: val,
          components: val.split('^'),
        });
      }
    }

    return {
      id: segId,
      lineIndex,
      raw: line,
      fields,
    };
  });
}

/**
 * Retrieves the raw value of a specific HL7 field code (e.g., "PID-3", "MSH-9").
 */
export function getFieldValue(rawMessage: string, fieldCode: string): string | null {
  const segments = parseHL7Message(rawMessage);
  for (const seg of segments) {
    const found = seg.fields.find((f) => f.code === fieldCode);
    if (found) return found.raw;
  }
  return null;
}

/**
 * Returns a new HL7 message string with the specified field replaced by `newValue`.
 */
export function patchFieldValue(
  rawMessage: string,
  fieldCode: string,
  newValue: string
): string {
  const [targetSeg, targetNumStr] = fieldCode.split('-');
  const targetNum = Number(targetNumStr);
  if (!targetSeg || !Number.isFinite(targetNum) || targetNum < 1) {
    return rawMessage;
  }

  const lines = rawMessage
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let patched = false;
  const updated = lines.map((line) => {
    if (patched || line.slice(0, 3) !== targetSeg) return line;
    const parts = line.split('|');

    if (targetSeg === 'MSH') {
      if (targetNum === 1) return line; // never replace MSH-1 pipe
      const partIdx = targetNum - 1;
      while (parts.length <= partIdx) parts.push('');
      parts[partIdx] = newValue;
    } else {
      const partIdx = targetNum;
      while (parts.length <= partIdx) parts.push('');
      parts[partIdx] = newValue;
    }

    patched = true;
    return parts.join('|');
  });

  return updated.join('\n');
}

/**
 * Validates HL7 DTM timestamp strictly as YYYYMMDDHHMMSS (14 digits)
 * or optionally YYYYMMDD (8 digits) when dateOnly is true.
 */
export function isValidHL7Timestamp(value: string, dateOnly = false): boolean {
  const trimmed = value.trim();
  const pattern = dateOnly ? /^\d{8}$/ : /^\d{14}$/;
  if (!pattern.test(trimmed)) return false;

  const year = Number(trimmed.slice(0, 4));
  const month = Number(trimmed.slice(4, 6));
  const day = Number(trimmed.slice(6, 8));
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  if (!dateOnly) {
    const hour = Number(trimmed.slice(8, 10));
    const minute = Number(trimmed.slice(10, 12));
    const second = Number(trimmed.slice(12, 14));
    if (hour > 23 || minute > 59 || second > 59) return false;
  }
  return true;
}

/**
 * Detects whether a character is an HL7 delimiter.
 */
export function isHL7Delimiter(ch: string): ch is DelimiterChar {
  return ch === '|' || ch === '^' || ch === '~' || ch === '\\' || ch === '&';
}

/**
 * Applies slot values into a Builder mission's template lines.
 */
export function assembleBuilderMessage(
  templateLines: string[],
  slotValues: Record<string, string>
): string {
  return templateLines
    .map((line) =>
      line.replace(/\{\{([a-zA-Z0-9_-]+)\}\}/g, (_, key: string) => {
        const val = slotValues[key];
        return val && val.length > 0 ? val : `[${key}]`;
      })
    )
    .join('\n');
}
