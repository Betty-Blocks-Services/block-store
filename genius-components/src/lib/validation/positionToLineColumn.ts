export interface LineColumn {
  column: number;
  line: number;
}

export const positionToLineColumn = (
  source: string,
  position: number,
): LineColumn => {
  const upToPosition = source.slice(0, position);
  const lines = upToPosition.split('\n');
  const line = lines.length;
  const column = lines[lines.length - 1].length + 1;

  return { column, line };
};
