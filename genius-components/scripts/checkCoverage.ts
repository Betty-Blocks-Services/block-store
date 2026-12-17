export {};

const THRESHOLD = 98;

interface AggregateCoverage {
  funcsPercent: number;
  linesPercent: number;
}

function parseAggregateCoverage(text: string): AggregateCoverage | null {
  const match = text.match(
    /^\s*All files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|/m,
  );
  if (!match) {
    return null;
  }
  const [, funcs, lines] = match;
  return {
    funcsPercent: Number.parseFloat(funcs),
    linesPercent: Number.parseFloat(lines),
  };
}

async function pipeAndCapture(
  stream: ReadableStream<Uint8Array>,
  target: typeof process.stdout | typeof process.stderr,
): Promise<string> {
  const decoder = new TextDecoder();
  const chunks: string[] = [];
  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    target.write(value);
    chunks.push(decoder.decode(value, { stream: true }));
  }
  chunks.push(decoder.decode());
  return chunks.join('');
}

async function main(): Promise<number> {
  const proc = Bun.spawn(['bun', 'test', 'src', '--coverage'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });

  const [stdout, stderr] = await Promise.all([
    pipeAndCapture(proc.stdout, process.stdout),
    pipeAndCapture(proc.stderr, process.stderr),
  ]);

  const exitCode = await proc.exited;
  if (exitCode !== 0) {
    return exitCode;
  }

  const coverage =
    parseAggregateCoverage(stderr) ?? parseAggregateCoverage(stdout);
  if (!coverage) {
    console.error(
      'Could not find an "All files" coverage row in the test output.',
    );
    return 1;
  }

  const { funcsPercent, linesPercent } = coverage;
  if (funcsPercent < THRESHOLD || linesPercent < THRESHOLD) {
    console.error(
      `Aggregate coverage below ${THRESHOLD}%: funcs=${funcsPercent}% lines=${linesPercent}%`,
    );
    return 1;
  }

  console.log(
    `Aggregate coverage OK: funcs=${funcsPercent}% lines=${linesPercent}%`,
  );
  return 0;
}

const exitCode = await main();
process.exit(exitCode);
