// This is a self-reported display name, never a role or identity-proof signal.
export function cleanDisplayName(input) {
  if (typeof input !== 'string' || input.length > 320) return '';
  const value = input.normalize('NFC').trim().replace(/[ \u00a0]+/g, ' ');
  if (!value || [...value].length > 80 || !/\p{L}/u.test(value)
      || /[<>@\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(value)) return '';
  return value;
}
