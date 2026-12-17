export const parseJsonArray = <Item>(value: string): Item[] | null => {
  try {
    const parsed: unknown = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const parseJsonObject = <Value>(
  value: string,
): Record<string, Value> | null => {
  try {
    const parsed: unknown = JSON.parse(value || '{}');
    return typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, Value>)
      : null;
  } catch {
    return null;
  }
};
