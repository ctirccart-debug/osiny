export function pickField(
  obj: Record<string, unknown>,
  key?: string,
  fallback = "",
) {
  if (!key) return fallback;

  const value = obj?.[key];

  if (
    value === undefined ||
    value === null
  ) {
    return fallback;
  }

  return String(value).trim();
}
