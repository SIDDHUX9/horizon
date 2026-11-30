/**
 * Client-side private-state password policy mirroring Midnight.js LevelPrivateStateProvider
 * rules so invalid passwords are flagged live before initializing LevelDB.
 */

const MIN_LENGTH = 16;

function hasSequentialRun(str, runLength = 4) {
  if (str.length < runLength) return false;
  for (let i = 0; i <= str.length - runLength; i += 1) {
    let asc = true;
    let desc = true;
    for (let j = 1; j < runLength; j += 1) {
      const prev = str.charCodeAt(i + j - 1);
      const curr = str.charCodeAt(i + j);
      if (curr - prev !== 1) asc = false;
      if (prev - curr !== 1) desc = false;
    }
    if (asc || desc) return true;
  }
  return false;
}

function hasRepeatedRun(str, runLength = 4) {
  let count = 1;
  for (let i = 1; i < str.length; i += 1) {
    count = str[i] === str[i - 1] ? count + 1 : 1;
    if (count >= runLength) return true;
  }
  return false;
}

export function evaluatePrivateStatePassword(password) {
  const pw = String(password || '');
  const classes = [
    /[A-Z]/.test(pw),
    /[a-z]/.test(pw),
    /[0-9]/.test(pw),
    /[^A-Za-z0-9]/.test(pw),
  ].filter(Boolean).length;

  const checks = [
    { id: 'length', label: 'At least 16 characters', passed: pw.length >= MIN_LENGTH },
    { id: 'classes', label: 'At least 3 character types (A-Z, a-z, 0-9, symbols)', passed: classes >= 3 },
    { id: 'repeat', label: 'No 4+ identical consecutive characters', passed: !hasRepeatedRun(pw, 4) },
    { id: 'seq', label: 'No 4+ sequential characters (abcd / 1234)', passed: !hasSequentialRun(pw, 4) },
  ];

  const failed = checks.filter((c) => !c.passed).map((c) => c.label);
  return {
    valid: failed.length === 0,
    characterClasses: classes,
    checks,
    errors: failed,
  };
}
