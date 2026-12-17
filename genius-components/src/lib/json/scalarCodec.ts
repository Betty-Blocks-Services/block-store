export const parseScalar = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export const stringifyScalar = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value);
